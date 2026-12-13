// main.js — bootstrap: canvas, world, game loop, and the ?scene= / ?seed=
// hooks the screenshots use to show real states of the game.
import { VIEW_H, VIEW_W } from './config.js';
import { createGame, update } from './engine.js';
import { attachInput } from './input.js';
import { drawGame } from './render.js';
import { setupScene } from './scenes.js';
import { makeClouds, makeReeds } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const seedParam = params.get('seed');
const seed = seedParam ? Number(seedParam) >>> 0 : undefined;

const game = createGame(seed);
const world = {
  clouds: makeClouds(game.rng, 7),
  reeds: makeReeds(game.rng),
};

attachInput(canvas, game);

const scene = params.get('scene') || params.get('shot');
if (scene) setupScene(game, scene);

// For the shot script and for debugging: the live game object.
window.DAWN_REEL = game;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (!game.paused) update(game, dt);
  drawGame(ctx, game, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
