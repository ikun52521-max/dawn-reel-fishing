// engine.js — the game itself: phases, casting, bites, the fight, the creel,
// the shop and the day summary. Rendering lives in render.js, input in
// input.js; this file only decides what happens.
import {
  BAIT_PRICE, DAY_LENGTH_SEC, DAY_START_HOUR, DAY_END_HOUR, LINES,
  LURES, RODS, SPECIES, SPOTS, START_BAIT, START_MONEY, VIEW_H, VIEW_W, WATER_TOP,
} from './config.js';
import { biteAppeal, fightFish, makeFish, startFight, updateFish } from './fish.js';
import { clamp, lerp, makeRng, range } from './rng.js';
import { sfx } from './audio.js';

export function hourOf(dayT) {
  return DAY_START_HOUR + dayT * (DAY_END_HOUR - DAY_START_HOUR);
}

export function createGame(seed) {
  const rng = makeRng(seed ?? ((Date.now() % 2147483647) | 0));
  return {
    rng,
    phase: 'title', // title | spots | play | shop | summary
    day: 1,
    dayT: 0, // 0..1 through the day
    timeSec: 0,
    money: START_MONEY,
    bait: START_BAIT,
    spot: null,
    gear: { rod: 0, line: 0, lure: 0 },
    fishes: [],
    cast: null, // {x, y, state: 'flying'|'waiting'|'bite', flyT, biteAt, hookedFish}
    reeling: false,
    steer: 0, // -1 left, +1 right, from A/D or arrows
    creel: [], // caught fish this day
    log: [], // every catch, with day + value
    dayEarned: 0,
    dayCaught: 0,
    biggest: null,
    banner: null, // {title, sub, age, life}
    particles: [],
    ripples: [],
    shopTab: 'gear',
    message: null,
    messageAge: 0,
    stats: { casts: 0, hooks: 0, lost: 0, snapped: 0 },
    muted: false,
  };
}

export function rodOf(g) { return RODS[g.gear.rod]; }
export function lineOf(g) { return LINES[g.gear.line]; }
export function lureOf(g) { return LURES[g.gear.lure]; }

export function startDay(g, spotId) {
  g.spot = SPOTS.find((s) => s.id === spotId) || SPOTS[0];
  g.phase = 'play';
  g.dayT = 0;
  g.creel = [];
  g.dayEarned = 0;
  g.dayCaught = 0;
  g.biggest = null;
  g.cast = null;
  g.fishes = [];
  for (let i = 0; i < 7; i++) g.fishes.push(makeFish(g.rng, g.spot, hourOf(0)));
  setBanner(g, `${g.spot.name}`, 'A new day on Stillwater Lake. Click the water to cast.');
}

export function setBanner(g, title, sub, life = 3.2) {
  g.banner = { title, sub: sub || '', age: 0, life };
}

export function setMessage(g, text) {
  g.message = text;
  g.messageAge = 0;
}

export function addRipple(g, x, y, maxR = 46) {
  g.ripples.push({ x, y, age: 0, life: 1.1, maxR });
}

export function addSplash(g, x, y, n = 14) {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y,
      vx: (g.rng() - 0.5) * 220, vy: -range(g.rng, 60, 260),
      age: 0, life: range(g.rng, 0.4, 0.8), size: range(g.rng, 2, 5),
    });
  }
}

// --- casting -------------------------------------------------------------
export function castAt(g, x, y) {
  if (g.phase !== 'play' || g.cast) return false;
  if (g.bait <= 0) {
    setMessage(g, 'Out of bait! Open the shop (B) and buy worms.');
    return false;
  }
  if (y < WATER_TOP + 12) {
    setMessage(g, 'Cast into the water, not the sky.');
    return false;
  }
  g.bait -= 1;
  g.stats.casts += 1;
  const tx = clamp(x, 360, VIEW_W - 40);
  const ty = clamp(y, WATER_TOP + 20, VIEW_H - 60);
  g.cast = { x: 330, y: WATER_TOP + 130, tx, ty, state: 'flying', flyT: 0, biteAt: null, hookedFish: null };
  sfx.cast();
  return true;
}

function landBobber(g) {
  const c = g.cast;
  c.x = c.tx;
  c.y = c.ty;
  c.state = 'waiting';
  addRipple(g, c.x, c.y);
  addSplash(g, c.x, c.y, 8);
  sfx.splash();
  // The nearest interested fish starts circling.
  const hour = hourOf(g.dayT);
  let best = null;
  let bestScore = 0;
  for (const f of g.fishes) {
    if (f.state !== 'swim') continue;
    const d = Math.hypot(f.x - c.x, (f.y - 26) - c.y);
    const appeal = biteAppeal(f, g.spot, lureOf(g), hour);
    const score = appeal * (1 - d / 900);
    if (score > bestScore && d < 520) { bestScore = score; best = f; }
  }
  if (best && g.rng() < 0.55 + bestScore * 0.4) {
    best.state = 'approach';
    best.interest = bestScore;
  }
}

// --- hooking and the fight ----------------------------------------------
export function tryHook(g) {
  const c = g.cast;
  if (!c || c.state !== 'bite') return false;
  const fish = c.hookedFish;
  if (!fish) return false;
  g.stats.hooks += 1;
  const dist = Math.hypot(fish.x - c.x, fish.y - c.y) / 12 + 8;
  startFight(fish, clamp(dist, 8, 55));
  c.state = 'fight';
  addSplash(g, c.x, c.y, 18);
  sfx.hook();
  return true;
}

function loseFish(g, why) {
  const c = g.cast;
  if (!c || !c.hookedFish) return;
  const fish = c.hookedFish;
  fish.state = 'flee';
  fish.dir = fish.x < VIEW_W / 2 ? 1 : -1;
  g.stats.lost += 1;
  if (why === 'snap') {
    g.stats.snapped += 1;
    setBanner(g, 'Line snapped!', `The ${fish.name} took your hook and swam off.`, 2.6);
    sfx.snap();
  } else {
    setBanner(g, 'It got away…', `The ${fish.name} slipped off in the slack.`, 2.6);
    sfx.escape();
  }
  g.cast = null;
}

function landFish(g) {
  const c = g.cast;
  const fish = c.hookedFish;
  g.cast = null;
  const entry = {
    day: g.day, species: fish.species, name: fish.name,
    kg: fish.kg, value: fish.value, hour: hourOf(g.dayT),
  };
  g.creel.push(entry);
  g.log.push(entry);
  g.dayCaught += 1;
  g.dayEarned += fish.value;
  if (!g.biggest || fish.kg > g.biggest.kg) g.biggest = entry;
  addSplash(g, 330, WATER_TOP + 130, 22);
  sfx.catch();
  const trophy = fish.kg > SPECIES[fish.species].maxKg * 0.85 ? ' — a trophy!' : '';
  setBanner(g, `Caught: ${fish.name}!`, `${fish.kg.toFixed(2)} kg · worth $${fish.value}${trophy}`, 3.4);
}

// --- shop ----------------------------------------------------------------
export function sellCreel(g) {
  if (g.creel.length === 0) return 0;
  let total = 0;
  for (const f of g.creel) total += f.value;
  g.money += total;
  g.creel = [];
  sfx.coin();
  setBanner(g, `Sold the catch — $${total}`, 'The fishmonger pays in coin, no questions asked.', 2.8);
  return total;
}

export function buyRod(g, i) {
  if (i <= g.gear.rod || i >= RODS.length) return false;
  if (g.money < RODS[i].price) { setMessage(g, 'Not enough coin for that rod.'); return false; }
  g.money -= RODS[i].price;
  g.gear.rod = i;
  sfx.coin();
  return true;
}

export function buyLine(g, i) {
  if (i <= g.gear.line || i >= LINES.length) return false;
  if (g.money < LINES[i].price) { setMessage(g, 'Not enough coin for that line.'); return false; }
  g.money -= LINES[i].price;
  g.gear.line = i;
  sfx.coin();
  return true;
}

export function buyLure(g, i) {
  if (i === g.gear.lure || i >= LURES.length) return false;
  if (g.money < LURES[i].price) { setMessage(g, 'Not enough coin for that lure.'); return false; }
  g.money -= LURES[i].price;
  g.gear.lure = i;
  sfx.coin();
  return true;
}

export function buyBait(g, n = 5) {
  const cost = n * BAIT_PRICE;
  if (g.money < cost) { setMessage(g, 'Not enough coin for bait.'); return false; }
  g.money -= cost;
  g.bait += n;
  sfx.coin();
  return true;
}

// --- the day ---------------------------------------------------------------
function endDay(g) {
  g.phase = 'summary';
  const sold = sellCreelSilent(g);
  sfx.dayEnd();
  g.summary = {
    caught: g.dayCaught,
    earned: g.dayEarned,
    sold,
    biggest: g.biggest,
    worth: g.dayEarned,
  };
}

function sellCreelSilent(g) {
  let total = 0;
  for (const f of g.creel) total += f.value;
  g.money += total;
  g.creel = [];
  return total;
}

export function nextDay(g) {
  g.day += 1;
  g.phase = 'spots';
}

export function openShop(g) {
  if (g.phase === 'play') g.phase = 'shop';
  else if (g.phase === 'shop') g.phase = 'play';
}

export function backToPlay(g) {
  if (g.phase === 'shop' || g.phase === 'summary') g.phase = 'play';
  if (g.phase === 'spots') g.phase = 'title';
}

// --- update ----------------------------------------------------------------
export function update(g, dt) {
  g.timeSec += dt;
  if (g.banner) {
    g.banner.age += dt;
    if (g.banner.age > g.banner.life) g.banner = null;
  }
  if (g.message) {
    g.messageAge += dt;
    if (g.messageAge > 3.5) g.message = null;
  }
  for (const p of g.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
  }
  g.particles = g.particles.filter((p) => p.age < p.life);
  for (const r of g.ripples) r.age += dt;
  g.ripples = g.ripples.filter((r) => r.age < r.life);

  if (g.phase !== 'play') return;
  g.dayT += dt / DAY_LENGTH_SEC;
  if (g.dayT >= 1) {
    g.dayT = 1;
    endDay(g);
    return;
  }
  const hour = hourOf(g.dayT);
  // Keep the lake populated.
  g.fishes = g.fishes.filter((f) => !f.gone);
  while (g.fishes.length < 7) g.fishes.push(makeFish(g.rng, g.spot, hour));

  const c = g.cast;
  if (c && c.state === 'flying') {
    c.flyT += dt * 1.6;
    const t = Math.min(1, c.flyT);
    c.x = lerp(330, c.tx, t);
    c.y = lerp(WATER_TOP + 130, c.ty, t) - Math.sin(t * Math.PI) * 120;
    if (t >= 1) landBobber(g);
  }

  // Fish decide whether to bite.
  for (const f of g.fishes) {
    if (f.state === 'nibble' && c && c.state === 'waiting') {
      f.nibbleTimer -= dt;
      if (f.nibbleTimer <= 0) {
        // The fish takes the bait: the bobber plunges.
        c.state = 'bite';
        c.hookedFish = f;
        c.biteAt = g.timeSec;
        f.state = 'nibble';
        addRipple(g, c.x, c.y, 30);
        sfx.bite();
      }
    }
    updateFish(f, dt, g.rng, c && c.state === 'waiting' ? c : null, g.spot);
    if (f.state === 'approach' && c && c.state !== 'waiting') f.state = 'swim';
  }
  // A bite waits only so long.
  if (c && c.state === 'bite' && g.timeSec - c.biteAt > 1.4) {
    const fish = c.hookedFish;
    if (fish) { fish.state = 'swim'; }
    g.cast = null;
    setMessage(g, 'Too slow — it stole the bait and swam off.');
  }

  // The fight.
  if (c && c.state === 'fight' && c.hookedFish) {
    const fish = c.hookedFish;
    const aligned = Math.sign(fish.x - 330) === g.steer || g.steer === 0 ? true : Math.abs(fish.x - 330) < 200;
    const result = fightFish(fish, dt, g.rng, g.reeling, aligned, rodOf(g), lineOf(g));
    // Rod tip follows the fish; the line stays taut between them.
    c.x = fish.x;
    c.y = fish.y - 18;
    if (g.reeling && g.timeSec % 0.12 < dt) sfx.reelTick();
    if (fish.tension > lineOf(g).snap * 0.92 && g.timeSec % 0.3 < dt) sfx.strain();
    if (fish.tension >= lineOf(g).snap) {
      loseFish(g, 'snap');
    } else if (result === 'landed') {
      landFish(g);
    } else if (result === 'escaped') {
      loseFish(g, 'slack');
    }
  }
}
