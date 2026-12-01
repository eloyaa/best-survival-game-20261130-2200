// Ember Isle — the living things: the player (Rin, the stranded forager) and the
// grey wolves that hunt after dark. Movement, the axe swing, eating, and wolf AI.
import {
  AXE_COOLDOWN, AXE_DAMAGE, AXE_RANGE, BERRY_HEAL, BERRY_HUNGER, DAY_HEAL,
  FIRE_HEAL, FIRE_WARM_RADIUS, FIRE_WOLF_KEEPOUT, HUNGER_DRAIN, MUSHROOM_HUNGER,
  PLAYER_MAX_HP, PLAYER_MAX_HUNGER, PLAYER_RADIUS, PLAYER_SPEED, ROCK_HITS,
  ROCK_STONE, STARVE_DAMAGE, TREE_HITS, TREE_WOOD, WOLF_BITE_COOLDOWN,
  WOLF_DAMAGE, WOLF_HP, WOLF_RADIUS, WOLF_SPEED,
} from './config.js';
import { clamp, distance } from './random.js';
import {
  addToast, buildFire, burst, collideWorld, feedFire, isDay, nearestBush,
  nearestFire, nearestResource,
} from './world.js';

/** A fresh player at the island's centre clearing. */
export function createPlayer() {
  return {
    x: 1280, y: 900,
    hp: PLAYER_MAX_HP,
    hunger: PLAYER_MAX_HUNGER,
    facing: -Math.PI / 2,
    swing: 0, // seconds left in the axe swing animation
    swingCooldown: 0,
    swingHitDone: false,
    hurtFlash: 0,
    inv: { wood: 0, stone: 0, berries: 2, mushrooms: 0 },
    steps: 0,
  };
}

/** A wolf stalking in from the dark. */
export function createWolf(x, y) {
  return {
    x, y,
    hp: WOLF_HP,
    biteCooldown: 0,
    flash: 0,
    phase: Math.random() * Math.PI * 2,
    howled: false,
  };
}

/** Aim the axe: toward the mouse when it moved, else the travel direction. */
function aimAngle(player, input, camera) {
  const mx = input.mouseX() + camera.x;
  const my = input.mouseY() + camera.y;
  if (distance(mx, my, player.x, player.y) > 40) {
    return Math.atan2(my - player.y, mx - player.x);
  }
  return player.facing;
}

/**
 * One simulation step for the player. `events` collects what happened this step
 * (chops, pickups, builds, bites) so the caller can play sounds and toasts.
 */
export function stepPlayer(player, world, wolves, input, camera, dt, events) {
  const move = input.moveVector();
  if (move.x !== 0 || move.y !== 0) {
    player.facing = Math.atan2(move.y, move.x);
    player.steps += dt;
  }
  const nx = player.x + move.x * PLAYER_SPEED * dt;
  const ny = player.y + move.y * PLAYER_SPEED * dt;
  const pos = collideWorld(world, nx, ny, PLAYER_RADIUS);
  player.x = pos.x;
  player.y = pos.y;

  player.swingCooldown = Math.max(0, player.swingCooldown - dt);
  player.swing = Math.max(0, player.swing - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt);

  // Hunger always drains; starving hurts.
  player.hunger = Math.max(0, player.hunger - HUNGER_DRAIN * dt);
  if (player.hunger <= 0) {
    player.hp = Math.max(0, player.hp - STARVE_DAMAGE * dt);
  }
  // Daylight and a warm fire mend the body while the belly is full.
  const nearFire = nearestFire(world, player.x, player.y, FIRE_WARM_RADIUS);
  if (player.hunger > 60 && player.hp > 0) {
    if (nearFire) player.hp = Math.min(PLAYER_MAX_HP, player.hp + FIRE_HEAL * dt);
    else if (isDay(world)) player.hp = Math.min(PLAYER_MAX_HP, player.hp + DAY_HEAL * dt);
  }

  // Axe swing: Space or a mouse click.
  const wantSwing = input.wasPressed('swing') || input.mouseClicked();
  if (wantSwing && player.swingCooldown <= 0) {
    player.facing = aimAngle(player, input, camera);
    player.swing = 0.28;
    player.swingCooldown = AXE_COOLDOWN;
    player.swingHitDone = false;
    events.push({ type: 'swing' });
  }
  if (player.swing > 0 && !player.swingHitDone) {
    player.swingHitDone = true;
    const hx = player.x + Math.cos(player.facing) * AXE_RANGE;
    const hy = player.y + Math.sin(player.facing) * AXE_RANGE;
    let hitSomething = false;
    for (const wolf of wolves) {
      if (distance(hx, hy, wolf.x, wolf.y) < AXE_RANGE * 0.7 + WOLF_RADIUS) {
        wolf.hp -= AXE_DAMAGE;
        wolf.flash = 0.25;
        hitSomething = true;
        events.push({ type: 'hitWolf', wolf });
      }
    }
    if (!hitSomething) {
      const found = nearestResource(world, hx, hy, AXE_RANGE);
      if (found) {
        hitSomething = true;
        if (found.type === 'tree') {
          found.target.hits += 1;
          burst(world, found.target.x, found.target.y - 10, '#8a5a2b', 8);
          if (found.target.hits >= TREE_HITS) {
            player.inv.wood += TREE_WOOD;
            world.gathered.wood += TREE_WOOD;
            addToast(world, `+${TREE_WOOD} wood`, found.target.x, found.target.y - 40);
            world.trees = world.trees.filter((t) => t !== found.target);
            burst(world, found.target.x, found.target.y - 20, '#5da244', 14);
            events.push({ type: 'chop', kind: 'tree' });
          } else {
            events.push({ type: 'chop', kind: 'tree' });
          }
        } else {
          found.target.hits += 1;
          burst(world, found.target.x, found.target.y - 10, '#9a9a9a', 8);
          if (found.target.hits >= ROCK_HITS) {
            player.inv.stone += ROCK_STONE;
            world.gathered.stone += ROCK_STONE;
            addToast(world, `+${ROCK_STONE} stone`, found.target.x, found.target.y - 40);
            world.rocks = world.rocks.filter((r) => r !== found.target);
            events.push({ type: 'chop', kind: 'rock' });
          } else {
            events.push({ type: 'chop', kind: 'rock' });
          }
        }
      }
    }
    if (!hitSomething) events.push({ type: 'whiff' });
  }

  // E: pick berries, or feed a log to a nearby fire.
  if (input.wasPressed('interact')) {
    const fire = nearestFire(world, player.x, player.y, 90);
    if (fire && player.inv.wood > 0) {
      if (feedFire(world, player.inv, fire)) {
        addToast(world, '+45s fire', fire.x, fire.y - 40);
        events.push({ type: 'feed' });
      }
    } else {
      const bush = nearestBush(world, player.x, player.y, 70);
      if (bush) {
        player.inv.berries += bush.berries;
        world.gathered.berries += bush.berries;
        addToast(world, `+${bush.berries} berries`, bush.x, bush.y - 30);
        bush.berries = 0;
        bush.regrow = 60;
        events.push({ type: 'pickup' });
      }
    }
  }

  // Mushrooms are picked up by walking over them.
  for (const shroom of world.mushrooms) {
    if (!shroom.taken && distance(player.x, player.y, shroom.x, shroom.y) < 30) {
      shroom.taken = true;
      player.inv.mushrooms += 1;
      world.gathered.mushrooms += 1;
      addToast(world, '+1 mushroom', shroom.x, shroom.y - 24);
      events.push({ type: 'pickup' });
    }
  }

  // B: build a campfire from wood and stone.
  if (input.wasPressed('build')) {
    const fire = buildFire(world, player.inv, player.x + Math.cos(player.facing) * 60, player.y + Math.sin(player.facing) * 60);
    if (fire) {
      addToast(world, 'Campfire built!', fire.x, fire.y - 40);
      events.push({ type: 'build' });
    } else {
      addToast(world, 'Need 5 wood + 3 stone', player.x, player.y - 40);
      events.push({ type: 'cannotBuild' });
    }
  }

  // F: eat a berry.
  if (input.wasPressed('eat')) {
    if (player.inv.berries > 0 && player.hunger < PLAYER_MAX_HUNGER) {
      player.inv.berries -= 1;
      player.hunger = Math.min(PLAYER_MAX_HUNGER, player.hunger + BERRY_HUNGER);
      player.hp = Math.min(PLAYER_MAX_HP, player.hp + BERRY_HEAL);
      events.push({ type: 'eat' });
    } else if (player.inv.mushrooms > 0 && player.hunger < PLAYER_MAX_HUNGER) {
      player.inv.mushrooms -= 1;
      player.hunger = Math.min(PLAYER_MAX_HUNGER, player.hunger + MUSHROOM_HUNGER);
      events.push({ type: 'eat' });
    }
  }

  player.hunger = clamp(player.hunger, 0, PLAYER_MAX_HUNGER);
  player.hp = clamp(player.hp, 0, PLAYER_MAX_HP);
}

/**
 * One simulation step for a wolf: stalk the player, keep clear of campfires,
 * bite when close. Returns 'dead' when the wolf was slain this step.
 */
export function stepWolf(wolf, world, player, dt, events) {
  wolf.biteCooldown = Math.max(0, wolf.biteCooldown - dt);
  wolf.flash = Math.max(0, wolf.flash - dt);
  wolf.phase += dt * 6;

  const fire = nearestFire(world, wolf.x, wolf.y, FIRE_WOLF_KEEPOUT);
  let tx = player.x;
  let ty = player.y;
  let speed = WOLF_SPEED;
  if (fire) {
    // A lit fire drives the wolf off: run away from it.
    const away = Math.atan2(wolf.y - fire.y, wolf.x - fire.x);
    tx = wolf.x + Math.cos(away) * 200;
    ty = wolf.y + Math.sin(away) * 200;
    speed = WOLF_SPEED * 1.15;
  }
  const d = distance(wolf.x, wolf.y, tx, ty);
  if (d > 4) {
    const step = Math.min(d, speed * dt);
    const nx = wolf.x + ((tx - wolf.x) / d) * step;
    const ny = wolf.y + ((ty - wolf.y) / d) * step;
    const pos = collideWorld(world, nx, ny, WOLF_RADIUS);
    wolf.x = pos.x;
    wolf.y = pos.y;
  }
  if (d < PLAYER_RADIUS + WOLF_RADIUS + 4 && wolf.biteCooldown <= 0) {
    wolf.biteCooldown = WOLF_BITE_COOLDOWN;
    player.hp = Math.max(0, player.hp - WOLF_DAMAGE);
    player.hurtFlash = 0.4;
    events.push({ type: 'bite' });
  }
  if (wolf.hp <= 0) {
    world.wolvesBeaten += 1;
    addToast(world, 'Wolf driven off!', wolf.x, wolf.y - 30);
    burst(world, wolf.x, wolf.y, '#8a8f98', 12);
    return 'dead';
  }
  return 'alive';
}

/** Keep wolves from piling onto one spot: push overlapping wolves apart. */
export function separateWolves(wolves) {
  for (let i = 0; i < wolves.length; i += 1) {
    for (let j = i + 1; j < wolves.length; j += 1) {
      const a = wolves[i];
      const b = wolves[j];
      const d = distance(a.x, a.y, b.x, b.y);
      const min = WOLF_RADIUS * 2 + 6;
      if (d < min && d > 0) {
        const push = (min - d) / 2 / d;
        const px = (a.x - b.x) * push;
        const py = (a.y - b.y) * push;
        a.x += px;
        a.y += py;
        b.x -= px;
        b.y -= py;
      }
    }
  }
}
