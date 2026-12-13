// scene.js — painting the Mirror Estuary: a sky that lives through one day,
// glassy layered water, the dock, the fisher, and every fish shape.
// Pure canvas 2D, no image assets; the whole look is drawn from code.

import { ZONES } from './species.js';

export const W = 1280;
export const H = 800;
export const HORIZON = 332;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// One keyframe per light of the day; paletteAt blends between neighbours.
const KEYS = [
  { h: 5.4,  skyTop:[38,48,96],   skyMid:[122,92,140],  skyLow:[255,166,110], waterTop:[86,110,158],  waterDeep:[24,44,86],   sun:[255,176,102], hillFar:[74,80,120],  hillNear:[44,58,84],  dark:0.55 },
  { h: 7.4,  skyTop:[84,150,214], skyMid:[168,205,232], skyLow:[255,224,168], waterTop:[92,168,196],  waterDeep:[30,92,128],  sun:[255,226,150], hillFar:[96,138,150], hillNear:[52,96,92],  dark:0.08 },
  { h: 12.0, skyTop:[62,152,228], skyMid:[140,205,240], skyLow:[214,242,248], waterTop:[64,178,204],  waterDeep:[22,104,146], sun:[255,248,214], hillFar:[104,158,160],hillNear:[56,112,96], dark:0 },
  { h: 16.6, skyTop:[76,140,210], skyMid:[160,196,226], skyLow:[255,216,158], waterTop:[78,164,192],  waterDeep:[28,96,132],  sun:[255,220,140], hillFar:[100,140,148],hillNear:[54,100,90], dark:0.05 },
  { h: 18.6, skyTop:[70,72,140],  skyMid:[196,110,120], skyLow:[255,150,84],  waterTop:[96,110,168],  waterDeep:[30,48,96],   sun:[255,150,80],  hillFar:[84,76,116],  hillNear:[46,54,82],  dark:0.34 },
  { h: 19.6, skyTop:[26,30,72],   skyMid:[74,58,110],   skyLow:[196,104,96],  waterTop:[52,66,118],   waterDeep:[16,28,64],   sun:[255,128,84],  hillFar:[52,54,92],   hillNear:[30,38,64],  dark:0.72 },
];

const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

export function paletteAt(hour) {
  let i = 0;
  while (i < KEYS.length - 2 && hour > KEYS[i + 1].h) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = clamp((hour - a.h) / (b.h - a.h), 0, 1);
  const out = { dark: lerp(a.dark, b.dark, t) };
  for (const k of ['skyTop', 'skyMid', 'skyLow', 'waterTop', 'waterDeep', 'sun', 'hillFar', 'hillNear']) {
    out[k] = mix3(a[k], b[k], t);
  }
  return out;
}

// Deterministic scatter so reeds, stars and sparkles never swim about.
function scatter(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const STARS = (() => { const r = scatter(7101); return Array.from({ length: 130 }, () => [r() * W, r() * 270, 0.6 + r() * 1.7, r() * 6.28]); })();
const REEDS = (() => { const r = scatter(4402); return Array.from({ length: 62 }, () => ({ x: 330 + r() * 920, y: 356 + r() * 84, h: 24 + r() * 42, lean: (r() - 0.5) * 14, ph: r() * 6.28 })); })();
const PADS = (() => { const r = scatter(9021); return Array.from({ length: 16 }, () => ({ x: 380 + r() * 840, y: 384 + r() * 120, r: 12 + r() * 22, ph: r() * 6.28 })); })();
const PINES = (() => { const r = scatter(3311); return Array.from({ length: 70 }, () => ({ x: r() * W, s: 0.5 + r() * 1.1 })); })();

function drawSky(ctx, G, pal, t) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
  g.addColorStop(0, rgb(pal.skyTop));
  g.addColorStop(0.55, rgb(pal.skyMid));
  g.addColorStop(1, rgb(pal.skyLow));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON + 30);

  if (pal.dark > 0.12) {
    for (const [x, y, r, ph] of STARS) {
      ctx.globalAlpha = pal.dark * (0.45 + 0.55 * Math.abs(Math.sin(t * 0.7 + ph)));
      ctx.fillStyle = '#fff8e6';
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // The sun rides one long arc from first light to last.
  const dayT = clamp((G.hour - 5.4) / (19.6 - 5.4), 0, 1);
  const sunX = lerp(150, 1130, dayT);
  const sunY = HORIZON - 26 - Math.sin(dayT * Math.PI) * 238;
  G.sunX = sunX; G.sunY = sunY;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, rgb(pal.sun, 0.85));
  glow.addColorStop(0.25, rgb(pal.sun, 0.34));
  glow.addColorStop(1, rgb(pal.sun, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = rgb(pal.sun);
  ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.arc(sunX, sunY, 23, 0, 6.29); ctx.fill();

  // Crescent moon waiting at the dusk edge.
  if (pal.dark > 0.3) {
    ctx.globalAlpha = (pal.dark - 0.3) * 1.3;
    ctx.fillStyle = '#f4f0dc';
    ctx.beginPath(); ctx.arc(1158, 74, 21, 0, 6.29); ctx.fill();
    ctx.fillStyle = rgb(pal.skyTop);
    ctx.beginPath(); ctx.arc(1148, 66, 18, 0, 6.29); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Drifting cloud banks, heavier when weather rolls in.
  const cloudN = 5 + Math.round(G.weather.cloud * 6);
  for (let i = 0; i < cloudN; i++) {
    const speed = 4 + i * 1.7 + G.weather.wind * 14;
    const cx = ((i * 263 + t * speed) % (W + 420)) - 210;
    const cy = 44 + (i * 47) % 168;
    const s = 0.75 + (i % 4) * 0.24;
    ctx.fillStyle = `rgba(255,252,248,${0.34 + G.weather.cloud * 0.3})`;
    for (const [dx, dy, rx, ry] of [[0, 0, 86, 24], [-58, 8, 56, 18], [58, 7, 62, 19], [-16, -16, 52, 20], [30, -12, 44, 17]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * s, cy + dy * s, rx * s, ry * s, 0, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = rgb(pal.skyLow, 0.20);
    ctx.beginPath(); ctx.ellipse(cx, cy + 16 * s, 88 * s, 13 * s, 0, 0, 6.29); ctx.fill();
  }

  // Birds heading home as the light goes.
  ctx.strokeStyle = `rgba(30,38,60,${0.35 + pal.dark * 0.4})`;
  ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = ((i * 197 + t * (16 + i * 2)) % (W + 160)) - 80;
    const by = 92 + (i * 31) % 120 + Math.sin(t * 1.4 + i * 2.1) * 7;
    const flap = Math.sin(t * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
}

function drawHills(ctx, G, pal, t) {
  // Far ridge with a snow-kissed peak, then the pine shore.
  ctx.fillStyle = rgb(pal.hillFar, 0.88);
  ctx.beginPath();
  ctx.moveTo(0, HORIZON);
  const ridge = [[0, 268], [150, 206], [300, 252], [452, 168], [560, 236], [700, 196], [850, 258], [990, 188], [1120, 244], [1280, 214], [1280, HORIZON]];
  for (const [x, y] of ridge) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.moveTo(416, 196); ctx.lineTo(452, 168); ctx.lineTo(490, 198); ctx.lineTo(468, 192); ctx.lineTo(452, 202); ctx.lineTo(436, 190);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = rgb(pal.hillNear);
  ctx.beginPath();
  ctx.moveTo(0, HORIZON);
  const shore = [[0, 300], [210, 282], [430, 306], [640, 288], [880, 308], [1080, 286], [1280, 302], [1280, HORIZON]];
  for (const [x, y] of shore) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = rgb(mix3(pal.hillNear, [10, 26, 24], 0.55));
  for (const p of PINES) {
    const baseY = 306 + Math.sin(p.x * 0.011) * 9;
    const hgt = 26 * p.s;
    ctx.beginPath();
    ctx.moveTo(p.x, baseY - hgt);
    ctx.lineTo(p.x - 8 * p.s, baseY);
    ctx.lineTo(p.x + 8 * p.s, baseY);
    ctx.closePath(); ctx.fill();
  }

  // The little lighthouse on the right headland; its beam wakes at dusk.
  const lx = 1186, ly = 300;
  ctx.fillStyle = rgb(mix3(pal.hillNear, [0, 0, 0], 0.25));
  ctx.beginPath(); ctx.ellipse(lx + 8, ly + 4, 74, 17, 0, 0, 6.29); ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#c9503f' : '#f2ead8';
    const w0 = 17 - i * 2.2;
    ctx.fillRect(lx - w0 / 2, ly - 18 - i * 17, w0, 17);
  }
  ctx.fillStyle = '#2c3444';
  ctx.fillRect(lx - 9, ly - 96, 18, 12);
  ctx.beginPath(); ctx.moveTo(lx - 12, ly - 96); ctx.lineTo(lx, ly - 112); ctx.lineTo(lx + 12, ly - 96); ctx.closePath(); ctx.fill();
  const lamp = pal.dark > 0.18;
  ctx.fillStyle = lamp ? '#ffe9a3' : '#8fa5b5';
  ctx.fillRect(lx - 6, ly - 94, 12, 9);
  if (lamp) {
    const ang = Math.sin(t * 0.45) * 0.5 + 2.75;
    const beam = ctx.createLinearGradient(lx, ly - 90, lx + Math.cos(ang) * 330, ly - 90 + Math.sin(ang) * 330);
    beam.addColorStop(0, 'rgba(255,233,163,0.34)');
    beam.addColorStop(1, 'rgba(255,233,163,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 90);
    ctx.lineTo(lx + Math.cos(ang - 0.07) * 340, ly - 90 + Math.sin(ang - 0.07) * 340);
    ctx.lineTo(lx + Math.cos(ang + 0.07) * 340, ly - 90 + Math.sin(ang + 0.07) * 340);
    ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, G, pal, t) {
  const g = ctx.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, rgb(pal.waterTop));
  g.addColorStop(0.45, rgb(mix3(pal.waterTop, pal.waterDeep, 0.55)));
  g.addColorStop(1, rgb(pal.waterDeep));
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Zone tints, and their names while the player is choosing a cast.
  for (const z of ZONES) {
    const zg = ctx.createLinearGradient(0, z.y0, 0, z.y1);
    zg.addColorStop(0, 'rgba(0,0,0,0)');
    zg.addColorStop(0.25, z.tint);
    zg.addColorStop(0.8, z.tint);
    zg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = zg;
    ctx.fillRect(0, z.y0, W, z.y1 - z.y0);
  }
  ctx.fillStyle = 'rgba(6,26,52,0.30)';
  ctx.beginPath(); ctx.ellipse(930, 686, 268, 62, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(140,220,255,0.10)';
  ctx.beginPath(); ctx.ellipse(930, 682, 268, 58, 0, 0, 6.29); ctx.fill();
  if ((G.state === 'aim' || G.state === 'charge') && G.panel === 'none') {
    ctx.font = '600 15px Georgia, serif';
    ctx.textAlign = 'right';
    for (const z of ZONES) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillText(z.name.toUpperCase(), W - 26, z.y0 + 24);
    }
    ctx.textAlign = 'left';
  }

  // The sun's road across the water.
  const sx = G.sunX || 640;
  for (let i = 0; i < 46; i++) {
    const y = HORIZON + 8 + i * 10.2;
    const spread = 16 + i * 3.4;
    const wob = Math.sin(t * 2.2 + i * 1.93) * spread * 0.42 + Math.sin(i * 12.9898) * spread * 0.55;
    const len = spread * (0.5 + 0.5 * Math.abs(Math.sin(t * 1.7 + i * 2.7)));
    ctx.strokeStyle = rgb(pal.sun, Math.max(0.04, 0.30 - i * 0.005));
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(sx + wob - len / 2, y);
    ctx.lineTo(sx + wob + len / 2, y);
    ctx.stroke();
  }

  // Layered wave strokes, nearer rows longer and slower.
  for (let row = 0; row < 15; row++) {
    const y = HORIZON + 16 + row * 30;
    const amp = 2 + row * 0.55;
    ctx.strokeStyle = `rgba(255,255,255,${0.10 + row * 0.012})`;
    ctx.lineWidth = 1.6 + row * 0.14;
    ctx.beginPath();
    for (let x = 290; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.016 + t * (1.1 + row * 0.06) + row * 1.7) * amp;
      if (x === 290) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Lily pads with one brave flower.
  for (const p of PADS) {
    const bob = Math.sin(t * 1.3 + p.ph) * 2;
    ctx.fillStyle = 'rgba(52,120,74,0.85)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + bob, p.r, p.r * 0.36, 0, 0.5, 5.9); ctx.fill();
    ctx.fillStyle = 'rgba(96,168,104,0.8)';
    ctx.beginPath(); ctx.ellipse(p.x - p.r * 0.2, p.y + bob - 2, p.r * 0.62, p.r * 0.22, 0, 0.5, 5.9); ctx.fill();
  }
  ctx.fillStyle = '#ffb7cf';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.28;
    ctx.beginPath(); ctx.ellipse(612 + Math.cos(a) * 7, 428 + Math.sin(a) * 3.4, 7, 4.4, a, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#ffe08a';
  ctx.beginPath(); ctx.arc(612, 428, 4.4, 0, 6.29); ctx.fill();

  // Reeds swaying in the shallows.
  ctx.lineCap = 'round';
  for (const r of REEDS) {
    const sway = Math.sin(t * 1.15 + r.ph) * 5 + G.weather.wind * 9;
    ctx.strokeStyle = 'rgba(46,104,66,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(r.x, r.y + 16);
    ctx.quadraticCurveTo(r.x + r.lean * 0.4, r.y - r.h * 0.55, r.x + r.lean + sway, r.y - r.h);
    ctx.stroke();
    if ((r.x | 0) % 5 === 0) {
      ctx.fillStyle = '#7a5230';
      ctx.beginPath(); ctx.ellipse(r.x + r.lean + sway, r.y - r.h - 6, 3.6, 10, 0.16, 0, 6.29); ctx.fill();
    }
  }
}

// A fish drawn from its species card: body, belly, pattern, fins and tail.
// `len` is nose-to-tail pixels; dir +1 faces right. Used underwater as a
// shadow, on the line mid-leap, and on the catch card and logbook.
export function drawFish(ctx, x, y, len, dir, sp, t, opts = {}) {
  const hgt = len * (sp.tail === 'ribbon' ? 0.20 : 0.34);
  const wag = Math.sin(t * (opts.wagSpeed || 7) + (opts.phase || 0)) * (opts.wag ?? 0.16);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(opts.rot || 0);
  ctx.scale(dir, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  // Tail first, behind the body.
  ctx.fillStyle = opts.silhouette || sp.fin;
  const tx = -len * 0.46, tw = Math.sin(t * (opts.wagSpeed || 7) + (opts.phase || 0)) * len * 0.07;
  ctx.beginPath();
  if (sp.tail === 'fork') {
    ctx.moveTo(tx, 0);
    ctx.lineTo(tx - len * 0.17, -hgt * 0.60 + tw);
    ctx.lineTo(tx - len * 0.09, 0);
    ctx.lineTo(tx - len * 0.17, hgt * 0.60 + tw);
  } else if (sp.tail === 'spear') {
    ctx.moveTo(tx, 0);
    ctx.lineTo(tx - len * 0.23, -hgt * 0.26 + tw);
    ctx.lineTo(tx - len * 0.23, hgt * 0.26 + tw);
  } else if (sp.tail === 'ribbon') {
    ctx.moveTo(tx, 0);
    ctx.quadraticCurveTo(tx - len * 0.22, -hgt * 0.42 + tw, tx - len * 0.32, tw * 1.6);
    ctx.quadraticCurveTo(tx - len * 0.22, hgt * 0.42 + tw, tx, 0);
  } else {
    ctx.moveTo(tx, 0);
    ctx.quadraticCurveTo(tx - len * 0.19, -hgt * 0.56 + tw, tx - len * 0.17, tw);
    ctx.quadraticCurveTo(tx - len * 0.19, hgt * 0.56 + tw, tx, 0);
  }
  ctx.closePath(); ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.16, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.80, len * 0.20, -hgt * 0.40);
  ctx.quadraticCurveTo(0, -hgt * 0.30, -len * 0.16, -hgt * 0.42);
  ctx.fill();

  // Body: a plump teardrop, nose at +x.
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(len * 0.5, 0);
    ctx.bezierCurveTo(len * 0.30, -hgt * 0.62, -len * 0.10, -hgt * 0.58, -len * 0.46, -hgt * 0.10);
    ctx.quadraticCurveTo(-len * 0.50, 0, -len * 0.46, hgt * 0.10);
    ctx.bezierCurveTo(-len * 0.10, hgt * 0.58, len * 0.30, hgt * 0.62, len * 0.5, 0);
    ctx.closePath();
  };
  const grad = ctx.createLinearGradient(0, -hgt * 0.6, 0, hgt * 0.6);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.62, sp.body);
  grad.addColorStop(1, sp.belly);
  bodyPath();
  ctx.fillStyle = opts.silhouette || grad;
  ctx.fill();

  if (!opts.silhouette) {
    ctx.save();
    bodyPath(); ctx.clip();
    // Belly light.
    ctx.fillStyle = sp.belly;
    ctx.globalAlpha *= 0.85;
    ctx.beginPath(); ctx.ellipse(len * 0.06, hgt * 0.52, len * 0.42, hgt * 0.34, 0, 0, 6.29); ctx.fill();
    ctx.globalAlpha = opts.alpha ?? 1;
    // Species pattern.
    if (sp.pattern === 'stripes') {
      ctx.strokeStyle = sp.fin; ctx.lineWidth = Math.max(2, len * 0.035); ctx.globalAlpha *= 0.65;
      for (let i = 0; i < 5; i++) {
        const px = len * (0.26 - i * 0.15);
        ctx.beginPath(); ctx.moveTo(px, -hgt * 0.55); ctx.quadraticCurveTo(px - len * 0.05, 0, px, hgt * 0.55); ctx.stroke();
      }
    } else if (sp.pattern === 'bands') {
      ctx.fillStyle = sp.fin; ctx.globalAlpha *= 0.5;
      for (let i = 0; i < 4; i++) ctx.fillRect(len * (0.18 - i * 0.17), -hgt * 0.6, len * 0.07, hgt * 1.2);
    } else if (sp.pattern === 'spots') {
      ctx.fillStyle = sp.fin; ctx.globalAlpha *= 0.55;
      const r = scatter(sp.id.length * 977 + len | 0);
      for (let i = 0; i < 16; i++) {
        ctx.beginPath();
        ctx.arc(len * (0.36 - r() * 0.74), (r() - 0.62) * hgt * 0.8, 1.6 + r() * len * 0.022, 0, 6.29);
        ctx.fill();
      }
    } else if (sp.pattern === 'glow') {
      ctx.fillStyle = '#b8ffe9';
      for (let i = 0; i < 7; i++) {
        const px = len * (0.34 - i * 0.12);
        ctx.globalAlpha = (opts.alpha ?? 1) * (0.55 + 0.45 * Math.sin(t * 3.4 + i * 1.3));
        ctx.beginPath(); ctx.arc(px, hgt * 0.10, Math.max(2, len * 0.028), 0, 6.29); ctx.fill();
      }
      ctx.globalAlpha = opts.alpha ?? 1;
    } else if (sp.pattern === 'prism') {
      const sheen = ctx.createLinearGradient(-len * 0.5, -hgt, len * 0.5, hgt);
      sheen.addColorStop(0, 'rgba(255,170,220,0.30)');
      sheen.addColorStop(0.4, 'rgba(160,230,255,0.34)');
      sheen.addColorStop(0.7, 'rgba(255,240,170,0.30)');
      sheen.addColorStop(1, 'rgba(190,170,255,0.30)');
      ctx.fillStyle = sheen;
      ctx.fillRect(-len * 0.55, -hgt * 0.7, len * 1.1, hgt * 1.4);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.4;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.arc(len * (0.24 - i * 0.16), 0, hgt * 0.42, -1.1, 1.1); ctx.stroke();
      }
    }
    // Scale arcs catching the light.
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.arc(len * (0.16 - i * 0.14), -hgt * 0.08, hgt * 0.30, -1.2, 0.7); ctx.stroke();
    }
    ctx.restore();
  }

  // Pectoral fin, gill, eye, mouth.
  ctx.fillStyle = opts.silhouette || sp.fin;
  ctx.globalAlpha = (opts.alpha ?? 1) * 0.9;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, hgt * 0.16);
  ctx.quadraticCurveTo(len * 0.02, hgt * 0.62 + wag * len * 0.1, -len * 0.08, hgt * 0.30);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = opts.alpha ?? 1;
  if (!opts.silhouette) {
    ctx.strokeStyle = 'rgba(20,34,44,0.45)'; ctx.lineWidth = Math.max(1.6, len * 0.016);
    ctx.beginPath(); ctx.arc(len * 0.24, 0, hgt * 0.40, -1.15, 1.15); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.16, clamp(len * 0.045, 2.6, 9), 0, 6.29); ctx.fill();
    ctx.fillStyle = '#16222e';
    ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.16, clamp(len * 0.026, 1.5, 5.2), 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(len * 0.385, -hgt * 0.20, Math.max(0.8, len * 0.010), 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(20,34,44,0.6)'; ctx.lineWidth = Math.max(1.6, len * 0.014);
    ctx.beginPath(); ctx.arc(len * 0.47, hgt * 0.05, len * 0.045, 0.4, 2.2); ctx.stroke();
    if (sp.whiskers) {
      ctx.strokeStyle = sp.belly; ctx.lineWidth = 2;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.46, hgt * 0.08 * s);
        ctx.quadraticCurveTo(len * 0.62, hgt * 0.30 * s, len * 0.70, hgt * 0.16 * s + wag * 8);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawDockAndFisher(ctx, G, pal, t) {
  // Pier reaching in from the lower left, planks in perspective.
  const deckY = 648;
  ctx.fillStyle = 'rgba(10,30,50,0.35)';
  ctx.beginPath(); ctx.ellipse(150, deckY + 96, 240, 30, 0, 0, 6.29); ctx.fill();
  for (const px of [36, 150, 268]) {
    ctx.fillStyle = '#5d4630';
    ctx.fillRect(px, deckY + 6, 20, 118);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.ellipse(px + 10, deckY + 118, 30, 7, 0, 0, 6.29); ctx.fill();
  }
  const plankCols = ['#8a6a48', '#7d5f40', '#93734e', '#75573a', '#86664a', '#7d5f40'];
  for (let i = 0; i < 6; i++) {
    const y0 = deckY + i * 15;
    ctx.fillStyle = plankCols[i];
    ctx.beginPath();
    ctx.moveTo(-10, y0);
    ctx.lineTo(316 - i * 7, y0 - 4);
    ctx.lineTo(310 - i * 7, y0 + 12);
    ctx.lineTo(-10, y0 + 15);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(40,26,14,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(60,40,20,0.35)';
    ctx.beginPath(); ctx.moveTo(8, y0 + 7); ctx.lineTo(290 - i * 7, y0 + 3); ctx.stroke();
  }
  ctx.fillStyle = '#6b4f34';
  ctx.fillRect(292, deckY - 44, 16, 52);
  ctx.fillStyle = '#7d5f40';
  ctx.beginPath(); ctx.ellipse(300, deckY - 44, 11, 5, 0, 0, 6.29); ctx.fill();

  // Crate, bucket of the day's catch, coiled rope.
  ctx.fillStyle = '#9a764e'; ctx.fillRect(26, deckY - 46, 62, 46);
  ctx.strokeStyle = '#6b4f34'; ctx.lineWidth = 3; ctx.strokeRect(26, deckY - 46, 62, 46);
  ctx.beginPath(); ctx.moveTo(26, deckY - 46); ctx.lineTo(88, deckY); ctx.moveTo(88, deckY - 46); ctx.lineTo(26, deckY); ctx.stroke();
  ctx.fillStyle = '#4e7d8c';
  ctx.beginPath();
  ctx.moveTo(104, deckY - 40); ctx.lineTo(146, deckY - 40); ctx.lineTo(140, deckY); ctx.lineTo(110, deckY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#35606e'; ctx.fillRect(102, deckY - 46, 46, 8);
  if (G.log.length) {
    const last = G.log[G.log.length - 1];
    drawFish(ctx, 125, deckY - 46, 44, 1, last.species, t, { rot: -0.5, wagSpeed: 3 });
  }
  ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(206, deckY + 34 - i * 3, 30 - i * 7, 9 - i * 2, 0, 0, 6.29); ctx.stroke();
  }

  // Lantern on the end post: lit at dawn/dusk, brighter once upgraded.
  const lit = pal.dark > 0.14 || G.upgrades.lantern > 0;
  if (lit) {
    const lg = ctx.createRadialGradient(300, deckY - 66, 2, 300, deckY - 66, 90 + G.upgrades.lantern * 55);
    lg.addColorStop(0, 'rgba(255,214,130,0.55)');
    lg.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(160, deckY - 220, 300, 300);
  }
  ctx.strokeStyle = '#33302c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(300, deckY - 44); ctx.lineTo(300, deckY - 82); ctx.stroke();
  ctx.fillStyle = '#33302c'; ctx.fillRect(288, deckY - 82, 24, 30);
  ctx.fillStyle = lit ? '#ffd982' : '#9db4bd';
  ctx.fillRect(292, deckY - 78, 16, 22);

  // ---- the fisher ------------------------------------------------------
  const lean = G.lean || 0;                       // -1..1 while fighting
  const breathe = Math.sin(t * 1.6) * 1.6;
  const fx = 196, fy = deckY;                     // feet
  const hipY = fy - 86, shY = fy - 142 + breathe;
  const shX = fx + lean * 16;
  ctx.lineCap = 'round';
  // Legs and boots, braced when a fish pulls.
  ctx.strokeStyle = '#3d4c5c'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(fx - 4, hipY); ctx.lineTo(fx - 20 - lean * 8, fy - 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 6, hipY); ctx.lineTo(fx + 26 + lean * 10, fy - 8); ctx.stroke();
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(fx - 34 - lean * 8, fy - 12, 28, 11);
  ctx.fillRect(fx + 16 + lean * 10, fy - 12, 30, 11);
  // Coat.
  const coat = ctx.createLinearGradient(fx - 30, shY, fx + 34, hipY + 16);
  coat.addColorStop(0, '#d97b3f'); coat.addColorStop(1, '#b45a28');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(shX - 27, shY + 4);
  ctx.quadraticCurveTo(shX, shY - 12, shX + 28, shY + 6);
  ctx.lineTo(fx + 24, hipY + 18);
  ctx.quadraticCurveTo(fx, hipY + 28, fx - 24, hipY + 18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8f4520';
  ctx.fillRect(fx - 24, hipY + 8, 48, 9);
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(fx - 5, hipY + 8, 11, 9);
  // Scarf fluttering with the wind.
  ctx.strokeStyle = '#3f7d8c'; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(shX - 6, shY + 2);
  ctx.quadraticCurveTo(shX - 34 - G.weather.wind * 22, shY + 12 + Math.sin(t * 5) * 4,
                       shX - 52 - G.weather.wind * 34, shY + 30 + Math.sin(t * 6.2) * 6);
  ctx.stroke();
  // Head, hat, face in profile looking down the line.
  const headX = shX + 4, headY = shY - 24 + breathe * 0.5;
  ctx.fillStyle = '#eebd93';
  ctx.beginPath(); ctx.arc(headX, headY, 17, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5d4630';
  ctx.beginPath(); ctx.arc(headX - 3, headY + 7, 13, 0.25, 2.6); ctx.fill();   // beard
  ctx.fillStyle = '#22303e';
  ctx.beginPath(); ctx.arc(headX + 8, headY - 2, 2.4, 0, 6.29); ctx.fill();    // eye
  ctx.strokeStyle = '#b57e52'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(headX + 9, headY + 6, 5, 0.3, 1.7); ctx.stroke();   // smile
  ctx.fillStyle = '#31566b';
  ctx.beginPath(); ctx.ellipse(headX, headY - 13, 27, 7.5, -0.06, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(headX - 1, headY - 14, 16, Math.PI, 6.29); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(headX - 16, headY - 17, 32, 5);

  // Arms to the rod handle; rod bends with charge and tension.
  const handX = shX + 52, handY = shY + 38 + lean * 8;
  ctx.strokeStyle = '#c96a33'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(shX + 14, shY + 12); ctx.quadraticCurveTo(shX + 40, shY + 34, handX, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shX + 4, shY + 16); ctx.quadraticCurveTo(shX + 30, shY + 52, handX - 16, handY + 14); ctx.stroke();
  ctx.fillStyle = '#eebd93';
  ctx.beginPath(); ctx.arc(handX, handY, 7.5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(handX - 16, handY + 14, 7, 0, 6.29); ctx.fill();

  const bend = G.rodBend || 0;                    // 0 rest .. 1 doubled over
  const castSwing = G.castSwing || 0;             // -1 wound back .. 1 whipped fwd
  const buttX = handX - 34, buttY = handY + 26;
  const tipBaseX = handX + 218, tipBaseY = handY - 168;
  const tipX = tipBaseX - bend * 92 + castSwing * 60;
  const tipY = tipBaseY + bend * 118 - Math.abs(castSwing) * 26 + Math.sin(t * 1.8) * 2;
  const ctrlX = (buttX + tipX) / 2 + 26 - bend * 30;
  const ctrlY = (buttY + tipY) / 2 - 34 + bend * 44;
  ctx.strokeStyle = '#6e4a2f'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(buttX, buttY); ctx.lineTo(handX + 6, handY - 4); ctx.stroke();
  const rodGrad = ctx.createLinearGradient(buttX, buttY, tipX, tipY);
  rodGrad.addColorStop(0, '#8a5a34'); rodGrad.addColorStop(1, '#4e7d8c');
  ctx.strokeStyle = rodGrad; ctx.lineWidth = 4.6;
  ctx.beginPath(); ctx.moveTo(handX, handY); ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY); ctx.stroke();
  // Reel under the handle, spinning while line is won back.
  ctx.fillStyle = '#c9a44e';
  ctx.beginPath(); ctx.arc(handX - 8, handY + 20, 11, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#8a6d2a';
  ctx.beginPath(); ctx.arc(handX - 8, handY + 20, 5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#6e5620'; ctx.lineWidth = 3;
  const ra = G.reelAngle || 0;
  ctx.beginPath();
  ctx.moveTo(handX - 8, handY + 20);
  ctx.lineTo(handX - 8 + Math.cos(ra) * 17, handY + 20 + Math.sin(ra) * 17);
  ctx.stroke();
  G.rodTip = { x: tipX, y: tipY };
  return G.rodTip;
}

function drawLineAndBobber(ctx, G, t) {
  const tip = G.rodTip || { x: 470, y: 330 };
  const target = G.lineTarget;
  if (!target) return;
  const taut = G.state === 'fight' || G.state === 'bite';
  const sag = taut ? 6 : 46;
  ctx.strokeStyle = taut ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.62)';
  ctx.lineWidth = taut ? 2.2 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag * 0.4, target.x, target.y);
  ctx.stroke();

  if (G.bobber.visible) {
    const dip = G.bobber.dip || 0;
    const bx = G.bobber.x, by = G.bobber.y + Math.sin(t * 2.6) * 2.4 + dip * 9;
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(bx, G.bobber.y + 7, 17 + Math.sin(t * 3) * 3, 4.6, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e8e4da';
    ctx.beginPath(); ctx.arc(bx, by, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#d8402e';
    ctx.beginPath(); ctx.arc(bx, by, 9, Math.PI, 6.29); ctx.fill();
    ctx.fillRect(bx - 1.8, by - 19, 3.6, 11);
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath(); ctx.arc(bx, by - 20, 3.6, 0, 6.29); ctx.fill();
  }
}

// The full frame: sky, hills, water, shadows, dock, fisher, line, weather.
export function drawScene(ctx, G, t) {
  const pal = paletteAt(G.hour);
  G.palette = pal;
  drawSky(ctx, G, pal, t);
  drawHills(ctx, G, pal, t);
  drawWater(ctx, G, pal, t);

  // Fish shadows cruising under the glass.
  for (const s of G.shadows) {
    drawFish(ctx, s.x, s.y, s.len, s.dir, s.species, t, {
      silhouette: 'rgba(14,44,70,0.42)', alpha: 0.85, phase: s.phase, wagSpeed: 4.5,
    });
    ctx.strokeStyle = 'rgba(255,255,255,0.20)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 4, s.len * 0.52, 7, 0, 0, 6.29); ctx.stroke();
  }

  // Expanding ripples where things touched the water.
  for (const r of G.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - r.age / r.life)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, 8 + r.age * 46, 3 + r.age * 13, 0, 0, 6.29); ctx.stroke();
  }

  // Aim ring: where the cast wants to land, tinted by its zone.
  if ((G.state === 'aim' || G.state === 'charge') && G.aim) {
    const pulse = 1 + Math.sin(t * 5) * 0.07;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(G.aim.x, G.aim.y, 34 * pulse, 11 * pulse, 0, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,215,94,0.85)';
    ctx.beginPath(); ctx.ellipse(G.aim.x, G.aim.y, 20 * pulse, 6.5 * pulse, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath(); ctx.arc(G.aim.x, G.aim.y, 3.4, 0, 6.29); ctx.fill();
    // Dotted preview arc from rod tip to the ring.
    const tip = G.rodTip || { x: 470, y: 330 };
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 1; i < 12; i++) {
      const u = i / 12;
      const x = lerp(tip.x, G.aim.x, u);
      const y = lerp(tip.y, G.aim.y, u) - Math.sin(u * Math.PI) * 120;
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.29); ctx.fill();
    }
  }

  drawDockAndFisher(ctx, G, pal, t);

  // The hooked fish, thrashing at the end of the line.
  if (G.fight) {
    const f = G.fight;
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.ellipse(f.x, f.waterY + 6, f.len * 0.55, 9, 0, 0, 6.29); ctx.fill();
    drawFish(ctx, f.x, f.y, f.len, f.dir, f.species, t, {
      rot: f.rot, wagSpeed: 13, wag: 0.3,
    });
  }

  drawLineAndBobber(ctx, G, t);

  // Splash particles.
  for (const p of G.particles) {
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.col;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Rain shower passing through.
  if (G.weather.rain > 0.02) {
    ctx.strokeStyle = `rgba(200,228,255,${0.4 * G.weather.rain})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = ((i * 173 + t * 620) % (W + 80)) - 40;
      const y = ((i * 241 + t * 880) % H);
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
    ctx.fillStyle = `rgba(40,60,90,${0.13 * G.weather.rain})`;
    ctx.fillRect(0, 0, W, H);
  }

  // Gentle vignette to seat the frame.
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.52, W / 2, H / 2, H * 0.98);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(8,16,34,0.30)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}
