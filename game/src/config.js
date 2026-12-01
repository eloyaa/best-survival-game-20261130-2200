// Ember Isle — tuning constants. One place for every number the game balances on,
// so the day length, costs and danger can be tuned without touching the logic.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2560;
export const WORLD_H = 1800;

export const SEED = 20261130;

export const DAY_LENGTH = 75; // seconds per day
export const NIGHT_START = 0.6; // fraction of the day when dusk begins
export const NIGHT_END = 0.97; // fraction when dawn breaks
export const DAYS_TO_WIN = 5;

export const PLAYER_SPEED = 175;
export const PLAYER_RADIUS = 15;
export const PLAYER_MAX_HP = 100;
export const PLAYER_MAX_HUNGER = 100;

export const AXE_RANGE = 72;
export const AXE_COOLDOWN = 0.35;
export const AXE_DAMAGE = 1;

export const TREE_HITS = 3;
export const TREE_WOOD = 3;
export const ROCK_HITS = 3;
export const ROCK_STONE = 2;
export const BUSH_BERRIES = 2;
export const BUSH_REGROW = 60; // seconds before a picked bush fruits again

export const FIRE_WOOD_COST = 5;
export const FIRE_STONE_COST = 3;
export const FIRE_LIGHT_RADIUS = 280;
export const FIRE_WARM_RADIUS = 150;
export const FIRE_WOLF_KEEPOUT = 150;
export const FIRE_FUEL = 150; // seconds a fresh campfire burns
export const FIRE_FEED_SECONDS = 45; // seconds one fed log adds

export const WOLF_HP = 3;
export const WOLF_SPEED = 128;
export const WOLF_RADIUS = 16;
export const WOLF_DAMAGE = 12;
export const WOLF_BITE_COOLDOWN = 1.0;

export const HUNGER_DRAIN = 0.45; // per second
export const STARVE_DAMAGE = 3; // health per second at zero hunger
export const BERRY_HUNGER = 30;
export const BERRY_HEAL = 5;
export const MUSHROOM_HUNGER = 12;
export const FIRE_HEAL = 3; // health per second near a lit fire, fed and safe
export const DAY_HEAL = 1.5; // health per second in daylight while well fed
