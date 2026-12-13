// scenes.js — set-ups for the screenshots: each one drives the real game
// into a state a player can reach (cast out, mid-fight, just caught, shop
// open) using the same functions play uses, so the shot is a true render.
import { SPECIES } from './config.js';
import { addRipple, addSplash, setBanner, startDay } from './engine.js';
import { startFight } from './fish.js';

function seedCatch(g, speciesId, kg) {
  const s = SPECIES[speciesId];
  const entry = {
    day: g.day, species: speciesId, name: s.name,
    kg, value: Math.max(1, Math.round(kg * s.valuePerKg)), hour: 9,
  };
  g.creel.push(entry);
  g.log.push(entry);
  g.dayCaught += 1;
  g.dayEarned += entry.value;
  if (!g.biggest || kg > g.biggest.kg) g.biggest = entry;
  return entry;
}

export function setupScene(g, name) {
  if (name === 'cast') {
    startDay(g, 'lilies');
    g.dayT = 0.25;
    g.bait = 6;
    g.cast = { x: 760, y: 430, tx: 760, ty: 430, state: 'waiting', flyT: 1, biteAt: null, hookedFish: null };
    addRipple(g, 760, 430);
    const f = g.fishes[0];
    f.state = 'approach';
    f.x = 700;
    f.y = 452;
    const f2 = g.fishes[1];
    f2.x = 850;
    f2.y = 500;
    setBanner(g, '', '', 0.01);
    g.banner = null;
  } else if (name === 'fight') {
    startDay(g, 'channel');
    g.dayT = 0.4;
    g.money = 54;
    seedCatch(g, 'perch', 0.62);
    seedCatch(g, 'crappie', 0.85);
    const f = g.fishes[0];
    f.species = 'pike';
    f.name = 'Northern Pike';
    f.kg = 4.2;
    f.value = Math.round(4.2 * SPECIES.pike.valuePerKg);
    f.size = 1.0;
    f.x = 880;
    f.y = 380;
    f.dir = 1;
    startFight(f, 22);
    f.tension = 62;
    f.stamina = f.maxStamina * 0.62;
    g.cast = { x: 880, y: 362, tx: 880, ty: 362, state: 'fight', flyT: 1, biteAt: null, hookedFish: f };
    addSplash(g, 880, 380, 10);
    addRipple(g, 880, 380, 60);
  } else if (name === 'catch') {
    startDay(g, 'lilies');
    g.dayT = 0.3;
    seedCatch(g, 'bluegill', 0.31);
    seedCatch(g, 'perch', 0.66);
    const big = seedCatch(g, 'bass', 2.4);
    g.money = 12 + g.dayEarned;
    setBanner(g, `Caught: ${big.name}!`, `${big.kg.toFixed(2)} kg · worth $${big.value} — a trophy!`, 30);
  } else if (name === 'shop') {
    startDay(g, 'reedy');
    g.dayT = 0.55;
    seedCatch(g, 'bluegill', 0.28);
    seedCatch(g, 'perch', 0.71);
    seedCatch(g, 'crappie', 0.95);
    seedCatch(g, 'bass', 1.85);
    g.money = 87;
    g.bait = 3;
    g.phase = 'shop';
  }
}
