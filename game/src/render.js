// Emberfall Pact — everything the player sees, drawn in canvas code: the felt
// table, both hands, readable cards, life and energy, and the four screens.
// No images, no fonts from the network: system fonts and canvas paths only.
import { CARD_H, CARD_W, ENERGY_PER_TURN, HOUSES, CARDS, RIVALS, VIEW_H, VIEW_W } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSS = 'loss';
export const SCREEN_PAUSED = 'paused';

const GOLD = '#d9a441';
const PARCHMENT = '#f2e3c2';
const INK = '#2b2118';
const END_TURN_RECT = { x: 1090, y: 668, w: 150, h: 52 };

export function handLayout(hand) {
  const n = hand.length;
  const gap = 158;
  const total = n * CARD_W + (n - 1) * (gap - CARD_W);
  const x0 = (VIEW_W - total) / 2;
  return hand.map((_, i) => ({ x: x0 + i * gap, y: 556, w: CARD_W, h: CARD_H, index: i }));
}

export function endTurnRect() {
  return END_TURN_RECT;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function drawGlyph(ctx, glyph, cx, cy, s, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.09);
  ctx.lineCap = 'round';
  if (glyph === 'flame') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - s);
    ctx.bezierCurveTo(cx + s * 0.7, cy - s * 0.2, cx + s * 0.5, cy + s * 0.4, cx, cy + s * 0.7);
    ctx.bezierCurveTo(cx - s * 0.5, cy + s * 0.4, cx - s * 0.7, cy - s * 0.2, cx, cy - s);
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.3);
    ctx.bezierCurveTo(cx + s * 0.35, cy + s * 0.1, cx + s * 0.2, cy + s * 0.45, cx, cy + s * 0.5);
    ctx.bezierCurveTo(cx - s * 0.2, cy + s * 0.45, cx - s * 0.35, cy + s * 0.1, cx, cy - s * 0.3);
    ctx.fill();
  } else if (glyph === 'flake') {
    for (let i = 0; i < 3; i += 1) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(a) * s, cy - Math.sin(a) * s);
      ctx.lineTo(cx + Math.cos(a) * s, cy + Math.sin(a) * s);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (glyph === 'thorn') {
    ctx.beginPath();
    ctx.moveTo(cx, cy + s);
    ctx.quadraticCurveTo(cx - s * 0.7, cy, cx, cy - s);
    ctx.quadraticCurveTo(cx + s * 0.7, cy, cx, cy + s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.45, cy - s * 0.2);
    ctx.lineTo(cx - s * 0.9, cy - s * 0.55);
    ctx.moveTo(cx + s * 0.45, cy + s * 0.1);
    ctx.lineTo(cx + s * 0.9, cy - s * 0.25);
    ctx.stroke();
  } else { // gale
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx - s, cy + i * s * 0.45);
      ctx.quadraticCurveTo(cx, cy + i * s * 0.45 - s * 0.4, cx + s, cy + i * s * 0.45);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCardFace(ctx, cardId, x, y, w, h, opts = {}) {
  const card = CARDS[cardId];
  const house = HOUSES[card.house];
  const hover = opts.hover ?? 0;
  const yy = y - hover;
  ctx.save();
  if (opts.dim) ctx.globalAlpha = 0.55;
  // Parchment face with a house-coloured band.
  rr(ctx, x, yy, w, h, 12);
  ctx.fillStyle = PARCHMENT;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = house.dark;
  ctx.stroke();
  rr(ctx, x + 4, yy + 4, w - 8, 46, 9);
  ctx.fillStyle = house.color;
  ctx.fill();
  // Cost pip.
  ctx.beginPath();
  ctx.arc(x + 24, yy + 27, 17, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#7a5a17';
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(card.cost), x + 24, yy + 28);
  // Name.
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(card.name, x + 46, yy + 28);
  // Glyph.
  drawGlyph(ctx, house.glyph, x + w / 2, yy + 92, 26, house.color);
  ctx.fillStyle = house.dark;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(house.name.toUpperCase(), x + w / 2, yy + 132);
  // Effect text.
  ctx.fillStyle = INK;
  ctx.font = '13px Georgia, serif';
  const lines = wrapText(ctx, card.text, w - 22);
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, yy + 148 + i * 15));
  // Big numbers: damage / block at the foot.
  const eff = card.effect;
  const parts = [];
  if (eff.dmg) parts.push(`ATK ${eff.dmg * (eff.hits ?? 1)}`);
  if (eff.block) parts.push(`BLK ${eff.block}`);
  if (parts.length) {
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillStyle = house.dark;
    ctx.fillText(parts.join('   '), x + w / 2, yy + h - 14);
  }
  ctx.restore();
}

function drawCardBack(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = '#5a2a1e';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = GOLD;
  ctx.stroke();
  rr(ctx, x + 6, y + 6, w - 12, h - 12, 7);
  ctx.strokeStyle = 'rgba(217,164,65,0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawGlyph(ctx, 'flame', x + w / 2, y + h / 2, 18, GOLD);
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fill();
  if (frac > 0) {
    rr(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * Math.min(1, frac)), h - 4, (h - 4) / 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,235,180,0.8)';
  rr(ctx, x, y, w, h, h / 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

function drawTable(ctx, state, mouse, time) {
  // Felt table.
  const g = ctx.createRadialGradient(640, 380, 80, 640, 400, 760);
  g.addColorStop(0, '#2a6b45');
  g.addColorStop(0.6, '#1e4d33');
  g.addColorStop(1, '#0e2418');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Gold trim.
  ctx.strokeStyle = 'rgba(217,164,65,0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, VIEW_W - 20, VIEW_H - 20);
  // Ambient embers drifting up.
  ctx.save();
  for (let i = 0; i < 26; i += 1) {
    const px = (i * 137.5 + time * 12) % VIEW_W;
    const py = VIEW_H - ((i * 89.3 + time * 34) % VIEW_H);
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(time * 2 + i);
    ctx.fillStyle = i % 3 ? '#ffb199' : '#ffd76a';
    ctx.beginPath();
    ctx.arc(px, py, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Rival banner + life.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(state.rival.name, 640, 52);
  ctx.fillStyle = '#c9b18a';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText(state.rival.title, 640, 72);
  bar(ctx, 440, 82, 400, 24, state.enemy.hp / state.enemy.maxHp, '#c0392b',
    `${state.enemy.hp} / ${state.enemy.maxHp} HP${state.enemy.burn ? `  •  burn ${state.enemy.burn}` : ''}${state.enemy.block ? `  •  BLK ${state.enemy.block}` : ''}`);
  // Rival intent.
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText(state.intent, 640, 128);

  // Rival hand: face-down backs.
  const backs = Math.min(5, Math.max(1, state.enemyHand.length));
  const bw = 74, bh = 104;
  const bx0 = 640 - (backs * (bw + 8)) / 2;
  for (let i = 0; i < backs; i += 1) drawCardBack(ctx, bx0 + i * (bw + 8), 140, bw, bh);

  // Centre: last played cards, small.
  ctx.fillStyle = '#c9b18a';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('LAST PLAYED', 60, 268);
  state.played.slice(0, 4).forEach((p, i) => {
    ctx.fillStyle = p.by === 'player' ? '#ffe9b0' : '#ffb199';
    ctx.font = '14px Georgia, serif';
    ctx.fillText(`${p.by === 'player' ? 'You' : state.rival.name}: ${p.label}`, 60, 290 + i * 20);
  });
  // Log, right side.
  ctx.fillStyle = '#c9b18a';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('TABLE TALK', 1000, 268);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#e8dcc0';
  state.log.slice(0, 5).forEach((line, i) => {
    wrapText(ctx, line, 220).slice(0, 2).forEach((l, j) => ctx.fillText(l, 1000, 290 + i * 36 + j * 16));
  });

  // Rival indicator: which rival of three.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`Rival ${state.rivalIndex + 1} of 3`, 640, 300);
  RIVALS.forEach((r, i) => {
    ctx.beginPath();
    ctx.arc(600 + i * 40, 318, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < state.stats.rivalsBeaten ? GOLD : i === state.rivalIndex ? '#ff5d5d' : 'rgba(255,255,255,0.25)';
    ctx.fill();
  });

  // Player life + block, bottom left, above the hand so the cards never cover it.
  bar(ctx, 40, 516, 300, 26, state.player.hp / state.player.maxHp, '#4caf6d',
    `YOU  ${state.player.hp} / ${state.player.maxHp} HP${state.player.burn ? `  •  burn ${state.player.burn}` : ''}${state.player.block ? `  •  BLK ${state.player.block}` : ''}`);
  // Energy pips.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('ENERGY', 40, 508);
  for (let i = 0; i < ENERGY_PER_TURN; i += 1) {
    ctx.beginPath();
    ctx.arc(120 + i * 30, 502, 10, 0, Math.PI * 2);
    ctx.fillStyle = i < state.energy ? '#4fc3f7' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#bfe6f7';
    ctx.stroke();
  }
  // Gold + deck counts.
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(`Gold ${state.gold}`, 40, 730);
  ctx.fillStyle = '#c9b18a';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`Deck ${state.drawPile.length}   Discard ${state.discardPile.length}   Turn ${state.turn}`, 40, 754);

  // End Turn button.
  const b = END_TURN_RECT;
  const hoverBtn = mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fillStyle = hoverBtn ? '#e8b95a' : GOLD;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#7a5a17';
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('END TURN', b.x + b.w / 2, b.y + b.h / 2 + 1);
  ctx.textBaseline = 'alphabetic';

  // Player hand.
  const layout = handLayout(state.hand);
  layout.forEach((r) => {
    const hover = mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h;
    const affordable = CARDS[state.hand[r.index]].cost <= state.energy;
    drawCardFace(ctx, state.hand[r.index], r.x, r.y, r.w, r.h, { hover: hover ? 18 : 0, dim: !affordable });
    if (hover) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = '13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Press ${r.index + 1} or click to play`, r.x + r.w / 2, r.y + r.h + 18);
    }
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = '#c9b18a';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Keys 1–5 play a card • Space ends the turn • P pauses • M mutes', 40, 782);

  // Floating combat text.
  ctx.textAlign = 'center';
  state.floats.forEach((f) => {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.4);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText(f.text, f.x, f.y - f.age * 46);
  });
  ctx.globalAlpha = 1;
}

function overlay(ctx, title, titleColor, lines, foot) {
  ctx.fillStyle = 'rgba(10,8,6,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  rr(ctx, 290, 150, 700, 480, 18);
  ctx.fillStyle = '#241a10';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = GOLD;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = titleColor;
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(title, 640, 250);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '17px Georgia, serif';
  lines.forEach((line, i) => ctx.fillText(line, 640, 310 + i * 30));
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText(foot, 640, 590);
}

function drawTitle(ctx, state, best, time) {
  drawTableBackdrop(ctx, time);
  ctx.textAlign = 'center';
  drawGlyph(ctx, 'flame', 640, 150, 44, '#e8542f');
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('EMBERFALL', 640, 270);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('PACT', 640, 352);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('A card duel of cinders and nerve — beat three rivals, take the crown.', 640, 396);
  // How to play.
  rr(ctx, 340, 430, 600, 150, 14);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('HOW TO PLAY', 640, 462);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Each turn you get 3 energy. Play cards with keys 1–5 or a click.', 640, 492);
  ctx.fillText('Damage beats the rival\'s life; block soaks hits; burn sears over time.', 640, 518);
  ctx.fillText('Beat the Squire, the Knight and the Queen to win the Pact.', 640, 544);
  // Deck preview: five mini cards, scaled to fit under the panel.
  const preview = ['ember_strike', 'frostbind', 'thorn_volley', 'gale_draw', 'frost_nova'];
  preview.forEach((id, i) => {
    ctx.save();
    ctx.translate(640 - 5 * 76 + i * 158 + 74, 606);
    ctx.scale(0.58, 0.58);
    ctx.translate(-74, 0);
    drawCardFace(ctx, id, 0, 0, 148, 208, {});
    ctx.restore();
  });
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Press ENTER or click to begin', 640, 762);
  if (best > 0) {
    ctx.fillStyle = '#c9b18a';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`Best score: ${best}`, 640, 788);
  }
}

function drawTableBackdrop(ctx, time) {
  const g = ctx.createRadialGradient(640, 380, 80, 640, 400, 760);
  g.addColorStop(0, '#2a6b45');
  g.addColorStop(0.6, '#1e4d33');
  g.addColorStop(1, '#0e2418');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.strokeStyle = 'rgba(217,164,65,0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, VIEW_W - 20, VIEW_H - 20);
  ctx.save();
  for (let i = 0; i < 26; i += 1) {
    const px = (i * 137.5 + time * 12) % VIEW_W;
    const py = VIEW_H - ((i * 89.3 + time * 34) % VIEW_H);
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(time * 2 + i);
    ctx.fillStyle = i % 3 ? '#ffb199' : '#ffd76a';
    ctx.beginPath();
    ctx.arc(px, py, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(state, screen, best, mouse, time) {
      ctx.save();
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);
      if (state.shake > 0.3) {
        ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
      }
      if (screen === SCREEN_TITLE) drawTitle(ctx, state, best, time);
      else if (screen === SCREEN_PLAY) drawTable(ctx, state, mouse, time);
      else if (screen === SCREEN_WIN) {
        drawTable(ctx, state, mouse, time);
        overlay(ctx, 'THE PACT IS YOURS', '#ffd76a', [
          'The Ashen Queen falls. The Ember Crown is yours.',
          '',
          `Final score: ${state.gold + state.player.hp * 2 + state.stats.rivalsBeaten * 25}   •   Gold: ${state.gold}   •   Life left: ${state.player.hp}`,
          `Cards played: ${state.stats.cardsPlayed}   •   Damage dealt: ${state.stats.damageDealt}   •   Turns: ${state.stats.turns}`,
          `Rivals beaten: ${state.stats.rivalsBeaten} of 3`,
        ], 'Press R to play again');
      } else if (screen === SCREEN_LOSS) {
        drawTable(ctx, state, mouse, time);
        overlay(ctx, 'THE ASHES CLAIM YOU', '#ff7a5d', [
          `${state.rival.name} stands over the table, wreathed in smoke.`,
          '',
          `You fell to ${state.rival.name} — Rival ${state.rivalIndex + 1} of 3.`,
          `Gold kept: ${state.gold}   •   Cards played: ${state.stats.cardsPlayed}   •   Damage dealt: ${state.stats.damageDealt}`,
          `Rivals beaten: ${state.stats.rivalsBeaten} of 3   •   Turns: ${state.stats.turns}`,
        ], 'Press R to try again');
      } else if (screen === SCREEN_PAUSED) {
        drawTable(ctx, state, mouse, time);
        overlay(ctx, 'PAUSED', '#ffe9b0', ['The embers wait.', '', 'The table is exactly as you left it.'], 'Press P or Enter to resume');
      }
      ctx.restore();
    },
  };
}
