// Everything the player sees: the garden beds, the crops at each growth stage,
// the watering can in the player's hand, the seed and harvest inventory, and
// the season calendar. All drawing is plain canvas 2D, no images, so the game
// needs no asset files and the screenshots are renders of this code alone.
import { BEDS, CROPS, CROP_ORDER, DAYS_PER_SEASON, FIELD, FONT, PALETTE, SEASONS, TOOLS, TOOL_LABEL } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_OVER = 2;

/** Geometry the draw code and the click code share, so a click lands where it looks. */
export const UI = {
  topBar: { x: 0, y: 0, w: FIELD.width, h: 64 },
  leftPanel: { x: 10, y: 76, w: 158, h: 452 },
  rightPanel: { x: 1024, y: 76, w: 246, h: 452 },
  seedRow: { x: 18, y: 112, w: 142, h: 60, gap: 6 },
  toolBar: { x: 176, y: 596, w: 834, h: 76 },
  endDay: { x: 1088, y: 596, w: 182, h: 76 },
  sell: { x: 1036, y: 396, w: 222, h: 56 },
  message: { x: 176, y: 548, w: 834, h: 34 },
  mute: { x: 1232, y: 12, w: 36, h: 36 },
};

function roundRect(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function leaf(ctx, x, y, length, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(length / 2, 0, length / 2, length / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One crop plant, drawn at plot centre (cx, cy is the soil line) at a growth stage. */
function drawCrop(ctx, cropId, stage, cx, cy, time) {
  const crop = CROPS[cropId];
  const sway = Math.sin(time * 1.6 + cx * 0.05) * 0.05;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sway);
  if (stage === 0) {
    // A fresh seed: two tiny leaves over a dotted row.
    ctx.fillStyle = '#5a3d24';
    ctx.beginPath();
    ctx.arc(-6, -2, 2.5, 0, Math.PI * 2);
    ctx.arc(0, -2, 2.5, 0, Math.PI * 2);
    ctx.arc(6, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, -3, -4, 12, -2.4, crop.leaf);
    leaf(ctx, 3, -4, 12, -0.7, crop.leaf);
  } else if (stage === 1) {
    // Sprout: a short stem with a pair of leaves.
    ctx.strokeStyle = '#3e7d32';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -16);
    ctx.stroke();
    leaf(ctx, 0, -14, 18, -2.5, crop.leaf);
    leaf(ctx, 0, -14, 18, -0.6, crop.leaf);
    leaf(ctx, 0, -10, 14, -1.9, crop.leaf);
  } else if (stage === 2) {
    // Growing: a bushy plant, still without fruit.
    ctx.strokeStyle = '#2f6b2a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -26);
    ctx.stroke();
    leaf(ctx, 0, -24, 26, -2.6, crop.leaf);
    leaf(ctx, 0, -24, 26, -0.5, crop.leaf);
    leaf(ctx, 0, -18, 22, -2.1, crop.leaf);
    leaf(ctx, 0, -18, 22, -1.0, crop.leaf);
    leaf(ctx, 0, -12, 18, -1.57, crop.leaf);
  } else {
    // Mature: each crop shows its own harvest.
    drawMature(ctx, cropId, crop);
  }
  ctx.restore();
}

function drawMature(ctx, cropId, crop) {
  if (cropId === 'lettuce') {
    ctx.fillStyle = '#8fd14f';
    ctx.beginPath();
    ctx.arc(0, -12, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a8e063';
    ctx.beginPath();
    ctx.arc(-6, -16, 13, 0, Math.PI * 2);
    ctx.arc(7, -15, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9f29b';
    ctx.beginPath();
    ctx.arc(0, -18, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropId === 'carrot') {
    leaf(ctx, 0, -8, 26, -2.5, crop.leaf);
    leaf(ctx, 0, -8, 26, -0.6, crop.leaf);
    leaf(ctx, 0, -8, 20, -1.57, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.lineTo(9, -4);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
  } else if (cropId === 'tomato') {
    ctx.strokeStyle = '#2f6b2a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -30);
    ctx.stroke();
    leaf(ctx, 0, -26, 22, -2.4, crop.leaf);
    leaf(ctx, 0, -26, 22, -0.7, crop.leaf);
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy, r] of [[-11, -14, 8], [10, -18, 8], [0, -28, 7]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ff8a80';
    ctx.beginPath();
    ctx.arc(-13, -16, 2.5, 0, Math.PI * 2);
    ctx.arc(8, -20, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropId === 'sunflower') {
    ctx.strokeStyle = '#2f6b2a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -52);
    ctx.stroke();
    leaf(ctx, 0, -26, 24, -2.5, crop.leaf);
    leaf(ctx, 0, -26, 24, -0.6, crop.leaf);
    ctx.fillStyle = crop.fruit;
    for (let petal = 0; petal < 10; petal += 1) {
      const angle = (petal / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(angle) * 15, -58 + Math.sin(angle) * 15, 8, 4, angle, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6d4c41';
    ctx.beginPath();
    ctx.arc(0, -58, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropId === 'strawberry') {
    leaf(ctx, 0, -10, 26, -2.6, crop.leaf);
    leaf(ctx, 0, -10, 26, -0.5, crop.leaf);
    leaf(ctx, 0, -10, 22, -1.57, crop.leaf);
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-12, -8], [11, -10], [0, -4]]) {
      ctx.beginPath();
      ctx.moveTo(dx, dy - 7);
      ctx.quadraticCurveTo(dx + 7, dy + 2, dx, dy + 8);
      ctx.quadraticCurveTo(dx - 7, dy + 2, dx, dy - 7);
      ctx.fill();
    }
  } else if (cropId === 'pumpkin') {
    ctx.strokeStyle = '#2f6b2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(10, -12, 18, -8);
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(0, -10, 24, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d35400';
    ctx.lineWidth = 2;
    for (const dx of [-11, 0, 11]) {
      ctx.beginPath();
      ctx.ellipse(dx, -10, 5, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#7cb342';
    ctx.fillRect(-2, -30, 4, 8);
  }
}

/** The watering can the player holds, drawn at the cursor with its spout tipped. */
function drawWateringCan(ctx, x, y, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.12);
  // Spout, tipped down to the left.
  ctx.strokeStyle = '#8d9aa5';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-16, -6);
  ctx.lineTo(-34, 4);
  ctx.stroke();
  ctx.fillStyle = '#8d9aa5';
  ctx.beginPath();
  ctx.arc(-36, 5, 6, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = '#5b8c5a';
  roundRect(ctx, -18, -22, 40, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#4a7a49';
  ctx.fillRect(-18, -22, 40, 7);
  // Handle.
  ctx.strokeStyle = '#3e6b3d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(26, -7, 12, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  // Water drops while pouring.
  if (pouring) {
    ctx.fillStyle = '#4aa8e0';
    for (const [dx, dy, r] of [[-40, 16, 3], [-34, 26, 2.5], [-44, 30, 2]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSun(ctx, x, y, radius) {
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd54f';
  ctx.lineWidth = 4;
  for (let ray = 0; ray < 8; ray += 1) {
    const angle = (ray / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * (radius + 5), y + Math.sin(angle) * (radius + 5));
    ctx.lineTo(x + Math.cos(angle) * (radius + 13), y + Math.sin(angle) * (radius + 13));
    ctx.stroke();
  }
}

function drawCloud(ctx, x, y, scale, colour = '#ffffff') {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, 16 * scale, 0, Math.PI * 2);
  ctx.arc(x + 16 * scale, y - 6 * scale, 13 * scale, 0, Math.PI * 2);
  ctx.arc(x + 32 * scale, y, 15 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 14 * scale, y, 60 * scale, 12 * scale);
}

/** Plot rectangle for bed row and column, in logical coordinates. */
export function plotRect(row, col) {
  return {
    x: BEDS.x + col * (BEDS.plot + BEDS.gap),
    y: BEDS.y + row * 140,
    w: BEDS.plot,
    h: BEDS.plot,
  };
}

function drawTopBar(ctx, world, ui) {
  const state = world.state;
  const season = world.season();
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, FIELD.width, 64);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 62, FIELD.width, 2);

  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 26px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Sunnybrook Garden', 16, 32);

  // Season calendar: name, day dots, and a progress bar across the year.
  const dayInSeason = world.dayInSeason();
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${season.name}  ·  Day ${dayInSeason} of ${DAYS_PER_SEASON}`, 640, 22);
  for (let dot = 0; dot < DAYS_PER_SEASON; dot += 1) {
    ctx.fillStyle = dot < dayInSeason ? season.tint : '#d8cfb8';
    ctx.beginPath();
    ctx.arc(560 + dot * 24, 46, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  const yearProgress = (state.day - 1) / (DAYS_PER_SEASON * SEASONS.length);
  ctx.fillStyle = '#e5dcc3';
  roundRect(ctx, 760, 40, 180, 10, 5);
  ctx.fill();
  ctx.fillStyle = season.tint;
  roundRect(ctx, 760, 40, 180 * yearProgress, 10, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('Year progress', 760, 66);

  // Coins, weather, mute.
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(1008, 32, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d6e00';
  ctx.font = `bold 16px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('C', 1008, 33);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 22px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${state.coins}`, 1030, 33);
  if (state.weather === 'sunny') drawSun(ctx, 1140, 32, 13);
  else if (state.weather === 'cloudy') drawCloud(ctx, 1122, 30, 0.8, '#cfd8dc');
  else {
    drawCloud(ctx, 1122, 26, 0.8, '#b0bec5');
    ctx.strokeStyle = '#4aa8e0';
    ctx.lineWidth = 2;
    for (const dx of [0, 10, 20]) {
      ctx.beginPath();
      ctx.moveTo(1126 + dx, 44);
      ctx.lineTo(1122 + dx, 52);
      ctx.stroke();
    }
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  ctx.fillText(state.weatherLabel, 1168, 33);
  ctx.fillStyle = state.muted ? '#b0bec5' : PALETTE.panelEdge;
  roundRect(ctx, UI.mute.x, UI.mute.y, UI.mute.w, UI.mute.h, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `16px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(state.muted ? '✕' : '♪', UI.mute.x + 18, UI.mute.y + 19);
}

function drawSeedPanel(ctx, world, ui) {
  const state = world.state;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, UI.leftPanel.x, UI.leftPanel.y, UI.leftPanel.w, UI.leftPanel.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, UI.leftPanel.x, UI.leftPanel.y, UI.leftPanel.w, UI.leftPanel.h, 12);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 17px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('Seed Pouch', UI.leftPanel.x + 12, UI.leftPanel.y + 24);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('Click a seed to plant it.', UI.leftPanel.x + 12, UI.leftPanel.y + 42);
  ctx.fillText('“+” buys one more.', UI.leftPanel.x + 12, UI.leftPanel.y + 58);

  CROP_ORDER.forEach((cropId, index) => {
    const crop = CROPS[cropId];
    const row = {
      x: UI.seedRow.x,
      y: UI.seedRow.y + index * (UI.seedRow.h + UI.seedRow.gap),
      w: UI.seedRow.w,
      h: UI.seedRow.h,
    };
    const selected = ui.selectedSeed === cropId && ui.tool === 'seed';
    const count = state.seeds[cropId] ?? 0;
    ctx.fillStyle = selected ? '#e8f5d6' : count > 0 ? '#ffffff' : '#f3ead2';
    roundRect(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#5b8c5a';
      ctx.lineWidth = 2;
      roundRect(ctx, row.x, row.y, row.w, row.h, 8);
      ctx.stroke();
    }
    // A tiny seed packet swatch.
    ctx.fillStyle = crop.leaf;
    roundRect(ctx, row.x + 8, row.y + 12, 26, 34, 4);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(row.x + 21, row.y + 26, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = count > 0 ? PALETTE.text : PALETTE.muted;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, row.x + 40, row.y + 20);
    ctx.font = `13px ${FONT}`;
    ctx.fillText(`×${count}  ·  ${crop.days}d`, row.x + 42, row.y + 38);
    ctx.fillStyle = crop.season === world.season().name ? '#2e7d32' : PALETTE.muted;
    ctx.font = `11px ${FONT}`;
    ctx.fillText(crop.season === world.season().name ? '★ ×2 bonus' : `${crop.season} crop`, row.x + 42, row.y + 52);
    // Buy button: a tall button with the price inside it.
    ctx.fillStyle = state.coins >= crop.seed ? '#ffe082' : '#e0d9c4';
    roundRect(ctx, row.x + row.w - 32, row.y + 8, 24, 44, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('+', row.x + row.w - 20, row.y + 25);
    ctx.font = `11px ${FONT}`;
    ctx.fillText(`${crop.seed}c`, row.x + row.w - 20, row.y + 43);
  });
}

function drawBasketPanel(ctx, world) {
  const state = world.state;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, UI.rightPanel.x, UI.rightPanel.y, UI.rightPanel.w, UI.rightPanel.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, UI.rightPanel.x, UI.rightPanel.y, UI.rightPanel.w, UI.rightPanel.h, 12);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 17px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('Harvest Basket', UI.rightPanel.x + 12, UI.rightPanel.y + 24);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('Ripe crops go here.', UI.rightPanel.x + 12, UI.rightPanel.y + 42);
  ctx.fillText('Sell them for coins (S).', UI.rightPanel.x + 12, UI.rightPanel.y + 58);

  const entries = CROP_ORDER.filter((cropId) => (state.basket[cropId] ?? 0) > 0);
  if (entries.length === 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `italic 14px ${FONT}`;
    ctx.fillText('Nothing harvested yet.', UI.rightPanel.x + 12, UI.rightPanel.y + 96);
    ctx.fillText('Harvest a ripe crop', UI.rightPanel.x + 12, UI.rightPanel.y + 118);
    ctx.fillText('with the basket tool.', UI.rightPanel.x + 12, UI.rightPanel.y + 140);
  }
  entries.forEach((cropId, index) => {
    const crop = CROPS[cropId];
    const y = UI.rightPanel.y + 84 + index * 34;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(UI.rightPanel.x + 24, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name} ×${state.basket[cropId]}`, UI.rightPanel.x + 40, y + 5);
    ctx.textAlign = 'right';
    ctx.fillText(`${state.basket[cropId] * crop.sell}c`, UI.rightPanel.x + UI.rightPanel.w - 14, y + 5);
  });

  const value = world.basketValue();
  ctx.fillStyle = value > 0 ? '#ffe082' : '#e0d9c4';
  roundRect(ctx, UI.sell.x, UI.sell.y, UI.sell.w, UI.sell.h, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 18px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(value > 0 ? `Sell all · ${value} coins` : 'Sell all', UI.sell.x + UI.sell.w / 2, UI.sell.y + 35);

  // Season tip: which crop the season rewards — kept inside the panel.
  const season = world.season();
  const tipY = UI.sell.y + UI.sell.h + 14;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${season.name} favours ${CROPS[season.bonus].name}:`, UI.rightPanel.x + 12, tipY);
  ctx.fillText(`plant it now for a double harvest.`, UI.rightPanel.x + 12, tipY + 18);
  ctx.fillText(`Ready to pick: ${world.readyCount()} plots`, UI.rightPanel.x + 12, tipY + 36);
  ctx.fillText(`Harvested so far: ${state.harvested} crops`, UI.rightPanel.x + 12, tipY + 54);
}

function drawToolBar(ctx, world, ui) {
  const state = world.state;
  // Message line above the tools.
  ctx.fillStyle = 'rgba(255, 248, 231, 0.92)';
  roundRect(ctx, UI.message.x, UI.message.y, UI.message.w, UI.message.h, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.message, UI.message.x + 12, UI.message.y + 18);

  TOOLS.forEach((tool, index) => {
    const button = {
      x: UI.toolBar.x + index * 150,
      y: UI.toolBar.y,
      w: 140,
      h: UI.toolBar.h,
    };
    const selected = ui.tool === tool;
    ctx.fillStyle = selected ? '#cfe8b8' : PALETTE.panel;
    roundRect(ctx, button.x, button.y, button.w, button.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#5b8c5a' : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 3 : 2;
    roundRect(ctx, button.x, button.y, button.w, button.h, 10);
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${index + 1} · ${TOOL_LABEL[tool]}`, button.x + button.w / 2, button.y + 22);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    if (tool === 'seed') ctx.fillText(`Planting: ${CROPS[ui.selectedSeed].name} (Q)`, button.x + button.w / 2, button.y + 46);
    else if (tool === 'water') ctx.fillText('Click a planted plot', button.x + button.w / 2, button.y + 46);
    else ctx.fillText('Click a ripe crop', button.x + button.w / 2, button.y + 46);
  });

  // End Day button.
  ctx.fillStyle = '#7cb342';
  roundRect(ctx, UI.endDay.x, UI.endDay.y, UI.endDay.w, UI.endDay.h, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('End Day  (E)', UI.endDay.x + UI.endDay.w / 2, UI.endDay.y + 32);
  ctx.font = `13px ${FONT}`;
  ctx.fillText('Crops grow overnight', UI.endDay.x + UI.endDay.w / 2, UI.endDay.y + 56);
}

function drawBeds(ctx, world, ui, time) {
  const state = world.state;
  for (let row = 0; row < 3; row += 1) {
    const bedY = BEDS.y + row * 140;
    const bedW = BEDS.cols * BEDS.plot + (BEDS.cols - 1) * BEDS.gap;
    // Wooden frame.
    ctx.fillStyle = PALETTE.bedWood;
    roundRect(ctx, BEDS.x - 12, bedY - 12, bedW + 24, BEDS.plot + 24, 10);
    ctx.fill();
    for (let col = 0; col < BEDS.cols; col += 1) {
      const index = row * BEDS.cols + col;
      const plot = state.plots[index];
      const rect = plotRect(row, col);
      const wet = plot.moisture > 0;
      ctx.fillStyle = plot.crop ? (wet ? PALETTE.soilWet : PALETTE.soil) : PALETTE.soilDry;
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      // Soil furrows.
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.lineWidth = 2;
      for (const fy of [rect.y + 28, rect.y + 56]) {
        ctx.beginPath();
        ctx.moveTo(rect.x + 8, fy);
        ctx.lineTo(rect.x + rect.w - 8, fy);
        ctx.stroke();
      }
      if (plot.crop) {
        drawCrop(ctx, plot.crop, plot.stage, rect.x + rect.w / 2, rect.y + rect.h - 14, time);
        // Moisture bar under the plot.
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fillRect(rect.x + 8, rect.y + rect.h - 8, rect.w - 16, 4);
        ctx.fillStyle = PALETTE.water;
        ctx.fillRect(rect.x + 8, rect.y + rect.h - 8, (rect.w - 16) * (plot.moisture / 100), 4);
        if (plot.stage >= 3) {
          // Ripe: a soft golden glow so the player spots it at once.
          ctx.strokeStyle = 'rgba(242, 183, 5, 0.9)';
          ctx.lineWidth = 3;
          roundRect(ctx, rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 8);
          ctx.stroke();
        }
      }
      // Hover highlight for the plot under the cursor.
      if (ui.hoverPlot === index) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 2;
        roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 8);
        ctx.stroke();
      }
    }
  }
}

function drawHand(ctx, ui) {
  const { x, y } = ui.mouse;
  if (ui.tool === 'water') {
    drawWateringCan(ctx, x + 6, y - 6, ui.mouse.down);
  } else if (ui.tool === 'seed') {
    const crop = CROPS[ui.selectedSeed];
    ctx.fillStyle = crop.leaf;
    roundRect(ctx, x - 10, y - 14, 20, 26, 4);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x, y - 2, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Harvest basket in hand.
    ctx.fillStyle = '#b07a3f';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a5a28';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y + 2, 11, Math.PI, 0);
    ctx.stroke();
  }
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(30, 45, 25, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 340, 150, 600, 380, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, 340, 150, 600, 380, 16);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 44px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Sunnybrook Garden', 640, 220);
  ctx.font = `17px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Grow a garden through four seasons — plant, water, harvest, sell.', 640, 256);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `16px ${FONT}`;
  ctx.fillText('Click a plot to plant · 1/2/3 pick a tool · Q changes seed', 640, 310);
  ctx.fillText('E ends the day · S sells the basket · P pauses · M mutes', 640, 338);
  ctx.fillText('In-season crops harvest double. Winter grows slowly —', 640, 366);
  ctx.fillText('keep the soil wet and plan ahead.', 640, 394);
  ctx.fillStyle = '#5b8c5a';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('Click or press Space to start', 640, 452);
  if (best > 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT}`;
    ctx.fillText(`Best harvest so far: ${best} coins earned`, 640, 492);
  }
}

function drawOver(ctx, world, best) {
  const state = world.state;
  ctx.fillStyle = 'rgba(30, 45, 25, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 340, 150, 600, 380, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, 340, 150, 600, 380, 16);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 38px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('The year is over!', 640, 220);
  ctx.font = `18px ${FONT}`;
  ctx.fillText(`You earned ${state.earned} coins across 28 days.`, 640, 268);
  ctx.fillText(`Planted ${state.planted} seeds · watered ${state.watered} times`, 640, 300);
  ctx.fillText(`Harvested ${state.harvested} crops · best: ${best} coins`, 640, 332);
  ctx.fillStyle = '#5b8c5a';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('Press R to plant a new year', 640, 400);
}

/** Draw the whole game for the current screen. */
export function draw(ctx, world, ui, time) {
  const season = world.season();
  // Sky and grass.
  const sky = ctx.createLinearGradient(0, 0, 0, 420);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(1, '#e8f7d9');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 96, FIELD.width, FIELD.height - 96);
  ctx.fillStyle = PALETTE.grassDark;
  for (let tuft = 0; tuft < 40; tuft += 1) {
    const tx = (tuft * 97) % FIELD.width;
    const ty = 700 - ((tuft * 53) % 40);
    ctx.fillRect(tx, ty, 3, 6);
  }
  drawSun(ctx, 1180, 120, 26);
  drawCloud(ctx, 300, 100, 1.1);
  drawCloud(ctx, 700, 70, 0.8);
  drawCloud(ctx, 950, 130, 0.7);
  // A picket fence behind the beds.
  ctx.fillStyle = '#f5efe0';
  for (let picket = 0; picket < 22; picket += 1) {
    const px = 176 + picket * 40;
    ctx.fillRect(px, 92, 14, 34);
  }
  ctx.fillRect(170, 100, 900, 6);
  ctx.fillRect(170, 116, 900, 6);

  drawBeds(ctx, world, ui, time);
  drawTopBar(ctx, world, ui);
  drawSeedPanel(ctx, world, ui);
  drawBasketPanel(ctx, world);
  drawToolBar(ctx, world, ui);

  if (ui.screen === SCREEN_TITLE) drawTitle(ctx, world, ui.best);
  else if (ui.screen === SCREEN_OVER) drawOver(ctx, world, ui.best);
  else drawHand(ctx, ui);
}

/** Which plot, if any, the logical point (x, y) is over. */
export function plotAtPoint(x, y) {
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const rect = plotRect(row, col);
      if (x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h) {
        return row * 8 + col;
      }
    }
  }
  return -1;
}

/** What a click at logical (x, y) means, or null when it hits nothing actionable. */
export function hitTest(x, y, world) {
  const inRect = (rect) => x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
  const plot = plotAtPoint(x, y);
  if (plot >= 0) return { type: 'plot', index: plot };
  if (inRect(UI.mute)) return { type: 'mute' };
  if (inRect(UI.endDay)) return { type: 'endday' };
  if (inRect(UI.sell)) return { type: 'sell' };
  for (let index = 0; index < TOOLS.length; index += 1) {
    const button = { x: UI.toolBar.x + index * 150, y: UI.toolBar.y, w: 140, h: UI.toolBar.h };
    if (inRect(button)) return { type: 'tool', tool: TOOLS[index] };
  }
  for (let index = 0; index < CROP_ORDER.length; index += 1) {
    const row = {
      x: UI.seedRow.x,
      y: UI.seedRow.y + index * (UI.seedRow.h + UI.seedRow.gap),
      w: UI.seedRow.w,
      h: UI.seedRow.h,
    };
    if (inRect(row)) {
      const buy = { x: row.x + row.w - 32, y: row.y + 8, w: 24, h: 44 };
      if (inRect(buy)) return { type: 'buy', crop: CROP_ORDER[index] };
      return { type: 'seed', crop: CROP_ORDER[index] };
    }
  }
  return null;
}
