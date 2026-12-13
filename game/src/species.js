// species.js — the fourteen original fish of the Mirror Estuary, and how the
// water decides which one finds a bait. Every name, colour and habit is ours.

export const ZONES = [
  { id: 'shallows', name: 'Reed Shallows', y0: 372, y1: 468, tint: 'rgba(255,214,150,0.10)' },
  { id: 'channel',  name: 'Glass Channel', y0: 468, y1: 604, tint: 'rgba(120,220,255,0.07)' },
  { id: 'deep',     name: 'The Deep Hole', y0: 604, y1: 756, tint: 'rgba(10,30,90,0.20)' },
];

export const BAITS = [
  { id: 'worm', name: 'Mud Worm',    key: '1', cost: 0,   lure: 1.0,  rare: 1.0,  blurb: 'Everything nibbles.' },
  { id: 'grub', name: 'Glow Grub',   key: '2', cost: 120, lure: 1.25, rare: 1.7,  blurb: 'Shines at dawn and dusk.' },
  { id: 'lure', name: 'Mirror Lure', key: '3', cost: 320, lure: 1.1,  rare: 2.6,  blurb: 'For hunters, not grazers.' },
];

// pattern: 'plain' | 'stripes' | 'spots' | 'bands' | 'glow' | 'prism'
// times: which light the fish loves — 'dawn' | 'day' | 'dusk' | 'any'
export const SPECIES = [
  { id:'glassfin',  name:'Glassfin Minnow',  rarity:1, zone:'shallows', bait:'worm', time:'any',  cm:[9,18],   kg:[0.04,0.22], coins:6,   fight:0.35, body:'#bfe8ef', belly:'#f4feff', fin:'#7fc9d8', pattern:'plain',  tail:'fork' },
  { id:'emberdace', name:'Ember Dace',       rarity:1, zone:'shallows', bait:'worm', time:'dawn', cm:[14,26],  kg:[0.12,0.55], coins:11,  fight:0.5,  body:'#e88a4a', belly:'#ffe3c2', fin:'#c95f2e', pattern:'spots',  tail:'fork' },
  { id:'reedrunner',name:'Reed Runner',      rarity:2, zone:'shallows', bait:'grub', time:'day',  cm:[22,38],  kg:[0.3,1.1],   coins:24,  fight:0.85, body:'#7fae56', belly:'#e8f2c8', fin:'#557c36', pattern:'stripes',tail:'spear' },
  { id:'copperperch',name:'Copper Perch',    rarity:2, zone:'channel',  bait:'worm', time:'day',  cm:[20,36],  kg:[0.35,1.3],  coins:28,  fight:0.8,  body:'#c97b4a', belly:'#f7ddba', fin:'#9c5227', pattern:'bands',  tail:'round' },
  { id:'sunscale',  name:'Sunscale Bream',   rarity:2, zone:'channel',  bait:'worm', time:'day',  cm:[24,42],  kg:[0.5,1.9],   coins:36,  fight:0.75, body:'#e9c44e', belly:'#fff3cf', fin:'#c79a2e', pattern:'spots',  tail:'round' },
  { id:'stormfin',  name:'Stormfin Trout',   rarity:3, zone:'channel',  bait:'lure', time:'dawn', cm:[30,54],  kg:[0.8,3.2],   coins:72,  fight:1.35, body:'#5d7fa8', belly:'#dfeaf5', fin:'#3d5a80', pattern:'spots',  tail:'fork' },
  { id:'mirrorcarp',name:'Mirror Carp',      rarity:3, zone:'channel',  bait:'grub', time:'any',  cm:[34,62],  kg:[1.4,5.4],   coins:88,  fight:1.15, body:'#a8c8d8', belly:'#ffffff', fin:'#7aa5ba', pattern:'prism',  tail:'round' },
  { id:'thornback', name:'Thornback Pike',   rarity:3, zone:'shallows', bait:'lure', time:'dusk', cm:[42,78],  kg:[1.2,5.8],   coins:105, fight:1.55, body:'#4f7a52', belly:'#d9e8c9', fin:'#33543a', pattern:'stripes',tail:'spear' },
  { id:'velvetcat', name:'Velvet Mudcat',    rarity:3, zone:'deep',     bait:'worm', time:'dusk', cm:[38,70],  kg:[1.8,7.5],   coins:118, fight:1.3,  body:'#5b4a72', belly:'#cbbcd9', fin:'#3e3154', pattern:'plain',  tail:'round', whiskers:true },
  { id:'lanterneel',name:'Lantern Eel',      rarity:4, zone:'deep',     bait:'grub', time:'dusk', cm:[55,105], kg:[0.9,4.2],   coins:190, fight:1.6,  body:'#2e5f6e', belly:'#bfeee2', fin:'#1d4250', pattern:'glow',   tail:'ribbon' },
  { id:'moonbelly', name:'Moonbelly',        rarity:4, zone:'deep',     bait:'grub', time:'dawn', cm:[36,64],  kg:[1.6,6.0],   coins:215, fight:1.45, body:'#8d9fd6', belly:'#f6f8ff', fin:'#6478b4', pattern:'glow',   tail:'round' },
  { id:'prismray',  name:'Prism Ray',        rarity:4, zone:'deep',     bait:'lure', time:'day',  cm:[60,110], kg:[2.5,9.0],   coins:260, fight:1.7,  body:'#7a6fc0', belly:'#e6e0ff', fin:'#574a96', pattern:'prism',  tail:'ribbon' },
  { id:'crownsturg',name:'Crown Sturgeon',   rarity:5, zone:'deep',     bait:'lure', time:'any',  cm:[80,150], kg:[6,22],      coins:520, fight:2.2,  body:'#6e7f8c', belly:'#e8eef2', fin:'#49565f', pattern:'bands',  tail:'spear' },
  { id:'oldmirror', name:'Old Mirrorback',   rarity:5, zone:'channel',  bait:'grub', time:'dawn', cm:[70,128], kg:[5,18],      coins:640, fight:2.4,  body:'#cfe6ee', belly:'#ffffff', fin:'#93c3d4', pattern:'prism',  tail:'round' },
];

export const RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLOURS = ['', '#cfe8d8', '#9fe08a', '#6fc7ff', '#c99aff', '#ffd75e'];

export function zoneAt(y) {
  for (const z of ZONES) if (y >= z.y0 && y < z.y1) return z;
  return y < ZONES[0].y0 ? ZONES[0] : ZONES[ZONES.length - 1];
}

export function phaseOf(hour) {
  if (hour < 7.2) return 'dawn';
  if (hour < 16.8) return 'day';
  return 'dusk';
}

// Weighted pick: the right water, bait and light all pull a species toward
// the hook. `rand` is the game's seeded generator so a day can be replayed.
export function pickSpecies(rand, zoneId, baitId, hour, rareBoost) {
  const phase = phaseOf(hour);
  let total = 0;
  const weights = SPECIES.map((s) => {
    let w = Math.pow(0.42, s.rarity - 1) * 100;
    if (s.zone === zoneId) w *= 4.2; else w *= 0.35;
    if (s.bait === baitId) w *= 2.4;
    if (s.time === phase) w *= 2.1; else if (s.time !== 'any') w *= 0.45;
    if (s.rarity >= 4) w *= rareBoost;
    total += w;
    return w;
  });
  let roll = rand() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

// A caught fish: size rolls skew small, value scales with how fine a
// specimen it is, so a monster of a common species still feels like a prize.
export function rollCatch(rand, species) {
  const t = Math.pow(rand(), 1.35);
  const cm = species.cm[0] + (species.cm[1] - species.cm[0]) * t;
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * Math.pow(t, 1.6);
  const coins = Math.max(2, Math.round(species.coins * (0.55 + 1.15 * t)));
  return { species, cm: Math.round(cm), kg: Math.round(kg * 100) / 100, coins, specimen: t };
}

export const QUESTS = [
  { id:'channel3', text:'Land 3 fish from the Glass Channel', target:3, reward:60,
    progress:(log) => log.filter((c) => c.zone === 'channel').length },
  { id:'rare1', text:'Land a Rare-or-better fish', target:1, reward:90,
    progress:(log) => log.filter((c) => c.species.rarity >= 3).length },
  { id:'earn350', text:'Earn 350 coins before dusk', target:350, reward:80,
    progress:(log) => log.reduce((a, c) => a + c.coins, 0) },
  { id:'deep2', text:'Land 2 fish from the Deep Hole', target:2, reward:110,
    progress:(log) => log.filter((c) => c.zone === 'deep').length },
  { id:'eight', text:'Fill the creel: 8 fish in a day', target:8, reward:100,
    progress:(log) => log.length },
];

export const UPGRADES = [
  { id:'rod',     name:'Glasswood Rod',  icon:'rod',     max:3, prices:[90, 220, 480],
    blurb:'Wider safe tension, longer casts.', effect:(lvl) => `Tension room +${lvl * 14}%` },
  { id:'reel',    name:'Brass Reel',     icon:'reel',    max:3, prices:[80, 200, 440],
    blurb:'Faster line recovery.', effect:(lvl) => `Reel speed +${lvl * 18}%` },
  { id:'lantern', name:'Dock Lantern',   icon:'lantern', max:2, prices:[140, 340],
    blurb:'Rarities gather to the light.', effect:(lvl) => `Rare pull ×${(1 + lvl * 0.55).toFixed(2)}` },
  { id:'creel',   name:'Woven Creel',    icon:'creel',   max:2, prices:[110, 300],
    blurb:'Richer clean-catch combo.', effect:(lvl) => `Combo bonus +${lvl * 8}%` },
];
