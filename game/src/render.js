// render.js — every pixel of Dawn Reel: the fish, the rod and line, the HUD,
// and the title, spot, shop, log and day-summary panels.
import { DAY_END_HOUR, DAY_START_HOUR, LINES, LURES, RODS, SPECIES, SPOTS, VIEW_H, VIEW_W, WATER_TOP } from './config.js';
import { clamp, lerp } from './rng.js';
import { lineOf, lureOf, rodOf } from './engine.js';
import { drawDock, drawLilyPads, drawReeds, drawSky, drawWater, paletteFor } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '600', font = 'system-ui, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function panel(ctx, x, y, w, h, fill = 'rgba(12,26,32,0.88)') {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function hourLabel(g) {
  const h = DAY_START_HOUR + g.dayT * (DAY_END_HOUR - DAY_START_HOUR);
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function drawFishShape(ctx, fish, timeSec, hooked) {
  const s = SPECIES[fish.species];
  const len = 34 + fish.size * 58;
  const hgt = len * 0.36;
  const depthK = clamp((fish.y - WATER_TOP) / 420, 0, 1);
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.rotate(clamp(fish.vy * 0.02, -0.2, 0.2) + (hooked ? Math.sin(timeSec * 14) * 0.25 : Math.sin(fish.wobble) * 0.06));
  ctx.scale(fish.dir, 1);
  ctx.globalAlpha = hooked ? 1 : lerp(0.95, 0.45, depthK);
  // Tail.
  ctx.fillStyle = s.body;
  ctx.beginPath();
  ctx.moveTo(-len / 2 + 4, 0);
  ctx.lineTo(-len / 2 - 16, -hgt * 0.55);
  ctx.lineTo(-len / 2 - 16, hgt * 0.55);
  ctx.closePath();
  ctx.fill();
  // Body.
  const g = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  g.addColorStop(0, s.body);
  g.addColorStop(0.6, s.body);
  g.addColorStop(1, s.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, hgt / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Dorsal fin.
  ctx.fillStyle = s.body;
  ctx.beginPath();
  ctx.moveTo(-len * 0.1, -hgt * 0.42);
  ctx.lineTo(len * 0.08, -hgt * 0.78);
  ctx.lineTo(len * 0.22, -hgt * 0.4);
  ctx.closePath();
  ctx.fill();
  // Species pattern.
  ctx.fillStyle = 'rgba(20,30,20,0.5)';
  if (s.pattern === 'bars') {
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(i * len * 0.13 - 3, -hgt * 0.42, 6, hgt * 0.84);
    }
  } else if (s.pattern === 'stripe') {
    ctx.fillRect(-len * 0.42, -hgt * 0.08, len * 0.84, hgt * 0.16);
  } else if (s.pattern === 'speckle') {
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.4 + (i % 7) * len * 0.13, -hgt * 0.3 + Math.floor(i / 7) * hgt * 0.55, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.pattern === 'spots') {
    ctx.fillStyle = 'rgba(240,230,180,0.75)';
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.38 + (i % 5) * len * 0.19, -hgt * 0.28 + Math.floor(i / 5) * hgt * 0.5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.pattern === 'scutes') {
    ctx.fillStyle = 'rgba(220,210,180,0.8)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.36 + i * len * 0.14, -hgt * 0.42, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.pattern === 'gill') {
    ctx.fillStyle = 'rgba(20,30,20,0.65)';
    ctx.beginPath();
    ctx.arc(len * 0.18, -hgt * 0.05, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (s.pattern === 'whisker') {
    ctx.strokeStyle = 'rgba(230,220,200,0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(len * 0.42, hgt * 0.08);
    ctx.lineTo(len * 0.58, hgt * 0.3);
    ctx.moveTo(len * 0.42, -hgt * 0.02);
    ctx.lineTo(len * 0.56, -hgt * 0.28);
    ctx.stroke();
  }
  // Eye.
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(len * 0.32, -hgt * 0.12, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(len * 0.33, -hgt * 0.12, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBobber(ctx, x, y, state, timeSec) {
  const dip = state === 'bite' ? 7 : Math.sin(timeSec * 2.2) * 2;
  const tilt = state === 'bite' ? 0.5 : Math.sin(timeSec * 1.4) * 0.08;
  ctx.save();
  ctx.translate(x, y + dip);
  ctx.rotate(tilt);
  ctx.fillStyle = '#e23b2e';
  ctx.beginPath();
  ctx.arc(0, -4, 9, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#f4f1e6';
  ctx.beginPath();
  ctx.arc(0, 4, 9, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#7a1f16';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(0, -20);
  ctx.stroke();
  ctx.restore();
  if (state === 'bite') {
    text(ctx, '!', x, y - 34, 34, '#ffd23e', 'center', '900');
  }
}

function drawRodAndLine(ctx, g) {
  const base = { x: 300, y: WATER_TOP + 128 };
  const c = g.cast;
  let tip = { x: 430, y: 330 };
  if (c) {
    const fx = c.state === 'fight' ? c.hookedFish.x : c.x;
    const fy = c.state === 'fight' ? c.hookedFish.y : c.y;
    const dx = fx - base.x;
    const dy = fy - base.y;
    const len = Math.hypot(dx, dy);
    const pull = c.state === 'fight' ? 0.62 : 0.86;
    tip = { x: base.x + (dx / len) * 150 * pull + 30, y: base.y + (dy / len) * 150 * pull - 40 };
  }
  // Rod: two tapering segments, bending toward the fish.
  ctx.strokeStyle = '#5a3d26';
  ctx.lineCap = 'round';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.lineTo((base.x + tip.x) / 2, (base.y + tip.y) / 2 + 8);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a34';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo((base.x + tip.x) / 2, (base.y + tip.y) / 2 + 8);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c8a24a';
  ctx.beginPath();
  ctx.arc(base.x + 18, base.y + 14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b4a1f';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Line.
  if (c) {
    const fish = c.state === 'fight' ? c.hookedFish : null;
    const end = fish ? { x: fish.x, y: fish.y - 10 } : { x: c.x, y: c.y - 12 };
    const taut = c.state === 'fight';
    const tension = fish ? fish.tension / lineOf(g).snap : 0;
    ctx.strokeStyle = tension > 0.85 ? '#ff5a3c' : 'rgba(240,240,230,0.85)';
    ctx.lineWidth = taut ? 2.2 : 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    if (taut) {
      ctx.lineTo(end.x, end.y);
    } else {
      const mx = (tip.x + end.x) / 2;
      const my = Math.max(tip.y, end.y) + 26 + (c.state === 'flying' ? 30 : 0);
      ctx.quadraticCurveTo(mx, my, end.x, end.y);
    }
    ctx.stroke();
    if (c.state !== 'fight') drawBobber(ctx, c.x, c.y, c.state, g.timeSec);
  }
}

function drawHud(ctx, g) {
  ctx.fillStyle = 'rgba(10,24,30,0.72)';
  ctx.fillRect(0, 0, VIEW_W, 46);
  text(ctx, `Day ${g.day} · ${hourLabel(g)}`, 18, 30, 19, '#f4f1e6');
  text(ctx, g.spot ? g.spot.name : 'Stillwater Lake', 250, 30, 19, '#a8d8ea');
  const right = [
    `$${g.money}`,
    `Bait ×${g.bait}`,
    `Creel ${g.creel.length} fish`,
    `Caught ${g.dayCaught}`,
  ].join('   ·   ');
  text(ctx, right, VIEW_W - 18, 30, 19, '#ffd23e', 'right');
  // Day progress bar.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, 46, VIEW_W, 5);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(0, 46, VIEW_W * g.dayT, 5);
  // Context hint.
  let hint = '';
  if (g.phase === 'play' && !g.cast) hint = 'Click the water to cast · B shop · L log · H help';
  else if (g.cast && g.cast.state === 'waiting') hint = 'Wait for a bite… a fish will circle the bobber';
  else if (g.cast && g.cast.state === 'bite') hint = 'BITE! Click or press SPACE to hook it — now!';
  else if (g.cast && g.cast.state === 'fight') hint = 'Hold MOUSE / SPACE to reel · A / D to follow the fish · keep tension in the green';
  if (hint) {
    ctx.fillStyle = 'rgba(10,24,30,0.6)';
    const w = ctx.measureText(hint).width;
    ctx.font = '600 16px system-ui, sans-serif';
    const mw = ctx.measureText(hint).width;
    rr(ctx, (VIEW_W - mw) / 2 - 14, VIEW_H - 40, mw + 28, 30, 15);
    ctx.fill();
    text(ctx, hint, VIEW_W / 2, VIEW_H - 19, 16, '#f4f1e6', 'center');
  }
  if (g.message) {
    ctx.globalAlpha = clamp(1 - g.messageAge / 3.5, 0, 1);
    text(ctx, g.message, VIEW_W / 2, 78, 17, '#ffd23e', 'center');
    ctx.globalAlpha = 1;
  }
}

function drawFightMeters(ctx, g) {
  const fish = g.cast.hookedFish;
  const line = lineOf(g);
  const x = VIEW_W - 92;
  const y = 120;
  const h = 300;
  panel(ctx, x - 26, y - 52, 118, h + 110);
  text(ctx, 'TENSION', x + 32, y - 28, 14, '#f4f1e6', 'center', '800');
  const share = clamp(fish.tension / line.snap, 0, 1);
  ctx.fillStyle = '#1c2f38';
  rr(ctx, x, y, 26, h, 8);
  ctx.fill();
  const rod = rodOf(g);
  const safeTop = y + h * (1 - rod.tensionMax / line.snap);
  ctx.fillStyle = 'rgba(120,220,120,0.35)';
  ctx.fillRect(x, safeTop, 26, h - (safeTop - y));
  const fillH = h * share;
  ctx.fillStyle = share > 0.85 ? '#ff5a3c' : share > 0.6 ? '#ffb13c' : '#7ddc7d';
  rr(ctx, x, y + h - fillH, 26, fillH, 8);
  ctx.fill();
  text(ctx, `${Math.round(share * 100)}%`, x + 13, y + h + 22, 15, '#f4f1e6', 'center');
  text(ctx, fish.name, x + 32, y + h + 48, 14, '#a8d8ea', 'center');
  text(ctx, `${fish.kg.toFixed(2)} kg`, x + 32, y + h + 68, 14, '#f4f1e6', 'center');
  // Distance meter.
  text(ctx, 'DISTANCE', x + 32, y + h + 96, 14, '#f4f1e6', 'center', '800');
  ctx.fillStyle = '#1c2f38';
  rr(ctx, x - 10, y + h + 104, 84, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#7db8dc';
  rr(ctx, x - 10, y + h + 104, 84 * (1 - fish.distance / 60), 12, 6);
  ctx.fill();
  // Stamina.
  text(ctx, 'FISH STAMINA', x + 32, y + h + 136, 12, '#a8d8ea', 'center', '800');
  ctx.fillStyle = '#1c2f38';
  rr(ctx, x - 10, y + h + 142, 84, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#e88a7a';
  rr(ctx, x - 10, y + h + 142, 84 * clamp(fish.stamina / fish.maxStamina, 0, 1), 8, 4);
  ctx.fill();
}

function drawBanner(ctx, g) {
  if (!g.banner) return;
  const b = g.banner;
  const a = b.age < 0.3 ? b.age / 0.3 : b.age > b.life - 0.5 ? Math.max(0, (b.life - b.age) / 0.5) : 1;
  ctx.globalAlpha = a;
  text(ctx, b.title, VIEW_W / 2, 150, 40, '#fff', 'center', '900');
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 6;
  ctx.strokeText(b.title, VIEW_W / 2, 150);
  text(ctx, b.title, VIEW_W / 2, 150, 40, '#fff', 'center', '900');
  if (b.sub) text(ctx, b.sub, VIEW_W / 2, 186, 20, '#ffd23e', 'center');
  ctx.globalAlpha = 1;
}

function drawCreelChips(ctx, g) {
  if (g.creel.length === 0) return;
  const recent = g.creel.slice(-3);
  panel(ctx, VIEW_W - 300, VIEW_H - 150, 282, 100, 'rgba(12,26,32,0.72)');
  text(ctx, 'CREEL — latest catches', VIEW_W - 286, VIEW_H - 122, 13, '#a8d8ea', 'left', '800');
  recent.forEach((f, i) => {
    text(ctx, `${f.name} · ${f.kg.toFixed(2)} kg · $${f.value}`, VIEW_W - 286, VIEW_H - 96 + i * 22, 15, '#f4f1e6');
  });
}

function drawTitle(ctx, g) {
  ctx.fillStyle = 'rgba(8,20,26,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'DAWN REEL', VIEW_W / 2, 250, 92, '#fff', 'center', '900');
  text(ctx, 'a day on Stillwater Lake', VIEW_W / 2, 292, 26, '#ffd23e', 'center', '600');
  text(ctx, 'Cast. Wait. Read the bite. Bring it in before the line gives up.', VIEW_W / 2, 336, 19, '#e8f0f2', 'center');
  panel(ctx, VIEW_W / 2 - 260, 380, 520, 150);
  const lines = [
    'Click the water to cast — the bobber lands where you click.',
    'When the bobber plunges, click or press SPACE to hook.',
    'Hold MOUSE / SPACE to reel. Steer with A / D to follow the fish.',
    'Too much tension snaps the line. Too much slack and it escapes.',
    'Sell the catch in the shop (B). Better gear catches bigger fish.',
  ];
  lines.forEach((l, i) => text(ctx, l, VIEW_W / 2, 412 + i * 24, 16, '#dfe9ec', 'center', '500'));
  const pulse = 0.65 + 0.35 * Math.sin(g.timeSec * 3);
  ctx.globalAlpha = pulse;
  text(ctx, 'Click anywhere to begin', VIEW_W / 2, 590, 24, '#ffd23e', 'center', '800');
  ctx.globalAlpha = 1;
  if (g.log.length > 0) {
    const total = g.log.reduce((n, f) => n + f.value, 0);
    text(ctx, `Lifetime: ${g.log.length} fish · $${total} earned`, VIEW_W / 2, 640, 17, '#a8d8ea', 'center');
  }
  text(ctx, 'H help · M mute', VIEW_W / 2, 680, 15, 'rgba(255,255,255,0.6)', 'center');
}

function drawSpots(ctx, g) {
  ctx.fillStyle = 'rgba(8,20,26,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, `Day ${g.day} — pick your spot`, VIEW_W / 2, 150, 40, '#fff', 'center', '900');
  text(ctx, 'Spots and hours matter: dawn favours the big hunters, dusk the catfish.', VIEW_W / 2, 188, 18, '#ffd23e', 'center');
  SPOTS.forEach((s, i) => {
    const x = 140 + i * 360;
    const y = 240;
    panel(ctx, x, y, 320, 260);
    ctx.fillStyle = s.tint;
    rr(ctx, x + 16, y + 16, 288, 90, 10);
    ctx.fill();
    text(ctx, s.name, x + 160, y + 58, 26, '#fff', 'center', '800');
    text(ctx, s.blurb, x + 160, y + 140, 16, '#dfe9ec', 'center');
    text(ctx, `Fish: ${s.fish.map((id) => SPECIES[id].name).join(', ')}`, x + 160, y + 176, 14, '#a8d8ea', 'center');
    text(ctx, `Depth ${'●'.repeat(s.depth)}${'○'.repeat(3 - s.depth)}`, x + 160, y + 208, 15, '#ffd23e', 'center');
    text(ctx, `Press ${i + 1} or click`, x + 160, y + 240, 15, '#fff', 'center', '700');
  });
  text(ctx, 'Esc — back to title', VIEW_W / 2, 560, 16, 'rgba(255,255,255,0.7)', 'center');
}

function moneyLine(g) {
  return `Coin $${g.money} · Bait ×${g.bait} · Rod: ${rodOf(g).name} · Line: ${lineOf(g).name} · Lure: ${lureOf(g).name}`;
}

function drawShop(ctx, g) {
  ctx.fillStyle = 'rgba(8,20,26,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 90, 70, 1100, 660);
  text(ctx, 'Tackle Shop — Stillwater Lake', 130, 122, 32, '#fff', 'left', '900');
  text(ctx, moneyLine(g), 130, 152, 16, '#ffd23e');
  text(ctx, 'B close · click a row to buy', 1150, 122, 15, '#a8d8ea', 'right');
  // Gear columns.
  const cols = [
    { title: 'RODS', items: RODS, owned: g.gear.rod, buy: 'rod' },
    { title: 'LINES', items: LINES, owned: g.gear.line, buy: 'line' },
    { title: 'LURES', items: LURES, owned: g.gear.lure, buy: 'lure' },
  ];
  cols.forEach((col, ci) => {
    const x = 130 + ci * 330;
    text(ctx, col.title, x, 190, 16, '#a8d8ea', 'left', '800');
    col.items.forEach((it, ii) => {
      const y = 204 + ii * 96;
      const owned = ii === col.owned;
      const afford = g.money >= it.price;
      ctx.fillStyle = owned ? 'rgba(125,220,125,0.16)' : 'rgba(255,255,255,0.05)';
      rr(ctx, x, y, 300, 84, 10);
      ctx.fill();
      ctx.strokeStyle = owned ? '#7ddc7d' : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      text(ctx, it.name, x + 14, y + 26, 17, owned ? '#bfe9bf' : '#fff', 'left', '700');
      text(ctx, owned ? 'OWNED' : it.price === 0 ? 'FREE' : `$${it.price}`, x + 286, y + 26, 16, owned ? '#7ddc7d' : afford ? '#ffd23e' : '#e88a7a', 'right', '800');
      text(ctx, it.desc, x + 14, y + 52, 13, '#c8d4d8');
      if (it.tensionMax) text(ctx, `Tension cap ${it.tensionMax} · Reel ${it.reel}`, x + 14, y + 72, 13, '#a8d8ea');
      if (it.snap) text(ctx, `Snap limit ${it.snap}`, x + 14, y + 72, 13, '#a8d8ea');
    });
  });
  // Bait + sell row.
  const y = 540;
  text(ctx, 'BAIT & CATCH', 130, y, 16, '#a8d8ea', 'left', '800');
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  rr(ctx, 130, y + 14, 300, 84, 10);
  ctx.fill();
  text(ctx, `Worms ×${g.bait}`, 144, y + 46, 17, '#fff', 'left', '700');
  text(ctx, `Buy 5 worms — $${5 * 2}`, 144, y + 72, 14, g.money >= 10 ? '#ffd23e' : '#e88a7a');
  const creelValue = g.creel.reduce((n, f) => n + f.value, 0);
  ctx.fillStyle = 'rgba(255,210,62,0.12)';
  rr(ctx, 450, y + 14, 300, 84, 10);
  ctx.fill();
  text(ctx, `Creel: ${g.creel.length} fish`, 464, y + 46, 17, '#fff', 'left', '700');
  text(ctx, `Sell the catch — $${creelValue}`, 464, y + 72, 14, creelValue > 0 ? '#ffd23e' : '#a8a8a8');
  text(ctx, 'Click SELL to take the coin, or keep fishing and sell at dusk.', 770, y + 46, 14, '#c8d4d8');
  // Catch log.
  drawLogPanel(ctx, g, 130, 640 - 0, 1020, 66);
}

export function drawLogPanel(ctx, g, x, y, w, h) {
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  if (g.log.length === 0) {
    text(ctx, 'Catch log is empty — nothing caught yet today.', x + 14, y + 26, 15, '#a8d8ea');
    text(ctx, `Day's worth so far: $0`, x + 14, y + 50, 15, '#ffd23e');
    return;
  }
  const worth = g.log.filter((f) => f.day === g.day).reduce((n, f) => n + f.value, 0);
  text(ctx, 'CATCH LOG', x + 14, y + 22, 13, '#a8d8ea', 'left', '800');
  text(ctx, `Today: ${g.dayCaught} fish · worth $${worth}`, x + w - 14, y + 22, 14, '#ffd23e', 'right', '700');
  const recent = g.log.slice(-4).map((f) => `${f.name} ${f.kg.toFixed(2)}kg $${f.value}`).join('  ·  ');
  text(ctx, recent, x + 14, y + 46, 14, '#dfe9ec');
}

function drawSummary(ctx, g) {
  const s = g.summary || { caught: 0, earned: 0, sold: 0, biggest: null, worth: 0 };
  ctx.fillStyle = 'rgba(8,20,26,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 330, 150, 660, 470);
  text(ctx, `Day ${g.day} is done`, VIEW_W / 2, 210, 38, '#fff', 'center', '900');
  text(ctx, 'The sun is down on Stillwater Lake.', VIEW_W / 2, 244, 17, '#a8d8ea', 'center');
  const rows = [
    ['Fish caught', `${s.caught}`],
    ['Biggest catch', s.biggest ? `${s.biggest.name} · ${s.biggest.kg.toFixed(2)} kg` : '—'],
    ['Catch sold for', `$${s.sold}`],
    ['Coin in your pocket', `$${g.money}`],
  ];
  rows.forEach((r, i) => {
    const y = 300 + i * 34;
    text(ctx, r[0], VIEW_W / 2 - 260, y, 18, '#dfe9ec');
    text(ctx, r[1], VIEW_W / 2 + 260, y, 18, '#ffd23e', 'right', '700');
  });
  text(ctx, `The day was worth $${s.worth}`, VIEW_W / 2, 470, 30, '#ffd23e', 'center', '900');
  const total = g.log.reduce((n, f) => n + f.value, 0);
  text(ctx, `All days together: ${g.log.length} fish · $${total}`, VIEW_W / 2, 506, 16, '#a8d8ea', 'center');
  const pulse = 0.65 + 0.35 * Math.sin(g.timeSec * 3);
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press Enter — fish another day', VIEW_W / 2, 566, 20, '#fff', 'center', '800');
  ctx.globalAlpha = 1;
}

function drawHelp(ctx, g) {
  panel(ctx, VIEW_W / 2 - 300, 180, 600, 420);
  text(ctx, 'How to fish', VIEW_W / 2, 232, 30, '#fff', 'center', '900');
  const lines = [
    ['Click water', 'cast the bobber where you click'],
    ['SPACE / click', 'hook the fish when the bobber plunges'],
    ['Hold MOUSE / SPACE', 'reel the fish in'],
    ['A / D or ← / →', 'steer the rod to follow the fish'],
    ['B', 'tackle shop — gear, bait, sell the catch'],
    ['L', 'catch log'],
    ['1 / 2 / 3', 'pick a spot at dawn'],
    ['P', 'pause · M mute · H close this help'],
  ];
  lines.forEach((l, i) => {
    const y = 278 + i * 36;
    text(ctx, l[0], VIEW_W / 2 - 260, y, 17, '#ffd23e', 'left', '700');
    text(ctx, l[1], VIEW_W / 2 - 40, y, 17, '#dfe9ec');
  });
}

export function drawGame(ctx, g, world) {
  const pal = paletteFor(g.dayT);
  drawSky(ctx, pal, g.dayT, world.clouds, g.timeSec);
  drawWater(ctx, pal, g.timeSec, g.spot || SPOTS[0], g.ripples);
  if (g.spot && g.spot.id === 'lilies') drawLilyPads(ctx, g.timeSec);
  drawReeds(ctx, world.reeds, g.timeSec);
  // Fish shadows under the water.
  for (const f of g.fishes) {
    if (f.state === 'hooked') continue;
    if (f.state === 'nibble' || f.state === 'approach') {
      // A curious fish shows itself near the bobber.
      drawFishShape(ctx, f, g.timeSec, false);
    } else if (f.y < WATER_TOP + 190) {
      drawFishShape(ctx, f, g.timeSec, false);
    } else {
      // Deep fish: just a dark ripple of a shape.
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#0e2a33';
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, 26 * f.size + 10, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  drawDock(ctx);
  drawRodAndLine(ctx, g);
  // Hooked fish, on the end of the line.
  if (g.cast && g.cast.state === 'fight' && g.cast.hookedFish) {
    const f = g.cast.hookedFish;
    drawFishShape(ctx, f, g.timeSec, true);
    if (f.y < WATER_TOP + 30) {
      addSplashOnce(g, f.x, f.y);
    }
  }
  // Splash particles.
  for (const p of g.particles) {
    ctx.globalAlpha = clamp(1 - p.age / p.life, 0, 1);
    ctx.fillStyle = '#dff2f7';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (g.phase === 'play' || g.phase === 'shop') drawHud(ctx, g);
  if (g.cast && g.cast.state === 'fight') drawFightMeters(ctx, g);
  if (g.phase === 'play') drawCreelChips(ctx, g);
  drawBanner(ctx, g);
  if (g.showLog) {
    panel(ctx, 90, 90, 1100, 620, 'rgba(12,26,32,0.94)');
    text(ctx, 'Catch log', 130, 142, 30, '#fff', 'left', '900');
    text(ctx, 'L close', 1150, 142, 15, '#a8d8ea', 'right');
    if (g.log.length === 0) {
      text(ctx, 'Nothing caught yet. The lake is patient. So are you.', 130, 200, 18, '#dfe9ec');
    } else {
      g.log.slice(-16).forEach((f, i) => {
        const y = 190 + i * 26;
        text(ctx, `Day ${f.day} · ${String(Math.floor(f.hour)).padStart(2, '0')}:${String(Math.floor((f.hour % 1) * 60)).padStart(2, '0')}`, 130, y, 16, '#a8d8ea');
        text(ctx, f.name, 330, y, 16, '#fff', 'left', '700');
        text(ctx, `${f.kg.toFixed(2)} kg`, 700, y, 16, '#dfe9ec');
        text(ctx, `$${f.value}`, 900, y, 16, '#ffd23e', 'right', '700');
      });
      const total = g.log.reduce((n, f) => n + f.value, 0);
      text(ctx, `All days: ${g.log.length} fish · worth $${total}`, 130, 190 + Math.min(16, g.log.length) * 26 + 10, 18, '#ffd23e', 'left', '700');
    }
  }
  if (g.phase === 'title') drawTitle(ctx, g);
  if (g.phase === 'spots') drawSpots(ctx, g);
  if (g.phase === 'shop') drawShop(ctx, g);
  if (g.phase === 'summary') drawSummary(ctx, g);
  if (g.showHelp) drawHelp(ctx, g);
  if (g.paused && g.phase === 'play') {
    ctx.fillStyle = 'rgba(8,20,26,0.5)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'Paused', VIEW_W / 2, 380, 48, '#fff', 'center', '900');
    text(ctx, 'Press P to keep fishing', VIEW_W / 2, 424, 18, '#a8d8ea', 'center');
  }
}

// A splash particle burst, at most once per frame per fish, while it fights
// at the surface.
let lastSplashFrame = -1;
function addSplashOnce(g, x, y) {
  const frame = Math.floor(g.timeSec * 10);
  if (frame === lastSplashFrame) return;
  lastSplashFrame = frame;
  for (let i = 0; i < 3; i++) {
    g.particles.push({
      x: x + (g.rng() - 0.5) * 30, y,
      vx: (g.rng() - 0.5) * 120, vy: -range(g.rng, 40, 160),
      age: 0, life: 0.5, size: 2.5,
    });
  }
}
