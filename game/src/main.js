// main.js — Glasswater Dawn's day: aim, cast, wait, strike, fight, land,
// log, shop, and watch the light change over the Mirror Estuary.
// State machine + input + simulation; scene.js paints, ui.js reads out.

import { BAITS, SPECIES, QUESTS, UPGRADES, zoneAt, pickSpecies, rollCatch, phaseOf } from './species.js';
import { drawScene, clamp, lerp, W, H } from './scene.js';
import { drawHUD, drawLogbook, drawShop, drawTitle, drawEndOfDay, drawPaused } from './ui.js';
import { SoundKit } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = new SoundKit();
const params = new URLSearchParams(location.search);

// Seeded generator: a day can be replayed, screenshots can be staged.
function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rand = mulberry(Number(params.get('seed')) || ((Math.random() * 1e9) | 0));
const rr = (a, b) => a + rand() * (b - a);

const DAY_START = 5.5, DAY_END = 19.5, DAY_SECONDS = 430;

const G = {
  state: 'title', panel: 'none', paused: false, staged: false,
  hour: DAY_START, coins: 40, log: [], dayWorth: 0, best: null, combo: 0,
  quest: QUESTS[0], questDone: false,
  baitIdx: 0, ownedBaits: ['worm'],
  upgrades: { rod: 0, reel: 0, lantern: 0, creel: 0 },
  mouse: { x: 820, y: 540 }, aim: { x: 860, y: 540 },
  power: 0, powerDir: 1, requiredPower: 0.6, castQuality: 'good',
  bobber: { x: 860, y: 540, visible: false, dip: 0 },
  castAnim: null, lineTarget: null, rodTip: { x: 470, y: 330 },
  rodBend: 0.12, castSwing: 0, lean: 0, reelAngle: 0, reeling: false,
  shadows: [], particles: [], ripples: [], buttons: [],
  weather: { cloud: 0.25, rain: 0, wind: 0.2, timer: 30, raining: false },
  wait: null, bite: null, fight: null, catchCard: null, toast: null,
  keys: {}, sunX: 200, sunY: 280, palette: null, birdTimer: 6, clickTimer: 0,
};

function toast(text, seconds = 2.6, t = performance.now() / 1000) {
  G.toast = { text, until: t + seconds };
}

function clockText(hour) {
  const hh = Math.floor(hour), mm = Math.floor((hour - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function spawnShadow() {
  const zone = ['shallows', 'channel', 'deep'][(rand() * 3) | 0];
  const yBand = { shallows: [392, 452], channel: [492, 584], deep: [626, 730] }[zone];
  const sp = SPECIES[(rand() * SPECIES.length) | 0];
  return {
    x: rr(420, 1220), y: rr(yBand[0], yBand[1]), zone,
    len: rr(56, 130), dir: rand() < 0.5 ? -1 : 1,
    speed: rr(14, 42), species: sp, phase: rr(0, 6.28), turn: rr(4, 11),
  };
}
for (let i = 0; i < 10; i++) G.shadows.push(spawnShadow());

function splash(x, y, n = 22, spread = 1) {
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x: x + rr(-8, 8), y,
      vx: rr(-70, 70) * spread, vy: rr(-190, -40) * spread,
      life: rr(0.45, 0.95), size: rr(1.6, 4.2),
      col: rand() < 0.3 ? '#ffffff' : '#bfe9f7',
    });
  }
  G.ripples.push({ x, y: y + 4, age: 0, life: 1.5 });
}

function newDay(seed) {
  if (seed !== undefined) rand = mulberry(seed);
  G.hour = DAY_START; G.coins = 40; G.log = []; G.dayWorth = 0;
  G.best = null; G.combo = 0; G.questDone = false;
  G.quest = QUESTS[(rand() * QUESTS.length) | 0];
  G.baitIdx = 0; G.ownedBaits = ['worm'];
  G.upgrades = { rod: 0, reel: 0, lantern: 0, creel: 0 };
  G.state = 'aim'; G.panel = 'none'; G.paused = false;
  G.bobber.visible = false; G.lineTarget = null; G.fight = null;
  G.catchCard = null; G.wait = null; G.bite = null;
  G.shadows = Array.from({ length: 10 }, spawnShadow);
}

// ---- casting -------------------------------------------------------------
function requiredPowerFor(aim) {
  const dist = Math.hypot(aim.x - 330, (aim.y - 560) * 1.15);
  return clamp(0.24 + dist / 1150 - G.upgrades.rod * 0.035, 0.18, 0.97);
}

function releaseCast(t) {
  const req = G.requiredPower;
  const err = G.power - req;
  G.castQuality = Math.abs(err) < 0.075 ? 'perfect' : Math.abs(err) < 0.2 ? 'good' : err < 0 ? 'short' : 'long';
  const reach = clamp(G.power / Math.max(0.18, req), 0.35, 1.45);
  const landX = clamp(lerp(360, G.aim.x, reach) + G.weather.wind * 46 * (G.castQuality === 'perfect' ? 0.25 : 1), 400, 1224);
  const landY = clamp(lerp(566, G.aim.y, reach), 388, 744);
  G.castAnim = {
    t: 0, dur: 0.68,
    x0: G.rodTip.x, y0: G.rodTip.y, x1: landX, y1: landY,
  };
  G.state = 'cast';
  G.castSwing = 1;
  sound.castWhoosh();
}

function landBobber(t) {
  const { x1, y1 } = G.castAnim;
  G.castAnim = null;
  G.bobber = { x: x1, y: y1, visible: true, dip: 0 };
  G.lineTarget = { x: x1, y: y1 - 8 };
  const zone = zoneAt(y1);
  const bait = BAITS[G.baitIdx];
  let waitTime = rr(3.2, 8.5) / bait.lure;
  if (G.castQuality === 'perfect') waitTime *= 0.55;
  if (G.weather.raining) waitTime *= 0.62;
  G.wait = { timer: waitTime, nibble: rr(1.2, 2.6), zone };
  G.state = 'wait';
  splash(x1, y1, G.castQuality === 'perfect' ? 30 : 20);
  sound.splash(0.8);
  if (G.castQuality === 'perfect') toast('✦ Perfect cast — right on the ring!', 2.2, t);
  else if (G.castQuality === 'short') toast('Short cast… more power for that water.', 2.0, t);
  else if (G.castQuality === 'long') toast('Overshot! Ease off the power.', 2.0, t);
  else toast(`Fishing the ${zone.name}…`, 1.8, t);
}

// ---- the bite and the fight ----------------------------------------------
function startBite(t) {
  const bait = BAITS[G.baitIdx];
  const phase = phaseOf(G.hour);
  let rareBoost = bait.rare;
  if (phase !== 'day') rareBoost *= 1 + G.upgrades.lantern * 0.55;
  const species = pickSpecies(rand, G.wait.zone.id, bait.id, G.hour, rareBoost);
  G.bite = { species, zone: G.wait.zone, startedAt: t, window: clamp(0.95 - species.rarity * 0.07, 0.55, 0.95) };
  G.wait = null;
  G.state = 'bite';
  G.bobber.dip = 1;
  splash(G.bobber.x, G.bobber.y, 16, 0.8);
  sound.biteAlarm();
}

function strike(t) {
  if (G.state === 'wait') {
    // Struck at a nibble: the water empties.
    G.state = 'aim'; G.wait = null; G.bobber.visible = false; G.lineTarget = null;
    G.combo = 0;
    splash(G.bobber.x, G.bobber.y, 12, 0.7);
    toast('Too eager — you scared it off. Wait for the plunge!', 2.6, t);
    sound.escape();
    return;
  }
  if (G.state !== 'bite') return;
  const reaction = t - G.bite.startedAt;
  const rolled = rollCatch(rand, G.bite.species);
  const distance = clamp((G.bobber.x - 350) / 52, 5, 17);
  G.fight = {
    ...rolled, zone: G.bite.zone,
    x: G.bobber.x, y: G.bobber.y - 6, waterY: G.bobber.y,
    len: clamp(rolled.cm * 2.05, 84, 310),
    dir: rand() < 0.5 ? -1 : 1, rot: 0,
    distance, tension: 0.42, stamina: 0, slack: 0, over: 0,
    runDir: rand() < 0.5 ? -1 : 1, runTimer: rr(1.4, 2.6),
    surge: 0, surgeTimer: rr(1.8, 3.4), leap: 0, leapTimer: rr(0.7, 1.6),
    perfect: reaction < 0.30, clean: true, startedAt: t,
  };
  G.bite = null;
  G.bobber.visible = false;
  G.state = 'fight';
  splash(G.fight.x, G.fight.waterY, 34, 1.15);
  sound.hookSet();
  toast(reaction < 0.30 ? '✦ Perfect hook!' : 'Hooked! Hold to reel — mind the tension!', 2.2, t);
}

function endFight(kind, t) {
  const f = G.fight;
  G.fight = null; G.lineTarget = null; G.reeling = false; G.rodBend = 0.12; G.lean = 0;
  if (kind === 'snap') {
    G.combo = 0; G.state = 'aim';
    toast(`💥 The line snapped — the ${f.species.name} is gone!`, 3, t);
    sound.snap();
  } else if (kind === 'escape') {
    G.combo = 0; G.state = 'aim';
    toast(`🫧 Slack line… the ${f.species.name} slipped the hook.`, 3, t);
    sound.escape();
  } else if (kind === 'landed') {
    landCatch(f, t);
  }
}

function landCatch(f, t) {
  const clean = f.clean;
  G.combo = clean ? G.combo + 1 : 1;
  const comboBonus = Math.round(f.coins * (Math.max(0, G.combo - 1) * 0.08 + G.upgrades.creel * 0.08 + (f.perfect ? 0.15 : 0)));
  const total = f.coins + comboBonus;
  const entry = {
    species: f.species, cm: f.cm, kg: f.kg, coins: total, baseCoins: f.coins,
    zone: f.zone.id, zoneName: f.zone.name, time: clockText(G.hour), specimen: f.specimen,
  };
  G.log.push(entry);
  G.coins += total;
  G.dayWorth += total;
  if (!G.best || entry.kg > G.best.kg) G.best = entry;
  G.catchCard = { ...entry, totalCoins: total, perfect: f.perfect, shownAt: t };
  G.state = 'caught';
  splash(340, 620, 30, 1.1);
  sound.catchJingle(f.species.rarity);
  setTimeout(() => sound.coin(), 420);
  if (!G.questDone && G.quest.progress(G.log) >= G.quest.target) {
    G.questDone = true;
    G.coins += G.quest.reward;
    toast(`★ Quest complete! +${G.quest.reward} coins`, 3.4, t);
  }
}

// ---- simulation ------------------------------------------------------------
function updateWeather(dt, t) {
  const w = G.weather;
  w.wind = 0.25 + 0.45 * Math.sin(t * 0.11) + 0.3 * Math.sin(t * 0.043 + 2);
  w.timer -= dt;
  if (w.timer <= 0) {
    w.timer = rr(34, 64);
    const roll = rand();
    if (roll < 0.30 && !w.raining) {
      w.raining = true; w.cloudTarget = 0.92;
      toast('🌧 A shower passes — fish rise to the rain!', 3, t);
    } else {
      w.raining = false;
      w.cloudTarget = rr(0.08, 0.55);
    }
  }
  w.cloud = lerp(w.cloud, w.cloudTarget ?? 0.25, dt * 0.25);
  w.rain = lerp(w.rain, w.raining ? 1 : 0, dt * 0.8);
}

function updateShadows(dt, t) {
  for (const s of G.shadows) {
    s.turn -= dt;
    if (s.turn <= 0) { s.turn = rr(4, 11); if (rand() < 0.55) s.dir *= -1; }
    // One curious shadow drifts toward a waiting bobber.
    if (G.state === 'wait' && s === G.shadows[0]) {
      const dx = G.bobber.x - s.x, dy = G.bobber.y + 16 - s.y;
      s.x += clamp(dx, -1, 1) * Math.min(Math.abs(dx), 55 * dt);
      s.y += clamp(dy, -1, 1) * Math.min(Math.abs(dy), 26 * dt);
      s.dir = dx >= 0 ? 1 : -1;
    } else {
      s.x += s.dir * s.speed * dt;
      s.y += Math.sin(t * 0.9 + s.phase) * 4 * dt;
    }
    if (s.x < 360) { s.x = 360; s.dir = 1; }
    if (s.x > 1246) { s.x = 1246; s.dir = -1; }
  }
}

function updateFight(dt, t) {
  const f = G.fight;
  const rodRoom = 1 + G.upgrades.rod * 0.14;
  const reelSpeed = 1 + G.upgrades.reel * 0.18;
  f.runTimer -= dt;
  if (f.runTimer <= 0) { f.runTimer = rr(1.5, 2.9); f.runDir = rand() < 0.5 ? -1 : 1; }
  f.surgeTimer -= dt;
  if (f.surgeTimer <= 0) {
    f.surgeTimer = rr(2.2, 4.2);
    f.surge = rr(0.55, 1) * f.species.fight * (1 - f.stamina * 0.65);
    splash(f.x, f.waterY, 14, 0.9);
  }
  f.surge = Math.max(0, f.surge - dt * 0.55);

  const leanKey = (G.keys.a ? -1 : 0) + (G.keys.d ? 1 : 0);
  G.lean = lerp(G.lean, leanKey !== 0 ? leanKey * 0.85 : f.runDir * 0.3, dt * 6);
  const leanHelp = leanKey === -f.runDir ? 0.30 : leanKey === f.runDir ? -0.20 : 0;

  if (G.reeling) {
    f.tension += (0.30 + f.species.fight * 0.20 + f.surge * 0.34 - leanHelp) * dt / rodRoom;
    const gain = reelSpeed * (1.55 - f.species.fight * 0.34) * (0.45 + f.stamina * 0.85);
    if (f.tension < 0.94) f.distance -= Math.max(0.35, gain) * dt;
    f.stamina = clamp(f.stamina + dt * (0.030 + G.upgrades.reel * 0.008) * (1.6 - f.species.fight * 0.35), 0, 1);
    G.reelAngle += dt * 15;
    G.clickTimer -= dt;
    if (G.clickTimer <= 0) { G.clickTimer = 0.085; sound.reelClick(); }
  } else {
    f.tension -= (0.52 + leanHelp) * dt;
    f.distance += (f.surge * 1.5 + f.species.fight * 0.16) * dt;
    f.stamina = clamp(f.stamina + dt * 0.008, 0, 1);
  }
  f.tension = clamp(f.tension, 0, 1.12);
  if (f.tension > 0.9) {
    f.clean = false;
    if (rand() < dt * 3) sound.creak();
  }
  if (f.tension >= 1) {
    f.over += dt;
    if (f.over > 0.38) { endFight('snap', t); return; }
  } else f.over = Math.max(0, f.over - dt * 2);
  if (f.tension < 0.045 && !G.reeling) {
    f.slack += dt;
    if (f.slack > 2.3) { endFight('escape', t); return; }
  } else f.slack = Math.max(0, f.slack - dt * 2);

  // Position: distance maps across the water; leaps arc out of it.
  f.x = clamp(352 + f.distance * 52 + f.runDir * 26, 372, 1210);
  f.dir = f.runDir;
  f.leapTimer -= dt;
  if (f.leapTimer <= 0 && f.leap <= 0) {
    f.leap = 0.0001;
    splash(f.x, f.waterY, 20, 1);
    sound.splash(0.65);
  }
  if (f.leap > 0) {
    f.leap += dt / 0.78;
    if (f.leap >= 1) {
      f.leap = 0; f.leapTimer = rr(1.6, 3.2);
      splash(f.x, f.waterY, 26, 1.1);
      sound.splash(0.8);
    }
  }
  const leapH = f.leap > 0 ? Math.sin(f.leap * Math.PI) * (86 + f.species.rarity * 16) : 0;
  f.y = f.waterY - 8 - leapH + Math.sin(t * 9) * 3;
  f.rot = f.leap > 0 ? (0.5 - f.leap) * 1.15 * f.dir : Math.sin(t * 7) * 0.10;
  f.waterY = clamp(f.waterY + Math.sin(t * 0.8) * 2 * dt, 400, 740);
  G.lineTarget = { x: f.x + f.dir * Math.cos(f.rot) * f.len * 0.48, y: f.y + f.dir * Math.sin(f.rot) * f.len * 0.48 };
  G.rodBend = lerp(G.rodBend, 0.25 + f.tension * 0.72, dt * 7);

  if (f.distance <= 0.35) endFight('landed', t);
}

function update(dt, t) {
  updateWeather(dt, t);
  updateShadows(dt, t);
  for (const p of G.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt;
  }
  G.particles = G.particles.filter((p) => p.life > 0);
  for (const r of G.ripples) r.age += dt;
  G.ripples = G.ripples.filter((r) => r.age < r.life);
  G.birdTimer -= dt;
  if (G.birdTimer <= 0) { G.birdTimer = rr(5, 13); if (phaseOf(G.hour) !== 'day') sound.bird(); }

  if (G.staged || G.paused || G.panel !== 'none') return;
  const fishing = ['aim', 'charge', 'cast', 'wait', 'bite', 'fight', 'caught'].includes(G.state);
  if (fishing) {
    G.hour += (dt / DAY_SECONDS) * (DAY_END - DAY_START);
    if (G.hour >= DAY_END && G.state !== 'fight') {
      G.hour = DAY_END;
      G.state = 'end'; G.catchCard = null; G.bobber.visible = false; G.lineTarget = null;
      toast('Last light. The estuary keeps the rest.', 4, t);
      return;
    }
  }

  switch (G.state) {
    case 'charge': {
      G.power += G.powerDir * dt / 1.05;
      if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
      if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
      G.rodBend = lerp(G.rodBend, 0.18 + G.power * 0.5, dt * 8);
      G.castSwing = lerp(G.castSwing, -0.55 - G.power * 0.4, dt * 8);
      break;
    }
    case 'cast': {
      const a = G.castAnim;
      a.t += dt / a.dur;
      G.castSwing = lerp(G.castSwing, 0, dt * 6);
      if (a.t >= 1) landBobber(t);
      else {
        const u = a.t;
        G.bobber.visible = true;
        G.bobber.x = lerp(a.x0, a.x1, u);
        G.bobber.y = lerp(a.y0, a.y1, u) - Math.sin(u * Math.PI) * 150;
        G.lineTarget = { x: G.bobber.x, y: G.bobber.y };
      }
      break;
    }
    case 'wait': {
      G.rodBend = lerp(G.rodBend, 0.16, dt * 4);
      G.bobber.dip = Math.max(0, G.bobber.dip - dt * 3);
      G.wait.nibble -= dt;
      G.wait.timer -= dt;
      if (G.wait.nibble <= 0 && G.wait.timer > 0.7) {
        G.wait.nibble = rr(1.1, 2.4);
        G.bobber.dip = rr(0.35, 0.7);
        G.ripples.push({ x: G.bobber.x, y: G.bobber.y + 4, age: 0, life: 1.1 });
        sound.plip();
      }
      if (G.wait.timer <= 0) startBite(t);
      break;
    }
    case 'bite': {
      G.bobber.dip = 1;
      if (t - G.bite.startedAt > G.bite.window) {
        G.bite = null; G.state = 'aim'; G.bobber.visible = false; G.lineTarget = null; G.combo = 0;
        toast('It spat the bait and vanished… strike faster!', 2.6, t);
        sound.escape();
      }
      break;
    }
    case 'fight': updateFight(dt, t); break;
    default:
      G.rodBend = lerp(G.rodBend, G.state === 'aim' ? 0.12 : 0.2, dt * 4);
      G.castSwing = lerp(G.castSwing, 0, dt * 5);
      G.lean = lerp(G.lean, 0, dt * 4);
  }
  if (G.state === 'wait' || G.state === 'bite') {
    G.lineTarget = { x: G.bobber.x, y: G.bobber.y - 8 + G.bobber.dip * 8 };
  }
}

// ---- shop & buttons ----------------------------------------------------------
function handleButton(id, t) {
  if (id === 'start') { newDay(); toast('First light on the Mirror Estuary. Cast well!', 3, t); }
  else if (id === 'restart') newDay();
  else if (id === 'close') G.panel = 'none';
  else if (id === 'log') { G.panel = G.panel === 'log' ? 'none' : 'log'; }
  else if (id === 'shop') { G.panel = G.panel === 'shop' ? 'none' : 'shop'; }
  else if (id.startsWith('bait:')) {
    G.baitIdx = Number(id.slice(5));
    toast(`${BAITS[G.baitIdx].name} on the hook.`, 1.8, t);
  } else if (id.startsWith('buy:')) {
    const u = UPGRADES.find((x) => x.id === id.slice(4));
    const lvl = G.upgrades[u.id];
    if (lvl < u.max && G.coins >= u.prices[lvl]) {
      G.coins -= u.prices[lvl];
      G.upgrades[u.id]++;
      sound.buy();
      toast(`${u.name} improved to level ${G.upgrades[u.id]}!`, 2.4, t);
    } else sound.denied();
  } else if (id.startsWith('buybait:')) {
    const b = BAITS.find((x) => x.id === id.slice(8));
    if (G.coins >= b.cost && !G.ownedBaits.includes(b.id)) {
      G.coins -= b.cost;
      G.ownedBaits.push(b.id);
      G.baitIdx = BAITS.indexOf(b);
      sound.buy();
      toast(`${b.name} in the bait box!`, 2.4, t);
    } else sound.denied();
  }
}

// ---- input -------------------------------------------------------------------
function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (W / rect.width),
    y: (e.clientY - rect.top) * (H / rect.height),
  };
}

function press(t) {
  sound.wake();
  if (G.paused) return;
  if (G.state === 'title') { handleButton('start', t); return; }
  if (G.state === 'end') return;
  if (G.panel !== 'none') return;
  if (G.state === 'aim') {
    G.state = 'charge';
    G.power = 0; G.powerDir = 1;
    G.requiredPower = requiredPowerFor(G.aim);
    G.catchCard = null;
  } else if (G.state === 'wait' || G.state === 'bite') strike(t);
  else if (G.state === 'fight') G.reeling = true;
  else if (G.state === 'caught') { G.state = 'aim'; G.catchCard = null; }
}

function release(t) {
  if (G.state === 'charge') releaseCast(t);
  if (G.state === 'fight') G.reeling = false;
}

canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  G.mouse = p;
  if (G.state === 'aim' || G.state === 'charge') {
    G.aim.x = clamp(p.x, 430, 1216);
    G.aim.y = clamp(p.y, 388, 744);
  }
});
canvas.addEventListener('mousedown', (e) => {
  const p = canvasPos(e);
  G.mouse = p;
  sound.wake();
  const t = performance.now() / 1000;
  const btn = [...G.buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { handleButton(btn.id, t); return; }
  if (G.panel !== 'none') { G.panel = 'none'; return; }
  press(t);
});
window.addEventListener('mouseup', () => release(performance.now() / 1000));

window.addEventListener('keydown', (e) => {
  const t = performance.now() / 1000;
  const k = e.key.toLowerCase();
  if (k === ' ') e.preventDefault();
  if (e.repeat) return;
  sound.wake();
  if (k === 'a') G.keys.a = true;
  if (k === 'd') G.keys.d = true;
  if (k === 'p') { G.paused = !G.paused; return; }
  if (k === 'm') { sound.setMuted(!sound.muted); toast(sound.muted ? '🔇 Sound off' : '🔊 Sound on', 1.6, t); return; }
  if (k === 'escape') { G.panel = 'none'; return; }
  if (G.paused) return;
  if (k === 'l' && G.state !== 'title') G.panel = G.panel === 'log' ? 'none' : 'log';
  else if (k === 'b' && G.state !== 'title') G.panel = G.panel === 'shop' ? 'none' : 'shop';
  else if (['1', '2', '3'].includes(k)) {
    const i = Number(k) - 1;
    if (G.ownedBaits.includes(BAITS[i].id)) { G.baitIdx = i; toast(`${BAITS[i].name} on the hook.`, 1.6, t); }
    else toast(`${BAITS[i].name} is in the shop [B] — ${BAITS[i].cost} coins.`, 2.2, t);
  }
  else if (k === 'r' && G.state === 'end') newDay();
  else if (k === 'enter' && G.state === 'title') handleButton('start', t);
  else if (k === ' ') press(t);
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'a') G.keys.a = false;
  if (k === 'd') G.keys.d = false;
  if (k === ' ') release(performance.now() / 1000);
});

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// ---- staged screenshots (?shot=…) -------------------------------------------
// Deterministic poses rendered by the game's own code, so the screenshots
// in the repo are honest frames of play: hooked, first cast, logbook, shop.
function stagedCatch(speciesId, cm, kg, coins, zone, time) {
  const species = SPECIES.find((s) => s.id === speciesId);
  const zoneName = { shallows: 'Reed Shallows', channel: 'Glass Channel', deep: 'The Deep Hole' }[zone];
  return { species, cm, kg, coins, baseCoins: coins, zone, zoneName, time, specimen: 0.72 };
}

function stageShot(name) {
  G.staged = true;
  G.quest = QUESTS[0];
  const morning = [
    stagedCatch('emberdace', 22, 0.41, 16, 'shallows', '06:12'),
    stagedCatch('copperperch', 31, 0.94, 38, 'channel', '07:03'),
    stagedCatch('sunscale', 38, 1.62, 52, 'channel', '08:47'),
    stagedCatch('stormfin', 47, 2.41, 96, 'channel', '10:15'),
    stagedCatch('mirrorcarp', 55, 4.18, 121, 'channel', '11:38'),
  ];
  if (name === 'cast') {
    G.hour = 6.05; G.state = 'wait'; G.coins = 40;
    G.bobber = { x: 884, y: 536, visible: true, dip: 0.25 };
    G.lineTarget = { x: 884, y: 528 };
    G.aim = { x: 884, y: 536 };
    G.wait = { timer: 99, nibble: 99, zone: zoneAt(536) };
    G.rodBend = 0.18;
    G.toast = { text: 'First light on the Mirror Estuary…', until: Infinity };
  } else if (name === 'hooked') {
    G.hour = 18.32; G.state = 'fight'; G.coins = 486;
    G.log = morning;
    G.dayWorth = morning.reduce((a, c) => a + c.coins, 0);
    G.best = morning[4]; G.combo = 3;
    G.ownedBaits = ['worm', 'grub']; G.baitIdx = 1;
    G.upgrades = { rod: 1, reel: 1, lantern: 1, creel: 0 };
    const sp = SPECIES.find((s) => s.id === 'oldmirror');
    G.fight = {
      species: sp, cm: 104, kg: 11.8, coins: 540, specimen: 0.8,
      zone: zoneAt(560), x: 884, y: 428, waterY: 566, len: 292,
      dir: -1, rot: -0.52, distance: 10.2, tension: 0.68, stamina: 0.34,
      slack: 0, over: 0, runDir: -1, runTimer: 9, surge: 0.6, surgeTimer: 9,
      leap: 0.42, leapTimer: 9, perfect: true, clean: true, startedAt: 0,
    };
    G.lineTarget = { x: 884 - 127, y: 428 + 73 };
    G.rodBend = 0.82; G.lean = -0.62; G.reeling = true;
    splash(884, 566, 42, 1.25);
    splash(790, 566, 24, 1);
  } else if (name === 'log') {
    G.hour = 17.25; G.state = 'caught'; G.coins = 512;
    G.log = [...morning,
      stagedCatch('thornback', 63, 3.87, 138, 'shallows', '15:02'),
      stagedCatch('lanterneel', 88, 3.14, 246, 'deep', '16:41')];
    G.dayWorth = G.log.reduce((a, c) => a + c.coins, 0);
    G.best = G.log[4]; G.combo = 4;
    G.ownedBaits = ['worm', 'grub']; G.baitIdx = 1;
    G.upgrades = { rod: 1, reel: 1, lantern: 0, creel: 1 };
    const last = G.log[G.log.length - 1];
    G.catchCard = { ...last, totalCoins: last.coins, perfect: true, shownAt: -10 };
    G.panel = 'none';
  } else if (name === 'shop') {
    G.hour = 16.85; G.state = 'aim'; G.coins = 640;
    G.log = [...morning,
      stagedCatch('velvetcat', 58, 5.2, 151, 'deep', '14:20'),
      stagedCatch('moonbelly', 52, 4.4, 268, 'deep', '15:37'),
      stagedCatch('reedrunner', 34, 0.88, 33, 'shallows', '16:05')];
    G.dayWorth = G.log.reduce((a, c) => a + c.coins, 0);
    G.best = G.log[4]; G.combo = 2;
    G.ownedBaits = ['worm', 'grub']; G.baitIdx = 1;
    G.upgrades = { rod: 1, reel: 1, lantern: 0, creel: 0 };
    G.panel = 'shop';
  }
}
const shot = params.get('shot');
if (shot) stageShot(shot);

// ---- render loop --------------------------------------------------------------
let lastMs = performance.now();
function frame(nowMs) {
  const t = nowMs / 1000;
  const dt = clamp((nowMs - lastMs) / 1000, 0, 0.05);
  lastMs = nowMs;
  update(dt, t);
  drawScene(ctx, G, t);
  drawHUD(ctx, G, t);
  if (G.state === 'title') drawTitle(ctx, G, t);
  if (G.panel === 'log') drawLogbook(ctx, G, t);
  if (G.panel === 'shop') drawShop(ctx, G, t);
  if (G.state === 'end') drawEndOfDay(ctx, G, t);
  if (G.paused) drawPaused(ctx, G);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for automated play-tests: drive the same press/release/
// strike paths a player uses, and read the state back.
window.__game = {
  G,
  snapshot: () => ({
    state: G.state, hour: G.hour, coins: G.coins, caught: G.log.length,
    dayWorth: G.dayWorth, panel: G.panel,
    tension: G.fight ? G.fight.tension : null,
    distance: G.fight ? G.fight.distance : null,
  }),
  start: () => handleButton('start', performance.now() / 1000),
  aimAt: (x, y) => { G.aim.x = clamp(x, 430, 1216); G.aim.y = clamp(y, 388, 744); },
  press: () => press(performance.now() / 1000),
  release: () => release(performance.now() / 1000),
  setPower: (p) => { G.power = p; },
  forceBite: () => { if (G.state === 'wait') { G.wait.timer = 0; } },
  setReeling: (v) => { G.reeling = v; },
  openPanel: (p) => { G.panel = p; },
};
