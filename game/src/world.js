// The garden's state: plots, crops, inventory, money, the day and the season.
// Everything the game draws and every rule it enforces reads from here, so a
// screenshot scene can set this state up and the render is exactly the game.
import { BEDS, CROPS, CROP_ORDER, DAYS_PER_SEASON, SEASONS, START, WATER } from './config.js';
import { createRandom, pickWeighted } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_DAY = 1;
export const EVENT_YEAR_OVER = 2;

export const WEATHERS = [
  { value: 'sunny', weight: 62, label: 'Sunny', icon: '☀' },
  { value: 'cloudy', weight: 23, label: 'Cloudy', icon: '☁' },
  { value: 'rainy', weight: 15, label: 'Rainy', icon: '☂' },
];

/** A plot is one square of soil: empty, or holding one crop at a growth stage. */
function emptyPlot() {
  return { crop: null, stage: 0, progress: 0, moisture: 0, dryDays: 0 };
}

export function createWorld(seed) {
  const random = createRandom(seed);
  const state = {
    seed,
    day: 1,
    coins: START.coins,
    seeds: { ...START.seeds },
    basket: {},
    earned: 0,
    harvested: 0,
    planted: 0,
    watered: 0,
    weather: 'sunny',
    weatherLabel: 'Sunny',
    weatherIcon: '☀',
    message: 'Plant seeds, water them, harvest when ripe!',
    messageTimer: 0,
    plots: [],
    muted: false,
    over: false,
  };
  for (let index = 0; index < BEDS.rows * BEDS.cols; index += 1) state.plots.push(emptyPlot());

  function seasonIndex() {
    return Math.min(SEASONS.length - 1, Math.floor((state.day - 1) / DAYS_PER_SEASON));
  }

  function season() {
    return SEASONS[seasonIndex()];
  }

  function dayInSeason() {
    return ((state.day - 1) % DAYS_PER_SEASON) + 1;
  }

  function rollWeather() {
    const value = pickWeighted(random, WEATHERS);
    const found = WEATHERS.find((entry) => entry.value === value);
    state.weather = found.value;
    state.weatherLabel = found.label;
    state.weatherIcon = found.icon;
    if (state.weather === 'rainy') {
      for (const plot of state.plots) plot.moisture = Math.min(100, plot.moisture + WATER.rainAdd);
      state.message = 'Rain watered every bed — free watering today!';
      state.messageTimer = 4;
    }
  }

  function setMessage(text, seconds = 3) {
    state.message = text;
    state.messageTimer = seconds;
  }

  return {
    state,
    season,
    seasonIndex,
    dayInSeason,

    reset() {
      state.day = 1;
      state.coins = START.coins;
      state.seeds = { ...START.seeds };
      state.basket = {};
      state.earned = 0;
      state.harvested = 0;
      state.planted = 0;
      state.watered = 0;
      state.over = false;
      state.plots = [];
      for (let index = 0; index < BEDS.rows * BEDS.cols; index += 1) state.plots.push(emptyPlot());
      rollWeather();
    },

    /** Plot index from bed row and column, or -1 when outside the beds. */
    plotAt(row, col) {
      if (row < 0 || row >= BEDS.rows || col < 0 || col >= BEDS.cols) return -1;
      return row * BEDS.cols + col;
    },

    /** Plant the selected seed in an empty plot. Returns 'ok' or a reason it failed. */
    plant(index, cropId) {
      const plot = state.plots[index];
      if (!plot || plot.crop) return 'occupied';
      if ((state.seeds[cropId] ?? 0) <= 0) return 'no-seed';
      plot.crop = cropId;
      plot.stage = 0;
      plot.progress = 0;
      plot.moisture = 20;
      plot.dryDays = 0;
      state.seeds[cropId] -= 1;
      state.planted += 1;
      setMessage(`Planted ${CROPS[cropId].name}. Water it every day!`);
      return 'ok';
    },

    /** Water a plot: raises moisture and counts toward the day's work. */
    water(index) {
      const plot = state.plots[index];
      if (!plot || !plot.crop) return 'empty';
      if (plot.moisture >= 100) return 'wet';
      plot.moisture = Math.min(100, plot.moisture + WATER.add);
      plot.dryDays = 0;
      state.watered += 1;
      return 'ok';
    },

    /** Harvest a mature crop into the basket. Returns the crop id or a failure reason. */
    harvest(index) {
      const plot = state.plots[index];
      if (!plot || !plot.crop) return 'empty';
      if (plot.stage < 3) return 'growing';
      const cropId = plot.crop;
      const bonus = CROPS[cropId].season === season().name ? 2 : 1;
      state.basket[cropId] = (state.basket[cropId] ?? 0) + bonus;
      state.harvested += bonus;
      state.plots[index] = emptyPlot();
      setMessage(bonus > 1
        ? `Harvested ${CROPS[cropId].name} ×${bonus} — in-season bonus!`
        : `Harvested ${CROPS[cropId].name}. Sell it from the basket!`);
      return cropId;
    },

    /** Sell the whole basket at the crops' sell prices. Returns coins gained. */
    sellBasket() {
      let gained = 0;
      for (const cropId of Object.keys(state.basket)) {
        gained += state.basket[cropId] * CROPS[cropId].sell;
      }
      if (gained === 0) return 0;
      state.basket = {};
      state.coins += gained;
      state.earned += gained;
      setMessage(`Sold the harvest for ${gained} coins!`);
      return gained;
    },

    /** Buy one seed of a crop from the shop. Returns 'ok' or a failure reason. */
    buySeed(cropId) {
      const price = CROPS[cropId].seed;
      if (state.coins < price) return 'poor';
      state.coins -= price;
      state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
      return 'ok';
    },

    /** End the day: crops grow on watered soil, soil dries, the season may turn. */
    endDay() {
      if (state.over) return EVENT_YEAR_OVER;
      const winter = season().name === 'Winter';
      for (const plot of state.plots) {
        if (!plot.crop) continue;
        const crop = CROPS[plot.crop];
        if (plot.moisture > 0 && plot.stage < 3) {
          // A watered day banks growth; winter banks half a day. The stage is
          // the share of the crop's own growing days banked so far, so a
          // lettuce (2 days) ripens far sooner than a pumpkin (6 days).
          plot.progress += winter ? 0.5 : 1;
          plot.stage = Math.min(3, Math.floor((plot.progress * 3) / crop.days));
        } else if (plot.moisture <= 0) {
          plot.dryDays += 1;
        }
        plot.moisture = Math.max(0, plot.moisture - WATER.dryPerDay);
        if (plot.dryDays >= 3 && plot.stage < 3) {
          // Three dry days in a row withers an unripe crop back to a seedling.
          plot.stage = 0;
          plot.progress = 0;
          plot.dryDays = 0;
          setMessage('A thirsty crop withered back to a sprout — keep watering!');
        }
      }
      state.day += 1;
      if (state.day > DAYS_PER_SEASON * SEASONS.length) {
        state.over = true;
        return EVENT_YEAR_OVER;
      }
      rollWeather();
      if (state.messageTimer <= 0) setMessage(`Day ${state.day} — ${season().name}.`);
      return EVENT_DAY;
    },

    /** One frame of time passing: message fades, nothing else ticks in real time. */
    step(dt) {
      if (state.messageTimer > 0) state.messageTimer = Math.max(0, state.messageTimer - dt);
    },

    /** How many plots hold a mature, harvest-ready crop. */
    readyCount() {
      return state.plots.filter((plot) => plot.crop && plot.stage >= 3).length;
    },

    /** Total coins the basket would sell for right now. */
    basketValue() {
      return Object.entries(state.basket)
        .reduce((sum, [cropId, count]) => sum + count * CROPS[cropId].sell, 0);
    },

    seedCount() {
      return CROP_ORDER.reduce((sum, cropId) => sum + (state.seeds[cropId] ?? 0), 0);
    },
  };
}
