// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays the
// real rules forward from a fresh world for a fixed number of days, steered by a
// simple autopilot (plant a spread of crops, water everything every day, harvest
// what ripens), so the frame is what a real game looks like and the same seed
// always gives the same frame.
import { CROP_ORDER, STEP } from './config.js';
import { EVENT_YEAR_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Plant a mixed bed: fast crops up front, slow ones at the back, in season order. */
function plantMixed(world) {
  const pattern = [
    'lettuce', 'carrot', 'tomato', 'sunflower',
    'strawberry', 'pumpkin', 'lettuce', 'carrot',
    'tomato', 'sunflower', 'strawberry', 'pumpkin',
    'lettuce', 'carrot', 'tomato', 'sunflower',
    'strawberry', 'pumpkin', 'lettuce', 'carrot',
    'tomato', 'sunflower', 'strawberry', 'pumpkin',
  ];
  for (let index = 0; index < pattern.length; index += 1) {
    world.state.seeds[pattern[index]] = (world.state.seeds[pattern[index]] ?? 0) + 1;
    world.plant(index, pattern[index]);
  }
}

function waterAll(world) {
  for (let index = 0; index < world.state.plots.length; index += 1) world.water(index);
}

function harvestAll(world) {
  for (let index = 0; index < world.state.plots.length; index += 1) {
    if (world.state.plots[index].crop && world.state.plots[index].stage >= 3) world.harvest(index);
  }
}

/** Play `days` whole days: water every morning, then end the day. */
function playDays(world, days) {
  for (let day = 0; day < days; day += 1) {
    waterAll(world);
    if (world.endDay() === EVENT_YEAR_OVER) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it, the
 * tool the hand should hold, and where the cursor should rest.
 */
export function stageShot(name, world) {
  world.reset();
  const ui = { tool: 'water', mouse: { x: 500, y: 300, down: false } };
  if (name === 'play') {
    plantMixed(world);
    playDays(world, 3);
    waterAll(world);
    // The watering can rests over a bed, mid-pour, crops at mixed stages.
    ui.mouse = { x: 640, y: 320, down: true };
    return { screen: SCREEN_PLAY, best: 0, ...ui };
  }
  if (name === 'harvest') {
    plantMixed(world);
    playDays(world, 6);
    harvestAll(world);
    plantMixed(world);
    playDays(world, 6);
    // A full basket and ripe crops, the harvest tool in hand over a pumpkin.
    ui.tool = 'harvest';
    ui.mouse = { x: 880, y: 430, down: false };
    return { screen: SCREEN_PLAY, best: 0, ...ui };
  }
  if (name === 'end') {
    plantMixed(world);
    playDays(world, 20);
    harvestAll(world);
    // Late autumn: replanted beds with young crops, most already sprouting.
    plantMixed(world);
    playDays(world, 2);
    // The watering can rests over a bed, mid-pour, on a fresh sprout.
    ui.mouse = { x: 420, y: 470, down: true };
    return { screen: SCREEN_PLAY, best: 120, ...ui };
  }
  // Start: the title screen over a garden with fresh sprouts.
  plantMixed(world);
  playDays(world, 1);
  return { screen: SCREEN_TITLE, best: 0, ...ui };
}
