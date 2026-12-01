// Sunnybrook Garden — the game loop. A fixed-step simulation with a canvas
// renderer: title screen, play, and the year-over screen. Keyboard and mouse
// both play; ?shot=<name>&seed=<n> stages a deterministic screenshot scene
// instead of the title screen, and sets window.__shotReady once it is drawn.
import { FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput, ACTION_CONFIRM, ACTION_CYCLE_SEED, ACTION_END_DAY, ACTION_PAUSE, ACTION_RESTART, ACTION_SELL } from './input.js';
import { createWorld, EVENT_DAY, EVENT_YEAR_OVER } from './world.js';
import { draw, hitTest, plotAtPoint, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');
const audio = createAudio();
const input = createInput(canvas);
const world = createWorld(seed);

const ui = {
  screen: SCREEN_TITLE,
  tool: 'water',
  selectedSeed: 'lettuce',
  mouse: input.mouse,
  hoverPlot: -1,
  best: 0,
  paused: false,
};

try {
  ui.best = Number(window.localStorage.getItem('sunnybrook-garden.best') || '0') || 0;
} catch {
  ui.best = 0;
}

function saveBest() {
  const earned = world.state.earned;
  if (earned > ui.best) {
    ui.best = earned;
    try {
      window.localStorage.setItem('sunnybrook-garden.best', String(earned));
    } catch {
      // Best score is a nicety; a blocked storage never breaks the game.
    }
  }
}

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale * window.devicePixelRatio);
  canvas.height = Math.round(FIELD.height * scale * window.devicePixelRatio);
  canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function cycleSeed() {
  const order = ['lettuce', 'carrot', 'tomato', 'sunflower', 'strawberry', 'pumpkin'];
  const index = order.indexOf(ui.selectedSeed);
  ui.selectedSeed = order[(index + 1) % order.length];
  ui.tool = 'seed';
}

function applyToolToPlot(index) {
  const state = world.state;
  if (ui.tool === 'seed') {
    const result = world.plant(index, ui.selectedSeed);
    if (result === 'ok') audio.plant();
    else if (result === 'no-seed') audio.error();
    else audio.error();
  } else if (ui.tool === 'water') {
    if (world.water(index) === 'ok') audio.water();
    else audio.error();
  } else if (ui.tool === 'harvest') {
    const result = world.harvest(index);
    if (typeof result === 'string' && result !== 'empty' && result !== 'growing') audio.harvest();
    else audio.error();
  }
}

function endDay() {
  const event = world.endDay();
  audio.dayEnd();
  if (event === EVENT_YEAR_OVER) {
    saveBest();
    ui.screen = SCREEN_OVER;
    status.textContent = `The year is over. You earned ${world.state.earned} coins.`;
  } else if (event === EVENT_DAY) {
    status.textContent = `Day ${world.state.day}, ${world.season().name}. ${world.state.weatherLabel}.`;
  }
}

function handleClick(point) {
  audio.unlock();
  if (ui.screen === SCREEN_TITLE) {
    ui.screen = SCREEN_PLAY;
    status.textContent = 'Growing season started. Plant seeds with the seed tool.';
    return;
  }
  if (ui.screen === SCREEN_OVER) return;
  const hit = hitTest(point.x, point.y, world);
  if (!hit) return;
  if (hit.type === 'plot') {
    applyToolToPlot(hit.index);
  } else if (hit.type === 'seed') {
    ui.selectedSeed = hit.crop;
    ui.tool = 'seed';
  } else if (hit.type === 'buy') {
    if (world.buySeed(hit.crop) === 'ok') audio.coin();
    else audio.error();
  } else if (hit.type === 'tool') {
    ui.tool = hit.tool;
  } else if (hit.type === 'endday') {
    endDay();
  } else if (hit.type === 'sell') {
    if (world.sellBasket() > 0) audio.coin();
    else audio.error();
  } else if (hit.type === 'mute') {
    world.state.muted = audio.toggleMute();
  }
}

let shotReady = false;
let time = 0;
let accumulator = 0;
let last = performance.now();

function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  time += elapsed;

  const actions = input.takeActions();
  const toolKey = input.takeToolKey();
  if (toolKey) ui.tool = toolKey;
  if (input.takeMute()) world.state.muted = audio.toggleMute();
  const click = input.takeClick();
  if (click) handleClick(click);

  if (actions & ACTION_CONFIRM) {
    audio.unlock();
    if (ui.screen === SCREEN_TITLE) {
      ui.screen = SCREEN_PLAY;
      status.textContent = 'Growing season started. Plant seeds with the seed tool.';
    }
  }
  if (actions & ACTION_PAUSE) ui.paused = !ui.paused;
  if (actions & ACTION_CYCLE_SEED) cycleSeed();
  if (actions & ACTION_SELL && ui.screen === SCREEN_PLAY) {
    if (world.sellBasket() > 0) audio.coin();
  }
  if (actions & ACTION_END_DAY && ui.screen === SCREEN_PLAY) endDay();
  if (actions & ACTION_RESTART && ui.screen === SCREEN_OVER) {
    world.reset();
    ui.screen = SCREEN_TITLE;
  }

  // Arrow keys move the watering-can cursor across the beds.
  const direction = input.direction();
  if ((direction.x !== 0 || direction.y !== 0) && ui.screen === SCREEN_PLAY) {
    ui.mouse.x = Math.max(0, Math.min(FIELD.width, ui.mouse.x + direction.x * 420 * elapsed));
    ui.mouse.y = Math.max(0, Math.min(FIELD.height, ui.mouse.y + direction.y * 420 * elapsed));
  }
  ui.hoverPlot = ui.screen === SCREEN_PLAY ? plotAtPoint(ui.mouse.x, ui.mouse.y) : -1;

  // Holding the mouse down with the watering can waters the plot under it.
  if (ui.mouse.down && ui.screen === SCREEN_PLAY && ui.tool === 'water') {
    const plot = plotAtPoint(ui.mouse.x, ui.mouse.y);
    if (plot >= 0) world.water(plot);
  }

  if (!ui.paused) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
    }
  }

  draw(ctx, world, ui, time);
  if (shot && !shotReady) {
    shotReady = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

if (shot) {
  const staged = stageShot(shot, world);
  ui.screen = staged.screen;
  ui.tool = staged.tool;
  ui.best = staged.best;
  ui.mouse.x = staged.mouse.x;
  ui.mouse.y = staged.mouse.y;
  ui.mouse.down = staged.mouse.down;
  status.textContent = `Sunnybrook Garden, ${shot} scene.`;
} else {
  world.reset();
}
requestAnimationFrame(frame);
