// input.js — mouse and keyboard: casting, hooking, reeling, steering, and
// every button of the shop, spot picker, title and summary screens.
import { SPOTS, VIEW_H, VIEW_W } from './config.js';
import {
  backToPlay, buyBait, buyLine, buyLure, buyRod, castAt, nextDay, openShop,
  sellCreel, startDay, tryHook,
} from './engine.js';
import { sfx, toggleMute, unlockAudio } from './audio.js';

function toGame(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * (VIEW_W / r.width),
    y: (ev.clientY - r.top) * (VIEW_H / r.height),
  };
}

function inside(p, x, y, w, h) {
  return p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
}

function shopClick(g, p) {
  // Gear rows: three columns, rows of 300x84 starting at (130 + ci*330, 204 + ii*96).
  for (let ci = 0; ci < 3; ci++) {
    for (let ii = 0; ii < 3; ii++) {
      const x = 130 + ci * 330;
      const y = 204 + ii * 96;
      if (!inside(p, x, y, 300, 84)) continue;
      if (ci === 0) buyRod(g, ii);
      else if (ci === 1) buyLine(g, ii);
      else if (ci === 2) buyLure(g, ii);
      return true;
    }
  }
  if (inside(p, 130, 554, 300, 84)) { buyBait(g, 5); return true; }
  if (inside(p, 450, 554, 300, 84)) { sellCreel(g); return true; }
  return false;
}

export function attachInput(canvas, g) {
  let mouseDown = false;

  function press(p) {
    unlockAudio();
    if (g.showHelp) { g.showHelp = false; return; }
    if (g.phase === 'title') {
      g.phase = 'spots';
      sfx.click();
      return;
    }
    if (g.phase === 'spots') {
      for (let i = 0; i < SPOTS.length; i++) {
        if (inside(p, 140 + i * 360, 240, 320, 260)) {
          startDay(g, SPOTS[i].id);
          sfx.click();
          return;
        }
      }
      return;
    }
    if (g.phase === 'summary') {
      nextDay(g);
      sfx.click();
      return;
    }
    if (g.phase === 'shop') {
      if (!shopClick(g, p) && !inside(p, 90, 70, 1100, 660)) openShop(g);
      return;
    }
    if (g.showLog) { g.showLog = false; return; }
    if (g.phase !== 'play' || g.paused) return;
    const c = g.cast;
    if (c && c.state === 'bite') { tryHook(g); return; }
    if (c && c.state === 'fight') return; // holding the mouse reels; see down/up
    if (c && c.state === 'waiting') {
      // Reel the line back in early.
      g.cast = null;
      return;
    }
    if (!c) castAt(g, p.x, p.y);
  }

  canvas.addEventListener('mousedown', (ev) => {
    mouseDown = true;
    const p = toGame(canvas, ev);
    if (g.phase === 'play' && g.cast && g.cast.state === 'fight') {
      g.reeling = true;
      return;
    }
    press(p);
  });
  window.addEventListener('mouseup', () => {
    mouseDown = false;
    g.reeling = false;
  });
  window.addEventListener('blur', () => {
    mouseDown = false;
    g.reeling = false;
    g.steer = 0;
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    unlockAudio();
    const k = ev.key.toLowerCase();
    if (k === 'm') { g.muted = toggleMute(); return; }
    if (k === 'h') { g.showHelp = !g.showHelp; return; }
    if (k === 'p' && g.phase === 'play') { g.paused = !g.paused; return; }
    if (k === 'escape') {
      if (g.showHelp) { g.showHelp = false; return; }
      if (g.showLog) { g.showLog = false; return; }
      backToPlay(g);
      return;
    }
    if (g.phase === 'title' && (k === 'enter' || k === ' ')) { g.phase = 'spots'; return; }
    if (g.phase === 'summary' && k === 'enter') { nextDay(g); return; }
    if (g.phase === 'spots' && ['1', '2', '3'].includes(k)) {
      startDay(g, SPOTS[Number(k) - 1].id);
      return;
    }
    if (k === 'b' && (g.phase === 'play' || g.phase === 'shop')) { openShop(g); return; }
    if (k === 'l' && g.phase === 'play') { g.showLog = !g.showLog; return; }
    if (g.phase !== 'play' || g.paused) return;
    if (k === ' ') {
      ev.preventDefault();
      if (g.cast && g.cast.state === 'bite') { tryHook(g); return; }
      g.reeling = true;
    }
    if (k === 'a' || k === 'arrowleft') g.steer = -1;
    if (k === 'd' || k === 'arrowright') g.steer = 1;
  });
  window.addEventListener('keyup', (ev) => {
    const k = ev.key.toLowerCase();
    if (k === ' ') g.reeling = false;
    if ((k === 'a' || k === 'arrowleft') && g.steer === -1) g.steer = 0;
    if ((k === 'd' || k === 'arrowright') && g.steer === 1) g.steer = 0;
  });
}
