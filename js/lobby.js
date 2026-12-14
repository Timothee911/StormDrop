// STORMDROP lobby: stage, battle pass, challenges, locker, shop, match launcher
import * as THREE from 'three';
import { createOutline } from './outline.js';
import { loadSettings, saveSettings, settingsForm } from './settings.js';
import { initAudio, playMusic, stopMusic, setVolumes, sfx } from './audio.js';
import { RARITIES, SKINS, BACKPACKS, PICKAXES, GLIDERS, EMOTES, CATS, DEFAULT_LOADOUT, NEW_ITEMS, makeCharMesh, makeBackpack, makePickaxe, makeGlider, makeParachute, poseEmote, poseIdle, mat } from './cosmetics.js';

const $ = (id) => document.getElementById(id);
const XP_PER_LEVEL = 10000;
const MAX_TIER = 30;
// Chaque niveau demande exactement 10 000 XP.
function xpNeeded() { return XP_PER_LEVEL; }

// ---------------------------------------------------------------------------
// Player profile (name persisted in localStorage, rest kept in memory)
// ---------------------------------------------------------------------------
const NAME_KEY = 'stormdrop-name';
const savedName = (() => { try { return (localStorage.getItem(NAME_KEY) || '').slice(0, 16); } catch (e) { return ''; } })();
const S = {
  name: savedName, eclats: 1200, level: 1, xp: 0, passOwned: false, sens: 1, diff: 'normal', mode: 'solo', players: 50,
  settings: loadSettings(),
  owned: new Set(['skin:recrue', 'skin:recrue2', 'backpack:none', 'backpack:sac', 'pickaxe:default', 'glider:default', 'emote:danse', 'emote:salut']),
  fresh: new Set(),
  loadout: { ...DEFAULT_LOADOUT },
  claimed: new Set(),
  giftDay: null,
  career: { matches: 0, wins: 0, kills: 0, top10: 0, damage: 0, time: 0, best: 99, chests: 0, supply: 0, harvested: 0, builds: 0, headshots: 0 },
  prog: {},
  doneCh: new Set(),
  last: null,
};
// sauvegardes anciennes : le nombre de joueurs est 50 ou 100, rien d'autre
if (![50, 100].includes(+S.players)) S.players = 50;

// Battle pass rewards: tier -> { free, prem }
const R = (cat, id) => ({ cat, id });
const E = (n) => ({ cat: 'eclats', amount: n });
// Une récompense par niveau, regroupées en pages de 6 : 2 gratuites (il suffit
// d'atteindre le niveau indiqué) et 4 premium (niveau + Passe Premium).
const PASS_PAGE = 6;
const PASS = {
  1: { prem: R('skin', 'brutus') }, 2: { free: E(100) }, 3: { prem: R('backpack', 'cape') }, 4: { prem: R('pickaxe', 'sucre') }, 5: { free: R('emote', 'robot') }, 6: { prem: R('skin', 'tntina') },
  7: { prem: R('glider', 'aigle') }, 8: { free: R('glider', 'nuage') }, 9: { prem: E(100) }, 10: { prem: R('emote', 'flex') }, 11: { free: R('skin', 'jardin') }, 12: { prem: R('skin', 'meowscles') },
  13: { prem: R('backpack', 'fusee') }, 14: { free: R('pickaxe', 'hache') }, 15: { prem: E(100) }, 16: { prem: R('pickaxe', 'marteau') }, 17: { free: E(100) }, 18: { prem: R('skin', 'skye') },
  19: { prem: R('glider', 'neon') }, 20: { free: R('backpack', 'carapace') }, 21: { prem: E(100) }, 22: { prem: R('emote', 'fil') }, 23: { free: R('skin', 'surf') }, 24: { prem: R('skin', 'ombre') },
  25: { prem: E(300) }, 26: { free: E(200) }, 27: { prem: R('glider', 'dragon') }, 28: { prem: R('backpack', 'ailesdragon') }, 29: { free: E(200) }, 30: { prem: R('skin', 'midas') },
};
const PASS_ITEMS = new Set();
for (const t in PASS) for (const k of ['free', 'prem']) { const r = PASS[t][k]; if (r && r.cat !== 'eclats') PASS_ITEMS.add(r.cat + ':' + r.id); }

// Pass bonus : récompenses supplémentaires après le passe terminé (niveaux 31 à 40)
const MAX_BONUS = 40;
const PASS_BONUS = {
  31: E(150), 32: R('pickaxe', 'katana'), 33: R('emote', 'disco'), 34: E(150),
  35: R('backpack', 'cristal'), 36: E(200), 37: R('emote', 'pirouette'), 38: R('pickaxe', 'trident'),
  39: E(300), 40: R('skin', 'cyber'),
};
// Pass quête : une récompense par défi terminé (3 quotidiens + 7 hebdomadaires)
const PASS_QUETE = [
  { need: 1, r: E(100) }, { need: 2, r: R('emote', 'clap') }, { need: 3, r: R('pickaxe', 'banane') },
  { need: 4, r: E(150) }, { need: 5, r: R('backpack', 'skate') }, { need: 6, r: R('emote', 'zombie') },
  { need: 7, r: E(200) }, { need: 8, r: R('pickaxe', 'guitare') }, { need: 9, r: R('backpack', 'boombox') },
  { need: 10, r: R('skin', 'roi') },
];
for (const t in PASS_BONUS) { const r = PASS_BONUS[t]; if (r.cat !== 'eclats') PASS_ITEMS.add(r.cat + ':' + r.id); }
for (const q of PASS_QUETE) if (q.r.cat !== 'eclats') PASS_ITEMS.add(q.r.cat + ':' + q.r.id);

// Shop pool (everything not in the pass and not default)
const PRICE = {
  skin: { uncommon: 800, rare: 1200, epic: 1500, legendary: 2000 },
  backpack: { uncommon: 400, rare: 800, epic: 1200, legendary: 1500 },
  pickaxe: { uncommon: 500, rare: 800, epic: 1200, legendary: 1500 },
  glider: { uncommon: 500, rare: 800, epic: 1200, legendary: 1500 },
  emote: { uncommon: 300, rare: 500, epic: 800, legendary: 800 },
};
const SHOP_POOL = [];
for (const cat in CATS) for (const id in CATS[cat].items) {
  const key = cat + ':' + id, it = CATS[cat].items[id];
  if (PASS_ITEMS.has(key) || S.owned.has(key) || it.rarity === 'common') continue;
  SHOP_POOL.push({ cat, id, price: PRICE[cat][it.rarity] || 800 });
}
const TYPE_NAME = { skin: 'Tenue', backpack: 'Sac à dos', pickaxe: 'Pioche', glider: 'Planeur', emote: 'Emote', eclats: 'Éclats' };

// Challenges
const DAILY = [
  { id: 'd_chests', name: 'Ouvre des coffres', stat: 'chests', goal: 5, xp: 1500 },
  { id: 'd_kills', name: 'Élimine des adversaires', stat: 'kills', goal: 3, xp: 1500 },
  { id: 'd_harvest', name: 'Récolte des matériaux', stat: 'harvested', goal: 300, xp: 1200 },
];
const WEEKLY = [
  { id: 'w_damage', name: 'Inflige des dégâts aux adversaires', stat: 'damage', goal: 2000, xp: 3000 },
  { id: 'w_builds', name: 'Construis des éléments', stat: 'builds', goal: 100, xp: 2500 },
  { id: 'w_top10', name: 'Termine dans le top 10', stat: 'top10', goal: 3, xp: 3000 },
  { id: 'w_win', name: 'Remporte une partie', stat: 'wins', goal: 1, xp: 5000 },
  { id: 'w_supply', name: 'Ouvre des largages de ravitaillement', stat: 'supply', goal: 2, xp: 2500 },
  { id: 'w_heads', name: 'Réalise des tirs à la tête', stat: 'headshots', goal: 10, xp: 2500 },
  { id: 'w_survive', name: 'Survis au total (minutes)', stat: 'minutes', goal: 30, xp: 3000 },
];
for (const c of [...DAILY, ...WEEKLY]) S.prog[c.id] = 0;

// ---------------------------------------------------------------------------
// Sauvegarde du profil (Éclats, niveau, XP, objets, quêtes, stats) : avant, tout était perdu au rechargement.
// Stocké dans localStorage ; le compte Vortex Games (tim-account.js) l'envoie en ligne et le retrouve sur tous les appareils.
// ---------------------------------------------------------------------------
const PROFILE_KEY = 'stormdrop-profile';
function saveProfile() {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({
      v: 1, eclats: S.eclats, level: S.level, xp: S.xp, passOwned: S.passOwned, sens: S.sens, diff: S.diff, mode: S.mode, players: S.players,
      owned: [...S.owned], loadout: S.loadout, claimed: [...S.claimed], giftDay: S.giftDay, career: S.career, prog: S.prog, doneCh: [...S.doneCh],
    }));
  } catch (e) {}
}
(function restoreProfile() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch (e) {}
  if (!p || p.v !== 1) return;
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  S.eclats = num(p.eclats, S.eclats); S.level = Math.max(1, num(p.level, S.level)); S.xp = Math.max(0, num(p.xp, S.xp));
  S.passOwned = !!p.passOwned; S.sens = num(p.sens, S.sens);
  if (typeof p.diff === 'string') S.diff = p.diff;
  if (typeof p.mode === 'string') S.mode = p.mode;
  if (p.players !== undefined) S.players = p.players;
  if (Array.isArray(p.owned)) p.owned.forEach((k) => S.owned.add(k));
  if (p.loadout && typeof p.loadout === 'object') Object.assign(S.loadout, p.loadout);
  if (Array.isArray(p.claimed)) p.claimed.forEach((k) => S.claimed.add(k));
  if (p.giftDay !== undefined) S.giftDay = p.giftDay;
  if (p.career && typeof p.career === 'object') Object.assign(S.career, p.career);
  if (p.prog && typeof p.prog === 'object') Object.assign(S.prog, p.prog);
  if (Array.isArray(p.doneCh)) p.doneCh.forEach((k) => S.doneCh.add(k));
})();
setInterval(saveProfile, 2000);
addEventListener('pagehide', saveProfile);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveProfile(); });

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function itemOf(cat, id) { return CATS[cat] && CATS[cat].items[id]; }
function rarityOf(cat, id) { const it = itemOf(cat, id); return it ? it.rarity : 'rare'; }
function fmt(n) { return Math.round(n).toLocaleString('fr-FR'); }
let toastT = 0;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
function rarBadge(el, r) { const R = RARITIES[r]; el.textContent = R.name.toUpperCase(); el.style.background = R.color; el.style.color = r === 'common' ? '#12123a' : '#fff'; }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function seeded(seed) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function todayKey() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
// Cadeau : disponible toutes les 6 h, récupéré depuis l'accueil. L'horodatage
// est persisté pour que le délai survive aux rechargements de page.
const GIFT_CD = 6 * 3600 * 1000, GIFT_AT = 'stormdrop-gift-at';
let giftAt = 0; try { giftAt = parseInt(localStorage.getItem(GIFT_AT)) || 0; } catch (e) {}
const giftReady = () => Date.now() - giftAt >= GIFT_CD;
function giftLeft() {
  const s = Math.max(0, Math.ceil((GIFT_CD - (Date.now() - giftAt)) / 1000));
  return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
function updateGiftBanner() {
  const el = $('homeGift'); if (!el) return;
  const ready = giftReady();
  el.classList.toggle('ready', ready);
  el.classList.toggle('waiting', !ready);
  $('giftTitle').textContent = ready ? 'Ton cadeau t\u2019attend' : 'Cadeau récupéré';
  $('giftSub').textContent = ready ? '+300 Éclats gratuits, toutes les 6 heures' : `Prochain cadeau dans ${giftLeft()}`;
  $('giftCta').textContent = ready ? 'RÉCUPÉRER ›' : giftLeft();
}
function untilMidnight() {
  const d = new Date(), m = new Date(d); m.setHours(24, 0, 0, 0);
  const s = Math.max(0, Math.floor((m - d) / 1000));
  return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
const LOCK_SVG = '<svg viewBox="0 0 24 24"><path fill="#fff" d="M17 9V7A5 5 0 0 0 7 7v2H5v13h14V9zm-8 0V7a3 3 0 0 1 6 0v2z"/></svg>';

// ---------------------------------------------------------------------------
// Thumbnails (rendered once per item with an offscreen renderer)
// ---------------------------------------------------------------------------
const thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
thumbR.setSize(256, 256, false); thumbR.setPixelRatio(1);
thumbR.outputColorSpace = THREE.SRGBColorSpace;
const thumbScene = new THREE.Scene();
thumbScene.add(new THREE.HemisphereLight(0xffffff, 0x6a6aa0, 1.4));
const tl = new THREE.DirectionalLight(0xffffff, 1.6); tl.position.set(3, 5, -6); thumbScene.add(tl);
const thumbCam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const thumbCache = new Map();
// big : grande vignette (fenêtre d'achat) ; 'hero' : tenue cadrée en gros plan
const WHITE = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
function thumb(cat, id, big = false) {
  const key = cat + ':' + id + (big ? ':' + big : '');
  if (thumbCache.has(key)) return thumbCache.get(key);
  const g = new THREE.Group();
  let camPos = [0, 1.25, -5.2], look = [0, 1.05, 0];
  if (cat === 'skin') {
    const m = makeCharMesh({ skin: id, backpack: 'none' }); poseIdle(m, 0.4); m.group.rotation.y = 0.35; g.add(m.group);
    if (big === 'hero') { camPos = [0, 1.62, -3.6]; look = [0, 1.42, 0]; }
  }
  else if (cat === 'backpack') {
    if (id === 'none') { const s = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.08, 8, 24), mat(0xffffff)); s.position.y = 1.2; g.add(s); const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.4), mat(0xffd23f)); b.position.set(0, 0.36, 0.32); g.add(b); }
    else {
      // le sac seul, de dos, centré et cadré selon sa taille
      const pk = makeBackpack(id); pk.rotation.y = Math.PI + 0.55; pk.rotation.x = 0.12; g.add(pk);
      const bb = new THREE.Box3().setFromObject(pk), c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
      pk.position.sub(c); g.position.y = 1.05;
      const r = Math.max(sz.x, sz.y, sz.z * 0.8);
      camPos = [0, 1.05 + r * 0.25, -Math.max(2.2, r * 2.6)]; look = [0, 1.05, 0];
    }
  } else if (cat === 'pickaxe') { const w = new THREE.Group(); const p = makePickaxe(id); p.rotation.x = Math.PI / 2; p.position.y = -0.25; w.add(p); w.rotation.z = 0.6; w.scale.setScalar(1.5); w.position.y = 0.1; g.add(w); }
  else if (cat === 'glider') { const gl = makeParachute(id); gl.rotation.set(-0.35, 0.3, 0); gl.position.set(0, -1.9, 0); g.add(gl); camPos = [0, 3.2, -9.5]; look = [0, 1.7, 0]; }
  else if (cat === 'emote') {
    // danse : silhouette blanche du personnage dans la pose
    const m = makeCharMesh({ skin: 'recrue2', backpack: 'none' }); const y = poseEmote(m, id, { danse: 0.2, salut: 0.15, robot: 0.3, flex: 0.1, disco: 0.15, fil: 0.1, clap: 0.1, zombie: 0.4, squat: 0.6, boxe: 0.15, pirouette: 0.3, kungfu: 0.5, corde: 0.2, airguitar: 0.2 }[id] || 0.2); m.group.position.y = Math.max(y, -0.3); m.group.rotation.y = 0.35;
    m.group.traverse((o) => { if (o.isMesh) o.material = WHITE; });
    g.add(m.group); camPos = [0, 1.15, -4.3]; look = [0, 1.0, 0];
  }
  thumbScene.add(g);
  thumbCam.position.set(...camPos); thumbCam.lookAt(...look);
  // grande vignette pour la fenêtre d'achat : rendu 1024 px (net dans la modale)
  if (big) { thumbR.setPixelRatio(2); thumbR.setSize(512, 512, false); }
  thumbR.render(thumbScene, thumbCam);
  const url = thumbR.domElement.toDataURL('image/png');
  if (big) { thumbR.setPixelRatio(1); thumbR.setSize(256, 256, false); }
  thumbScene.remove(g);
  thumbCache.set(key, url);
  return url;
}
function rewardHTML(r, cls = '', hero_ = false) {
  if (!r) return `<div class="reward empty ${cls}"></div>`;
  if (r.cat === 'eclats') return `<div class="reward r-eclats ${cls}"><div class="eclats-art"><i class="coin"></i><b>${r.amount}</b></div><div class="rw-label">${r.amount} Éclats</div></div>`;
  const it = itemOf(r.cat, r.id), hero = hero_ && r.cat === 'skin';
  return `<div class="reward r-${it.rarity} c-${r.cat} ${cls}"><img alt="" src="${thumb(r.cat, r.id, hero ? 'hero' : false)}"><div class="rw-label">${it.name}</div></div>`;
}

// ---------------------------------------------------------------------------
// 3D stage
// ---------------------------------------------------------------------------
const canvas = $('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
renderer.setClearColor(0x000000, 0);
const stageOutline = createOutline(renderer, { alpha: true, width: 2, fadeNear: 40, fadeFar: 120, strength: 0.95 });
scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x3b2a9e, 1.1));
const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(-3, 6, -5); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); // netteté des ombres sur les cosmétiques
key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; // surfaces courbes des personnages : évite l'acné d'ombre
key.shadow.camera.left = -3; key.shadow.camera.right = 3; key.shadow.camera.top = 4; key.shadow.camera.bottom = -2; scene.add(key);
const rim = new THREE.DirectionalLight(0x8fd8ff, 1.6); rim.position.set(4, 3, 5); scene.add(rim);
const fill = new THREE.PointLight(0xffb0ff, 2, 8); fill.position.set(2.5, 1.5, -2); scene.add(fill);

// platform
const plat = new THREE.Group(); scene.add(plat);
const pd = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.22, 48), new THREE.MeshStandardMaterial({ color: 0x2a3a9e, roughness: 0.5, metalness: 0.2 }));
pd.position.y = -0.11; pd.receiveShadow = true; plat.add(pd);
const ringMat = new THREE.MeshBasicMaterial({ color: 0x8fe6ff, transparent: true, opacity: 0.9 });
const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.035, 8, 64), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.0; plat.add(ring);
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const glow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
glow.rotation.x = -Math.PI / 2; glow.position.y = 0.01; plat.add(glow);
const top = new THREE.Mesh(new THREE.CircleGeometry(1.25, 48), new THREE.MeshStandardMaterial({ color: 0x3550d0, roughness: 0.6 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.002; top.receiveShadow = true; plat.add(top);
// floating sparkles
const sparkGeo = new THREE.BufferGeometry(); const SP = 70; const sp = new Float32Array(SP * 3);
for (let i = 0; i < SP; i++) { const a = Math.random() * 6.28, r = 1 + Math.random() * 3; sp[i * 3] = Math.cos(a) * r; sp[i * 3 + 1] = Math.random() * 3.5; sp[i * 3 + 2] = Math.sin(a) * r + 1; }
sparkGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xcff4ff, size: 0.07, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(sparks);

let charM = null, charYaw = 0, emoteT = -1, emoteId = null, heldPick = null;
function buildChar() {
  if (charM) plat.remove(charM.group);
  charM = makeCharMesh(S.loadout);
  plat.add(charM.group);
  heldPick = makePickaxe(S.loadout.pickaxe); heldPick.visible = false; charM.hand.add(heldPick);
  charM.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
}
function playEmote(id) { emoteId = id; emoteT = 0; }
let previewMode = null; // 'pickaxe' | 'glider'
// camera placement per tab: [charScreenX offset (world units), cam distance, look height]
const VIEWS = { home: { x: 0, d: 9.2, h: 1.2 }, pass: { x: -0.15, d: 4.6, h: 1.22 }, passHome: { x: 0, d: 6.6, h: 1.3 }, challenges: { x: 0, d: 9, h: 1.1 }, career: { x: 0, d: 9, h: 1.1 }, locker: { x: -1.5, d: 9.5, h: 1.1 }, shop: { x: 0, d: 9, h: 1.1 } };
let view = { ...VIEWS.home }, viewT = VIEWS.home, curTab = 'home';
let dragging = false, lastX = 0, spinV = 0;
canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; });
window.addEventListener('pointerup', () => { dragging = false; });
window.addEventListener('pointercancel', () => { dragging = false; });
window.addEventListener('pointermove', (e) => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; charYaw += dx * 0.012; spinV = dx * 0.012; });
function resize() {
  // Mobile uses the same live preview, in the page flow rather than behind cards.
  const compact = matchMedia('(max-width: 900px), (pointer: coarse)').matches;
  const hostId = { home: 'homeStage', pass: 'passStage', locker: 'lockerStage' }[curTab];
  const host = compact && hostId && $(hostId);
  const parent = host || document.body;
  if (canvas.parentElement !== parent) {
    if (host) host.appendChild(canvas);
    else document.body.insertBefore(canvas, $('topbar'));
  }
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, rect.width), h = Math.max(1, rect.height);
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  // Casier mobile : le nom de l'objet suit l'aperçu pour rester juste sous le perso.
  const detail = $('lkDetail'), lockerPage = $('page-locker');
  if (compact && curTab === 'locker' && host) {
    if (detail.parentElement !== host) host.appendChild(detail);
  } else if (detail.parentElement !== lockerPage) {
    lockerPage.appendChild(detail); // place d'origine sur grand écran
  }
}
window.addEventListener('resize', resize); resize();
new ResizeObserver(resize).observe(document.documentElement);

// passPreviewObj: when viewing a battle pass reward we show it on the stage
let stageItem = null;
function showStageItem(r) {
  if (stageItem) { plat.remove(stageItem); stageItem = null; }
  if (charM) charM.group.visible = true;
  if (!r || r.cat === 'eclats' || r.cat === 'skin' || r.cat === 'backpack' || r.cat === 'emote') {
    if (r && (r.cat === 'skin' || r.cat === 'backpack')) {
      plat.remove(charM.group); charM = makeCharMesh({ ...S.loadout, [r.cat]: r.id }); plat.add(charM.group);
      heldPick = makePickaxe(S.loadout.pickaxe); heldPick.visible = false; charM.hand.add(heldPick);
      if (r.cat === 'backpack') charYaw = Math.PI * 0.8;
    }
    if (r && r.cat === 'emote') playEmote(r.id);
    return;
  }
  if (r.cat === 'pickaxe') { stageItem = new THREE.Group(); const pk = makePickaxe(r.id); pk.rotation.x = Math.PI / 2; pk.position.y = -0.25; const w = new THREE.Group(); w.add(pk); w.rotation.z = 0.4; stageItem.add(w); }
  if (r.cat === 'glider') { stageItem = makeParachute(r.id); stageItem.position.set(0, -1.55, 0); stageItem.scale.setScalar(0.56); stageItem.rotation.x = 0.35; }
  charM.group.visible = false; plat.add(stageItem);
}
function resetStage() { if (stageItem) { plat.remove(stageItem); stageItem = null; } buildChar(); }

let running = true, lastT = performance.now(), clockT = 0;
function loop() {
  if (!running) return;
  requestAnimationFrame(loop);
  const now = performance.now(); const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; clockT += dt;
  // camera
  view.x += (viewT.x - view.x) * Math.min(1, dt * 6); view.d += (viewT.d - view.d) * Math.min(1, dt * 6); view.h += (viewT.h - view.h) * Math.min(1, dt * 6);
  const compact = matchMedia('(max-width: 900px), (pointer: coarse)').matches;
  // Sur le passe mobile, le perso est légèrement décalé à gauche pour laisser
  // la place aux boutons d'achat en haut à droite.
  // (la caméra regarde vers +z : un stageX positif place le perso à gauche de l'écran)
  const stageX = compact ? (curTab === 'pass' ? 1.0 : 0) : view.x;
  // Mobile : caméra plus proche pour un perso beaucoup plus grand dans l'aperçu.
  // Sur le passe mobile, le perso garde son cadrage d'origine (gros, plein écran
  // derrière l'interface) ; sur grand écran, VIEWS.pass le cadre plus petit et
  // plus bas pour que ses pieds restent au-dessus de la piste de récompenses.
  const PASS_MOB = { d: 3.15, h: 1.8 };
  const camD = compact ? (curTab === 'pass' ? PASS_MOB.d : view.d * 0.58) : view.d;
  const camH = compact && curTab === 'pass' ? PASS_MOB.h : view.h;
  camera.position.set(-stageX, camH + 0.35, -camD); camera.lookAt(-stageX, camH, 0);
  plat.position.set(0, 0, 0);
  // Sur l'écran de passe, le perso est cadré plus grand : on masque le socle pour
  // ne pas voir la plateforme sous ses pieds.
  const onPass = curTab === 'pass';
  for (const p of [pd, ring, glow, top]) p.visible = !onPass;
  // character
  if (!dragging) { spinV *= 0.92; charYaw += spinV; }
  if (charM) {
    let y;
    if (emoteT >= 0) {
      emoteT += dt; heldPick.visible = false; y = poseEmote(charM, emoteId, emoteT);
      if (emoteT > 5) emoteT = -1;
    } else if (previewMode === 'pickaxe') {
      y = poseIdle(charM, clockT); heldPick.visible = true; charM.shR.rotation.set(0.6 + Math.sin(clockT * 2) * 0.1, 0, 0.1);
      // même tenue qu'en jeu (repos) : tête de l'outil vers le haut, inclinée
      heldPick.rotation.set(2.0, 0, 0.5);
    } else { y = poseIdle(charM, clockT); heldPick.visible = false; }
    charM.group.position.y = y;
    charM.group.rotation.y = charYaw;
    charM.torso.traverse((o) => { if (o.userData.float) o.position.y = 0.55 + Math.sin(clockT * 2) * 0.06; });
  }
  if (stageItem) { stageItem.rotation.y += dt * 0.6; if (stageItem.userData.spin) stageItem.userData.spin.rotation.y += dt * 12; }
  ring.material.opacity = 0.6 + Math.sin(clockT * 2) * 0.3;
  sparks.rotation.y += dt * 0.05;
  const pa = sparkGeo.attributes.position; for (let i = 0; i < SP; i++) { let yy = pa.getY(i) + dt * 0.25; if (yy > 3.6) yy = 0; pa.setY(i, yy); } pa.needsUpdate = true;
  stageOutline.enabled = !!S.settings.outline; stageOutline.width = 2 * (S.settings.outlineW || 1);
  stageOutline.render(scene, camera);
}

// ---------------------------------------------------------------------------
// Progression
// ---------------------------------------------------------------------------
function grantItem(cat, id) { const k = cat + ':' + id; if (!S.owned.has(k)) { S.owned.add(k); S.fresh.add(k); } }
function unlockTiers() {
  const got = [];
  for (let t = 1; t <= Math.min(S.level, MAX_TIER); t++) {
    for (const k of ['free', 'prem']) {
      const r = PASS[t] && PASS[t][k]; if (!r) continue;
      if (k === 'prem' && !S.passOwned) continue;
      const ck = t + k; if (S.claimed.has(ck)) continue;
      S.claimed.add(ck);
      if (r.cat === 'eclats') S.eclats += r.amount; else grantItem(r.cat, r.id);
      got.push(r);
    }
  }
  // Pass bonus : niveaux 31 à 40, une fois le passe principal terminé
  for (let t = MAX_TIER + 1; t <= Math.min(S.level, MAX_BONUS); t++) {
    const r = PASS_BONUS[t], ck = 'bonus' + t; if (S.claimed.has(ck)) continue;
    S.claimed.add(ck);
    if (r.cat === 'eclats') S.eclats += r.amount; else grantItem(r.cat, r.id);
    got.push(r);
  }
  // Pass quête : une récompense par défi terminé
  for (const q of PASS_QUETE) {
    const ck = 'quete' + q.need; if (S.claimed.has(ck) || S.doneCh.size < q.need) continue;
    S.claimed.add(ck);
    if (q.r.cat === 'eclats') S.eclats += q.r.amount; else grantItem(q.r.cat, q.r.id);
    got.push(q.r);
  }
  return got;
}
function addXP(n) {
  const before = S.level;
  S.xp += n;
  while (S.xp >= xpNeeded(S.level)) { S.xp -= xpNeeded(S.level); S.level++; }
  return { levels: S.level - before, rewards: unlockTiers() };
}
function updateTopbar() {
  $('curVal').textContent = fmt(S.eclats);
  $('lvlNum').textContent = S.level; $('npLvl').textContent = S.level; $('npName').textContent = S.name || 'PSEUDO ?';
  $('lvlFill').style.width = (S.xp / xpNeeded(S.level) * 100) + '%';
  const lockerTab = document.querySelector('#tabs [data-tab=locker]');
  lockerTab.querySelector('.dot')?.remove();
  if (S.fresh.size) lockerTab.insertAdjacentHTML('beforeend', '<i class="dot"></i>');
  // point cadeau sur l'onglet accueil : visible partout dans le lobby
  const homeTab = document.querySelector('#tabs [data-tab=home]');
  homeTab.querySelector('.dot')?.remove();
  if (giftReady()) homeTab.insertAdjacentHTML('beforeend', '<i class="dot gift"></i>');
  $('diffLabel').textContent = { facile: 'Facile', normal: 'Normal', difficile: 'Difficile' }[S.diff];
}

// ---------------------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------------------
function setTab(t) {
  curTab = t; document.body.dataset.tab = t;
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  document.querySelectorAll('.page').forEach((p) => p.classList.toggle('on', p.id === 'page-' + t));
  viewT = VIEWS[t] || VIEWS.home;
  canvas.style.visibility = t === 'shop' || t === 'challenges' || t === 'career' ? 'hidden' : 'visible';
  previewMode = null; resetStage(); charYaw = 0;
  if (t === 'home') renderHome();
  if (t === 'pass') renderPass();
  if (t === 'challenges') renderChallenges();
  if (t === 'career') renderCareer();
  if (t === 'locker') renderLocker();
  if (t === 'shop') renderShop();
  resize();
  const page = $('page-' + t);
  if (page) page.scrollTop = 0;
}
document.querySelectorAll('#tabs button').forEach((b) => b.onclick = () => setTab(b.dataset.tab));

// HOME -----------------------------------------------------------------------
function chalHTML(c, compact) {
  const v = Math.min(c.goal, Math.floor(S.prog[c.id])), done = S.doneCh.has(c.id);
  if (compact) return `<div class="qc ${done ? 'done' : ''}"><div class="qc-top"><span>${c.name}</span><b>${done ? 'TERMINÉ' : fmt(c.xp) + ' XP'}</b></div><div class="bar"><i style="width:${v / c.goal * 100}%"></i></div></div>`;
  return `<div class="chal ${done ? 'done' : ''}"><div class="chal-main"><div class="chal-name">${c.name}</div><div class="chal-prog">${fmt(v)} / ${fmt(c.goal)}</div><div class="bar"><i style="width:${v / c.goal * 100}%"></i></div></div><div class="chal-xp">${done ? 'TERMINÉ ✓' : '+' + fmt(c.xp) + ' XP'}</div></div>`;
}
function renderHome() {
  updateGiftBanner();
  $('quickChallenges').innerHTML = DAILY.map((c) => chalHTML(c, true)).join('');
  const L = S.last, lm = $('lastMatch');
  if (L) { lm.classList.remove('hidden'); lm.innerHTML = `DERNIÈRE PARTIE<br><b>${L.won ? 'VICTOIRE ROYALE' : 'Top ' + L.placement}</b> · ${L.kills} élim. · +${fmt(L.xp)} XP`; }
  drawModeArt();
}
function drawModeArt() {
  const c = $('modeArt'), g = c.getContext('2d'), W = c.width, H = c.height;
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#5cc8ff'); gr.addColorStop(1, '#2a6fd6'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(160,90,255,.35)'; g.beginPath(); g.arc(W * 0.5, H * 0.75, 190, 0, 7); g.arc(W * 0.5, H * 0.75, 130, 0, 7, true); g.fill();
  g.fillStyle = '#e8d38a'; g.beginPath(); g.ellipse(W * 0.5, H * 0.78, 120, 42, 0, 0, 7); g.fill();
  g.fillStyle = '#5fbf4a'; g.beginPath(); g.ellipse(W * 0.5, H * 0.74, 106, 34, 0, 0, 7); g.fill();
  g.fillStyle = '#3f9a3a'; for (let i = 0; i < 9; i++) { const x = W * 0.5 - 80 + i * 20, y = H * 0.7 + Math.sin(i) * 6; g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x - 7, y); g.lineTo(x + 7, y); g.closePath(); g.fill(); }
  g.fillStyle = '#d96a3a'; g.fillRect(W * 0.5 + 24, H * 0.62, 18, 12); g.fillStyle = '#8a3a2a'; g.beginPath(); g.moveTo(W * 0.5 + 21, H * 0.62); g.lineTo(W * 0.5 + 33, H * 0.55); g.lineTo(W * 0.5 + 45, H * 0.62); g.fill();
  // hélico de combat : cabine, queue, dérive, rotor et patins
  g.fillStyle = '#3d4a3a'; g.beginPath(); g.ellipse(62, 31, 18, 9, 0, 0, 7); g.fill();
  g.fillRect(70, 27, 26, 4); g.fillRect(93, 20, 5, 11);
  g.fillStyle = '#7fd0ff'; g.beginPath(); g.ellipse(51, 29, 7, 5, 0, 0, 7); g.fill();
  g.fillStyle = '#ffc928'; g.fillRect(52, 34, 22, 2);
  g.fillStyle = '#1a1d22'; g.fillRect(38, 17, 50, 2); g.fillRect(61, 17, 2, 6); g.fillRect(50, 42, 26, 2);
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.setLineDash([6, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(90, 30); g.lineTo(W - 20, 60); g.stroke(); g.setLineDash([]);
}


// PASS -----------------------------------------------------------------------
// passView : sous-passe affiché ('main' = piste principale, 'bonus', 'quete')
let passSel = null, passView = 'main', passBSel = 31, passQSel = 1;
const PASS_TEXTS = {
  main: ['PASSE DE COMBAT', 'Monte de niveau en jouant pour débloquer <b>30 paliers</b> de récompenses.'],
  free: ['RÉCOMPENSES GRATUITES', 'Découvre toutes les récompenses gratuites disponibles sur les <b>30 paliers</b>.'],
  premium: ['RÉCOMPENSES PREMIUM', 'Débloque le Passe Premium pour récupérer les récompenses exclusives des agents.'],
  bonus: ['PASS BONUS', 'Encore plus de récompenses à récupérer après avoir terminé le Passe de combat !'],
  quete: ['PASS QUÊTE', 'Termine des défis quotidiens et hebdomadaires pour débloquer ces récompenses.'],
};
function passStatusHTML() {
  if (passView === 'bonus') {
    if (S.level < MAX_TIER) return `<div class="ps-lock">${LOCK_SVG} PAGES VERROUILLÉES</div><div class="ps-cond">Termine le Passe de combat (niveau ${MAX_TIER}) pour débloquer les récompenses bonus.</div><div class="ps-bar"><i style="width:${Math.min(100, S.level / MAX_TIER * 100)}%"></i></div><div class="ps-count">Niveau ${S.level} / ${MAX_TIER}</div>`;
    const p = Math.min(100, (Math.min(S.level, MAX_BONUS) - MAX_TIER) / (MAX_BONUS - MAX_TIER) * 100);
    return `<div class="ps-lock on">PAGES DÉVERROUILLÉES</div><div class="ps-cond">Continue de monter de niveau pour réclamer toutes les récompenses bonus.</div><div class="ps-bar"><i style="width:${p}%"></i></div><div class="ps-count">Niveau ${Math.min(S.level, MAX_BONUS)} / ${MAX_BONUS}</div>`;
  }
  if (passView === 'free' || passView === 'premium') {
    return `<div class="ps-lock on">${passView === 'free' ? 'PISTE GRATUITE' : (S.passOwned ? 'PASSE PREMIUM ACTIF' : 'PISTE PREMIUM')}</div><div class="ps-cond">${passView === 'free' ? 'Une récompense gratuite à chaque palier.' : (S.passOwned ? 'Tes récompenses premium sont prêtes à être débloquées.' : 'Achète le Passe Premium pour débloquer ces récompenses.')}</div><div class="ps-bar"><i style="width:${Math.min(100, S.level / MAX_TIER * 100)}%"></i></div><div class="ps-count">Niveau ${Math.min(S.level, MAX_TIER)} / ${MAX_TIER}</div>`;
  }
  if (passView === 'quete') {
    const d = S.doneCh.size;
    return `<div class="ps-lock on">${d} / ${PASS_QUETE.length} DÉFIS TERMINÉS</div><div class="ps-cond">Les défis se remplissent automatiquement en jouant (voir l'accueil).</div><div class="ps-bar"><i style="width:${Math.min(100, d / PASS_QUETE.length * 100)}%"></i></div><div class="ps-count">Défis terminés : ${d} / ${PASS_QUETE.length}</div>`;
  }
  return `<div class="ps-lock on">NIVEAU ${Math.min(S.level, MAX_TIER)}</div><div class="ps-cond">6 récompenses par page : 2 gratuites dès le niveau indiqué, 4 premium avec le Passe Premium.</div><div class="ps-bar"><i style="width:${Math.min(100, S.level / MAX_TIER * 100)}%"></i></div><div class="ps-count">Niveau ${Math.min(S.level, MAX_TIER)} / ${MAX_TIER}</div>`;
}
function passRewardOf() {
  if (passView === 'bonus') return PASS_BONUS[passBSel];
  if (passView === 'quete') return (PASS_QUETE.find((q) => q.need === passQSel) || PASS_QUETE[0]).r;
  return PASS[passSel.t][passSel.k];
}
// Entrées de la vue affichée : une case par récompense, avec son niveau requis
function passEntries() {
  const out = [];
  if (passView === 'bonus') {
    for (let t = MAX_TIER + 1; t <= MAX_BONUS; t++) out.push({ r: PASS_BONUS[t], attr: `data-b="${t}"`, lvl: 'NIV. ' + t, tag: 'BONUS', kind: 'bonus', unlocked: S.level >= t, sel: passBSel === t, cur: S.level === t });
  } else if (passView === 'quete') {
    const d = S.doneCh.size;
    for (const q of PASS_QUETE) out.push({ r: q.r, attr: `data-q="${q.need}"`, lvl: q.need + ' DÉFI' + (q.need > 1 ? 'S' : ''), tag: 'QUÊTE', kind: 'quete', unlocked: d >= q.need, sel: passQSel === q.need, cur: d === q.need });
  } else {
    for (let t = 1; t <= MAX_TIER; t++) for (const k of ['free', 'prem']) {
      const r = PASS[t]?.[k]; if (!r) continue;
      if ((passView === 'free' && k !== 'free') || (passView === 'premium' && k !== 'prem')) continue;
      out.push({ r, attr: `data-t="${t}" data-k="${k}"`, lvl: 'NIV. ' + t, tag: k === 'prem' ? 'PREMIUM' : 'GRATUIT', kind: k === 'prem' ? 'prem' : 'free', unlocked: S.level >= t && (k === 'free' || S.passOwned), sel: passSel && passSel.t === t && passSel.k === k, cur: S.level === t });
    }
  }
  return out;
}
let passPage = 0;
function passPageCount() { return Math.max(1, Math.ceil(passEntries().length / PASS_PAGE)); }
// page qui contient la case sélectionnée
function passPageOfSel() { const i = passEntries().findIndex((e) => e.sel); return i < 0 ? 0 : Math.floor(i / PASS_PAGE); }
function renderPassTrack() {
  if (!passSel) passSel = { t: 1, k: 'prem' };
  const tr = $('passTrack'), all = passEntries(), pages = Math.max(1, Math.ceil(all.length / PASS_PAGE));
  passPage = Math.max(0, Math.min(pages - 1, passPage));
  const list = all.slice(passPage * PASS_PAGE, passPage * PASS_PAGE + PASS_PAGE);
  // badge ✓ / cadenas, niveau et type ajoutés DANS la case (avant sa balise fermante)
  tr.innerHTML = list.map((e) => {
    const cls = `${e.kind} ${e.unlocked ? '' : 'locked'} ${e.sel ? 'sel' : ''} ${e.cur ? 'cur' : ''}`;
    const html = rewardHTML(e.r, cls, true).replace('class="reward', `${e.attr} class="reward`);
    const extra = (e.unlocked ? '<i class="check">✓</i>' : `<i class="lock">${LOCK_SVG}</i>`) + `<span class="pc-lvl">${e.lvl}</span>`;
    return html.slice(0, -6) + extra + '</div>';
  }).join('');
  tr.querySelectorAll('.reward').forEach((el) => el.onclick = () => {
    if (el.dataset.t) passSel = { t: +el.dataset.t, k: el.dataset.k };
    else if (el.dataset.b) passBSel = +el.dataset.b; else passQSel = +el.dataset.q;
    renderPass();
  });
  // pagination : PAGE x / n, points, flèches
  const got = (i) => all.slice(i * PASS_PAGE, i * PASS_PAGE + PASS_PAGE).every((e) => e.unlocked);
  $('ppLabel').textContent = `PAGE ${passPage + 1} / ${pages}`;
  $('ppDots').innerHTML = Array.from({ length: pages }, (_, i) => `<button class="${i === passPage ? 'on' : ''} ${got(i) ? 'done' : ''}" data-pg="${i}" aria-label="Page ${i + 1}"></button>`).join('');
  $('ppDots').querySelectorAll('button').forEach((b) => b.onclick = () => { passPage = +b.dataset.pg; renderPass(); });
  $('ptL').disabled = passPage === 0; $('ptR').disabled = passPage >= pages - 1;
}
function renderPass() {
  if (!passSel) passSel = { t: 1, k: 'prem' };
  const [title, sub] = PASS_TEXTS[passView];
  $('passTitle').textContent = title;
  $('passSub').innerHTML = sub;
  $('passStatus').innerHTML = passStatusHTML();
  renderPassTrack();
  // aperçu de la récompense sélectionnée
  const r = passRewardOf(), pp = $('passPreview');
  const tierTxt = passView === 'quete'
    ? `Débloqué après ${passQSel} défi${passQSel > 1 ? 's' : ''} terminé${passQSel > 1 ? 's' : ''}`
    : `Débloqué au niveau ${passView === 'bonus' ? passBSel : passSel.t}`;
  if (r.cat === 'eclats') pp.innerHTML = `<span class="pp-rar" style="background:#3fa9ff">MONNAIE</span><div class="pp-name">${r.amount} Éclats</div><div class="pp-type">Utilisables dans la boutique</div><div class="pp-tier">${tierTxt}</div>`;
  else { const it = itemOf(r.cat, r.id), RR = RARITIES[it.rarity]; pp.innerHTML = `<span class="pp-rar" style="background:${RR.color}">${RR.name.toUpperCase()}</span><div class="pp-name">${it.name}</div><div class="pp-type">${TYPE_NAME[r.cat]}</div><div class="pp-tier">${tierTxt}</div>`; }
  showStageItem(r);
  // conditions de la récompense sélectionnée (bandeaux comme sur l'écran de récompense)
  const lock = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M17 9V7A5 5 0 0 0 7 7v2H5v13h14V9zm-8 0V7a3 3 0 0 1 6 0v2z"/></svg>';
  const req = [];
  if (passView === 'quete') { if (S.doneCh.size < passQSel) req.push(`TERMINER ${passQSel} DÉFI${passQSel > 1 ? 'S' : ''}`); }
  else {
    const t = passView === 'bonus' ? passBSel : passSel.t, prem = passView !== 'bonus' && passSel.k === 'prem';
    if (prem && !S.passOwned) req.push('PASSE PREMIUM REQUIS');
    if (S.level < t) req.push('ATTEINDRE LE NIVEAU ' + t);
  }
  $('prReq').innerHTML = req.length ? req.map((x) => `<span class="req">${lock}${x}</span>`).join('') : '<span class="req ok">✓ RÉCOMPENSE OBTENUE</span>';
  // panneau droit : niveau et XP
  $('prLvl').textContent = S.level;
  $('prLvl2').textContent = 'NIVEAU ' + S.level;
  const need = xpNeeded(S.level);
  $('prXpFill').style.width = Math.min(100, S.xp / need * 100) + '%';
  $('prXpLeft').textContent = fmt(need - S.xp) + ' XP';
  $('prXpNext').textContent = `jusqu'au niveau ${S.level + 1}`;
  $('buyLevelBtn').disabled = S.level >= MAX_BONUS;
  const pb = $('passBuy');
  pb.classList.toggle('owned', S.passOwned);
  pb.querySelector('.pb-title').textContent = S.passOwned ? 'PASSE PREMIUM ACTIF' : 'PASSE PREMIUM';
  $('passBuyBtn').style.display = S.passOwned ? 'none' : '';
  renderPassHome();
  // accueil du passe : héros cadré en pied ; page de catégorie : cadrage serré
  const cat = $('passHome').style.display === 'none';
  document.body.classList.toggle('pass-cat', cat);
  if (curTab === 'pass') viewT = cat ? VIEWS.pass : VIEWS.passHome;
}
$('ptL').onclick = () => { passPage--; renderPass(); };
$('ptR').onclick = () => { passPage++; renderPass(); };
// Navigation : écran d'accueil du passe (héros, progression, catégories) puis
// une page dédiée par catégorie.
function openPassView(v) {
  passView = v;
  $('passHome').style.display = 'none';
  $('passContent').style.display = 'flex';
  passPage = passPageOfSel();
  // sans sélection dans cette vue : page du niveau actuel
  if (!passEntries().some((e) => e.sel)) { const i = passEntries().findIndex((e) => !e.unlocked); passPage = i < 0 ? 0 : Math.floor(i / PASS_PAGE); }
  renderPass();
}
document.querySelectorAll('#passHome [data-open-pass]').forEach((b) => b.onclick = () => openPassView(b.dataset.openPass));
// Vignettes des tenues sur les tuiles de catégorie (rendues une seule fois).
document.querySelectorAll('#passHome .bp-tile-art').forEach((art) => {
  art.innerHTML = art.dataset.skins.split(',').map((id) => `<img src="${thumb('skin', id, true)}" alt="${itemOf('skin', id).name}" title="${itemOf('skin', id).name}">`).join('');
});
$('passBack').onclick = () => {
  $('passContent').style.display = 'none';
  $('passHome').style.display = '';
  passSel = { t: 1, k: 'prem' }; passView = 'main';
  renderPass();
};
// Comptes de progression pour l'écran d'accueil du passe
function passCounts() {
  let free = 0, prem = 0, freeGot = 0, premGot = 0;
  for (let t = 1; t <= MAX_TIER; t++) {
    if (PASS[t]?.free) { free++; if (S.claimed.has(t + 'free')) freeGot++; }
    if (PASS[t]?.prem) { prem++; if (S.claimed.has(t + 'prem')) premGot++; }
  }
  let bonusGot = 0; for (let t = MAX_TIER + 1; t <= MAX_BONUS; t++) if (S.claimed.has('bonus' + t)) bonusGot++;
  let queteGot = 0; for (const q of PASS_QUETE) if (S.claimed.has('quete' + q.need)) queteGot++;
  const bonus = MAX_BONUS - MAX_TIER, quete = PASS_QUETE.length;
  // une « page » = 6 niveaux : 5 pages pour le passe, 2 pour le pass bonus
  const ends = []; for (let a = 1; a <= MAX_TIER; a += PASS_PAGE) ends.push(Math.min(MAX_TIER, a + PASS_PAGE - 1));
  for (let a = MAX_TIER + 1; a <= MAX_BONUS; a += PASS_PAGE) ends.push(Math.min(MAX_BONUS, a + PASS_PAGE - 1));
  const pages = ends.length, pagesDone = ends.filter((e) => S.level >= e).length;
  return { free, prem, freeGot, premGot, bonus, bonusGot, quete, queteGot, pages, pagesDone,
    total: free + prem + bonus + quete, got: freeGot + premGot + bonusGot + queteGot };
}
// Prochaine récompense encore verrouillée sur la piste principale puis bonus
function nextPassReward() {
  for (let t = S.level + 1; t <= MAX_BONUS; t++) {
    if (t > MAX_TIER) return { t, r: PASS_BONUS[t], k: 'bonus' };
    const P = PASS[t] || {};
    if (P.prem && S.passOwned) return { t, r: P.prem, k: 'prem' };
    if (P.free) return { t, r: P.free, k: 'free' };
    if (P.prem) return { t, r: P.prem, k: 'prem' };
  }
  return null;
}
function rewardName(r) { return r.cat === 'eclats' ? r.amount + ' Éclats' : itemOf(r.cat, r.id).name; }
function renderPassHome() {
  const c = passCounts(), ring = (el, f) => el.style.setProperty('--p', Math.round(Math.min(1, f) * 100));
  $('bpRew').textContent = `${c.got} / ${c.total}`; ring($('bpRingRew'), c.got / c.total);
  $('bpPages').textContent = `${c.pagesDone} / ${c.pages}`; ring($('bpRingPages'), c.pagesDone / c.pages);
  const need = xpNeeded(S.level), max = S.level >= MAX_BONUS;
  $('bpLvl').textContent = S.level; $('bpLvl2').textContent = S.level;
  $('bpNextLvl').textContent = max ? 'MAX' : '→ ' + (S.level + 1);
  $('bpXpLeft').textContent = max ? 'PASSE TERMINÉ' : fmt(need - S.xp) + ' XP';
  $('bpXpTo').textContent = max ? '' : `jusqu'au niveau ${S.level + 1}`;
  // barre segmentée : 10 segments de 1 000 XP
  const segs = 10, f = max ? segs : S.xp / need * segs;
  $('bpSeg').innerHTML = Array.from({ length: segs }, (_, i) => `<i style="--f:${Math.max(0, Math.min(1, f - i))}"></i>`).join('');
  $('bpBuyLvl').disabled = max;
  const pr = $('bpPremium');
  pr.classList.toggle('owned', S.passOwned);
  pr.innerHTML = S.passOwned ? '<b>PASSE PREMIUM ACTIF ✓</b><small>TOUTES LES RÉCOMPENSES PREMIUM SONT À TOI</small>' : '<b>PASSE PREMIUM</b><small><i class="coin"></i> 950 · TOUTES LES TENUES DES AGENTS</small>';
  const nx = nextPassReward(), up = $('bpUpNext');
  if (nx) {
    const locked = nx.k === 'prem' && !S.passOwned;
    up.innerHTML = `${rewardHTML(nx.r, 'bp-up-art')}<div><small>PROCHAINE RÉCOMPENSE</small><b>${rewardName(nx.r)}</b><span>Niveau ${nx.t}${locked ? ' · Premium' : nx.k === 'bonus' ? ' · Bonus' : ''}</span></div>`;
    up.onclick = () => { if (nx.k === 'bonus') { passBSel = nx.t; openPassView('bonus'); } else { passSel = { t: nx.t, k: nx.k }; openPassView('main'); } };
  } else { up.innerHTML = '<div><small>PASSE TERMINÉ</small><b>Toutes les récompenses sont débloquées !</b></div>'; up.onclick = null; }
  // héros affiché sur la scène : nom et palier
  const hr = PASS[passSel?.t || 1]?.[passSel?.k || 'prem'];
  if (hr && hr.cat !== 'eclats') { const it = itemOf(hr.cat, hr.id), RR = RARITIES[it.rarity]; $('bpHero').innerHTML = `<span style="background:${RR.color}">${RR.name.toUpperCase()}</span><b>${it.name}</b><small>Récompense du niveau ${passSel?.t || 1}</small>`; }
  const prog = { main: [c.freeGot + c.premGot, c.free + c.prem], free: [c.freeGot, c.free], premium: [c.premGot, c.prem], bonus: [c.bonusGot, c.bonus], quete: [c.queteGot, c.quete] };
  document.querySelectorAll('#bpTiles .bp-tile').forEach((t) => {
    const [g, n] = prog[t.dataset.openPass];
    const lock = (t.dataset.openPass === 'bonus' && S.level < MAX_TIER) || (t.dataset.openPass === 'premium' && !S.passOwned);
    t.classList.toggle('locked', lock); t.classList.toggle('done', g >= n);
    t.querySelector('.bp-tile-prog').innerHTML = `${lock ? LOCK_SVG : ''}${g} / ${n}`;
  });
}
// acheter un niveau : 150 Éclats, passe directement au niveau suivant
function buyLevel() {
  if (S.level >= MAX_BONUS) { toast('Toutes les récompenses du passe sont déjà débloquées'); return; }
  if (S.eclats < 150) { toast('Pas assez d’Éclats'); return; }
  S.eclats -= 150;
  const res = addXP(xpNeeded(S.level) - S.xp);
  updateTopbar(); renderPass();
  toast(`Niveau ${S.level} acheté${res.rewards.length ? ' · ' + res.rewards.length + ' récompense' + (res.rewards.length > 1 ? 's' : '') + ' obtenue' + (res.rewards.length > 1 ? 's' : '') : ''}`);
}
function buyPass() {
  if (S.passOwned) return;
  if (S.eclats < 950) { toast('Pas assez d’Éclats'); return; }
  S.eclats -= 950; S.passOwned = true;
  const got = unlockTiers();
  updateTopbar(); renderPass();
  toast(`Passe premium débloqué · ${got.length} récompense${got.length > 1 ? 's' : ''} obtenue${got.length > 1 ? 's' : ''}`);
}
$('buyLevelBtn').onclick = buyLevel;
$('bpBuyLvl').onclick = buyLevel;
$('passBuyBtn').onclick = buyPass;
$('bpPremium').onclick = buyPass;

// CHALLENGES (accueil) --------------------------------------------------------
function renderChallenges() { /* page défis supprimée : les 3 défis du jour restent sur l'accueil */ }

// CAREER : tableau de statistiques détaillées ---------------------------------
function renderCareer() {
  const C = S.career;
  const mins = Math.floor(C.time / 60);
  const timeTxt = mins >= 60 ? Math.floor(mins / 60) + ' h ' + String(mins % 60).padStart(2, '0') : mins + ' min';
  const perMatch = (v) => C.matches ? (Math.round(v / C.matches * 10) / 10).toLocaleString('fr-FR') : '—';
  const pct = (v) => C.matches ? Math.round(v / C.matches * 100) + ' %' : '—';
  const deaths = Math.max(0, C.matches - C.wins);
  $('crLvl').textContent = S.level; $('crName').textContent = S.name || 'PSEUDO ?'; $('crWins').textContent = C.wins;
  const put = (id, rows) => { const el = $(id); if (el) el.innerHTML = rows.map(([a, b]) => `<div class="stat"><span>${a}</span><b>${b}</b></div>`).join(''); };
  put('careerStats', [
    ['Parties jouées', C.matches], ['Victoires royales', C.wins], ['Taux de victoire', pct(C.wins)],
    ['Top 10', C.top10], ['Taux de Top 10', pct(C.top10)], ['Meilleur classement', C.best < 99 ? '#' + C.best : '—'],
    ['Temps de jeu', timeTxt], ['Niveau du passe', S.level],
  ]);
  put('careerCombat', [
    ['Éliminations', C.kills], ['Élim. par partie', perMatch(C.kills)], ['Ratio élim. / mort', deaths ? (Math.round(C.kills / deaths * 100) / 100).toLocaleString('fr-FR') : (C.kills ? '∞' : '—')],
    ['Dégâts infligés', fmt(C.damage)], ['Dégâts par partie', perMatch(C.damage)], ['Tirs à la tête', C.headshots],
  ]);
  put('careerLoot', [
    ['Coffres ouverts', C.chests], ['Largages ouverts', C.supply], ['Matériaux récoltés', fmt(C.harvested)], ['Constructions', C.builds],
  ]);
}

// LOCKER ---------------------------------------------------------------------
let lkCat = 'skin';
function renderLocker() {
  $('lkSlots').innerHTML = Object.keys(CATS).map((c) => {
    const id = S.loadout[c], r = rarityOf(c, id);
    return `<div class="lk-slot r-${r} ${c === lkCat ? 'on' : ''}" data-c="${c}"><img alt="" src="${thumb(c, id)}"><span>${CATS[c].name.toUpperCase()}</span></div>`;
  }).join('');
  $('lkSlots').querySelectorAll('.lk-slot').forEach((el) => el.onclick = () => { lkCat = el.dataset.c; renderLocker(); });
  $('lkTitle').textContent = CATS[lkCat].name.toUpperCase();
  const ids = Object.keys(CATS[lkCat].items);
  const ownedIds = ids.filter((id) => S.owned.has(lkCat + ':' + id));
  const lockedIds = ids.filter((id) => !S.owned.has(lkCat + ':' + id));
  $('lkCount').textContent = `${ownedIds.length} / ${ids.length} obtenus`;
  $('lkGrid').innerHTML = [...ownedIds, ...lockedIds].map((id) => {
    const k = lkCat + ':' + id, own = S.owned.has(k);
    return `<div class="lk-item r-${rarityOf(lkCat, id)} ${S.loadout[lkCat] === id ? 'eq' : ''} ${own ? '' : 'locked'}" data-id="${id}" title="${itemOf(lkCat, id).name}"><img alt="" src="${thumb(lkCat, id)}"></div>`;
  }).join('');
  $('lkGrid').querySelectorAll('.lk-item').forEach((el) => {
    el.onmouseenter = () => lockerDetail(el.dataset.id);
    el.onclick = () => {
      const id = el.dataset.id, k = lkCat + ':' + id;
      if (!S.owned.has(k)) { toast(PASS_ITEMS.has(k) ? 'Débloque cet objet dans le Passe de combat' : 'Disponible dans la boutique'); return; }
      S.loadout[lkCat] = id; S.fresh.delete(k);
      buildChar();
      previewMode = lkCat === 'pickaxe' ? 'pickaxe' : null;
      if (lkCat === 'emote') playEmote(id);
      if (lkCat === 'backpack') { charYaw = Math.PI * 0.8; }
      if (lkCat === 'glider') { showStageItem({ cat: 'glider', id }); setTimeout(() => { if (curTab === 'locker') resetStage(); }, 2500); }
      updateTopbar(); renderLocker();
    };
  });
  lockerDetail(S.loadout[lkCat]);
}
function lockerDetail(id) {
  const it = itemOf(lkCat, id), RR = RARITIES[it.rarity];
  const own = S.owned.has(lkCat + ':' + id);
  $('lkDetail').innerHTML = `<span class="pp-rar" style="background:${RR.color};color:${it.rarity === 'common' ? '#12123a' : '#fff'}">${RR.name.toUpperCase()}</span><div class="pp-name">${it.name}</div>`;
}

// SHOP -----------------------------------------------------------------------
function shopToday() {
  const rnd = seeded(hashStr(todayKey()));
  let pool = SHOP_POOL.slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  // nouveautés de la saison en tête de rotation tant qu'elles ne sont pas achetées
  pool = [...pool.filter((p) => NEW_ITEMS.has(p.cat + ':' + p.id) && !S.owned.has(p.cat + ':' + p.id)), ...pool.filter((p) => !NEW_ITEMS.has(p.cat + ':' + p.id) || S.owned.has(p.cat + ':' + p.id))];
  const skins = pool.filter((p) => p.cat === 'skin');
  const featured = skins.slice(0, 3).map((p) => ({ ...p, featured: true }));
  // la boutique propose chaque jour au moins deux objets de chaque catégorie :
  // tenues, sacs à dos, pioches, planeurs et emotes
  const used = new Set(featured.map((f) => f.cat + ':' + f.id));
  const daily = [];
  for (const cat of ['skin', 'backpack', 'pickaxe', 'glider', 'emote']) {
    for (const p of pool) {
      if (daily.filter((d) => d.cat === cat).length >= 2) break;
      if (p.cat === cat && !used.has(p.cat + ':' + p.id)) { daily.push(p); used.add(p.cat + ':' + p.id); }
    }
  }
  for (const p of pool) { if (daily.length >= 14) break; if (!used.has(p.cat + ':' + p.id)) { daily.push(p); used.add(p.cat + ':' + p.id); } }
  return { featured, daily };
}
function shopCard(p) {
  const it = itemOf(p.cat, p.id), own = S.owned.has(p.cat + ':' + p.id), RR = RARITIES[it.rarity];
  return `<div class="sitem r-${it.rarity}" style="--rc:${RR.color}" data-c="${p.cat}" data-id="${p.id}" data-p="${p.price}"><img alt="" src="${thumb(p.cat, p.id)}">${own ? '<span class="si-owned">POSSÉDÉ</span>' : NEW_ITEMS.has(p.cat + ':' + p.id) ? '<span class="si-new">NOUVEAU</span>' : ''}<div class="si-bottom"><div class="si-name">${it.name}</div><div class="si-price"><i class="coin"></i><span>${fmt(p.price)}</span></div></div></div>`;
}
function renderShop() {
  const { featured, daily } = shopToday();
  $('shopFeatured').innerHTML = featured.map(shopCard).join('');
  $('shopDaily').innerHTML = daily.map(shopCard).join('');
  document.querySelectorAll('.sitem').forEach((el) => el.onclick = () => openBuy(el.dataset.c, el.dataset.id, +el.dataset.p));
}
// cadeau 6 h : claim directement depuis la bannière d'accueil
$('homeGift').onclick = () => {
  if (!giftReady()) return;
  giftAt = Date.now(); try { localStorage.setItem(GIFT_AT, String(giftAt)); } catch (e) {}
  S.eclats += 300; updateTopbar(); updateGiftBanner(); toast('+300 Éclats');
};
let buying = null;
function openBuy(cat, id, price) {
  buying = { cat, id, price };
  const it = itemOf(cat, id), own = S.owned.has(cat + ':' + id);
  $('bmArt').className = 'bm-art r-' + it.rarity;
  $('bmArt').innerHTML = `<img alt="" src="${thumb(cat, id, true)}">`;
  rarBadge($('bmRar'), it.rarity);
  $('bmName').textContent = it.name; $('bmType').textContent = TYPE_NAME[cat];
  $('bmDesc').textContent = it.desc || 'Objet cosmétique : ne donne aucun avantage en jeu.';
  const b = $('bmBuy'); b.disabled = own;
  b.innerHTML = own ? 'POSSÉDÉ' : `ACHETER <i class="coin"></i> ${fmt(price)}`;
  $('bmMsg').textContent = '';
  $('buyModal').classList.remove('hidden');
}
$('bmClose').onclick = () => $('buyModal').classList.add('hidden');
$('buyModal').onclick = (e) => { if (e.target.id === 'buyModal') $('buyModal').classList.add('hidden'); };
$('bmBuy').onclick = () => {
  if (!buying) return;
  const k = buying.cat + ':' + buying.id; if (S.owned.has(k)) return;
  if (S.eclats < buying.price) { $('bmMsg').textContent = `Il te manque ${fmt(buying.price - S.eclats)} Éclats. Joue des parties et monte de niveau pour en gagner.`; return; }
  S.eclats -= buying.price; grantItem(buying.cat, buying.id);
  updateTopbar(); $('buyModal').classList.add('hidden'); renderShop();
  toast(`${itemOf(buying.cat, buying.id).name} ajouté à ton casier`);
};

// SETTINGS -------------------------------------------------------------------
function saveName() { S.name = $('setName').value.trim().slice(0, 16); try { localStorage.setItem(NAME_KEY, S.name); } catch (e) {} updateTopbar(); }
$('settingsBtn').onclick = () => {
  $('setName').value = S.name; $('setDiff').value = S.diff; $('settingsModal').classList.remove('hidden');
  settingsForm($('setForm'), S.settings, (st) => { S.sens = st.sens; setVolumes(st.volume, st.music); });
};
$('setName').addEventListener('input', saveName);
$('setSave').onclick = () => { saveName(); S.diff = $('setDiff').value; S.sens = S.settings.sens; saveSettings(S.settings); $('settingsModal').classList.add('hidden'); updateTopbar(); };
setVolumes(S.settings.volume, S.settings.music); S.sens = S.settings.sens;

// ---------------------------------------------------------------------------
// Game modes and party (coéquipiers IA selon le mode choisi : SOLO / DUO / ESCOUADE)
// ---------------------------------------------------------------------------
const MODES = { solo: { name: 'SOLO', size: 1, desc: 'Chacun pour soi' }, duo: { name: 'DUO', size: 2, desc: '1 coéquipier' }, escouade: { name: 'ESCOUADE', size: 4, desc: '3 coéquipiers' } };
const AI_MATES = ['Bot Écho', 'Bot Nova', 'Bot Pixel'];
function partySize() { return MODES[S.mode].size; }
function matesList() { const n = partySize() - 1, out = []; for (let i = 0; i < n; i++) out.push({ name: AI_MATES[i], friend: false }); return out; }
function renderParty() {
  const mates = matesList(), pos = ['s1', 's2', 's3'];
  let html = '';
  for (let i = 0; i < 3; i++) {
    const m = mates[i];
    if (m) html += `<div class="slot member ${pos[i]}"><div class="sl-fig ${m.friend ? 'fr' : 'ai'}"></div><b>${m.name}</b><em>${m.friend ? 'AMI · PRÊT' : 'COÉQUIPIER IA'}</em></div>`;
  }
  $('party').innerHTML = html;
  $('modeName').textContent = MODES[S.mode].name;
  $('playersLabel').textContent = S.players;
}
function renderModePick() {
  $('mpModes').innerHTML = Object.entries(MODES).map(([k, m]) => `<button class="mp-opt ${S.mode === k ? 'on' : ''}" data-m="${k}"><b>${m.name}</b><span>${m.desc}</span></button>`).join('');
  $('mpPlayers').innerHTML = [50, 100].map((n) => `<button class="mp-opt ${S.players === n ? 'on' : ''}" data-p="${n}"><b>${n}</b></button>`).join('');
  $('mpDiff').innerHTML = [['facile', 'Facile'], ['normal', 'Normal'], ['difficile', 'Difficile']].map(([k, n]) => `<button class="mp-opt ${S.diff === k ? 'on' : ''}" data-d="${k}"><b>${n}</b></button>`).join('');
  document.querySelectorAll('#modeModal .mp-opt').forEach((b) => b.onclick = () => {
    if (b.dataset.m) { S.mode = b.dataset.m; }
    if (b.dataset.p) S.players = +b.dataset.p;
    if (b.dataset.d) S.diff = b.dataset.d;
    renderModePick();
  });
}
$('diffBtn').onclick = () => { renderModePick(); $('modeModal').classList.remove('hidden'); };
$('modeCard').onclick = (e) => { if (e.target.id !== 'diffBtn') $('diffBtn').onclick(); };
$('mpOk').onclick = () => { $('modeModal').classList.add('hidden'); updateTopbar(); renderParty(); toast(`${MODES[S.mode].name} · ${S.players} joueurs · bots ${$('diffLabel').textContent}`); };
// lobby music starts with the first interaction (browser autoplay rules)
let audioOn = false;
window.addEventListener('pointerdown', () => { if (audioOn) return; audioOn = true; initAudio(); setVolumes(S.settings.volume, S.settings.music); if (!inMatch) playMusic('lobby'); }, { capture: true });
// sons d'interface : survol et clic des boutons, onglets et cartes du casier
let lastHover = null, hoverT = 0;
const UI_SEL = 'button, .tab, .cos-item, .item, [role="button"], .card, .mode-card, select';
document.addEventListener('pointerover', (e) => {
  if (!audioOn || inMatch) return; const el = e.target.closest && e.target.closest(UI_SEL); if (!el || el === lastHover) return;
  lastHover = el; const now = performance.now(); if (now - hoverT < 45) return; hoverT = now; sfx('uihover', 0.5);
});
document.addEventListener('click', (e) => { if (!audioOn || inMatch) return; const el = e.target.closest && e.target.closest(UI_SEL); if (el) sfx('uiclick', 0.6); }, true);
renderParty();
$('settingsModal').onclick = (e) => { if (e.target.id === 'settingsModal') $('settingsModal').classList.add('hidden'); };

// ---------------------------------------------------------------------------
// Match flow
// ---------------------------------------------------------------------------
const TIPS = [
  'Frappe le <b>cercle bleu</b> avec ta pioche pour récolter deux fois plus vite.',
  'Les <b>largages</b> tombent pendant la tempête : ils contiennent des armes épiques ou légendaires.',
  'Accroupis-toi avec <b>F</b> pour tirer plus précisément.',
  'Sprinte avec <b>Maj</b>, mais tu ne peux pas tirer en sprintant.',
  'Appuie sur <b>B</b> pour lancer ton emote en pleine partie.',
  'Construis une rampe (<b>C</b>) pour prendre l’avantage de la hauteur.',
  'Un indicateur rouge autour du viseur montre d’où viennent les tirs.',
];
let mmTimer = 0, inMatch = false, mmTimeout = 0;
function bindPlay() {
  $('playBtn').onclick = async () => {
    if (window.StormLandscape?.blocked) {
      // Portrait : on ne demande pas une rotation manuelle — on passe le jeu en
      // plein écran paysage directement (Android/Chrome). Si le navigateur ne
      // peut pas verrouiller l'orientation, la consigne reste affichée.
      await window.StormLandscape?.enter();
      if (window.StormLandscape.blocked) return;
    }
    if (inMatch) { cancelMM2(); toast('Recherche annulée'); return; }
    if (!S.name) { // pas de pseudo par défaut : on en demande un avant de jouer
      $('setName').value = ''; $('setDiff').value = S.diff; $('settingsModal').classList.remove('hidden');
      settingsForm($('setForm'), S.settings, (st) => { S.sens = st.sens; setVolumes(st.volume, st.music); });
      $('setName').focus(); toast('Choisis un pseudo pour lancer une partie');
      return;
    }
    void window.StormLandscape?.enter();
    inMatch = true; if (lockMod && lockMod.onPlay) lockMod.onPlay();
    $('playBtn').querySelector('span').textContent = 'ANNULE'; $('matchmaking').classList.remove('hidden');
    let t = 0; $('mmTime').textContent = '0:00';
    mmTimer = setInterval(() => { t++; const mm = Math.floor(t / 60), ss = t % 60; $('mmTime').textContent = mm + ':' + String(ss).padStart(2, '0'); }, 1000);
    mmTimeout = setTimeout(() => { if (inMatch) launchMatch(); }, 900);
  };
}
function cancelMM2() { clearInterval(mmTimer); clearTimeout(mmTimeout); inMatch = false; $('matchmaking').classList.add('hidden'); $('playBtn').querySelector('span').textContent = 'JOUER'; }
bindPlay();

function launchMatch() {
  $('matchmaking').classList.add('hidden');
  const ls = $('loadScreen'); ls.classList.remove('hidden');
  $('lsArt').innerHTML = `<div class="ls-logo">STORM<b>DROP</b></div><div class="ls-season">SAISON 2 · TOP SECRET</div>`;
  $('lsTip').innerHTML = 'Astuce : ' + TIPS[Math.floor(Math.random() * TIPS.length)];
  let p = 0; $('lsFill').style.width = '0%';
  const iv = setInterval(() => { p = Math.min(90, p + 7 + Math.random() * 10); $('lsFill').style.width = p + '%'; }, 120);
  running = false;
  const fr = document.createElement('iframe');
  fr.id = 'matchFrame';
  const loadout = { ...S.loadout, name: S.name, sens: S.settings.sens, diff: S.diff, mode: S.mode, players: S.players, settings: S.settings, mateNames: matesList().map((m) => m.name) };
  stopMusic();
  fr.src = 'game.html#' + encodeURIComponent(JSON.stringify(loadout));
  fr.style.visibility = 'hidden';
  fr.onload = () => {
    setTimeout(() => {
      clearInterval(iv); $('lsFill').style.width = '100%';
      setTimeout(() => { fr.style.visibility = 'visible'; ls.classList.add('hidden'); try { fr.contentWindow.focus(); } catch (e) {} fr.focus(); }, 350);
    }, 900);
  };
  if (lockMod && lockMod.prepareFrame) lockMod.prepareFrame(fr);
  document.body.appendChild(fr);
}
let lockMod = null;
import('./lock.js').then((m) => { lockMod = m; }).catch(() => {});

// Résultat de partie envoyé par la fenêtre du match. Sécurité : on n'accepte QUE notre propre match
// (même site + vraie fenêtre du match), et on ne garde que des nombres (jamais de HTML venu d'ailleurs).
const num = (v, max) => { v = Number(v); return Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : 0; };
const escTxt = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function cleanResult(r) {
  const st = (r.stats && typeof r.stats === 'object') ? r.stats : {}, stats = {};
  for (const k of ['damage', 'chests', 'supply', 'harvested', 'builds', 'headshots']) stats[k] = num(st[k], 1e7);
  const xpLog = {};
  if (r.xpLog && typeof r.xpLog === 'object') for (const [k, v] of Object.entries(r.xpLog).slice(0, 40)) xpLog[escTxt(String(k).slice(0, 60))] = num(v, 1e6);
  return { type: 'stormdrop-result', action: r.action === 'replay' ? 'replay' : 'lobby', won: r.won === true, placement: Math.max(1, num(r.placement, 100)) || 30,
    kills: num(r.kills, 1000), time: num(r.time, 36000), xp: num(r.xp, 1e6), xpLog, stats };
}
window.addEventListener('message', (e) => {
  const fr = $('matchFrame');
  if (!fr || e.source !== fr.contentWindow || e.origin !== location.origin) return;
  if (!e.data || e.data.type !== 'stormdrop-result') return;
  const d = cleanResult(e.data);
  fr.remove();
  inMatch = false; cancelMM2(); if (audioOn) playMusic('lobby');
  running = true; lastT = performance.now(); requestAnimationFrame(loop);
  const summary = applyResult(d);
  if (d.action === 'replay') { toast(`+${fmt(summary.total)} XP · niveau ${S.level}`); setTimeout(() => { inMatch = true; launchMatch(); }, 400); }
  else showResult(d, summary);
});

function applyResult(d) {
  const st = d.stats || {};
  const placement = d.placement || 30;
  const C = S.career;
  C.matches++; if (d.won) C.wins++; C.kills += d.kills || 0; if (placement <= 10) C.top10++; C.damage += st.damage || 0; C.time += d.time || 0; C.best = Math.min(C.best, placement);
  C.chests += st.chests || 0; C.supply += st.supply || 0; C.harvested += st.harvested || 0; C.builds += st.builds || 0; C.headshots += st.headshots || 0;
  const inc = { chests: st.chests || 0, kills: d.kills || 0, harvested: st.harvested || 0, damage: st.damage || 0, builds: st.builds || 0, top10: placement <= 10 ? 1 : 0, wins: d.won ? 1 : 0, supply: st.supply || 0, headshots: st.headshots || 0, minutes: Math.floor((d.time || 0) / 60) };
  const lines = Object.entries(d.xpLog || {}).map(([k, v]) => [k, v]);
  let chXP = 0; const doneNow = [];
  for (const c of [...DAILY, ...WEEKLY]) {
    if (S.doneCh.has(c.id)) continue;
    S.prog[c.id] += inc[c.stat] || 0;
    if (S.prog[c.id] >= c.goal) { S.doneCh.add(c.id); chXP += c.xp; doneNow.push(c); }
  }
  for (const c of doneNow) lines.push(['Défi : ' + c.name, c.xp]);
  const matchXP = d.xp || 0;
  const startLevel = S.level, startXP = S.xp;
  const res = addXP(matchXP + chXP);
  S.last = { won: d.won, placement, kills: d.kills || 0, xp: matchXP + chXP };
  updateTopbar();
  return { lines, total: matchXP + chXP, startLevel, startXP, rewards: res.rewards, levels: res.levels, inc };
}
function showResult(d, sm) {
  const pl = d.won ? 1 : d.placement;
  $('rsPlace').textContent = '#' + pl; $('rsPlace').classList.toggle('lose', !d.won);
  $('rsTitle').textContent = d.won ? 'VICTOIRE ROYALE' : pl <= 10 ? `TOP ${pl} — BIEN JOUÉ` : 'ÉLIMINÉ';
  const m = Math.floor((d.time || 0) / 60), s = (d.time || 0) % 60, st = d.stats || {};
  $('rsStats').innerHTML = [['Éliminations', d.kills || 0], ['Temps survécu', `${m}:${String(s).padStart(2, '0')}`], ['Dégâts infligés', fmt(st.damage || 0)], ['Coffres ouverts', st.chests || 0]].map(([a,b]) => `<div class="stat"><span>${a}</span><b>${b}</b></div>`).join('');
  $('rsXpList').innerHTML = sm.lines.map(([k, v], i) => `<div style="animation-delay:${i * 0.08}s"><span>${k}</span><b>+${fmt(v)}</b></div>`).join('');
  $('rsXpTotal').textContent = '+' + fmt(sm.total) + ' XP';
  // animated level bar
  let lvl = sm.startLevel, xp = sm.startXP, remaining = sm.total;
  $('rsLvl').textContent = lvl; $('rsFill').style.transition = 'none'; $('rsFill').style.width = (xp / xpNeeded(lvl) * 100) + '%';
  const stepAnim = () => {
    if (remaining <= 0) return;
    const need = xpNeeded(lvl) - xp, take = Math.min(need, remaining);
    remaining -= take; xp += take;
    $('rsFill').style.transition = 'width .6s ease'; $('rsFill').style.width = (xp / xpNeeded(lvl) * 100) + '%';
    setTimeout(() => {
      if (xp >= xpNeeded(lvl)) { lvl++; xp = 0; $('rsLvl').textContent = lvl; $('rsFill').style.transition = 'none'; $('rsFill').style.width = '0%'; }
      setTimeout(stepAnim, 60);
    }, 650);
  };
  setTimeout(stepAnim, 500);
  $('rsRewards').innerHTML = sm.rewards.length ? sm.rewards.map((r) => rewardHTML(r)).join('') : '';
  $('resultModal').classList.remove('hidden');
}
$('rsContinue').onclick = () => { $('resultModal').classList.add('hidden'); setTab(curTab); };

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
const tickClocks = () => { const t = untilMidnight(); $('shopTimer').textContent = t; $('dailyReset').textContent = t; const d2 = $('dailyReset2'); if (d2) d2.textContent = 'Réinitialisation dans ' + t; updateGiftBanner(); };
setInterval(tickClocks, 1000);
tickClocks();
buildChar(); updateTopbar(); renderHome();
requestAnimationFrame(loop);
// pre-render thumbnails in the background so tabs open instantly
(() => { const q = []; for (const c in CATS) for (const id in CATS[c].items) q.push([c, id]); const tick = () => { for (let i = 0; i < 3 && q.length; i++) { const [c, id] = q.shift(); thumb(c, id); } if (q.length) setTimeout(tick, 30); }; tick(); })();
window.__lobby = { setYaw: (a) => { charYaw = a; spinV = 0; }, S, setTab, addXP, applyResult, showResult, launchMatch, xpNeeded, shopToday, DEFAULT_LOADOUT, renderModePick };

// ---------------------------------------------------------------------------
// Installable app (PWA): offline cache + install button
// ---------------------------------------------------------------------------
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}
let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; $('installBtn').classList.remove('hidden'); });
window.addEventListener('appinstalled', () => { $('installBtn').classList.add('hidden'); toast('STORMDROP est installé : lance-le depuis ton bureau'); });
$('installBtn').onclick = async () => { if (!installEvt) return; installEvt.prompt(); const r = await installEvt.userChoice; installEvt = null; if (r.outcome === 'accepted') $('installBtn').classList.add('hidden'); };

// Parallax of the lobby art with the mouse
{
  const bgImg = document.getElementById('bgImg');
  document.body.dataset.tab = document.body.dataset.tab || 'home';
  window.addEventListener('pointermove', (e) => {
    if (!bgImg || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
    bgImg.style.setProperty('--px', (-nx * 22).toFixed(1) + 'px'); bgImg.style.setProperty('--py', (-ny * 14).toFixed(1) + 'px');
  });
}
