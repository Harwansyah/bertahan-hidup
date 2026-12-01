// The screenshot scenes behind ?shot=dawn|gather|night|build. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (walk to the nearest resource and gather it, build a campfire when it can, stay near the
// fire at night and swing the axe at wolves), so the frame is what a short game really looks
// like and the same seed always gives the same frame.
import { DAY_LEN, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const DAWN_SECONDS = 6;
const GATHER_SECONDS = 12;
const NIGHT_SECONDS = 52;
const BUILD_SECONDS = 44;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** The pilot's input for one step, from the live state. */
function pilot(state, world, eatCd) {
  const p = state.player;
  const input = { mx: 0, my: 0, gather: false, build: false, attack: false, eat: false };

  // Eat a berry when hungry (pilot-side cooldown so it eats one at a time).
  if (p.hunger < 50 && state.inv.berry > 0 && eatCd.value <= 0) {
    input.eat = true;
    eatCd.value = 2;
  }

  // A wolf close by: face it and swing.
  let wolf = null;
  let wolfD = Infinity;
  for (const w of state.wolves) {
    if (!w.active) continue;
    const d = dist(p.x, p.y, w.x, w.y);
    if (d < wolfD) {
      wolfD = d;
      wolf = w;
    }
  }
  if (wolf !== null && wolfD < 90) {
    input.attack = true;
    const dx = wolf.x - p.x;
    const dy = wolf.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    input.mx = dx / d;
    input.my = dy / d;
    return input;
  }

  // At dusk and night, stay by the campfire; without one, head for the middle of the field.
  if (world.isNight() || world.dayT() > 0.45) {
    const fire = state.fires.find((f) => f.active);
    const tx = fire ? fire.x : 640;
    const ty = fire ? fire.y - 40 : 360;
    const d = dist(p.x, p.y, tx, ty);
    if (d > 50) {
      input.mx = (tx - p.x) / d;
      input.my = (ty - p.y) / d;
    }
    return input;
  }

  // Build a campfire as soon as the materials are there.
  const fires = state.fires.filter((f) => f.active).length;
  if (fires === 0 && state.inv.wood >= 3 && state.inv.stone >= 2) {
    input.build = true;
    return input;
  }

  // Otherwise walk to the nearest resource and gather it.
  let target = null;
  let targetD = Infinity;
  for (const r of state.resources) {
    if (!r.active) continue;
    const d = dist(p.x, p.y, r.x, r.y);
    if (d < targetD) {
      targetD = d;
      target = r;
    }
  }
  if (target === null) return input;
  if (targetD < PLAYER.gatherRange - 6) {
    input.gather = true;
    return input;
  }
  input.mx = (target.x - p.x) / targetD;
  input.my = (target.y - p.y) / targetD;
  return input;
}

function runFor(world, seconds, usePilot) {
  const eatCd = { value: 0 };
  for (let index = 0; index < seconds / STEP; index += 1) {
    if (eatCd.value > 0) eatCd.value -= STEP;
    const input = usePilot ? pilot(world.state, world, eatCd) : { mx: 0, my: 0, gather: false, build: false, attack: false, eat: false };
    if (world.step(STEP, input, false) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene (dawn, gather, night, build; any other name is dawn) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'gather') {
    runFor(world, GATHER_SECONDS, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'night') {
    runFor(world, NIGHT_SECONDS, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'build') {
    runFor(world, BUILD_SECONDS, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  for (let index = 0; index < DAWN_SECONDS / STEP; index += 1) {
    world.step(STEP, { mx: 0, my: 0, gather: false, build: false, attack: false, eat: false }, true);
  }
  return { screen: SCREEN_TITLE, best: 0 };
}

// Keep DAY_LEN referenced so a future day-length change touches this file too.
void DAY_LEN;
