// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One full day (dawn -> noon -> dusk -> night) in seconds. */
export const DAY_LEN = 75;
/** dayT >= NIGHT_START is night; wolves hunt then. */
export const NIGHT_START = 0.62;
/** dayT >= DUSK_START is dusk (light fading). */
export const DUSK_START = 0.5;

export const PLAYER = {
  width: 30,
  height: 38,
  speed: 230,
  invulnerable: 1.2,
  attackRange: 64,
  attackDamage: 34,
  attackCooldown: 0.45,
  gatherRange: 52,
  gatherTime: 0.55,
};

export const NEEDS = {
  hungerDrain: 0.55, // hunger per second
  starveDamage: 2.5, // health per second at 0 hunger
  berryHunger: 32,
  berryHeal: 6,
  meatHunger: 55,
  meatHeal: 12,
  fireHeal: 2.5, // health per second near a lit campfire
};

export const COST = { fireWood: 3, fireStone: 2, maxFires: 3 };
export const FIRE = { radius: 130, lightRadius: 190, life: 9999 };

export const WOLF = {
  speed: 150,
  speedPerDay: 8,
  maxSpeed: 210,
  hp: 68,
  biteDamage: 9,
  biteCooldown: 1.1,
  fleeTime: 3,
  meatDrop: 1,
};

export const RESOURCE = {
  tree: { hits: 3, yield: 2, yieldKind: 'wood' },
  rock: { hits: 3, yield: 2, yieldKind: 'stone' },
  bush: { hits: 2, yield: 3, yieldKind: 'berry' },
  mushroom: { hits: 1, yield: 2, yieldKind: 'berry' },
};

/** How many of each resource the world starts with. */
export const SPAWN = { tree: 7, rock: 5, bush: 6, mushroom: 4 };

export const SCORE = { day: 100, gather: 5, wolf: 25, build: 15 };

export const PALETTE = {
  grassA: '#4a7c3a',
  grassB: '#557f3d',
  grassNight: '#1d2f1a',
  pond: '#3f7f9e',
  pondNight: '#16303e',
  treeTrunk: '#6b4a2f',
  treeLeaf: '#2e6b2a',
  treeLeaf2: '#3a7d33',
  rock: '#8a8f96',
  rockDark: '#6e737a',
  berry: '#d43a4a',
  bush: '#2f6b2f',
  mushroomCap: '#c94f43',
  mushroomStem: '#e8dcc8',
  fireCore: '#ffb02e',
  fireOuter: '#ff6b1a',
  playerSkin: '#e8b98a',
  playerShirt: '#c9502e',
  playerPants: '#3a4a6b',
  playerHat: '#7a5a2e',
  wolf: '#7d838d',
  wolfDark: '#5b6068',
  wolfEye: '#ffb02e',
  panel: 'rgba(12, 18, 12, 0.72)',
  text: '#f2f5ea',
  muted: '#b8c4a8',
  hp: '#e5534b',
  hunger: '#f2c94c',
  night: 'rgba(8, 12, 34, 0.62)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'bertahan-hidup.best';
