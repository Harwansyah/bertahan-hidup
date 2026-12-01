// The game's rules and state, with no drawing and no browser in it: a survivor in a
// day-night world, gathering wood, stone and berries, building campfires, eating to stay
// alive, and holding off wolves at night. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react without the world knowing about screens.
import { COST, DAY_LEN, DUSK_START, FIELD, FIRE, NEEDS, NIGHT_START, PLAYER, RESOURCE, SCORE, SPAWN, WOLF } from './config.js';

export const KIND_TREE = 0;
export const KIND_ROCK = 1;
export const KIND_BUSH = 2;
export const KIND_MUSHROOM = 3;

export const EVENT_GATHER = 1;
export const EVENT_BUILD = 2;
export const EVENT_HIT = 4;
export const EVENT_WOLF_DOWN = 8;
export const EVENT_EAT = 16;
export const EVENT_DAY = 32;
export const EVENT_NIGHT = 64;
export const EVENT_OVER = 128;

function dist(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

export function createWorld(random) {
  const player = {
    x: FIELD.width / 2, y: FIELD.height / 2, width: PLAYER.width, height: PLAYER.height,
    hp: 100, hunger: 100, facing: 1, invulnerable: 0, attackCd: 0, swing: 0,
  };
  const inv = { wood: 0, stone: 0, berry: 0, meat: 0 };
  const resources = [];
  const wolves = [];
  const fires = [];
  // A pond and a few grass tufts, fixed decoration (seeded, so screenshots repeat).
  const pond = { x: 1060, y: 610, rx: 130, ry: 58 };
  const tufts = [];
  for (let i = 0; i < 90; i += 1) tufts.push({ x: random() * FIELD.width, y: random() * FIELD.height });
  const stars = [];
  for (let i = 0; i < 70; i += 1) stars.push({ x: random() * FIELD.width, y: random() * FIELD.height * 0.6, r: 0.8 + random() * 1.4 });

  const state = {
    player, inv, resources, wolves, fires, pond, tufts, stars,
    score: 0, day: 1, elapsed: 0, gathered: 0, wolvesDown: 0, built: 0,
    wasNight: false, nightWolves: 0, message: '', messageT: 0,
  };

  function scatter(kind, count) {
    for (let i = 0; i < count; i += 1) {
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < 20; tries += 1) {
        x = 60 + random() * (FIELD.width - 120);
        y = 90 + random() * (FIELD.height - 160);
        const inPond = ((x - pond.x) / pond.rx) ** 2 + ((y - pond.y) / pond.ry) ** 2 < 1.6;
        const nearCentre = dist(x, y, FIELD.width / 2, FIELD.height / 2) < 90;
        if (!inPond && !nearCentre) break;
      }
      resources.push({ active: true, kind, x, y, hits: RESOURCE[kindName(kind)].hits, respawn: 0 });
    }
  }

  function kindName(kind) {
    return kind === KIND_TREE ? 'tree' : kind === KIND_ROCK ? 'rock' : kind === KIND_BUSH ? 'bush' : 'mushroom';
  }

  function reset() {
    player.x = FIELD.width / 2;
    player.y = FIELD.height / 2;
    player.hp = 100;
    player.hunger = 100;
    player.facing = 1;
    player.invulnerable = 0;
    player.attackCd = 0;
    player.swing = 0;
    inv.wood = 0;
    inv.stone = 0;
    inv.berry = 0;
    inv.meat = 0;
    resources.length = 0;
    wolves.length = 0;
    fires.length = 0;
    scatter(KIND_TREE, SPAWN.tree);
    scatter(KIND_ROCK, SPAWN.rock);
    scatter(KIND_BUSH, SPAWN.bush);
    scatter(KIND_MUSHROOM, SPAWN.mushroom);
    state.score = 0;
    state.day = 1;
    state.elapsed = 0;
    state.gathered = 0;
    state.wolvesDown = 0;
    state.built = 0;
    state.wasNight = false;
    state.nightWolves = 0;
    state.message = '';
    state.messageT = 0;
  }

  /** 0 = deep night, 1 = full day, from the time of day. */
  function light() {
    const dayT = (state.elapsed % DAY_LEN) / DAY_LEN;
    if (dayT < DUSK_START) return 1;
    if (dayT < NIGHT_START) return 1 - ((dayT - DUSK_START) / (NIGHT_START - DUSK_START)) * 0.65;
    return 0.35;
  }

  function isNight() {
    return (state.elapsed % DAY_LEN) / DAY_LEN >= NIGHT_START;
  }

  function dayT() {
    return (state.elapsed % DAY_LEN) / DAY_LEN;
  }

  function nearestResource() {
    let best = null;
    let bestD = Infinity;
    for (const r of resources) {
      if (!r.active) continue;
      const d = dist(player.x, player.y, r.x, r.y);
      if (d < bestD) {
        bestD = d;
        best = r;
      }
    }
    return best === null ? null : { r: best, d: bestD };
  }

  function nearestWolf() {
    let best = null;
    let bestD = Infinity;
    for (const w of wolves) {
      if (!w.active) continue;
      const d = dist(player.x, player.y, w.x, w.y);
      if (d < bestD) {
        bestD = d;
        best = w;
      }
    }
    return best === null ? null : { w: best, d: bestD };
  }

  function spawnWolf() {
    const edge = Math.floor(random() * 4);
    let x = 0;
    let y = 0;
    if (edge === 0) { x = random() * FIELD.width; y = 30; }
    else if (edge === 1) { x = random() * FIELD.width; y = FIELD.height - 30; }
    else if (edge === 2) { x = 30; y = random() * FIELD.height; }
    else { x = FIELD.width - 30; y = random() * FIELD.height; }
    wolves.push({ active: true, x, y, hp: WOLF.hp, flee: 0, biteCd: 0, speed: Math.min(WOLF.maxSpeed, WOLF.speed + WOLF.speedPerDay * (state.day - 1)) });
  }

  function setMessage(text) {
    state.message = text;
    state.messageT = 3.5;
  }

  /**
   * One fixed step. `input` is {mx, my, gather, build, attack, eat} (mx/my in -1..1).
   * With `harmless` set (the title screen's backdrop) the clock runs but nothing hurts
   * the player and nothing scores.
   */
  function step(dt, input, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.messageT > 0) state.messageT -= dt;

    const day = 1 + Math.floor(state.elapsed / DAY_LEN);
    if (day !== state.day) {
      state.day = day;
      state.score += SCORE.day;
      if (!harmless) {
        events |= EVENT_DAY;
        setMessage(`Hari ${day} — kamu bertahan! +${SCORE.day}`);
      }
    }

    const night = isNight();
    if (night && !state.wasNight) {
      state.wasNight = true;
      if (!harmless) {
        events |= EVENT_NIGHT;
        setMessage('Malam tiba — serigala datang! Dekat api unggun aman.');
      }
      const count = Math.min(3, 1 + Math.floor(state.day / 2));
      for (let i = 0; i < count; i += 1) spawnWolf();
      state.nightWolves = count;
    } else if (!night && state.wasNight) {
      state.wasNight = false;
      for (const w of wolves) w.active = false;
      if (!harmless) setMessage('Pagi datang — serigala pergi.');
    }

    // Move the player.
    const len = Math.hypot(input.mx, input.my) || 1;
    const nx = input.mx / len;
    const ny = input.my / len;
    const moving = input.mx !== 0 || input.my !== 0;
    if (moving) {
      player.x = Math.min(FIELD.width - player.width / 2, Math.max(player.width / 2, player.x + nx * PLAYER.speed * dt));
      player.y = Math.min(FIELD.height - player.height / 2, Math.max(70 + player.height / 2, player.y + ny * PLAYER.speed * dt));
      if (Math.abs(nx) > 0.1) player.facing = nx > 0 ? 1 : -1;
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    if (player.attackCd > 0) player.attackCd = Math.max(0, player.attackCd - dt);
    if (player.swing > 0) player.swing = Math.max(0, player.swing - dt);

    // Hunger and health.
    if (!harmless) {
      player.hunger = Math.max(0, player.hunger - NEEDS.hungerDrain * dt);
      if (player.hunger === 0) player.hp = Math.max(0, player.hp - NEEDS.starveDamage * dt);
      let nearFire = false;
      for (const f of fires) {
        if (f.active && dist(player.x, player.y, f.x, f.y) < FIRE.radius) { nearFire = true; break; }
      }
      if (nearFire && player.hp > 0) player.hp = Math.min(100, player.hp + NEEDS.fireHeal * dt);
      if (player.hp <= 0) {
        events |= EVENT_OVER;
        return events;
      }
    }

    // Eat (Q): berries first, then meat.
    if (input.eat && !harmless) {
      if (inv.berry > 0 && player.hunger < 100) {
        inv.berry -= 1;
        player.hunger = Math.min(100, player.hunger + NEEDS.berryHunger);
        player.hp = Math.min(100, player.hp + NEEDS.berryHeal);
        events |= EVENT_EAT;
      } else if (inv.meat > 0 && player.hunger < 100) {
        inv.meat -= 1;
        player.hunger = Math.min(100, player.hunger + NEEDS.meatHunger);
        player.hp = Math.min(100, player.hp + NEEDS.meatHeal);
        events |= EVENT_EAT;
      }
    }

    // Gather (hold E): chop/mine/pick the nearest resource in range.
    const near = nearestResource();
    if (input.gather && near !== null && near.d < PLAYER.gatherRange && !harmless) {
      near.r.chop = (near.r.chop || 0) + dt;
      if (near.r.chop >= PLAYER.gatherTime) {
        near.r.chop = 0;
        near.r.hits -= 1;
        const def = RESOURCE[kindName(near.r.kind)];
        inv[def.yieldKind] += def.yield;
        state.gathered += 1;
        state.score += SCORE.gather;
        events |= EVENT_GATHER;
        if (near.r.hits <= 0) {
          near.r.active = false;
          near.r.respawn = 8 + random() * 8;
        }
      }
    }

    // Respawn spent resources elsewhere.
    for (const r of resources) {
      if (!r.active && r.respawn > 0) {
        r.respawn -= dt;
        if (r.respawn <= 0) {
          let x = 0;
          let y = 0;
          for (let tries = 0; tries < 20; tries += 1) {
            x = 60 + random() * (FIELD.width - 120);
            y = 90 + random() * (FIELD.height - 160);
            const inPond = ((x - pond.x) / pond.rx) ** 2 + ((y - pond.y) / pond.ry) ** 2 < 1.6;
            if (!inPond) break;
          }
          r.x = x;
          r.y = y;
          r.hits = RESOURCE[kindName(r.kind)].hits;
          r.active = true;
        }
      }
    }

    // Build a campfire (F): 3 wood + 2 stone, at most 3 fires.
    if (input.build && !harmless) {
      const activeFires = fires.filter((f) => f.active).length;
      if (inv.wood >= COST.fireWood && inv.stone >= COST.fireStone && activeFires < COST.maxFires) {
        inv.wood -= COST.fireWood;
        inv.stone -= COST.fireStone;
        fires.push({ active: true, x: player.x, y: player.y + 24, life: FIRE.life });
        state.built += 1;
        state.score += SCORE.build;
        events |= EVENT_BUILD;
        setMessage('Api unggun menyala — serigala takut api, lukamu pulih di dekatnya.');
      }
    }

    // Attack (Space): swing the axe at the nearest wolf in front.
    if (input.attack && player.attackCd === 0 && !harmless) {
      player.attackCd = PLAYER.attackCooldown;
      player.swing = 0.22;
      const nw = nearestWolf();
      if (nw !== null && nw.d < PLAYER.attackRange + 20) {
        const w = nw.w;
        const dx = w.x - player.x;
        if ((player.facing > 0 && dx > -30) || (player.facing < 0 && dx < 30)) {
          w.hp -= PLAYER.attackDamage;
          const push = 90;
          w.x += (dx >= 0 ? 1 : -1) * push;
          w.y += ((w.y - player.y) >= 0 ? 1 : -1) * 40;
          w.flee = WOLF.fleeTime;
          if (w.hp <= 0) {
            w.active = false;
            inv.meat += WOLF.meatDrop;
            state.wolvesDown += 1;
            state.score += SCORE.wolf;
            events |= EVENT_WOLF_DOWN;
            setMessage('Serigala kalah! Dapat daging.');
          }
        }
      }
    }

    // Wolves: chase, keep away from firelight, bite when close.
    for (const w of wolves) {
      if (!w.active) continue;
      if (w.flee > 0) {
        w.flee -= dt;
        const dx = w.x - player.x;
        const dy = w.y - player.y;
        const d = Math.hypot(dx, dy) || 1;
        w.x += (dx / d) * w.speed * 0.9 * dt;
        w.y += (dy / d) * w.speed * 0.9 * dt;
        continue;
      }
      let fireNear = null;
      for (const f of fires) {
        if (f.active && dist(w.x, w.y, f.x, f.y) < FIRE.lightRadius) { fireNear = f; break; }
      }
      const d = dist(w.x, w.y, player.x, player.y);
      if (fireNear !== null && d > FIRE.radius) {
        // Circle the firelight at a safe distance instead of charging in.
        const ang = Math.atan2(w.y - fireNear.y, w.x - fireNear.x) + dt * 0.4;
        const tx = fireNear.x + Math.cos(ang) * (FIRE.lightRadius + 20);
        const ty = fireNear.y + Math.sin(ang) * (FIRE.lightRadius + 20);
        const dx = tx - w.x;
        const dy = ty - w.y;
        const dd = Math.hypot(dx, dy) || 1;
        w.x += (dx / dd) * w.speed * 0.5 * dt;
        w.y += (dy / dd) * w.speed * 0.5 * dt;
      } else {
        const dx = player.x - w.x;
        const dy = player.y - w.y;
        const dd = Math.hypot(dx, dy) || 1;
        w.x += (dx / dd) * w.speed * dt;
        w.y += (dy / dd) * w.speed * dt;
      }
      if (w.biteCd > 0) w.biteCd -= dt;
      if (d < 30 && w.biteCd <= 0 && !harmless) {
        w.biteCd = WOLF.biteCooldown;
        if (player.invulnerable === 0) {
          player.hp = Math.max(0, player.hp - WOLF.biteDamage);
          player.invulnerable = PLAYER.invulnerable;
          events |= EVENT_HIT;
          if (player.hp <= 0) {
            events |= EVENT_OVER;
            return events;
          }
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step, light, isNight, dayT };
}
