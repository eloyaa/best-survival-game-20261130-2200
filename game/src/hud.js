// Ember Isle — the HUD and the screens: health and hunger bars, the day dial,
// the inventory, the objective, and the title / pause / win / game-over screens.
import { DAYS_TO_WIN, PLAYER_MAX_HP, PLAYER_MAX_HUNGER, VIEW_H, VIEW_W } from './config.js';
import { darkness, dayFraction } from './world.js';

function bar(ctx, x, y, w, h, fraction, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x - 2, y - 2, w + 4, h + 4, 6);
  ctx.fill();
  ctx.fillStyle = '#2a2a2a';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, w * fraction), h, 5);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
}

function chip(ctx, x, y, icon, text) {
  ctx.font = 'bold 15px sans-serif';
  const w = ctx.measureText(`${icon} ${text}`).width + 18;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${text}`, x + 9, y + 15);
  return w;
}

/** The in-game HUD: bars, day dial, inventory, objective. */
export function drawHud(ctx, world, player, time) {
  ctx.textBaseline = 'alphabetic';
  // Health and hunger.
  bar(ctx, 20, 18, 260, 20, player.hp / PLAYER_MAX_HP, '#d23b3b', `❤ ${Math.ceil(player.hp)}`);
  bar(ctx, 20, 46, 260, 20, player.hunger / PLAYER_MAX_HUNGER, '#e8912d', `🍖 ${Math.ceil(player.hunger)}`);

  // Day dial: a sun that travels the sky, a moon after dusk.
  const f = dayFraction(world);
  const dark = darkness(world);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(VIEW_W - 210, 14, 190, 52, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(VIEW_W - 115, 52, 34, Math.PI, 0);
  ctx.stroke();
  const angle = Math.PI * (1 - f);
  const ox = VIEW_W - 115 + Math.cos(angle) * 34;
  const oy = 52 - Math.sin(angle) * 34;
  ctx.fillStyle = dark > 0.5 ? '#e8e4c8' : '#ffd23b';
  ctx.beginPath();
  ctx.arc(ox, oy, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Day ${world.day} / ${DAYS_TO_WIN}`, VIEW_W - 196, 36);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = dark > 0.5 ? '#c8d4f0' : '#ffe9a8';
  ctx.fillText(dark > 0.5 ? 'Night — stay by the fire' : 'Daylight — gather and build', VIEW_W - 196, 56);

  // Inventory chips.
  let x = 20;
  x += chip(ctx, x, 76, '🪵', `${player.inv.wood} wood`) + 8;
  x += chip(ctx, x, 76, '🪨', `${player.inv.stone} stone`) + 8;
  x += chip(ctx, x, 76, '🫐', `${player.inv.berries} berries`) + 8;
  x += chip(ctx, x, 76, '🍄', `${player.inv.mushrooms} mushrooms`) + 8;
  x += chip(ctx, x, 76, '🔥', `${world.fires.filter((f) => f.fuel > 0).length} fires`) + 8;

  // Objective line.
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 3;
  const objective = world.day > DAYS_TO_WIN
    ? 'You survived the Ember Isle!'
    : `Survive ${DAYS_TO_WIN} days — gather wood and stone, build a campfire (B), eat berries (F)`;
  ctx.strokeText(objective, 20, VIEW_H - 18);
  ctx.fillText(objective, 20, VIEW_H - 18);

  // Controls hint, faint.
  ctx.font = '12px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.textAlign = 'right';
  ctx.fillText('WASD move · Click / Space chop · E gather · B campfire · F eat · P pause', VIEW_W - 20, VIEW_H - 18);
  ctx.textAlign = 'left';
}

function panel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(10,14,28,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = accent;
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW_W / 2, 240);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW_W / 2, 300 + i * 32);
  });
  ctx.textAlign = 'left';
}

/** Title screen. */
export function drawTitle(ctx) {
  panel(ctx, 'EMBER ISLE', [
    'You washed up on a wild island with nothing but an axe.',
    'Gather wood and stone by day. Build a campfire before dark.',
    'The grey wolves hunt at night — and the fire keeps them back.',
    '',
    'WASD / arrows — move      Click / Space — swing the axe',
    'E — pick berries / feed the fire      B — build campfire (5 wood + 3 stone)',
    'F — eat a berry      P — pause      M — mute',
    '',
    'Survive 5 days to win. Click or press Enter to begin.',
  ], '#ffb347');
}

/** Pause screen. */
export function drawPause(ctx) {
  panel(ctx, 'PAUSED', ['Press P to keep surviving.'], '#c8d4f0');
}

/** Win screen. */
export function drawWin(ctx, world, player) {
  panel(ctx, 'YOU SURVIVED!', [
    `Five days on Ember Isle — ${world.gathered.wood} wood, ${world.gathered.stone} stone,`,
    `${world.gathered.berries} berries gathered, ${world.built} campfires built,`,
    `${world.wolvesBeaten} wolves driven off.`,
    '',
    'Press R to play again.',
  ], '#7ddc7d');
}

/** Game-over screen. */
export function drawGameOver(ctx, world, player) {
  const cause = player.hunger <= 0 ? 'Hunger took you in the dark.' : 'The wolves took you in the dark.';
  panel(ctx, 'THE ISLE KEEPS YOU', [
    cause,
    `You lasted ${world.day} day${world.day === 1 ? '' : 's'} — ${world.gathered.wood} wood, ${world.gathered.stone} stone,`,
    `${world.gathered.berries} berries gathered, ${world.built} campfires built.`,
    '',
    'Press R to try again.',
  ], '#d26060');
}
