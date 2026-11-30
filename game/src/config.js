// EMBERFALL — configuration: one clear job, every number the game runs on.
// All tuning lives here so balance changes never touch the simulation files.
export const TILE = 48;
export const WORLD_TILES = 56;
export const WORLD_PX = WORLD_TILES * TILE;

export const VIEW_W = 1280;
export const VIEW_H = 800;

// A full day is 120 s: 75 s of daylight, 45 s of night.
export const DAY_LENGTH = 120;
export const DAYLIGHT = 75;

export const PLAYER = {
  radius: 16,
  speed: 185,
  maxHealth: 100,
  maxHunger: 100,
  gatherRange: 56,
  gatherCooldown: 0.35,
  attackRange: 78,
  attackArc: Math.PI * 0.55,
  attackCooldown: 0.45,
  invulnerable: 1.0,
};

export const FIRE = {
  maxFuel: 100,
  burnPerSecond: 1.0,
  burnRain: 2.0,
  feedWood: 25,
  baseRadius: 95,
  radiusPerFuel: 1.9,
  startFuel: 60,
};

export const LURKER = {
  radius: 15,
  speed: 58,
  damage: 12,
  attackCooldown: 1.2,
  lightFear: 0.92,
};

// Hunger drains 1 point every 2 s; starving drains 2 health a second.
export const HUNGER_DRAIN = 0.5;
export const STARVE_DAMAGE = 2;

export const COSTS = {
  fence: { wood: 2 },
  torch: { wood: 1, stone: 1 },
  spear: { wood: 2, stone: 1 },
};

export const YIELD = {
  tree: { wood: 2 },
  mushroom: { mushroom: 1 },
  rock: { stone: 1 },
};

export const SCORES = {
  day: 100,
  lurker: 25,
  gather: 1,
};

// Rain: seeded schedule, starts on day 2, in 20 s bursts.
export const RAIN = {
  firstDay: 2,
  burstSeconds: 20,
  gapSeconds: 55,
};

export const COLORS = {
  grass: ['#3d6b35', '#466f38', '#385f31', '#4a753c'],
  marsh: ['#2e4f3a', '#33543f'],
  mud: '#5d4a33',
  path: '#6b5a41',
  tree: '#1e4d24',
  treeTop: '#2f7a33',
  rock: '#8a8d90',
  mushroom: '#d95f4b',
  player: '#e8c15a',
  cloak: '#7a4a2b',
  lurker: '#14121f',
  lurkerEye: '#ffcf3f',
  fireCore: '#ffd23f',
  fireMid: '#ff8c1a',
  fireEdge: '#e63d12',
  hudBg: 'rgba(12, 16, 10, 0.72)',
  hudText: '#f2ead8',
  hudAccent: '#ffcf3f',
};
