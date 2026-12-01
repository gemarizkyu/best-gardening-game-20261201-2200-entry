// Sunnybrook Garden — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A year is four seasons of seven days; the game ends after Winter day 7. */
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { name: 'Spring', tint: '#8fce62', sky: '#aee3f5', bonus: 'lettuce' },
  { name: 'Summer', tint: '#5dbb4a', sky: '#8fd4f2', bonus: 'tomato' },
  { name: 'Autumn', tint: '#d99a3d', sky: '#f2c98f', bonus: 'pumpkin' },
  { name: 'Winter', tint: '#7fa8c9', sky: '#cdd9e5', bonus: 'carrot' },
];

/** Beds: three rows of eight plots. Each plot is one plant. */
export const BEDS = { rows: 3, cols: 8, plot: 92, gap: 14, x: 176, y: 132 };

/**
 * Crops. days = watered days to reach maturity; seed = shop price; sell = coins
 * per harvested unit; season = the season that doubles the harvest; stages = the
 * growth stages drawn (seed, sprout, growing, mature).
 */
export const CROPS = {
  lettuce: { name: 'Lettuce', seed: 3, sell: 7, days: 2, season: 'Spring', leaf: '#7ed957', fruit: '#a8e063' },
  carrot: { name: 'Carrot', seed: 4, sell: 10, days: 3, season: 'Spring', leaf: '#4caf50', fruit: '#ff8c42' },
  tomato: { name: 'Tomato', seed: 6, sell: 16, days: 4, season: 'Summer', leaf: '#388e3c', fruit: '#e63946' },
  sunflower: { name: 'Sunflower', seed: 5, sell: 15, days: 5, season: 'Summer', leaf: '#43a047', fruit: '#ffc300' },
  strawberry: { name: 'Strawberry', seed: 7, sell: 19, days: 4, season: 'Summer', leaf: '#2e7d32', fruit: '#ff4d6d' },
  pumpkin: { name: 'Pumpkin', seed: 9, sell: 26, days: 6, season: 'Autumn', leaf: '#2f7d32', fruit: '#f4842b' },
};
export const CROP_ORDER = ['lettuce', 'carrot', 'tomato', 'sunflower', 'strawberry', 'pumpkin'];

/** Moisture: watering adds this much; a day without rain dries a plot by this much. */
export const WATER = { add: 55, dryPerDay: 30, rainAdd: 45, growthNeeds: 1 };

/** Tools the player can hold, in the order the number keys pick them. */
export const TOOLS = ['seed', 'water', 'harvest'];
export const TOOL_LABEL = { seed: 'Seeds', water: 'Watering Can', harvest: 'Harvest Basket' };

export const START = { coins: 40, seeds: { lettuce: 4, carrot: 3, tomato: 2, sunflower: 0, strawberry: 0, pumpkin: 0 } };

export const PALETTE = {
  sky: '#aee3f5',
  grass: '#79c25f',
  grassDark: '#63ad4e',
  soil: '#6b4a2f',
  soilWet: '#4e3423',
  soilDry: '#8a6844',
  bedWood: '#9c6b3f',
  panel: '#fff8e7',
  panelEdge: '#d9c08a',
  text: '#2f3a24',
  muted: '#6d7a5c',
  gold: '#f2b705',
  water: '#4aa8e0',
  hud: '#fff3d6',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best harvest total is kept between visits (this browser only). */
export const BEST_KEY = 'sunnybrook-garden.best';
