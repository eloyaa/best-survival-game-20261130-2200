// Ember Isle — the island itself: seeded terrain, trees, rocks, berry bushes,
// mushrooms, a pond, and the campfires the player builds. Also owns the clock:
// the day counter, the time of day, and whether it is night.
import {
  BUSH_BERRIES, BUSH_REGROW, DAY_LENGTH, DAYS_TO_WIN, FIRE_FEED_SECONDS,
  FIRE_FUEL, FIRE_STONE_COST, FIRE_WOOD_COST, NIGHT_END, NIGHT_START,
  WORLD_H, WORLD_W,
} from './config.js';
import { clamp, distance, mulberry32, randFloat, randInt, randPick } from './random.js';

const POND = { x: 1850, y: 480, rx: 260, ry: 150 };

function scatter(rng, count, margin, minGap, placed) {
  const spots = [];
  let guard = 0;
  while (spots.length < count && guard < count * 40) {
    guard += 1;
    const x = randFloat(rng, margin, WORLD_W - margin);
    const y = randFloat(rng, margin, WORLD_H - margin);
    if (distance(x, y, POND.x, POND.y) < 330) continue;
    if (distance(x, y, WORLD_W / 2, WORLD_H / 2) < 120) continue;
    let clear = true;
    for (const other of placed) {
      if (distance(x, y, other.x, other.y) < minGap) { clear = false; break; }
    }
    if (!clear) continue;
    const spot = { x, y };
    spots.push(spot);
    placed.push(spot);
  }
  return spots;
}

/** A fresh island from a seed. */
export function createWorld(seed) {
  const rng = mulberry32(seed);
  const placed = [];
  const trees = scatter(rng, 72, 90, 70, placed).map((spot) => ({
    ...spot,
    kind: randPick(rng, ['pine', 'pine', 'oak']),
    radius: randInt(rng, 20, 26),
    hits: 0,
    sway: randFloat(rng, 0, Math.PI * 2),
  }));
  const rocks = scatter(rng, 26, 90, 90, placed).map((spot) => ({
    ...spot,
    radius: randInt(rng, 18, 30),
    hits: 0,
    shade: randFloat(rng, 0.85, 1.1),
  }));
  const bushes = scatter(rng, 22, 90, 80, placed).map((spot) => ({
    ...spot,
    radius: 20,
    berries: BUSH_BERRIES,
    regrow: 0,
  }));
  const mushrooms = scatter(rng, 16, 90, 90, placed).map((spot) => ({
    ...spot,
    radius: 10,
    taken: false,
  }));
  const flowers = scatter(rng, 90, 60, 40, placed).map((spot) => ({
    ...spot,
    color: randPick(rng, ['#e8e36a', '#e89ac0', '#ffffff', '#f2a65e']),
  }));

  return {
    seed,
    time: DAY_LENGTH * 0.08, // morning of day 1
    day: 1,
    trees,
    rocks,
    bushes,
    mushrooms,
    flowers,
    pond: POND,
    fires: [],
    particles: [],
    toasts: [],
    gathered: { wood: 0, stone: 0, berries: 0, mushrooms: 0 },
    built: 0,
    wolvesBeaten: 0,
  };
}

/** Fraction of the current day that has passed, 0..1. */
export function dayFraction(world) {
  return (world.time % DAY_LENGTH) / DAY_LENGTH;
}

/** 0 = full daylight, 1 = deepest night. */
export function darkness(world) {
  const f = dayFraction(world);
  if (f < NIGHT_START) return 0;
  if (f < NIGHT_START + 0.08) return (f - NIGHT_START) / 0.08;
  if (f < NIGHT_END) return 1;
  return 1 - (f - NIGHT_END) / (1 - NIGHT_END);
}

export function isNight(world) {
  return darkness(world) > 0.5;
}

export function isDay(world) {
  return darkness(world) < 0.5;
}

/** Advance the clock; returns true when a new day dawned. */
export function advanceClock(world, dt) {
  const before = world.day;
  world.time += dt;
  const day = Math.floor(world.time / DAY_LENGTH) + 1;
  if (day !== before) {
    world.day = day;
    return true;
  }
  return false;
}

/** True once the player has lived through the last night. */
export function hasWon(world) {
  return world.day > DAYS_TO_WIN;
}

/** Push a circle out of a solid obstacle; returns the corrected position. */
function pushOut(x, y, radius, ox, oy, oradius) {
  const d = distance(x, y, ox, oy);
  const min = radius + oradius;
  if (d >= min || d === 0) return { x, y };
  const push = (min - d) / d;
  return { x: x + (x - ox) * push, y: y + (y - oy) * push };
}

/** Resolve a mover against trees, rocks and the pond. */
export function collideWorld(world, x, y, radius) {
  let pos = { x: clamp(x, 40, WORLD_W - 40), y: clamp(y, 40, WORLD_H - 40) };
  for (const tree of world.trees) pos = pushOut(pos.x, pos.y, radius, tree.x, tree.y, tree.radius * 0.55);
  for (const rock of world.rocks) pos = pushOut(pos.x, pos.y, radius, rock.x, rock.y, rock.radius * 0.8);
  // The pond is an ellipse: approximate it with three overlapping circles.
  for (const c of [{ x: POND.x - 130, y: POND.y, r: 90 }, { x: POND.x, y: POND.y, r: 130 }, { x: POND.x + 130, y: POND.y, r: 90 }]) {
    pos = pushOut(pos.x, pos.y, radius, c.x, c.y, c.r);
  }
  return pos;
}

/** Nearest choppable/minable thing within reach of a point, or null. */
export function nearestResource(world, x, y, reach) {
  let best = null;
  let bestD = reach;
  for (const tree of world.trees) {
    const d = distance(x, y, tree.x, tree.y) - tree.radius;
    if (d < bestD) { bestD = d; best = { type: 'tree', target: tree }; }
  }
  for (const rock of world.rocks) {
    const d = distance(x, y, rock.x, rock.y) - rock.radius;
    if (d < bestD) { bestD = d; best = { type: 'rock', target: rock }; }
  }
  return best;
}

/** Nearest berry bush with fruit, within reach. */
export function nearestBush(world, x, y, reach) {
  let best = null;
  let bestD = reach;
  for (const bush of world.bushes) {
    if (bush.berries === 0) continue;
    const d = distance(x, y, bush.x, bush.y);
    if (d < bestD) { bestD = d; best = bush; }
  }
  return best;
}

/** Nearest lit campfire within radius, or null. */
export function nearestFire(world, x, y, radius) {
  let best = null;
  let bestD = radius;
  for (const fire of world.fires) {
    if (fire.fuel <= 0) continue;
    const d = distance(x, y, fire.x, fire.y);
    if (d < bestD) { bestD = d; best = fire; }
  }
  return best;
}

/** Build a campfire at a spot if the player can afford it. */
export function buildFire(world, inv, x, y) {
  if (inv.wood < FIRE_WOOD_COST || inv.stone < FIRE_STONE_COST) return null;
  inv.wood -= FIRE_WOOD_COST;
  inv.stone -= FIRE_STONE_COST;
  const fire = { x, y, fuel: FIRE_FUEL, maxFuel: FIRE_FUEL, flicker: Math.random() * 10 };
  world.fires.push(fire);
  world.built += 1;
  return fire;
}

/** Feed a log to a campfire. Returns true when a log was fed. */
export function feedFire(world, inv, fire) {
  if (inv.wood < 1) return false;
  inv.wood -= 1;
  fire.fuel = Math.min(fire.maxFuel, fire.fuel + FIRE_FEED_SECONDS);
  return true;
}

/** Tick bushes regrowing, fires burning down, toasts fading. */
export function tickWorld(world, dt) {
  for (const bush of world.bushes) {
    if (bush.berries === 0) {
      bush.regrow -= dt;
      if (bush.regrow <= 0) bush.berries = BUSH_BERRIES;
    }
  }
  for (const fire of world.fires) {
    if (fire.fuel > 0) fire.fuel = Math.max(0, fire.fuel - dt);
  }
  for (const particle of world.particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 160 * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const toast of world.toasts) toast.life -= dt;
  world.toasts = world.toasts.filter((t) => t.life > 0);
}

/** Add a floating pickup message. */
export function addToast(world, text, x, y) {
  world.toasts.push({ text, x, y, life: 1.6 });
}

/** Burst of small particles, e.g. wood chips or leaves. */
export function burst(world, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 90;
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      life: 0.5 + Math.random() * 0.4,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}
