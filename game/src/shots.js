// Ember Isle — screenshot scenes behind ?shot=day|night|craft|wolves. Each one
// plays the real rules forward from a fresh seeded world, steered by a small
// autopilot, so the frame is what real play looks like and the same seed
// always gives the same frame. The cover (day) shows gathering in daylight;
// night shows the lit campfire and the wolves closing in.
import { AXE_RANGE, DAY_LENGTH } from './config.js';
import { distance } from './random.js';
import { buildFire, nearestResource } from './world.js';
import { createWolf } from './entities.js';

const STEP = 1 / 60;

/** A scripted stand-in for the real keyboard/mouse input. */
function fakeInput() {
  const held = new Set();
  const pressed = new Set();
  return {
    held(action) {
      return held.has(action);
    },
    wasPressed(action) {
      return pressed.has(action);
    },
    mouseClicked() {
      return false;
    },
    mouseX() {
      return 640;
    },
    mouseY() {
      return 360;
    },
    moveVector() {
      let x = 0;
      let y = 0;
      if (held.has('left')) x -= 1;
      if (held.has('right')) x += 1;
      if (held.has('up')) y -= 1;
      if (held.has('down')) y += 1;
      if (x !== 0 && y !== 0) {
        x *= Math.SQRT1_2;
        y *= Math.SQRT1_2;
      }
      return { x, y };
    },
    endFrame() {
      pressed.clear();
    },
    steer(dx, dy) {
      held.clear();
      if (dx < -8) held.add('left');
      if (dx > 8) held.add('right');
      if (dy < -8) held.add('up');
      if (dy > 8) held.add('down');
    },
    press(action) {
      pressed.add(action);
    },
  };
}

/** Steer the player toward a point, swinging the axe when a target is in reach. */
function autopilot(game, input, target) {
  const player = game.player;
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  input.steer(dx, dy);
  if (distance(player.x, player.y, target.x, target.y) < AXE_RANGE + 10) {
    input.press('swing');
  }
}

/** Nearest tree to the player, or null. */
function nearestTree(game) {
  let best = null;
  let bestD = Infinity;
  for (const tree of game.world.trees) {
    const d = distance(game.player.x, game.player.y, tree.x, tree.y);
    if (d < bestD) { bestD = d; best = tree; }
  }
  return best;
}

/** Run the simulation forward for `seconds` with the autopilot steering. */
function playForward(game, update, input, seconds, pickTarget) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const target = pickTarget(game);
    if (target) autopilot(game, input, target);
    update(game, input, STEP);
    input.endFrame();
    if (game.over || game.won) break;
  }
}

function spawnWolvesAt(game, count, radius) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + 0.6;
    game.wolves.push(createWolf(
      game.player.x + Math.cos(angle) * radius,
      game.player.y + Math.sin(angle) * radius,
    ));
  }
}

function setNight(game, fraction) {
  game.world.time = DAY_LENGTH * fraction;
  game.nightHowled = true; // the scene is already night; no howl needed
}

/**
 * Set `game` to the named scene and leave it on the play screen.
 * Scenes: day (gathering in daylight), night (campfire and wolves),
 * craft (a fresh campfire by day), wolves (three wolves closing in).
 */
export function stageShot(name, game, update) {
  const input = fakeInput();
  game.reset();
  game.screen = 'play';

  if (name === 'night') {
    game.player.inv.wood = 8;
    game.player.inv.stone = 5;
    setNight(game, 0.72);
    buildFire(game.world, game.player.inv, game.player.x + 90, game.player.y + 40);
    spawnWolvesAt(game, 2, 420);
    playForward(game, update, input, 5, (g) => {
      const fire = g.world.fires[0];
      return fire ? { x: fire.x - 60, y: fire.y + 30 } : null;
    });
    return;
  }

  if (name === 'craft') {
    game.player.inv.wood = 11;
    game.player.inv.stone = 6;
    buildFire(game.world, game.player.inv, game.player.x + 80, game.player.y + 30);
    playForward(game, update, input, 2.5, (g) => {
      const fire = g.world.fires[0];
      return fire ? { x: fire.x - 50, y: fire.y + 20 } : null;
    });
    return;
  }

  if (name === 'wolves') {
    setNight(game, 0.8);
    game.player.inv.wood = 6;
    game.player.inv.stone = 4;
    spawnWolvesAt(game, 3, 260);
    playForward(game, update, input, 2.2, (g) => {
      // Stand and fight: swing at the nearest wolf.
      let best = null;
      let bestD = Infinity;
      for (const wolf of g.wolves) {
        const d = distance(g.player.x, g.player.y, wolf.x, wolf.y);
        if (d < bestD) { bestD = d; best = wolf; }
      }
      return best;
    });
    return;
  }

  // Default: day — gather wood from the nearest tree, then berries.
  playForward(game, update, input, 26, (g) => {
    if (g.player.inv.wood < 9) {
      const tree = nearestTree(g);
      return tree;
    }
    let best = null;
    let bestD = Infinity;
    for (const bush of g.world.bushes) {
      if (bush.berries === 0) continue;
      const d = distance(g.player.x, g.player.y, bush.x, bush.y);
      if (d < bestD) { bestD = d; best = bush; }
    }
    return best;
  });
  // End mid-swing at a tree so the axe reads in the frame.
  const tree = nearestTree(game);
  if (tree) {
    game.player.x = tree.x - 60;
    game.player.y = tree.y + 30;
    game.player.facing = Math.atan2(tree.y - game.player.y, tree.x - game.player.x);
    game.player.swing = 0.18;
    game.player.swingCooldown = 0.2;
  }
}
