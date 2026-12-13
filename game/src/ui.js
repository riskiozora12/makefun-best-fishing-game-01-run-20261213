// ui.js — everything the player reads: the day clock, coin purse, quest,
// tension meter, catch card, logbook and the dock shop. Panels register
// their buttons on G.buttons so main.js can route mouse clicks.

import { BAITS, SPECIES, UPGRADES, RARITY_NAMES, RARITY_COLOURS, phaseOf } from './species.js';
import { drawFish, clamp, lerp, W, H } from './scene.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.86) {
  ctx.fillStyle = `rgba(10,32,48,${alpha})`;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,94,0.55)'; ctx.lineWidth = 1.8;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1;
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 12); ctx.stroke();
}

function coinIcon(ctx, x, y, r) {
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 2.4, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#8a6208';
  ctx.font = `bold ${r * 1.15}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('◍', x, y + 1);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
}

function clockText(hour) {
  const hh = Math.floor(hour), mm = Math.floor((hour - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

const PHASE_LABEL = { dawn: 'First Light', day: 'Bright Water', dusk: 'Last Light' };

function button(ctx, G, id, x, y, w, h, label, opts = {}) {
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  ctx.fillStyle = opts.disabled ? 'rgba(70,90,105,0.85)'
    : hover ? 'rgba(255,215,94,0.95)' : 'rgba(16,52,74,0.92)';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = opts.disabled ? 'rgba(255,255,255,0.18)' : 'rgba(255,215,94,0.8)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.fillStyle = opts.disabled ? '#9db4bd' : hover ? '#20303e' : '#ffeec2';
  ctx.font = `bold ${opts.font || 16}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 6);
  ctx.textAlign = 'left';
  if (!opts.disabled) G.buttons.push({ id, x, y, w, h });
  return hover;
}

export function drawHUD(ctx, G, t) {
  G.buttons = [];

  // ---- top-left: name, clock, light ------------------------------------
  panel(ctx, 16, 14, 300, 74);
  ctx.fillStyle = '#ffe9a3';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText('GLASSWATER DAWN', 34, 44);
  ctx.fillStyle = '#cfe8f2';
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${clockText(G.hour)} · ${PHASE_LABEL[phaseOf(G.hour)]}`, 34, 68);
  // Day arc with the sun's progress.
  const dayT = clamp((G.hour - 5.5) / 14, 0, 1);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(268, 66, 30, Math.PI, 6.29); ctx.stroke();
  const ang = Math.PI + dayT * Math.PI;
  ctx.fillStyle = '#ffd75e';
  ctx.beginPath(); ctx.arc(268 + Math.cos(ang) * 30, 66 + Math.sin(ang) * 30, 6, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,94,0.9)'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(268, 66, 30, Math.PI, ang); ctx.stroke();

  // ---- top-centre: the day's quest --------------------------------------
  const q = G.quest;
  const prog = Math.min(q.target, q.progress(G.log));
  panel(ctx, 442, 14, 396, 58, 0.78);
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(G.questDone ? '★ QUEST COMPLETE ★' : 'TODAY’S QUEST', 640, 36);
  ctx.fillStyle = '#eaf6fb';
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${q.text}  ·  ${prog}/${q.target}`, 640, 59);
  ctx.textAlign = 'left';

  // ---- top-right: purse, creel count, buttons ---------------------------
  panel(ctx, 872, 14, 392, 74);
  coinIcon(ctx, 906, 40, 14);
  ctx.fillStyle = '#ffe9a3';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(String(G.coins), 928, 50);
  ctx.fillStyle = '#cfe8f2';
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('coins', 928, 72);
  // Fish icon + catch count: the catch, counted, always on screen.
  drawFish(ctx, 1032, 40, 52, 1, SPECIES[5], t, { wagSpeed: 5 });
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(`× ${G.log.length}`, 1074, 50);
  ctx.fillStyle = '#cfe8f2';
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('caught today', 1074, 72);
  button(ctx, G, 'log', 1168, 24, 40, 34, '☰', { font: 17 });
  button(ctx, G, 'shop', 1214, 24, 40, 34, '⚖', { font: 17 });
  ctx.fillStyle = '#9fc6d4';
  ctx.font = '11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LOG [L]', 1188, 74);
  ctx.fillText('SHOP [B]', 1234, 74);
  ctx.textAlign = 'left';

  // ---- bottom-left: bait box --------------------------------------------
  panel(ctx, 16, H - 92, 356, 78, 0.8);
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('BAIT BOX', 32, H - 68);
  BAITS.forEach((b, i) => {
    const x = 30 + i * 116, y = H - 60;
    const owned = G.ownedBaits.includes(b.id);
    const active = G.baitIdx === i;
    ctx.fillStyle = active ? 'rgba(255,215,94,0.92)' : 'rgba(255,255,255,0.10)';
    roundRect(ctx, x, y, 108, 38, 9); ctx.fill();
    if (active) { ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 2; roundRect(ctx, x, y, 108, 38, 9); ctx.stroke(); }
    ctx.fillStyle = active ? '#20303e' : owned ? '#eaf6fb' : '#7e97a5';
    ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(owned ? b.name : `🔒 ${b.cost}`, x + 54, y + 17);
    ctx.font = '11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(owned ? `press ${b.key}` : 'in the shop', x + 54, y + 32);
    ctx.textAlign = 'left';
    if (owned) G.buttons.push({ id: `bait:${i}`, x, y, w: 108, h: 38 });
  });

  // ---- bottom-right: what the day is worth so far -----------------------
  panel(ctx, W - 300, H - 92, 284, 78, 0.8);
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('THE DAY SO FAR', W - 282, H - 68);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText(`${G.dayWorth} coins of fish`, W - 282, H - 40);
  ctx.fillStyle = '#cfe8f2';
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  const best = G.best ? `best: ${G.best.species.name} ${G.best.cm} cm` : 'no fish yet — the water waits';
  ctx.fillText(G.combo > 1 ? `${best} · combo ×${G.combo}` : best, W - 282, H - 20);

  // ---- context hint ------------------------------------------------------
  const hints = {
    title: 'Click or press ENTER to start the day',
    aim: 'Move mouse to choose water · HOLD mouse / SPACE to charge · release to cast',
    charge: 'Release in the golden zone for a perfect cast!',
    cast: '…',
    wait: 'Watch the bobber — strike the instant it plunges!  (SPACE / click)',
    bite: 'STRIKE NOW!  SPACE or CLICK!',
    fight: 'HOLD to reel · release to ease tension · A / D lean against the run',
    caught: 'SPACE / click to cast again · L logbook · B shop',
    end: 'Press R for a new dawn',
  };
  const hint = G.panel !== 'none' ? 'ESC / click outside to close' : (hints[G.state] || '');
  if (hint) {
    ctx.font = '600 17px "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(hint).width + 44;
    ctx.fillStyle = G.state === 'bite' ? 'rgba(180,40,26,0.92)' : 'rgba(10,32,48,0.78)';
    roundRect(ctx, (W - w) / 2, H - 52, w, 38, 19); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,94,0.6)'; ctx.lineWidth = 1.6;
    roundRect(ctx, (W - w) / 2, H - 52, w, 38, 19); ctx.stroke();
    ctx.fillStyle = '#fff8e6';
    ctx.textAlign = 'center';
    ctx.fillText(hint, W / 2, H - 27);
    ctx.textAlign = 'left';
  }

  // Toast message.
  if (G.toast && t < G.toast.until) {
    const a = clamp((G.toast.until - t) / 0.5, 0, 1);
    ctx.globalAlpha = a;
    ctx.font = 'bold 24px Georgia, serif';
    const w = ctx.measureText(G.toast.text).width + 56;
    panel(ctx, (W - w) / 2, 96, w, 48, 0.9);
    ctx.fillStyle = '#ffe9a3';
    ctx.textAlign = 'center';
    ctx.fillText(G.toast.text, W / 2, 128);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  if (G.state === 'charge') drawPowerMeter(ctx, G, t);
  if (G.state === 'bite') drawBiteAlarm(ctx, G, t);
  if (G.state === 'fight' && G.fight) drawFightUI(ctx, G, t);
  if (G.catchCard) { drawCatchCard(ctx, G, t); drawRecentCatches(ctx, G, t); }
}

function drawPowerMeter(ctx, G, t) {
  const x = 356, y0 = 300, hgt = 300;
  panel(ctx, x - 34, y0 - 44, 92, hgt + 84, 0.85);
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAST', x + 12, y0 - 20);
  ctx.fillText('POWER', x + 12, y0 - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y0, 24, hgt, 10); ctx.fill();
  // Golden perfect zone.
  const gz0 = y0 + hgt * (1 - 0.86), gz1 = y0 + hgt * (1 - 0.66);
  ctx.fillStyle = 'rgba(255,215,94,0.85)';
  ctx.fillRect(x, gz0, 24, gz1 - gz0);
  const reqY = y0 + hgt * (1 - G.requiredPower);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 9, reqY); ctx.lineTo(x + 33, reqY); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('TARGET', x + 12, reqY - 8);
  const fill = G.power * hgt;
  const grad = ctx.createLinearGradient(0, y0 + hgt, 0, y0);
  grad.addColorStop(0, '#57c98a'); grad.addColorStop(0.66, '#ffd75e'); grad.addColorStop(1, '#e8543a');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y0 + hgt - fill, 24, fill, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${Math.round(G.power * 100)}%`, x + 12, y0 + hgt + 28);
  ctx.textAlign = 'left';
}

function drawBiteAlarm(ctx, G, t) {
  const bx = G.bobber.x, by = G.bobber.y;
  const pulse = 1 + Math.sin(t * 18) * 0.14;
  ctx.save();
  ctx.translate(bx, by - 84);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e8402a';
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', 0, 15);
  ctx.beginPath(); ctx.moveTo(-8, 27); ctx.lineTo(8, 27); ctx.lineTo(0, 44); ctx.closePath();
  ctx.fillStyle = '#e8402a'; ctx.fill();
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawFightUI(ctx, G, t) {
  const f = G.fight;
  // Species banner.
  const stars = '★'.repeat(f.species.rarity);
  const label = `${f.species.name}  ·  ${f.cm} cm`;
  ctx.font = 'bold 25px Georgia, serif';
  const starsW = ctx.measureText(stars).width;
  const labelW = ctx.measureText(label).width;
  const w = starsW + labelW + 84;
  panel(ctx, (W - w) / 2, 88, w, 54, 0.9);
  ctx.fillStyle = RARITY_COLOURS[f.species.rarity];
  ctx.fillText(stars, W / 2 - (starsW + labelW) / 2 - 14, 123);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, W / 2 - (starsW + labelW) / 2 + starsW + 14, 123);
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  const runText = f.runDir < 0 ? '◀◀ IT RUNS LEFT — hold D to lean against it' : 'IT RUNS RIGHT — hold A to lean against it ▶▶';
  const runW = ctx.measureText(runText).width + 36;
  ctx.fillStyle = 'rgba(10,32,48,0.82)';
  roundRect(ctx, (W - runW) / 2, 146, runW, 28, 14); ctx.fill();
  ctx.fillStyle = '#ffb3a0';
  ctx.textAlign = 'center';
  ctx.fillText(runText, W / 2, 165);
  ctx.textAlign = 'left';

  // Tension + stamina + distance, one readable bar stack.
  const x = 390, y = H - 168, wBar = 500;
  panel(ctx, x - 24, y - 40, wBar + 48, 112, 0.88);
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('LINE TENSION', x, y - 16);
  ctx.fillStyle = '#cfe8f2';
  ctx.textAlign = 'right';
  ctx.fillText(G.reeling ? 'REELING…' : 'EASING', x + wBar, y - 16);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y - 8, wBar, 22, 10); ctx.fill();
  const zones = [[0, 0.45, '#57c98a'], [0.45, 0.72, '#ffd75e'], [0.72, 0.9, '#f08a3c'], [0.9, 1, '#e8402a']];
  for (const [a, b, col] of zones) {
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.38;
    ctx.fillRect(x + a * wBar, y - 8, (b - a) * wBar, 22);
  }
  ctx.globalAlpha = 1;
  const tv = clamp(f.tension, 0, 1);
  const tgrad = ctx.createLinearGradient(x, 0, x + wBar, 0);
  tgrad.addColorStop(0, '#57c98a'); tgrad.addColorStop(0.6, '#ffd75e'); tgrad.addColorStop(1, '#e8402a');
  ctx.fillStyle = tgrad;
  roundRect(ctx, x, y - 8, Math.max(14, tv * wBar), 22, 10); ctx.fill();
  if (tv > 0.86 && Math.sin(t * 16) > 0) {
    ctx.fillStyle = '#ff5a3c';
    ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ LINE ABOUT TO SNAP — RELEASE!', W / 2, y + 34);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#cfe8f2';
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('FISH STAMINA', x, y + 38);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x + 118, y + 26, wBar - 118, 13, 6); ctx.fill();
  ctx.fillStyle = '#6fc7ff';
  roundRect(ctx, x + 118, y + 26, Math.max(8, (1 - f.stamina) * (wBar - 118)), 13, 6); ctx.fill();
  ctx.fillStyle = '#cfe8f2';
  ctx.fillText(`DISTANCE TO DOCK  ${Math.max(0, f.distance).toFixed(1)} m`, x, y + 60);
}

function drawCatchCard(ctx, G, t) {
  const c = G.catchCard;
  const x = 796, y = 150, w = 448, h = 330;
  const pop = clamp((t - c.shownAt) / 0.35, 0, 1);
  const scale = 0.86 + 0.14 * (1 - Math.pow(1 - pop, 3));
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(scale, scale);
  ctx.translate(-w / 2, -h / 2);
  panel(ctx, 0, 0, w, h, 0.93);
  ctx.fillStyle = RARITY_COLOURS[c.species.rarity];
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${'★'.repeat(c.species.rarity)}  ${RARITY_NAMES[c.species.rarity].toUpperCase()}  ${'★'.repeat(c.species.rarity)}`, w / 2, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(c.species.name, w / 2, 76);
  // The fish itself, big and proud, over a ripple.
  ctx.fillStyle = 'rgba(120,200,235,0.34)';
  ctx.beginPath(); ctx.ellipse(w / 2, 168, 168, 34, 0, 0, 6.29); ctx.fill();
  drawFish(ctx, w / 2, 150, Math.min(258, 210 + c.specimen * 60), 1, c.species, t, { wagSpeed: 6 });
  ctx.fillStyle = '#eaf6fb';
  ctx.font = '21px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${c.cm} cm   ·   ${c.kg.toFixed(2)} kg   ·   ${c.zoneName}`, w / 2, 228);
  if (c.perfect) {
    ctx.fillStyle = '#ffd75e';
    ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('✦ PERFECT HOOK — clean combo kept ✦', w / 2, 256);
  }
  coinIcon(ctx, w / 2 - 92, 292, 15);
  ctx.fillStyle = '#ffe9a3';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`+${c.totalCoins} coins`, w / 2 - 68, 303);
  ctx.fillStyle = '#cfe8f2';
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`catch #${G.log.length} today · day worth ${G.dayWorth} coins`, w / 2, 326 - 4);
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawLogbook(ctx, G, t) {
  ctx.fillStyle = 'rgba(6,20,34,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = 90, y = 84, w = 1100, h = 632;
  panel(ctx, x, y, w, h, 0.96);
  ctx.fillStyle = '#ffe9a3';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('📖  The Day’s Logbook', x + 36, y + 54);
  ctx.fillStyle = '#cfe8f2';
  ctx.font = '17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Mirror Estuary · ${clockText(G.hour)} · ${G.log.length} fish landed`, x + 38, y + 82);
  button(ctx, G, 'close', x + w - 118, y + 26, 84, 40, 'Close ✕');

  // Left: every catch, counted and priced.
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('CATCHES', x + 38, y + 122);
  ctx.fillText('VALUE', x + 436, y + 122);
  ctx.strokeStyle = 'rgba(255,215,94,0.4)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x + 36, y + 132); ctx.lineTo(x + 520, y + 132); ctx.stroke();
  const rows = G.log.slice(-11);
  if (!rows.length) {
    ctx.fillStyle = '#9fc6d4';
    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillText('Nothing yet. The glass water is patient…', x + 38, y + 172);
  }
  rows.forEach((c, i) => {
    const ry = y + 164 + i * 37;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; roundRect(ctx, x + 28, ry - 24, 502, 33, 8); ctx.fill(); }
    drawFish(ctx, x + 60, ry - 8, 46, 1, c.species, t, { wagSpeed: 4, phase: i });
    ctx.fillStyle = RARITY_COLOURS[c.species.rarity];
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('★'.repeat(c.species.rarity), x + 96, ry - 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(c.species.name, x + 96, ry + 5);
    ctx.fillStyle = '#cfe8f2';
    ctx.font = '15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${c.cm} cm · ${c.kg.toFixed(2)} kg · ${c.time}`, x + 288, ry - 2);
    coinIcon(ctx, x + 448, ry - 8, 10);
    ctx.fillStyle = '#ffe9a3';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(String(c.coins), x + 466, ry - 1);
  });

  // Right: the collection — silhouettes still waiting in the glass.
  const gx = x + 556;
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  const found = new Set(G.log.map((c) => c.species.id)).size;
  ctx.fillText(`ESTUARY COLLECTION  ${found}/${SPECIES.length}`, gx, y + 122);
  ctx.beginPath(); ctx.moveTo(gx, y + 132); ctx.lineTo(x + w - 36, y + 132); ctx.stroke();
  SPECIES.forEach((sp, i) => {
    const col = i % 2, row = (i / 2) | 0;
    const cx = gx + col * 252, cy = y + 152 + row * 56;
    const got = G.log.some((c) => c.species.id === sp.id);
    ctx.fillStyle = got ? 'rgba(255,215,94,0.10)' : 'rgba(255,255,255,0.04)';
    roundRect(ctx, cx, cy, 240, 48, 10); ctx.fill();
    if (got) drawFish(ctx, cx + 42, cy + 24, 58, 1, sp, t, { wagSpeed: 4, phase: i * 1.3 });
    else drawFish(ctx, cx + 42, cy + 24, 58, 1, sp, t, { silhouette: 'rgba(140,170,190,0.35)', wagSpeed: 2, phase: i });
    ctx.fillStyle = got ? '#ffffff' : '#7e97a5';
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(got ? sp.name : '· · · unknown · · ·', cx + 80, cy + 22);
    ctx.fillStyle = got ? RARITY_COLOURS[sp.rarity] : '#5d7684';
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(got ? `${RARITY_NAMES[sp.rarity]} · best ${Math.max(...G.log.filter((c) => c.species.id === sp.id).map((c) => c.cm))} cm` : 'still out there…', cx + 80, cy + 40);
  });

  // Footer: what the day was worth.
  ctx.fillStyle = 'rgba(255,215,94,0.14)';
  roundRect(ctx, x + 28, y + h - 64, w - 56, 46, 12); ctx.fill();
  ctx.fillStyle = '#ffe9a3';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'center';
  const bestTxt = G.best ? `best fish ${G.best.species.name} ${G.best.cm} cm` : 'no best fish yet';
  ctx.fillText(`What the day is worth:  ${G.dayWorth} coins of fish  ·  ${G.log.length} caught  ·  ${bestTxt}`, W / 2, y + h - 34);
  ctx.textAlign = 'left';
}

// Shop icons are drawn like everything else — no emoji font required.
function drawShopIcon(ctx, id, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(255,215,94,0.16)';
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,94,0.7)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, 6.29); ctx.stroke();
  ctx.lineCap = 'round';
  if (id === 'rod') {
    ctx.strokeStyle = '#e8b06a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-16, 16); ctx.quadraticCurveTo(2, -8, 18, -18); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(18, -18); ctx.quadraticCurveTo(20, 2, 14, 12); ctx.stroke();
    ctx.fillStyle = '#e8402a';
    ctx.beginPath(); ctx.arc(14, 14, 4.4, 0, 6.29); ctx.fill();
  } else if (id === 'reel') {
    ctx.strokeStyle = '#e8b06a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#c9a44e'; ctx.lineWidth = 3.4;
    for (let i = 0; i < 3; i++) {
      const a = i * 2.09 + 0.5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14); ctx.stroke();
    }
  } else if (id === 'lantern') {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
    glow.addColorStop(0, 'rgba(255,214,130,0.8)');
    glow.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 28, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#33302c'; ctx.fillRect(-10, -16, 20, 32);
    ctx.fillStyle = '#ffd982'; ctx.fillRect(-6, -11, 12, 22);
    ctx.strokeStyle = '#33302c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, -23); ctx.stroke();
  } else {
    ctx.fillStyle = '#b98d54';
    ctx.beginPath();
    ctx.moveTo(-18, -6); ctx.lineTo(18, -6); ctx.lineTo(13, 18); ctx.lineTo(-13, 18);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7d5f40'; ctx.lineWidth = 2.4;
    for (const yy of [2, 10]) { ctx.beginPath(); ctx.moveTo(-16 + (yy - 2), yy); ctx.lineTo(16 - (yy - 2), yy); ctx.stroke(); }
    ctx.strokeStyle = '#8a6a48'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(0, -6, 13, Math.PI, 6.29); ctx.stroke();
  }
  ctx.restore();
}

export function drawShop(ctx, G, t) {
  ctx.fillStyle = 'rgba(6,20,34,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = 110, y = 76, w = 1060, h = 648;
  panel(ctx, x, y, w, h, 0.96);
  ctx.fillStyle = '#ffe9a3';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('⚖  The Dock Shop', x + 36, y + 54);
  ctx.fillStyle = '#cfe8f2';
  ctx.font = '17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Old Maren buys every fish at fair price — and sells gear that earns it back.', x + 38, y + 82);
  coinIcon(ctx, x + w - 268, y + 44, 16);
  ctx.fillStyle = '#ffe9a3';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(String(G.coins), x + w - 244, y + 55);
  button(ctx, G, 'close', x + w - 118, y + 26, 84, 40, 'Close ✕');

  // Upgrade cards.
  UPGRADES.forEach((u, i) => {
    const cx = x + 36 + (i % 2) * 508, cy = y + 112 + ((i / 2) | 0) * 168;
    const lvl = G.upgrades[u.id];
    const maxed = lvl >= u.max;
    const price = maxed ? null : u.prices[lvl];
    ctx.fillStyle = 'rgba(255,255,255,0.055)';
    roundRect(ctx, cx, cy, 488, 152, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,94,0.35)'; ctx.lineWidth = 1.4;
    roundRect(ctx, cx, cy, 488, 152, 14); ctx.stroke();
    drawShopIcon(ctx, u.icon, cx + 46, cy + 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 23px Georgia, serif';
    ctx.fillText(u.name, cx + 92, cy + 44);
    // Level pips.
    for (let p = 0; p < u.max; p++) {
      ctx.fillStyle = p < lvl ? '#ffd75e' : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(cx + 100 + p * 24, cy + 66, 7.5, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = '#cfe8f2';
    ctx.font = '16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(u.blurb, cx + 92, cy + 96);
    ctx.fillStyle = '#9fe08a';
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(lvl ? `Now: ${u.effect(lvl)}` : 'Not owned yet', cx + 92, cy + 122);
    if (maxed) button(ctx, G, `buy:${u.id}`, cx + 348, cy + 92, 118, 44, 'MAX ★', { disabled: true });
    else button(ctx, G, `buy:${u.id}`, cx + 348, cy + 92, 118, 44, `Buy · ${price}`, { disabled: G.coins < price });
  });

  // Bait shelf.
  const by = y + 112 + 2 * 168 + 8;
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('BAIT SHELF', x + 38, by + 6);
  BAITS.forEach((b, i) => {
    const cx = x + 36 + i * 340;
    const owned = G.ownedBaits.includes(b.id);
    ctx.fillStyle = 'rgba(255,255,255,0.055)';
    roundRect(ctx, cx, by + 18, 324, 104, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,94,0.35)';
    roundRect(ctx, cx, by + 18, 324, 104, 14); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(b.name, cx + 20, by + 50);
    ctx.fillStyle = '#cfe8f2';
    ctx.font = '14.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(b.blurb, cx + 20, by + 76);
    if (owned) button(ctx, G, `bait:${i}`, cx + 196, by + 62, 108, 42, G.baitIdx === i ? 'EQUIPPED' : 'Equip', { disabled: G.baitIdx === i, font: 14 });
    else button(ctx, G, `buybait:${b.id}`, cx + 196, by + 62, 108, 42, `Buy · ${b.cost}`, { disabled: G.coins < b.cost, font: 15 });
  });

  ctx.fillStyle = 'rgba(255,215,94,0.14)';
  roundRect(ctx, x + 28, y + h - 58, w - 56, 42, 12); ctx.fill();
  ctx.fillStyle = '#ffe9a3';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Today’s catch so far: ${G.log.length} fish worth ${G.dayWorth} coins · purse ${G.coins} coins`, W / 2, y + h - 30);
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, G, t) {
  ctx.fillStyle = 'rgba(8,22,40,0.34)';
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,233,163,0.95)';
  ctx.font = '600 19px Georgia, serif';
  ctx.fillText('·  O N E   D A Y   O N   T H E   M I R R O R   E S T U A R Y  ·', cx, 148);
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.fillText('GLASSWATER', cx, 238);
  ctx.fillStyle = '#ffd75e';
  ctx.fillText('DAWN', cx, 332);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#eaf6fb';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('Cast into the glass. Read the bite. Land what the day is worth.', cx, 376);

  panel(ctx, cx - 330, 404, 660, 168, 0.88);
  ctx.fillStyle = '#ffe9a3';
  ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('HOW TO FISH', cx, 436);
  ctx.fillStyle = '#eaf6fb';
  ctx.font = '17.5px "Segoe UI", system-ui, sans-serif';
  const lines = [
    '🖱  Aim with the mouse · HOLD to charge · release to cast',
    '❗  Strike the instant the bobber plunges (SPACE / click)',
    '🎣  HOLD to reel, release before the line snaps · A/D lean',
    '📖  L logbook · B dock shop · 1/2/3 bait · P pause · M mute',
  ];
  lines.forEach((s, i) => ctx.fillText(s, cx, 468 + i * 27));

  const pulse = 1 + Math.sin(t * 3.2) * 0.03;
  ctx.save();
  ctx.translate(cx, 634); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffd75e';
  roundRect(ctx, -170, -32, 340, 64, 32); ctx.fill();
  ctx.fillStyle = '#20303e';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('▶  START THE DAY', 0, 9);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('05:30 first light → 19:30 last light · 14 species · one quest · gear to earn', cx, 700);
  ctx.textAlign = 'left';
  G.buttons.push({ id: 'start', x: cx - 170, y: 602, w: 340, h: 64 });
}

export function drawEndOfDay(ctx, G, t) {
  ctx.fillStyle = 'rgba(10,16,38,0.62)';
  ctx.fillRect(0, 0, W, H);
  const x = 340, y = 96, w = 600, h = 600;
  panel(ctx, x, y, w, h, 0.96);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a3';
  ctx.font = '600 16px Georgia, serif';
  ctx.fillText('·  L A S T   L I G H T  ·', W / 2, y + 48);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('What the Day Was Worth', W / 2, y + 98);
  coinIcon(ctx, W / 2 - 118, y + 152, 22);
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${G.dayWorth}`, W / 2 - 86, y + 172);
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#cfe8f2';
  ctx.fillText('coins of fish', W / 2 + 66, y + 170);
  ctx.textAlign = 'center';

  const speciesFound = new Set(G.log.map((c) => c.species.id)).size;
  const rows = [
    ['Fish landed', `${G.log.length}`],
    ['Species found', `${speciesFound} / ${SPECIES.length}`],
    ['Best fish', G.best ? `${G.best.species.name} · ${G.best.cm} cm · ${G.best.kg.toFixed(2)} kg` : '—'],
    ['Quest', G.questDone ? `complete ★ +${G.quest.reward}` : 'unfinished'],
    ['Purse for tomorrow', `${G.coins} coins`],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 228 + i * 44;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; roundRect(ctx, x + 44, ry - 28, w - 88, 40, 9); ctx.fill(); }
    ctx.fillStyle = '#9fc6d4';
    ctx.font = '17px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(k, x + 66, ry);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(v, x + w - 66, ry);
  });
  ctx.textAlign = 'center';
  const score = G.dayWorth + G.log.length * 12 + speciesFound * 25 + (G.questDone ? 120 : 0);
  const rank = score >= 1600 ? '🌟 ESTUARY LEGEND' : score >= 1050 ? '🏆 Master of the Glass'
    : score >= 650 ? '🎣 Seasoned Fisher' : score >= 320 ? '🐟 Dock Regular'
    : score >= 120 ? '🌱 Hopeful Angler' : '🫧 The Fish Won Today';
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(rank, W / 2, y + 492);
  ctx.fillStyle = '#cfe8f2';
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`day score ${score}`, W / 2, y + 520);
  button(ctx, G, 'restart', W / 2 - 150, y + h - 66, 300, 50, '🌅  FISH A NEW DAWN  [R]', { font: 17 });
  ctx.textAlign = 'left';
}

export function drawPaused(ctx, G) {
  ctx.fillStyle = 'rgba(8,20,34,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('⏸  Paused', W / 2, H / 2 - 8);
  ctx.font = '19px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#cfe8f2';
  ctx.fillText('The water holds its breath. Press P to keep fishing.', W / 2, H / 2 + 34);
  ctx.textAlign = 'left';
}

// Beside the catch card, the day's log so far — every fish counted and priced,
// with the running total of what the day is worth. (Full book on [L].)
function drawRecentCatches(ctx, G, t) {
  const rows = G.log.slice(-6);
  const x = 336, y = 140, w = 430, h = 118 + rows.length * 42;
  panel(ctx, x, y, w, h, 0.9);
  ctx.fillStyle = '#ffe9a3';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('📖  Today’s Log', x + 24, y + 40);
  ctx.fillStyle = '#cfe8f2';
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${G.log.length} fish landed · full logbook [L]`, x + 24, y + 64);
  rows.forEach((c, i) => {
    const ry = y + 102 + i * 42;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; roundRect(ctx, x + 14, ry - 27, w - 28, 38, 8); ctx.fill(); }
    drawFish(ctx, x + 52, ry - 8, 52, 1, c.species, t, { wagSpeed: 4, phase: i * 1.7 });
    ctx.fillStyle = RARITY_COLOURS[c.species.rarity];
    ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('★'.repeat(c.species.rarity), x + 88, ry - 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(c.species.name, x + 88, ry + 3);
    ctx.fillStyle = '#cfe8f2';
    ctx.font = '14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${c.cm} cm · ${c.kg.toFixed(2)} kg`, x + 252, ry - 3);
    coinIcon(ctx, x + 356, ry - 8, 10);
    ctx.fillStyle = '#ffe9a3';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(String(c.coins), x + 373, ry - 2);
  });
  ctx.fillStyle = 'rgba(255,215,94,0.14)';
  roundRect(ctx, x + 14, y + h - 48, w - 28, 36, 10); ctx.fill();
  ctx.fillStyle = '#ffe9a3';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`What the day is worth: ${G.dayWorth} coins`, x + w / 2, y + h - 24);
  ctx.textAlign = 'left';
}
