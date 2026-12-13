// fish.js — the fish themselves: what species they are, how they swim, how
// they decide to bite, and how they fight once hooked.
import { SPECIES, VIEW_W, WATER_TOP, VIEW_H } from './config.js';
import { clamp, lerp, pickWeighted, range } from './rng.js';

let nextId = 1;

export function makeFish(rng, spot, hour) {
  const speciesId = pickWeighted(
    rng,
    spot.fish.map((id) => {
      const s = SPECIES[id];
      const inHours = hour >= s.hours[0] && hour <= s.hours[1] ? 1 : 0.25;
      return { value: id, weight: s.boldness * inHours };
    }),
  );
  const s = SPECIES[speciesId];
  const kg = range(rng, s.minKg, s.maxKg);
  // Bigger fish of a species are rarer: square the roll for weight.
  const size = 0.55 + 0.45 * Math.sqrt(kg / s.maxKg);
  return {
    id: nextId++,
    species: speciesId,
    name: s.name,
    kg,
    value: Math.max(1, Math.round(kg * s.valuePerKg)),
    size,
    x: range(rng, 80, VIEW_W - 80),
    y: WATER_TOP + range(rng, 40, 380) * lerp(s.depthMin, s.depthMax, rng()),
    vx: (rng() - 0.5) * 30,
    vy: 0,
    dir: rng() < 0.5 ? -1 : 1,
    state: 'swim', // swim | approach | nibble | hooked | flee
    interest: 0,
    wobble: rng() * Math.PI * 2,
    turnTimer: range(rng, 2, 6),
    fight: s.fight,
    stamina: s.stamina,
    maxStamina: s.stamina,
    runTimer: 0,
    runDir: 0,
    dive: 0,
  };
}

// How much a fish wants the bobber, from lure, depth and the hour.
export function biteAppeal(fish, spot, lure, hour) {
  const s = SPECIES[fish.species];
  const lureBonus = (lure.bonus && lure.bonus[fish.species]) || 1;
  const inHours = hour >= s.hours[0] && hour <= s.hours[1] ? 1 : 0.35;
  const depthFit = 1 - Math.abs(fish.y - (WATER_TOP + 160)) / 420;
  return s.boldness * lureBonus * inHours * (0.5 + 0.5 * depthFit) * (0.6 + 0.4 * spot.depth / 3);
}

export function updateFish(fish, dt, rng, bobber, spot) {
  fish.wobble += dt * 3;
  if (fish.state === 'hooked') return; // the fight drives it, see fightFish
  if (fish.state === 'flee') {
    fish.x += fish.dir * 260 * dt;
    fish.y += 60 * dt;
    if (fish.x < -80 || fish.x > VIEW_W + 80 || fish.y > VIEW_H) fish.gone = true;
    return;
  }
  fish.turnTimer -= dt;
  if (fish.turnTimer <= 0) {
    fish.turnTimer = range(rng, 2, 6);
    if (rng() < 0.4) fish.dir *= -1;
    fish.vx = (rng() - 0.5) * 36;
  }
  if (fish.state === 'approach' && bobber) {
    const dx = bobber.x - fish.x;
    const dy = bobber.y + 26 - fish.y;
    const d = Math.hypot(dx, dy);
    fish.x += (dx / (d || 1)) * 55 * dt;
    fish.y += (dy / (d || 1)) * 30 * dt;
    fish.dir = dx >= 0 ? 1 : -1;
    if (d < 26) {
      fish.state = 'nibble';
      fish.nibbleTimer = range(rng, 0.7, 1.6);
    }
    return;
  }
  if (fish.state === 'nibble') {
    fish.nibbleTimer -= dt;
    // Hover under the bobber, circling, deciding.
    fish.x += Math.sin(fish.wobble) * 8 * dt;
    fish.y += Math.cos(fish.wobble * 0.7) * 5 * dt;
    return;
  }
  // Plain swimming.
  fish.x += fish.vx * dt + Math.sin(fish.wobble) * 6 * dt;
  fish.y += Math.sin(fish.wobble * 0.5) * 4 * dt;
  if (fish.x < 40) { fish.x = 40; fish.dir = 1; fish.vx = Math.abs(fish.vx); }
  if (fish.x > VIEW_W - 40) { fish.x = VIEW_W - 40; fish.dir = -1; fish.vx = -Math.abs(fish.vx); }
  const s = SPECIES[fish.species];
  const top = WATER_TOP + 30 + 380 * s.depthMin;
  const bottom = WATER_TOP + 30 + 380 * s.depthMax;
  fish.y = clamp(fish.y, top, bottom);
}

// A hooked fish fights: it runs sideways, dives, and tires when the angler
// holds the line in the sweet zone. Returns 'fighting' | 'landed' | 'snapped' | 'escaped'.
export function fightFish(fish, dt, rng, reeling, aligned, rod, line) {
  fish.runTimer -= dt;
  if (fish.runTimer <= 0) {
    fish.runTimer = range(rng, 0.8, 2.2);
    fish.runDir = rng() < 0.5 ? -1 : 1;
    fish.dive = rng() < 0.45 ? range(rng, 0.4, 1) : 0;
  }
  const pull = fish.fight * (0.7 + 0.6 * rng());
  // Sideways runs drag the fish across the water; dives pull it deeper.
  fish.x += fish.runDir * pull * 55 * dt;
  fish.y += fish.dive * pull * 40 * dt - (reeling ? 14 * dt : 0);
  fish.x = clamp(fish.x, 60, VIEW_W - 60);
  fish.y = clamp(fish.y, WATER_TOP + 24, VIEW_H - 60);
  fish.dir = fish.runDir;

  // Tension: reeling adds it, a running fish adds more, alignment bleeds it off.
  let tension = fish.tension;
  if (reeling) tension += (26 + fish.fight * 22) * dt;
  else tension -= 30 * dt;
  tension += pull * 9 * dt;
  if (aligned) tension -= 16 * dt;
  tension = clamp(tension, 0, 130);
  fish.tension = tension;

  // Stamina drains while the angler holds good tension; a tired fish gives up.
  if (reeling && tension > 30 && tension < rod.tensionMax) {
    fish.stamina -= (10 + fish.fight * 8) * dt;
  }
  if (fish.stamina <= 0) return 'landed';

  // Distance closes only while reeling with the fish tired enough to move.
  if (reeling && tension < line.snap) {
    fish.distance -= rod.reel * (0.6 + 0.4 * (1 - fish.stamina / fish.maxStamina)) * dt * 0.28;
  } else if (!reeling) {
    fish.distance += pull * 4 * dt;
  }
  fish.distance = clamp(fish.distance, 0, 60);
  if (fish.distance <= 1.5 && fish.stamina < fish.maxStamina * 0.55) return 'landed';
  if (fish.distance >= 60) return 'escaped';
  return 'fighting';
}

// What the fight looks like to the player: tension as a share of the line's
// snap limit, and whether the rod is pointing with the fish.
export function tensionShare(fish, line) {
  return clamp(fish.tension / line.snap, 0, 1);
}

export function startFight(fish, distance) {
  fish.state = 'hooked';
  fish.tension = 35;
  fish.distance = distance;
  fish.runTimer = 0;
  fish.stamina = fish.maxStamina;
}
