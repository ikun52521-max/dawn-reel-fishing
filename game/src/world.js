// world.js — the lake itself: sky, sun, clouds, treeline, water and the
// wooden dock the angler stands on. The time of day drives the palette.
import { VIEW_W, VIEW_H, WATER_TOP } from './config.js';
import { clamp, lerp } from './rng.js';

// 0 = dawn (06:00), 1 = dusk (18:00). Returns sky/water colours for the hour.
export function paletteFor(t) {
  const dawn = { skyTop: '#f7b267', skyMid: '#f4845f', skyLow: '#e8a87c', water: '#7fae9e', deep: '#2e5d54', sun: '#ffdf8a' };
  const noon = { skyTop: '#7ec8e3', skyMid: '#a8d8ea', skyLow: '#d6ecf5', water: '#4d94b8', deep: '#1d4e6b', sun: '#fff3b0' };
  const dusk = { skyTop: '#5b4a8a', skyMid: '#c65d7b', skyLow: '#f6a07a', water: '#5d7ea6', deep: '#2c3e63', sun: '#ffb37a' };
  const mix = (a, b, k) => ({
    skyTop: mixHex(a.skyTop, b.skyTop, k),
    skyMid: mixHex(a.skyMid, b.skyMid, k),
    skyLow: mixHex(a.skyLow, b.skyLow, k),
    water: mixHex(a.water, b.water, k),
    deep: mixHex(a.deep, b.deep, k),
    sun: mixHex(a.sun, b.sun, k),
  });
  if (t < 0.35) return mix(dawn, noon, t / 0.35);
  if (t < 0.7) return mix(noon, noon, 0);
  return mix(noon, dusk, (t - 0.7) / 0.3);
}

function mixHex(a, b, k) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(lerp((pa >> 16) & 255, (pb >> 16) & 255, k));
  const g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, k));
  const bch = Math.round(lerp(pa & 255, pb & 255, k));
  const hex = (v) => v.toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(bch)}`;
}

export function makeClouds(rng, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({
      x: rng() * VIEW_W, y: 30 + rng() * 130, s: 0.6 + rng() * 1.1,
      speed: 4 + rng() * 8, puffs: [0, 1, 2].map(() => ({ dx: (rng() - 0.5) * 70, dy: (rng() - 0.5) * 16, r: 16 + rng() * 22 })),
    });
  }
  return out;
}

export function makeReeds(rng) {
  const out = [];
  for (let x = 20; x < VIEW_W; x += 14 + rng() * 22) {
    if (x > 300 && x < 560) continue; // keep the dock clear
    out.push({ x, h: 40 + rng() * 70, lean: (rng() - 0.5) * 0.3, seed: rng() * 10 });
  }
  return out;
}

export function drawSky(ctx, pal, t, clouds, timeSec) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_TOP);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.55, pal.skyMid);
  g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, WATER_TOP);
  // Sun arcs from left (dawn) to right (dusk).
  const sunX = lerp(120, VIEW_W - 140, t);
  const sunY = WATER_TOP - 40 - Math.sin(t * Math.PI) * 170;
  const sg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 90);
  sg.addColorStop(0, pal.sun);
  sg.addColorStop(0.35, pal.sun + 'cc');
  sg.addColorStop(1, pal.sun + '00');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();
  // Clouds drift.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const c of clouds) {
    const x = ((c.x + timeSec * c.speed) % (VIEW_W + 200)) - 100;
    for (const p of c.puffs) {
      ctx.beginPath();
      ctx.ellipse(x + p.dx * c.s, c.y + p.dy * c.s, p.r * c.s, p.r * 0.62 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Distant treeline.
  ctx.fillStyle = '#2f4d3a';
  ctx.beginPath();
  ctx.moveTo(0, WATER_TOP);
  for (let x = 0; x <= VIEW_W; x += 26) {
    const h = 18 + 14 * Math.abs(Math.sin(x * 0.021 + 1.7));
    ctx.lineTo(x, WATER_TOP - h);
  }
  ctx.lineTo(VIEW_W, WATER_TOP);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(47,77,58,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, WATER_TOP);
  for (let x = 0; x <= VIEW_W; x += 34) {
    const h = 8 + 10 * Math.abs(Math.sin(x * 0.013 + 4.2));
    ctx.lineTo(x, WATER_TOP - h);
  }
  ctx.lineTo(VIEW_W, WATER_TOP);
  ctx.closePath();
  ctx.fill();
}

export function drawWater(ctx, pal, timeSec, spot, ripples) {
  const g = ctx.createLinearGradient(0, WATER_TOP, 0, VIEW_H);
  g.addColorStop(0, pal.water);
  g.addColorStop(0.25, spot.tint);
  g.addColorStop(1, pal.deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_TOP, VIEW_W, VIEW_H - WATER_TOP);
  // Light shimmer bands.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = WATER_TOP + 18 + i * 52;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 32) {
      const yy = y + Math.sin(x * 0.02 + timeSec * 1.3 + i * 1.7) * 3;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Surface line and sparkle.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, WATER_TOP - 2, VIEW_W, 3);
  // Expanding ripples.
  for (const r of ripples) {
    const k = r.age / r.life;
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - k)})`;
    ctx.lineWidth = 2.5 * (1 - k) + 0.5;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.maxR * k, r.maxR * k * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawReeds(ctx, reeds, timeSec) {
  for (const r of reeds) {
    const sway = Math.sin(timeSec * 0.9 + r.seed) * 4;
    ctx.strokeStyle = '#2c5a34';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(r.x, WATER_TOP + 6);
    ctx.quadraticCurveTo(r.x + r.lean * 30 + sway, WATER_TOP - r.h * 0.6, r.x + r.lean * 50 + sway, WATER_TOP - r.h);
    ctx.stroke();
    ctx.fillStyle = '#6b4a2f';
    ctx.beginPath();
    ctx.ellipse(r.x + r.lean * 50 + sway, WATER_TOP - r.h - 6, 4, 12, r.lean, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawDock(ctx) {
  // Wooden dock bottom-left, where the angler stands.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(0, WATER_TOP + 150, 330, 16);
  ctx.fillStyle = '#7d5a38';
  for (let x = 0; x < 330; x += 42) ctx.fillRect(x, WATER_TOP + 150, 38, 16);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 330; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, WATER_TOP + 150);
    ctx.lineTo(x, WATER_TOP + 166);
    ctx.stroke();
  }
  ctx.fillStyle = '#5a3d26';
  ctx.fillRect(20, WATER_TOP + 166, 12, 60);
  ctx.fillRect(300, WATER_TOP + 166, 12, 60);
  // A tackle box and a bucket on the dock.
  ctx.fillStyle = '#8a2f2f';
  ctx.fillRect(250, WATER_TOP + 122, 52, 28);
  ctx.fillStyle = '#5a5a66';
  ctx.fillRect(250, WATER_TOP + 122, 52, 8);
  ctx.fillStyle = '#3f6b8a';
  ctx.beginPath();
  ctx.ellipse(180, WATER_TOP + 138, 26, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c4a5e';
  ctx.beginPath();
  ctx.ellipse(180, WATER_TOP + 132, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawLilyPads(ctx, timeSec) {
  const pads = [
    { x: 980, y: 420, r: 46 }, { x: 1080, y: 520, r: 38 }, { x: 900, y: 600, r: 52 },
    { x: 1150, y: 380, r: 30 }, { x: 820, y: 470, r: 28 },
  ];
  for (const p of pads) {
    const bob = Math.sin(timeSec * 0.8 + p.x) * 2;
    ctx.fillStyle = '#2f6b3f';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + bob);
    ctx.arc(p.x, p.y + bob, p.r, 0.35, Math.PI * 2 - 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + bob);
    ctx.lineTo(p.x + p.r * 0.8, p.y + bob - p.r * 0.4);
    ctx.stroke();
    if (p.r > 40) {
      ctx.fillStyle = '#e8a7c8';
      ctx.beginPath();
      ctx.arc(p.x - 10, p.y + bob - 8, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f6d47c';
      ctx.beginPath();
      ctx.arc(p.x - 10, p.y + bob - 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
