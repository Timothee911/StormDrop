import * as THREE from 'three';
import { terrainH, POIS, ISLAND_R, OVAL_X, OVAL_Z, WORLD_R, CELL, mulberry32, fbm, vnoise, coastR, inPOI, biomeW, biomeAt, BIOME_NAMES, GROTTO, inGrotto, grottoCamCeil, grottoCamFloor, AGENCY_BASE, AGENCY_K, inAgencyBasement, RIVER, FALLS, CAVE, riverNear, riverSurfAt, terrainHNoCave, caveAt, terrainMeshH, SLOPE_MAX, SLOPE_MOUNT, mountainW, slopeLimit, MASSIF_RAMP } from './world.js';
import { initAudio, sfx, setVolumes, playMusic, stopMusic, setWind, setOcean, setFalls, audioInfo } from './audio.js';
import { loadSettings, saveSettings, settingsForm, keyLabel } from './settings.js';
import { createOutline } from './outline.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createGrass, GRASS_GLSL } from './grass.js';
import { surfaceNets, sdBox, rockNoise, rockBlob } from './caverock.js';
import { createMissions } from './missions.js';
import { M, S, houseMaterial, glassMaterial, prism, tileRows, gableParts, archPoly, awningGeo } from './housemat.js';
import { createFlora, scatterPlants, TREE_INFO, MEUBLE_SIZE } from './flora.js';
import { createFX } from './fx.js';
import { createPlay, THROWS, DODGE_T, DODGE_CD } from './play.js';
import { buildGun, SHARED_WEAPON_GEOS } from './weapons.js';
import { SKINS, BACKPACKS, PICKAXES, GLIDERS, EMOTES, DEFAULT_LOADOUT, makeCharMesh as makeCharMeshCos, makePickaxe, poseEmote, relaxJoints, ARM, animFace, SHADOW_OUTFITS, SHADOW_OUTFIT_IDS } from './cosmetics.js';

// =====================================================================
// Constants & data
// =====================================================================
const RAR = [
  { name: 'Commun', color: 0xb5b9c2, css: '#c9ccd4', mult: 1.0, reload: 1.0, spread: 1.0, mag: 1.0, recoil: 1.0 },
  { name: 'Peu commun', color: 0x4fd04f, css: '#5fe35f', mult: 1.06, reload: 0.94, spread: 0.94, mag: 1.0, recoil: 0.95 },
  { name: 'Rare', color: 0x36a3ff, css: '#4cb2ff', mult: 1.12, reload: 0.88, spread: 0.88, mag: 1.0, recoil: 0.88 },
  { name: 'Épique', color: 0xb558ff, css: '#c27bff', mult: 1.19, reload: 0.82, spread: 0.8, mag: 1.2, recoil: 0.8 },
  { name: 'Légendaire', color: 0xffae2b, css: '#ffbb47', mult: 1.26, reload: 0.76, spread: 0.72, mag: 1.2, recoil: 0.72 },
  { name: 'Mythique', color: 0xffd23f, css: '#ffd23f', mult: 1.4, reload: 0.66, spread: 0.62, mag: 1.0, recoil: 0.6 },
];
const WEAPONS = {
  pickaxe: { name: 'Pioche', melee: true, dmg: 20, rate: 1.8, range: 3.4 },
 ar: { equip: 0.45, kick: 0.016, kickX: 0.006, name: "Fusil d'assaut", ammo: 'medium', mag: 30, dmg: 30, rate: 5.5, spread: 0.03, ads: 0.008, bloom: 0.006, range: 260, reload: 2.3, pellets: 1, fall: [50, 160, 0.65], sfx: 'ar' },
  smg: { equip: 0.3, kick: 0.009, kickX: 0.007, name: 'Mitraillette', ammo: 'light', mag: 30, dmg: 17, rate: 11, spread: 0.045, ads: 0.028, bloom: 0.003, range: 130, reload: 2.0, pellets: 1, fall: [20, 80, 0.6], sfx: 'smg' },
  shotgun: { equip: 0.55, kick: 0.07, kickX: 0.01, name: 'Fusil à pompe', ammo: 'shells', mag: 5, dmg: 10, rate: 1.0, spread: 0.075, ads: 0.06, bloom: 0, range: 55, reload: 4.0, pellets: 10, fall: [7, 30, 0.3], sfx: 'shotgun' },
  sniper: { equip: 0.8, kick: 0.09, kickX: 0.004, name: 'Fusil de précision', ammo: 'heavy', mag: 1, dmg: 105, rate: 0.45, spread: 0.09, ads: 0, bloom: 0, range: 600, reload: 2.6, pellets: 1, head: 2.5, scope: true, fall: [999, 1000, 1], sfx: 'sniper' },
  // Armes mythiques des boss (Chapitre 2 Saison 2)
  drum: { equip: 0.4, kick: 0.011, kickX: 0.006, name: 'Mitrailleuse de Midas', ammo: 'light', mag: 90, dmg: 22, rate: 9, spread: 0.036, ads: 0.02, bloom: 0.0035, range: 170, reload: 3.0, pellets: 1, fall: [20, 90, 0.6], sfx: 'smg', mythic: true },
  minigun: { equip: 0.5, kick: 0.008, kickX: 0.006, name: 'Minigun de Brutus', ammo: 'light', mag: 250, dmg: 17, rate: 12, spread: 0.05, ads: 0.03, bloom: 0.003, range: 150, reload: 4.2, pellets: 1, fall: [20, 90, 0.6], sfx: 'smg', mythic: true },
  scar: { equip: 0.4, kick: 0.014, kickX: 0.005, name: 'AR de Skye', ammo: 'medium', mag: 30, dmg: 34, rate: 6, spread: 0.024, ads: 0.006, bloom: 0.005, range: 280, reload: 2.1, pellets: 1, fall: [50, 160, 0.65], sfx: 'ar', mythic: true },
  heavyar: { equip: 0.5, kick: 0.016, kickX: 0.006, name: 'AR Lourd Peow Peow', ammo: 'medium', mag: 40, dmg: 36, rate: 5, spread: 0.028, ads: 0.008, bloom: 0.006, range: 300, reload: 2.5, pellets: 1, fall: [50, 170, 0.7], sfx: 'ar', mythic: true },
  boombow: { equip: 0.5, kick: 0.05, kickX: 0.004, name: 'Arc Ka-Boom', ammo: 'shells', mag: 1, dmg: 15, rate: 0.8, spread: 0.02, ads: 0, bloom: 0, range: 220, reload: 1.8, pellets: 1, aoe: 5, aoeDmg: 60, fall: [999, 1000, 1], sfx: 'shotgun', mythic: true },
  grapple: { equip: 0.3, kick: 0.004, kickX: 0.002, name: 'Grappin de Skye', ammo: 'medium', mag: 10, dmg: 0, rate: 1.1, spread: 0, ads: 0, bloom: 0, range: 65, reload: 2.0, pellets: 1, grapple: true, fall: [999, 1000, 1], sfx: 'smg', mythic: true },
};
const CONSUM = {
  bandage: { name: 'Bandages', dur: 3.0, hp: 15, maxHp: 75, stack: 15, give: 5 },
  medkit: { name: 'Trousse de soins', dur: 6.0, hp: 100, maxHp: 100, stack: 3, give: 1 },
  shieldS: { name: 'Petite potion', dur: 2.0, sh: 25, maxSh: 50, stack: 6, give: 3 },
  shieldL: { name: 'Potion bouclier', dur: 5.0, sh: 50, maxSh: 100, stack: 3, give: 1 },
  // objets à lancer (play.js) : maintenir pour viser, relâcher pour lancer
  frag: { name: 'Grenade', throw: true, stack: 6, give: 3 },
  choc: { name: 'Onde de choc', throw: true, stack: 4, give: 2 },
  fumi: { name: 'Fumigène', throw: true, stack: 4, give: 2 },
};
const AMMO_NAMES = { light: 'Munitions légères', medium: 'Munitions moyennes', shells: 'Cartouches', heavy: 'Munitions lourdes' };
const MAT_HP = { wood: 150, stone: 260, metal: 380 };
const MAT_ORDER = ['wood', 'stone', 'metal'];
const BUILD_COST = 5;
const BUILD_TIME = { wood: 1.0, stone: 2.2, metal: 3.6 }; // seconds to fully reinforce
const START_HP = { wood: 0.33, stone: 0.25, metal: 0.18 };
const GRAV = 30, JUMP_V = 10.2, RUN = 7.6;
const CH_R = 0.42, CH_H = 1.85, STEP = 0.6;
let BOT_COUNT = 29;
const BOT_DMG = 0.28;
const BOT_NAMES_X = ['Zorro', 'Crêpe', 'Pistache', 'Nuage', 'Biscotte', 'Flan', 'Gaufre', 'Merlin', 'Praline', 'Cactus', 'Pingouin', 'Tornade', 'Écureuil', 'Kiwi', 'Mango', 'Comète', 'Fennec', 'Loutre', 'Galette', 'Orage'];
const BOT_NAMES = ['Zéphyr', 'LaCrevette', 'Bastien_77', 'Croissant2Feu', 'NinjaDuDimanche', 'Mamie_Sniper', 'Kévin_TTV', 'Baguette', 'Raclette', 'ToxicTom', 'Luna', 'PixelPaul', 'Gégé', 'Sniperella', 'Choucroute', 'Mistral', 'Tartiflette', 'Chouquette', 'Le_Boss', 'Yasmine', 'Brioche', 'Hugo_Build', 'Noa', 'Flambeur', 'Cassoulet', 'Sardine', 'Léon', 'Ratatouille', 'Inès_GG', 'Patate', 'Moustache'];

let LOAD = { ...DEFAULT_LOADOUT, name: 'Joueur' };
// Réglages de la partie passés par le lobby dans l'adresse. Sécurité : seulement si on est bien lancé par NOTRE lobby
// (cadre du même site), et tout texte est nettoyé (pas de < > " ' ` &), pour qu'un lien piégé ne puisse pas injecter de code.
const sameSiteParent = (() => { try { return window.parent !== window && window.parent.location.origin === location.origin; } catch (e) { return false; } })();
const cleanLoad = (v, depth = 0) => depth > 4 ? null : typeof v === 'string' ? v.replace(/[<>"'`&]/g, '').slice(0, 200)
  : Array.isArray(v) ? v.slice(0, 50).map((x) => cleanLoad(x, depth + 1))
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).slice(0, 80).filter(([k]) => k !== '__proto__' && k !== 'constructor' && k !== 'prototype').map(([k, x]) => [k, cleanLoad(x, depth + 1)]))
  : (typeof v === 'number' && !Number.isFinite(v)) ? 0 : v;
try { const h = sameSiteParent ? decodeURIComponent(location.hash.slice(1)) : ''; if (h) Object.assign(LOAD, cleanLoad(JSON.parse(h))); } catch (e) {}
const SET = loadSettings();
if (LOAD.settings) { const b = { ...SET.binds, ...(LOAD.settings.binds || {}) }; Object.assign(SET, LOAD.settings); SET.binds = b; }
const BIND = SET.binds;
const TEAM_SIZE = { solo: 1, duo: 2, escouade: 4 }[LOAD.mode || 'solo'] || 1;
const PLAYER_TOTAL = [50, 100].includes(+LOAD.players) ? +LOAD.players : 50;
BOT_COUNT = PLAYER_TOTAL - 1;
setVolumes(SET.volume, SET.music);
const IN_FRAME = window.parent !== window;
const DIFF = { facile: { dmg: 0.5, aim: 0.55, react: 1.6 }, normal: { dmg: 0.72, aim: 0.72, react: 1.35 }, difficile: { dmg: 0.95, aim: 0.9, react: 1.1 } }[LOAD.diff || 'normal'] || { dmg: 0.72, aim: 0.72, react: 1.35 };
// MENACE PROGRESSIVE : au fil de la partie (phases de tempête, joueurs
// éliminés), les adversaires visent mieux, réagissent plus vite et frappent un
// peu plus fort — et les missions rapportent davantage. Niveaux 0 à 3.
const THR = { lvl: 0, aim: 1, react: 1, dmg: 1, xp: 1, acc: 0 };
const stats = { chests: 0, builds: 0, damage: 0, harvested: 0, headshots: 0, supply: 0 };
let matchXP = 0; const xpLog = {}; let xpFinal = false, wonMatch = false;
function addXP(label, n, quiet) { n = Math.round(n); if (n <= 0) return; matchXP += n; xpLog[label] = (xpLog[label] || 0) + n; if (!quiet) xpPop(label, n); }
function xpPop(label, n) {
  const f = document.getElementById('xpFeed'); if (!f) return;
  const d = document.createElement('div'); d.className = 'xp'; d.innerHTML = `${label} <b>+${n} XP</b>`;
  f.prepend(d); while (f.children.length > 4) f.lastChild.remove(); setTimeout(() => d.remove(), 2400);
}
const R = mulberry32((Date.now() & 0xffff) ^ 20261005);
const rand = (a = 1, b) => (b === undefined ? R() * a : a + R() * (b - a));
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(R() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const MR = Math.random;

// =====================================================================
// Renderer / scene
// =====================================================================
const canvas = document.getElementById('game');
// the outline pass resolves its own anti-aliased target, so canvas MSAA would be wasted work
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !SET.outline, powerPreference: 'high-performance' });
const LOWQ = /lowq/.test(location.search) || SET.quality === 'basse';
const HIGHQ = SET.quality === 'haute' && !LOWQ;
// puce graphique intégrée ou mobile : moins d'anticrénelage, résolution plafonnée
const GPU_NAME = (() => { try { const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) { return ''; } })();
const SOFT_GPU = /swiftshader|basic render|llvmpipe/i.test(GPU_NAME), WEAK_GPU = SOFT_GPU || /intel|uhd|iris|mali|adreno|powervr/i.test(GPU_NAME) && !/arc/i.test(GPU_NAME);
// RÉSOLUTION ADAPTATIVE : si le jeu rame, l'image est calculée un peu moins fine plutôt que saccadée
let resScale = 1, resT = 0, resN = 0, resHold = 3;
function applyPixelRatio() { const d = window.devicePixelRatio; renderer.setPixelRatio(Math.min(d, LOWQ ? (SOFT_GPU ? 0.75 : 1) : WEAK_GPU ? (HIGHQ ? (d >= 2 && 'ontouchstart' in window ? 1.5 : 1.25) : 1) : HIGHQ ? 2.5 : 1.6) * resScale); }
function adaptRes(rawDt) {
  if (document.hidden || rawDt > 0.5 || SOFT_GPU) return;
  resT += rawDt; resN++; if (resT < 2) return;
  const fps = resN / resT; resT = 0; resN = 0;
  if (resHold > 0) { resHold--; return; } // démarrage, compilation des shaders
  const s0 = resScale;
  if (fps < 27 && resScale > 0.77) resScale = Math.max(0.75, resScale - 0.1);
  else if (fps > 50 && resScale < 1) resScale = Math.min(1, resScale + 0.1);
  if (resScale !== s0) { resHold = resScale > s0 ? 4 : 1; applyPixelRatio(); }
}
applyPixelRatio();
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = !LOWQ;
renderer.shadowMap.type = HIGHQ && !WEAK_GPU ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

const scene = new THREE.Scene();
const FOG_COL = new THREE.Color(0xbfe6ff); // couleur d'horizon (gardée pour le ciel), plus aucun brouillard sur la map
scene.fog = new THREE.Fog(0x16608e, 1e8, 2e8); // brouillard « invisible » au-dessus de l'eau : présent en permanence pour éviter toute recompilation de shader, il devient dense et bleu dès que la caméra plonge
const camera = new THREE.PerspectiveCamera(SET.fov, window.innerWidth / window.innerHeight, 0.1, 30000); // portée très longue : la mer et les décors lointains vont jusqu'à l'horizon
// cartoon outlines (post-process, one extra full-screen pass)
// couleurs du moment pour le post-traitement : brume de l'horizon, soleil ou lune, halo
const _pSun = new THREE.Color();
function syncPost() {
  if (!outline.fx || !skyMat) return;
  const U = outline.uniforms, n = nightF;
  outline.under = camUnderwater;
  outline.sunDir = n > 0.6 ? null : skyMat.uniforms.sunDir.value;
  U.hazeCol.value.copy(FOG_COL).lerp(skyMat.uniforms.mid.value, 0.35).multiplyScalar(0.86);
  const low = clamp(1 - skyMat.uniforms.sunDir.value.y / 0.5, 0, 1);
  _pSun.setRGB(1, lerp(0.9, 0.55, low), lerp(0.7, 0.28, low)).multiplyScalar(clamp(1 - n * 1.3, 0, 1)); U.sunCol.value.copy(_pSun);
  U.raysK.value = 0.06 + low * 0.24; U.bloomK.value = 0.42 + n * 0.5; U.nightK.value = n;
}
function syncLin() { const l = outline.linear ? 1 : 0; if (skyMat) skyMat.uniforms.lin.value = l; CLOUD_U.lin.value = l; if (storm.mesh) storm.mesh.material.uniforms.lin.value = l; fx.linear = l; }
const outline = createOutline(renderer, { enabled: !!SET.outline, width: SET.outlineW || 1, fadeNear: 70 * SET.viewDist, fadeFar: 260 * SET.viewDist, samples: LOWQ ? (SOFT_GPU || 'ontouchstart' in window ? 0 : 2) : HIGHQ && !WEAK_GPU ? 4 : 2, canvasAA: !SET.outline, strength: 0.8, fx: !SOFT_GPU && !(LOWQ && 'ontouchstart' in window), ao: LOWQ ? 0 : WEAK_GPU ? 5 : HIGHQ ? 12 : 8 });
scene.add(camera);

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
});

// Sky dome — ciel procédural complet, dans un seul shader :
//  • dégradé zénith -> horizon à décroissance exponentielle + voile clair à l'horizon ;
//  • soleil : disque net assombri sur le bord, halo de diffusion (Mie) ;
//  • lever / coucher : bande chaude orangée concentrée du côté du soleil ;
//  • cirrus : voiles d'altitude étirés par le vent qui dérivent lentement ;
//  • nuit : étoiles qui scintillent (couleurs variées), Voie lactée, lune
//    cratérisée avec son halo, légère aurore vers le nord.
// Les couleurs des uniformes sont linéaires : on les encode en sRGB quand on
// dessine directement à l'écran (lin = 0) et on les laisse linéaires sinon.
const SKY_T = { value: 0 };
let skyMat = null, sunDisc = null, stars = null;
{
  const g = new THREE.SphereGeometry(1200, 48, 24);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x3d8ae8) }, mid: { value: new THREE.Color(0xa6dcff) }, bot: { value: FOG_COL }, lin: { value: 0 }, sunDir: { value: new THREE.Vector3(0.5, 0.7, 0.35).normalize() }, moonDir: { value: new THREE.Vector3(-0.5, -0.7, -0.35).normalize() }, glow: { value: 1 }, uT: SKY_T, uNight: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position.z = gl_Position.w; }', // sur le plan lointain : dessiné en dernier, seulement là où rien ne le cache
    defines: { OCT: LOWQ || WEAK_GPU ? 3 : 5 },
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform float lin; uniform vec3 sunDir; uniform vec3 moonDir; uniform float glow; uniform float uT; uniform float uNight; varying vec3 vP;
      float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int k = 0; k < OCT; k++) { s += a * n2(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vP); float h = d.y, hz = max(h, 0.0);
        // dégradé : bleu profond au zénith, plus clair vers l'horizon, voile laiteux au ras de l'eau
        vec3 c = mix(mid, top, pow(smoothstep(0.0, 1.0, hz), 0.6));
        c = mix(c, bot, exp(-hz * 7.0) * 0.75);
        float day = smoothstep(-0.12, 0.08, sunDir.y);
        float sunLow = (1.0 - smoothstep(0.02, 0.5, sunDir.y)) * smoothstep(-0.2, 0.0, sunDir.y);
        // lever / coucher : bande chaude du côté du soleil, rose plus haut
        float az = max(dot(normalize(d.xz + 1e-4), normalize(sunDir.xz + 1e-4)), 0.0);
        c += vec3(1.0, 0.42, 0.14) * pow(az, 2.5) * exp(-hz * 6.0) * sunLow * 0.85;
        c += vec3(0.9, 0.35, 0.45) * pow(az, 1.5) * exp(-hz * 2.2) * sunLow * 0.18;
        // SOLEIL — grand halo d'atmosphère, couronne serrée, rayons qui tournent lentement
        float sd = max(dot(d, sunDir), 0.0);
        vec3 gc = mix(vec3(1.0, 0.52, 0.22), vec3(1.0, 0.9, 0.74), smoothstep(0.05, 0.5, sunDir.y));
        float sa = dot(d, sunDir) > 0.0 ? length(d - sunDir) : 2.0; // angle au soleil (corde, précise près du disque)
        c += gc * (exp(-sa * 2.4) * 0.2 + exp(-sa * 10.0) * 0.32 + exp(-sa * 45.0) * 0.55) * glow * day * (1.0 - sunLow * 0.35);
        {
          vec3 su = normalize(cross(sunDir, vec3(0.0, 1.0, 0.0)) + vec3(1e-4, 0.0, 0.0)), sv = cross(su, sunDir);
          float a = atan(dot(d, sv), dot(d, su));
          float rays = pow(0.5 + 0.5 * sin(a * 9.0 + uT * 0.05), 7.0) * 0.6 + pow(0.5 + 0.5 * sin(a * 15.0 - uT * 0.035 + 1.3), 10.0) * 0.45;
          c += gc * rays * exp(-sa * 6.5) * smoothstep(0.03, 0.09, sa) * 0.3 * glow * day * (1.0 - sunLow * 0.5);
        }
        // cirrus : voiles étirés, projetés sur un plafond d'altitude
        if (h > 0.0) {
          vec2 uv = d.xz / (h + 0.12);
          vec2 q = vec2(uv.x * 0.9 + uv.y * 0.35, uv.y * 2.6 - uv.x * 0.5) * 1.6 + vec2(uT * 0.006, uT * 0.002);
          float ci = fbm(q + fbm(q * 0.5 + 3.0) * 1.2);
          ci = smoothstep(0.58, 0.9, ci) * smoothstep(0.03, 0.22, h) * smoothstep(0.25, 0.6, n2(uv * 0.22 + 11.0)); // voiles par plaques, pas partout
          vec3 cc = mix(vec3(1.0), vec3(1.0, 0.62, 0.42), sunLow * 0.8);
          cc = mix(cc, vec3(0.16, 0.19, 0.28), uNight);
          cc += gc * pow(sd, 6.0) * 0.4 * day;
          c = mix(c, cc, ci * (0.42 - 0.3 * uNight));
        }
        // NUIT : étoiles scintillantes, Voie lactée, lune, aurore discrète
        if (uNight > 0.01 && h > -0.02) {
          float vis = uNight * smoothstep(-0.02, 0.18, h);
          vec3 gal = normalize(vec3(0.35, 0.55, 0.76));
          float band = exp(-pow(dot(d, gal), 2.0) * 22.0);
          float mw = band * (0.45 + 0.55 * fbm(vec2(atan(d.z, d.x) * 6.0, d.y * 9.0)));
          c += vec3(0.35, 0.4, 0.6) * mw * 0.16 * vis;
          vec3 sp = d * 260.0, cell = floor(sp), f = fract(sp) - 0.5;
          float r = h3(cell);
          float dens = 0.982 - band * 0.02;
          float st = step(dens, r) * smoothstep(0.42, 0.0, length(f + (vec3(h3(cell + 3.1), h3(cell + 7.7), h3(cell + 1.9)) - 0.5) * 0.4));
          float tw = 0.55 + 0.45 * sin(uT * (1.5 + r * 4.0) + r * 60.0);
          vec3 scol = mix(vec3(0.75, 0.82, 1.0), vec3(1.0, 0.86, 0.7), h3(cell + 5.3));
          c += scol * st * tw * (0.6 + 2.0 * (r - dens) / (1.0 - dens)) * vis;
          // aurore : rideaux verts et violets qui ondulent vers le nord (z < 0)
          float north = smoothstep(0.1, -0.7, d.z);
          float cur = n2(vec2(d.x * 4.0 + uT * 0.05, uT * 0.03)) * n2(vec2(d.x * 11.0 - uT * 0.08, 3.0));
          float au = cur * smoothstep(0.06, 0.2, h) * smoothstep(0.55, 0.25, h) * north;
          c += mix(vec3(0.1, 0.9, 0.5), vec3(0.55, 0.25, 0.9), smoothstep(0.15, 0.45, h)) * au * 0.22 * uNight;
        }
        float md = dot(d, moonDir);
        if (moonDir.y > -0.1 && md > 0.99) {
          vec3 mu = normalize(cross(moonDir, vec3(0.0, 1.0, 0.0))), mv = cross(mu, moonDir);
          vec2 mp = vec2(dot(d, mu), dot(d, mv)) / 0.03;          // coordonnées sur le disque (rayon 1)
          float disc = smoothstep(1.0, 0.94, length(mp));
          float crat = 0.78 + 0.22 * fbm(mp * 2.5 + 4.0) - 0.18 * smoothstep(0.35, 0.0, length(mp - vec2(0.3, 0.2))) - 0.12 * smoothstep(0.25, 0.0, length(mp + vec2(0.35, 0.1)));
          float phase = smoothstep(-0.6, 0.2, mp.x + 0.25);         // croissant éclairé
          vec3 moon = vec3(0.92, 0.94, 1.0) * crat * (0.25 + 0.75 * phase) * 1.4;
          c = mix(c, moon, disc * smoothstep(0.0, 0.3, uNight + 0.15));
        }
        c += vec3(0.55, 0.62, 0.85) * (pow(max(md, 0.0), 300.0) * 0.25 + pow(max(md, 0.0), 30.0) * 0.06) * uNight;
        // disque du soleil : cœur blanc éclatant, bord doré, plus gros et orangé au ras de l'horizon,
        // cerclé d'une couronne lumineuse
        float rs = 0.028 + sunLow * 0.014;
        float sdisc = 1.0 - smoothstep(rs - 0.0012, rs + 0.0012, sa);
        vec3 core = mix(vec3(1.0, 0.98, 0.92) * 3.2, vec3(1.0, 0.62, 0.32) * 1.6, sunLow);
        c = mix(c, mix(core, gc * 2.0, smoothstep(rs * 0.45, rs, sa) * 0.55), sdisc * day);
        c += gc * exp(-pow((sa - rs * 1.35) / (rs * 0.3), 2.0)) * 0.3 * glow * day;
        // sous l'horizon : couleur de brume (la mer recouvre tout)
        c = mix(bot, c, smoothstep(-0.03, 0.02, h));
        if (lin < 0.5) c = pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const sky = new THREE.Mesh(g, m); sky.renderOrder = 6; sky.frustumCulled = false; scene.add(sky); skyMat = m;
  // le soleil est dessiné par le shader : l'ancien disque reste pour compatibilité, caché
  const sun = new THREE.Mesh(new THREE.CircleGeometry(40, 32), new THREE.MeshBasicMaterial({ color: 0xfff6c8, fog: false }));
  sun.position.set(500, 700, 350); sun.visible = false; scene.add(sun); sunDisc = sun;
}

const hemi = new THREE.HemisphereLight(0xd2e4ff, 0xbfc0a0, 1.8); // cool fill: shadows read bluish against the warm sun
scene.add(hemi);
const sunLight = new THREE.DirectionalLight(0xffe8c4, 2.4);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(HIGHQ ? 2048 : 1024, HIGHQ ? 2048 : 1024);
const SH_R = HIGHQ ? 70 : 50; // half-size of the shadowed area around the player
const sc = sunLight.shadow.camera; sc.left = -SH_R; sc.right = SH_R; sc.top = SH_R; sc.bottom = -SH_R; sc.near = 1; sc.far = 400;
sunLight.shadow.bias = -0.0004; sunLight.shadow.normalBias = 0.03;
scene.add(sunLight); scene.add(sunLight.target);
const SUN_OFF = new THREE.Vector3(70, 120, 50);

// =====================================================================
// Materials helpers
// =====================================================================
const BOX = new THREE.BoxGeometry(1, 1, 1);
const matCache = new Map();
function matC(color, opts = {}) {
  const k = color + JSON.stringify(opts);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.0, ...opts }));
  return matCache.get(k);
}
function canvasTex(draw, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const TEX = {
  wood: canvasTex((g, s) => {
    g.fillStyle = '#b57a3e'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = ['#c48a4a', '#b07438', '#bd8445', '#a96f35'][i]; g.fillRect(0, i * 32 + 2, s, 28);
      g.fillStyle = 'rgba(70,40,15,.5)'; g.fillRect(0, i * 32, s, 3);
      for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(90,50,20,.25)'; g.fillRect(MR() * s, i * 32 + 6 + MR() * 20, 20 + MR() * 30, 2); }
    }
    g.strokeStyle = 'rgba(60,35,10,.7)'; g.lineWidth = 6; g.strokeRect(3, 3, s - 6, s - 6);
  }),
  stone: canvasTex((g, s) => {
    g.fillStyle = '#7f8790'; g.fillRect(0, 0, s, s);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
      const off = (r % 2) * 16; const v = 140 + Math.floor(MR() * 40);
      g.fillStyle = `rgb(${v},${v + 6},${v + 12})`; g.fillRect(c * 32 + off - 16 + 2, r * 21.3 + 2, 28, 18);
    }
    g.strokeStyle = 'rgba(40,45,55,.8)'; g.lineWidth = 6; g.strokeRect(3, 3, s - 6, s - 6);
  }),
  metal: canvasTex((g, s) => {
    const gr = g.createLinearGradient(0, 0, s, s); gr.addColorStop(0, '#8fa6bf'); gr.addColorStop(1, '#5d7590');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(30,40,55,.6)'; g.lineWidth = 3;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, s); g.stroke(); }
    g.fillStyle = 'rgba(220,235,255,.7)';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(i * 32 + 16, j * 100 + 14, 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(20,30,45,.85)'; g.lineWidth = 6; g.strokeRect(3, 3, s - 6, s - 6);
  }),
};
const BUILD_MATS = {
  wood: new THREE.MeshStandardMaterial({ map: TEX.wood, roughness: 0.9 }),
  stone: new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: 0.95 }),
  metal: new THREE.MeshStandardMaterial({ map: TEX.metal, roughness: 0.45, metalness: 0.5 }),
};
const BUILD_MATS_GHOSTLY = {
  wood: new THREE.MeshStandardMaterial({ map: TEX.wood, roughness: 0.9, transparent: true, opacity: 0.72, emissive: 0x2a6aff, emissiveIntensity: 0.25 }),
  stone: new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: 0.95, transparent: true, opacity: 0.72, emissive: 0x2a6aff, emissiveIntensity: 0.25 }),
  metal: new THREE.MeshStandardMaterial({ map: TEX.metal, roughness: 0.45, metalness: 0.5, transparent: true, opacity: 0.72, emissive: 0x2a6aff, emissiveIntensity: 0.25 }),
};
const GHOST_MAT = new THREE.MeshBasicMaterial({ color: 0x5ab8ff, transparent: true, opacity: 0.38, depthWrite: false });
const GHOST_BAD = new THREE.MeshBasicMaterial({ color: 0xff4d6a, transparent: true, opacity: 0.35, depthWrite: false });

// =====================================================================
// Terrain & water
const waterT = { value: 0 }, windT = { value: 0 };
// ciel partagé avec le shader de l'eau : mis à jour par updateDayNight (reflet jour/nuit)
const WSKY = {
  top: new THREE.Color(0x3d8ae8), mid: new THREE.Color(0xa6dcff),
  sun: new THREE.Vector3(0.5, 0.7, 0.35).normalize(), night: { value: 0 },
};
// =====================================================================
// Terre à nu dans l'herbe (0 = herbe, 1 = terre) : plaques de terre battue dans les
// prairies, sentiers sinueux qui serpentent sur l'île, et bande de terre au pied des
// pentes avant la roche. Partagé par le sol (shader) et les touffes d'herbe (pas de
// touffes sur la terre).
function groundDirtW(x, z, sl) {
  const pa = fbm(x * 0.021 + 13.7, z * 0.021 - 4.1);
  let d = clamp((pa - 0.66) / 0.08, 0, 1);
  const tr = Math.abs(fbm(x * 0.0055 + 3.3, z * 0.0055 + 8.9) - 0.5);
  d = Math.max(d, clamp((0.0075 - tr) / 0.004, 0, 1) * 0.9);
  d = Math.max(d, clamp((sl - 0.95) / 0.5, 0, 1) * 0.85);
  return d;
}
const TERRAIN_SIZE = WORLD_R * 2 + 120;
// façade rocheuse de l'entrée de la grotte de la cascade (x, z du plan de façade, demi-largeur, hauteur du sommet)
const CAVE_MOUTH = { x: FALLS.x - 1.2, z: FALLS.z + 0.3, hw: 5.5, top: CAVE.floor + 9.5 };
let terrainMeshRef = null; // exposé à la QA : le maillage rendu doit épouser terrainH
let grassT = null; // relief, couleurs et densité d'herbe par sommet (voir grass.js)
const grassU = { uGrassCam: { value: new THREE.Vector3() }, uGrassR: { value: 1 } };
let waterMatRef = null; // exposé au cycle jour/nuit : l'eau reflète le ciel en temps réel
{
  const SEG = Math.round(TERRAIN_SIZE / 3.375); // 400 cases de 3,375 m (calées sur le sous-sol de l'Agence) — maillage fin : la physique (terrainH) et le rendu restent collés à ~1,5 m près autour des creux de la Grotte (sinon : sol invisible)
  const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const soilG = new Float32Array(pos.count), soilD = new Float32Array(pos.count), snowW = new Float32Array(pos.count), gDens = new Float32Array(pos.count), gLen = new Float32Array(pos.count);
  // herbe : trois verts (prairie claire, vert franc, vert profond) mélangés par deux bruits ;
  // terre : brun chaud, plus sombre et plus humide en bas des pentes
  const sand = new THREE.Color(0xf0dc9c), g1 = new THREE.Color(0x86b83a), g2 = new THREE.Color(0x5f9c34), g3 = new THREE.Color(0xa9c64a), rock = new THREE.Color(0x8e9196), snow = new THREE.Color(0xf4f8ff), deep = new THREE.Color(0xd9c58a), dirt = new THREE.Color(0x9a7149), dsand = new THREE.Color(0xe8c27a), fgreen = new THREE.Color(0x4a7f34), snowDirt = new THREE.Color(0xc9d3dc), alpine = new THREE.Color(0x56704a);
  const rBed = new THREE.Color(0x7d7466), rBank = new THREE.Color(0xa89a78), gRock = new THREE.Color(0x857a6c), gRock2 = new THREE.Color(0x6c6660), gMoss = new THREE.Color(0x5f7a45), gcol = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = terrainMeshH(x, z); // = terrainH, sauf au-dessus de la grotte de la cascade (le plateau la recouvre)
    pos.setY(i, h);
    const sl = Math.abs(terrainMeshH(x + 1.5, z) - h) + Math.abs(terrainMeshH(x, z + 1.5) - h);
    const n = fbm(x * 0.05, z * 0.05);
    const n2 = fbm(x * 0.012 + 31, z * 0.012 - 17);
    if (h < 1.4) c.copy(h < -1 ? deep : sand);
    else { c.copy(g1).lerp(g2, n).lerp(g3, clamp((n2 - 0.52) * 2.4, 0, 1) * 0.7); if (h < 2.2) c.lerp(sand, (2.2 - h) / 0.8); }
    const bw = biomeW(x, z);
    // la NEIGE n'est plus peinte dans la couleur des sommets : le shader la pose par-dessus
    // (aSnow) avec un bord irrégulier, des congères, des reflets et des plaques de glace.
    // Dessous, une herbe d'altitude rase et sombre qui perce en bordure.
    if (h >= 1.4) { c.lerp(dsand, bw.desert * (0.85 + 0.15 * n)); c.lerp(fgreen, bw.forest * 0.6); c.lerp(alpine, bw.snow * 0.8); }
    if (inPOI(x, z, -4) && h >= 1.4) c.lerp(bw.snow > 0.5 ? snowDirt : dirt, (inPOI(x, z, -4).spy ? 0.18 : 0.05) + 0.2 * n * (inPOI(x, z, -4).spy ? 1 : 0.3));
    const rk = (sl > 1.6 || h > 26) ? clamp(Math.max((sl - 1.6) * 0.8, (h - 26) / 6), 0, 1) : 0;
    if (rk > 0) c.lerp(rock, rk);
    // lit et berges de la rivière : galets mouillés sous l'eau, sable humide au bord ; sol de la grotte en roche
    let wetK = 0;
    { const rvn = riverNear(x, z, 3.5); if (rvn) { const q = clamp((rvn.d - rvn.w * 0.8) / (rvn.w * 0.2 + 3.5), 0, 1); wetK = 1 - q * q * (3 - 2 * q); c.lerp(h < rvn.surf - 0.2 ? rBed : rBank, wetK); } }
    { const cv = caveAt(x, z); if (cv && cv.sd < 1 && z > FALLS.z - 3) { c.copy(gRock2); wetK = 1; } }
    // montagne de la Grotte : roche brun-gris nue (pas de neige), mousse sur
    // les replats, comme le massif rocheux de la base de l'Ombre
    let gk = 0;
    {
      const gd = Math.hypot(x - GROTTO.cavernX, z - GROTTO.cavernZ);
      if (gd < 72 && h > 1.4) {
        const k = 1 - clamp((gd - 52) / 20, 0, 1);
        gk = k * k * (3 - 2 * k);
        gcol.copy(gRock).lerp(gRock2, n).lerp(gMoss, clamp(1 - sl / 1.4, 0, 1) * (0.25 + 0.45 * n));
        c.lerp(gcol, gk);
      }
    }
    // poids « herbe » et « terre » pour le shader : le shader dessine les lames d'herbe
    // et les cailloux / fissures de la terre là où ces poids le demandent
    const green = h < 2.2 ? 0 : clamp((h - 2.2) / 0.6, 0, 1) * (1 - bw.snow) * (1 - bw.desert) * (1 - rk) * (1 - gk) * (1 - wetK) * (h > 38 ? 0 : 1);
    snowW[i] = h < 1.6 ? 0 : clamp(Math.max(bw.snow * (0.8 + 0.4 * n), (h - 40) / 4), 0, 1) * (1 - gk) * (1 - 0.55 * clamp((sl - 2.2) / 1.5, 0, 1));
    soilG[i] = green;
    soilD[i] = green * groundDirtW(x, z, sl);
    { // herbe : dense dans les prairies, rase dans les villages, absente des pavés, de la terre et de la roche
      const poi = inPOI(x, z, 1), bare = (poi && (poi.spy || poi.style === 'city')) || Math.hypot(x - GROTTO.cavernX, z - GROTTO.cavernZ) < 60;
      gDens[i] = bare ? 0 : clamp((green - 0.55) / 0.35, 0, 1) * clamp(1 - soilD[i] * 1.9, 0, 1) * clamp((h - 2.3) / 0.7, 0, 1);
      gLen[i] = inPOI(x, z, -3) ? 0.5 : 1;
    }
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  // FALAISES : là où une face voisine du maillage dépasse la pente maximale praticable (SLOPE_MAX),
  // pas d'herbe ni de terre (le shader y pose la roche grise ; la physique y fait glisser)
  const mountW = new Float32Array(pos.count); for (let k = 0; k < pos.count; k++) mountW[k] = mountainW(pos.getX(k), pos.getZ(k), pos.getY(k));
  geo.setAttribute('aMount', new THREE.BufferAttribute(mountW, 1));
  { const N = SEG + 1, S3 = TERRAIN_SIZE / SEG, Y = (k) => pos.getY(k);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = i + j * N, h = Y(k); let g = 0;
      if (i > 0) g = Math.max(g, Math.abs(Y(k - 1) - h)); if (i < N - 1) g = Math.max(g, Math.abs(Y(k + 1) - h));
      if (j > 0) g = Math.max(g, Math.abs(Y(k - N) - h)); if (j < N - 1) g = Math.max(g, Math.abs(Y(k + N) - h));
      const lim = SLOPE_MAX + (SLOPE_MOUNT - SLOPE_MAX) * mountW[k];
      const cl = clamp((g / S3 - lim * 0.8) / (lim * 0.3), 0, 1);
      if (cl > 0) { soilG[k] *= 1 - cl; soilD[k] *= 1 - cl; gDens[k] *= 1 - cl; }
    } }
  geo.setAttribute('aSoilG', new THREE.BufferAttribute(soilG, 1));
  geo.setAttribute('aSoilD', new THREE.BufferAttribute(soilD, 1));
  geo.setAttribute('aSnow', new THREE.BufferAttribute(snowW, 1));
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  grassT = { SEG, SIZE: TERRAIN_SIZE, pos: pos.array, cols, dens: gDens, len: gLen };
  geo.setAttribute('aGrass', new THREE.BufferAttribute(gDens, 1));
  geo.computeVertexNormals();
  const tmat = new THREE.MeshLambertMaterial({ vertexColors: true });
  // per-pixel detail on top of the vertex colours (one vertex every ~3 m): grass patches, fine grain,
  // darker steep slopes and an animated foam line where the island meets the sea
  tmat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = waterT;
    sh.uniforms.uNight = WSKY.night; sh.uniforms.uWind = windT; Object.assign(sh.uniforms, grassU);
    sh.uniforms.uDirtA = { value: new THREE.Color(0x8c7556) };
    sh.uniforms.uDirtB = { value: new THREE.Color(0x5f4d3a) };
    // embouchure de la grotte de la cascade : la falaise est « percée » (fragments écartés) dans le
    // volume d'air du boyau d'entrée, pour voir et entrer dans la galerie de roche organique
    sh.uniforms.uCaveA = { value: new THREE.Vector4(CAVE_MOUTH.x, CAVE.floor, CAVE_MOUTH.z, CAVE_MOUTH.hw) };
    sh.uniforms.uCaveB = { value: new THREE.Vector4(CAVE_MOUTH.top, 0, 0, 0) };
    sh.uniforms.uCliffN = { value: 1 / Math.hypot(1, SLOPE_MAX) }; // normale verticale à la pente maximale
    sh.uniforms.uMountN = { value: 1 / Math.hypot(1, SLOPE_MOUNT) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; attribute float aSoilG; attribute float aSoilD; attribute float aSnow; attribute float aGrass; varying float vGrass; attribute float aMount; varying float vMount; varying float vSoilG; varying float vSoilD; varying float vSnow;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vSoilG = aSoilG; vSoilD = aSoilD; vSnow = aSnow; vGrass = aGrass; vMount = aMount;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; uniform float uT; uniform float uNight; varying float vSoilG; varying float vSoilD; varying float vSnow; uniform vec3 uDirtA; uniform vec3 uDirtB; uniform float uWind; uniform vec3 uGrassCam; uniform float uGrassR; varying float vGrass; float noLine = 0.0;
      uniform vec4 uCaveA; uniform vec4 uCaveB; uniform float uCliffN; uniform float uMountN; varying float vMount;
      ${GRASS_GLSL}
      float th(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float tn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(th(i), th(i + vec2(1.0, 0.0)), f.x), mix(th(i + vec2(0.0, 1.0)), th(i + vec2(1.0, 1.0)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float cdx = abs(vWP.x - uCaveA.x);
          float wtop = uCaveA.y + (uCaveB.x - uCaveA.y) * smoothstep(uCaveA.w, uCaveA.w - 2.5, cdx) - 1.2;
          if (cdx < uCaveA.w - 0.6 && vWP.z > uCaveA.z - 1.4 && vWP.z < uCaveA.z + 3.0 && vWP.y > uCaveA.y + 0.08 && vWP.y < wtop) discard;
        }
        // HERBE : même teinte que les brins (grassTone). Sous les brins le sol est à l'ombre ; au loin,
        // là où ils s'arrêtent, il prend leur couleur, leurs touffes douces et les rafales qui passent.
        float patches = tn(vWP.xz * 0.16) * 0.65 + tn(vWP.xz * 0.43 + 17.0) * 0.35;
        vec3 plain = diffuseColor.rgb * (0.84 + patches * 0.27 + (tn(vWP.xz * 2.1 + 3.0) - 0.5) * 0.08);
        if (vSoilG > 0.01) {
          vec3 gt = grassTone(diffuseColor.rgb, vWP.xz);
          float gd = distance(vWP.xz, uGrassCam.xz), nearG = (1.0 - smoothstep(uGrassR * 0.45, uGrassR * 0.95, gd)) * vGrass;
          float tuft = tn(vWP.xz * 1.5 + 21.0) * 0.6 + tn(vWP.xz * 3.6 + 5.0) * 0.4;
          float px = fwidth(vWP.x) + fwidth(vWP.z);
          vec3 farC = gt * (1.02 + (tuft - 0.5) * 0.34 * (1.0 - smoothstep(0.15, 0.9, px)));
          farC += gt * vec3(0.5, 0.5, 0.32) * smoothstep(0.5, 0.82, grassGust(vWP.xz, uWind)) * 0.28 * vGrass;
          vec3 under = gt * (0.6 + 0.22 * tuft);
          diffuseColor.rgb = mix(plain, mix(farC, under, nearG * 0.85), vSoilG);
          noLine = smoothstep(0.0, 0.25, max(vGrass, vSoilG)) * (1.0 - smoothstep(uGrassR * 0.9, uGrassR * 1.05, gd));
        } else diffuseColor.rgb = plain;
        // TERRE : bord déchiqueté avec l'herbe, terre battue brune, mottes, cailloux clairs,
        // fissures sombres et touffes d'herbe rase qui repoussent
        if (vSoilD > 0.01) {
          float edge = vSoilD + (tn(vWP.xz * 0.9 + 2.0) - 0.5) * 0.45 + (tn(vWP.xz * 3.7) - 0.5) * 0.18;
          float dm = smoothstep(0.42, 0.56, edge);
          float dn = tn(vWP.xz * 0.35 + 11.0) * 0.6 + tn(vWP.xz * 1.4 + 7.0) * 0.4;
          vec3 dcol = mix(uDirtB, uDirtA, dn);
          dcol *= 0.86 + tn(vWP.xz * 5.5 + 1.0) * 0.24;
          vec2 pc = floor(vWP.xz * 3.0), pf = fract(vWP.xz * 3.0) - 0.5;
          float pr = th(pc);
          vec2 po = (vec2(th(pc + 1.3), th(pc + 2.7)) - 0.5) * 0.5;
          float peb = step(0.8, pr) * smoothstep(0.17, 0.08, length((pf - po) * vec2(1.0, 1.0 + th(pc + 9.0))) * (0.8 + pr * 1.2)) * 0.8;
          dcol = mix(dcol, vec3(0.42, 0.40, 0.37) * (0.85 + 0.3 * th(pc + 5.1)), peb);
          float rut = tn(vec2(vWP.x * 0.5 + vWP.z * 0.2, vWP.z * 0.5 - vWP.x * 0.2) + 30.0);
          dcol *= 0.9 + 0.2 * smoothstep(0.3, 0.7, rut);
          dcol *= 0.93 + 0.14 * tn(vWP.xz * 13.0);
          dcol = mix(dcol, dcol * vec3(0.74, 0.72, 0.7), smoothstep(0.62, 0.8, tn(vWP.xz * 0.22 + 70.0)) * 0.7);
          float sprout = smoothstep(0.7, 0.85, tn(vWP.xz * 2.4 + 50.0)) * (1.0 - smoothstep(0.6, 0.9, vSoilD));
          dcol = mix(dcol, diffuseColor.rgb * 0.85, sprout);
          diffuseColor.rgb = mix(diffuseColor.rgb, dcol, dm);
        }
        vec3 fn = normalize(cross(dFdx(vWP), dFdy(vWP)));
        diffuseColor.rgb *= mix(0.84, 1.0, smoothstep(0.62, 0.92, abs(fn.y)));
        // FALAISES : au-delà de la pente praticable, roche grise nue (strates, fissures, lichen clair)
        float cjit = (tn(vWP.xz * 0.6 + vWP.y * 0.3) - 0.5) * 0.12;
        float cN = mix(uCliffN, uMountN, vMount);
        float cliff = smoothstep(cN + 0.07 + cjit, cN - 0.02 + cjit, abs(fn.y)) * smoothstep(1.4, 2.4, vWP.y);
        if (cliff > 0.001) {
          vec2 q = vec2(vWP.x * 0.7 + vWP.z * 0.7, vWP.y);
          float st = sin(vWP.y * 1.7 + tn(vWP.xz * 0.35) * 4.0) * 0.5 + 0.5;
          float rn = tn(q * vec2(0.45, 0.9)) * 0.55 + tn(q * vec2(1.6, 2.8) + 7.0) * 0.3 + tn(q * 6.0 + 3.0) * 0.15;
          vec3 rc = mix(vec3(0.36, 0.37, 0.39), vec3(0.64, 0.64, 0.65), clamp(rn * 0.8 + st * 0.35 - 0.1, 0.0, 1.0));
          float crack = smoothstep(0.022, 0.0, abs(tn(vec2(q.x * 1.3, q.y * 0.32) + 40.0) - 0.5)) * 0.7
                      + smoothstep(0.018, 0.0, abs(tn(vec2(q.x * 3.1, q.y * 0.8) + 9.0) - 0.5)) * 0.4;
          rc *= 1.0 - crack * 0.3;
          rc *= 0.9 + 0.1 * smoothstep(0.3, 0.7, tn(vec2(q.x * 2.2, q.y * 0.15) + 60.0)); // coulures verticales
          rc = mix(rc, vec3(0.72, 0.74, 0.66), smoothstep(0.78, 0.9, tn(q * 1.3 + 90.0)) * 0.35); // lichen
          diffuseColor.rgb = mix(diffuseColor.rgb, rc, cliff);
          noLine *= 1.0 - cliff;
        }
        // NEIGE : manteau poudreux posé par-dessus le sol, bord déchiqueté où l'herbe
        // et la roche percent, congères douces, rides sculptées par le vent, ombres
        // bleutées dans les pentes, plaques de glace bleue et paillettes qui scintillent
        if (vSnow > 0.01) {
          float se = vSnow + (tn(vWP.xz * 0.35 + 61.0) - 0.5) * 0.55 + (tn(vWP.xz * 1.9 + 8.0) - 0.5) * 0.2;
          float sm = smoothstep(0.34, 0.5, se) * (1.0 - cliff * 0.85 * (1.0 - smoothstep(36.0, 44.0, vWP.y))); // les hauts sommets gardent leur neige
          float drift = tn(vWP.xz * 0.05 + 70.0) * 0.6 + tn(vWP.xz * 0.16 + 3.0) * 0.4;
          float wind = tn(vec2(vWP.x * 0.95 + vWP.z * 0.3, vWP.z * 0.14 - vWP.x * 0.05));
          vec3 scol = mix(vec3(0.60, 0.68, 0.84), vec3(0.95, 0.97, 1.0), smoothstep(0.2, 0.8, drift));
          float fine = tn(vec2(vWP.x * 3.2 + vWP.z * 1.1, vWP.z * 0.6));                  // rides fines du vent
          scol *= 0.93 + (wind - 0.5) * 0.2 + (fine - 0.5) * 0.08;
          float slope = 1.0 - abs(fn.y);
          scol = mix(scol, vec3(0.62, 0.72, 0.9), smoothstep(0.12, 0.5, slope) * 0.55);
          scol = mix(scol, vec3(0.74, 0.8, 0.88), smoothstep(0.62, 0.9, slope) * 0.6);
          float ice = smoothstep(0.7, 0.76, tn(vWP.xz * 0.028 + 90.0)) * smoothstep(0.08, 0.02, slope);
          vec3 icol = mix(vec3(0.58, 0.78, 0.93), vec3(0.8, 0.92, 1.0), tn(vWP.xz * 0.7 + 12.0));
          icol *= 1.0 - smoothstep(0.025, 0.0, abs(tn(vWP.xz * 1.3 + 5.0) - 0.5)) * 0.25;
          scol = mix(scol, icol, ice);
          vec2 sc = floor(vWP.xz * 9.0);
          float glint = step(0.985, th(sc)) * pow(max(0.0, sin(uT * 2.2 + th(sc + 7.0) * 40.0)), 10.0);
          scol += vec3(1.0, 0.98, 0.92) * glint * 0.9 * (1.0 - uNight * 0.8);
          diffuseColor.rgb = mix(diffuseColor.rgb, scol, sm);
        }
        float wl = -0.08 + 0.12 * sin(uT * 1.3 + vWP.x * 0.07 + vWP.z * 0.05);
        float foam = smoothstep(0.32, 0.04, abs(vWP.y - wl)) * (0.75 + 0.25 * tn(vWP.xz * 1.3 + uT * 0.6));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97, 0.99, 1.0), foam * 0.8);
        // caustiques : la lumière ondoie sur le sol sous l'eau (rivage, grotte) —
        // réseau lumineux dense qui dérive lentement, net en plongée
        float uwF = smoothstep(-0.05, -0.4, vWP.y);
        if (uwF > 0.001) {
          float ca = pow(0.5 + 0.5 * sin(vWP.x * 0.84 + uT * 1.1 + sin(vWP.z * 0.74 - uT * 0.85) * 1.8), 5.0)
                   + pow(0.5 + 0.5 * sin(vWP.z * 0.70 - uT * 1.0 + sin(vWP.x * 0.62 + uT * 0.75) * 1.8), 5.0)
                   + pow(0.5 + 0.5 * sin((vWP.x + vWP.z) * 0.42 + uT * 0.6 + sin((vWP.x - vWP.z) * 0.52 - uT * 0.55) * 1.6), 5.0);
          diffuseColor.rgb += vec3(0.8, 0.93, 1.0) * ca * 0.42 * uwF * (1.0 - uNight);
        }`);
  };
  { const f0 = tmat.onBeforeCompile; tmat.onBeforeCompile = (sh) => { f0(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = 1.0 - noLine;'); }; }
  const terrain = new THREE.Mesh(geo, tmat);
  terrain.receiveShadow = true;
  terrainMeshRef = terrain;
  scene.add(terrain);

  // la mer : plan détaillé autour de l'île — houle animée sommet par sommet et
  // profondeur réelle par sommet (turquoise au rivage, bleu profond au large) —
  // prolongé par 4 bandes lointaines jusqu'à l'horizon
  const WSIZE = 2000, WSEG = 200, WOUT = 40000;
  const wg = new THREE.PlaneGeometry(WSIZE, WSIZE, WSEG, WSEG); wg.rotateX(-Math.PI / 2);
  {
    // distance au rivage : la côte plonge vite sous l'eau (quelques mètres de turquoise
    // seulement), on précalcule donc le rayon de côte par angle (recherche
    // dichotomique sur terrainH) puis la distance de chaque sommet à ce rivage.
    // Résultat : un lagon turquoise large qui suit la vraie forme de l'île.
    const COAST_A = 360;
    const coastR = new Float32Array(COAST_A);
    for (let a = 0; a < COAST_A; a++) {
      const th = a / COAST_A * Math.PI * 2;
      let lo = 200, hi = 700;
      for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (terrainH(Math.cos(th) * m, Math.sin(th) * m) > 0) lo = m; else hi = m; }
      coastR[a] = (lo + hi) / 2;
    }
    const p = wg.attributes.position, dep = new Float32Array(p.count), sho = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      dep[i] = inGrotto(x, z) ? 0.2 : Math.min(8, Math.max(0, -terrainH(x, z))); // lagon de la Grotte : eau calme (même règle que waveAt)
      const th = Math.atan2(z, x);
      const ci = ((th / (Math.PI * 2) * COAST_A) + COAST_A) % COAST_A;
      sho[i] = Math.min(280, Math.abs(Math.hypot(x, z) - coastR[ci | 0]));
    }
    wg.setAttribute('aDepth', new THREE.BufferAttribute(dep, 1));
    wg.setAttribute('aShore', new THREE.BufferAttribute(sho, 1));
  }
  // « vraie eau » : houle multi-échelles animée, reflet du ciel par fresnel,
  // tache du soleil qui scintille, turquoise près du rivage -> bleu profond au large.
  // WSKY : les couleurs du ciel y sont copiées à chaque tick du cycle jour/nuit —
  // l'eau reflète le ciel réel (nuit, aube, crépuscule) au lieu d'un midi figé.
  // DoubleSide : la surface se voit aussi d'en dessous (fenêtre de Snell en plongée).
  // depthWrite: false — l'eau n'écrit pas dans le depth buffer, sinon le post-traitement
  // de contour dessinerait un trait noir sur la ligne de flottaison vue d'en dessous.
  const wmat = new THREE.MeshStandardMaterial({ color: 0x1e9fd8, roughness: 0.1, metalness: 0.28, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false });
  wmat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = waterT;
    sh.uniforms.uTop = { value: WSKY.top };
    sh.uniforms.uMid = { value: WSKY.mid };
    sh.uniforms.uSun = { value: WSKY.sun };
    sh.uniforms.uNight = WSKY.night; // objet partagé : la valeur se propage à chaque tick jour/nuit
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWP; varying float vDepth; varying float vShore; varying float vWave; uniform float uT; attribute float aDepth; attribute float aShore;
        // houle : les sommets sont réellement déplacés — 4 trains de vagues
        // directionnelles d'angles et longueurs différents + clapot court déformé
        // par la houle (le petit détail suit les grosses crêtes, comme en mer)
        float waveH(vec2 p, float t) {
          float h = sin(dot(p, vec2(0.096, 0.041)) + t * 1.05) * 0.180
                  + sin(dot(p, vec2(-0.071, 0.066)) - t * 0.88) * 0.150
                  + sin(dot(p, vec2(0.047, -0.089)) + t * 1.32) * 0.110
                  + sin(dot(p, vec2(-0.052, -0.058)) + t * 1.71) * 0.070;
          vec2 q = p + vec2(sin(p.y * 0.023 + t * 0.4), sin(p.x * 0.019 - t * 0.33)) * 6.0;
          h += sin(dot(q, vec2(0.213, -0.187)) + t * 2.4) * 0.038
             + sin(dot(q, vec2(-0.249, -0.144)) - t * 2.9) * 0.028;
          return h;
        }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vDepth = aDepth; vShore = aShore;
        // vagues plus molles près du rivage pour ne pas percer la plage ;
        // la houle s'amortit aussi vers le bord du plan détaillé (800 m) pour
        // se raccorder sans couture aux bandes lointaines, plates, de l'horizon
        float wwh = waveH(transformed.xz, uT) * clamp(aDepth / 1.6, 0.12, 1.0)
                  * (1.0 - smoothstep(660.0, 780.0, max(abs(transformed.x), abs(transformed.z))));
        transformed.y += wwh; vWave = wwh;`)
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      ${LOWQ ? '#define WLOW' : ''}
      varying vec3 vWP; varying float vDepth; varying float vShore; varying float vWave; uniform float uT; uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uSun; uniform float uNight;
      // bruit doux pour l'écume animée du rivage
      float wth(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float wtn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(wth(i), wth(i + vec2(1.0, 0.0)), f.x), mix(wth(i + vec2(0.0, 1.0)), wth(i + vec2(1.0, 1.0)), f.x), f.y); }
      // houle fine vue par pixel : gradient analytique -> normales détaillées,
      // indépendantes du maillage (~10 m par sommet), orientées comme la houle
      // qui déplace les sommets
      vec2 swellGrad(vec2 p, float t) {
        vec2 g = vec2(0.0);
        g += vec2(0.096, 0.041) * 0.180 * cos(dot(p, vec2(0.096, 0.041)) * 3.1 + t * 1.35);
        g += vec2(-0.071, 0.066) * 0.150 * cos(dot(p, vec2(-0.071, 0.066)) * 3.4 - t * 1.12);
        g += vec2(0.047, -0.089) * 0.110 * cos(dot(p, vec2(0.047, -0.089)) * 4.6 + t * 1.9);
        // clapot : trains courts entrecroisés
        g += vec2(0.213, -0.187) * 0.038 * cos(dot(p, vec2(0.213, -0.187)) * 9.5 + t * 2.6);
        g += vec2(-0.249, -0.144) * 0.028 * cos(dot(p, vec2(-0.249, -0.144)) * 8.7 - t * 3.1);
        return g;
      }
      // petit ciel procédural (mêmes teintes que le dôme, mises à jour par le cycle
      // jour/nuit) pour le reflet de l'eau
      vec3 sl(vec3 c) { return pow(c, vec3(2.2)); } // couleurs écrites en sRGB, calculs en linéaire
      // même houle que les sommets (et que waveAt côté physique), mais évaluée par pixel :
      // l'écume des crêtes ne suit plus la grille du maillage (fini les pastilles alignées)
      float wvH(vec2 p, float t) {
        float h = sin(dot(p, vec2(0.096, 0.041)) + t * 1.05) * 0.180 + sin(dot(p, vec2(-0.071, 0.066)) - t * 0.88) * 0.150
                + sin(dot(p, vec2(0.047, -0.089)) + t * 1.32) * 0.110 + sin(dot(p, vec2(-0.052, -0.058)) + t * 1.71) * 0.070;
        vec2 q = p + vec2(sin(p.y * 0.023 + t * 0.4), sin(p.x * 0.019 - t * 0.33)) * 6.0;
        return h + sin(dot(q, vec2(0.213, -0.187)) + t * 2.4) * 0.038 + sin(dot(q, vec2(-0.249, -0.144)) - t * 2.9) * 0.028;
      }
      vec2 wh2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      // réseau de cellules (Voronoï) animé : les filets de lumière des lagons
      float wvor(vec2 p, float t) {
        vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(float(x), float(y)), o = 0.5 + 0.42 * sin(t + 6.2831 * wh2(i + g));
          float dd = length(g + o - f); if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd;
        }
        return d2 - d1;
      }
      vec3 skyCol(vec3 dir) {
        vec3 top = uTop, mid = uMid;
        vec3 sd = normalize(uSun);
        vec3 c = mix(mid, top, smoothstep(0.05, 0.75, max(dir.y, 0.0)));
        float g = max(dot(normalize(dir), sd), 0.0);
        vec3 gc = mix(vec3(1.0, 0.72, 0.42), vec3(1.0, 0.95, 0.82), smoothstep(0.05, 0.5, sd.y));
        c += gc * (pow(g, 6.0) * 0.3 + pow(g, 48.0) * 0.6) * (1.0 - uNight * 0.9);
        return c;
      }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // houle : gradient analytique + clapot fin en bruit, plus marqué vu de
        // dessus (l'éclat des vagues) que depuis le fond
        vec2 swg = swellGrad(vWP.xz, uT);
        float r1 = wtn(vWP.xz * 1.4 + vec2(uT * 0.55, -uT * 0.42)) - 0.5;
        float r2 = wtn(vWP.xz * 1.4 + vec2(31.0 - uT * 0.42, uT * 0.5)) - 0.5;
        vec3 nPert = normalize(vec3(-(swg.x + (r1 - r2) * 0.06), 1.0, -(swg.y + (r1 + r2) * 0.06)));
        normal = normalize(mix(normal, (viewMatrix * vec4(nPert, 0.0)).xyz, gl_FrontFacing ? 0.85 : 0.4));`)
      .replace('#include <opaque_fragment>', `
        vec3 V = normalize(cameraPosition - vWP);
        if (gl_FrontFacing) {
          // vue de dessus — eau stylisée : paliers de couleur selon la profondeur réelle,
          // filets de lumière dans les lagons, reflet du ciel, chemin du soleil pailleté,
          // écume par pixel sur les crêtes et vagues d'écume qui viennent mourir sur le sable
          vec3 Nw = nPert;
          vec3 sd = normalize(uSun);
          float dCam = length(cameraPosition - vWP);
          float hw = wvH(vWP.xz, uT) * clamp(vDepth / 1.6, 0.12, 1.0);
          float cn = wtn(vWP.xz * 0.35 + uT * 0.2) * 0.6 + wtn(vWP.xz * 1.3 - uT * 0.3) * 0.4;
          // couleur : lagon menthe -> turquoise -> azur -> saphir -> bleu océan
          vec3 base = sl(vec3(0.56, 0.97, 0.88));
          base = mix(base, sl(vec3(0.18, 0.84, 0.84)), smoothstep(0.35, 1.1, vDepth));
          base = mix(base, sl(vec3(0.08, 0.62, 0.86)), smoothstep(2.0, 3.2, vDepth));
          base = mix(base, sl(vec3(0.05, 0.42, 0.78)), smoothstep(4.6, 6.6, vDepth));
          base = mix(base, sl(vec3(0.02, 0.2, 0.52)), smoothstep(30.0, 170.0, vShore));
          base *= 1.0 + hw * 0.8;                                    // crêtes traversées de lumière
          base *= 0.78 + 0.32 * clamp(dot(Nw, sd) * 0.5 + 0.5, 0.0, 1.0);
          base *= 1.0 - uNight * 0.7;
          #ifndef WLOW
          float lag = (1.0 - smoothstep(0.8, 4.5, vDepth)) * (1.0 - smoothstep(70.0, 170.0, dCam)) * (1.0 - uNight * 0.85);
          if (lag > 0.0) {
            float v1 = wvor(vWP.xz * 0.5 + vec2(uT * 0.05, -uT * 0.04), uT * 0.8);
            float v2 = wvor(vWP.xz * 0.85 + vec2(7.0 - uT * 0.06, uT * 0.03), uT * 1.1);
            base += sl(vec3(0.9, 1.0, 0.96)) * ((1.0 - smoothstep(0.0, 0.1, v1)) * 0.6 + (1.0 - smoothstep(0.0, 0.07, v2)) * 0.35) * lag * 0.4;
          }
          #endif
          // reflet du ciel (fresnel de Schlick)
          vec3 R = reflect(-V, Nw); R.y = abs(R.y);
          float fres = 0.02 + 0.98 * pow(1.0 - max(dot(V, Nw), 0.0), 5.0);
          vec3 col = mix(base, skyCol(R), clamp(fres * 1.1, 0.0, 0.88));
          // chemin du soleil (ou de la lune) : tache vive, traînée douce et paillettes en étoile
          float sg = max(dot(R, sd), 0.0), wide = pow(sg, 22.0);
          vec2 gp = vWP.xz * 0.9, gcl = floor(gp), gf = fract(gp) - 0.5;
          float gh = wth(gcl + floor(uT * 2.5 + wth(gcl) * 7.0) * 1.7);
          float star = max(0.0, 1.0 - length(gf) * 3.6) * (1.0 + 2.5 * max(0.0, 1.0 - min(abs(gf.x), abs(gf.y)) * 22.0));
          float glit = step(1.0 - wide * 0.4, gh) * star * (1.0 - smoothstep(80.0, 220.0, dCam));
          vec3 sunC = mix(mix(vec3(1.0, 0.58, 0.28), vec3(1.0, 0.96, 0.86), smoothstep(0.05, 0.45, sd.y)), vec3(0.7, 0.8, 1.0), uNight);
          col += sunC * (pow(sg, 900.0) * 5.0 + pow(sg, 80.0) * 0.55 + wide * 0.07 + glit * 2.2) * (1.0 - uNight * 0.75);
          // écume : crêtes du large (par pixel), liseré du rivage, vagues d'écume qui arrivent
          // moutons : petites taches éparses, seulement au sommet des plus hautes vagues
          float wf = wtn(vWP.xz * 0.7 + vec2(uT * 0.4, -uT * 0.25)) * 0.65 + wtn(vWP.xz * 2.1 - uT * 0.5) * 0.35;
          float crest = smoothstep(0.7, 0.76, wf) * smoothstep(0.2, 0.32, hw) * smoothstep(1.5, 3.5, vDepth) * (1.0 - smoothstep(150.0, 320.0, dCam));
          // liseré à la vraie ligne d'eau (profondeur ~0) et vagues d'écume parallèles au rivage
          float edge = 1.0 - smoothstep(0.12, 0.45, vDepth + (cn - 0.5) * 0.3);
          float lines = smoothstep(0.84, 0.92, sin(vShore * 0.85 + uT * 1.6) + (cn - 0.5) * 0.55) * (1.0 - smoothstep(3.0, 13.0, vShore)) * (1.0 - smoothstep(0.8, 2.2, vDepth));
          float foam = max(max(edge, lines * 0.85), crest * 0.7);
          col = mix(col, sl(vec3(0.97, 1.0, 1.0)) * (1.0 - uNight * 0.6), foam);
          // au loin, la mer se fond dans l'horizon du ciel
          col = mix(col, uMid, smoothstep(900.0, 3200.0, dCam) * 0.35);
          outgoingLight = col;
          diffuseColor.a = max(mix(0.62, 0.93, smoothstep(0.6, 3.0, vDepth)), foam);
        } else {
          // vue du dessous (plongée) : la surface est un miroir bleu-vert ; en levant
          // les yeux, une fenêtre de Snell laisse voir le ciel plus clair — son bord
          // ondule avec la houle (réfraction) — et le soleil y imprime une tache
          // douce qui ondule ; sous l'horizon, réflexion totale interne du fond
          vec3 vd = normalize(vWP - cameraPosition);
          float up = clamp(vd.y, 0.0, 1.0);
          float wob = sin(vWP.x * 0.5 + uT * 1.2) * 0.5 + sin(vWP.z * 0.43 - uT * 0.9) * 0.5;
          float snell = smoothstep(0.32 + wob * 0.06, 0.86, up);
          vec3 under = mix(vec3(0.07, 0.28, 0.38), skyCol(normalize(vec3(vd.x, 0.45, vd.z))) * 0.9 + vec3(0.03), snell);
          float sg3 = max(dot(normalize(vec3(vd.x, 0.25, vd.z)), normalize(uSun)), 0.0);
          under += vec3(1.0, 0.95, 0.8) * pow(sg3, 24.0) * 0.5 * (1.0 - uNight * 0.9);
          under = mix(under, vec3(0.05, 0.21, 0.27), smoothstep(0.15, 0.0, up) * 0.55);
          under *= 0.86 + 0.14 * 0.5 * (sin(vWP.x * 0.31 + uT * 1.35) + sin(vWP.z * 0.27 - uT * 1.1));
          outgoingLight = under;
          diffuseColor.a = 1.0;
        }
        #include <opaque_fragment>`);
  };
  const water = new THREE.Mesh(wg, wmat);
  waterMatRef = wmat;
  scene.add(water);
  // 4 bandes lointaines (profondeur « océan » constante) prolongent la mer jusqu'à l'horizon ;
  // géométries translatées pour que coordonnées locales = coordonnées monde (houle continue)
  {
    const half = WSIZE / 2, len = WOUT - half;
    const strip = (w, h, x, z) => {
      const g = new THREE.PlaneGeometry(w, h, 1, 1); g.rotateX(-Math.PI / 2); g.translate(x, 0, z);
      g.setAttribute('aDepth', new THREE.BufferAttribute(new Float32Array(4).fill(8), 1));
      g.setAttribute('aShore', new THREE.BufferAttribute(new Float32Array(4).fill(280), 1));
      scene.add(new THREE.Mesh(g, wmat));
    };
    strip(WOUT, len, 0, -(half + len / 2)); strip(WOUT, len, 0, half + len / 2);
    strip(len, WSIZE, -(half + len / 2), 0); strip(len, WSIZE, half + len / 2, 0);
  }
  // fond marin opaque sous toute la mer : sans lui, l'eau translucide laissait voir le ciel au-delà du
  // carré de terrain et formait une bande bleu clair. Même teinte que le fond du terrain => mer uniforme.
  // y = -6 : EXACTEMENT la hauteur du fond du terrain au bord du maillage — sinon la marche de
  // profondeur (0,6 m) était repérée par le post-traitement de contour qui dessinait une
  // ligne noire en plein océan, tout autour de l'île, à la limite du terrain.
  const sg = new THREE.PlaneGeometry(80000, 80000, 1, 1); sg.rotateX(-Math.PI / 2);
  const sbedMat = new THREE.MeshStandardMaterial({ color: 0xd2bf86, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: 6, polygonOffsetUnits: 6 });
  // caustiques : la lumière ondoie sur le fond marin (visible en plongée et à travers l'eau)
  sbedMat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = waterT; sh.uniforms.uNight = WSKY.night;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; uniform float uT; uniform float uNight;
      float caustic(vec3 p) {
        return pow(0.5 + 0.5 * sin(p.x * 0.84 + uT * 1.1 + sin(p.z * 0.74 - uT * 0.85) * 1.8), 5.0)
             + pow(0.5 + 0.5 * sin(p.z * 0.70 - uT * 1.0 + sin(p.x * 0.62 + uT * 0.75) * 1.8), 5.0)
             + pow(0.5 + 0.5 * sin((p.x + p.z) * 0.42 + uT * 0.6 + sin((p.x - p.z) * 0.52 - uT * 0.55) * 1.6), 5.0);
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb += vec3(0.8, 0.93, 1.0) * caustic(vWP) * 0.45 * (1.0 - uNight);`);
  };
  const seabed = new THREE.Mesh(sg, sbedMat);
  seabed.position.y = -6; scene.add(seabed);
}


// =====================================================================
// RIVIÈRE ET CASCADE : ruban d'eau douce qui suit le lit creusé dans le terrain
// (lac du plateau, torrent, bassin de la cascade, rivière jusqu'à l'estuaire) :
// couleur selon la vraie profondeur, vaguelettes entraînées par le courant, reflet du
// ciel, écume des rapides et des berges. Cascade en deux nappes paraboliques,
// écume bouillonnante et rochers moussus au pied, brume.
// =====================================================================
const riverFX = { mist: 0, solids: [] };
{
  const R = RIVER, F = FALLS, P = [], UV = [], FL = [], DP = [], I = [];
  const foot = new THREE.Vector3(F.x + F.dx * 5.3, F.low, F.z + F.dz * 5.3);
  // ruban d'eau : 9 sommets en travers, profondeur réelle par sommet (surface - lit creusé)
  const ACROSS = [-1.12, -0.86, -0.6, -0.3, 0, 0.3, 0.6, 0.86, 1.12];
  const strip = (i0, i1) => {
    const b0 = P.length / 3, NA = ACROSS.length;
    for (let i = i0; i <= i1; i++) {
      const w = R.w[i], nx = -R.tz[i], nz = R.tx[i];
      const sl = i < i1 ? (R.surf[i] - R.surf[i + 1]) / Math.max(0.5, R.s[i + 1] - R.s[i]) : 0;
      for (const sd of ACROSS) {
        const x = R.x[i] + nx * w * sd, z = R.z[i] + nz * w * sd;
        P.push(x, R.surf[i] + 0.02, z); UV.push(sd * w, R.s[i]); FL.push(Math.min(1, sl * 4)); DP.push(R.surf[i] - terrainH(x, z));
      }
      if (i > i0) { const a = b0 + (i - i0 - 1) * NA; for (let k = 0; k < NA - 1; k++) I.push(a + k, a + k + NA, a + k + 1, a + k + 1, a + k + NA, a + k + NA + 1); }
    }
  };
  strip(0, R.fall); strip(R.fall + 1, R.x.length - 1);
  // bassin de la cascade et lac du plateau : disques en anneaux (profondeur par sommet)
  for (const i of [0, R.fall + 1]) {
    const rp = R.w[i] + 0.6, NS = 48, RINGS = [0, 0.3, 0.55, 0.78, 0.92, 1], c0 = P.length / 3, y = R.surf[i] + 0.015;
    for (const rr of RINGS) for (let k = 0; k < NS; k++) {
      const a = k / NS * Math.PI * 2, x = R.x[i] + Math.cos(a) * rp * rr, z = R.z[i] + Math.sin(a) * rp * rr;
      P.push(x, y, z); UV.push(x, z); FL.push(0); DP.push(R.surf[i] - terrainH(x, z));
    }
    for (let r = 0; r < RINGS.length - 1; r++) for (let k = 0; k < NS; k++) {
      const a = c0 + r * NS + k, b = c0 + r * NS + (k + 1) % NS;
      I.push(a, a + NS, b, b, a + NS, b + NS);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setAttribute('aFlow', new THREE.Float32BufferAttribute(FL, 1)); g.setAttribute('aDepth', new THREE.Float32BufferAttribute(DP, 1));
  g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0.0, envMapIntensity: 0.25, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uT: waterT, uNight: WSKY.night, uSky: { value: WSKY.mid }, uFoot: { value: foot } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFlow; attribute float aDepth; varying float vFlow; varying float vDepth; varying vec2 vRU; varying vec3 vRP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = aFlow; vDepth = aDepth; vRU = uv;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uT; uniform float uNight; uniform vec3 uSky; uniform vec3 uFoot;
      varying float vFlow; varying float vDepth; varying vec2 vRU; varying vec3 vRP;
      float rh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float rn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1.0, 0.0)), f.x), mix(rh(i + vec2(0.0, 1.0)), rh(i + vec2(1.0, 1.0)), f.x), f.y); }
      // petites vagues entraînées par le courant (x : travers, y : le long du cours, en mètres)
      float rH(vec2 q, float sp) {
        return rn(vec2(q.x * 0.9, q.y * 0.5 - uT * sp)) * 0.5 + rn(vec2(q.x * 1.9 + 3.1, q.y * 1.2 - uT * sp * 1.4)) * 0.3
             + rn(vec2(q.x * 4.1 - 1.7, q.y * 2.6 - uT * sp * 1.9)) * 0.2;
      }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float sp = 0.7 + vFlow * 4.5, e = 0.12;
        float hx = rH(vRU + vec2(e, 0.0), sp) - rH(vRU - vec2(e, 0.0), sp);
        float hz = rH(vRU + vec2(0.0, e), sp) - rH(vRU - vec2(0.0, e), sp);
        float kk = 1.1 + vFlow * 3.0;
        vec3 np = normalize(vec3(-hx * kk, 1.0, -hz * kk));
        normal = normalize(mix(normal, (viewMatrix * vec4(np, 0.0)).xyz, 0.85));
        float dpt = max(vDepth, 0.0);
        vec3 shallow = vec3(0.20, 0.52, 0.47), deep = vec3(0.02, 0.15, 0.22);
        vec3 col = mix(shallow, deep, smoothstep(0.05, 2.6, dpt));
        // reflet du ciel (Fresnel)
        vec3 vd = normalize(vViewPosition); // vers la caméra (repère vue)
        float fr = pow(1.0 - clamp(dot(normalize(normal), vd), 0.0, 1.0), 4.0);
        col = mix(col, uSky * 0.85, clamp(fr * 0.7, 0.0, 0.6));
        // écume : rapides, berges, pied de la cascade
        float sp2 = 0.7 + vFlow * 4.5;
        float st = smoothstep(0.6, 0.92, rn(vec2(vRU.x * 1.4, vRU.y * 0.35 - uT * sp2)) * 0.6 + rn(vec2(vRU.x * 4.0, vRU.y * 1.3 - uT * sp2 * 1.3)) * 0.4);
        float bank = smoothstep(0.32, 0.02, dpt) * smoothstep(0.35, 0.7, rn(vRP.xz * 1.3 + vec2(uT * 0.25, 0.0)));
        float fd = distance(vRP.xz, uFoot.xz);
        float boil = smoothstep(8.5, 1.5, fd) * smoothstep(0.3, 0.75, rn(vec2(fd * 1.6 - uT * 2.2, atan(vRP.z - uFoot.z, vRP.x - uFoot.x) * 5.0)) * 0.7 + rn(vRP.xz * 2.0 + uT) * 0.3 + smoothstep(5.0, 2.0, fd) * 0.4);
        float foam = clamp(max(max(bank * 0.7, st * (0.12 + vFlow * 1.8)), boil), 0.0, 1.0);
        col = mix(col, vec3(0.94, 0.98, 1.0), foam);
        diffuseColor.rgb = col * (1.0 - uNight * 0.55);
        float a = mix(0.5, 0.95, smoothstep(0.0, 1.5, dpt));
        a = max(a, foam * 0.95) * smoothstep(-0.06, 0.12, vDepth);
        diffuseColor.a = a;`)

  };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.renderOrder = 2; scene.add(mesh);
  riverFX.mesh = mesh;

  // ---- CASCADE : deux nappes d'eau en chute parabolique (vitesse au rebord v0, gravité),
  // stries qui accélèrent en tombant, bords déchirés, eau vitreuse au rebord et blanche en bas
  const W = R.w[R.fall] * 1.12, WB = Math.max(W * 1.25, CAVE_MOUTH.hw + Math.abs(CAVE_MOUTH.x - F.x) + 2.2), drop = F.top - F.low, T = Math.sqrt(2 * drop / 9.81), V0 = 2.6;
  const sheet = (outK, widK, seed, lift) => {
    const NW = 30, NH = 44, fp = [], fu = [], fi = [];
    for (let j = 0; j <= NH; j++) {
      const f = j / NH, out = -0.45 + V0 * T * Math.sqrt(f) * outK, y = F.top + lift - drop * f;
      // la nappe s'évase en tombant (largeur du lit au rebord → rideau large en bas) et ses bords se
      // replient contre la paroi du cirque : vue de côté, aucune ouverture derrière l'eau
      const half = (W + (WB - W) * (1 - Math.pow(1 - Math.min(1, f / 0.42), 2))) * widK;
      for (let i = 0; i <= NW; i++) {
        const u = i / NW - 0.5, lat = u * 2 * half, bow = Math.cos(u * Math.PI) * 0.35 * (1 - f); // nappe bombée au rebord
        const wall = F.rc - Math.sqrt(Math.max(0, F.rc * F.rc - lat * lat)) - 0.25;           // paroi du cirque à cette latérale
        const e = smoothstepJS(0.3, 0.5, Math.abs(u)) * Math.min(1, f / 0.25), o = (out + bow) * (1 - e) + Math.min(out + bow, wall) * e;
        fp.push(F.x + F.dx * o - F.dz * lat, y, F.z + F.dz * o + F.dx * lat);
        fu.push(i / NW, f);
        if (j && i) { const a = (j - 1) * (NW + 1) + i - 1; fi.push(a, a + NW + 1, a + 1, a + 1, a + NW + 1, a + NW + 2); }
      }
    }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2)); fg.setIndex(fi);
    const fm = new THREE.ShaderMaterial({
      uniforms: { uT: waterT, uNight: WSKY.night, uSeed: { value: seed } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uT; uniform float uNight; uniform float uSeed; varying vec2 vU;
        float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
        void main() {
          // nappe PLEINE : eau turquoise profonde et lisse au rebord, qui s'éclaircit puis se strie
          // d'écume blanche en accélérant ; bords à peine effrangés, aucun trou
          float f = vU.y, x = vU.x * 22.0 + uSeed * 13.0;
          float ph = sqrt(f) * 9.0 - uT * 3.2;                       // phase : la chute accélère
          float streak = n(vec2(x, ph * 0.9)) * 0.6 + n(vec2(x * 2.6, ph * 1.7 + 4.0)) * 0.4;
          float fine = n(vec2(x * 6.5, ph * 3.6 + 2.0));
          float rag = 0.025 + 0.05 * n(vec2(f * 14.0 - uT * 2.0, uSeed * 9.0)) + f * 0.035;
          float side = smoothstep(0.0, rag, vU.x) * smoothstep(1.0, 1.0 - rag, vU.x);
          float aer = smoothstep(0.02, 0.8, f);                       // l'eau s'aère en tombant
          vec3 deep = vec3(0.04, 0.30, 0.40), aqua = vec3(0.16, 0.58, 0.64), white = vec3(0.92, 0.97, 1.0);
          vec3 c = mix(deep, aqua, clamp(smoothstep(0.0, 0.4, f) * 0.75 + streak * 0.35, 0.0, 1.0));
          c *= 0.86 + 0.28 * smoothstep(0.35, 0.75, streak);          // filets sombres et clairs
          float foamy = smoothstep(0.5, 0.82, streak * 0.65 + fine * 0.35 + aer * 0.42 - 0.12);
          c = mix(c, white, clamp(foamy * 0.9 + aer * aer * 0.45, 0.0, 1.0));
          c += vec3(0.35, 0.5, 0.5) * smoothstep(0.07, 0.0, f) * (0.5 + 0.5 * n(vec2(x * 0.7, uT * 1.5))); // reflet vitreux du rebord
          c *= 0.8 + 0.2 * sin(vU.x * 3.14159);                       // nappe bombée : bords plus sombres
          c *= 1.0 - uNight * 0.6;
          float a = side * (0.94 + 0.06 * streak) * smoothstep(0.0, 0.012, f) * (1.0 - smoothstep(0.93, 1.0, f) * 0.6);
          gl_FragColor = vec4(c, clamp(a, 0.0, 0.98));
        }`,
    });
    const mesh = new THREE.Mesh(fg, fm); mesh.frustumCulled = false; scene.add(mesh); return mesh;
  };
  const back = sheet(0.9, 0.88, 0.37, 0.02), front = sheet(1.0, 1.0, 0.0, 0.05);
  back.renderOrder = 3; front.renderOrder = 4;
  riverFX.fall = front; riverFX.fallBack = back;
  // ---- écume bouillonnante au pied de la chute (disque animé)
  const fmF = new THREE.ShaderMaterial({
    uniforms: { uT: waterT, uNight: WSKY.night }, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; uniform float uNight; varying vec2 vU;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        vec2 p = vU * 2.0 - 1.0; float r = length(p), an = atan(p.y, p.x);
        float rings = n(vec2(r * 9.0 - uT * 2.6, an * 4.0)) * 0.6 + n(vec2(p * 6.0 + uT * 0.7)) * 0.4;
        float a = smoothstep(1.0, 0.35, r) * smoothstep(0.35, 0.7, rings + 0.25 * (1.0 - r));
        gl_FragColor = vec4(vec3(0.95, 0.98, 1.0) * (1.0 - uNight * 0.6), a * 0.9);
      }`,
  });
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(W * 3.4, W * 3.4), fmF);
  foam.rotation.x = -Math.PI / 2; foam.position.set(foot.x, F.low + 0.07, foot.z); foam.renderOrder = 3; scene.add(foam);
  // ---- rochers moussus : au rebord, de part et d'autre de la chute, et dans le bassin
  const rockG = new THREE.DodecahedronGeometry(1, 1); {
    const p = rockG.attributes.position; for (let i = 0; i < p.count; i++) { const s = 0.82 + 0.3 * vnoise(p.getX(i) * 2.1 + 5, p.getZ(i) * 2.1 + p.getY(i)); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.8, p.getZ(i) * s); } rockG.computeVertexNormals();
  }
  const rockM = matC(0x8f8a7e, { roughness: 0.95, flatShading: true }), mossM = matC(0x55703a, { roughness: 1, flatShading: true });
  const boulder = (x, y, z, s, ry, moss, solid) => {
    const r = new THREE.Mesh(rockG, rockM); r.position.set(x, y, z); r.scale.set(s, s, s); r.rotation.set(0, ry, 0.2); r.castShadow = r.receiveShadow = true; scene.add(r);
    if (moss) { const c = new THREE.Mesh(rockG, mossM); c.position.set(x, y + s * 0.42, z); c.scale.set(s * 0.82, s * 0.32, s * 0.82); c.rotation.y = ry; scene.add(c); }
    if (solid) riverFX.solids.push([x, y - s * 0.6, z, s * 0.7, s * 0.7, s * 1.3]); // collisions créées plus tard (moteur pas encore prêt)
  };
  const lat = (k) => [-F.dz * k, F.dx * k];
  for (const sd of [-1, 1]) { const [lx, lz] = lat(sd * (W + 1.6)); boulder(F.x + lx, F.top - 0.5, F.z + lz, 1.5, sd, true, false); const [mx, mz] = lat(sd * (W + 3.6)); boulder(F.x + mx - F.dx * 2, F.top - 0.6, F.z + mz - F.dz * 2, 2.0, sd * 2, true, false); }
  const PR = R.w[R.fall + 1];
  for (const [a, s] of [[0.9, 1.6], [2.3, 1.2], [-0.9, 1.4], [-2.4, 1.9], [3.0, 1.1]]) {
    const ang = Math.atan2(F.dz, F.dx) + a, x = F.px + Math.cos(ang) * (PR - 0.6), z = F.pz + Math.sin(ang) * (PR - 0.6);
    boulder(x, F.low + 0.15, z, s, a * 3, s > 1.3, true);
  }
  // pied de la chute : point d'impact (pour la brume et l'écume)
  riverFX.foot = foot;
}
// =====================================================================
// Plongée : VOLUME d'eau visible sous la surface — particules en suspension
// (neige marine) + rais de lumière qui descendent du ciel. Brouillard bleu
// dense déjà géré par la caméra (camUnderwater). Tout n'est visible qu'immergé.
// =====================================================================
const UW_FOG_NEAR = 0.1, UW_FOG_FAR = 20; // assez dense : le fond se fond dans l'eau à ~6 m
const UW_N = 130;
const uwPos = new Float32Array(UW_N * 3);
const uwSeed = [];
for (let i = 0; i < UW_N; i++) uwSeed.push({ x: MR() * 34 - 17, y: MR() * 7 - 5.2, z: MR() * 34 - 17, vx: 0.14 + MR() * 0.22, vy: -(0.04 + MR() * 0.1), vz: 0.1 + MR() * 0.2, ph: MR() * 9 });
const uwGeo = new THREE.BufferGeometry();
uwGeo.setAttribute('position', new THREE.BufferAttribute(uwPos, 3));
const uwMat = new THREE.PointsMaterial({ color: 0xd4f0f7, size: 0.055, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, map: canvasTex((g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); }, 64), alphaTest: 0.01 });
const uwPts = new THREE.Points(uwGeo, uwMat);
uwPts.frustumCulled = false; uwPts.visible = false; uwPts.renderOrder = 5;
scene.add(uwPts);
let uwTop = 0; // surface au-dessus de la caméra en plongée (0 = mer, sinon rivière)
const uwWrap = (v, r) => { v = (v + r) % (2 * r); return v - r; };
// rais : plans verticaux additifs dégradés, plus présents du côté du soleil
const uwRayTex = canvasTex((g, s) => {
  const gr = g.createLinearGradient(0, 0, 0, s);
  // fondu en haut ET en bas : le bord supérieur du plan ne doit jamais tracer
  // une arête lumineuse dure sous la surface (vu en plongée)
  gr.addColorStop(0, 'rgba(198,236,255,0)');
  gr.addColorStop(0.16, 'rgba(198,236,255,0.55)');
  gr.addColorStop(0.55, 'rgba(150,215,240,0.16)');
  gr.addColorStop(1, 'rgba(150,215,240,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  // bords horizontaux fondus pour ne jamais voir de rectangle net
  const gw = g.createLinearGradient(0, 0, s, 0);
  gw.addColorStop(0, 'rgba(0,0,0,1)'); gw.addColorStop(0.25, 'rgba(0,0,0,0)');
  gw.addColorStop(0.75, 'rgba(0,0,0,0)'); gw.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = gw; g.fillRect(0, 0, s, s);
}, 128);
const UW_RAYS = 6;
const uwRays = [];
for (let i = 0; i < UW_RAYS; i++) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2 + (i % 3) * 1.3, 8.4),
    new THREE.MeshBasicMaterial({ map: uwRayTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })
  );
  m.position.y = -4.7; // haut du rais sous la surface (-0,3) jusqu'au fond
  m.visible = false; m.renderOrder = 4;
  scene.add(m);
  uwRays.push({ m, r: 4 + MR() * 10, av: (MR() - 0.5) * 0.05, ph: MR() * 9 });
}
function updateUnderwaterFX() {
  const on = camUnderwater;
  uwMat.opacity = on ? 0.5 * (1 - nightF * 0.75) : 0;
  uwPts.visible = on;
  for (const r of uwRays) r.m.visible = on;
  // les nuages sont des sprites sans brouillard triés « plus proches » que le
  // plan d'eau : sous l'eau ils se dessineraient PAR-DESSUS la surface (fantômes
  // blancs). Physiquement, depuis le fond, on ne les voit pas (réflexion totale
  // interne) — on les masque en plongée.
  for (const c of clouds) c.visible = !on;
  if (!on) return;
  const t = waterT.value;
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
  // particules : dérive lente, repliées dans une boîte autour de la caméra
  for (let i = 0; i < UW_N; i++) {
    const s = uwSeed[i];
    uwPos[i * 3] = cx + uwWrap(s.x + t * s.vx, 8.5) + Math.sin(t * 0.4 + s.ph) * 0.5;
    uwPos[i * 3 + 1] = Math.min(uwTop - 0.1, cy + uwWrap(s.y + t * s.vy, 3.0));
    uwPos[i * 3 + 2] = cz + uwWrap(s.z + t * s.vz, 8.5) + Math.cos(t * 0.37 + s.ph * 1.3) * 0.5;
  }
  uwGeo.attributes.position.needsUpdate = true;
  // rais : autour de la caméra, plus forts du côté du soleil, face à la caméra
  const sunA = Math.atan2(WSKY.sun.x, WSKY.sun.z);
  for (let i = 0; i < UW_RAYS; i++) {
    const r = uwRays[i];
    const a = sunA + Math.sin(t * 0.07 + r.ph) * 1.5 + (i - (UW_RAYS - 1) / 2) * 0.55;
    const rr = r.r * (0.7 + 0.3 * Math.sin(t * 0.11 + r.ph * 2.1));
    const x = cx + Math.sin(a) * rr, z = cz + Math.cos(a) * rr;
    r.m.position.x = x; r.m.position.z = z; r.m.position.y = uwTop - 4.7;
    r.m.rotation.y = Math.atan2(cx - x, cz - z);
    r.m.material.opacity = (0.38 + 0.20 * Math.sin(t * 0.5 + r.ph)) * (1 - nightF) * (0.4 + 0.6 * Math.max(WSKY.sun.y, 0));
  }
}

// =====================================================================
// DÉCORS LOINTAINS (hors map) : îles à relief et plages, pitons rocheux, arches, icebergs, phares,
// chaînes de montagnes à l'horizon. Purement visuels (aucun collider) : les joueurs
// restent bloqués à WORLD_R. Tout est fusionné en 3 maillages (relief lisse, détails facettés,
// écume/lagon translucides) => 3 appels de rendu. Les couleurs sont fondues vers la brume de
// l'horizon avec la distance (perspective atmosphérique).
// =====================================================================
{
  const FR = mulberry32(20261030);
  const fr = (a = 1, b) => (b === undefined ? FR() * a : a + FR() * (b - a));
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mixN = (a, b, t) => a + (b - a) * t;
  const HAZE = new THREE.Color(0xc4e4f7);
  let HZ = 0; // part de brume appliquée aux couleurs en cours de création
  const hazeFor = (d, mx = 0.7) => Math.pow(Math.min(1, Math.max(0, (d - 450) / 5200)), 0.85) * mx;
  const _c = new THREE.Color(), _c2 = new THREE.Color();
  const colOf = (hex) => _c.setHex(hex);
  // ---- tampons ----
  const T = { p: [], c: [], i: [] };                 // relief lisse (indexé)
  const PR = { p: [], c: [] };                       // détails facettés (non indexé)
  const FO = { p: [], c: [], i: [] };                // écume / lagon (RGBA)
  function pushCol(arr, c, j = 1) { arr.push(c.r * j, c.g * j, c.b * j); }
  function hazeCol(c) { return HZ > 0 ? c.lerp(HAZE, HZ) : c; }
  // ---- primitives pour les détails (non indexées) ----
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _sc = new THREE.Vector3();
  const mk = {
    cyl: (seg) => new THREE.CylinderGeometry(1, 1, 1, seg, 1).translate(0, 0.5, 0),
    cone: (seg) => new THREE.ConeGeometry(1, 1, seg, 1).translate(0, 0.5, 0),
    box: () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    ico: (d) => new THREE.IcosahedronGeometry(1, d),
  };
  const gcache = {};
  const geo = (k, s) => gcache[k + s] || (gcache[k + s] = (() => { const g = mk[k](s); return g.index ? g.toNonIndexed() : g; })());
  function add(kind, seg, x, y, z, sx, sy, sz, hex, ry = 0, rx = 0, rz = 0, jit = 0.06) {
    const g = geo(kind, seg), pa = g.attributes.position;
    _e.set(rx, ry, rz); _q.setFromEuler(_e); _p.set(x, y, z); _sc.set(sx, sy, sz); _m.compose(_p, _q, _sc);
    const base = new THREE.Color(hex);
    for (let f = 0; f < pa.count; f += 3) {            // une teinte par face (rendu facetté)
      const j = 1 - jit + FR() * jit * 2;
      _c2.copy(base).multiplyScalar(j); hazeCol(_c2);
      for (let k = 0; k < 3; k++) { _p.fromBufferAttribute(pa, f + k).applyMatrix4(_m); PR.p.push(_p.x, _p.y, _p.z); pushCol(PR.c, _c2); }
    }
  }
  function tri(a, b, c, hex, j = 0.05) { // triangle double face
    _c2.setHex(hex).multiplyScalar(1 - j + FR() * j * 2); hazeCol(_c2);
    for (const v of [a, b, c, c, b, a]) { PR.p.push(v[0], v[1], v[2]); pushCol(PR.c, _c2); }
  }
  // ---- relief polaire lisse ----
  // hf(x, z) -> hauteur ; cf(x, z, h, slope, out) -> couleur
  function polarMesh(cx, cz, rcf, nr, ns, dnMax, hf, cf) {
    const base = T.p.length / 3;
    const tmp = new THREE.Color();
    for (let i = 0; i <= nr; i++) {
      const dn = dnMax * Math.pow(i / nr, 0.85);
      for (let j = 0; j < ns; j++) {
        const a = (j / ns) * Math.PI * 2, rho = dn * rcf(a);
        const x = cx + Math.cos(a) * rho, z = cz + Math.sin(a) * rho;
        const h = hf(x, z);
        const sl = (Math.abs(hf(x + 3, z) - h) + Math.abs(hf(x, z + 3) - h)) / 3;
        cf(x, z, h, sl, dn, tmp); hazeCol(tmp);
        T.p.push(x, h, z); pushCol(T.c, tmp);
      }
    }
    for (let i = 0; i < nr; i++) for (let j = 0; j < ns; j++) {
      const a = base + i * ns + j, b = base + i * ns + (j + 1) % ns, c = base + (i + 1) * ns + j, d = base + (i + 1) * ns + (j + 1) % ns;
      if (i === 0) T.i.push(a, c, d); else T.i.push(a, c, b, b, c, d);
    }
  }
  // anneau d'écume + lagon turquoise suivant le trait de côte (alpha déduit de la hauteur du relief)
  function shoreMesh(cx, cz, rcf, ns, dn0, dn1, rows, hf) {
    const base = FO.p.length / 3;
    for (let i = 0; i <= rows; i++) {
      const dn = mixN(dn0, dn1, i / rows);
      for (let j = 0; j < ns; j++) {
        const a = (j / ns) * Math.PI * 2, rho = dn * rcf(a), x = cx + Math.cos(a) * rho, z = cz + Math.sin(a) * rho;
        const h = hf(x, z);
        const foam = sst(-1.1, -0.08, h) * (1 - sst(0.05, 0.7, h));
        const lag = sst(-4.2, -0.3, h) * (1 - sst(-0.1, 0.4, h));
        const al = Math.max(foam * 0.9, lag * 0.42);
        const k = Math.min(1, foam * 1.2);
        _c2.setRGB(mixN(0.26, 1.0, k), mixN(0.82, 1.0, k), mixN(0.8, 1.0, k));
        // la couleur est en espace linéaire (comme le reste) : on la garde claire pour que la brume ne la délave pas
        FO.p.push(x, 0.07, z); FO.c.push(_c2.r, _c2.g, _c2.b, al * (1 - HZ * 0.6));
      }
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < ns; j++) {
      const a = base + i * ns + j, b = base + i * ns + (j + 1) % ns, c = base + (i + 1) * ns + j, d = base + (i + 1) * ns + (j + 1) % ns;
      FO.i.push(a, c, b, b, c, d);
    }
  }
  function foamDisc(x, z, r0, r1, a0 = 0.8, seg = 20) { // écume simple autour d'un piton / iceberg / bateau
    const base = FO.p.length / 3;
    for (let k = 0; k < 2; k++) for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2, r = k ? r1 : r0;
      FO.p.push(x + Math.cos(a) * r, 0.07, z + Math.sin(a) * r); FO.c.push(1, 1, 1, k ? 0 : a0 * (1 - HZ * 0.6));
    }
    for (let j = 0; j < seg; j++) { const a = base + j, b = base + (j + 1) % seg, c = base + seg + j, d = base + seg + (j + 1) % seg; FO.i.push(a, c, b, b, c, d); }
  }
  // ---- végétation ----
  const CONIF = [0x2f8f46, 0x3aa052, 0x287a3c, 0x4aa64a];
  const BROAD = [0x5cb348, 0x4aa13c, 0x7bc652, 0x68b845];
  function conifer(x, y, z, k, snow = false) {
    const g = CONIF[Math.floor(fr(CONIF.length))];
    add('cyl', 5, x, y, z, 0.3 * k, 1.5 * k, 0.3 * k, 0x6b4a2b);
    add('cone', 7, x, y + 0.9 * k, z, 1.7 * k, 2.6 * k, 1.7 * k, g, fr(6));
    add('cone', 7, x, y + 2.4 * k, z, 1.3 * k, 2.4 * k, 1.3 * k, g, fr(6));
    add('cone', 7, x, y + 3.8 * k, z, 0.85 * k, 2.2 * k, 0.85 * k, g, fr(6));
    if (snow) add('cone', 7, x, y + 4.6 * k, z, 0.62 * k, 1.4 * k, 0.62 * k, 0xf4f8ff, fr(6));
  }
  function broadleaf(x, y, z, k) {
    add('cyl', 5, x, y, z, 0.32 * k, 2.2 * k, 0.32 * k, 0x7a5a38);
    const g = BROAD[Math.floor(fr(BROAD.length))];
    add('ico', 0, x, y + 3.2 * k, z, 1.9 * k, 1.5 * k, 1.9 * k, g, fr(6));
    add('ico', 0, x + fr(-0.8, 0.8) * k, y + 4.1 * k, z + fr(-0.8, 0.8) * k, 1.35 * k, 1.15 * k, 1.35 * k, BROAD[Math.floor(fr(BROAD.length))], fr(6));
  }
  function palm(x, y, z, k) {
    const lean = fr(-0.35, 0.35), dir = fr(6.28), hh = 1.5 * k;
    let px = x, py = y, pz = z;
    for (let s = 0; s < 3; s++) { // tronc légèrement courbé
      add('cyl', 5, px, py, pz, 0.26 * k * (1 - s * 0.15), hh, 0.26 * k * (1 - s * 0.15), 0x8a6a44, 0, Math.sin(dir) * lean * 0.5, Math.cos(dir) * lean * 0.5);
      px += Math.cos(dir) * lean * hh * 0.5; pz += Math.sin(dir) * lean * hh * 0.5; py += hh * 0.97;
    }
    for (let i = 0; i < 7; i++) {
      const a = i * (Math.PI * 2 / 7) + fr(0.3);
      add('box', 0, px + Math.cos(a) * 0.5 * k, py - 0.15 * k, pz + Math.sin(a) * 0.5 * k, 2.7 * k, 0.1 * k, 0.6 * k, i % 2 ? 0x3f9f43 : 0x54b04a, -a, 0, -0.5);
    }
    add('ico', 0, px, py - 0.1 * k, pz, 0.28 * k, 0.28 * k, 0.28 * k, 0x6b4a2b);
  }
  function cactus(x, y, z, k) { add('cyl', 6, x, y, z, 0.35 * k, 3 * k, 0.35 * k, 0x3f8f4a); add('cyl', 5, x + 0.5 * k, y + 1.2 * k, z, 0.2 * k, 1.1 * k, 0.2 * k, 0x3f8f4a); }
  function boulder(x, y, z, k, hex) { add('ico', 0, x, y, z, k * 1.3, k * 0.8, k, hex, fr(6)); }
  // ---- piton rocheux facetté ----
  function spire(x, z, R, H, cap) {
    const rings = 7, seg = 8, ph = fr(6.28), pts = [];
    for (let r = 0; r <= rings; r++) {
      const t = r / rings, y = mixN(-6.5, H, t), rad = R * (1 - Math.pow(t, 1.15) * 0.88) * (r === rings ? 0.18 : 1);
      const ring = [];
      for (let s = 0; s < seg; s++) { const a = ph + (s / seg) * Math.PI * 2, jr = rad * (0.78 + FR() * 0.44); ring.push([x + Math.cos(a) * jr, y + (FR() - 0.5) * 1.2, z + Math.sin(a) * jr]); }
      pts.push(ring);
    }
    for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) {
      const a = pts[r][s], b = pts[r][(s + 1) % seg], c = pts[r + 1][s], d = pts[r + 1][(s + 1) % seg];
      const yy = (a[1] + c[1]) * 0.5, hex = yy < 1.2 ? 0x565b62 : (s % 2 ? 0x8e9196 : 0x7c8189);
      tri(a, c, b, hex); tri(b, c, d, hex);
    }
    if (cap) {
      const top = pts[rings - 1];
      for (let s = 0; s < seg; s++) tri([x, H + 0.3, z], top[s], top[(s + 1) % seg], 0x6cc04a);
      conifer(x, H - 0.2, z, fr(0.8, 1.3));
    }
  }
  // ---- îles ----
  function island(cx, cz, R, type) {
    const seed = fr(300), dist = Math.hypot(cx, cz);
    HZ = hazeFor(dist, 0.62);
    const rcf = (a) => R * (0.82 + 0.34 * vnoise(Math.cos(a) * 1.7 + seed, Math.sin(a) * 1.7 + seed * 0.7));
    const Hrel = (type === 'rock' ? fr(26, 46) : type === 'snow' ? fr(30, 60) : type === 'sand' ? fr(6, 12) : fr(14, 34)) * (0.55 + R / 140);
    const hf = (x, z) => {
      const dx = x - cx, dz = z - cz, rho = Math.hypot(dx, dz), a = Math.atan2(dz, dx), dn = rho / rcf(a);
      const land = sst(0.98, 0.70, dn);
      let h = -6.5 + 7.5 * Math.pow(land, 0.92);
      const ridge = Math.pow(1 - Math.abs(2 * fbm(x * 0.013 + seed, z * 0.013 + seed) - 1), type === 'rock' || type === 'snow' ? 1.4 : 2.2);
      const hills = fbm(x * 0.02 + seed * 1.3, z * 0.02 + seed);
      let rel = type === 'sand' ? (0.4 + 0.6 * hills) * (0.6 + 0.4 * Math.sin(x * 0.07 + z * 0.04 + seed * 3)) : (0.45 * hills + 0.7 * ridge);
      rel *= Hrel * sst(0.74, 0.12, dn);
      h += rel * sst(0.05, 0.6, land) + 0.7 * (fbm(x * 0.13, z * 0.13) - 0.5) * land;
      return h;
    };
    const cf = (x, z, h, sl, dn, out) => {
      const n = fbm(x * 0.06, z * 0.06), n2 = fbm(x * 0.017 + 5, z * 0.017);
      if (h < -0.6) { out.setHex(h < -3 ? 0xc9b57c : 0xddca90); return; }
      if (type === 'rock') {
        out.setHex(h < 1.4 + n ? 0xe2d3a0 : (Math.floor(h * 0.45 + n * 2) % 2 ? 0x8e9196 : 0x7a7f87)); if (h > Hrel * 0.62) out.lerp(_c2.setHex(0xa8a39a), 0.5); return;
      }
      if (type === 'sand') { out.setHex(h < 1.2 + n * 0.6 ? 0xf0dc9c : 0xe8c47a).lerp(_c2.setHex(0xd2a05a), sst(0.35, 0.8, n2) * 0.5); if (sl > 0.55) out.lerp(_c2.setHex(0xb08a56), 0.5); return; }
      // plage -> prairie -> forêt -> roche -> neige
      if (h < 1.5 + n * 0.9) out.setHex(h < 0.7 ? 0xe3d194 : 0xf0dc9c);
      else if (type === 'snow') out.setHex(0x9db890).lerp(_c2.setHex(0xf4f8ff), sst(0.1, 0.35, (h - 3) / Hrel + n * 0.2));
      else {
        out.setHex(0x76cc4a).lerp(_c2.setHex(0x4fae3f), n); out.lerp(_c2.setHex(0x2f8a3c), sst(0.4, 0.8, n2) * 0.55);
        out.lerp(_c2.setHex(0xb59a62), sst(0.62, 0.9, (h - 1.5) / Hrel) * 0.55); // sommet sec
      }
      if (sl > 0.7) out.lerp(_c2.setHex(0x8e9196), Math.min(1, (sl - 0.7) * 1.6));
      if (type === 'snow' && h > Hrel * 0.75) out.lerp(_c2.setHex(0xffffff), 0.7);
    };
    const ns = R > 90 ? 84 : 64;
    polarMesh(cx, cz, rcf, 26, ns, 1.35, hf, cf);
    shoreMesh(cx, cz, rcf, ns * 2, 0.62, 1.22, 22, hf);
    // végétation / rochers posés sur le relief
    const count = type === 'rock' ? 12 : Math.floor(R * (type === 'sand' ? 0.25 : 0.9));
    for (let t = 0, n = 0; n < count && t < count * 6; t++) {
      const a = fr(Math.PI * 2), dn = Math.sqrt(FR()) * 0.74, x = cx + Math.cos(a) * dn * rcf(a), z = cz + Math.sin(a) * dn * rcf(a);
      const h = hf(x, z), sl = (Math.abs(hf(x + 2, z) - h) + Math.abs(hf(x, z + 2) - h)) / 2;
      if (h < 1.3 || sl > 0.65) continue;
      const clump = fbm(x * 0.03 + seed, z * 0.03); if (type !== 'sand' && clump < 0.4) continue;
      const k = fr(1.5, 2.8);
      if (type === 'sand') { if (FR() < 0.5) palm(x, h - 0.2, z, k); else cactus(x, h - 0.1, z, k); }
      else if (type === 'snow') { if (h < Hrel * 0.8) conifer(x, h - 0.2, z, k, true); }
      else if (type === 'rock') boulder(x, h, z, fr(1.5, 4), 0x7c8189);
      else if (h < 4.5 && FR() < 0.35) palm(x, h - 0.2, z, k); else if (FR() < 0.62) conifer(x, h - 0.2, z, k); else broadleaf(x, h - 0.2, z, k * 1.1);
      n++;
    }
    for (let t = 0; t < 10; t++) { // rochers de plage
      const a = fr(Math.PI * 2), rr = rcf(a) * fr(0.66, 0.8), x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr, h = hf(x, z);
      if (h > -0.3 && h < 1.8) boulder(x, h - 0.1, z, fr(0.8, 2.2), 0x8e9196);
    }
    return { hf, rcf, Hrel };
  }
  function lighthouse(isl, cx, cz, R) {
    let best = null;
    for (let t = 0; t < 40; t++) { const a = fr(6.28), r = R * fr(0.1, 0.5), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, h = isl.hf(x, z); if (!best || h > best.h) best = { x, z, h }; }
    const { x, z, h } = best;
    add('cyl', 10, x, h - 0.3, z, 5.5, 3, 5.5, 0xd8d3c8);                 // maison du gardien
    add('cone', 10, x, h + 2.7, z, 6.2, 2.6, 6.2, 0xb53030);
    for (let k = 0; k < 4; k++) add('cyl', 12, x + 5, h - 0.3 + k * 4.4, z, 3.1 - k * 0.32, 4.4, 3.1 - k * 0.32, k % 2 ? 0xd94040 : 0xf6f4ee);
    add('cyl', 12, x + 5, h + 17.3, z, 3.2, 0.7, 3.2, 0x44484f);          // galerie
    add('cyl', 10, x + 5, h + 18, z, 1.9, 2.6, 1.9, 0xfff0a8);            // lanterne
    add('cone', 10, x + 5, h + 20.6, z, 2.6, 2.6, 2.6, 0xb53030);
  }
  // ---- création ----
  const typesPool = ['green', 'green', 'green', 'green', 'sand', 'rock', 'snow', 'green'];
  const spots = [];
  function spot(r, dMin, dMax, tries = 80) {
    for (let t = 0; t < tries; t++) {
      const a = fr(Math.PI * 2), d = 420 + fr(dMin, dMax) + r; // 420 = rayon max. de la côte ; dMin/dMax = écart au-delà du rivage
      const x = Math.cos(a) * d * OVAL_X, z = Math.sin(a) * d * OVAL_Z;
      if (spots.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + r + 30)) { spots.push({ x, z, r }); return { x, z, a }; }
    }
    return null;
  }
  // ---- chaînes de montagnes à l'horizon (relief en crêtes, brume forte) ----
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 + fr(-0.2, 0.2), d = fr(4300, 6800), R = fr(900, 1700), Hm = fr(420, 950), seed = fr(500);
    const mx = Math.cos(a) * d, mz = Math.sin(a) * d; HZ = hazeFor(d, 0.72);
    const rcf = (an) => R * (0.8 + 0.4 * vnoise(Math.cos(an) * 1.3 + seed, Math.sin(an) * 1.3 + seed));
    const hf = (x, z) => {
      const dn = Math.hypot(x - mx, z - mz) / rcf(Math.atan2(z - mz, x - mx));
      const mask = sst(1.0, 0.05, dn);
      const ridge = Math.pow(1 - Math.abs(2 * fbm(x * 0.0035 + seed, z * 0.0035 + seed) - 1), 1.5);
      const det = fbm(x * 0.012 + seed, z * 0.012);
      return -6.5 + (Hm * Math.pow(mask, 1.25)) * (0.35 + 0.7 * ridge) * (0.85 + 0.3 * det);
    };
    const cf = (x, z, h, sl, dn, out) => {
      const t = (h + 6.5) / Hm;
      out.setHex(t < 0.18 ? 0x3d7b4a : t < 0.4 ? 0x6e8a6a : 0x7d838d).lerp(_c2.setHex(0x9aa0a8), sst(0.4, 0.7, t) * 0.5);
      if (t > 0.5 && sl < 1.6) out.lerp(_c2.setHex(0xffffff), sst(0.5, 0.7, t + (fbm(x * 0.01, z * 0.01) - 0.5) * 0.3) * 0.95);
      if (sl > 1.4) out.lerp(_c2.setHex(0x6c727b), 0.4);
    };
    polarMesh(mx, mz, rcf, 30, 72, 1.15, hf, cf);
  }
  HZ = 0;
  // ---- assemblage ----
  const mats = (smooth) => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: !smooth, roughness: 0.95 });
  const addMesh = (p, c, idx, material, order = 0) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, c === FO.c ? 4 : 3));
    if (idx) g.setIndex(idx);
    g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = order; scene.add(m);
  };
  addMesh(T.p, T.c, T.i, mats(true));
  addMesh(PR.p, PR.c, null, mats(false));
  addMesh(FO.p, FO.c, FO.i, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 2);
}

// Nuages — cumulus stylisés en vrai relief : bourrelets ronds empilés en dôme, base
// plate ombrée, éclairage en aplats doux (sommet éclatant, flancs, ventre bleuté),
// liseré argenté quand le soleil est derrière, et voile d'horizon au loin.
const clouds = [];
const CLOUD_U = {
  sunDir: { value: new THREE.Vector3(0.5, 0.7, 0.35).normalize() },
  cLit: { value: new THREE.Color(0xffffff) }, cMid: { value: new THREE.Color(0xd6e2f6) }, cShade: { value: new THREE.Color(0x93a8d4) },
  cRim: { value: new THREE.Color(0xffffff) }, cHaze: { value: new THREE.Color(0xa6dcff) }, lin: { value: 0 },
};
const CLOUD_MAT = new THREE.ShaderMaterial({
  uniforms: CLOUD_U, fog: false,
  vertexShader: `attribute float ch; varying vec3 vN; varying vec3 vW; varying float vH;
    void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vH = ch; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform vec3 sunDir; uniform vec3 cLit; uniform vec3 cMid; uniform vec3 cShade; uniform vec3 cRim; uniform vec3 cHaze; uniform float lin;
    varying vec3 vN; varying vec3 vW; varying float vH;
    void main(){
      vec3 n = normalize(vN), v = normalize(cameraPosition - vW), l = normalize(sunDir);
      // lumière : soleil enveloppant + ciel par le haut, découpée en 3 aplats aux bords doux
      float lt = mix(dot(n, l) * 0.5 + 0.5, n.y * 0.5 + 0.5, 0.45);
      lt *= mix(0.62, 1.0, smoothstep(0.0, 0.5, vH)); // ventre plus sombre
      vec3 c = mix(cShade, cMid, smoothstep(0.4, 0.47, lt));
      c = mix(c, cLit, smoothstep(0.63, 0.69, lt));
      // liseré argenté sur le contour, beaucoup plus fort à contre-jour
      float fr = pow(1.0 - max(dot(n, v), 0.0), 4.0);
      float back = pow(max(dot(-v, l), 0.0), 4.0);
      c += cRim * fr * (0.06 + 0.8 * back) * smoothstep(0.1, 0.5, vH);
      // dessous qui reçoit la lumière renvoyée par la mer
      c += cHaze * 0.08 * max(-n.y, 0.0);
      // voile d'horizon : les nuages lointains se fondent dans le ciel
      float d = length(cameraPosition - vW);
      c = mix(c, cHaze, smoothstep(700.0, 2600.0, d) * 0.55);
      if (lin < 0.5) c = pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));
      gl_FragColor = vec4(c, 0.0); // alpha 0 : pas de contour cartoon sur les nuages
    }`,
});
{
  const DET = LOWQ ? 1 : 2;
  const unit = new THREE.IcosahedronGeometry(1, DET);
  const hsh = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
  // un nuage = une liste de boules [x, y, z, r] fusionnées, base aplatie à y = 0
  const build = (puffs) => {
    let H = 1, W = 1, D = 1; for (const [x, y, z, r] of puffs) { H = Math.max(H, y + r); W = Math.max(W, Math.abs(x) + r); D = Math.max(D, Math.abs(z) + r); }
    const geos = puffs.map(([px, py, pz, r, sq = 1]) => {
      const g = unit.clone(), P = g.attributes.position, N = new Float32Array(P.count * 3), C = new Float32Array(P.count);
      const sd = px * 0.37 + pz * 0.11;
      for (let i = 0; i < P.count; i++) {
        let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        // bosses douces : chaque boule n'est pas parfaitement ronde
        const k = 1 + 0.05 * Math.sin(x * 3.1 + sd) * Math.sin(y * 2.7 + sd * 1.7) + 0.03 * Math.sin(z * 4.3 - sd);
        let nx = x, ny = y, nz = z;
        x = px + x * r * k; y = py + y * r * k * sq; z = pz + z * r * k; ny /= sq;
        if (y < 0) { const f = Math.min(1, -y / (r * 0.35)); y = -1.5 * hsh(x, 0, z); nx *= 1 - f; nz *= 1 - f; ny = ny * (1 - f) - f; } // dessous plat
        // normale mêlée à celle de l'amas entier : le nuage s'éclaire comme un seul volume
        // bosselé, et non comme une grappe de boules séparées
        const bx = x / W, by = (Math.max(y, 0) - H * 0.25) / H - (y <= 0 ? 0.8 : 0), bz = z / D, bl = Math.hypot(bx, by, bz) || 1;
        nx = nx * 0.4 + bx / bl * 0.6; ny = ny * 0.4 + by / bl * 0.6; nz = nz * 0.4 + bz / bl * 0.6;
        const nl = Math.hypot(nx, ny, nz) || 1;
        P.setXYZ(i, x, y, z); N[i * 3] = nx / nl; N[i * 3 + 1] = ny / nl; N[i * 3 + 2] = nz / nl; C[i] = Math.max(0, y) / H;
      }
      g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('ch', new THREE.BufferAttribute(C, 1));
      return g;
    });
    const g = mergeGeometries(geos); geos.forEach((x) => x.dispose()); g.computeBoundingSphere(); return g;
  };
  // cumulus en chou-fleur : un cœur de grosses boules, puis des bourrelets répartis sur
  // un demi-ellipsoïde (plus gros au sommet), la base reste large et plate
  const cumulus = (W, H, D) => {
    const out = [], nc = Math.max(2, Math.round(W / 45));
    for (let i = 0; i < nc; i++) { const u = i / (nc - 1) * 2 - 1; out.push([u * W * 0.55, H * 0.28, rand(-0.15, 0.15) * D, H * rand(0.55, 0.65) * (1 - Math.abs(u) * 0.25)]); }
    const ns = Math.round(10 + W / 9);
    for (let i = 0; i < ns; i++) {
      const sy = Math.pow((i + 0.5) / ns, 0.8), ph = i * 2.39996 + rand(-0.2, 0.2), rr = Math.sqrt(1 - sy * sy);
      const sx = Math.cos(ph) * rr, sz = Math.sin(ph) * rr;
      out.push([sx * W * 0.78, sy * H * 0.72 + H * 0.06, sz * D * 0.7, H * rand(0.24, 0.34) * (0.75 + 0.45 * sy) * (1 - Math.abs(sx) * 0.25)]);
    }
    return out;
  };
  // nappe étirée (stratocumulus) : longue, basse, bosselée
  const nappe = (W) => {
    const out = [], n = Math.round(W / 15);
    for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, r = rand(24, 34) * (1 - Math.abs(u) * 0.4); out.push([u * W, r * 0.25 + rand(0, 6), rand(-14, 14), r, rand(0.6, 0.8)]); }
    for (let i = 0; i < 4; i++) { const u = rand(-0.7, 0.7); out.push([u * W, 10, rand(-10, 10), rand(36, 46), 0.45]); } // cœur bas qui soude la nappe
    return out;
  };
  const n = LOWQ ? 12 : 18;
  for (let i = 0; i < n; i++) {
    const kind = i % 6 === 5 ? 'nappe' : i % 3 === 2 ? 'petit' : 'grand';
    const puffs = kind === 'nappe' ? nappe(rand(160, 240)) : kind === 'petit' ? cumulus(rand(50, 75), rand(38, 48), rand(34, 44)) : cumulus(rand(110, 170), rand(70, 95), rand(60, 85));
    const m = new THREE.Mesh(build(puffs), CLOUD_MAT);
    const a = (i / n) * Math.PI * 2 + rand(-0.25, 0.25), r = rand(220, 1050);
    m.position.set(Math.cos(a) * r, kind === 'nappe' ? rand(300, 340) : rand(310, 400), Math.sin(a) * r);
    m.rotation.y = rand(Math.PI * 2);
    m.scale.setScalar(kind === 'petit' ? rand(0.8, 1.1) : rand(0.95, 1.25));
    m.userData.wind = rand(1.1, 2.4);
    m.renderOrder = -1;
    scene.add(m); clouds.push(m);
  }
  unit.dispose();
}

// =====================================================================
// Collision grid
// =====================================================================
const GRID = 8;
const cgrid = new Map();
let qstamp = 0;
const gk = (ix, iz) => (ix + 500) * 1000 + (iz + 500);
function addCollider(c) {
  c.cells = []; c.stamp = 0; c.alive = true;
  for (let ix = Math.floor(c.minX / GRID); ix <= Math.floor(c.maxX / GRID); ix++)
    for (let iz = Math.floor(c.minZ / GRID); iz <= Math.floor(c.maxZ / GRID); iz++) {
      const k = gk(ix, iz); let a = cgrid.get(k); if (!a) { a = []; cgrid.set(k, a); }
      a.push(c); c.cells.push(k);
    }
  return c;
}
function removeCollider(c) {
  c.alive = false;
  for (const k of c.cells) { const a = cgrid.get(k); if (!a) continue; const i = a.indexOf(c); if (i >= 0) a.splice(i, 1); }
}
function queryCols(x, z, r, out) {
  out.length = 0; qstamp++;
  for (let ix = Math.floor((x - r) / GRID); ix <= Math.floor((x + r) / GRID); ix++)
    for (let iz = Math.floor((z - r) / GRID); iz <= Math.floor((z + r) / GRID); iz++) {
      const a = cgrid.get(gk(ix, iz)); if (!a) continue;
      for (const c of a) if (c.stamp !== qstamp) { c.stamp = qstamp; out.push(c); }
    }
  return out;
}

// FORMES EXACTES DES COLLIDERS. La grille travaille sur des boîtes alignées (AABB) ;
// certains objets portent en plus leur vraie forme, utilisée pour bloquer et porter :
//  c.ob  = { x, z, c, s, hx, hz }        boîte orientée (véhicules : plus de mur invisible en diagonale)
//  c.ell = { x, z, rx, rz, base, dome }  cercle / ellipse (troncs, cactus, rochers ; dome = dessus bombé)
function colTop(c, x, z) {
  const e = c.ell;
  if (!e || !e.dome) return c.maxY;
  const u = (x - e.x) / e.rx, v = (z - e.z) / e.rz, q = Math.min(1, u * u + v * v);
  return e.base + (c.maxY - e.base) * (0.25 + 0.75 * Math.sqrt(1 - q));
}
function colOver(c, x, z, tol) {
  if (c.ob) { const o = c.ob, dx = x - o.x, dz = z - o.z; return Math.abs(dx * o.c - dz * o.s) <= o.hx + tol && Math.abs(dx * o.s + dz * o.c) <= o.hz + tol; }
  if (c.ell) { const e = c.ell, u = (x - e.x) / (e.rx + tol), v = (z - e.z) / (e.rz + tol); return u * u + v * v <= 1; }
  return x >= c.minX - tol && x <= c.maxX + tol && z >= c.minZ - tol && z <= c.maxZ + tol;
}
// cercle (x, z, r) contre la forme : true + _push = déplacement pour en sortir
const _push = { x: 0, z: 0 };
function colPush(c, x, z, r) {
  let lx, lz, hx, hz, o = c.ob;
  if (c.ell) {
    const e = c.ell, ax = e.rx + r, az = e.rz + r, dx = x - e.x, dz = z - e.z, u = dx / ax, v = dz / az, q = u * u + v * v;
    if (q >= 1) return false;
    if (q < 1e-8) { _push.x = ax; _push.z = 0; return true; }
    const k = 1 / Math.sqrt(q) - 1; _push.x = dx * k; _push.z = dz * k; return true;
  }
  if (o) { const dx = x - o.x, dz = z - o.z; lx = dx * o.c - dz * o.s; lz = dx * o.s + dz * o.c; hx = o.hx; hz = o.hz; }
  else { lx = x - (c.minX + c.maxX) / 2; lz = z - (c.minZ + c.maxZ) / 2; hx = (c.maxX - c.minX) / 2; hz = (c.maxZ - c.minZ) / 2; }
  const ex = lx - clamp(lx, -hx, hx), ez = lz - clamp(lz, -hz, hz), d2 = ex * ex + ez * ez;
  if (d2 >= r * r) return false;
  let mx = 0, mz = 0;
  if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; mx = ex * k; mz = ez * k; }
  else { // centre dans la boîte : on ressort par la face la plus proche
    const p0 = lx + hx, p1 = hx - lx, p2 = lz + hz, p3 = hz - lz, m = Math.min(p0, p1, p2, p3);
    if (m === p0) mx = -(p0 + r); else if (m === p1) mx = p1 + r; else if (m === p2) mz = -(p2 + r); else mz = p3 + r;
  }
  if (o) { _push.x = mx * o.c + mz * o.s; _push.z = -mx * o.s + mz * o.c; } else { _push.x = mx; _push.z = mz; }
  return true;
}
// boîte orientée A contre un collider (boîte, boîte orientée ou ellipse) : test des axes séparateurs
const _obB = { x: 0, z: 0, c: 1, s: 0, hx: 0, hz: 0 };
function obbHits(A, c) {
  if (c.ell) { // cercle moyen contre la boîte orientée
    const e = c.ell, dx = e.x - A.x, dz = e.z - A.z, lx = dx * A.c - dz * A.s, lz = dx * A.s + dz * A.c;
    const ex = lx - clamp(lx, -A.hx, A.hx), ez = lz - clamp(lz, -A.hz, A.hz), r = (e.rx + e.rz) / 2;
    return ex * ex + ez * ez < r * r;
  }
  let B = c.ob;
  if (!B) { B = _obB; B.x = (c.minX + c.maxX) / 2; B.z = (c.minZ + c.maxZ) / 2; B.hx = (c.maxX - c.minX) / 2; B.hz = (c.maxZ - c.minZ) / 2; B.c = 1; B.s = 0; }
  const dx = B.x - A.x, dz = B.z - A.z;
  // axes : droite (c, -s) et avant (s, c) de chaque boîte
  for (const [nx, nz] of [[A.c, -A.s], [A.s, A.c], [B.c, -B.s], [B.s, B.c]]) {
    const rA = A.hx * Math.abs(nx * A.c - nz * A.s) + A.hz * Math.abs(nx * A.s + nz * A.c);
    const rB = B.hx * Math.abs(nx * B.c - nz * B.s) + B.hz * Math.abs(nx * B.s + nz * B.c);
    if (Math.abs(nx * dx + nz * dz) >= rA + rB) return false;
  }
  return true;
}

// Raycast targets
const rayTargets = [];
function addTarget(m) { rayTargets.push(m); }
function removeTarget(m) { const i = rayTargets.indexOf(m); if (i >= 0) rayTargets.splice(i, 1); }

// Structures (houses + builds)
const structs = [];
// Transformation d'échelle du plan (x, z) active pendant la construction de l'Agence :
// tout le bâtiment est agrandi autour de son centre (hauteurs inchangées).
let AGX = null;
function makeStructBox(x, y, z, w, h, d, mat, o = {}) {
  if (AGX) { x = AGX.X(x); z = AGX.Z(z); w *= AGX.k; d *= AGX.k; }
  const m = new THREE.Mesh(BOX, mat);
  m.scale.set(w, h, d); m.position.set(x, y + h / 2, z);
  m.castShadow = o.shadow !== false; m.receiveShadow = true;
  if (curHouse) { m.updateMatrixWorld(true); } else scene.add(m);
  const col = addCollider({ type: 'box', minX: x - w / 2, maxX: x + w / 2, minY: y, maxY: y + h, minZ: z - d / 2, maxZ: z + d / 2 });
  col.mesh = m; col.hp = col.maxHp = o.hp || 200; col.mat = o.mat || 'wood'; col.indestructible = !!o.indestructible; col.kind = 'house'; col.sm = o.sm || 0; col.faces = o.faces || null;
  m.userData.struct = col;
  addTarget(m); structs.push(col);
  if (curHouse) { col.house = curHouse; col.chunk = chunkOfY(y + h / 2); curHouse.boxes.push(col); }
  return col;
}
// Static batching: every building is drawn as ONE merged mesh with vertex colours
// (walls + decorations). Destroying a wall rebuilds that building's mesh only.
let curHouse = null;
const HOUSE_MAT = houseMaterial(LOWQ, LOWQ || WEAK_GPU), GLASS_MAT = glassMaterial();
const _hcCache = new Map();
function hcol(hex) { let c = _hcCache.get(hex); if (!c) { c = new THREE.Color(hex); _hcCache.set(hex, c); } return c; }
function colorize(g, c, m = 0, faces = null) {
  const n = g.attributes.position.count, a = new Float32Array(n * 3), s = new Float32Array(n).fill(m), N = g.attributes.normal;
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  if (faces) for (const f of faces) { // faces peintes à part (mur intérieur, plafond)
    const k = hcol(f.hex), fm = f.hex >>> 24;
    for (let i = 0; i < n; i++) if (N.getX(i) * f.n[0] + N.getY(i) * f.n[1] + N.getZ(i) * f.n[2] > 0.9) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; s[i] = fm; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aM', new THREE.BufferAttribute(s, 1)); return g;
}
const chunkOfY = (y) => Math.floor((y + 1) / 4);
function rebuildHouse(H, only) {
  // a building is split into one mesh per storey: destroying a wall only rebuilds that storey
  if (!H.chunks) H.chunks = new Map();
  const keys = only !== undefined ? [only] : [...new Set([...H.boxes.map((c) => c.chunk), ...H.deco.map((e) => e.chunk)])];
  for (const k of keys) {
    const old = H.chunks.get(k); if (old) { scene.remove(old); old.geometry.dispose(); H.chunks.delete(k); }
    const oldG = H.glass && H.glass.get(k); if (oldG) { scene.remove(oldG); oldG.geometry.dispose(); H.glass.delete(k); }
    const geos = [], panes = [];
    for (const c of H.boxes) if (c.chunk === k && c.alive) geos.push(colorize(BOX.clone().applyMatrix4(c.mesh.matrixWorld), c.mesh.material.color, c.sm, c.faces));
    for (const e of H.deco) if (e.chunk === k && (!e.parent || e.parent.alive)) (e.sm === GLASS_ID ? panes : geos).push(colorize(e.geo.clone().applyMatrix4(e.m), e.color, e.sm));
    if (panes.length) { // vitres transparentes de l'étage
      const g = mergeGeometries(panes); panes.forEach((x) => x.dispose()); const m = new THREE.Mesh(g, GLASS_MAT); m.renderOrder = 2; m.userData.houseGlass = true; scene.add(m); (H.glass = H.glass || new Map()).set(k, m);
    }
    if (!geos.length) continue;
    const g = mergeGeometries(geos); geos.forEach((x) => x.dispose());
    const m = new THREE.Mesh(g, HOUSE_MAT); m.castShadow = true; m.receiveShadow = true; scene.add(m); H.chunks.set(k, m);
  }
}
function rebuildHouseBatch(H) { rebuildHouse(H); }
function finishHouse(H) { grassHouses.push(H); rebuildHouse(H); }
// decoration helpers (no collider). parent = wall collider it is attached to (disappears with it)
const _dm = new THREE.Matrix4(), _dq = new THREE.Quaternion(), _de = new THREE.Euler(), _dp = new THREE.Vector3(), _ds = new THREE.Vector3();
// hex : couleur, ou S(surface, couleur) ; yo : hauteur imposée (quand x, z viennent de spos)
function hdeco(geo, hex, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, parent = null, order = 'XYZ', yo) {
  if (yo !== undefined) y = yo;
  if (AGX) { x = AGX.X(x); z = AGX.Z(z); if (!rx && !rz) { sx *= AGX.k; sz *= AGX.k; } }
  _de.set(rx, ry, rz, order); _dq.setFromEuler(_de); _dm.compose(_dp.set(x, y, z), _dq, _ds.set(sx, sy, sz));
  curHouse.deco.push({ geo, color: hcol(hex), sm: hex >>> 24, m: _dm.clone(), parent, chunk: parent ? parent.chunk : chunkOfY(y) });
}
// box whose bottom is at y
function hbox(hex, x, y, z, w, h, d, parent = null, ry = 0) { hdeco(BOX, hex, x, y + h / 2, z, w, h, d, 0, ry, 0, parent); }
// triangular prism (gable roof body): base width 1 on y=0, apex at y=1, length 1 along z
const PRISM_GEO = (() => {
  const P = [], N = [], U = [], I = [];
  const quad = (a, b, c, d, n) => { const k = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) N.push(...n); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const tri = (a, b, c, n) => { const k = P.length / 3; P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) N.push(...n); U.push(0, 0, 1, 0, 0.5, 1); I.push(k, k + 1, k + 2); };
  const L = [-0.5, 0, 0.5], Rr = [0.5, 0, 0.5], T = [0, 1, 0.5], Lb = [-0.5, 0, -0.5], Rb = [0.5, 0, -0.5], Tb = [0, 1, -0.5];
  tri(L, Rr, T, [0, 0, 1]); tri(Rb, Lb, Tb, [0, 0, -1]);
  const s = Math.SQRT1_2;
  quad(Rr, Rb, Tb, T, [s, s, 0]); quad(Lb, L, T, Tb, [-s, s, 0]); quad(Lb, Rb, Rr, L, [0, -1, 0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  g.computeVertexNormals(); return g;
})();
const CYL_GEO = new THREE.CylinderGeometry(0.5, 0.5, 1, 12), SPHERE_GEO = new THREE.SphereGeometry(0.5, 12, 8);
const CYL_HI = new THREE.CylinderGeometry(0.5, 0.5, 1, 32); // tours rondes de l'Agence
const SPH_GEO = new THREE.SphereGeometry(0.5, 16, 12);

// =====================================================================
const flora = createFlora(scene, windT, { lowq: LOWQ, highq: HIGHQ });
// Herbe : prairie continue autour de la caméra (grass.js)
const grass = createGrass(scene, grassT, { lowq: LOWQ, highq: HIGHQ, weak: WEAK_GPU, wind: windT, heightAt: terrainH });
grassU.uGrassR.value = grass.R; grassU.uGrassCam.value = grass.uniforms.uCam.value;
const grassHouses = []; // bâtiments : leurs éléments posés au sol sont retirés de l'herbe
function cutGrass() {
  const seen = new Set();
  for (const a of cgrid.values()) for (const c of a) {
    if (seen.has(c) || c.vehicle || c.door) continue; seen.add(c);
    const x = (c.minX + c.maxX) / 2, z = (c.minZ + c.maxZ) / 2, g = terrainH(x, z);
    if (c.minY > g + 0.7 || c.maxY < g - 0.1 || (c.maxX - c.minX) * (c.maxZ - c.minZ) > 2500) continue;
    const k = c.rock ? 0.3 : -0.12; grass.cut(c.minX + k, c.maxX - k, c.minZ + k, c.maxZ - k);
  }
  const bb = new THREE.Box3();
  for (const H of grassHouses) for (const e of H.deco) {
    if (!e.geo.boundingBox) e.geo.computeBoundingBox();
    bb.copy(e.geo.boundingBox).applyMatrix4(e.m);
    const x = (bb.min.x + bb.max.x) / 2, z = (bb.min.z + bb.max.z) / 2, g = terrainH(x, z);
    if (bb.min.y > g + 0.6 || bb.max.y < g - 0.05 || (bb.max.x - bb.min.x) * (bb.max.z - bb.min.z) > 900) continue;
    grass.cut(bb.min.x - 0.1, bb.max.x + 0.1, bb.min.z - 0.1, bb.max.z + 0.1);
  }
  grass.done();
}
// corps qui couchent l'herbe : le joueur (ou sa voiture) et les personnages les plus proches
const _bend = [];
function bendGrass() {
  _bend.length = 0;
  const c = camera.position;
  for (const ch of chars) {
    if (!ch.alive || ch.mode === 'bus' || ch.mode === 'glide' || ch.mode === 'fall') continue;
    const d = (ch.pos.x - c.x) ** 2 + (ch.pos.z - c.z) ** 2; if (d > 1600) continue;
    _bend.push({ x: ch.pos.x, y: ch.pos.y, z: ch.pos.z, r: ch.mode === 'drive' ? 2.6 : 0.85, d: ch.isPlayer ? -1 : d });
  }
  _bend.sort((a, b) => a.d - b.d); grass.bend(_bend);
}
// Trees, rocks, houses, cars
// =====================================================================
function nearCave(x, z, pad) { const c = caveAt(x, z); return !!c && c.sd < pad; }
const trees = [], rocks = [], cacti = [];
const dummy = new THREE.Object3D();
const ZERO_M = new THREE.Matrix4().makeScale(0, 0, 0);
let trunkIM, leafIM, leafBallIM, rockIM, cactusIM;
{
  const pts = [], cpts = [];
  // pas deux arbres l'un dans l'autre : distance minimale entre deux pieds d'arbre/cactus
  // (canopées de ~3-4 m de rayon => 7 m entre les troncs)
  const MIN_D2 = 7 * 7;
  const tooClose = (x, z) => {
    for (const q of pts) if ((q.x - x) ** 2 + (q.z - z) ** 2 < MIN_D2) return true;
    for (const q of cpts) if ((q.x - x) ** 2 + (q.z - z) ** 2 < MIN_D2) return true;
    return false;
  };
  let tries = 0;
  while (pts.length + cpts.length < 900 && tries++ < 18000) {
    const a = rand(Math.PI * 2), r = Math.sqrt(R()) * ISLAND_R;
    const x = Math.cos(a) * r * OVAL_X, z = Math.sin(a) * r * OVAL_Z;
    const h = terrainH(x, z);
    if (h < 2.2 || h > 34 || r > coastR(x / OVAL_X, z / OVAL_Z) * 0.8) continue;
    if (inPOI(x, z, 6) || riverNear(x, z, 4) || nearCave(x, z, 8)) continue; // ni dans la rivière ni sur la grotte de la cascade
    if (Math.hypot(x - GROTTO.cavernX, z - GROTTO.cavernZ) < 56) continue; // montagne de la Grotte : roche nue
    const bw = biomeW(x, z);
    if (bw.desert > 0.5) { if (R() < 0.82) continue; if (tooClose(x, z)) continue; cpts.push({ x, z, h }); continue; }
    const dens = fbm(x * 0.02 + 40, z * 0.02);
    if (dens < 0.42 - bw.forest * 0.25 && R() < 0.8 - bw.forest * 0.4) continue; // forests clustered
    if (tooClose(x, z)) continue;
    pts.push({ x, z, h, snow: bw.snow, desert: bw.desert, forest: bw.forest });
  }
  // ce qu'on voit : les modèles du pack (flora). Ce qu'on touche : trois volumes simples et
  // invisibles par arbre (tronc, cône ou boule de feuillage) pour les tirs et la récolte.
  const trunkG = new THREE.CylinderGeometry(0.28, 0.42, 1, 6); trunkG.translate(0, 0.5, 0);
  const coneG = new THREE.ConeGeometry(1, 1, 7); coneG.translate(0, 0.5, 0);
  const ballG = new THREE.IcosahedronGeometry(1, 1);
  const hitMat = new THREE.MeshBasicMaterial();
  trunkIM = new THREE.InstancedMesh(trunkG, hitMat, pts.length);
  leafIM = new THREE.InstancedMesh(coneG, hitMat, pts.length);
  leafBallIM = new THREE.InstancedMesh(ballG, hitMat, pts.length);
  const TR = LOWQ ? 70 : WEAK_GPU ? 100 : HIGHQ ? 160 : 115; // distance du modèle complet : l'arbre est déjà entier bien avant qu'on arrive
  for (const id in TREE_INFO) flora.kind(id, { R: TR, sway: 0.006, snow: id.startsWith('pine'), cast: true });
  const lc = new THREE.Color(), off = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  pts.forEach((p, i) => {
    const s = rand(0.85, 1.35), k = R(), v = (R() * 3) | 0, ry = rand(6.283);
    const tree = { i, x: p.x, z: p.z, y: p.h - 0.2, s, hp: 150, alive: true, ims: null };
    let id;
    if (p.snow > 0.3) id = 'pine' + v;                                                          // neige : sapins
    else if (p.desert > 0.2) id = k < 0.2 ? 'dead' + (v & 1) : 'tree' + v;                      // lisière du désert : arbres secs
    else if (k < 0.04) id = 'twist';                                                             // grand arbre tortueux, rare
    else id = (R() < 0.45 + p.forest * 0.25 ? 'pine' : 'tree') + v;
    if (id.startsWith('pine')) { if (p.snow > 0.3) lc.setHSL(0.38 + rand(0.03), 0.38, 0.25 + rand(0.05)); else lc.setHSL(0.32 + rand(-0.03, 0.05), 0.56 + rand(0.12), 0.25 + rand(0.07)); }
    else if (id === 'twist') lc.setHSL(rand(0, 0.075), 0.66 + rand(0.12), 0.4 + rand(0.07));
    else lc.setHSL(0.27 + rand(-0.035, 0.035), 0.64 + rand(0.13), 0.34 + rand(0.08));
    const T = TREE_INFO[id], bark = 0;
    tree.flora = flora.add(id, p.x, tree.y, p.z, ry, s, s * rand(0.95, 1.08), s, lc, p.snow > 0.3 ? Math.min(1, p.snow * 1.1) : bark);
    dummy.position.set(p.x, tree.y, p.z); dummy.rotation.set(0, ry, 0); dummy.scale.set(s, T.top * s * (T.can ? 0.8 : 0.95), s); dummy.updateMatrix(); trunkIM.setMatrixAt(i, dummy.matrix);
    leafIM.setMatrixAt(i, ZERO_M); leafBallIM.setMatrixAt(i, ZERO_M);
    if (T.can) {
      const [cx, cy, cz, rx, hy, rz] = T.can, pine = id.startsWith('pine');
      off.set(cx, 0, cz).applyAxisAngle(Y, ry).multiplyScalar(s);
      dummy.position.set(p.x + off.x, tree.y + (pine ? cy - hy : cy) * s, p.z + off.z); dummy.scale.set(rx * s, (pine ? hy * 2.1 : hy) * s, rz * s); dummy.updateMatrix();
      (pine ? leafIM : leafBallIM).setMatrixAt(i, dummy.matrix);
    }
    tree.col = addCollider({ type: 'box', minX: p.x - 0.5 * s, maxX: p.x + 0.5 * s, minZ: p.z - 0.5 * s, maxZ: p.z + 0.5 * s, minY: tree.y, maxY: tree.y + (T.can && !id.startsWith('pine') ? 5 : 3.2) * s });
    tree.col.tree = tree; tree.col.ell = { x: p.x, z: p.z, rx: 0.42 * s, rz: 0.42 * s }; // tronc rond
    trees.push(tree);
  });
  for (const t of trees) t.ims = [trunkIM, leafIM, leafBallIM];
  for (const im of [trunkIM, leafIM, leafBallIM]) { im.visible = false; im.userData.treeIM = true; im.userData.list = trees; scene.add(im); addTarget(im); }
  // Cacti (desert)
  const cacG = mergeGeometries([
    new THREE.CylinderGeometry(0.42, 0.48, 3.4, 8).translate(0, 1.7, 0),
    new THREE.CylinderGeometry(0.26, 0.26, 1.3, 7).rotateZ(Math.PI / 2).translate(0.75, 1.6, 0),
    new THREE.CylinderGeometry(0.25, 0.25, 1.2, 7).translate(1.3, 2.15, 0),
    new THREE.CylinderGeometry(0.24, 0.24, 1.0, 7).rotateZ(Math.PI / 2).translate(-0.65, 2.2, 0),
    new THREE.CylinderGeometry(0.23, 0.23, 0.9, 7).translate(-1.1, 2.6, 0),
  ]);
  cactusIM = new THREE.InstancedMesh(cacG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, flatShading: true }), Math.max(1, cpts.length));
  cpts.forEach((p, i) => {
    const s = rand(0.8, 1.3);
    dummy.position.set(p.x, p.h - 0.1, p.z); dummy.rotation.set(0, rand(6.28), 0); dummy.scale.set(s, s, s); dummy.updateMatrix();
    cactusIM.setMatrixAt(i, dummy.matrix); cactusIM.setColorAt(i, lc.setHSL(0.3 + rand(0.04), 0.5, 0.33 + rand(0.08)));
    const c = { i, x: p.x, z: p.z, y: p.h, s, hp: 120, alive: true, ims: [cactusIM] };
    c.col = addCollider({ type: 'box', minX: p.x - 0.5 * s, maxX: p.x + 0.5 * s, minZ: p.z - 0.5 * s, maxZ: p.z + 0.5 * s, minY: p.h, maxY: p.h + 3.4 * s }); c.col.tree = c; c.col.ell = { x: p.x, z: p.z, rx: 0.48 * s, rz: 0.48 * s };
    cacti.push(c);
  });
  if (!cpts.length) cactusIM.setMatrixAt(0, ZERO_M);
  cactusIM.castShadow = cactusIM.receiveShadow = true; cactusIM.userData.treeIM = true; cactusIM.userData.list = cacti; scene.add(cactusIM); addTarget(cactusIM);

  // Rocks
  const rg = new THREE.DodecahedronGeometry(1, 0);
  const rpts = [];
  tries = 0;
  while (rpts.length < 160 && tries++ < 6000) {
    const a = rand(Math.PI * 2), r = Math.sqrt(R()) * ISLAND_R * 0.95;
    const x = Math.cos(a) * r * OVAL_X, z = Math.sin(a) * r * OVAL_Z, h = terrainH(x, z);
    if (h < 1.2 || inPOI(x, z, 4) || riverNear(x, z, 3) || nearCave(x, z, 6)) continue;
    // la caverne de la Grotte déborde de son lieu : un rocher y bouchait parfois un escalier
    if (Math.hypot(x - GROTTO.cavernX, z - GROTTO.cavernZ) < 60 || inGrotto(x, z) || inGrotto(x - 4, z) || inGrotto(x + 4, z) || inGrotto(x, z - 4) || inGrotto(x, z + 4)) continue;
    rpts.push({ x, z, h });
  }
  rockIM = new THREE.InstancedMesh(rg, hitMat, rpts.length); // volume invisible pour les tirs et la pioche
  for (let i = 0; i < 3; i++) flora.kind('rock' + i, { whole: true, cast: true });
  rpts.forEach((p, i) => {
    const s = rand(0.9, 2.4);
    dummy.position.set(p.x, p.h + s * 0.4, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(s * 1.02, s * 0.66, s * 0.85); dummy.updateMatrix();
    rockIM.setMatrixAt(i, dummy.matrix);
    const rock = { i, x: p.x, z: p.z, s, hp: 200, alive: true };
    // modèle ajusté au volume solide (±s, ±0,8 s, haut de s) : on ne traverse pas la pierre qu'on voit
    const v = (R() * 3) | 0, k = s / [1.5, 1.6, 1.7][v];
    rock.flora = flora.add('rock' + v, p.x, p.h - 0.12 * s, p.z, (R() < 0.5 ? 0 : Math.PI) + rand(-0.25, 0.25), k, k * 1.02, k * [0.95, 0.8, 0.68][v]);
    rock.col = addCollider({ type: 'box', minX: p.x - s, maxX: p.x + s, minZ: p.z - s * 0.8, maxZ: p.z + s * 0.8, minY: p.h - 1, maxY: p.h + s * 1.0 });
    rock.col.rock = rock; rock.col.ell = { x: p.x, z: p.z, rx: s, rz: s * 0.8, base: p.h, dome: true }; // pierre bombée : bords enjambables
    rocks.push(rock);
  });
  rockIM.visible = false; rockIM.userData.rockIM = true; scene.add(rockIM); addTarget(rockIM);
}
scatterPlants(flora, groundDirtW, { lowq: LOWQ, highq: HIGHQ });

// Houses
const SHARED_GEO = new Set(); // géométries partagées : jamais libérées
const chests = [], ammoBoxes = [], lootSpots = [];
let chestHumT = 0;
// ---- STYLES DE MAISONS : chaque style a ses matières, son toit et ses détails.
const HOUSE_KIT = {
  // pavillon en bardage, toit pentu en bardeaux, porche à fronton
  wood: { walls: [0xe6dcc6, 0x8fb4c9, 0xcf8672, 0x9db48e, 0xe0bd6c, 0xb9a6cc, 0xd9d4cc], wall: M.SIDING, roofs: [0x6a4436, 0x44546a, 0x7a3a32, 0x4b5a45, 0x57504c], roof: M.SHINGLE, trim: S(M.TRIM, 0xf3eee2), frame: S(M.TRIM, 0xf6f2ea), base: S(M.STONE, 0x9a9186), door: [0xb8402f, 0x2f5f8f, 0x2f7a5c, 0xd08a2a, 0x5a3f7a], shut: [0x2f4f6b, 0x7a3030, 0x35593f, 0x3a3f47, 0x6b4a7a], mat: 'wood', hp: 170, rise: 0.44, over: 0.5, rake: 0.45, rows: 9 },
  // maison de ville en brique, pignons à redents, ardoise
  brick: { walls: [0xa8503c, 0x8f4436, 0xb8664a, 0x9a6a58], wall: M.BRICK, roofs: [0x46505c, 0x3c444e, 0x5a4a46], roof: M.SHINGLE, trim: S(M.TRIM, 0xe4d9c3), frame: S(M.TRIM, 0xefe9dc), base: S(M.STONE, 0xb0a594), door: [0x1f4a3c, 0x7a1f24, 0x24406b, 0x2b2b30], shut: null, mat: 'stone', hp: 260, rise: 0.4, over: 0.28, rake: 0, rows: 9 },
  // chalet en rondins, grand débord, manteau de neige
  chalet: { walls: [0x9a6238, 0x87522e, 0xa97444], wall: M.LOGS, roofs: [0x5c4030], roof: M.SHINGLE, trim: S(M.WOOD, 0x5e3d24), frame: S(M.WOOD, 0x6b4628), base: S(M.STONE, 0x8b8880), door: [0x7a2f26, 0x2f5a3a, 0x3f2a1a], shut: [0x2f5a3a, 0x8a2f2a, 0x2f4f7a], mat: 'wood', hp: 190, rise: 0.32, over: 1.0, rake: 0.95, rows: 7 },
  // cabane de plage : planches pastel, toit de palme
  beach: { walls: [0x7cc8cf, 0xf0b6a8, 0xf2d98a, 0xa9d6b0, 0xf4efe2], wall: M.BOARDS, roofs: [0xc9a25a, 0xb8925a, 0xd4b070], roof: M.THATCH, trim: S(M.TRIM, 0xfbf7ee), frame: S(M.TRIM, 0xffffff), base: S(M.WOOD, 0xa87f55), door: [0xff7a5c, 0x2fa8b8, 0xf2b23a], shut: [0x2f8fa8, 0xe8705a, 0x2fa88a], mat: 'wood', hp: 150, rise: 0.4, over: 0.8, rake: 0.7, rows: 5 },
  // maison du désert : crépi épais, poutres, auvents de tuiles, terrasse
  adobe: { walls: [0xe6c28e, 0xd99a68, 0xf0dcb8, 0xd8835c, 0xf3ece0], wall: M.STUCCO, roofs: [0xc0623a], roof: M.TILE, trim: S(M.STUCCO, 0xf4e6cc), frame: S(M.WOOD, 0x6e4526), base: S(M.STUCCO, 0xb98a5e), door: [0x2f7f96, 0x8a3f26, 0x2f6b5a], shut: [0x2f8f9a, 0x3a6fa0], mat: 'stone', hp: 260 },
  bunker: { walls: [0x707684, 0x5d6370], wall: M.CONCRETE, roofs: [0x454b56], roof: M.SEAM, trim: S(M.CONCRETE, 0x8a929e), frame: S(M.IRON, 0x3a4150), base: S(M.CONCRETE, 0x565c66), door: [0x3a4150], shut: null, mat: 'stone', hp: 360, rise: 0.25, over: 0.3, rake: 0.3, rows: 2 },
};
const INNER_WALLS = [S(M.PLASTER, 0xf0e6d4), S(M.WALLPAPER, 0xdfe6d2), S(M.WALLPAPER, 0xe8d6c8), S(M.PLASTER, 0xd6e0e6), S(M.WALLPAPER, 0xe9dfc0), S(M.PLASTER, 0xe6dfea)];
const GLASS_ID = 30, GLASS = S(GLASS_ID, 0xbfe2f5);
const CEIL = S(M.PLASTER, 0xf1f4ff);
const CYL8 = new THREE.CylinderGeometry(0.5, 0.5, 1, 8), CONE6 = new THREE.ConeGeometry(0.5, 1, 6);
const rampDecoGeo = new THREE.BoxGeometry(4, 0.22, 4 * Math.SQRT2 + 0.1);
// Maisons calées sur la grille de construction (cases de 4 m) : murs extérieurs sur les lignes
// de la grille, dimensions multiples de 4, étages de 4 m. Un joueur qui construit dedans pose
// ses murs, sols et escaliers pile entre les murs de la maison, jamais dedans.
function gridFoot(x, z, w, d) {
  w = Math.max(CELL * 2, Math.round(w / CELL) * CELL); d = Math.max(CELL * 2, Math.round(d / CELL) * CELL);
  const x0 = Math.round((x - w / 2) / CELL) * CELL, z0 = Math.round((z - d / 2) / CELL) * CELL;
  return { x: x0 + w / 2, z: z0 + d / 2, w, d };
}
// emprises des bâtiments : la hauteur de construction s'y cale sur leurs étages
const houseZones = [];
function addHouseZone(x, z, w, d, baseY, h) { houseZones.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: baseY - 1, y1: baseY + h + 1, off: ((baseY % CELL) + CELL) % CELL }); }
function buildBaseY(pos) {
  let off = 0;
  for (const z of houseZones) if (pos.x > z.x0 - 0.5 && pos.x < z.x1 + 0.5 && pos.z > z.z0 - 0.5 && pos.z < z.z1 + 0.5 && pos.y > z.y0 && pos.y < z.y1) { off = z.off; break; }
  return Math.floor((pos.y + 0.6 - off) / CELL) * CELL + off;
}
function buildHouse(cx, cz, baseY, w, d, rot, style) {
  ({ x: cx, z: cz, w, d } = gridFoot(cx, cz, w, d));
  curHouse = { boxes: [], deco: [], mesh: null };
  buildHouseInner(cx, cz, baseY, w, d, rot, style);
  const H = curHouse; curHouse = null; finishHouse(H);
}
function buildTower(cx, cz, baseY, w, d, floors, rot, pal) {
  ({ x: cx, z: cz, w, d } = gridFoot(cx, cz, w, d));
  addHouseZone(cx, cz, w, d, baseY, floors * 4 + 1);
  curHouse = { boxes: [], deco: [], mesh: null };
  buildTowerInner(cx, cz, baseY, w, d, floors, rot, pal);
  const H = curHouse; curHouse = null; finishHouse(H);
}
// Wall sides of a rectangular footprint. out = outward sign on the normal axis
function footprintSides(cx, cz, w, d) {
  return [
    { ax: 'x', len: w, x: cx, z: cz - d / 2, out: -1 }, // north
    { ax: 'z', len: d, x: cx + w / 2, z: cz, out: 1 },  // east
    { ax: 'x', len: w, x: cx, z: cz + d / 2, out: 1 },  // south
    { ax: 'z', len: d, x: cx - w / 2, z: cz, out: -1 }, // west
  ];
}
// box placed in side-local coordinates: u along the wall, n along the outward normal, y = bottom
function sbox(s, hex, u, y, n, su, sy, sn, parent = null) {
  if (s.ax === 'x') hbox(hex, s.x + u, y, s.z + n * s.out, su, sy, sn, parent);
  else hbox(hex, s.x + n * s.out, y, s.z + u, sn, sy, su, parent);
}
// Builds one storey of a wall with rectangular openings [{u, w, y0, y1, kind}] (u = centre along the wall).
// Returns the openings with the collider of the piece under them (sill) for attaching decorations.
function wallWithOpenings(s, ly, H, T, ops, hex, o) {
  const ext = s.ax === 'x' ? T : -T; // x walls cover the corners
  const L = s.len + ext, a0 = -L / 2, a1 = L / 2;
  ops.sort((p, q) => p.u - q.u);
  const wo = { ...o, sm: hex >>> 24, faces: o.inner === undefined ? null : [{ n: s.ax === 'x' ? [0, 0, -s.out] : [-s.out, 0, 0], hex: o.inner }] };
  const mk = (a, b, y0, y1) => {
    if (b - a < 0.05 || y1 - y0 < 0.05) return null;
    const mid = (a + b) / 2, len = b - a, wm = matC(hex & 0xffffff);
    return s.ax === 'x' ? makeStructBox(s.x + mid, ly + y0, s.z, len, y1 - y0, T, wm, wo) : makeStructBox(s.x, ly + y0, s.z + mid, T, y1 - y0, len, wm, wo);
  };
  let cur = a0; s.segs = []; // pans pleins (sans ouverture) : on y accroche les objets muraux
  const seg = (a, b) => { const col = mk(a, b, 0, H); if (col) s.segs.push({ a, b, col }); };
  for (const op of ops) {
    const l = op.u - op.w / 2, r = op.u + op.w / 2;
    seg(cur, l);
    op.sill = mk(l, r, 0, op.y0);
    op.lintel = mk(l, r, op.y1, H);
    op.side = op.sill || op.lintel;
    cur = r;
  }
  seg(cur, a1);
  return ops;
}
// Objets muraux (pack 3D) sur la face intérieure d'un mur. Chaque objet est lié au pan de mur qui
// le porte : si le mur est détruit, il disparaît. o.skip(u0, u1) : zones interdites (escalier).
const WALL_HOME = [['art', 1.75], ['art', 1.75], ['horloge', 2.15], ['cible', 1.75], ['calend', 1.7], ['photos', 1.7], ['etagmur', 1.6], ['liege', 1.7], ['art', 1.75], ['serviette', 1.35]];
const WALL_OFFICE = [['tableaub', 1.7], ['liege', 1.7], ['horloge', 2.3], ['calend', 1.7], ['postit', 1.6], ['aeration', 2.9], ['art', 1.75], ['photos', 1.7]];
function wallDecor(s, ly, H, T, ops, o) {
  const ry = s.ax === 'x' ? (s.out < 0 ? 0 : Math.PI) : (s.out < 0 ? Math.PI / 2 : -Math.PI / 2);
  const hang = (id, u, yc, col, hex = null, k = 1, n = null) => {
    if (!col) return null;
    const z = MEUBLE_SIZE[id], off = -(n ?? T / 2 + z[2] * k / 2 + 0.008) * s.out;
    const it = flora.add(id, s.ax === 'x' ? s.x + u : s.x + off, ly + yc - z[1] * k / 2, s.ax === 'x' ? s.z + off : s.z + u, ry, k, k, k, hex === null ? null : _fc.setHex(hex));
    (col.hung = col.hung || []).push(it); return it;
  };
  const segAt = (u) => { const g = s.segs.find((q) => u > q.a + 0.1 && u < q.b - 0.1); return g && g.col; };
  const cloth = pick([o.accent, 0xe8dcc4, 0x4a6a8a, 0x9a4a4a, 0x6a8a5a]);
  for (const op of ops) {
    if (op.kind === 'win' && op.lintel && R() < 0.75 && !(o.skip && o.skip(op.u - op.w / 2 - 0.5, op.u + op.w / 2 + 0.5))) { // rideaux de part et d'autre (l'ouverture reste libre), ou store relevé
      if (R() < 0.6) { for (const sd of [-1, 1]) hang('rideau', op.u + sd * (op.w / 2 + 0.06), op.y1 - 0.72, op.lintel, cloth, 0.95, T / 2 + 0.16); sbox(s, 0x2b2f36, op.u, ly + op.y1 + 0.2, -(T / 2 + 0.16), op.w + 0.8, 0.04, 0.04, op.lintel); } else hang('store', op.u, op.y1 - 0.14, op.lintel, null, 1, T / 2 + 0.14);
    }
    if (op.kind === 'door') {
      const e = op.w / 2 + 0.42;
      hang('inter', op.u + e, 1.3, segAt(op.u + e));
      if (o.office) { hang('sortie', op.u, op.y1 + 0.5, op.lintel); hang('extinct', op.u - e, 0.95, segAt(op.u - e)); hang('camera', op.u + e + 0.2, H - 0.36, segAt(op.u + e + 0.2), null, 1, T / 2 + 0.4); }
    }
  }
  const list = o.office ? WALL_OFFICE : WALL_HOME, half = s.len / 2;
  for (const g of s.segs) {
    let u = Math.max(g.a + 0.55, -half + 0.62); const end = Math.min(g.b - 0.55, half - 0.62);
    while (end - u > 0.45) {
      const [kind, y] = pick(list), id = kind === 'art' ? 'art' + ((R() * 5) | 0) : kind, k = kind === 'art' ? pick([0.85, 1, 1.2]) : 1, w = MEUBLE_SIZE[id][0] * k;
      if (w > end - u) { u += 0.3; continue; }
      const c = u + w / 2 + Math.min(0.25, (end - u - w) / 2);
      if (R() < 0.72 && !(o.skip && o.skip(c - w / 2 - 0.2, c + w / 2 + 0.2))) {
        hang(id, c, y, g.col, kind === 'postit' ? pick([0xffe14d, 0xff9ad0, 0x8ee07a]) : null, k);
        if (kind === 'etagmur') { hang('livres', c - 0.25, y + 0.22, g.col, null, 1, T / 2 + 0.2); hang(pick(['cactus', 'trophee', 'mug']), c + 0.28, y + 0.3, g.col, null, 0.8, T / 2 + 0.2); }
      }
      u = c + w / 2 + rand(0.5, 1.2);
    }
    const m = (g.a + g.b) / 2; if (g.b - g.a > 1.4 && R() < 0.4 && !(o.skip && o.skip(m - 0.2, m + 0.2))) hang('prise', m, 0.45, g.col);
  }
}
// =====================================================================
// Portes réelles : elles se ferment, bloquent le passage et s'ouvrent avec E
// (les bots les ouvrent tout seuls en s'en approchant). Cassables comme les murs.
// =====================================================================
const doors = [], DOOR_HIT = new THREE.MeshBasicMaterial({ visible: false });
function addDoor(s, ly, op, T, hex) {
  // la porte remplit l'ouverture (juste le jeu fonctionnel de 4 cm) : plus de trou
  // ni au-dessus ni sur les côtés entre la porte et le mur.
  const dw = op.w - 0.04, dh = op.y1 - 0.04;
  const hingeU = op.u - dw / 2;
  const g = new THREE.Group();
  const hinge = s.ax === 'x' ? [s.x + hingeU, s.z] : [s.x, s.z + hingeU];
  g.position.set(hinge[0], ly, hinge[1]);
  // NOUVELLE PORTE : vantail à cadre et panneaux moulurés, imposte vitrée à croisillons,
  // bouton rond doré avec rosace, plaque de propreté — de grands volumes simples et
  // contrastés, lisibles même en basse résolution (aucun motif fin qui crénèle)
  const base = new THREE.Color(hex);
  const wood = matC(hex, { roughness: 0.62 });
  const trim = matC(base.clone().lerp(new THREE.Color(0xffffff), 0.28).getHex(), { roughness: 0.6 });
  const recess = matC(base.clone().multiplyScalar(0.62).getHex(), { roughness: 0.7 });
  const pane = matC(0x9fd4ef, { roughness: 0.15, metalness: 0.1, emissive: 0x1d4a66, emissiveIntensity: 0.35 });
  const gleam = matC(0xeaf8ff, { roughness: 0.2, emissive: 0x5f8fa8, emissiveIntensity: 0.4 });
  const brass = matC(0xffc928, { metalness: 0.5, roughness: 0.35 });
  const brassDk = matC(0xc8901a, { metalness: 0.45, roughness: 0.45 });
  // pièce : u le long de la porte (0 = gond), y depuis le bas, n = saillie depuis le centre du vantail
  const part = (geo, mat, u0, u1, y0, y1, n0, n1) => {
    const m = new THREE.Mesh(geo, mat), w = u1 - u0, h = y1 - y0, t = n1 - n0;
    if (s.ax === 'x') { m.scale.set(w, h, t); m.position.set((u0 + u1) / 2, (y0 + y1) / 2, (n0 + n1) / 2); }
    else { m.scale.set(t, h, w); m.position.set((n0 + n1) / 2, (y0 + y1) / 2, (u0 + u1) / 2); }
    g.add(m); return m;
  };
  const TH = 0.06; // demi-épaisseur du vantail
  part(BOX, wood, 0, dw, 0, dh, -TH, TH);
  const st = Math.min(0.17, dw * 0.18), wy0 = dh * 0.56, wy1 = dh - 0.2;
  for (const f of [-1, 1]) {
    const n = (a, b) => (f > 0 ? [TH + a, TH + b] : [-TH - b, -TH - a]);
    // imposte vitrée : chambranle clair, vitre, croisillons, reflet en biais
    part(BOX, trim, st - 0.05, dw - st + 0.05, wy0 - 0.05, wy1 + 0.05, ...n(0, 0.025));
    part(BOX, pane, st, dw - st, wy0, wy1, ...n(0.025, 0.03));
    part(BOX, trim, dw / 2 - 0.025, dw / 2 + 0.025, wy0, wy1, ...n(0.025, 0.045));
    part(BOX, trim, st, dw - st, (wy0 + wy1) / 2 - 0.025, (wy0 + wy1) / 2 + 0.025, ...n(0.025, 0.045));
    part(BOX, gleam, st + 0.06, st + 0.13, wy0 + (wy1 - wy0) * 0.55, wy1 - 0.06, ...n(0.03, 0.034));
    // deux panneaux moulurés en bas : cadre en creux sombre, panneau central bombé
    const pw = (dw - st * 2 - 0.08) / 2;
    for (let i = 0; i < 2; i++) {
      const u0 = st + i * (pw + 0.08), py0 = 0.3, py1 = wy0 - 0.2;
      part(BOX, recess, u0, u0 + pw, py0, py1, ...n(0, 0.012));
      part(BOX, wood, u0 + 0.05, u0 + pw - 0.05, py0 + 0.05, py1 - 0.05, ...n(0.012, 0.032));
      part(BOX, trim, u0 + 0.05, u0 + pw - 0.05, py1 - 0.07, py1 - 0.05, ...n(0.032, 0.036)); // arête éclairée du panneau
    }
    // plaque de propreté et bouton rond sur rosace
    part(BOX, brassDk, 0.08, dw - 0.08, 0.04, 0.2, ...n(0, 0.012));
    const kx = dw - 0.14;
    const ro = part(CYL_GEO, brassDk, kx - 0.06, kx + 0.06, 0.97, 1.09, ...n(0, 0.02)); // rosace : disque à plat contre le vantail
    if (s.ax === 'x') ro.rotation.x = Math.PI / 2; else ro.rotation.z = Math.PI / 2;
    ro.scale.set(0.12, 0.02, 0.12);
    part(SPHERE_GEO, brass, kx - 0.045, kx + 0.045, 0.985, 1.075, ...n(0.03, 0.12));
  }
  const panel = new THREE.Mesh(BOX, DOOR_HIT); // cible invisible des tirs (vantail plein)
  if (s.ax === 'x') { panel.scale.set(dw, dh, 0.12); panel.position.set(dw / 2, dh / 2, 0); }
  else { panel.scale.set(0.12, dh, dw); panel.position.set(0, dh / 2, dw / 2); }
  bake(g, 'porte2' + s.ax + op.w + '|' + op.y1 + '|' + hex); panel.castShadow = false; g.add(panel); // panel : cible des tirs, invisible
  scene.add(g);
  const d = {
    group: g, panel, open: false, broken: false, angle: 0, hx: hinge[0], hz: hinge[1], ly,
    ax: s.ax, dw, sign: s.ax === 'x' ? -s.out : s.out, col: null,
  };
  d.col = addCollider(s.ax === 'x'
    ? { type: 'box', minX: hinge[0] - 0.05, maxX: hinge[0] + dw + 0.05, minY: ly, maxY: ly + dh, minZ: s.z - 0.25, maxZ: s.z + 0.25 }
    : { type: 'box', minX: s.x - 0.25, maxX: s.x + 0.25, minY: ly, maxY: ly + dh, minZ: hinge[1] - 0.05, maxZ: hinge[1] + dw + 0.05 });
  d.col.hp = d.col.maxHp = 140; d.col.mat = 'wood'; d.col.mesh = g; d.col.door = d;
  panel.userData.struct = d.col;
  addTarget(panel);
  doors.push(d);
  return d;
}
function destroyDoor(d) {
  if (matchOver) return; // après le top 1, plus rien ne bouge ni ne se casse
  d.broken = true; d.open = true;
  removeCollider(d.col);
  scene.remove(d.group);
  removeTarget(d.panel);
  burst(_v1.set(d.hx, d.ly + 1.2, d.hz), 0x8a5a30, 14, 6, 0.3, 1, 0.9);
  debrisFromBox(Object.assign({ mat: 'wood' }, { minX: d.col.minX, maxX: d.col.maxX, minY: d.col.minY, maxY: d.col.maxY, minZ: d.col.minZ, maxZ: d.col.maxZ }), collapseImp);
  sfxAt('break', _v1.set(d.hx, d.ly + 1.2, d.hz), 0.7);
}
function toggleDoor(d) {
  if (d.broken || matchOver) return; // après le top 1, les portes restent telles quelles
  d.open = !d.open;
  d.col.passable = d.open; // ouverte : on passe à travers, fermée : elle bloque
  sfx('door', 0.6);
}
function updateDoors(dt) {
  for (const d of doors) {
    if (d.broken) continue;
    // un bot vivant à proximité ouvre la porte tout seul
    if (!d.open) {
      for (const c of chars) {
        if (c.isPlayer || !c.alive) continue;
        if (Math.hypot(c.pos.x - d.hx, c.pos.z - d.hz) < 2.4 && Math.abs(c.pos.y - d.ly) < 3) { d.open = true; d.col.passable = true; break; }
      }
    }
    // EN COURS VERS LA PORTE : elle s'enfonce d'elle-même, pas besoin d'appuyer sur E.
    // Distance au VANTAIL complet (segment gond -> bord opposé), pas seulement au gond :
    // courir sur le milieu ou l'autre bord de la porte marche aussi bien.
    if (!d.open && !matchOver) {
      for (const c of chars) {
        if (!c.alive || c.mode === 'bus' || c.mode === 'drive') continue;
        if (Math.abs(c.pos.y - d.ly) > 3) continue;
        // extrémités du vantail fermé
        const ex = d.ax === 'x' ? d.hx + d.dw : d.hx, ez = d.ax === 'x' ? d.hz : d.hz + d.dw;
        const ux = ex - d.hx, uz = ez - d.hz, n2 = ux * ux + uz * uz || 1;
        const t = clamp(((c.pos.x - d.hx) * ux + (c.pos.z - d.hz) * uz) / n2, 0, 1);
        const px = d.hx + ux * t, pz = d.hz + uz * t;
        const dx = px - c.pos.x, dz = pz - c.pos.z, dist = Math.hypot(dx, dz);
        if (dist > 1.0) continue;
        if (Math.hypot(c.vel.x, c.vel.z) < 3.5) continue;              // il faut courir
        if (c.vel.x * dx + c.vel.z * dz <= 0) continue;                // et foncer dessus
        d.open = true; d.col.passable = true; d.pushT = 0.5;            // porte enfoncée
        sfxAt('door', _v1.set(d.hx, d.ly + 1, d.hz), 1);
        break;
      }
    }
    // ouverture enfoncée : grand écart rapide, puis retour à l'ouverture normale
    let target = d.open ? d.sign * 1.85 : 0, speed = 9;
    if (d.pushT > 0) { d.pushT -= dt; target = d.sign * 2.7; speed = 22; }
    d.angle += (target - d.angle) * Math.min(1, dt * speed);
    if (Math.abs(target - d.angle) < 0.01) d.angle = target;
    d.group.rotation.y = d.angle;
  }
}
// géométrie libre posée sur une face du bâtiment : +x le long du mur, +z vers l'extérieur
function sgeo(s, geo, hex, u, y, n, parent = null, sx = 1, sy = 1, sz = 1) {
  const ry = s.ax === 'x' ? (s.out > 0 ? 0 : Math.PI) : (s.out > 0 ? Math.PI / 2 : -Math.PI / 2);
  if (s.ax === 'x') hdeco(geo, hex, s.x + u, y, s.z + n * s.out, sx, sy, sz, 0, ry, 0, parent);
  else hdeco(geo, hex, s.x + n * s.out, y, s.z + u, sx, sy, sz, 0, ry, 0, parent);
}
// Fenêtre ouverte (on peut sauter et tirer au travers) : encadrement, appui, petits bois fins, vitre transparente.
// k : { frame, style, cols, rows }
function windowFrame(s, ly, op, T, k, parent) {
  const fw = 0.15, y0 = ly + op.y0, h = op.y1 - op.y0, dn = T + 0.14, fr = k.frame, st = k.style;
  sbox(s, fr, op.u - op.w / 2 - fw / 2 + 0.02, y0, 0, fw, h, dn, parent);
  sbox(s, fr, op.u + op.w / 2 + fw / 2 - 0.02, y0, 0, fw, h, dn, parent);
  sbox(s, fr, op.u, ly + op.y1 - 0.02, 0, op.w + fw * 2, st === 'adobe' || st === 'chalet' ? 0.26 : 0.17, dn, parent); // linteau
  sbox(s, k.sill ?? fr, op.u, y0 - 0.13, 0.05, op.w + fw * 2 + 0.16, 0.14, dn + 0.16, parent); // appui
  if (st === 'wood' || st === 'beach') { sbox(s, fr, op.u, ly + op.y1 + 0.15, 0, op.w + fw * 2 + 0.22, 0.08, dn + 0.14, parent); } // corniche
  else if (st === 'brick') { // linteau de pierre et clef
    sbox(s, k.trim, op.u, ly + op.y1 + 0.13, 0, op.w + 0.7, 0.2, T + 0.1, parent); sbox(s, k.trim, op.u, ly + op.y1 + 0.08, T / 2 + 0.06, 0.26, 0.34, 0.12, parent);
  }
  // petits bois (côté extérieur) et vitre au milieu du mur
  const cols = k.cols ?? (op.w > 1.8 ? 3 : 2), rows = k.rows ?? 2;
  for (let i = 1; i < cols; i++) sbox(s, fr, op.u - op.w / 2 + op.w * i / cols, y0, 0.02, 0.05, h, 0.07, parent);
  for (let i = 1; i < rows; i++) sbox(s, fr, op.u, y0 + h * i / rows - 0.025, 0.02, op.w, 0.05, 0.07, parent);
  sbox(s, GLASS, op.u, y0 + 0.01, 0.02, op.w - 0.02, h - 0.02, 0.012, parent);
}
// Toit à deux pans. k : style ; opts : { parent, stepped, snow, chimney, wall }
function gableRoof(cx, cz, topY, w, d, rise, K, wallS, roofS, opts) {
  const alongZ = w <= d, span = (alongZ ? w : d) + 0.5, hs = span / 2, half = (alongZ ? d : w) / 2, T = 0.35, ry = alongZ ? 0 : Math.PI / 2;
  const L = half + (opts.stepped ? -0.1 : T / 2 + K.rake), P = opts.parent;
  const put = (geo, hex, y = topY) => hdeco(geo, hex, cx, y, cz, 1, 1, 1, 0, ry, 0, P);
  const G = gableParts({ hs, y0: 0.05, rise, over: K.over, L, rows: K.rows, lift: K.roof === M.THATCH ? 0.17 : 0.075, th: K.roof === M.THATCH ? 0.3 : 0.18, board: K.roof === M.THATCH ? 0.36 : 0.3 });
  for (const g of G.body) put(g, S(M.WOOD, 0x7a5a40));
  if (!opts.stepped) for (const g of G.boards) put(g, K.roof === M.THATCH ? S(M.THATCH, 0x8f6f3c) : K.trim);
  for (const g of G.tiles) put(g, roofS);
  // faîtage
  const cap = K.roof === M.THATCH ? 0.5 : 0.3;
  put(prism([[-cap / 2, G.yr - cap / 2 * G.k + 0.02], [cap / 2, G.yr - cap / 2 * G.k + 0.02], [cap * 0.3, G.yr + 0.1], [-cap * 0.3, G.yr + 0.1]], -L - 0.03, L + 0.03), K.roof === M.THATCH ? S(M.THATCH, 0x9a7a44) : K.snow ? S(M.SNOW, 0xf2f6fb) : S(M.TRIM, 0x4a3a34));
  // physique : deux pentes marchables jusqu'au bout du débord
  const axis = alongZ ? 'x' : 'z', c0 = alongZ ? cx : cz, l0 = alongZ ? cz : cx;
  P.subs = P.subs || [];
  const top = K.snow ? 0.24 : 0.03;
  for (const sd of [-1, 1]) {
    const e0 = c0 + sd * G.xe, lo = Math.min(e0, c0), hi = Math.max(e0, c0);
    const b = alongZ ? { minX: lo, maxX: hi, minZ: l0 - L, maxZ: l0 + L } : { minZ: lo, maxZ: hi, minX: l0 - L, maxX: l0 + L };
    P.subs.push(addCollider(Object.assign({ type: 'slope', axis, e0, e1: c0, y0: topY + G.ye + top, y1: topY + G.yr + top, minY: topY + G.ye, maxY: topY + G.yr + top }, b)));
  }
  // pignons
  for (const e of [-1, 1]) {
    const zc = e * half;
    if (opts.stepped) { // redents de brique coiffés de pierre
      const n = 4, mk = (wd, y0, y1) => put(prism([[-wd / 2, y0], [wd / 2, y0], [wd / 2, y1], [-wd / 2, y1]], zc - T / 2, zc + T / 2), wallS), cp = (wd, y, x) => put(prism([[x - wd / 2, y], [x + wd / 2, y], [x + wd / 2, y + 0.14], [x - wd / 2, y + 0.14]], zc - T / 2 - 0.07, zc + T / 2 + 0.07), K.trim);
      for (let i = 0; i < n; i++) { const wd = span * (1 - i / n) + 0.2, y1 = (i + 1) * rise / n + 0.22; mk(wd, i === 0 ? -0.35 : i * rise / n + 0.2, y1); const nw = i < n - 1 ? span * (1 - (i + 1) / n) + 0.2 : 0; if (nw) for (const sx of [-1, 1]) cp((wd - nw) / 2 + 0.1, y1, sx * (wd + nw) / 4); else cp(wd + 0.14, y1, 0); }
    } else put(prism([[-hs + 0.1, -0.35], [hs - 0.1, -0.35], [hs - 0.1, 0], [0, rise - 0.12], [-hs + 0.1, 0]], zc - T / 2, zc + T / 2), wallS);
    // lucarne des combles : œil rond, demi-lune ou petite fenêtre
    const zo = zc + e * (T / 2), y = rise * 0.3, sg = (geo, hex) => hdeco(geo, hex, cx + (alongZ ? 0 : zo), topY + y, cz + (alongZ ? zo : 0), 1, 1, 1, 0, alongZ ? 0 : Math.PI / 2, 0, P);
    if (rise > 1.6) {
      const wW = Math.min(1.1, span * 0.13);
      if (K.wall === M.LOGS || K.wall === M.BOARDS) { sg(prism([[-wW / 2 - 0.12, -0.12], [wW / 2 + 0.12, -0.12], [wW / 2 + 0.12, 0.95], [-wW / 2 - 0.12, 0.95]], -0.05, 0.05), K.frame); sg(prism([[-wW / 2, 0], [wW / 2, 0], [wW / 2, 0.83], [-wW / 2, 0.83]], -0.07, 0.07), S(M.PANE, 0x3f5a70)); sg(prism([[-0.03, 0], [0.03, 0], [0.03, 0.83], [-0.03, 0.83]], -0.09, 0.09), K.frame); }
      else { sg(archPoly3(wW + 0.34, 0.75 + 0.17, 0.05), K.frame); sg(archPoly3(wW, 0.75, 0.07), S(M.PANE, 0x3f5a70)); sg(prism([[-0.03, 0], [0.03, 0], [0.03, 0.75], [-0.03, 0.75]], -0.09, 0.09), K.frame); sg(prism([[-wW / 2 - 0.25, -0.12], [wW / 2 + 0.25, -0.12], [wW / 2 + 0.25, 0.02], [-wW / 2 - 0.25, 0.02]], -0.12, 0.12), K.frame); }
    }
  }
  // gouttières le long des deux égouts
  if (K.roof === M.SHINGLE && !K.snow) for (const sd of [-1, 1]) {
    const x = sd * (G.xe + 0.05), y = topY + G.ye - 0.12;
    if (alongZ) hbox(S(M.IRON, 0x8b929a), cx + x, y, cz, 0.14, 0.13, L * 2, P); else hbox(S(M.IRON, 0x8b929a), cx, y, cz + x, L * 2, 0.13, 0.14, P);
  }
  return { ...G, alongZ, hs, half, L, span };
}
const _arch = new Map();
function archPoly3(w, h, t) { const k = w.toFixed(3) + h.toFixed(3) + t; if (!_arch.has(k)) _arch.set(k, prism(archPoly(w, h), -t, t)); return _arch.get(k); }
// petite lucarne à fronton sur un pan (sd = -1 / 1), à la distance t du faîte
function dormer(cx, cz, topY, R_, K, wallS, roofS, sd, t, along, parent) {
  const k = R_.k, xf = R_.hs * t, yb = R_.yr - xf * k, w = 1.5, hw = 1.15, rise = 0.75, back = Math.min(xf - 0.1, (hw + 0.1) / k);
  const yTop = topY + yb + hw, A = R_.alongZ;
  const at = (n, u) => A ? [cx + sd * n, cz + u] : [cx + u, cz + sd * n];
  const ry = A ? (sd > 0 ? Math.PI / 2 : -Math.PI / 2) : (sd > 0 ? 0 : Math.PI); // +z local = vers l'extérieur
  const put = (geo, hex, n, y) => { const [x, z] = at(n, along); hdeco(geo, hex, x, y, z, 1, 1, 1, 0, ry, 0, parent); };
  const q = (a, b, c, e) => [[a, b], [c, b], [c, e], [a, e]];
  put(prism([[-w / 2, -0.2], [w / 2, -0.2], [w / 2, hw], [0, hw + rise - 0.08], [-w / 2, hw]], -back - 0.2, 0), wallS, xf, topY + yb);
  put(prism(q(-0.46, 0.12, 0.46, 1.06), 0, 0.06), K.frame, xf, topY + yb); put(prism(q(-0.36, 0.22, 0.36, 0.96), 0, 0.08), S(M.PANE, 0x3f5a70), xf, topY + yb);
  put(prism(q(-0.025, 0.22, 0.025, 0.96), 0, 0.1), K.frame, xf, topY + yb); put(prism(q(-0.36, 0.57, 0.36, 0.62), 0, 0.1), K.frame, xf, topY + yb);
  const g = gableParts({ hs: w / 2, y0: 0, rise, over: 0.22, L: 1, rows: 3, lift: 0.05, th: 0.1, board: 0.16 }), len = back + 1.0;
  const shift = (geo) => { const c = geo.clone(); c.scale(1, 1, len / 2); c.translate(0, 0, 0.22 - len / 2); return c; };
  for (const p of g.body) put(shift(p), S(M.WOOD, 0x7a5a40), xf, yTop); for (const p of g.tiles) put(shift(p), roofS, xf, yTop); put(shift(g.boards[1]), K.trim, xf, yTop); put(shift(g.boards[3]), K.trim, xf, yTop);
  const [mx, mz] = at(xf - 0.6, along), hx = A ? 0.6 : w / 2, hz = A ? w / 2 : 0.6;
  parent.subs.push(addCollider({ type: 'box', minX: mx - hx, maxX: mx + hx, minZ: mz - hz, maxZ: mz + hz, minY: topY + yb - 0.2, maxY: yTop + 0.35 }));
}
// Meubles du pack 3D : instanciés par flora, visibles seulement autour de la caméra.
{ const FD = LOWQ ? 26 : HIGHQ ? 62 : 46; for (const id in MEUBLE_SIZE) { const r = Math.max(...MEUBLE_SIZE[id]) < 0.4 ? FD * 0.5 : FD; flora.kind(id, { R: r, fade: r }); } }
const HOME_SETS = ['table', 'bed', 'sofa', 'shelf', 'rug', 'tv', 'desk', 'wardrobe', 'plant', 'armchair', 'boxes', 'bath'];
const OFFICE_SETS = ['desk', 'files', 'cooler', 'desk', 'lounge', 'vending', 'shelf', 'desk', 'plant', 'boxes', 'printer', 'sofa'];
const _fc = new THREE.Color();
function furniture(cx, cz, y, w, d, skipCorner, accent, avoid, office) {
  // Intérieurs meublés : un ensemble par quadrant libre, dos au mur le plus proche.
  // avoid = [{x, z}] : emplacements à laisser libres (coffres, caisses de munitions)
  const spots = [[-1, -1], [1, -1], [1, 1], [-1, 1]].filter((q) => !(skipCorner && q[0] === -1 && q[1] === -1));
  const kinds = office ? OFFICE_SETS : HOME_SETS, used = new Set();
  let placed = 0;
  const maxPieces = Math.min(spots.length, w >= 10 ? 5 : 4); // grandes maisons mieux meublées
  for (let i = 0; i < spots.length && placed < maxPieces; i++) {
    const [qx, qz] = spots[i], x = cx + qx * w / 4, z = cz + qz * d / 4, s = qz > 0 ? -1 : 1; // s = -1 : demi-tour
    if (avoid && avoid.some((a) => Math.hypot(a.x - x, a.z - z) < 2)) continue;
    let k = pick(kinds); for (let n = 0; n < 6 && used.has(k); n++) k = pick(kinds);
    used.add(k);
    // ensemble de meubles : modèles + colliders, pour pouvoir le briser d'un bloc (chasse-neige)
    const set = { items: [], cols: [], house: curHouse, d0: curHouse ? curHouse.deco.length : 0 };
    const put = (id, dx = 0, dy = 0, dz = 0, ry = 0, col = null) => { const it = flora.add(id, x + s * dx, y + dy, z + s * dz, ry + (s < 0 ? Math.PI : 0), 1, 1, 1, col === null ? null : _fc.setHex(col)); set.items.push(it); return it; };
    const solid = (dx, dz, hx, hz, h) => { const c = propBox(x + s * dx, y, z + s * dz, hx, hz, h); set.cols.push(c); return c; };
    const small = (h, list, dx, dz) => put(pick(list), dx, h, dz, rand(6.28));
    if (k === 'table') {
      put('table'); put('chaise', 0.1, 0, 0.66, Math.PI + rand(-0.4, 0.4)); small(0.83, ['mug', 'cafe', 'soda'], -0.45, 0.05); small(0.83, ['papiers', 'bloc', 'livres'], 0.3, -0.08);
      solid(0, 0, 0.8, 0.34, 0.83); solid(0.1, 0.68, 0.3, 0.3, 1.0);
    } else if (k === 'bed') { // pas de lit dans le pack : le lit d'origine, avec chevet et lampe
      hbox(0x6e4a2c, x, y, z, 1.4, 0.4, 2.1); hbox(accent, x, y + 0.4, z + s * 0.15, 1.35, 0.16, 1.7); hbox(0xffffff, x, y + 0.4, z - s * 0.75, 1.0, 0.2, 0.45); hbox(0x6e4a2c, x, y, z - s * 1.05, 1.5, 1.0, 0.12);
      put('chevet', 1.04, 0, -0.72); put('lampebur', 1.04, 0.55, -0.74); solid(0, -0.03, 0.75, 1.08, 0.6); solid(1.04, -0.72, 0.28, 0.28, 0.55);
    } else if (k === 'sofa') { put('tapisrond', 0, 0.01, 0.75); put('canape', 0, 0, 0, 0, accent); put('coussin', 0, 0.48, 0.12); solid(0, 0, 1.05, 0.48, 0.84); }
    else if (k === 'armchair') { put('fauteuil', -0.25, 0, 0, rand(-0.3, 0.3), accent); put(pick(['lampe', 'lampe2']), 0.75, 0, -0.25); solid(-0.25, 0, 0.62, 0.48, 0.79); solid(0.75, -0.25, 0.16, 0.16, 1.5); }
    else if (k === 'lounge') { put('tablerond'); put('pouf', -1.0, 0, 0.25, rand(6.28), accent); put('pouf', 0.95, 0, 0.35, rand(6.28), 0x3b6fd1); small(0.46, ['cafe', 'mug', 'soda'], 0.2, 0.1); put('bloc', -0.25, 0.46, 0); solid(0, 0, 0.55, 0.55, 0.46); }
    else if (k === 'shelf') { put('biblio'); put('livres', -0.4, 1.75, 0, 0.5); small(1.75, ['cactus', 'trophee'], 0.45, 0); solid(0, 0, 0.75, 0.2, 1.8); }
    else if (k === 'rug') { put('tapis', 0, 0.01, 0); put('pouf', 0.5, 0.02, -0.1, rand(6.28), accent); put('skate', -0.55, 0.03, 0.3, rand(-0.5, 0.5)); } // décor, sans collision
    else if (k === 'tv') { put('meubletv'); put('ecran', 0, 0.56, -0.05); put('corbeille', 1.0, 0, 0); solid(0, 0, 0.76, 0.4, 1.4); }
    else if (k === 'desk') {
      const [id, h] = pick([['bureau', 0.81], ['bureau2', 0.78], ['bureau3', 0.86]]);
      put(id); put('ordi', 0.1, h, -0.02); put('lampebur', -0.6, h, -0.12, 0.5); small(h, ['mug', 'cafe', 'soda'], -0.42, 0.18); put('chaise', 0, 0, 0.78, Math.PI + rand(-0.5, 0.5)); put('corbeille', 1.05, 0, 0.1);
      solid(0, 0, 0.8, 0.42, 0.85); solid(0, 0.78, 0.3, 0.3, 1.0);
    } else if (k === 'wardrobe') { put('armoire'); small(1.29, ['trophee', 'cactus', 'livres'], -0.3, 0); put('porteman', 1.0, 0, 0); solid(0, 0, 0.66, 0.4, 1.3); solid(1.0, 0, 0.14, 0.14, 1.7); }
    else if (k === 'plant') { put(pick(['plante1', 'plante2', 'plante3', 'plante4']), 0, 0, 0, rand(6.28)); solid(0, 0, 0.26, 0.26, 0.7); }
    else if (k === 'boxes') { put('cartons', 0, 0, 0, pick([0, Math.PI])); put('carton', 0.95, 0, 0.15, rand(-0.2, 0.2)); solid(0, 0, 0.6, 0.43, 1.4); solid(0.95, 0.15, 0.3, 0.3, 0.6); }
    else if (k === 'bath') { put('toilettes', -0.55); put('rouleaux', -1.05, 0, -0.2); put('lavabo', 0.55); solid(-0.55, 0, 0.32, 0.44, 0.95); solid(0.55, 0, 0.46, 0.28, 0.95); }
    else if (k === 'files') { for (let j = 0; j < 3; j++) put('classeur', (j - 1) * 0.6); put('papiers', -0.55, 1.35, 0); put('cactus', 0.6, 1.35, 0); solid(0, 0, 0.9, 0.34, 1.35); }
    else if (k === 'cooler') { put('fontaine', -0.3); put('poubelle', 0.35); put('plante4', 0.95, 0, 0, rand(6.28)); solid(-0.3, 0, 0.18, 0.2, 1.35); solid(0.35, 0, 0.22, 0.22, 0.6); }
    else if (k === 'vending') { put('distrib', -0.3); put('poubelle', 0.6, 0, 0.1); put('extinct', 1.0, 0, -0.2); solid(-0.3, 0, 0.52, 0.54, 1.95); solid(0.6, 0.1, 0.22, 0.22, 0.6); }
    else { put('bureau2'); put('imprim', -0.35, 0.78, 0); put('papiers', 0.4, 0.78, 0, 0.3); put('carton', 1.15, 0, 0.05); solid(0, 0, 0.8, 0.42, 0.85); solid(1.15, 0.05, 0.28, 0.28, 0.6); } // printer
    if (set.house) set.deco = set.house.deco.slice(set.d0); // lit : boîtes du décor fusionné de la maison
    for (const c of set.cols) c.furn = set;
    placed++;
  }
  // suspension au plafond, décalée à l'écart de l'escalier et au-dessus des têtes
  flora.add(office ? 'plafond2' : 'plafond', cx + w / 8, y + 2.86, cz + d / 8, 0, 1);
}
// collider de décor indestructible (mobilier, coffres, caisses, pads…)
const propCols = [];
function propBox(x, y, z, hx, hz, h) {
  if (AGX) { x = AGX.X(x); z = AGX.Z(z); hx *= AGX.k; hz *= AGX.k; }
  const c = addCollider({ type: 'box', minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, minY: y, maxY: y + h, indestructible: true, kind: 'prop' });
  propCols.push(c); return c;
}
// ensemble de meubles brisé (voiture chasse-neige) : modèles retirés, colliders supprimés, éclats
function smashFurn(set) {
  if (!set || set.gone) return;
  set.gone = true;
  for (const it of set.items) if (it) flora.remove(it);
  if (set.deco && set.deco.length) { // pièces fusionnées au décor de la maison (lit) : retirées puis étage reconstruit
    const H = set.house, chunks = new Set(set.deco.map((e) => e.chunk));
    H.deco = H.deco.filter((e) => !set.deco.includes(e));
    for (const k of chunks) rebuildHouse(H, k);
  }
  const c0 = set.cols[0];
  for (const c of set.cols) removePropCol(c);
  if (c0) { const p = _v1.set((c0.minX + c0.maxX) / 2, c0.minY + 0.5, (c0.minZ + c0.maxZ) / 2); burst(p, 0xb08a5a, 12, 6, 0.22, 1, 0.8); sfxAt('break', p, 0.5); }
  for (const c of set.cols) debrisFromBox(Object.assign({ mat: 'furn' }, { minX: c.minX, maxX: c.maxX, minY: c.minY, maxY: c.maxY, minZ: c.minZ, maxZ: c.maxZ }), collapseImp);
}
function removePropCol(c) {
  if (!c) return;
  removeCollider(c);
  const i = propCols.indexOf(c); if (i >= 0) propCols.splice(i, 1);
}
// AABB englobant un rectangle tourné (coffres, caisses orientés)
// Collision circulaire (cylindre) faite de bandes de boîtes : suit exactement un socle ou un dôme rond, sans coins invisibles
function propDisc(x, y, z, r, h, n = 10) {
  const cols = [], w = (2 * r) / n;
  for (let i = 0; i < n; i++) {
    const x0 = -r + i * w, x1 = x0 + w, far = Math.max(Math.abs(x0), Math.abs(x1)); // bord le plus éloigné : la bande reste dans le cercle
    const hz = Math.sqrt(Math.max(0, r * r - far * far)); if (hz < 0.1) continue;
    cols.push(propBox(x + (x0 + x1) / 2, y, z, w / 2, hz, h));
  }
  return cols;
}
function propBoxRot(x, y, z, hx, hz, h, a) {
  const ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a));
  return propBox(x, y, z, hx * ca + hz * sa, hx * sa + hz * ca, h);
}
function buildHouseInner(cx, cz, baseY, w, d, rot, style) {
  // rot: 0..3 -> door side
  if (!HOUSE_KIT[style]) style = 'wood';
  const K = { ...HOUSE_KIT[style], snow: style === 'chalet' };
  const hr = mulberry32((Math.round(cx * 73) ^ Math.round(cz * 179)) >>> 0), hp = (a) => a[(hr() * a.length) | 0], RICH = !LOWQ; // hasard des détails, propre à chaque maison
  const wallHex = S(K.wall, hp(K.walls)), roofHex = S(K.roof, hp(K.roofs)), doorC = hp(K.door), shutC = K.shut && S(M.LOUVER, hp(K.shut)), accent = doorC, mat = K.mat, inner = hp(INNER_WALLS);
  const twoStory = (style === 'brick' || style === 'wood' || style === 'adobe') && w >= 10 && R() < 0.45;
  const H = 4, T = 0.35, levels = twoStory ? 2 : 1, alongZ = w <= d;
  addHouseZone(cx, cz, w, d, baseY, levels * H + 0.5);
  const o = { hp: K.hp, mat, inner };
  const upHex = style === 'wood' && twoStory && hr() < 0.5 ? S(M.BOARDS, wallHex & 0xffffff) : wallHex; // étage en planches verticales
  // soubassement de pierre et parquet
  makeStructBox(cx, baseY - 3, cz, w + 0.6, 3.15, d + 0.6, matC(K.base & 0xffffff), { indestructible: true, sm: K.base >>> 24 });
  hbox(S(style === 'adobe' ? M.PAVE : M.FLOOR, style === 'adobe' ? 0xc98a5c : hp([0xb98a5a, 0xa8764a, 0xc79c68, 0x8f6440])), cx, baseY + 0.15, cz, w - 0.3, 0.03, d - 0.3);
  const sides = footprintSides(cx, cz, w, d);
  // cheminée extérieure adossée à un pignon (jamais côté porte)
  const gables = alongZ ? [0, 2] : [1, 3], chimSide = (style === 'wood' || style === 'chalet') ? gables.find((g) => g !== rot && g !== (rot + 2) % 4) ?? gables.find((g) => g !== rot) : -1;
  const wk = { frame: K.frame, trim: K.trim, style, sill: style === 'brick' ? K.trim : undefined };
  for (let lv = 0; lv < levels; lv++) {
    const ly = baseY + lv * H, wh = lv ? upHex : wallHex;
    sides.forEach((s, i) => {
      const door = lv === 0 && i === rot, ops = [], y0 = 0.95, y1 = style === 'adobe' ? 2.55 : 2.8;
      const win = (u, ww) => ops.push({ u, w: ww, y0, y1, kind: 'win' });
      if (door) { ops.push({ u: 0, w: 1.8, y0: 0, y1: 2.6, kind: 'door' }); if (s.len >= 8) for (const sd of [-1, 1]) win(sd * s.len * 0.335, s.len >= 10 ? 1.5 : 1.2); }
      else if (i === chimSide || s.len >= 10 || hr() < 0.5) { win(-s.len / 4, s.len >= 10 ? 1.6 : 1.35); win(s.len / 4, s.len >= 10 ? 1.6 : 1.35); if (s.len >= 12 && i !== chimSide) win(0, 1.6); }
      else win(0, 2.3);
      wallWithOpenings(s, ly, H, T, ops, wh, o);
      for (const op of ops) {
        const par = op.sill || op.lintel;
        if (op.kind === 'win') {
          windowFrame(s, ly, op, T, wk, par);
          const gap = op.w / 2 + 0.15, sw = Math.min(0.52, op.w * 0.36), hh = op.y1 - op.y0;
          if (shutC && op.w < 2 && style !== 'beach') for (const sd of [-1, 1]) { // persiennes
            sbox(s, shutC, op.u + sd * (gap + sw / 2 + 0.03), ly + op.y0, T / 2 + 0.05, sw, hh, 0.07, par);
            sbox(s, S(M.TRIM, shutC & 0xffffff), op.u + sd * (gap + sw / 2 + 0.03), ly + op.y0 + hh * 0.48, T / 2 + 0.06, sw + 0.02, 0.1, 0.09, par);
          }
          if (style === 'beach' && s.ax === 'x') hdeco(BOX, shutC, s.x + op.u, ly + op.y1 - 0.02, s.z + s.out * (T / 2 + 0.5), op.w + 0.2, 0.06, 1.05, s.out * 0.5, 0, 0, par); // volet relevé
          else if (style === 'beach') hdeco(BOX, shutC, s.x + s.out * (T / 2 + 0.5), ly + op.y1 - 0.02, s.z + op.u, 1.05, 0.06, op.w + 0.2, 0, 0, -s.out * 0.5, par);
          if (style === 'adobe') { // auvent de tuiles sur consoles de bois
            const aw = op.w + 0.9; sgeo(s, tileRows(0.85, -0.5, 0, 0, -aw / 2, aw / 2, 3, 0.06).rotateY(-Math.PI / 2), roofHex, op.u, ly + op.y1 + 0.72, T / 2, par);
            for (const sd of [-1, 1]) sbox(s, K.frame, op.u + sd * (aw / 2 - 0.2), ly + op.y1 + 0.16, T / 2 + 0.36, 0.13, 0.13, 0.72, par);
          }
          if ((style === 'wood' || style === 'chalet' || style === 'adobe') && lv === 0 && hr() < 0.65 || (lv > 0 && hr() < 0.35)) { // jardinière fleurie
            sbox(s, S(M.WOOD, style === 'chalet' ? 0x6b4628 : 0x8a5c38), op.u, ly + op.y0 - 0.5, T / 2 + 0.24, op.w + 0.1, 0.3, 0.34, par);
            sbox(s, S(M.LEAF, 0x4f8a3a), op.u, ly + op.y0 - 0.24, T / 2 + 0.25, op.w, 0.16, 0.36, par);
            const fc = hp([[0xe8465a, 0xff8fa8], [0xf2c230, 0xffffff], [0xa65fd0, 0xff9de0], [0xff6a3a, 0xffd24a]]), nf = RICH ? 7 : 4;
            for (let f = 0; f < nf; f++) hdeco(SPH_GEO, fc[f & 1], ...spos(s, op.u - op.w / 2 + 0.12 + f * (op.w - 0.24) / (nf - 1), T / 2 + 0.25 + (f % 3 - 1) * 0.09), 0.17, 0.15, 0.17, 0, 0, 0, par, 'XYZ', ly + op.y0 - 0.06 + (f % 2) * 0.05);
          }
        } else {
          addDoor(s, ly, op, T, doorC); // porte réelle : elle s'ouvre avec E et bloque le passage fermée
          const fr = style === 'brick' ? K.trim : K.frame;
          sbox(s, fr, 0, ly + op.y1, 0, op.w + 0.44, 0.22, T + 0.16, par);
          for (const sd of [-1, 1]) sbox(s, fr, sd * (op.w / 2 + 0.1), ly, 0, 0.2, op.y1, T + 0.16, null);
          housePorch(s, baseY, ly, op, T, { K, style, roofHex, wallHex, accent, par, hr, RICH });
        }
      }
      // plinthe : pierre dehors, bois peint dedans (interrompue devant la porte)
      if (lv === 0) for (const [a, b] of door ? [[-s.len / 2 - 0.2, -1.1], [1.1, s.len / 2 + 0.2]] : [[-s.len / 2 - 0.2, s.len / 2 + 0.2]]) sbox(s, K.base, (a + b) / 2, baseY + 0.15, 0.09, b - a, style === 'adobe' ? 0.42 : 0.55, T);
      for (const [a, b] of door ? [[-s.len / 2 + 0.2, -1.1], [1.1, s.len / 2 - 0.2]] : [[-s.len / 2 + 0.2, s.len / 2 - 0.2]]) sbox(s, S(M.TRIM, 0xefe8da), (a + b) / 2, ly + (lv ? 0.12 : 0.15), -T / 2 - 0.02, b - a, 0.18, 0.05);
      // rampe intérieure dans l'angle nord-ouest des maisons à étage : mur laissé nu
      wallDecor(s, ly, H, T, ops, { accent, office: style === 'bunker', skip: twoStory && (i === 0 || i === 3) ? (u0) => u0 < -s.len / 2 + 4.6 : null });
    });
    // angles : planches cornières, chaînes de pierre, rondins croisés ou contreforts
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const px = cx + sx * w / 2, pz = cz + sz * d / 2;
      if (style === 'brick' && RICH) for (let q = 0; q < 9; q++) { const a = q % 2 ? 0.52 : 0.78, b = q % 2 ? 0.78 : 0.52; hbox(K.trim, px - sx * (a - 0.46) / 2, ly + 0.05 + q * 0.44, pz + sz * 0.03, a, 0.36, 0.4); hbox(K.trim, px + sx * 0.03, ly + 0.05 + q * 0.44, pz - sz * (b - 0.46) / 2, 0.4, 0.36, b); }
      else if (style === 'chalet') { if (RICH) for (let q = 0; q < 9; q++) { const lx = q % 2 === 0; hdeco(CYL8, S(M.WOOD, 0x8a5a34), px + (lx ? sx * 0.22 : 0), ly + 0.23 + q * 0.44, pz + (lx ? 0 : sz * 0.22), 0.37, 0.9, 0.37, lx ? 0 : Math.PI / 2, 0, lx ? Math.PI / 2 : 0); } else hbox(K.trim, px + sx * 0.08, ly, pz + sz * 0.08, 0.5, H, 0.5); }
      else if (style === 'adobe') { hbox(wallHex, px + sx * 0.05, ly, pz + sz * 0.05, 0.44, H, 0.44); if (!lv) hbox(wallHex, px + sx * 0.15, ly, pz + sz * 0.15, 0.64, 1.5, 0.64); }
      else hbox(K.trim, px + sx * 0.04, ly, pz + sz * 0.04, 0.42, H, 0.42);
    }
    if (lv > 0) for (const s of sides) { sbox(s, K.trim, 0, ly - 0.16, 0, s.len + 0.5, 0.28, T + 0.16); if (style === 'brick') sbox(s, K.trim, 0, ly + 0.14, 0, s.len + 0.6, 0.1, T + 0.28); }
  }
  if (twoStory) {
    // interior ramp (rises toward +z) and upper floor with a stair hole
    const x0 = cx - w / 2, z0 = cz - d / 2; // case d'angle exacte de la grille
    hdeco(rampDecoGeo, S(M.WOOD, 0x9a7048), x0 + 2, baseY + 2, z0 + 2, 1, 1, 1, Math.PI / 4, Math.PI, 0, null, 'YXZ');
    addCollider({ type: 'ramp', cx: x0 / CELL, cz: z0 / CELL, y: baseY, d: 2, minX: x0, maxX: x0 + CELL, minZ: z0, maxZ: z0 + CELL, minY: baseY, maxY: baseY + CELL });
    const slab = matC(0xb08a5e), so = { hp: 240, mat, indestructible: true, sm: M.FLOOR, faces: [{ n: [0, -1, 0], hex: CEIL }] };
    const ax0 = x0 + 4, ax1 = cx + w / 2;
    makeStructBox((ax0 + ax1) / 2, baseY + H - 0.12, cz, ax1 - ax0, 0.24, d, slab, so);
    const bx0 = cx - w / 2, bz0 = z0 + 4, bz1 = cz + d / 2;
    makeStructBox((bx0 + ax0) / 2, baseY + H - 0.12, (bz0 + bz1) / 2, ax0 - bx0, 0.24, bz1 - bz0, slab, so);
    // coffre de l'étage placé avant le mobilier : le mobilier évite son emplacement
    const upAvoid = [];
    if (R() < 0.6) { const c = spawnChest(cx + w / 4 + rand(-1, 1), baseY + H + 0.12, cz - d / 4); upAvoid.push({ x: c.x, z: c.z }); }
    furniture(cx, cz, baseY + H + 0.12, w, d, true, accent, upAvoid);
    lootSpots.push({ x: cx + w / 4, y: baseY + H + 0.15, z: cz + rand(-d / 4, d / 4) });
  }
  // coffre / caisse de munitions du rez posés avant le mobilier : plus rien n'apparaît dedans
  const avoid = [];
  if (R() < 0.75) { const c = spawnChest(cx + rand(-w / 4, w / 4), baseY, cz + rand(-d / 4, d / 4) + (twoStory ? 1 : 0)); avoid.push({ x: c.x, z: c.z }); }
  lootSpots.push({ x: cx + rand(0, w / 3), y: baseY + 0.2, z: cz + rand(-d / 3, d / 3) });
  if (R() < 0.5) { const a = spawnAmmoBox(cx + rand(0, w / 3), baseY, cz + rand(-d / 3, d / 3)); ammoBoxes.push(a); avoid.push({ x: a.x, z: a.z }); }
  furniture(cx, cz, baseY + 0.17, w, d, twoStory, accent, avoid);
  const topY = baseY + H * levels;
  // dalle de plafond (marchable) puis toiture
  const flat = style === 'adobe';
  const roofCol = makeStructBox(cx, topY, cz, w + (flat ? 0.5 : 0.4), 0.35, d + (flat ? 0.5 : 0.4), matC(flat ? 0xc98a5c : K.trim & 0xffffff), { hp: 220, mat, sm: flat ? M.PAVE : M.TRIM, faces: [{ n: [0, -1, 0], hex: CEIL }] });
  if (flat) {
    for (const s of sides) { // acrotère arrondi, poutres apparentes, gargouilles
      sbox(s, wallHex, 0, topY - 0.05, 0.1, s.len + 0.75, 1.0, 0.42, roofCol);
      sbox(s, K.trim, 0, topY + 0.93, 0.1, s.len + 0.85, 0.12, 0.52, roofCol);
      for (let u = -s.len / 2 + 0.9; u < s.len / 2 - 0.4; u += 1.15) { const [x, y_, z] = spos(s, u, T / 2 + 0.42); hdeco(CYL8, K.frame, x, topY - 0.32, z, 0.24, 0.95, 0.24, s.ax === 'x' ? Math.PI / 2 : 0, 0, s.ax === 'x' ? 0 : Math.PI / 2, roofCol); }
    }
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { hbox(wallHex, cx + sx * (w / 2 + 0.05), topY - 0.05, cz + sz * (d / 2 + 0.05), 0.8, 1.35, 0.8, roofCol); hbox(K.trim, cx + sx * (w / 2 + 0.05), topY + 1.3, cz + sz * (d / 2 + 0.05), 0.92, 0.12, 0.92, roofCol); }
    // édicule de toit : petit volume plein coiffé de tuiles, pergola et jarre
    const kx = hr() < 0.5 ? 1 : -1, kz = hr() < 0.5 ? 1 : -1, vx = cx + kx * (w / 2 - 1.75), vz = cz + kz * (d / 2 - 1.75);
    makeStructBox(vx, topY + 0.35, vz, 2.6, 2.1, 2.6, matC(wallHex & 0xffffff), { hp: 220, mat, sm: wallHex >>> 24 });
    const vg = gableParts({ hs: 1.3, y0: 0, rise: 0.75, over: 0.35, L: 1.6, rows: 4, lift: 0.07, th: 0.16, board: 0.2 });
    for (const g of vg.tiles) hdeco(g, roofHex, vx, topY + 2.45, vz, 1, 1, 1); for (const g of [...vg.body, ...vg.boards]) hdeco(g, K.frame, vx, topY + 2.45, vz, 1, 1, 1);
    for (const e of [-1, 1]) hdeco(prism([[-1.25, 0], [1.25, 0], [0, 0.7]], -0.1, 0.1), wallHex, vx, topY + 2.45, vz + e * 1.2, 1, 1, 1);
    hdeco(archPoly3(0.8, 0.5, 0.05), S(M.PANE, 0x2f4a5a), vx - kx * 1.3, topY + 1.6, vz, 1, 1, 1, 0, Math.PI / 2, 0); hbox(S(M.PANE, 0x2f4a5a), vx - kx * 1.3, topY + 0.9, vz, 0.1, 0.72, 0.8);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) hbox(K.frame, vx - kx * 3.3 + a * 1.1, topY + 0.35, vz + b * 1.1, 0.14, 2.1, 0.14, roofCol);
    for (let q = 0; q < 6; q++) hbox(K.frame, vx - kx * 3.3 - 1.2 + q * 0.48, topY + 2.45, vz, 0.12, 0.14, 2.7, roofCol);
    hdeco(SPH_GEO, S(M.STUCCO, 0xb8643a), cx - kx * (w / 2 - 1), topY + 0.8, cz - kz * (d / 2 - 1), 0.8, 0.95, 0.8, 0, 0, 0, roofCol); hdeco(CYL8, S(M.STUCCO, 0xa5552f), cx - kx * (w / 2 - 1), topY + 1.28, cz - kz * (d / 2 - 1), 0.45, 0.2, 0.45, 0, 0, 0, roofCol);
  } else {
    const span = Math.min(w, d) + 0.5, rise = span * K.rise;
    const RF = gableRoof(cx, cz, topY + 0.35, w, d, rise, K, K.wall === M.LOGS ? S(M.BOARDS, wallHex & 0xffffff) : upHex, roofHex, { parent: roofCol, stepped: style === 'brick' });
    if (K.snow) { // manteau de neige, congères au bord et stalactites
      const L = RF.L + 0.04, ry = RF.alongZ ? 0 : Math.PI / 2, put = (g, hex) => hdeco(g, hex, cx, topY + 0.35, cz, 1, 1, 1, 0, ry, 0, roofCol), sn = S(M.SNOW, 0xf2f6fb);
      for (const sd of [-1, 1]) {
        const P = [[0, RF.yr + 0.06], [sd * (RF.xe + 0.1), RF.ye + 0.04], [sd * (RF.xe + 0.16), RF.ye + 0.14], [sd * (RF.xe - 0.02), RF.ye + 0.3], [sd * RF.xe * 0.55, RF.yr - RF.k * RF.xe * 0.55 + 0.3], [0, RF.yr + 0.3]];
        put(prism(sd > 0 ? P : P.slice().reverse(), -L, L), sn);
        if (RICH) for (let q = 0; q < 16; q++) { const z = -L + 0.3 + (q + hr() * 0.7) * (2 * L - 0.6) / 16, h = 0.18 + hr() * 0.5, x = sd * (RF.xe + 0.02); hdeco(CONE6, 0xd6ecfa, cx + (RF.alongZ ? x : z), topY + 0.35 + RF.ye - 0.12 - h / 2, cz + (RF.alongZ ? z : x), 0.11, h, 0.11, Math.PI, 0, 0, roofCol); }
      }
      for (const e of [-1, 1]) for (const sd of [-1, 1]) { // consoles sous le débord
        const x = sd * (RF.hs - 0.25), z = e * (RF.half + 0.55); hbox(K.trim, cx + (RF.alongZ ? x : z), topY - 0.05, cz + (RF.alongZ ? z : x), RF.alongZ ? 0.24 : 1.1, 0.24, RF.alongZ ? 1.1 : 0.24, roofCol);
      }
      // balcon de bois sur le pignon opposé à la cheminée
      const gi = gables.find((g) => g !== chimSide), s = sides[gi], bl = Math.min(5.4, s.len - 1.4), by = topY - 0.3;
      sbox(s, K.trim, 0, by, T / 2 + 0.5, bl, 0.16, 1.0, roofCol);
      for (const sd of [-1, 1]) { sbox(s, K.trim, sd * (bl / 2 - 0.5), by - 0.55, T / 2 + 0.32, 0.16, 0.55, 0.5, roofCol); sbox(s, K.frame, sd * (bl / 2 - 0.05), by + 0.16, T / 2 + 0.5, 0.1, 0.95, 1.0, roofCol); }
      sbox(s, K.frame, 0, by + 1.05, T / 2 + 0.96, bl, 0.12, 0.14, roofCol);
      for (let u = -bl / 2 + 0.2; u < bl / 2; u += 0.34) sbox(s, S(M.WOOD, 0x8a5a34), u, by + 0.16, T / 2 + 0.96, 0.22, 0.9, 0.05, roofCol);
    }
    if (chimSide >= 0) { // conduit de pierre ou de brique, large au foyer
      const s = sides[chimSide], cm = style === 'chalet' ? S(M.STONE, 0x8f8b84) : S(M.BRICK, 0x9a4f3c), gh = topY + 0.35 + rise, n = T / 2 + 0.38;
      const [x, , z] = spos(s, 0, n), sx = s.ax === 'x';
      makeStructBox(x, baseY - 0.5, z, sx ? 1.9 : 0.8, 3.1, sx ? 0.8 : 1.9, matC(cm & 0xffffff), { indestructible: true, sm: cm >>> 24 });
      sgeo(s, prism([[-0.95, 0], [0.95, 0], [0.55, 0.6], [-0.55, 0.6]], -0.4, 0.4), cm, 0, baseY + 2.6, n); sbox(s, cm, 0, baseY + 3.2, n, 1.1, gh - baseY - 3.2 + 0.7, 0.8);
      sbox(s, K.base, 0, gh + 0.7, n, 1.34, 0.16, 1.04); sbox(s, 0x2f2a28, 0, gh + 0.86, n, 0.7, 0.24, 0.4); if (K.snow) sbox(s, S(M.SNOW, 0xf2f6fb), 0, gh + 0.86, n, 1.3, 0.14, 1.0);
    } else if (style === 'brick') for (const e of [-1, 1]) { // souches doubles sur les pignons
      const z = e * RF.half; for (const q of [-0.2, 0.2]) hdeco(CYL8, S(M.STUCCO, 0xb0603c), cx + (RF.alongZ ? q : z), topY + 0.35 + rise + 1.25, cz + (RF.alongZ ? z : q), 0.26, 0.5, 0.26, 0, 0, 0, roofCol);
      hbox(S(M.BRICK, wallHex & 0xffffff), cx + (RF.alongZ ? 0 : z), topY + 0.35 + rise + 0.3, cz + (RF.alongZ ? z : 0), RF.alongZ ? 1.0 : 0.6, 0.65, RF.alongZ ? 0.6 : 1.0, roofCol);
      hbox(K.trim, cx + (RF.alongZ ? 0 : z), topY + 0.35 + rise + 0.95, cz + (RF.alongZ ? z : 0), RF.alongZ ? 1.14 : 0.74, 0.12, RF.alongZ ? 0.74 : 1.14, roofCol);
    }
    if ((style === 'wood' || style === 'brick') && Math.max(w, d) >= 10) for (const sd of [-1, 1]) for (const u of Math.max(w, d) >= 12 ? [-2.6, 2.6] : [0]) dormer(cx, cz, topY + 0.35, RF, K, S(style === 'brick' ? M.TRIM : M.SIDING, style === 'brick' ? K.trim & 0xffffff : wallHex & 0xffffff), roofHex, sd, 0.72, u, roofCol);
  }
  // --- abords : allée de dalles, boîte aux lettres, massifs, banc
  {
    const ds = sides[rot], DW = ds.len, near = T / 2 + 2.25;
    for (let k = 0; k < 4; k++) sbox(ds, S(M.PAVE, style === 'adobe' ? 0xc9a070 : 0xa8a298), (k % 2 ? 0.18 : -0.18), baseY + 0.02, near + 0.35 + k * 0.82, 1.5 - (k % 2) * 0.2, 0.07, 0.66);
    sbox(ds, S(M.WOOD, 0x5a4230), 1.5, baseY, near + 2.6, 0.1, 1.05, 0.1); sbox(ds, S(M.TRIM, doorC), 1.5, baseY + 1.0, near + 2.6, 0.28, 0.26, 0.46); sbox(ds, 0xf2c230, 1.5, baseY + 1.26, near + 2.75, 0.04, 0.16, 0.04);
    if (style !== 'chalet' && style !== 'adobe') for (const sd of [-1, 1]) { // haies basses sous les fenêtres
      const a = 1.9, b = DW / 2 - 0.3, u = sd * (a + b) / 2, len = b - a; if (len < 0.8) continue;
      sbox(ds, S(M.LEAF, 0x4f8a36), u, baseY - 0.05, T / 2 + 0.62, len, 0.62, 0.6);
      if (RICH) for (let f = 0; f < 6; f++) hdeco(SPH_GEO, hp([0xffffff, 0xff8fb0, 0xffd24a, 0xe8465a]), ...spos(ds, u + (f / 5 - 0.5) * (len - 0.3), T / 2 + 0.62 + (hr() - 0.5) * 0.4), 0.14, 0.12, 0.14, 0, 0, 0, null, 'XYZ', baseY + 0.6);
    }
    for (const sgn of [-1, 1]) { const bx = sgn * (DW * 0.5 + 0.9), gx = ds.x + (ds.ax === 'x' ? bx : ds.out * (T / 2 + 1.0)), gz = ds.z + (ds.ax === 'x' ? ds.out * (T / 2 + 1.0) : bx); if (style !== 'adobe') flora.add('bush', gx, terrainH(gx, gz) + 0.05, gz, hr() * 6.28, 0.72, 0.78, 0.72, _fc.setHSL(0.28, 0.5, 0.3)); }
    if (hr() < 0.6) { // banc contre la façade latérale
      const s = sides[(rot + 1) % 4]; if ((rot + 1) % 4 !== chimSide) { sbox(s, S(M.WOOD, 0x9a6c42), 0, baseY + 0.48, T / 2 + 0.62, 1.7, 0.07, 0.5); sbox(s, S(M.WOOD, 0x9a6c42), 0, baseY + 0.62, T / 2 + 0.36, 1.7, 0.42, 0.06); for (const sd of [-1, 1]) sbox(s, S(M.IRON, 0x3a3f45), sd * 0.7, baseY - 0.1, T / 2 + 0.58, 0.08, 0.58, 0.44); }
    }
    if (style === 'beach') { const s = sides[(rot + 1) % 4], [x, , z] = spos(s, DW * 0.12 + 1.6, T / 2 + 0.28); hdeco(SPH_GEO, hp([0xff5a5a, 0x3fa9ff, 0xffd23f]), x, baseY + 1.15, z, s.ax === 'x' ? 0.6 : 0.12, 2.5, s.ax === 'x' ? 0.12 : 0.6); } // planche de surf
    if (style === 'adobe') { // pots en terre et four à pain
      for (const sd of [-1, 1]) { const [x, , z] = spos(ds, sd * 1.7, T / 2 + 0.7); hdeco(CYL8, S(M.STUCCO, 0xb8643a), x, baseY + 0.3, z, 0.55, 0.6, 0.55); hdeco(SPH_GEO, S(M.LEAF, 0x5f8f4a), x, baseY + 0.85, z, 0.75, 0.8, 0.75); }
      const s = sides[(rot + 3) % 4], [x, , z] = spos(s, 0, T / 2 + 1.0); if (s.len > 8) { hdeco(SPH_GEO, S(M.STUCCO, 0xd9a070), x, baseY + 0.55, z, 1.5, 1.7, 1.5); hdeco(SPH_GEO, 0x2f2018, x + (s.ax === 'x' ? 0 : s.out * 0.5), baseY + 0.45, z + (s.ax === 'x' ? s.out * 0.5 : 0), 0.6, 0.65, 0.6); propBox(x, baseY, z, 0.6, 0.6, 1.2); }
    }
  }
}
// position (x, _, z) d'un point d'une façade : u le long du mur, n vers l'extérieur
function spos(s, u, n) { return s.ax === 'x' ? [s.x + u, 0, s.z + n * s.out] : [s.x + n * s.out, 0, s.z + u]; }
// Entrée : perron + porche à fronton (bardage, plage), fronton de pierre (brique), auvent de rondins (chalet), arche (adobe)
function housePorch(s, baseY, ly, op, T, q) {
  const { K, style, roofHex, wallHex, par, RICH } = q, out = 1.9, n0 = T / 2, pw = op.w + 1.7;
  const deck = (hex, dn, wd) => { const [x, , z] = spos(s, 0, n0 + dn / 2 + 0.1), ax = s.ax === 'x'; makeStructBox(x, baseY - 0.6, z, ax ? wd : dn, 0.73, ax ? dn : wd, matC(hex & 0xffffff), { indestructible: true, sm: hex >>> 24 }); };
  const lamp = (u, y) => { sbox(s, S(M.IRON, 0x2b2f36), u, y, n0 + 0.14, 0.2, 0.06, 0.24, par); sbox(s, 0xfff0b8, u, y - 0.26, n0 + 0.14, 0.15, 0.26, 0.15, par); sbox(s, S(M.IRON, 0x2b2f36), u, y - 0.3, n0 + 0.14, 0.18, 0.04, 0.18, par); };
  if (style === 'wood' || style === 'beach' || style === 'chalet' || style === 'bunker') {
    const thatch = K.roof === M.THATCH, log = style === 'chalet', post = log || thatch ? S(M.WOOD, log ? 0x7a4e2c : 0x9a7448) : K.trim, py = ly + 2.86;
    deck(S(M.FLOOR, log ? 0x8a5f3a : 0xa8825a), out, pw);
    for (const sd of [-1, 1]) {
      if (log || thatch) hdeco(CYL8, post, ...spos(s, sd * (pw / 2 - 0.2), n0 + out - 0.2), 0.26, py - baseY - 0.1, 0.26, 0, 0, 0, null, 'XYZ', (py + baseY + 0.1) / 2);
      else { sbox(s, post, sd * (pw / 2 - 0.2), baseY + 0.13, n0 + out - 0.2, 0.2, py - baseY - 0.13, 0.2); sbox(s, K.base, sd * (pw / 2 - 0.2), baseY - 0.1, n0 + out - 0.2, 0.44, 0.9, 0.44); sbox(s, post, sd * (pw / 2 - 0.2), py - 0.16, n0 + out - 0.2, 0.34, 0.12, 0.34); }
      sbox(s, post, sd * (pw / 2 - 0.2), py, n0 + out / 2, 0.18, 0.2, out, par);
      if (!log && !thatch) { sbox(s, S(M.WOOD, 0x8a5c38), sd * (pw / 2 + 0.02), baseY + 0.13, n0 + 0.95, 0.36, 0.34, 1.0); sbox(s, S(M.LEAF, 0x4f8a36), sd * (pw / 2 + 0.02), baseY + 0.45, n0 + 0.95, 0.34, 0.24, 0.96); }
    }
    sbox(s, post, 0, py, n0 + out - 0.2, pw, 0.2, 0.2, par);
    const g = gableParts({ hs: pw / 2, y0: 0, rise: pw * 0.5 * (log ? 0.42 : 0.62), over: 0.3, L: 1, rows: 4, lift: thatch ? 0.13 : 0.06, th: thatch ? 0.2 : 0.13, board: 0.22 }), len = out + 0.35;
    const sh = (geo) => geo.clone().scale(1, 1, len / 2).translate(0, 0, len / 2), put = (geo, hex) => sgeo(s, geo, hex, 0, py + 0.2, n0, par);
    for (const p of g.body) put(sh(p), S(M.WOOD, 0x8a6a4c)); for (const p of g.tiles) put(sh(p), roofHex); for (const i of [1, 3]) put(sh(g.boards[i]), K.trim);
    put(prism([[-pw / 2 + 0.1, 0], [pw / 2 - 0.1, 0], [0, g.yr - 0.14]], out - 0.2, out - 0.08), K.wall === M.LOGS ? S(M.BOARDS, 0x8a5a34) : S(K.wall, wallHex & 0xffffff));
    if (log) { const sn = S(M.SNOW, 0xf2f6fb); for (const sd of [-1, 1]) { const P = [[0, g.yr + 0.05], [sd * (g.xe + 0.06), g.ye + 0.03], [sd * (g.xe + 0.06), g.ye + 0.2], [0, g.yr + 0.24]]; put(prism(sd > 0 ? P : P.slice().reverse(), 0, len + 0.04), sn); } }
    if (thatch && RICH) for (let i = 0; i < 7; i++) hdeco(SPH_GEO, [0xff6a5a, 0xffd24a, 0x5ac8d8][i % 3], ...spos(s, -pw / 2 + 0.4 + i * (pw - 0.8) / 6, n0 + out), 0.17, 0.2, 0.17, 0, 0, 0, par, 'XYZ', py - 0.1 - Math.sin(i / 6 * Math.PI) * 0.2); // guirlande
    lamp(op.w / 2 + 0.5, ly + 2.2);
  } else if (style === 'brick') {
    deck(S(M.PAVE, 0xb8ae9c), 1.5, op.w + 1.3);
    for (const sd of [-1, 1]) { sbox(s, K.trim, sd * (op.w / 2 + 0.38), ly + 0.13, n0 + 0.1, 0.36, 2.7, 0.3); sbox(s, K.trim, sd * (op.w / 2 + 0.38), ly + 0.13, n0 + 0.12, 0.46, 0.3, 0.36); sbox(s, K.trim, sd * (op.w / 2 + 0.38), ly + 2.62, n0 + 0.12, 0.46, 0.2, 0.36); lamp(sd * (op.w / 2 + 0.85), ly + 2.3); }
    sbox(s, K.trim, 0, ly + 2.82, n0 + 0.14, op.w + 1.3, 0.26, 0.4, par); sgeo(s, prism([[-op.w / 2 - 0.75, 0], [op.w / 2 + 0.75, 0], [0, 0.62]], 0, 0.34), K.trim, 0, ly + 3.08, n0, par); sgeo(s, prism([[-op.w / 2 - 0.4, 0.08], [op.w / 2 + 0.4, 0.08], [0, 0.46]], 0, 0.36), S(M.BRICK, wallHex & 0xffffff), 0, ly + 3.08, n0, par);
  } else { // adobe : encadrement épais, arc et auvent de tuiles
    deck(S(M.PAVE, 0xc98a5c), 1.7, op.w + 1.4);
    for (const sd of [-1, 1]) sbox(s, K.trim, sd * (op.w / 2 + 0.36), ly + 0.1, n0 + 0.08, 0.5, 2.6, 0.22);
    sgeo(s, archPoly3(op.w + 1.2, 0.85, 0.11), K.trim, 0, ly + 2.68, n0 + 0.08, par); sgeo(s, archPoly3(op.w + 0.3, 0.55, 0.13), S(M.STUCCO, q.accent), 0, ly + 2.7, n0 + 0.08, par);
    lamp(op.w / 2 + 0.9, ly + 2.2); lamp(-op.w / 2 - 0.9, ly + 2.2);
  }
}
// Apartment buildings: 3 to 5 storeys, zig-zag interior ramps, rooftop access
const TOWER_PAL = [
  { wall: S(M.BRICK, 0xa8553f), trim: S(M.TRIM, 0xe6dcc8), accent: 0x2f6b4f, frame: S(M.IRON, 0x2b3038), shop: S(M.TRIM, 0x24483a) },
  { wall: S(M.STUCCO, 0xe9d9b4), trim: S(M.TRIM, 0xf6efe0), accent: 0xb8402f, frame: S(M.TRIM, 0xf4efe4), shop: S(M.TRIM, 0x6b2a24) },
  { wall: S(M.BRICK, 0xc9b79a), trim: S(M.TRIM, 0x8a7f70), accent: 0x2f5f9f, frame: S(M.IRON, 0x30363f), shop: S(M.TRIM, 0x24385a) },
  { wall: S(M.STUCCO, 0x9db8b4), trim: S(M.TRIM, 0xf2efe6), accent: 0xd08a2a, frame: S(M.TRIM, 0xf4efe4), shop: S(M.TRIM, 0x2f4a4a) },
  { wall: S(M.CONCRETE, 0xc4c0b8), trim: S(M.CONCRETE, 0x8f8b84), accent: 0xe0a02f, frame: S(M.IRON, 0x2b2f36), shop: S(M.IRON, 0x33383f) },
];
const towers = [];
function buildTowerInner(cx, cz, baseY, w, d, floors, rot, pal) {
  towers.push({ cx, cz, baseY, w, d, floors, X0: cx - w / 2, Z0: cz - d / 2 });
  const PAL = pal || pick(TOWER_PAL), H = 4, T = 0.4, RICH = !LOWQ, wm = PAL.wall >>> 24;
  const hr = mulberry32((Math.round(cx * 73) ^ Math.round(cz * 179)) >>> 0), hp = (a) => a[(hr() * a.length) | 0];
  const wk = { frame: PAL.frame, trim: PAL.trim, style: 'brick', sill: PAL.trim }, iron = S(M.IRON, 0x2b3038);
  makeStructBox(cx, baseY - 3, cz, w + 0.8, 3.15, d + 0.8, matC(0x9a958c), { indestructible: true, sm: M.STONE });
  hbox(S(M.FLOOR, 0x9a7a58), cx, baseY + 0.15, cz, w - 0.3, 0.03, d - 0.3);
  const sides = footprintSides(cx, cz, w, d);
  const X0 = cx - w / 2, Z0 = cz - d / 2; // cases d'escalier exactes de la grille
  const cellA = [X0, Z0], cellB = [X0 + 4, Z0 + 4];
  for (let f = 0; f < floors; f++) {
    const ly = baseY + f * H, office = R() < 0.6, inner = office ? S(M.PLASTER, 0xe9eaea) : pick(INNER_WALLS); // étage de bureaux ou logement
    const o = { hp: 300, mat: 'stone', inner };
    sides.forEach((s, i) => {
      const ops = [];
      const n = Math.max(2, Math.floor((s.len - 1) / 3.2));
      for (let k = 0; k < n; k++) {
        const u = -s.len / 2 + (k + 0.5) * s.len / n;
        if (f === 0 && (i === rot || i === (rot + 2) % 4) && k === Math.floor(n / 2)) ops.push({ u, w: 2.0, y0: 0, y1: 2.8, kind: 'door' });
        else if (f === 0) ops.push({ u, w: 2.2, y0: 0.6, y1: 2.9, kind: 'shop' });
        else ops.push({ u, w: 1.55, y0: 0.85, y1: 2.95, kind: 'win' });
      }
      wallWithOpenings(s, ly, H, T, ops, f === 0 && wm === M.BRICK ? S(M.STONE, 0xb0a594) : PAL.wall, o);
      for (const op of ops) {
        const par = op.sill || op.lintel;
        if (op.kind === 'door') {
          for (const sd of [-1, 1]) sbox(s, PAL.shop, op.u + sd * (op.w / 2 + 0.14), ly, 0, 0.28, op.y1, T + 0.2, null);
          sbox(s, PAL.shop, op.u, ly + op.y1, 0, op.w + 0.56, 0.24, T + 0.2, par);
          addDoor(s, ly, op, T, PAL.shop & 0xffffff); // vraie porte qui s'ouvre avec E
          sgeo(s, awningGeo(op.w + 1.0, 1.35, 0.5), S(M.CLOTH, PAL.accent), op.u, ly + 3.5, T / 2 + 0.02, par);
          for (const sd of [-1, 1]) { sbox(s, iron, op.u + sd * (op.w / 2 + 0.62), ly + 2.35, T / 2 + 0.14, 0.18, 0.06, 0.24, par); sbox(s, 0xfff0b8, op.u + sd * (op.w / 2 + 0.62), ly + 2.07, T / 2 + 0.14, 0.16, 0.28, 0.16, par); }
        } else {
          windowFrame(s, ly, op, T, op.kind === 'shop' ? { ...wk, frame: PAL.shop, cols: 3, rows: 1, style: 'shop' } : wk, par);
          if (op.kind === 'shop') { sbox(s, PAL.shop, op.u, ly + 0.15, T / 2 + 0.04, op.w + 0.3, 0.42, 0.1, par); if ((i === rot || i === (rot + 2) % 4)) sgeo(s, awningGeo(op.w + 0.5, 1.1, 0.42), S(M.CLOTH, PAL.accent), op.u, ly + 3.42, T / 2 + 0.02, par); }
          if (op.kind === 'win' && hr() < 0.12) { // climatiseur
            sbox(s, S(M.IRON, 0xc4cad0), op.u + 0.35, ly + op.y0 - 0.72, T / 2 + 0.28, 0.8, 0.55, 0.46, par); sbox(s, S(M.LOUVER, 0x6b7177), op.u + 0.35, ly + op.y0 - 0.66, T / 2 + 0.5, 0.56, 0.42, 0.05, par);
          } else if (op.kind === 'win' && R() < 0.16) { // balcon marchable, garde-corps à barreaux
            const so = { hp: 150, mat: 'stone', sm: PAL.trim >>> 24 }, tm = matC(PAL.trim & 0xffffff), bw = op.w + 1.0, n1 = T / 2 + 0.7;
            const b = s.ax === 'x' ? makeStructBox(s.x + op.u, ly - 0.12, s.z + s.out * n1, bw, 0.18, 1.4, tm, so) : makeStructBox(s.x + s.out * n1, ly - 0.12, s.z + op.u, 1.4, 0.18, bw, tm, so);
            for (const sd of [-1, 1]) sbox(s, PAL.trim, op.u + sd * (bw / 2 - 0.25), ly - 0.5, T / 2 + 0.3, 0.2, 0.4, 0.6, b);
            for (const yy of [0.1, 0.95]) { sbox(s, iron, op.u, ly + yy, T / 2 + 1.35, bw, 0.06, 0.06, b); for (const sd of [-1, 1]) sbox(s, iron, op.u + sd * (bw / 2 - 0.03), ly + yy, n1, 0.06, 0.06, 1.36, b); }
            const nb = RICH ? 11 : 5; for (let q = 0; q <= nb; q++) sbox(s, iron, op.u - bw / 2 + 0.03 + q * (bw - 0.06) / nb, ly + 0.1, T / 2 + 1.35, 0.035, 0.88, 0.035, b);
            if (RICH) for (const sd of [-1, 1]) for (let q = 1; q < 5; q++) sbox(s, iron, op.u + sd * (bw / 2 - 0.03), ly + 0.1, T / 2 + 0.05 + q * 0.28, 0.035, 0.88, 0.035, b);
          } else if (op.kind === 'win' && hr() < 0.25) { // bac à fleurs
            sbox(s, iron, op.u, ly + op.y0 - 0.36, T / 2 + 0.2, op.w, 0.22, 0.28, par); sbox(s, S(M.LEAF, 0x4f8a36), op.u, ly + op.y0 - 0.16, T / 2 + 0.2, op.w - 0.1, 0.18, 0.28, par);
          }
        }
      }
      if (f === 0) { // devanture : bandeau d'enseigne et corniche
        sbox(s, PAL.shop, 0, ly + 3.42, T / 2 + 0.04, s.len - 0.9, 0.46, 0.12);
        if (i === rot || i === (rot + 2) % 4) { sbox(s, S(M.TRIM, 0xf2e6c4), 0, ly + 3.5, T / 2 + 0.11, Math.min(4.4, s.len * 0.4), 0.3, 0.04); for (let q = 0; q < 7; q++) sbox(s, S(M.TRIM, PAL.accent), (q - 3) * 0.42, ly + 3.56, T / 2 + 0.14, 0.2 + (q % 3) * 0.06, 0.18, 0.03); }
      }
      // plinthe intérieure
      for (const g of s.segs) sbox(s, S(M.TRIM, 0xe4e0d6), (g.a + g.b) / 2, ly + (f ? 0.12 : 0.15), -T / 2 - 0.02, g.b - g.a, 0.18, 0.05, g.col);
      wallDecor(s, ly, H, T, ops, { accent: PAL.accent, office, skip: i === 0 ? (u0) => u0 < -s.len / 2 + 4.6 : i === 3 ? (u0) => u0 < -s.len / 2 + 8.8 : null });
    });
    // cordon de pierre, chaînes d'angle
    for (const s of sides) { sbox(s, PAL.trim, 0, ly + H - 0.2, 0, s.len + 0.62, 0.2, T + 0.24); if (f === 0) sbox(s, PAL.trim, 0, ly + H, 0, s.len + 0.8, 0.1, T + 0.42); }
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const px = cx + sx * (w / 2), pz = cz + sz * (d / 2);
      if (wm === M.BRICK && RICH) for (let q = 0; q < 8; q++) { const a = q % 2 ? 0.58 : 0.86, b = q % 2 ? 0.86 : 0.58; hbox(PAL.trim, px - sx * (a - 0.5) / 2, ly + 0.02 + q * 0.48, pz + sz * 0.03, a, 0.42, 0.45); hbox(PAL.trim, px + sx * 0.03, ly + 0.02 + q * 0.48, pz - sz * (b - 0.5) / 2, 0.45, 0.42, b); }
      else hbox(PAL.trim, px + sx * 0.06, ly, pz + sz * 0.06, 0.5, H, 0.5);
    }
    // ramp from storey f to f+1 (alternating cells so the climb zig-zags)
    const even = f % 2 === 0, cell = even ? cellA : cellB, dd = even ? 2 : 0;
    hdeco(rampDecoGeo, S(M.WOOD, 0x8a6a4a), cell[0] + 2, ly + 2, cell[1] + 2, 1, 1, 1, Math.PI / 4, even ? Math.PI : 0, 0, null, 'YXZ');
    addCollider({ type: 'ramp', cx: cell[0] / CELL, cz: cell[1] / CELL, y: ly, d: dd, minX: cell[0], maxX: cell[0] + CELL, minZ: cell[1], maxZ: cell[1] + CELL, minY: ly, maxY: ly + CELL });
    // slab of the storey above, with a hole over this ramp
    const last = f === floors - 1, sy = ly + H - 0.12, slabM = matC(last ? 0xb4aea4 : 0xa8845c), so = { hp: 300, mat: 'stone', indestructible: true, sm: last ? M.PAVE : M.FLOOR, faces: [{ n: [0, -1, 0], hex: CEIL }] };
    const fx0 = cx - w / 2 + T / 2, fx1 = cx + w / 2 - T / 2, fz0 = cz - d / 2 + T / 2, fz1 = cz + d / 2 - T / 2;
    const hx0 = cell[0], hx1 = cell[0] + CELL, hz0 = cell[1], hz1 = cell[1] + CELL;
    const rect = (a, b, c, e) => { if (b - a > 0.1 && e - c > 0.1) makeStructBox((a + b) / 2, sy, (c + e) / 2, b - a, 0.24, e - c, slabM, so); };
    rect(fx0, hx0, fz0, fz1); rect(hx1, fx1, fz0, fz1); rect(hx0, hx1, fz0, hz0); rect(hx0, hx1, hz1, fz1);
    // loot on each storey
    const fy = f === 0 ? baseY + 0.17 : ly + 0.12;
    if (f > 0) hbox(S(M.CLOTH, 0x8a5a4a), cx + w / 4, fy - 0.02, cz + d / 4, w / 2 - 2, 0.03, d / 2 - 2);
    // coffre posé avant le mobilier de l'étage
    const tAvoid = [];
    if (R() < 0.5) { const c = spawnChest(cx + w / 4 + rand(-1, 1), fy - 0.02, cz + rand(-d / 4, d / 4)); tAvoid.push({ x: c.x, z: c.z }); }
    furniture(cx + w / 8, cz + d / 8, fy, w * 0.7, d * 0.7, true, PAL.accent, tAvoid, office);
    lootSpots.push({ x: cx + rand(0, w / 3), y: fy + 0.05, z: cz + rand(0, d / 3) });
  }
  // toit-terrasse : corniche à modillons, acrotère, château d'eau, verrière, jardinières
  const topY = baseY + floors * H, po = { hp: 300, mat: 'stone', sm: wm };
  for (const s of sides) {
    const wallM = matC(PAL.wall & 0xffffff);
    if (s.ax === 'x') makeStructBox(s.x, topY + 0.12, s.z, s.len + T, 1.0, T, wallM, po);
    else makeStructBox(s.x, topY + 0.12, s.z, T, 1.0, s.len - T, wallM, po);
    sbox(s, PAL.trim, 0, topY + 1.1, 0, s.len + 0.7, 0.16, T + 0.3);
    sbox(s, PAL.trim, 0, topY - 0.1, 0.16, s.len + 1.1, 0.3, T + 0.5); sbox(s, PAL.trim, 0, topY + 0.2, 0.1, s.len + 0.9, 0.14, T + 0.3);
    if (RICH) for (let u = -s.len / 2 + 0.3; u < s.len / 2; u += 0.75) sbox(s, PAL.trim, u, topY - 0.42, T / 2 + 0.18, 0.22, 0.32, 0.36);
  }
  const tx = cx + w / 4, tz = cz - d / 4;
  for (const [a, b] of [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]]) hbox(iron, tx + a, topY + 0.12, tz + b, 0.14, 1.5, 0.14);
  hbox(iron, tx, topY + 1.5, tz, 1.9, 0.12, 1.9);
  hdeco(CYL_GEO, S(M.BOARDS, 0x8a6244), tx, topY + 2.6, tz, 2.1, 2.0, 2.1);
  for (const yy of [1.9, 2.6, 3.3]) hdeco(CYL_GEO, iron, tx, topY + yy, tz, 2.16, 0.08, 2.16);
  hdeco(CONE6, S(M.SEAM, 0x5a6068), tx, topY + 4.05, tz, 2.5, 0.95, 2.5);
  propBox(tx, topY + 0.12, tz, 1.0, 1.0, 4.3); propBox(cx - w / 4, topY + 0.12, cz + d / 4, 0.8, 0.55, 0.9); for (const q of [-1, 1]) propBox(cx + q * 1.6, topY + 0.12, cz + d / 2 - 0.75, 1.1, 0.35, 0.8);
  hbox(S(M.IRON, 0xc4cad0), cx - w / 4, topY + 0.12, cz + d / 4, 1.6, 0.9, 1.1); hbox(S(M.LOUVER, 0x6b7177), cx - w / 4, topY + 0.2, cz + d / 4, 1.64, 0.7, 0.8);
  hbox(iron, cx + w / 3, topY + 0.12, cz + d / 3, 0.08, 4.2, 0.08); hbox(iron, cx + w / 3, topY + 3.5, cz + d / 3, 1.2, 0.05, 0.05); hbox(iron, cx + w / 3, topY + 3.9, cz + d / 3, 0.8, 0.05, 0.05); hbox(0xff3b3b, cx + w / 3, topY + 4.3, cz + d / 3, 0.2, 0.2, 0.2);
  for (const q of [-1, 1]) { hbox(S(M.WOOD, 0x8a5c38), cx + q * 1.6, topY + 0.12, cz + d / 2 - 0.75, 2.2, 0.5, 0.7); hbox(S(M.LEAF, 0x4f8a36), cx + q * 1.6, topY + 0.6, cz + d / 2 - 0.75, 2.0, 0.4, 0.6); }
  if (R() < 0.7) spawnChest(cx - w / 4, topY + 0.12, cz - d / 4 + 1);
  lootSpots.push({ x: cx, y: topY + 0.2, z: cz + d / 4 });
}

// Petits objets faits de nombreuses pièces (coffre, caisse, porte) : leurs pièces sont soudées en un
// seul mesh à couleurs de sommets, partagé par tous les objets identiques. keep = pièces à laisser.
const BAKED = new Map(), BAKE_MAT = LOWQ || WEAK_GPU ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 });
function bake(g, key, keep = []) {
  const parts = g.children.filter((m) => m.isMesh && !keep.includes(m) && m.material && m.material.color && !m.material.map && !m.material.transparent);
  if (!parts.length) return;
  let geo = BAKED.get(key);
  if (!geo) {
    geo = mergeGeometries(parts.map((m) => {
      m.updateMatrix(); const q = m.geometry.index ? m.geometry.clone() : m.geometry.clone(), k = m.material.color.clone();
      if (m.material.emissive) k.add(m.material.emissive.clone().multiplyScalar((m.material.emissiveIntensity ?? 1) * 0.7));
      for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv') q.deleteAttribute(n);
      const a = new Float32Array(q.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = k.r; a[i + 1] = k.g; a[i + 2] = k.b; }
      q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q.applyMatrix4(m.matrix);
    }));
    BAKED.set(key, geo); SHARED_GEO.add(geo);
  }
  for (const m of parts) g.remove(m);
  const m = new THREE.Mesh(geo, BAKE_MAT); m.castShadow = true; m.receiveShadow = true; g.add(m);
}
function spawnChest(x, y, z) {
  const g = new THREE.Group();
  const gold = matC(0xffc93a, { emissive: 0x8a5a00, emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.4 });
  const goldDark = matC(0xc98a1c, { emissive: 0x6a3f00, emissiveIntensity: 0.4 });
  const bronze = matC(0x8a5a20, { metalness: 0.55, roughness: 0.45 });
  const dark = matC(0x3a2410, { roughness: 0.6 });
  // CAISSON CREUX : 4 parois + fond, intérieur vraiment vide et visible
  // (les faces intérieures des parois sont rendues : c'est un vrai volume creux).
  addBox(g, 1.1, 0.12, 0.7, 0, 0.06, 0, goldDark);                          // fond
  addBox(g, 1.12, 0.62, 0.08, 0, 0.43, 0.31, goldDark);                     // paroi avant
  addBox(g, 1.12, 0.62, 0.08, 0, 0.43, -0.31, goldDark);                    // paroi arrière
  addBox(g, 0.08, 0.62, 0.54, 0.52, 0.43, 0, goldDark);                     // paroi droite
  addBox(g, 0.08, 0.62, 0.54, -0.52, 0.43, 0, goldDark);                    // paroi gauche
  // fond intérieur sombre (le vide du coffre une fois vidé)
  addBox(g, 0.94, 0.06, 0.54, 0, 0.15, 0, matC(0x241708, { roughness: 0.95 }));
  // couvercle : groupe (les détails suivent l'ouverture)
  const lid = new THREE.Group(); lid.position.y = 0.74;
  const lidTop = new THREE.Mesh(BOX, gold); lidTop.scale.set(1.15, 0.25, 0.75); lid.add(lidTop);
  // chanfre avant + arête du couvercle
  addBox(lid, 1.17, 0.1, 0.14, 0, -0.06, 0.33, gold);
  // charnières arrière
  addBox(lid, 0.14, 0.09, 0.1, -0.42, 0.1, -0.36, bronze);
  addBox(lid, 0.14, 0.09, 0.1, 0.42, 0.1, -0.36, bronze);
  // rivets dorés sur le couvercle
  for (const rx of [-0.48, -0.16, 0.16, 0.48]) { addBox(lid, 0.07, 0.07, 0.07, rx, 0.13, 0.31, gold); addBox(lid, 0.07, 0.07, 0.07, rx, 0.13, -0.31, gold); }
  // corps : coins renforcés extérieurs (rien ne traverse l'intérieur)
  for (const [cx2, cz2] of [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]]) addBox(g, 0.1, 0.64, 0.1, cx2, 0.3, cz2, bronze);
  // plaque de serrure avant avec trou de clé
  addBox(g, 0.32, 0.24, 0.06, 0, 0.55, 0.36, dark);
  addBox(g, 0.07, 0.1, 0.05, 0, 0.57, 0.4, matC(0x120c04));
  addBox(g, 0.16, 0.05, 0.05, 0, 0.66, 0.4, bronze);
  // rivets sur le devant du corps
  for (const rx of [-0.42, 0.42]) { addBox(g, 0.06, 0.06, 0.06, rx, 0.3, 0.36, gold); addBox(g, 0.06, 0.06, 0.06, rx, 0.6, 0.36, gold); }
  bake(g, 'coffre'); bake(lid, 'couvercle');
  g.add(lid); g.position.set(x, y, z); g.rotation.y = rand(6.28);
  // AABB tourné : le coffre (1,15 x 0,75, ~0,9 de haut avec le couvercle) bloque dans toutes les orientations
  const col = propBoxRot(x, y, z, 0.6, 0.42, 0.9, g.rotation.y);
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  const light = { intensity: 0, distance: 6, color: 0xffc240, y: 1.2, obj: g }; // drawn by the light pool
  scene.add(g);
  const c = { x, y, z, mesh: g, lid, light, opened: false, col };
  chests.push(c); return c;
}
function spawnAmmoBox(x, y, z) {
  const g = new THREE.Group();
  const olive = matC(0x4f6b2f, { roughness: 0.75 });
  const oliveDark = matC(0x3d5524, { roughness: 0.75 });
  const steel = matC(0x8a9098, { metalness: 0.6, roughness: 0.4 });
  // CAISSE CREUSE : 4 parois + fond, intérieur vide visible une fois ouverte
  addBox(g, 0.9, 0.1, 0.55, 0, 0.05, 0, olive);                       // fond
  addBox(g, 0.92, 0.4, 0.07, 0, 0.3, 0.24, olive);                    // paroi avant
  addBox(g, 0.92, 0.4, 0.07, 0, 0.3, -0.24, olive);                   // paroi arrière
  addBox(g, 0.07, 0.4, 0.41, 0.415, 0.3, 0, olive);                  // paroi droite
  addBox(g, 0.07, 0.4, 0.41, -0.415, 0.3, 0, olive);                 // paroi gauche
  addBox(g, 0.76, 0.08, 0.4, 0, 0.15, 0, matC(0x1a2010, { roughness: 0.95 })); // fond intérieur sombre (cavité vide)
  // couvercle articulé à l'arrière (s'ouvre comme le coffre)
  const lid = new THREE.Group(); lid.position.set(0, 0.5, -0.24);
  addBox(lid, 0.94, 0.08, 0.6, 0, 0, 0.28, oliveDark);
  addBox(lid, 0.96, 0.05, 0.14, 0, 0.065, 0.28, matC(0xd8c24a));      // sangle jaune
  // munitions visibles sur le dessus (disparaissent quand on vide la caisse)
  const tops = new THREE.Group(); tops.position.y = 0.5;
  addBox(tops, 0.34, 0.1, 0.22, -0.18, 0.06, 0.05, matC(0x2b2f36, { metalness: 0.5, roughness: 0.5 }));
  addBox(tops, 0.3, 0.05, 0.16, 0.2, 0.05, -0.08, matC(0xa8834a));
  const cyl = new THREE.Mesh(CYL_GEO, matC(0xd8b64a, { metalness: 0.5, roughness: 0.4 }));
  cyl.scale.set(0.09, 0.3, 0.09); cyl.rotation.z = Math.PI / 2; cyl.position.set(0.05, 0.1, 0.14); tops.add(cyl);
  // coins métal renforcés
  for (const [cx2, cz2] of [[-0.44, -0.26], [0.44, -0.26], [-0.44, 0.26], [0.44, 0.26]]) addBox(g, 0.08, 0.5, 0.08, cx2, 0.25, cz2, steel);
  // poignées latérales
  addBox(g, 0.06, 0.08, 0.2, -0.47, 0.28, 0, steel);
  addBox(g, 0.06, 0.08, 0.2, 0.47, 0.28, 0, steel);
  // marquage pochoir
  addBox(g, 0.3, 0.22, 0.02, 0, 0.24, 0.29, matC(0xd8c24a, { roughness: 0.9 }));
  bake(g, 'caisse'); bake(lid, 'caissec'); bake(tops, 'caisset');
  g.add(lid, tops); g.position.set(x, y, z); g.rotation.y = rand(6.28); scene.add(g);
  const col = propBoxRot(x, y, z, 0.48, 0.32, 0.6, g.rotation.y); // caisse solide (0,94 x 0,62 x 0,58)
  return { x, y, z, mesh: g, lid, tops, opened: false, col };
}
// ouvre la caisse de munitions : le couvercle bascule, l'intérieur vide reste en place
function openAmmoBox(c) {
  if (c.opened) return;
  c.opened = true;
  c.lid.rotation.x = -1.45;
  c.tops.visible = false; // les munitions du dessus sont emportées
  sfxAt('pickup', _v1.set(c.x, c.y + 0.3, c.z), 0.8);
}

// Cars (metal source)
const cars = [];
function spawnCar(x, z, rot) {
  const y = terrainH(x, z);
  const col = pick([0xe74c3c, 0x3498db, 0xf1c40f, 0x2ecc71, 0xecf0f1]);
  const body = makeStructBox(x, y + 0.35, z, 2.0, 0.9, 4.2, matC(col, { metalness: 0.4, roughness: 0.4 }), { hp: 300, mat: 'metal' });
  const cab = makeStructBox(x, y + 1.25, z + 0.3, 1.8, 0.75, 2.2, matC(0x9fd8ff, { metalness: 0.2, roughness: 0.2 }), { hp: 300, mat: 'metal' });
  for (const [dx, dz] of [[-1, -1.3], [1, -1.3], [-1, 1.3], [1, 1.3]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 10), matC(0x1d1d22)); w.rotation.z = Math.PI / 2; w.position.set(x + dx, y + 0.38, z + dz); scene.add(w);
    body.deco = body.deco || []; (Array.isArray(body.deco) ? body.deco : []).push(w);
  }
  cars.push(body, cab);
}

// Populate POIs
for (const p of POIS) {
  if (p.spy || p.landmark) continue; // les POI espions sont construits plus bas ; lieux-dits sans maisons
  const n = Math.max(3, Math.round(p.r / 5.5));
  const placed = [];
  if (p.style === 'city') {
    // downtown: a ring of tall buildings around a plaza
    const slots = [[-12, -12], [12, -12], [12, 12], [-12, 12], [0, -19], [0, 19]];
    slots.forEach(([ox, oz], k) => {
      const big = k < 4, { x, z, w, d } = gridFoot(p.x + ox, p.z + oz, 12, big ? 12 : 8);
      placed.push({ x, z, w, d });
      if (big) buildTower(x, z, p.h, w, d, randi(3, 5), randi(0, 3)); else buildHouse(x, z, p.h, w, d, oz < 0 ? 2 : 0, 'brick');
    });
    // plaza fountain (decorative)
    curHouse = { boxes: [], deco: [], mesh: null };
    hdeco(CYL_GEO, 0xb8b4ac, p.x, p.h + 0.3, p.z, 5, 0.6, 5); hdeco(CYL_GEO, 0x3fb7e8, p.x, p.h + 0.62, p.z, 4.4, 0.05, 4.4);
    hdeco(CYL_GEO, 0xb8b4ac, p.x, p.h + 1.2, p.z, 0.6, 1.8, 0.6); hdeco(CYL_GEO, 0xb8b4ac, p.x, p.h + 2.1, p.z, 1.8, 0.2, 1.8);
    { const H = curHouse; curHouse = null; finishHouse(H); }
  }
  for (let k = 0, tries = 0; p.style !== 'city' && k < n && tries < 80; tries++) {
    const a = rand(Math.PI * 2), r = rand(4, p.r - 6);
    const { x, z, w, d } = gridFoot(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, pick([8, 12, 12]), pick([8, 12]));
    if (placed.some((q) => Math.abs(q.x - x) < (q.w + w) / 2 + 5 && Math.abs(q.z - z) < (q.d + d) / 2 + 5)) continue;
    // a few taller apartment buildings in the brick towns
    if (p.style === 'brick' && k < 2 && tries < 40) {
      const tw = 12, td = 12;
      if (placed.some((q) => Math.abs(q.x - x) < (q.w + tw) / 2 + 5 && Math.abs(q.z - z) < (q.d + td) / 2 + 5) || Math.hypot(x - p.x, z - p.z) > p.r - 8) continue;
      placed.push({ x, z, w: tw, d: td }); buildTower(x, z, p.h, tw, td, randi(3, 4), randi(0, 3)); k++; continue;
    }
    placed.push({ x, z, w, d });
    buildHouse(x, z, p.h, w, d, randi(0, 3), p.style);
    k++;
  }
  for (let k = 0; k < 2; k++) {
    const a = rand(6.28), r = rand(4, p.r);
    const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
    if (placed.some((q) => Math.abs(q.x - x) < q.w / 2 + 5 && Math.abs(q.z - z) < q.d / 2 + 6)) continue;
    spawnCar(x, z, 0);
  }
}
// Stray chests / ammo in the wild
for (let i = 0; i < 18; i++) {
  const a = rand(6.28), r = Math.sqrt(R()) * ISLAND_R * 0.8, x = Math.cos(a) * r * OVAL_X, z = Math.sin(a) * r * OVAL_Z, h = terrainH(x, z);
  if (h < 2) continue;
  if (i % 2) spawnChest(x, h - 0.05, z); else ammoBoxes.push(spawnAmmoBox(x, h - 0.05, z));
}

// =====================================================================
// Item meshes
// =====================================================================
function addBox(g, w, h, d, x, y, z, m) { const b = new THREE.Mesh(BOX, m); b.scale.set(w, h, d); b.position.set(x, y, z); b.castShadow = true; g.add(b); return b; }
function makeGun(id, rarity = 0) {
  // armes à feu : modèles détaillés de js/weapons.js (géométrie partagée entre toutes les instances)
  if (id !== 'pickaxe') return buildGun(id, RAR[rarity].color);
  const g = new THREE.Group();
  const dark = matC(0x2b2f36, { roughness: 0.5, metalness: 0.4 }), acc = matC(RAR[rarity].color, { roughness: 0.5, emissive: RAR[rarity].color, emissiveIntensity: 0.15 }), wood = matC(0x8a5a32);
  let mz = -0.8;
  if (id === 'pickaxe') {
    addBox(g, 0.07, 0.07, 1.0, 0, 0, -0.2, wood);
    const head = addBox(g, 0.7, 0.12, 0.12, 0, 0, -0.68, matC(0x7d8fa8, { metalness: 0.6, roughness: 0.3 }));
    addBox(g, 0.12, 0.16, 0.16, 0.36, -0.04, -0.68, matC(0x9fe3ff, { emissive: 0x3aa8ff, emissiveIntensity: 0.5 }));
    addBox(g, 0.12, 0.16, 0.16, -0.36, -0.04, -0.68, matC(0x9fe3ff, { emissive: 0x3aa8ff, emissiveIntensity: 0.5 }));
    mz = -0.7;
  } else if (id === 'ar') {
    addBox(g, 0.12, 0.17, 0.75, 0, 0, -0.15, dark); addBox(g, 0.06, 0.06, 0.38, 0, 0.03, -0.7, dark);
    addBox(g, 0.1, 0.24, 0.13, 0, -0.17, -0.18, acc); addBox(g, 0.1, 0.16, 0.3, 0, -0.02, 0.36, acc);
    addBox(g, 0.05, 0.07, 0.25, 0, 0.13, -0.12, dark); mz = -0.9;
  } else if (id === 'smg') {
    addBox(g, 0.12, 0.17, 0.52, 0, 0, -0.1, dark); addBox(g, 0.06, 0.06, 0.2, 0, 0.03, -0.45, dark);
    addBox(g, 0.08, 0.3, 0.1, 0, -0.2, -0.12, acc); addBox(g, 0.08, 0.1, 0.22, 0, 0.0, 0.25, acc); mz = -0.56;
  } else if (id === 'shotgun') {
    addBox(g, 0.13, 0.15, 0.55, 0, 0, -0.05, dark); addBox(g, 0.08, 0.08, 0.55, 0, 0.04, -0.55, dark);
    addBox(g, 0.1, 0.09, 0.3, 0, -0.07, -0.45, wood); addBox(g, 0.11, 0.18, 0.38, 0, -0.04, 0.38, acc); mz = -0.85;
  } else if (id === 'sniper') {
    addBox(g, 0.12, 0.16, 0.8, 0, 0, -0.05, acc); addBox(g, 0.05, 0.05, 0.75, 0, 0.03, -0.8, dark);
    const sc2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 8), dark); sc2.rotation.x = Math.PI / 2; sc2.position.set(0, 0.16, -0.05); g.add(sc2);
    addBox(g, 0.1, 0.18, 0.3, 0, -0.03, 0.45, dark); mz = -1.18;
  } else if (id === 'drum' || id === 'minigun') {
    addBox(g, 0.16, 0.2, 0.9, 0, 0, -0.1, dark); addBox(g, 0.07, 0.07, 0.4, 0, 0.04, -0.85, dark);
    const dr = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.22, 12), matC(id === 'drum' ? 0xd9a900 : 0x3a4150, { metalness: 0.6 })); dr.rotation.x = Math.PI / 2; dr.position.set(0, -0.22, 0.05); g.add(dr);
    if (id === 'minigun') { const b3 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.7, 8), dark); b3.rotation.x = Math.PI / 2; b3.position.set(0, 0.02, -0.6); g.add(b3); }
    addBox(g, 0.12, 0.1, 0.3, 0, -0.04, 0.4, acc); mz = -1.0;
  } else if (id === 'scar' || id === 'heavyar') {
    addBox(g, 0.13, 0.18, 0.8, 0, 0, -0.1, dark); addBox(g, 0.06, 0.06, 0.42, 0, 0.04, -0.75, dark);
    addBox(g, 0.1, 0.26, 0.14, 0, -0.19, -0.15, acc); addBox(g, 0.1, 0.16, 0.32, 0, -0.02, 0.4, acc);
    if (id === 'heavyar') addBox(g, 0.14, 0.08, 0.5, 0, 0.14, -0.2, dark);
    mz = -0.95;
  } else if (id === 'boombow') {
    const limb = (s) => { const b = addBox(g, 0.06, 0.7, 0.06, s * 0.34, 0.1, -0.5, matC(0x8a5a32)); b.rotation.z = s * 0.5; };
    limb(1); limb(-1);
    addBox(g, 0.05, 0.05, 1.0, 0, 0.1, -0.5, dark); addBox(g, 0.09, 0.12, 0.3, 0, -0.05, -0.35, matC(0xff5a3d, { emissive: 0xff5a3d, emissiveIntensity: 0.4 }));
    mz = -0.95;
  } else if (id === 'grapple') {
    const rl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 10), dark); rl.rotation.x = Math.PI / 2; rl.position.set(0, 0.02, -0.1); g.add(rl);
    const hk = addBox(g, 0.1, 0.1, 0.18, 0, 0.02, -0.42, matC(0x9fe3ff, { emissive: 0x3aa8ff, emissiveIntensity: 0.6 }));
    addBox(g, 0.05, 0.05, 0.3, 0, 0.02, -0.3, matC(0x7fe0ff, { emissive: 0x2aa8ff, emissiveIntensity: 0.5 }));
    mz = -0.5;
  }
  const m = new THREE.Object3D(); m.position.set(0, 0.03, mz); g.add(m); g.userData.muzzle = m;
  return g;
}
function makeConsumMesh(id) {
  const g = new THREE.Group();
  if (id === 'frag') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 9), matC(0x4d5f33, { roughness: 0.6 })); b.scale.y = 1.2; g.add(b); addBox(g, 0.1, 0.12, 0.1, 0, 0.24, 0, matC(0x2c313c)); addBox(g, 0.04, 0.26, 0.09, 0.12, 0.13, 0, matC(0xb7bcc6)); addBox(g, 0.36, 0.05, 0.36, 0, 0, 0, matC(0x39482a)); }
  else if (id === 'choc') { g.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 9), matC(0x38b6ff, { emissive: 0x1a8ae0, emissiveIntensity: 1.2, roughness: 0.2 }))); for (const r of [0, Math.PI / 2]) { const q = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 6, 18), matC(0xdfe6ee, { metalness: 0.6, roughness: 0.3 })); q.rotation.y = r; g.add(q); } }
  else if (id === 'fumi') { g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.38, 12), matC(0xb9bec7, { metalness: 0.4, roughness: 0.45 }))); addBox(g, 0.27, 0.07, 0.27, 0, 0.06, 0, matC(0x2f6fe8)); addBox(g, 0.1, 0.08, 0.1, 0, 0.23, 0, matC(0x2c313c)); }
  else if (id === 'shieldS' || id === 'shieldL') {
    const s = id === 'shieldL' ? 1.3 : 0.9;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.22 * s, 12, 10), new THREE.MeshStandardMaterial({ color: 0x3db7ff, emissive: 0x1a7fd6, emissiveIntensity: 0.7, transparent: true, opacity: 0.9, roughness: 0.2 }));
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * s, 0.08 * s, 0.2 * s, 8), matC(0xdff4ff)); n.position.y = 0.25 * s;
    g.add(b, n);
  } else if (id === 'medkit') {
    addBox(g, 0.6, 0.4, 0.3, 0, 0, 0, matC(0xffffff)); addBox(g, 0.32, 0.1, 0.32, 0, 0, 0.0, matC(0xe23b3b)).scale.set(0.32, 0.1, 0.31);
    addBox(g, 0.1, 0.3, 0.31, 0, 0, 0, matC(0xe23b3b)); addBox(g, 0.3, 0.1, 0.31, 0, 0, 0, matC(0xe23b3b));
  } else {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.25, 12), matC(0xf2e6d0)); r.rotation.z = Math.PI / 2; g.add(r);
  }
  return g;
}

// =====================================================================
// Loot on the ground
// =====================================================================
const loot = [];
const beamGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6, 1, true); beamGeo.translate(0, 1.3, 0);
const beamMats = RAR.map((r) => new THREE.MeshBasicMaterial({ color: r.color, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
const ringGeo = new THREE.RingGeometry(0.35, 0.5, 20); ringGeo.rotateX(-Math.PI / 2);
function spawnLoot(item, x, y, z, toss = true) {
  const g = new THREE.Group();
  let model;
  if (item.kind === 'weapon') {
    // l'arme est centrée dans un pivot : la rotation de présentation tourne sur elle-même
    const gun = makeGun(item.id, item.rarity); gun.rotation.y = Math.PI / 2; gun.scale.setScalar(item.id === 'minigun' || item.id === 'sniper' ? 0.62 : 0.8); gun.updateMatrix();
    const bc = new THREE.Box3().setFromObject(gun).getCenter(new THREE.Vector3()); gun.position.set(-bc.x, -bc.y, -bc.z);
    model = new THREE.Group(); model.add(gun);
  }
  else if (item.kind === 'consum') model = makeConsumMesh(item.id);
  else if (item.kind === 'ammo') { model = new THREE.Group(); addBox(model, 0.4, 0.25, 0.3, 0, 0, 0, matC(0x6b7f3a)); addBox(model, 0.42, 0.06, 0.32, 0, 0.06, 0, matC(0xe0c04a)); }
  else if (item.kind === 'keycard') { model = new THREE.Group(); addBox(model, 0.6, 0.05, 0.38, 0, 0, 0, matC(0xffc400, { metalness: 0.7, roughness: 0.25, emissive: 0x8a6a00, emissiveIntensity: 0.6 })); addBox(model, 0.12, 0.07, 0.05, 0.16, 0.02, 0.14, matC(0x2c313c)); }
  else { model = new THREE.Group(); addBox(model, 0.5, 0.5, 0.5, 0, 0, 0, BUILD_MATS[item.mat]); }
  model.position.y = 0.55; g.add(model);
  const rar = item.kind === 'weapon' ? item.rarity : item.kind === 'consum' ? (item.id === 'shieldL' || item.id === 'medkit' ? 2 : 1) : item.kind === 'keycard' ? 5 : 0;
  if (item.kind !== 'mats' && item.kind !== 'ammo') {
    const beam = new THREE.Mesh(beamGeo, beamMats[rar]); g.add(beam);
    const ring = new THREE.Mesh(ringGeo, beamMats[rar]); ring.position.y = 0.05; g.add(ring);
  }
  g.position.set(x, y, z);
  g.traverse((o) => { o.castShadow = false; });
  scene.add(g);
  const L = { item, mesh: g, model, pos: g.position, vel: new THREE.Vector3(toss ? rand(-2.5, 2.5) : 0, toss ? 5 : 0, toss ? rand(-2.5, 2.5) : 0), alive: true, t: rand(6) };
  loot.push(L); return L;
}
function removeLoot(L) {
  L.alive = false; scene.remove(L.mesh);
  // free GPU buffers of one-off geometries (shared ones are re-uploaded automatically if reused)
  L.mesh.traverse((o) => { if (o.geometry && !SHARED_GEO.has(o.geometry) && !SHARED_WEAPON_GEOS.has(o.geometry) && o.geometry !== BOX) o.geometry.dispose(); });
}
function randRarity(bonus = 0) {
  const w = [42, 30, 17, 8, 3]; let r = R() * 100, k = 0;
  while (k < 4 && r > w[k]) { r -= w[k]; k++; }
  return clamp(k + bonus, 0, 4);
}
function randWeaponItem(bonus = 0) {
  const r = R(); const id = r < 0.36 ? 'ar' : r < 0.6 ? 'shotgun' : r < 0.86 ? 'smg' : 'sniper';
  const it = { kind: 'weapon', id, rarity: randRarity(bonus), mag: 0 }; it.mag = magOf(it); return it;
}
function randConsum() { const id = pick(['bandage', 'bandage', 'shieldS', 'shieldS', 'shieldL', 'medkit', 'frag', 'frag', 'choc', 'fumi']); return { kind: 'consum', id, count: CONSUM[id].give }; }
function ammoFor(id) { const W = WEAPONS[id]; const amt = { medium: 30, light: 36, shells: 8, heavy: 6 }[W.ammo]; return { kind: 'ammo', type: W.ammo, amount: amt }; }

for (const s of lootSpots) {
  const it = R() < 0.65 ? randWeaponItem() : randConsum();
  spawnLoot(it, s.x, s.y, s.z, false);
  if (it.kind === 'weapon') spawnLoot(ammoFor(it.id), s.x + 0.8, s.y, s.z + 0.3, false);
}
for (let i = 0; i < 40; i++) {
  const a = rand(6.28), r = Math.sqrt(R()) * ISLAND_R * 0.85, x = Math.cos(a) * r * OVAL_X, z = Math.sin(a) * r * OVAL_Z, h = terrainH(x, z);
  if (h < 1.5) continue;
  const it = R() < 0.6 ? randWeaponItem() : randConsum();
  spawnLoot(it, x, h, z, false);
  if (it.kind === 'weapon') spawnLoot(ammoFor(it.id), x + 0.8, h, z + 0.3, false);
}

// =====================================================================
// Characters
// =====================================================================
const hitMatInvisible = new THREE.MeshBasicMaterial({ visible: false });
function makeCharMeshFull(cos) {
  const m = makeCharMeshCos(cos);
  const g = m.group;
  const body = new THREE.Mesh(BOX, hitMatInvisible); body.scale.set(0.85, 1.62, 0.7); body.position.y = 0.81; g.add(body);
  const headHB = new THREE.Mesh(BOX, hitMatInvisible); headHB.scale.set(0.58, 0.58, 0.58); headHB.position.y = 1.97; g.add(headHB);
  body.castShadow = headHB.castShadow = false;
  m.body = body; m.headHB = headHB;
  return m;
}
const SKIN_IDS = Object.keys(SKINS), BP_IDS = Object.keys(BACKPACKS), PK_IDS = Object.keys(PICKAXES), GL_IDS = Object.keys(GLIDERS);
function randomLoadout() { return { skin: pick(SKIN_IDS), backpack: pick(BP_IDS), pickaxe: pick(PK_IDS), glider: pick(GL_IDS), emote: 'danse' }; }

const chars = [];
class Char {
  constructor(name, isPlayer, cos) {
    this.cos = cos;
    this.name = name; this.isPlayer = isPlayer;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0;
    this.hp = 100; this.shield = 0; this.alive = true;
    this.mode = 'bus'; this.grounded = false; this.inWater = false;
    this.mats = { wood: 0, stone: 0, metal: 0 }; this.matSel = 'wood';
    this.slots = [{ kind: 'weapon', id: 'pickaxe', rarity: 0 }, null, null, null, null, null];
    this.cur = 0;
    this.ammo = { light: 0, medium: 0, shells: 0, heavy: 0 };
    this.cool = 0; this.reloading = 0; this.kills = 0; this.animT = rand(10); this.swing = 0;
    this.bloom = 0; this.using = null; this.lastHitBy = null; this.stormTick = 0;
    this.equipT = 0; this.equipDur = 0.3;
    const m = makeCharMeshFull(cos);
    this.mesh = m.group; this.parts = m; scene.add(this.mesh); this.mesh.visible = false;
    m.body.userData.char = this; m.body.userData.part = 'body';
    m.headHB.userData.char = this; m.headHB.userData.part = 'head';
    addTarget(m.body); addTarget(m.headHB);
    { // perso invisible (loin) : on ne recalcule que ses boîtes de tir, pas ses ~180 pièces
      const g = this.mesh, up = g.updateMatrixWorld; let hid = false;
      g.updateMatrixWorld = function (force) {
        if (this.visible) { up.call(this, force || hid); hid = false; return; }
        hid = true; this.updateMatrix(); this.matrixWorld.copy(this.matrix); m.body.updateMatrixWorld(true); m.headHB.updateMatrixWorld(true);
      };
    }
    this.heldKey = null; this.held = null;
    chars.push(this);
  }
  get item() { return this.slots[this.cur]; }
  refreshHeld() {
    const it = this.item;
    const key = it ? (it.kind === 'weapon' ? it.id + it.rarity : it.id) : 'none';
    if (key === this.heldKey) return;
    this.heldKey = key;
    if (this.held) this.parts.hand.remove(this.held);
    this.held = null;
    if (!it) return;
    if (it.kind === 'weapon') this.held = it.id === 'pickaxe' ? makePickaxe(this.cos.pickaxe) : makeGun(it.id, it.rarity);
    else { this.held = makeConsumMesh(it.id); this.held.scale.setScalar(0.8); }
    this.parts.hand.add(this.held);
  }
}

// =====================================================================
// Physics
// =====================================================================
const tmpCols = [];
// La Grotte : un point situé sous le terrain mais dans l'empreinte de la grotte
// (cratère, tunnel, caverne) repose sur les colliders rocheux, pas sur le terrain.
// pied du puits de la Grotte : la cible d'atterrissage amortit la chute (on
// saute du sommet de la montagne dans la base sans dégâts, comme l'original)
function grottoPad(c) { return c.pos.y < GROTTO.floor1 + 1 && c.pos.x > GROTTO.shaftX0 - 0.5 && c.pos.x < GROTTO.shaftX1 + 0.5 && c.pos.z > GROTTO.shaftZ0 - 0.5 && c.pos.z < GROTTO.shaftZ1 + 0.5; }
function underGrotto(x, z, y) { return y < terrainH(x, z) - 0.35 && inGrotto(x, z); }
function rampH(c, x, z) {
  let t;
  const x0 = c.cx * CELL, z0 = c.cz * CELL;
  if (c.d === 0) t = (z0 + CELL - z) / CELL; else if (c.d === 1) t = (x0 + CELL - x) / CELL;
  else if (c.d === 2) t = (z - z0) / CELL; else t = (x - x0) / CELL;
  return c.y + clamp(t, 0, 1) * CELL;
}
function slopeH(c, x, z) {
  const t = clamp(((c.axis === 'x' ? x : z) - c.e0) / (c.e1 - c.e0), 0, 1);
  return c.y0 + t * (c.y1 - c.y0);
}
function coneH(c, x, z) {
  const half = CELL / 2;
  const lx = Math.abs(x - (c.cx * CELL + half)) / half, lz = Math.abs(z - (c.cz * CELL + half)) / half;
  const quadrant = z < c.cz * CELL + half ? (x < c.cx * CELL + half ? 0 : 1) : (x >= c.cx * CELL + half ? 2 : 3);
  if (c.editMask & (1 << quadrant)) return c.y;
  return c.y + Math.max(0, 1 - Math.max(lx, lz)) * 1.6;
}
// =====================================================================
// EAU : niveau de la houle, flottaison, plongée et pataugeage
// =====================================================================
// waveAt reproduit EXACTEMENT la houle du shader de la mer (même formule, même
// horloge waterT) : les nageurs, les rides et la caméra suivent les vagues.
function waveAt(x, z) {
  const t = waterT.value;
  let h = Math.sin(x * 0.096 + z * 0.041 + t * 1.05) * 0.180
        + Math.sin(-x * 0.071 + z * 0.066 - t * 0.88) * 0.150
        + Math.sin(x * 0.047 - z * 0.089 + t * 1.32) * 0.110
        + Math.sin(-x * 0.052 - z * 0.058 + t * 1.71) * 0.070;
  const qx = x + Math.sin(z * 0.023 + t * 0.4) * 6.0, qz = z + Math.sin(x * 0.019 - t * 0.33) * 6.0;
  h += Math.sin(qx * 0.213 - qz * 0.187 + t * 2.4) * 0.038 + Math.sin(-qx * 0.249 - qz * 0.144 - t * 2.9) * 0.028;
  const dep = inGrotto(x, z) ? 0.2 : Math.min(8, Math.max(0, -terrainH(x, z))); // lagon de la Grotte : eau calme
  return h * clamp(dep / 1.6, 0.12, 1) * (1 - smoothstepJS(660, 780, Math.max(Math.abs(x), Math.abs(z))));
}
// surface de l'eau au point (x, y, z) : rivière / lac / bassin de la cascade s'ils sont
// au-dessus de y - 3,5 (sous le toit de la grotte de la cascade, on n'est pas « dans »
// la rivière qui coule au-dessus), sinon la mer
function surfAt(x, z, y = 1e9) {
  const rs = riverSurfAt(x, z);
  return rs !== null && rs > 0.3 && y > rs - 3.5 ? rs : waveAt(x, z);
}
function smoothstepJS(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
const SWIM_DEPTH = 1.05;   // profondeur d'eau à partir de laquelle on nage (sinon on patauge)
const FLOAT_FEET = 0.95;   // en surface, les pieds flottent 0,95 m sous l'eau (épaules dehors)
// Forces verticales : hors de l'eau, simple gravité ; dans l'eau, poussée
// d'Archimède + amortissement (ressort amorti vers la ligne de flottaison qui
// suit la houle). Un plongeon depuis haut s'enfonce puis remonte en douceur ;
// en plongée (touche s'accroupir) on nage vers le fond, on remonte en relâchant.
function applyGravity(ch, dt) {
  if (!(ch.inWater && ch.mode === 'ground')) { ch.vel.y -= GRAV * (play ? play.gravK : 1) * dt; return; }
  const surf = surfAt(ch.pos.x, ch.pos.z, ch.pos.y);
  ch.waterSurf = surf;
  if (ch.diving) {
    // nage vers le bas : poussée vers le fond contre la flottabilité, vitesse limitée
    ch.vel.y += -11 * dt;
    ch.vel.y *= Math.max(0, 1 - 2.2 * dt);
    if (ch.vel.y < -3.6) ch.vel.y = -3.6;
    return;
  }
  const err = clamp(surf - FLOAT_FEET - ch.pos.y, -1.4, 1.1); // > 0 : trop bas, Archimède pousse
  const under = ch.pos.y < surf - FLOAT_FEET - 0.15;
  ch.vel.y += (err * 26 - ch.vel.y * (under ? 9 : 6.5)) * dt;
  if (err < -0.2) ch.vel.y -= GRAV * 0.6 * dt;     // sorti de l'eau par un bond : retombe
  if (ch.vel.y > 4.6) ch.vel.y = 4.6;              // remontée de plongée : vitesse de nage
}
// FALAISES : pente du terrain au-delà de SLOPE_MAX = infranchissable. Au ras du sol, la part du
// déplacement qui monte la pente est annulée, et on glisse vers le bas (on ne grimpe pas en sautant).
function steepTerrain(ch, ox, oz, dt) {
  ch.sliding = false;
  if (ch.vehicle) return; // nageurs compris : on ne se hisse pas sur une falaise depuis l'eau
  const x = ch.pos.x, z = ch.pos.z, h = terrainH(x, z);
  // jusqu'à 2,2 m au-dessus de la paroi : un saut ne permet pas de « monter » une falaise par petits bonds
  if (ch.pos.y > h + 2.2 || underGrotto(x, z, ch.pos.y)) return;
  // exception : fosse du sous-sol de l'Agence (sous les dalles)
  if (x > AGENCY_BASE.x0 - 3 && x < AGENCY_BASE.x1 + 3 && z > AGENCY_BASE.z0 - 3 && z < AGENCY_BASE.z1 + 3) return;
  const e = 0.6, gx = (terrainH(x + e, z) - terrainH(x - e, z)) / (2 * e), gz = (terrainH(x, z + e) - terrainH(x, z - e)) / (2 * e), g = Math.hypot(gx, gz);
  const lim = slopeLimit(x, z, h); // falaise partout ; sur les montagnes, dès ~24°
  if (g < lim) return;
  // une construction ou un objet sous les pieds porte le joueur : pas de glissade
  for (const c of tmpCols) if (c.alive && !c.passable && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && c.maxY > h - 0.2 && c.maxY <= ch.pos.y + 0.3) return;
  const nx = gx / g, nz = gz / g, up = (x - ox) * nx + (z - oz) * nz;
  if (up > 0) { ch.pos.x -= nx * up; ch.pos.z -= nz * up; }
  const k = Math.min(1, (g - lim) / 0.4 + 0.35);
  if (ch.pos.y > h + 0.45) return; // en l'air : seulement bloqué, la glissade reprend au contact
  ch.vel.x -= nx * 14 * k * dt; ch.vel.z -= nz * 14 * k * dt;
  ch.sliding = true;
}
function physics(ch, dt) {
  const oldY = ch.pos.y;
  // un nageur se hisse sur un rebord qui affleure (berge, quai, marche immergée)
  const stepUp = STEP + (ch.inWater ? 0.6 : 0);
  ch.blocked = false;
  queryCols(ch.pos.x, ch.pos.z, 2.5, tmpCols);
  // SOUS-PAS ADAPTATIFS : à grande vitesse (grappin, trampoline, véhicules) on
  // ne doit pas traverser un mur fin entre deux frames — le déplacement
  // horizontal est découpé en sous-pas ~12 cm (8 max, soit ~15 cm à vitesse
  // extrême : toujours < l'épaisseur d'un mur de 22 cm), résolus un par un.
  const disp = Math.hypot(ch.vel.x, ch.vel.z) * dt, ox = ch.pos.x, oz = ch.pos.z;
  const nSub = Math.max(1, Math.min(8, Math.ceil(disp / 0.12)));
  for (let sub = 0; sub < nSub; sub++) {
    ch.pos.x += ch.vel.x * dt / nSub;
    ch.pos.z += ch.vel.z * dt / nSub;
    for (const c of tmpCols) {
      if (c.type !== 'box' || c.passable || !c.alive) continue;
      // rocher bombé : on enjambe ses bords bas, on bute sur sa partie haute
      if (oldY + CH_H <= c.minY || oldY + (c.ell && c.ell.dome ? Math.min(stepUp, 0.32) : stepUp) >= colTop(c, ch.pos.x, ch.pos.z)) continue; // pente de rocher trop raide : on bute
      if (!colPush(c, ch.pos.x, ch.pos.z, CH_R)) continue;
      ch.blocked = true; ch.pos.x += _push.x; ch.pos.z += _push.z;
    }
  }
  steepTerrain(ch, ox, oz, dt);
  const rr = Math.hypot(ch.pos.x, ch.pos.z);
  if (rr > WORLD_R) { ch.pos.x *= WORLD_R / rr; ch.pos.z *= WORLD_R / rr; }
  ch.pos.y += ch.vel.y * dt;
  let ground = terrainH(ch.pos.x, ch.pos.z), onTerrain = true, gcol = null;
  // dans la grotte souterraine, le "sol terrain" est plus haut que le perso :
  // on ignore le terrain (la voûte rocheuse et les dalles servent de plafond/sol)
  if (underGrotto(ch.pos.x, ch.pos.z, ch.pos.y)) { ground = -1e9; onTerrain = false; }
  const tol = 0.22;
  for (const c of tmpCols) {
    if (!c.alive) continue;
    if (ch.pos.x < c.minX - tol || ch.pos.x > c.maxX + tol || ch.pos.z < c.minZ - tol || ch.pos.z > c.maxZ + tol) continue;
    if (c.type === 'box') {
      if ((c.ob || c.ell) && !colOver(c, ch.pos.x, ch.pos.z, c.ell ? 0.04 : tol)) continue;
      const top = colTop(c, ch.pos.x, ch.pos.z);
      if (top <= oldY + stepUp && top > ground) { ground = top; onTerrain = false; gcol = c; }
      else if (ch.vel.y > 0 && oldY + CH_H <= c.minY + 0.15 && ch.pos.y + CH_H > c.minY) { ch.pos.y = c.minY - CH_H; ch.vel.y = 0; }
    } else if (c.type === 'ramp' || c.type === 'cone') {
      if (ch.pos.x < c.minX || ch.pos.x > c.maxX || ch.pos.z < c.minZ || ch.pos.z > c.maxZ) continue;
      const h = c.type === 'ramp' ? rampH(c, ch.pos.x, ch.pos.z) : coneH(c, ch.pos.x, ch.pos.z);
      if (c.type === 'cone' && (c.editMask & (1 << (ch.pos.z < c.cz * CELL + CELL / 2 ? (ch.pos.x < c.cx * CELL + CELL / 2 ? 0 : 1) : (ch.pos.x >= c.cx * CELL + CELL / 2 ? 2 : 3))))) continue;
      if (h <= oldY + STEP + 0.35 && h > ground) { ground = h; onTerrain = false; gcol = c; }
      else if (c.type === 'cone' && ch.vel.y > 0 && oldY + CH_H <= c.minY + 0.15 && ch.pos.y + CH_H > c.minY) { ch.pos.y = c.minY - CH_H; ch.vel.y = 0; }
    } else if (c.type === 'slope') {
      // toit à deux pentants : plan incliné marchable
      if (ch.pos.x < c.minX || ch.pos.x > c.maxX || ch.pos.z < c.minZ || ch.pos.z > c.maxZ) continue;
      const h = slopeH(c, ch.pos.x, ch.pos.z);
      if (h <= oldY + STEP + 0.35 && h > ground) { ground = h; onTerrain = false; gcol = c; }
    }
  }
  const wasGrounded = ch.grounded;
  ch.landV = 0;
  if (ch.pos.y <= ground) {
    if (!wasGrounded) ch.landV = -ch.vel.y;
    ch.pos.y = ground; if (ch.vel.y < 0) ch.vel.y = 0; ch.grounded = true;
  } else if (wasGrounded && ch.vel.y <= 0 && ch.pos.y - ground < 0.65) {
    ch.pos.y = ground; ch.vel.y = 0; ch.grounded = true;
  } else ch.grounded = false;
  const wasWater = ch.inWater;
  // NAGE : on est dans l'eau dès que les pieds passent sous la surface (-0,4 m),
  // que l'on patauge sur le fond marin (terrain) ou que l'on marche sur une
  // construction immergée (escalier, dalle posés dans l'eau) — sinon le perso
  // restait debout et descendait sous l'eau au lieu de nager. La grotte est
  // couverte par le même test (son plan d'eau est aussi sous -0,4 m).
  // Le niveau de l'eau suit la houle. On NAGE quand l'eau est assez profonde
  // (sol à plus de 1,05 m sous la surface) et que les pieds sont dans l'eau ;
  // moins profond, on PATAUGE : on marche au fond, ralenti selon la hauteur d'eau.
  const rv = riverNear(ch.pos.x, ch.pos.z, 0.3), rIn = rv && rv.surf > 0.3 && ch.pos.y > rv.surf - 3.5 && ground < rv.surf;
  const surf = rIn ? rv.surf : (ground < 0.5 || ch.pos.y < 0.5) ? waveAt(ch.pos.x, ch.pos.z) : 0;
  ch.waterSurf = surf;
  // courant : la rivière entraîne doucement nageurs et pataugeurs vers l'aval (plus fort dans les rapides)
  if (rIn && ch.mode === 'ground' && ch.pos.y < surf - 0.15) {
    const i = rv.i, sl = clamp((RIVER.surf[i] - RIVER.surf[i + 1]) / Math.max(0.5, RIVER.s[i + 1] - RIVER.s[i]), 0, 0.5), k = (0.9 + sl * 9) * (1 - Math.min(1, rv.d / rv.w) * 0.6);
    ch.pos.x += rv.tx * k * dt; ch.pos.z += rv.tz * k * dt;
  }
  // hystérésis : un petit bond de nage ne fait pas « sortir » de l'eau
  ch.inWater = ground < surf - SWIM_DEPTH && ch.pos.y < surf + (wasWater ? 0.7 : -0.3) && ch.mode !== 'drive'; ch.gcol = gcol;
  ch.wadeD = !ch.inWater && ch.pos.y < surf - 0.08 && ch.pos.y - ground < 0.3 ? clamp(surf - ch.pos.y, 0, SWIM_DEPTH) : 0;
  if (ch.inWater && !wasWater) ch.splashV = Math.max(0.4, -ch.vel.y); // vitesse d'entrée dans l'eau -> éclaboussure
  if (ch.inWater) {
    // on flotte : pas de sol sous les pieds, mais « posé » sur l'eau pour le reste du jeu
    // (pas de planeur, pas de chute, IA). Le fond reste un vrai sol (ground ci-dessus).
    ch.grounded = true;
    if (!wasWater) ch.landV = 0; // tomber dans une eau profonde ne blesse pas
  }
}

// =====================================================================
// Ray casting
// =====================================================================
const raycaster = new THREE.Raycaster();
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
function terrainRay(o, d, maxD) {
  let step = 1.0, t = 0, prevT = 0;
  while (t < maxD) {
    const sx = o.x + d.x * t, sz = o.z + d.z * t, y = o.y + d.y * t, h = terrainH(sx, sz);
    if (y < h) {
      // dans la Grotte souterraine, les tirs traversent le "terrain" ci-dessus :
      // c'est la voûte rocheuse (colliders) qui les arrête, pas la heightmap
      if (y < h - 0.35 && inGrotto(sx, sz)) { prevT = t; t += step; step = Math.min(step * 1.08, 4); continue; }
      let a = prevT, b = t;
      for (let k = 0; k < 8; k++) { const m = (a + b) / 2; if (o.y + d.y * m < terrainH(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; }
      return b;
    }
    prevT = t; t += step; step = Math.min(step * 1.08, 4);
  }
  return null;
}
function castRay(o, d, range, ignore) {
  raycaster.set(o, d); raycaster.far = range; raycaster.near = 0;
  const hits = raycaster.intersectObjects(rayTargets, false);
  let best = null;
  for (const h of hits) {
    const ud = h.object.userData;
    if (ud.char) { if (ud.char === ignore || !ud.char.alive || ud.char.mode === 'bus' || ud.char.mode === 'drive') continue; best = { type: 'char', char: ud.char, head: ud.part === 'head', point: h.point, distance: h.distance }; break; }
    if (ud.vehicleGlass) {
      const pane = ud.vehicleGlass;
      if (pane.broken || pane.vehicle.driver === ignore) continue;
      best = { type: 'vehicleGlass', pane, vehicle: pane.vehicle, point: h.point, distance: h.distance }; break;
    }
    if (ud.vehicle) {
      if (ud.vehicle.driver === ignore) continue;
      best = { type: 'vehicle', vehicle: ud.vehicle, point: h.point, distance: h.distance, face: h.face, object: h.object }; break;
    }
    if (ud.struct) { if (!ud.struct.alive) continue; best = { type: 'struct', col: ud.struct, point: h.point, distance: h.distance, face: h.face, object: h.object }; break; }
    if (ud.treeIM) { const t = ud.list[h.instanceId]; if (!t || !t.alive) continue; best = { type: 'tree', tree: t, point: h.point, distance: h.distance }; break; }
    if (ud.rockIM) { const r = rocks[h.instanceId]; if (!r || !r.alive) continue; best = { type: 'rock', rock: r, point: h.point, distance: h.distance }; break; }
  }
  const tt = terrainRay(o, d, best ? best.distance : range);
  if (tt !== null && (!best || tt < best.distance)) return { type: 'terrain', point: o.clone().addScaledVector(d, tt), distance: tt };
  return best;
}

// =====================================================================
// FX: particles, tracers, damage numbers
// =====================================================================
const PCOUNT = 500;
const pIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.62, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), PCOUNT);
pIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); pIM.frustumCulled = false;
const parts = []; for (let i = 0; i < PCOUNT; i++) { parts.push({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 0.1, g: 1 }); pIM.setMatrixAt(i, ZERO_M); }
pIM.setColorAt(0, new THREE.Color()); scene.add(pIM);
let pNext = 0;
const _c = new THREE.Color();
function burst(p, color, n = 8, speed = 4, size = 0.12, grav = 1, life = 0.6, glow = 1) {
  for (let i = 0; i < n; i++) {
    const q = parts[pNext]; pIM.setColorAt(pNext, _c.set(color).multiplyScalar(glow)); pNext = (pNext + 1) % PCOUNT;
    q.life = q.max = life * (0.6 + MR() * 0.6); q.p.copy(p); q.v.set((MR() - 0.5) * speed, MR() * speed * 0.9, (MR() - 0.5) * speed); q.s = size * (0.6 + MR() * 0.8); q.g = grav;
  }
  pIM.instanceColor.needsUpdate = true;
}
function updateParticles(dt) {
  for (let i = 0; i < PCOUNT; i++) {
    const q = parts[i];
    if (q.life <= 0) continue;
    q.life -= dt;
    if (q.life <= 0) { pIM.setMatrixAt(i, ZERO_M); continue; }
    q.v.y -= 14 * q.g * dt; q.p.addScaledVector(q.v, dt);
    const s = q.s * (q.life / q.max);
    dummy.position.copy(q.p); dummy.rotation.set(q.life * 7, q.life * 5, 0); dummy.scale.set(s, s, s); dummy.updateMatrix();
    pIM.setMatrixAt(i, dummy.matrix);
  }
  pIM.instanceMatrix.needsUpdate = true;
}
const fx = createFX(scene, camera, { low: LOWQ });
// =====================================================================
// PHYSIQUE DES OBJETS
//  • DÉBRIS : tout ce qui se casse (murs, portes, constructions, meubles,
//    arbres, rochers, voitures) éclate en morceaux solides qui volent, tournent,
//    rebondissent sur le sol et les murs, glissent puis se posent et s'effacent ;
//  • EFFONDREMENT : une construction ou un étage qui ne touche plus le sol (ni
//    un appui indestructible) s'écroule en débris, du bas vers le haut ;
//  • IMPULSIONS : explosions et voitures projettent débris et objets au sol.
// Les débris vivent dans une seule InstancedMesh (un appel de rendu).
// =====================================================================
const DEB_N = LOWQ ? 140 : 320, DEB_LIFE = 7;
const debIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), DEB_N);
debIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); debIM.frustumCulled = false; debIM.castShadow = !LOWQ; debIM.receiveShadow = true;
const debris = [];
for (let i = 0; i < DEB_N; i++) { debris.push({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), s: new THREE.Vector3(), r: 0.2, life: 0, rest: 0 }); debIM.setMatrixAt(i, ZERO_M); }
debIM.setColorAt(0, new THREE.Color()); scene.add(debIM);
let debNext = 0, debAwake = 0;
const _dq2 = new THREE.Quaternion(), _dax = new THREE.Vector3(), _dS = new THREE.Vector3(), _dN = new THREE.Vector3(), _dI = new THREE.Vector3(), _dCol = new THREE.Color(), _dCols = [];
// fait éclater une boîte (centre, demi-tailles) en n morceaux ; imp = vitesse héritée (choc, voiture, souffle)
function spawnDebris(cx, cy, cz, hx, hy, hz, color, n, imp, spread = 3) {
  if (!fx.near(_dN.set(cx, cy, cz), LOWQ ? 70 : 120)) return; // trop loin pour être vu : pas de débris
  const big = Math.max(hx, hy, hz);
  for (let k = 0; k < n; k++) {
    const i = debNext, d = debris[i]; debNext = (debNext + 1) % DEB_N;
    d.on = true; d.life = DEB_LIFE * (0.75 + MR() * 0.5); d.rest = 0;
    d.p.set(cx + (MR() * 2 - 1) * hx * 0.85, cy + (MR() * 2 - 1) * hy * 0.85, cz + (MR() * 2 - 1) * hz * 0.85);
    // morceau : planche, moellon ou éclat, proportionné à la pièce cassée
    const m = clamp(big * 0.32, 0.18, 0.75);
    d.s.set(m * (0.5 + MR() * 0.9), m * (0.25 + MR() * 0.5), m * (0.4 + MR() * 0.8));
    d.r = Math.min(d.s.x, d.s.y, d.s.z) * 0.5 + 0.04;
    d.v.set((MR() - 0.5) * spread, MR() * spread * 0.8 + 1, (MR() - 0.5) * spread);
    if (imp) d.v.addScaledVector(imp, 0.6 + MR() * 0.6);
    d.q.setFromEuler(_de.set(MR() * 6.28, MR() * 6.28, MR() * 6.28));
    d.w.set((MR() - 0.5) * 12, (MR() - 0.5) * 12, (MR() - 0.5) * 12);
    _dCol.set(color).multiplyScalar(0.8 + MR() * 0.35); debIM.setColorAt(i, _dCol);
  }
  debIM.instanceColor.needsUpdate = true;
}
// souffle / choc : pousse débris et butin dans un rayon
function physImpulse(p, radius, strength, dir = null) {
  const r2 = radius * radius;
  for (const d of debris) {
    if (!d.on) continue;
    const dx = d.p.x - p.x, dy = d.p.y - p.y, dz = d.p.z - p.z, q = dx * dx + dy * dy + dz * dz; if (q > r2) continue;
    const k = strength * (1 - Math.sqrt(q) / radius), l = Math.sqrt(q) || 1;
    if (dir) d.v.addScaledVector(dir, k); else d.v.add(_dS.set(dx / l * k, k * 0.6 + 2, dz / l * k));
    d.w.multiplyScalar(1.5); d.rest = 0;
  }
  for (const L of loot) {
    if (!L.alive) continue;
    const dx = L.pos.x - p.x, dz = L.pos.z - p.z, q = dx * dx + dz * dz; if (q > r2 || Math.abs(L.pos.y - p.y) > radius) continue;
    const k = strength * 0.6 * (1 - Math.sqrt(q) / radius), l = Math.sqrt(q) || 1;
    if (dir) L.vel.addScaledVector(dir, k * 0.8).y += k * 0.3; else L.vel.add(_dS.set(dx / l * k, k * 0.5 + 1.5, dz / l * k));
  }
}
function updateDebris(dt) {
  if (dt <= 0) return;
  debAwake = 0;
  let dirty = false;
  for (let i = 0; i < DEB_N; i++) {
    const d = debris[i]; if (!d.on) continue;
    d.life -= dt;
    if (d.life <= 0) { d.on = false; debIM.setMatrixAt(i, ZERO_M); dirty = true; continue; }
    const fade = Math.min(1, d.life / 0.8); // les derniers instants : le morceau rapetisse et disparaît
    if (d.rest > 0.4 && fade >= 1) continue; // posé : plus rien à calculer
    if (!(d.rest > 0.4)) debAwake++; dirty = true;
    d.v.y -= 22 * dt;
    d.p.addScaledVector(d.v, dt);
    // sol : terrain (sauf sous la Grotte) ou dessus d'une boîte solide
    let gy = underGrotto(d.p.x, d.p.z, d.p.y) ? -1e9 : terrainH(d.p.x, d.p.z);
    queryCols(d.p.x, d.p.z, 0.6, _dCols);
    for (const c of _dCols) {
      if (!c.alive || c.passable || c.type !== 'box') continue;
      const top = colTop(c, d.p.x, d.p.z);
      if (d.p.y - d.r > top - 0.35 && colOver(c, d.p.x, d.p.z, 0)) { if (top > gy) gy = top; continue; }
      // murs : le morceau rebondit dessus au lieu de les traverser
      if (d.p.y + d.r > c.minY && d.p.y - d.r < top && colPush(c, d.p.x, d.p.z, d.r)) {
        d.p.x += _push.x; d.p.z += _push.z;
        const l = Math.hypot(_push.x, _push.z) || 1, nx = _push.x / l, nz = _push.z / l, vn = d.v.x * nx + d.v.z * nz;
        if (vn < 0) { d.v.x -= 1.4 * vn * nx; d.v.z -= 1.4 * vn * nz; d.w.multiplyScalar(0.7); }
      }
    }
    if (d.p.y - d.r <= gy) {
      d.p.y = gy + d.r;
      if (d.v.y < -2.5) { d.v.y *= -0.32; d.v.x *= 0.7; d.v.z *= 0.7; d.w.multiplyScalar(0.6); } // rebond
      else { d.v.y = 0; d.v.x *= Math.max(0, 1 - dt * 7); d.v.z *= Math.max(0, 1 - dt * 7); d.w.multiplyScalar(Math.max(0, 1 - dt * 8)); } // glisse puis s'arrête
      if (d.v.x * d.v.x + d.v.z * d.v.z < 0.04 && d.v.y > -2.5 && d.w.lengthSq() < 0.2) { d.rest += dt; if (d.rest > 0.4) { d.v.set(0, 0, 0); d.w.set(0, 0, 0); } } else d.rest = 0;
    }
    const wl = d.w.length();
    if (wl > 1e-3) { _dq2.setFromAxisAngle(_dax.copy(d.w).divideScalar(wl), wl * dt); d.q.premultiply(_dq2); }
    _dm.compose(d.p, d.q, _dS.copy(d.s).multiplyScalar(fade)); debIM.setMatrixAt(i, _dm);
  }
  if (dirty) debIM.instanceMatrix.needsUpdate = true;
}
// couleur d'un morceau selon la pièce cassée
function debColor(col) {
  const m = col.mesh && !Array.isArray(col.mesh.material) && col.mesh.material && col.mesh.material.color;
  if (m && col.kind === 'house') return m.getHex();
  return col.mat === 'wood' ? 0xb07a45 : col.mat === 'stone' ? 0x9aa3ad : col.mat === 'metal' ? 0x8fa6bf : 0xa89070;
}
function debrisFromBox(col, imp) {
  const hx = (col.maxX - col.minX) / 2, hy = (col.maxY - col.minY) / 2, hz = (col.maxZ - col.minZ) / 2;
  const area = Math.max(hx * hy, hx * hz, hy * hz) * 4;
  spawnDebris((col.minX + col.maxX) / 2, (col.minY + col.maxY) / 2, (col.minZ + col.maxZ) / 2, hx, hy, hz, debColor(col), clamp(Math.round(area / 1.4), 3, LOWQ ? 6 : 12), imp);
}
// EFFONDREMENT : après chaque destruction, on vérifie au calme (frame suivante,
// pour ne jamais lancer de requête de grille au milieu d'une autre) que les pièces
// voisines tiennent encore au sol par une chaîne de pièces
const collapseQ = [];
let collapseImp = null;
const isPiece = (c) => c.alive && !c.indestructible && c.mesh && c.mesh.userData.struct === c && (c.kind === 'build' || c.kind === 'house') && !c.barrel && !c.door;
const touch = (a, b, e = 0.14) => a.minX <= b.maxX + e && a.maxX >= b.minX - e && a.minZ <= b.maxZ + e && a.maxZ >= b.minZ - e && a.minY <= b.maxY + e && a.maxY >= b.minY - e;
function grounded(c) {
  const cx = (c.minX + c.maxX) / 2, cz = (c.minZ + c.maxZ) / 2;
  for (const [x, z] of [[cx, cz], [c.minX, c.minZ], [c.maxX, c.maxZ], [c.minX, c.maxZ], [c.maxX, c.minZ]]) if (c.minY <= terrainH(x, z) + 0.3 && !inGrotto(x, z)) return true;
  return false;
}
function processCollapse() {
  let budget = 6; // vérifications par frame
  while (collapseQ.length && budget-- > 0) {
    const src = collapseQ.shift();
    const near = queryCols((src.minX + src.maxX) / 2, (src.minZ + src.maxZ) / 2, Math.max(src.maxX - src.minX, src.maxZ - src.minZ) / 2 + 1, []);
    const seen = new Set();
    for (const n of near) {
      if (!isPiece(n) || seen.has(n) || !touch(n, src)) continue;
      // composante de pièces reliées à n : soutenue si l'une touche le sol ou un appui solide
      const comp = [n], set = new Set(comp); let held = false;
      for (let i = 0; i < comp.length && !held; i++) {
        const c = comp[i];
        if (comp.length > 260) { held = true; break; } // grand bâtiment : on considère qu'il tient
        if (grounded(c)) { held = true; break; }
        for (const o of queryCols((c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2, Math.max(c.maxX - c.minX, c.maxZ - c.minZ) / 2 + 0.5, [])) {
          if (o === c || !o.alive || o.passable || o.vehicle || o.tree || !touch(c, o)) continue;
          if (isPiece(o)) { if (!set.has(o)) { set.add(o); comp.push(o); } continue; }
          // appui solide (socle, pilier indestructible, rocher…) sous ou à côté de la pièce
          if ((o.type === 'box' || o.type === 'ramp') && o.minY < c.minY + 0.25) { held = true; break; }
        }
      }
      for (const c of comp) seen.add(c);
      if (held) continue;
      // la composante tombe : du bas vers le haut, chaque pièce éclate en débris
      comp.sort((a, b) => a.minY - b.minY);
      const y0 = comp[0].minY;
      comp.forEach((c) => { c.collapseT = 0.05 + (c.minY - y0) * 0.04 + MR() * 0.05; collapsing.push(c); });
    }
  }
  for (let i = collapsing.length - 1; i >= 0; i--) {
    const c = collapsing[i]; c.collapseT -= 1 / 60;
    if (c.collapseT > 0) continue;
    collapsing.splice(i, 1);
    if (c.alive) { c.falling = true; destroyStruct(c); }
  }
  for (const [H, ks] of rebuildLater) for (const k of ks) rebuildHouse(H, k);
  rebuildLater.clear();
}
const collapsing = [], rebuildLater = new Map();
let play = null; // mécaniques de jeu (play.js), créées quand l'île est prête
let missions = null; // missions de partie (missions.js)
const tracers = [];
const tracerMat = new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
for (let i = 0; i < 50; i++) { const m = new THREE.Mesh(BOX, tracerMat.clone()); m.visible = false; scene.add(m); tracers.push({ m, life: 0 }); }
let tNext = 0;
function tracer(a, b, color = 0xfff1a8) {
  const t = tracers[tNext]; tNext = (tNext + 1) % tracers.length;
  const len = a.distanceTo(b); if (len < 0.5) return;
  t.m.position.copy(a).lerp(b, 0.5); t.m.lookAt(b); t.m.scale.set(0.035, 0.035, len);
  t.m.material.color.set(color).multiplyScalar(2.4); t.m.material.opacity = 0.95; t.m.visible = true; t.life = 0.12;
}
const flash = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
flash.material.color.multiplyScalar(2.8); flash.visible = false; scene.add(flash);
const flashLight = new THREE.PointLight(0xffc870, 0, 10); scene.add(flashLight);
let flashT = 0;

const dmgLayer = document.getElementById('dmgNums');
const dmgPool = [];
function dmgNumber(p, amount, cls) {
  let el = dmgPool.find((d) => d.life <= 0);
  if (!el) { if (dmgPool.length > 30) return; el = { e: document.createElement('div'), life: 0, p: new THREE.Vector3() }; dmgLayer.appendChild(el.e); dmgPool.push(el); }
  el.e.className = 'dmg ' + (cls || ''); el.e.textContent = Math.round(amount); el.e.style.animation = 'none'; void el.e.offsetWidth; el.e.style.animation = '';
  el.p.copy(p).add(_v1.set(MR() * 0.6 - 0.3, 0.3, MR() * 0.6 - 0.3)); el.life = 0.9; el.e.style.display = 'block';
}
function updateDmgNums(dt) {
  for (const d of dmgPool) {
    if (d.life <= 0) continue;
    d.life -= dt; d.p.y += dt * 1.2;
    _v1.copy(d.p).project(camera);
    if (d.life <= 0 || _v1.z > 1) { d.e.style.display = 'none'; continue; }
    d.e.style.left = ((_v1.x + 1) / 2 * window.innerWidth) + 'px';
    d.e.style.top = ((1 - _v1.y) / 2 * window.innerHeight) + 'px';
    d.e.style.opacity = Math.min(1, d.life * 3);
  }
}

// =====================================================================
// Building
// =====================================================================
const builds = new Map();
const buildList = [];
// Grille de construction modulaire Fortnite : 1 case = 1 cellule CELL (4×4 m)
// Tous les éléments (murs, sols, rampes, cônes) font exactement 1 cellule (4 m).
const wallGeo = new THREE.BoxGeometry(CELL, CELL, 0.22);
const floorGeo = new THREE.BoxGeometry(CELL, 0.22, CELL);
const rampGeo = new THREE.BoxGeometry(CELL, 0.22, CELL * Math.SQRT2 + 0.05);
function makeConeGeometry(mask = 0) {
  const parts = [];
  const half = CELL / 2; // 2 m de rayon = 4 m de base (1 case modulaire exacte)
  const vertices = [
    [[-half, 0, -half], [half, 0, -half], [0, 1.6, 0]],
    [[half, 0, -half], [half, 0, half], [0, 1.6, 0]],
    [[half, 0, half], [-half, 0, half], [0, 1.6, 0]],
    [[-half, 0, half], [-half, 0, -half], [0, 1.6, 0]],
  ];
  for (let i = 0; i < 4; i++) {
    if (mask & (1 << i)) continue;
    const geo = new THREE.BufferGeometry();
    const tri = vertices[i];
    const positions = [...tri[0], ...tri[2], ...tri[1]]; // winding vers l'extérieur pour normals et lumière
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    // UV du toit : la texture se projette sur la pente à la même échelle que sur
    // une face de mur (1 case = texture entière) — même couleur, même grain que
    // les murs, au lieu d'un aplat sans UV.
    const slope = Math.hypot(CELL / 2, 1.6) / CELL;
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0.5, slope, 1, 0], 2));
    geo.computeVertexNormals(); parts.push(geo);
  }
  if (!parts.length) return new THREE.BufferGeometry();
  const geo = mergeGeometries(parts); parts.forEach((p) => p.dispose()); return geo;
}
const coneGeo = makeConeGeometry();
function normWall(cx, cz, d) {
  if (d === 2) return [cx, cz + 1, 0];
  if (d === 3) return [cx + 1, cz, 1];
  return [cx, cz, d];
}
function buildKey(type, cx, cz, y, d) { return type === 'wall' ? `w${cx},${cz},${y},${d}` : `${type[0]}${cx},${cz},${y}`; }
function pieceTransform(type, cx, cz, y, d, obj) {
  obj.rotation.set(0, 0, 0); obj.rotation.order = 'YXZ';
  const half = CELL / 2;
  if (type === 'wall') {
    if (d === 0) obj.position.set(cx * CELL + half, y + half, cz * CELL); else { obj.position.set(cx * CELL, y + half, cz * CELL + half); obj.rotation.y = Math.PI / 2; }
  } else if (type === 'floor') {
    obj.position.set(cx * CELL + half, y - 0.02, cz * CELL + half);
  } else if (type === 'ramp') {
    obj.position.set(cx * CELL + half, y + half, cz * CELL + half); obj.rotation.y = d * Math.PI / 2; obj.rotation.x = Math.PI / 4;
  } else {
    obj.position.set(cx * CELL + half, y, cz * CELL + half);
  }
}
function geoFor(type) { return type === 'wall' ? wallGeo : type === 'floor' ? floorGeo : type === 'ramp' ? rampGeo : coneGeo; }
function overlapsChar(type, cx, cz, y, d) {
  return false;
}
const MAX_BUILD_Y = 68; // hauteur maximale de construction (m) : mur le plus haut = base 64 (sommet 68), impossible de bâtir plus haut
function buildTooHigh(type, y) { return y + (type === 'cone' ? 1.6 : CELL) > MAX_BUILD_Y; }
// Volume « cœur » d'une pièce (un peu rentré) : s'il coupe un mur, un plancher ou un toit d'un
// bâtiment, la pièce serait dans le mur → pose refusée. Les meubles, eux, sont brisés.
function pieceCore(type, cx, cz, y, d) {
  const x0 = cx * CELL, z0 = cz * CELL, m = 0.3;
  if (type === 'wall') return d === 0 ? { minX: x0 + m, maxX: x0 + CELL - m, minZ: z0 - 0.11, maxZ: z0 + 0.11, minY: y + m, maxY: y + CELL - m }
    : { minX: x0 - 0.11, maxX: x0 + 0.11, minZ: z0 + m, maxZ: z0 + CELL - m, minY: y + m, maxY: y + CELL - m };
  if (type === 'floor') return { minX: x0 + m, maxX: x0 + CELL - m, minZ: z0 + m, maxZ: z0 + CELL - m, minY: y - 0.13, maxY: y + 0.09 };
  return { minX: x0 + m, maxX: x0 + CELL - m, minZ: z0 + m, maxZ: z0 + CELL - m, minY: y + m, maxY: y + (type === 'cone' ? 1.6 : CELL) - m };
}
const _rc = {}, _rampCore = (c) => Object.assign(_rc, { minX: c.minX + 0.3, maxX: c.maxX - 0.3, minZ: c.minZ + 0.3, maxZ: c.maxZ - 0.3, minY: c.minY + 0.3, maxY: c.maxY - 0.3 });
const _bq = [], _ovl = (a, b) => a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY && a.minZ < b.maxZ && a.maxZ > b.minZ;
function buildBlocked(type, cx, cz, y, d) {
  if (type === 'wall') [cx, cz, d] = normWall(cx, cz, d);
  const k = pieceCore(type, cx, cz, y, d), qx = (k.minX + k.maxX) / 2, qz = (k.minZ + k.maxZ) / 2;
  for (const c of queryCols(qx, qz, CELL, _bq)) {
    if (c.alive === false) continue;
    if (c.type === 'ramp' && !c.key) { if (type !== 'floor' && _ovl(k, _rampCore(c))) return true; continue; } // escalier intérieur d'un bâtiment
    // un sol n'est gêné que par ce qui traverse son plan (un mur), pas par un plancher ou une dalle
    if ((c.kind === 'house' || c.door) && !c.furn && _ovl(k, c) && (type !== 'floor' || (c.minY < y - 0.3 && c.maxY > y + 0.3))) return true;
  }
  return false;
}
function smashFurnIn(type, cx, cz, y, d) {
  const k = pieceCore(type, cx, cz, y, d);
  for (const c of queryCols((k.minX + k.maxX) / 2, (k.minZ + k.maxZ) / 2, CELL, _bq).slice()) if (c.furn && !c.furn.gone && _ovl(k, c)) smashFurn(c.furn);
}
function placeBuild(owner, type, cx, cz, y, d, mat) {
  if (type === 'wall') [cx, cz, d] = normWall(cx, cz, d);
  if (buildTooHigh(type, y)) return false;
  if (buildBlocked(type, cx, cz, y, d)) return false; // jamais dans un mur de maison
  if (!BUILD_MATS[mat]) return false; // matériau inconnu : ne jamais créer de mesh sans matériau
  const key = buildKey(type, cx, cz, y, d);
  if (builds.has(key)) return false;
  if (owner.mats[mat] < BUILD_COST) return false;
  owner.mats[mat] -= BUILD_COST;
  smashFurnIn(type, cx, cz, y, d); // meubles sur le passage : brisés
  const m = new THREE.Mesh(geoFor(type), BUILD_MATS[mat]);
  pieceTransform(type, cx, cz, y, d, m);
  m.castShadow = true; m.receiveShadow = true; scene.add(m);
  let col;
  const x0 = cx * CELL, z0 = cz * CELL;
  if (type === 'wall') {
    col = d === 0 ? { type: 'box', minX: x0, maxX: x0 + CELL, minZ: z0 - 0.11, maxZ: z0 + 0.11, minY: y, maxY: y + CELL }
      : { type: 'box', minX: x0 - 0.11, maxX: x0 + 0.11, minZ: z0, maxZ: z0 + CELL, minY: y, maxY: y + CELL };
  } else if (type === 'floor') col = { type: 'box', minX: x0, maxX: x0 + CELL, minZ: z0, maxZ: z0 + CELL, minY: y - 0.13, maxY: y + 0.09 };
  else if (type === 'ramp') col = { type: 'ramp', cx, cz, y, d, minX: x0, maxX: x0 + CELL, minZ: z0, maxZ: z0 + CELL, minY: y, maxY: y + CELL };
  else col = { type: 'cone', cx, cz, y, minX: x0, maxX: x0 + CELL, minZ: z0, maxZ: z0 + CELL, minY: y, maxY: y + 1.6, editMask: 0 };
  addCollider(col);
  col.mesh = m; col.maxHp = MAT_HP[mat]; col.hp = col.maxHp * START_HP[mat]; col.building = 1.0; col.mat = mat; col.kind = 'build'; col.key = key; col.owner = owner; col.ptype = type; col.editMask = 0;
  m.userData.struct = col; m.scale.setScalar(0.3);
  addTarget(m); builds.set(key, col); buildList.push(col); structs.push(col);
  sfxAt('build', _v1.copy(m.position), 0.8);
  return true;
}
function updateBuilds(dt) {
  for (let i = buildList.length - 1; i >= 0; i--) {
    const c = buildList[i];
    if (!c.alive) { buildList.splice(i, 1); continue; }
    if (c.building > 0) {
      const T = BUILD_TIME[c.mat];
      c.building = Math.max(0, c.building - dt / T);
      c.hp = Math.min(c.maxHp, c.hp + c.maxHp * (1 - START_HP[c.mat]) * dt / T);
      const s = 1 - c.building; c.mesh.scale.setScalar(Math.min(1, 0.3 + s * 6));
      if (c.building === 0) { c.mesh.scale.setScalar(1); c.hp = Math.max(c.hp, c.maxHp * 0.999); }
      // reinforcement shimmer: material darkens -> full colour
      if (!c.mesh.userData.bm) { c.mesh.userData.bm = true; c.mesh.material = BUILD_MATS_GHOSTLY[c.mat]; }
      if (c.building === 0) c.mesh.material = BUILD_MATS[c.mat];
    }
  }
}
function damageStruct(col, amount, attacker) {
  if (!col.alive || col.indestructible) return;
  if (col.barrel) { play.barrelHurt(col, amount, attacker); return; }
  col.hp -= amount;
  if (col.mesh) { col.shake = 0.15; }
  if (col.hp <= 0) destroyStruct(col);
}
function destroyStruct(col) {
  if (!col.alive) return;
  if (col.door) { destroyDoor(col.door); return; } // porte cassée : elle tombe et ne bloque plus
  if (editing && editing.col === col) cancelEdit();
  if (col.subs) { for (const sc of col.subs) removeCollider(sc); col.alive = false; } else removeCollider(col);
  if (col.house) { if (col.falling) { let k = rebuildLater.get(col.house); if (!k) rebuildLater.set(col.house, k = new Set()); k.add(col.chunk); } else rebuildHouse(col.house, col.chunk); } // effondrement : un seul rebuild par étage
  scene.remove(col.mesh); removeTarget(col.mesh);
  if (col.hung) { for (const it of col.hung) flora.remove(it); col.hung = null; } // objets accrochés à ce mur
  if (col.deco) { if (Array.isArray(col.deco)) col.deco.forEach((d) => scene.remove(d)); else scene.remove(col.deco); }
  if (col.key) builds.delete(col.key);
  const color = col.barrel ? 0x8a1a10 : col.mat === 'wood' ? 0xc48a4a : col.mat === 'stone' ? 0x9aa3ad : 0x8fa6bf;
  burst(col.mesh.position, color, col.falling ? 6 : 18, 7, 0.35, 1, 1.0);
  // morceaux solides + vérification de ce qui tenait sur cette pièce
  if (!col.barrel) debrisFromBox(col, col.falling ? _dI.set(0, -3, 0) : collapseImp);
  if (col.kind === 'build' || col.kind === 'house') collapseQ.push({ minX: col.minX, maxX: col.maxX, minY: col.minY, maxY: col.maxY, minZ: col.minZ, maxZ: col.maxZ });
  sfxAt('break', col.mesh.position, 0.8);
  if (fx.near(col.mesh.position, 110) && !col.barrel) fx.smoke(col.mesh.position.x, col.mesh.position.y, col.mesh.position.z, 10, { s: 1.5, spread: 1.3, up: 0.7, life: 1.3, hex: col.mat === 'wood' ? 0xc8a878 : 0xb4b0a8, a: 0.4 });
}
// Ghost pieces
const ghosts = {};
for (const t of ['wall', 'floor', 'ramp', 'cone']) { const g = new THREE.Mesh(geoFor(t), GHOST_MAT); g.visible = false; g.renderOrder = 5; scene.add(g); ghosts[t] = g; }
let buildPiece = 'wall', buildMode = false;
let ghostTarget = null;
let buildRot = 0;
function computeTarget(ch, type, pitch, rot = 0) {
  const d0 = ((Math.round(ch.yaw / (Math.PI / 2)) % 4) + 4) % 4;
  const d = type === 'ramp' ? (d0 + rot) % 4 : d0;
  const fx = -Math.sin(ch.yaw), fz = -Math.cos(ch.yaw);
  const baseY = buildBaseY(ch.pos);
  let cx, cz, y = baseY;
  if (type === 'wall') {
    cx = Math.floor(ch.pos.x / CELL); cz = Math.floor(ch.pos.z / CELL);
    if (pitch > 0.55) y = baseY + CELL;
  } else if (type === 'floor') {
    const tx = ch.pos.x + fx * (pitch < -0.6 ? 0 : CELL * 0.75), tz = ch.pos.z + fz * (pitch < -0.6 ? 0 : CELL * 0.75);
    cx = Math.floor(tx / CELL); cz = Math.floor(tz / CELL);
    if (pitch > 0.35) y = baseY + CELL;
  } else if (type === 'ramp') {
    const tx = ch.pos.x + fx * (pitch < -0.6 ? 0 : CELL * 0.75), tz = ch.pos.z + fz * (pitch < -0.6 ? 0 : CELL * 0.75);
    cx = Math.floor(tx / CELL); cz = Math.floor(tz / CELL);
    if (pitch > 0.6) y = baseY + CELL;
  } else {
    const tx = ch.pos.x + (pitch < -0.3 ? fx * (CELL * 0.75) : 0);
    const tz = ch.pos.z + (pitch < -0.3 ? fz * (CELL * 0.75) : 0);
    cx = Math.floor(tx / CELL); cz = Math.floor(tz / CELL);
    y = pitch < -0.3 ? baseY : baseY + CELL;
  }
  return { type, cx, cz, y, d };
}

// =====================================================================
// Edition type Fortnite : murs/sols en 3×3, cônes en 4 pans (socle 2×2).
// =====================================================================
const editGeoCache = new Map();
const TILE = CELL / 3;
function editGeometry(type, mask) {
  const k = type + mask; if (editGeoCache.has(k)) return editGeoCache.get(k);
  if (type === 'cone') { const geo = makeConeGeometry(mask); editGeoCache.set(k, geo); return geo; }
  const parts = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    if (mask & (1 << (j * 3 + i))) continue;
    const lx = -CELL / 2 + TILE * (i + 0.5), ly = -CELL / 2 + TILE * (j + 0.5);
    const g = type === 'wall' ? new THREE.BoxGeometry(TILE + 0.01, TILE + 0.01, 0.22) : new THREE.BoxGeometry(TILE + 0.01, 0.22, TILE + 0.01);
    const uv = g.attributes.uv; for (let n = 0; n < uv.count; n++) uv.setXY(n, (uv.getX(n) + i) / 3, (uv.getY(n) + j) / 3);
    if (type === 'wall') g.translate(lx, ly, 0); else g.translate(lx, 0, ly);
    parts.push(g);
  }
  const geo = parts.length ? mergeGeometries(parts) : new THREE.BufferGeometry();
  parts.forEach((g) => g.dispose());
  editGeoCache.set(k, geo); return geo;
}
const editTileMat = new THREE.MeshBasicMaterial({ color: 0x5ab8ff, transparent: true, opacity: 0.35, depthTest: false, side: THREE.DoubleSide });
const editTileSel = new THREE.MeshBasicMaterial({ color: 0xff9d2b, transparent: true, opacity: 0.55, depthTest: false, side: THREE.DoubleSide });
const editTileHov = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthTest: false, side: THREE.DoubleSide });
const editGrid = new THREE.Group(); const editTiles = [];
{
  const tg = new THREE.PlaneGeometry(TILE * 0.9, TILE * 0.9);
  for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(tg, editTileMat); m.userData.tile = n; m.renderOrder = 30; editGrid.add(m); editTiles.push(m); }
  // 4 zones éditables distinctes pour le cône 2×2, indexées 0..3 après les 9 cases mur/sol.
  const coneTile = new THREE.PlaneGeometry(CELL * 0.42, CELL * 0.42);
  for (let n = 0; n < 4; n++) { const m = new THREE.Mesh(coneTile, editTileMat); m.userData.tile = 9 + n; m.renderOrder = 31; m.visible = false; editGrid.add(m); editTiles.push(m); }
}
let editing = null;
function layoutEditGrid(type) {
  editTiles.forEach((m, n) => {
    const i = n % 3, j = Math.floor(n / 3), lx = -CELL / 2 + TILE * (i + 0.5), ly = -CELL / 2 + TILE * (j + 0.5);
    if (type === 'wall') { m.visible = n < 9; m.position.set(lx, ly, 0); m.rotation.set(0, 0, 0); }
    else if (type === 'cone') {
      m.visible = n >= 9;
      if (m.visible) { const q = n - 9, x = q === 0 || q === 3 ? -CELL / 4 : CELL / 4, z = q < 2 ? -CELL / 4 : CELL / 4; m.position.set(x, 0.84, z); m.rotation.set(-Math.PI / 2, 0, 0); }
    } else { m.visible = n < 9; m.position.set(lx, 0.13, ly); m.rotation.set(-Math.PI / 2, 0, 0); }
  });
}
function startEdit() {
  if (!player || !player.alive || player.mode !== 'ground') return;
  if (editing) { confirmEdit(); return; }
  const d = _v2; camera.getWorldDirection(d);
  const hit = castRay(camera.position, d, camDistNow + 6, player);
  if (!hit || hit.type !== 'struct' || hit.col.kind !== 'build' || !['wall', 'floor', 'cone'].includes(hit.col.ptype)) { showCenter('', 'Vise un mur, un sol ou un cône construit pour l\'éditer', 1.1); return; }
  if (hit.col.owner && hit.col.owner !== player && !(hit.col.owner.team === player.team)) { showCenter('', 'Tu ne peux éditer que tes propres constructions', 1.1); return; }
  if (buildMode) setBuildMode(false);
  editing = { col: hit.col, mask: hit.col.editMask, paint: null, hover: -1 };
  layoutEditGrid(hit.col.ptype); hit.col.mesh.add(editGrid);
  document.getElementById('crosshair').classList.add('build'); sfx('edit', 0.5);
  document.getElementById('editHint').style.display = 'block';
  document.getElementById('editHint').innerHTML = IS_TOUCH ? 'ÉDITION · CHOISIR les cases · RÉINIT. pour repartir · VALIDER ou ANNULER' : `<b>ÉDITION</b> · clic gauche : sélectionner des cases/pans · clic droit : tout effacer · <kbd>${keyLabel(BIND.editReset)}</kbd> réinitialiser la pièce · <kbd>${keyLabel(BIND.edit)}</kbd> valider`;
}
// RÉINITIALISER : la pièce visée (ou en cours d'édition) retrouve sa forme pleine d'un coup
function resetEdit(target) {
  if (!player || !player.alive || player.mode !== 'ground') return;
  let col = target || (editing && editing.col);
  if (!col) { const d = _v2; camera.getWorldDirection(d); const hit = castRay(camera.position, d, camDistNow + 6, player); col = hit && hit.type === 'struct' ? hit.col : null; }
  if (!col || col.kind !== 'build' || !['wall', 'floor', 'cone'].includes(col.ptype)) { showCenter('', 'Vise une pièce construite pour la réinitialiser', 1.1); return; }
  if (col.owner && col.owner !== player && !(col.owner.team === player.team)) { showCenter('', 'Tu ne peux réinitialiser que tes propres constructions', 1.1); return; }
  if (editing) cancelEdit();
  if (!col.editMask) { showCenter('', 'Cette pièce est déjà entière', 0.9); return; }
  applyEdit(col, 0); sfx('editok', 0.6);
}
function cancelEdit() {
  if (!editing) return;
  if (editing.col.mesh) editing.col.mesh.remove(editGrid);
  editing = null; document.getElementById('crosshair').classList.remove('build'); document.getElementById('editHint').style.display = 'none';
}
function confirmEdit() {
  if (!editing) return;
  const { col, mask } = editing; cancelEdit();
  if (mask === (col.ptype === 'cone' ? 0x0f : 0x1ff)) { showCenter('', 'Impossible de retirer toutes les cases', 1); return; }
  if (mask !== col.editMask) { applyEdit(col, mask); sfx('editok', 0.6); }
}
function applyEdit(col, mask) {
  if (!col.alive) return;
  col.editMask = mask;
  col.mesh.geometry = mask ? editGeometry(col.ptype, mask) : geoFor(col.ptype);
  if (col.subs) { for (const sc of col.subs) removeCollider(sc); col.subs = null; } else removeCollider(col);
  col.alive = true;
  if (!mask) { addCollider(col); col.alive = true; return; }
  col.subs = [];
  col.mesh.updateMatrixWorld(true);
  if (col.ptype === 'cone') {
    // Collider par pan : un pan retiré du modèle ne bloque plus les joueurs.
    const half = CELL / 4;
    const centers = [[0, -half], [half, 0], [0, half], [-half, 0]];
    for (let i = 0; i < 4; i++) {
      if (mask & (1 << i)) continue;
      const p = _v1.set(centers[i][0], 0, centers[i][1]); col.mesh.localToWorld(p);
      col.subs.push(addCollider({ type: 'cone', cx: col.cx, cz: col.cz, y: col.y, pan: i, minX: p.x - half, maxX: p.x + half, minY: col.y, maxY: col.y + 1.6, minZ: p.z - half, maxZ: p.z + half, parent: col }));
    }
    return;
  }
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    if (mask & (1 << (j * 3 + i))) continue;
    const lx = -CELL / 2 + TILE * (i + 0.5), ly = -CELL / 2 + TILE * (j + 0.5);
    const c = col.ptype === 'wall' ? _v1.set(lx, ly, 0) : _v1.set(lx, 0, ly);
    col.mesh.localToWorld(c);
    let hx, hy, hz;
    if (col.ptype === 'floor') { hx = TILE / 2; hy = 0.11; hz = TILE / 2; }
    else if (col.mesh.rotation.y === 0) { hx = TILE / 2; hy = TILE / 2; hz = 0.11; } else { hx = 0.11; hy = TILE / 2; hz = TILE / 2; }
    col.subs.push(addCollider({ type: 'box', minX: c.x - hx, maxX: c.x + hx, minY: c.y - hy, maxY: c.y + hy, minZ: c.z - hz, maxZ: c.z + hz, parent: col }));
  }
}
function updateEdit() {
  if (!editing) return;
  if (!editing.col.alive || !player.alive) { cancelEdit(); return; }
  // Input can arrive before the next render, especially on a touch screen.
  // Raycast against this frame's newly attached/edit-scaled tiles, not stale matrices.
  editGrid.updateWorldMatrix(true, true);
  const d = _v2; camera.getWorldDirection(d);
  raycaster.set(camera.position, d); raycaster.far = 12; raycaster.near = 0;
  const h = raycaster.intersectObjects(editTiles.filter((tile) => tile.visible), false)[0];
  const rawHov = h ? h.object.userData.tile : -1;
  const hov = editing.col.ptype === 'cone' ? rawHov - 9 : rawHov;
  if (mouse.l && hov >= 0) {
    const bit = 1 << hov;
    if (editing.paint === null) editing.paint = !(editing.mask & bit);
    const before = editing.mask;
    editing.mask = editing.paint ? editing.mask | bit : editing.mask & ~bit;
    if (before !== editing.mask) sfx('edit', 0.35);
  }
  if (!mouse.l) editing.paint = null;
  if (mouse.r) editing.mask = 0;
  editTiles.forEach((m) => { const raw = m.userData.tile, n = editing.col.ptype === 'cone' ? raw - 9 : raw; m.material = n === hov ? editTileHov : (editing.mask & (1 << n)) ? editTileSel : editTileMat; });
}

// =====================================================================
// Audio positional helper
// =====================================================================
function sfxAt(name, p, vol = 1) {
  if (!player) { return; }
  const ref = state === 'playing' && player.alive ? player.pos : camera.position;
  const dx = p.x - ref.x, dz = p.z - ref.z, dy = p.y - ref.y;
  const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const v = vol / (1 + dist / 18);
  const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
  const pan = dist > 0.1 ? (dx * rx + dz * rz) / dist : 0;
  // son 3D : les sons lointains perdent leurs aigus, ceux de derrière sont un peu étouffés,
  // et l'écho grandit avec la distance (ou fortement dans la Grotte)
  const fwd = dist > 0.1 ? (dx * -Math.sin(camYaw) + dz * -Math.cos(camYaw)) / dist : 1;
  let lp = 20000 / (1 + Math.max(0, dist - 6) / 22); if (fwd < -0.2) lp *= 0.7;
  const cave = SND.cave ? 0.55 : 0;
  sfx(name, v, pan * 0.8, { lp, rev: Math.min(0.55, dist / 140) + cave });
}

// =====================================================================
// Game state
// =====================================================================
let state = 'menu'; // menu | playing | over
let paused = false;
let player = null;
let gameT = 0;
let camYaw = 0, camPitch = -0.2;
const bus = { mesh: null, start: new THREE.Vector3(), end: new THREE.Vector3(), t: 0, dur: 32, active: false, ended: false, pos: new THREE.Vector3(), dir: new THREE.Vector3() };
const storm = { cx: 0, cz: 0, r: 700, nx: 0, nz: 0, nr: 700, sx: 0, sz: 0, sr: 700, phase: -1, stage: 'idle', timer: 0, dmg: 1, delay: 60, mesh: null };
// La zone apparaît 1 min après la FIN du bus. Elle ne bouge pour la
// PREMIÈRE fois que 2 min après son activation (wait phase 0), puis 6
// fermetures bien plus lentes (STORM_SLOWER = durée x2,5). Les dégâts
// sont calculés en direct selon le nombre de joueurs encore en jeu
// (stormDamageFor) : 1, 2 à la moitié, 5 au quart, 15 à 5 survivants.
// La zone de départ (r=460) englobe toute l'île (côte ~400).
const STORM_SLOWER = 2.5;
const PHASES = [
  { wait: 120, shrink: Math.round(28 * STORM_SLOWER), r: 280 },
  { wait: 50, shrink: Math.round(25 * STORM_SLOWER), r: 170 },
  { wait: 38, shrink: Math.round(22 * STORM_SLOWER), r: 95 },
  { wait: 30, shrink: Math.round(20 * STORM_SLOWER), r: 48 },
  { wait: 22, shrink: Math.round(18 * STORM_SLOWER), r: 18 },
  { wait: 15, shrink: Math.round(15 * STORM_SLOWER), r: 0 },
];
// Dégâts de la tempête selon les joueurs encore en jeu (PNJ exclus du
// compteur) : 5 joueurs = 15, quart = 5, moitié = 2, sinon 1.
function stormDamageFor(alive) {
  return alive <= 5 ? 15 : alive <= PLAYER_TOTAL / 4 ? 5 : alive <= PLAYER_TOTAL / 2 ? 2 : 1;
}
let elimBy = null, placement = 0;
const leaderboard = [];

// Ballon captif réutilisable : grand, légèrement ovale (pas trop), segments blanc/bleu.
// Utilisé par les largages de ravitaillement.
function makeBallon(r) {
  const g = new THREE.Group();
  const white = matC(0xf2f6fa, { roughness: 0.45, metalness: 0.03, emissive: 0xb9c4d4, emissiveIntensity: 0.4 });
  const blue = matC(0x2f7fd8, { roughness: 0.45, metalness: 0.03, emissive: 0x1c4d8a, emissiveIntensity: 0.4 });
  const blueDark = matC(0x1d5fb0, { roughness: 0.45, metalness: 0.03, emissive: 0x113560, emissiveIntensity: 0.4 });
  const gold = matC(0xffc928, { roughness: 0.38, metalness: 0.35 });
  const dark = matC(0x3a4250, { roughness: 0.6, metalness: 0.3 });
  const segs = 10;
  for (let i = 0; i < segs; i++) {
    const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 18, i / segs * Math.PI * 2, Math.PI * 2 / segs), i % 2 ? (i % 4 === 1 ? blueDark : blue) : white);
    g.add(seg);
  }
  // bande dorée à l'équateur + bonnet rouge + jupe sombre à la bouche
  const band = new THREE.Mesh(new THREE.TorusGeometry(r * 0.995, r * 0.035, 8, 48), gold);
  band.rotation.x = Math.PI / 2; g.add(band);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.36, 16, 10), matC(0xe23b3b, { roughness: 0.5 }));
  cap.position.y = r * 1.01; cap.scale.set(1, 0.5, 1); g.add(cap);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.6, r * 0.16, 20), dark);
  skirt.position.y = -r * 0.9; g.add(skirt);
  g.scale.y = 1.15; // un peu ovale, mais pas trop
  return g;
}
// câble d'acier entre deux points
function cableBetween(parent, x1, y1, z1, x2, y2, z2, r, mat) {
  const a = _v1.set(x1, y1, z1), b = _v2.set(x2, y2, z2);
  const len = a.distanceTo(b);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), mat);
  c.position.copy(a).add(b).multiplyScalar(0.5);
  c.lookAt(b); c.rotateX(Math.PI / 2);
  parent.add(c);
  return c;
}

// Hélico de combat (remplace l'ancien bus) : gros hélicoptère de transport armé.
// Nez vers -Z (sens du vol), queue vers +Z. Portes latérales grandes ouvertes :
// c'est par là qu'on saute. Le rotor principal et le rotor de queue tournent
// dans updateBus (bus.rotor / bus.tailRotor).
{
  const g = new THREE.Group();
  const hull = matC(0x3d4a3a, { roughness: 0.62, metalness: 0.25 });      // vert kaki militaire
  const hullDark = matC(0x262e25, { roughness: 0.7, metalness: 0.25 });
  const belly = matC(0x6f7a68, { roughness: 0.6, metalness: 0.2 });
  const stripe = matC(0xffc928, { roughness: 0.4, metalness: 0.3 });       // bandes jaunes StormDrop
  const glass = matC(0x7fd0ff, { roughness: 0.1, metalness: 0.35, emissive: 0x1a4a6e, emissiveIntensity: 0.35, transparent: true, opacity: 0.75 });
  const steel = matC(0xa8b3bd, { roughness: 0.32, metalness: 0.75 });
  const gun = matC(0x1a1d22, { roughness: 0.45, metalness: 0.6 });
  const cabin = matC(0x1d211c, { roughness: 0.9 });
  const cyl = (rt, rb, h, seg, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  const ball = (r, mat, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; };
  // Fuselage : soute rectangulaire, flancs arrondis, nez bombé avec grande verrière.
  addBox(g, 3.0, 2.5, 6.4, 0, 0, 0.4, hull);
  for (const sd of [-1, 1]) cyl(0.5, 0.5, 6.4, 12, hull, sd * 1.25, 0.75, 0.4, Math.PI / 2);
  addBox(g, 2.9, 0.5, 6.6, 0, -1.3, 0.4, belly);
  ball(1.55, hull, 0, 0.05, -2.9, 0.98, 0.84, 1.15);
  ball(1.4, glass, 0, 0.35, -3.25, 0.92, 0.72, 1.05);                  // verrière du cockpit
  addBox(g, 0.08, 1.0, 1.9, 0, 0.75, -3.3, hullDark);                   // montant central de la verrière
  ball(0.85, belly, 0, -0.95, -3.3, 1.3, 0.55, 1.2);                    // menton
  // Bande jaune et numéro de flanc.
  for (const sd of [-1, 1]) {
    addBox(g, 0.06, 0.32, 6.0, sd * 1.53, -0.55, 0.4, stripe);
    // grande porte coulissante ouverte : ouverture sombre + porte repliée vers l'arrière
    addBox(g, 0.05, 1.9, 2.4, sd * 1.52, 0.05, 0.1, cabin);
    addBox(g, 0.12, 1.95, 2.3, sd * 1.62, 0.05, 2.25, hullDark);
    addBox(g, 0.1, 0.08, 4.8, sd * 1.66, 1.07, 1.0, steel);             // rail de la porte
    // mitrailleuse de porte sur pivot
    cyl(0.05, 0.05, 0.9, 6, steel, sd * 1.42, -0.55, -0.6);
    addBox(g, 0.22, 0.22, 0.75, sd * 1.65, -0.05, -0.75, gun);
    cyl(0.045, 0.045, 1.2, 6, gun, sd * 1.65, -0.02, -1.6, Math.PI / 2);
    // hublots arrière
    for (const z of [2.8, 3.35]) addBox(g, 0.05, 0.45, 0.4, sd * 1.52, 0.45, z, glass);
    // feux de navigation (rouge à bâbord, vert à tribord)
    addBox(g, 0.14, 0.14, 0.14, sd * 1.56, 1.15, -1.9, matC(sd < 0 ? 0xff3030 : 0x30ff60, { emissive: sd < 0 ? 0xff1010 : 0x10ff40, emissiveIntensity: 2.2 }));
  }
  // Ailerons courts avec paniers de roquettes : c'est un hélico DE COMBAT.
  for (const sd of [-1, 1]) {
    addBox(g, 2.3, 0.16, 1.1, sd * 2.55, -0.2, 0.9, hullDark);
    for (const off of [1.65, 3.2]) {
      cyl(0.32, 0.32, 1.7, 12, hullDark, sd * off, -0.62, 0.8, Math.PI / 2);
      cyl(0.26, 0.26, 0.04, 12, stripe, sd * off, -0.62, -0.07, Math.PI / 2);
      for (const [ox, oy] of [[0, 0], [0.13, 0.1], [-0.13, 0.1], [0.13, -0.1], [-0.13, -0.1]]) cyl(0.05, 0.05, 0.05, 6, gun, sd * off + ox, -0.62 + oy, -0.1, Math.PI / 2);
    }
    addBox(g, 0.1, 0.45, 0.5, sd * 2.4, -0.42, 0.9, steel);
  }
  // Tourelle de canon sous le nez.
  ball(0.42, gun, 0, -1.25, -3.6, 1, 0.9, 1);
  cyl(0.07, 0.07, 1.5, 8, gun, 0, -1.3, -4.3, Math.PI / 2);
  cyl(0.11, 0.11, 0.35, 8, steel, 0, -1.3, -3.85, Math.PI / 2);
  // Moteurs et capot au-dessus de la cabine, tuyères vers l'arrière.
  addBox(g, 2.0, 0.65, 3.6, 0, 1.55, 0.3, hullDark);
  for (const sd of [-1, 1]) {
    cyl(0.42, 0.42, 2.6, 14, hull, sd * 0.78, 1.65, 0.55, Math.PI / 2);
    cyl(0.33, 0.38, 0.5, 14, gun, sd * 0.78, 1.65, 2.05, Math.PI / 2);
    cyl(0.34, 0.34, 0.06, 14, stripe, sd * 0.78, 1.65, -0.78, Math.PI / 2);
  }
  // Poutre de queue effilée, dérive, stabilisateur horizontal.
  cyl(0.38, 0.75, 7.6, 14, hull, 0, 0.55, 7.2, Math.PI / 2);
  addBox(g, 0.06, 0.22, 7.0, 0, 0.92, 7.0, stripe);
  addBox(g, 0.22, 2.4, 1.3, 0, 1.6, 10.9, hull);
  addBox(g, 0.24, 0.3, 1.0, 0, 2.7, 11.05, stripe);
  addBox(g, 2.8, 0.12, 0.9, 0, 0.5, 9.8, hull);
  for (const sd of [-1, 1]) addBox(g, 0.1, 0.55, 0.9, sd * 1.4, 0.6, 9.8, hullDark);
  // Patins d'atterrissage : deux tubes reliés au ventre par des jambes.
  for (const sd of [-1, 1]) {
    cyl(0.1, 0.1, 6.0, 8, steel, sd * 1.35, -2.05, -0.1, Math.PI / 2);
    const tip = cyl(0.1, 0.1, 0.7, 8, steel, sd * 1.35, -1.9, -3.35, -Math.PI / 4); tip.rotation.x = Math.PI / 2 - 0.6;
    for (const z of [-1.6, 1.6]) { const leg = cyl(0.08, 0.08, 1.05, 8, steel, sd * 1.25, -1.6, z, 0, 0, sd * 0.35); leg.rotation.z = sd * 0.35; }
  }
  // Gyrophare rouge clignotant sous la queue.
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), matC(0xff2020, { emissive: 0xff1010, emissiveIntensity: 2.5 }));
  beacon.position.set(0, -0.15, 5.0); g.add(beacon);
  // Rotor principal : mât, moyeu, 4 pales longues + disque flou translucide.
  const rotor = new THREE.Group(); rotor.position.set(0, 2.55, 0.2); g.add(rotor);
  cyl(0.18, 0.22, 0.75, 10, steel, 0, 2.15, 0.2);
  {
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12), gun); rotor.add(hub);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), steel); cap.position.y = 0.2; cap.scale.y = 0.6; rotor.add(cap);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group(); arm.rotation.y = i * Math.PI / 2; rotor.add(arm);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 8.6), gun); blade.position.set(0, 0, 4.6); blade.rotation.z = 0.06; arm.add(blade);
      const tipM = new THREE.Mesh(new THREE.BoxGeometry(0.63, 0.075, 0.5), stripe); tipM.position.set(0, 0, 8.65); arm.add(tipM);
    }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(8.9, 40), new THREE.MeshBasicMaterial({ color: 0x20252a, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.02; rotor.add(disc);
  }
  // Rotor de queue sur le flanc gauche de la dérive.
  const tailRotor = new THREE.Group(); tailRotor.position.set(-0.28, 1.75, 10.9); g.add(tailRotor);
  {
    const th = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 10), gun); th.rotation.z = Math.PI / 2; tailRotor.add(th);
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.8, 0.24), gun); b.position.y = 0.9; const arm = new THREE.Group(); arm.rotation.x = i * Math.PI * 2 / 3; arm.add(b); tailRotor.add(arm);
    }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.85, 24), new THREE.MeshBasicMaterial({ color: 0x20252a, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false }));
    disc.rotation.y = Math.PI / 2; tailRotor.add(disc);
  }
  // Étoile jaune StormDrop sur la dérive.
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 0.2 : 0.46; if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  starShape.closePath();
  const starGeo = new THREE.ShapeGeometry(starShape);
  const starMat = matC(0xffdf43, { side: THREE.DoubleSide, emissive: 0x7c5300, emissiveIntensity: 0.3 });
  for (const sd of [-1, 1]) {
    const st = new THREE.Mesh(starGeo, starMat); st.position.set(sd * 0.125, 1.5, 10.9); st.rotation.y = sd * Math.PI / 2; g.add(st);
    const st2 = new THREE.Mesh(starGeo, starMat); st2.position.set(sd * 1.535, 0.45, -1.35); st2.rotation.y = sd * Math.PI / 2; st2.scale.setScalar(0.8); g.add(st2);
  }
  g.traverse((m) => { if (m.isMesh && !m.material.transparent) m.castShadow = true; });
  bus.rotor = rotor; bus.tailRotor = tailRotor; bus.beacon = beacon;
  g.visible = false; scene.add(g); bus.mesh = g;
}

// Storm mesh
{
  const g = new THREE.CylinderGeometry(1, 1, 400, 96, 1, true);
  const m = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false,
    uniforms: { t: { value: 0 }, lin: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float t; uniform float lin; varying vec2 vUv; varying vec3 vW;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} 
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} 
      void main(){ float a = vUv.x*80.0; float y = vW.y*0.06; float v = n(vec2(a + t*0.6, y - t*0.4))*0.6 + n(vec2(a*2.3 - t, y*2.0+t*0.7))*0.4;
        vec3 c = mix(vec3(0.35,0.1,0.75), vec3(0.75,0.45,1.0), v);
        float edge = smoothstep(0.0,0.02,vUv.y)*(1.0-smoothstep(0.9,1.0,vUv.y));
        if (lin > 0.5) c = pow(c, vec3(2.2));
        gl_FragColor = vec4(c, (0.38 + v*0.25)*edge); }`,
  });
  storm.mesh = new THREE.Mesh(g, m); storm.mesh.position.y = 150; storm.mesh.renderOrder = 10; storm.mesh.visible = false; scene.add(storm.mesh);
}

// =====================================================================
// Input
// =====================================================================
const keys = {};
const mouse = { l: false, r: false, x: window.innerWidth / 2, y: window.innerHeight / 2, inside: false };
let locked = false;
let layoutMap = null;
const AZ = { KeyW: 'Z', KeyA: 'Q', KeyQ: 'A', KeyZ: 'W', KeyM: ',' };
function K(code) {
  if (layoutMap && layoutMap.get(code)) return layoutMap.get(code).toUpperCase();
  if (AZ[code] && navigator.language && navigator.language.startsWith('fr')) return AZ[code];
  return code.replace('Key', '').replace('Digit', '');
}
function refreshLabels() { refreshBindLabels(); }
try { if (navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then((m) => { layoutMap = m; refreshLabels(); }).catch(() => {}); } catch (e) {}
refreshLabels();

let lockApi = null;
function tryLock() { if (lockApi && (!IS_TOUCH || matchMedia('(pointer: fine)').matches)) lockApi.lock(); }
let resumeT = 0;
import('./lock.js').then((m) => {
  lockApi = m.init(canvas, (l, kind) => {
    const was = locked; locked = l;
    if (kind === 'error') { if (state === 'playing' && !paused) showLockHint(); return; }
    if (l) { hideLockHint(); return; }
    // only a real "locked -> unlocked" transition (player pressed Échap) opens the pause menu,
    // and never during the short moment right after "Reprendre"
    if (was && state === 'playing' && !paused && !bigmapOpen && !settingsOpen && performance.now() - resumeT > 400) togglePause(true);
  });
}).catch(() => {});
function showLockHint() { if (IS_TOUCH) return; const h = document.getElementById('lockHint'); if (h) h.classList.remove('hidden'); }
function hideLockHint() { const h = document.getElementById('lockHint'); if (h) h.classList.add('hidden'); }
canvas.addEventListener('mousedown', (e) => {
  if (IS_TOUCH) return; // sur téléphone, les contrôles tactiles gèrent tout
  if (state !== 'playing' || paused) return;
  if (!locked) tryLock();
  if (e.button === 0) mouse.l = true; if (e.button === 2) mouse.r = true;
  if (e.button === 1) { e.preventDefault(); keys.Mouse3 = true; onAction('Mouse3'); }
  if (e.button === 3 || e.button === 4) { const c = e.button === 3 ? 'Mouse4' : 'Mouse5'; keys[c] = true; onAction(c); }
  if (e.button === 0) onFirePress();
  if (e.button === 2 && buildMode) { const i = MAT_ORDER.indexOf(player.matSel); player.matSel = MAT_ORDER[(i + 1) % 3]; updateHUDStatic(); sfx('click', 0.5); }
});
window.addEventListener('mouseup', (e) => { if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; if (e.button === 1) keys.Mouse3 = false; if (e.button === 3) keys.Mouse4 = false; if (e.button === 4) keys.Mouse5 = false; });
window.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('mousemove', (e) => {
  if (IS_TOUCH && !matchMedia('(pointer: fine)').matches) return;
  mouse.x = e.clientX; mouse.y = e.clientY;
  if (state !== 'playing' || paused) return;
  if (bigmapOpen) return;
  const adsOn = mouse.r && !buildMode && !editing && player && weaponOf(player) && !weaponOf(player).melee;
  const sens = adsOn ? (player.item.id === 'sniper' ? 0.0006 : 0.0015) * SET.adsSens : 0.0024;
  camYaw -= e.movementX * sens * SET.sens; camPitch -= e.movementY * sens * SET.sens;
  camPitch = clamp(camPitch, -1.35, 1.25);
});
canvas.addEventListener('mouseenter', () => { mouse.inside = true; });
canvas.addEventListener('mouseleave', () => { mouse.inside = false; });
window.addEventListener('wheel', (e) => {
  if (state !== 'playing' || !player || !player.alive || paused) return;
  if (editing) return;
  if (buildMode) { const order = ['wall', 'floor', 'ramp', 'cone']; buildPiece = order[(order.indexOf(buildPiece) + (e.deltaY > 0 ? 1 : 3)) % 4]; updateBuildBar(); sfx('click', 0.3); return; }
  let i = player.cur;
  for (let k = 0; k < 6; k++) { i = (i + (e.deltaY > 0 ? 1 : 5)) % 6; if (player.slots[i]) break; }
  selectSlot(i);
}, { passive: true });
const down = (act) => !!keys[BIND[act]];
// =====================================================================
// VERSION TÉLÉPHONE : contrôles tactiles (joystick flottant, boutons,
// caméra au doigt + aim assist léger comme sur Fortnite mobile).
// =====================================================================
const IS_TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
let touchUIRoot = null, touchResetFn = null, touchSyncFn = null, touchBagOpen = false, touchBagClose = null, touchEmoteOpen = false, touchEmoteClose = null;
function syncTouchUI() {
  if (!touchUIRoot) return;
  if (window.StormLandscape?.blocked && touchEmoteOpen) touchEmoteClose?.(); // la consigne paysage passe devant la roue
  const show = state === 'playing' && !paused && !bigmapOpen && !settingsOpen && !touchBagOpen && !touchEmoteOpen && !window.StormLandscape?.blocked;
  // pas de reset ici quand c'est l'ouverture du sac ou de la roue qui masque les contrôles
  if (!show && !touchUIRoot.classList.contains('hidden') && !touchBagOpen && !touchEmoteOpen) touchResetFn?.();
  touchUIRoot.classList.toggle('hidden', !show);
}
// état du joystick analogique (rempli par touchInit, lu par updatePlayer)
const touchJoy = { x: 0, y: 0, mag: 0, on: false };
window.addEventListener('stormorientationchange', () => {
  touchResetFn?.(); mouse.l = mouse.r = false;
  Object.keys(keys).forEach(k => { keys[k] = false; });
  syncTouchUI();
});
function touchInit() {
  if (!IS_TOUCH || window.__touchDone) return;
  window.__touchDone = true;
  document.body.classList.add('touch');
  // ---- DOM des contrôles ----
  const ui = document.createElement('div');
  ui.id = 'touchUI';
  const icons = {
    tFire: '<circle cx="12" cy="12" r="6"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',
    tJump: '<path d="m5 10 7-7 7 7M12 3v16M5 21h14"/>',
    tAds: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/><circle cx="12" cy="12" r="3"/>',
    tInteract: '<path d="M13 3h7v18h-7M3 12h12m-4-4 4 4-4 4"/>',
    tReload: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M20 12a8 8 0 0 0-14-5M4 12a8 8 0 0 0 14 5"/>',
    tBuild: '<path d="m3 10 9-7 9 7M5 9v12h14V9M10 21v-7h4v7"/>',
    tEdit: '<path d="m5 15 10-10 4 4L9 19l-5 1 1-5Zm8-8 4 4"/>',
    tCrouch: '<circle cx="12" cy="4" r="2"/><path d="m7 12 5-4 5 4h4M12 8v7l-6 3 3 3m3-6 6 3v3"/>',
    tMap: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/>',
    tPause: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    tSprint: '<circle cx="15" cy="4" r="2"/><path d="m4 11 5-3 5 2 3 4h4M13 9l-3 6-6 5m6-5 6 2 1 5M2 5h6M1 8h4"/>',
    tMarker: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
    tShoulder: '<path d="m7 4-4 4 4 4M3 8h7m7 12 4-4-4-4m4 4h-7"/><circle cx="12" cy="5" r="2"/><path d="M8 21v-7a4 4 0 0 1 8 0v7"/>',
    tEmote: '<circle cx="12" cy="5" r="2"/><path d="m4 9 5 3h6l5-5M12 12v5m0 0-5 5m5-5 6 4"/>',
    tBag: '<path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M5 9a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v12H5V9Z"/><path d="M8 14h8v5H8zM3 11v7m18-7v7"/>',
    tRotate: '<path d="M20 8a8 8 0 1 0 0 8M20 3v5h-5"/>',
    tMaterial: '<path d="m12 3 10 6-10 6L2 9 12 3Zm-10 12 10 6 10-6M2 12l10 6 10-6"/>',
    tEditReset: '<path d="M4 10a8 8 0 1 1 1 8M4 4v6h6"/>',
    tEditCancel: '<path d="m5 5 14 14M19 5 5 19"/>',
    tSlide: '<circle cx="17" cy="4" r="2"/><path d="m3 19 6-7 5 2 4-7"/><path d="M2 22h20"/>',
    tHeal: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    tSound: '<path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M16 9a4.2 4.2 0 0 1 0 6"/>',
    tFull: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'
  };
  const control = (id, label, extra = '') => `<button type="button" id="${id}" class="tbtn ${extra}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[id]}</svg><span>${label}</span></button>`;
  ui.innerHTML = `
    <div id="joyBase"><div id="joyKnob"></div></div>
    ${control('tFire', 'TIR', 'big')}
    ${control('tJump', 'SAUT')}
    ${control('tAds', 'VISER')}
    ${control('tInteract', 'AGIR')}
    ${control('tReload', 'RECH.')}
    ${control('tBuild', 'CONSTR.')}
    ${control('tEdit', 'MODIF.')}
    ${control('tCrouch', 'ACCROUPI')}
    ${control('tMap', 'CARTE', 'small')}
    ${control('tPause', 'PAUSE', 'small')}
    ${control('tSprint', 'COURIR')}
    ${control('tMarker', 'MARQUER', 'small')}
    ${control('tShoulder', 'ÉPAULE', 'small')}
    ${control('tEmote', 'EMOTE', 'small')}
    ${control('tBag', 'SAC', 'small')}
    ${control('tRotate', 'PIVOT')}
    ${control('tMaterial', 'MATÉRIAU')}
    ${control('tEditReset', 'RÉINIT.')}
    ${control('tEditCancel', 'ANNULER')}
    ${control('tSlide', 'GLISSER')}
    ${control('tHeal', 'SOIN', 'small')}
    ${control('tSound', 'SON', 'small')}
    ${control('tFull', 'ÉCRAN', 'small')}
    <div id="touchBearing" aria-hidden="true"></div>
    <div id="tPieces" role="group" aria-label="Pièces de construction"><button type="button" class="tp" data-p="wall"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h16v18H4zM4 9h16M4 15h16M12 3v6M8 9v6m8-6v6m-4 0v6"/></svg>MUR</button><button type="button" class="tp" data-p="floor"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 13 10-7 10 7-10 7-10-7Zm5-3 10 7M7 17l10-7"/></svg>SOL</button><button type="button" class="tp" data-p="ramp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21 21 3v18H3Zm5-5h13m-8-5h8"/></svg>RAMPE</button><button type="button" class="tp" data-p="cone"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 19 10-15 10 15H2Zm10-15v15M2 19l10-5 10 5"/></svg>TOIT</button></div>`;
  document.body.appendChild(ui);
  touchUIRoot = ui;
  for (const [id, label] of Object.entries({ tReload: 'Recharger', tBuild: 'Construction', tEdit: 'Modifier une construction', tInteract: 'Interagir ou entrer et sortir du véhicule', tSlide: 'Glisser ou s’accroupir', tHeal: 'Utiliser le meilleur objet de soin', tSound: 'Couper ou remettre le son', tFull: 'Basculer le plein écran' })) {
    document.getElementById(id).setAttribute('aria-label', label);
  }
  // l'aide du menu pause parle de raccourcis clavier : version tactile
  const ch = document.querySelector('#pause .ctl-help');
  if (ch) ch.innerHTML = '<span>Gauche : joystick et COURIR</span><span>Droite : caméra, TIR, VISER, SAUT, ACCROUPI, GLISSER</span><span>AGIR : ouvrir, ramasser, entrer / sortir du véhicule</span><span>SOIN : utiliser le meilleur objet de soin du sac</span><span>CONSTR. : quatre pièces, PIVOT et MATÉRIAU</span><span>MODIF. : sélectionner au tir, VALIDER, RÉINIT. ou ANNULER</span><span>En haut : CARTE, MARQUER, EMOTE, SAC et PAUSE · SON et ÉCRAN sous PAUSE</span><span>EMOTE : roue avec toutes les danses</span><span>SAC : équiper ou déposer · objets en bas : sélectionner</span>';
  const $t = (id) => document.getElementById(id);
  let sprintOn = false;
  const label = (id, text, accessible = text) => {
    const b = $t(id);
    if (b.querySelector('span').textContent !== text) b.querySelector('span').textContent = text;
    b.setAttribute('aria-label', accessible);
  };
  // Construction/edit controls are contextual; the camera stays unobstructed.
  touchSyncFn = () => {
    if (!player) return;
    const driving = player.mode === 'drive', grounded = player.mode === 'ground';
    ui.classList.toggle('building', buildMode);
    ui.classList.toggle('editing', !!editing);
    document.body.classList.toggle('touch-building', buildMode);
    document.body.classList.toggle('touch-editing', !!editing);
    document.body.classList.toggle('touch-notice', centerT > 0);
    document.body.classList.toggle('touch-disguised', !!player.disguise);
    $t('tRotate').hidden = !buildMode || buildPiece !== 'ramp';
    $t('tMaterial').hidden = !buildMode;
    $t('tEditReset').hidden = $t('tEditCancel').hidden = !editing;
    $t('tReload').hidden = buildMode || !!editing;
    $t('tHeal').hidden = buildMode || !!editing;
    $t('tAds').hidden = buildMode || !!editing || driving;
    $t('tShoulder').hidden = buildMode || !!editing || driving;
    $t('tFire').disabled = driving || (!grounded && !editing);
    $t('tBuild').disabled = !grounded;
    $t('tEdit').disabled = !grounded;
    $t('tCrouch').disabled = !grounded;
    $t('tSlide').disabled = !grounded;
    $t('tHeal').disabled = !grounded;
    $t('tEmote').disabled = !grounded || buildMode;
    $t('tInteract').disabled = player.mode === 'bus';
    label('tJump', driving ? 'KLAXON' : player.mode === 'bus' ? 'SAUTER' : ['fall', 'glide'].includes(player.mode) ? 'PLANEUR' : 'SAUT');
    label('tFire', editing ? 'CHOISIR' : buildMode ? 'PLACER' : player.item?.kind === 'consum' ? (CONSUM[player.item.id].throw ? 'LANCER' : 'UTILISER') : 'TIR');
    label('tEdit', editing ? 'VALIDER' : 'MODIF.', editing ? 'Valider la modification' : 'Modifier une construction');
    label('tInteract', driving ? 'SORTIR' : 'AGIR', driving ? 'Sortir du véhicule' : 'Interagir ou entrer dans un véhicule');
    label('tSound', SET.volume > 0 ? 'SON' : 'MUET', 'Couper ou remettre le son');
    for (const [id, on] of [['tBuild', buildMode], ['tSprint', sprintOn], ['tAds', mouse.r], ['tCrouch', player.crouchToggle], ['tEmote', !!player.emoting], ['tSound', SET.volume <= 0]]) {
      const value = String(!!on);
      if ($t(id).getAttribute('aria-pressed') !== value) $t(id).setAttribute('aria-pressed', value);
    }
    const heading = ((-camYaw * 180 / Math.PI) % 360 + 360) % 360;
    const bearing = `${['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(heading / 45) % 8]}  |  ${Math.round(heading)}°`;
    if ($t('touchBearing').textContent !== bearing) $t('touchBearing').textContent = bearing;
  };
  const bag = document.createElement('section');
  bag.id = 'touchInventory'; bag.hidden = true; bag.setAttribute('role', 'dialog');
  bag.setAttribute('aria-modal', 'true'); bag.setAttribute('aria-labelledby', 'touchBagTitle');
  bag.innerHTML = '<div class="touch-bag-panel"><header><div><h2 id="touchBagTitle">SAC À DOS</h2><p>La partie est en pause.</p></div><button type="button" id="touchBagClose">FERMER</button></header><div id="touchBagSlots" role="group" aria-label="Objets du sac"></div><p id="touchBagStatus" role="status"></p><footer><button type="button" id="touchBagEquip">ÉQUIPER</button><button type="button" id="touchBagDrop">DÉPOSER</button></footer></div>';
  document.body.appendChild(bag);
  const drawBag = () => {
    $t('touchBagSlots').innerHTML = player.slots.map((s, i) => {
      const name = !s ? 'Vide' : s.kind === 'weapon' ? WEAPONS[s.id].name : CONSUM[s.id].name;
      return `<button type="button" data-invslot="${i}" aria-label="${name}" aria-pressed="${i === player.cur}" ${!s ? 'disabled' : ''}>${s ? ICONS[s.id] || '' : ''}<span>${name}</span>${s?.kind === 'consum' ? `<b>×${s.count}</b>` : ''}</button>`;
    }).join('');
    $t('touchBagDrop').disabled = player.cur === 0 || !player.item;
    $t('touchBagEquip').disabled = !player.item;
  };
  touchBagClose = () => {
    touchBagOpen = false; bag.hidden = true; touchResetFn?.(); syncTouchUI();
    $t('tBag').focus({ preventScroll: true });
  };
  $t('tBag').addEventListener('click', () => {
    if (state !== 'playing' || paused || !player.alive) return;
    touchResetFn?.(); touchBagOpen = true; drawBag(); bag.hidden = false;
    $t('touchBagStatus').textContent = 'Choisis un objet. La pioche ne peut pas être déposée.';
    syncTouchUI(); $t('touchBagClose').focus({ preventScroll: true });
  });
  $t('touchBagSlots').addEventListener('click', e => {
    const b = e.target.closest('[data-invslot]'); if (!b) return;
    selectSlot(+b.dataset.invslot); drawBag();
    $t('touchBagSlots').querySelector(`[data-invslot="${player.cur}"]`).focus({ preventScroll: true });
  });
  $t('touchBagClose').onclick = $t('touchBagEquip').onclick = touchBagClose;
  $t('touchBagDrop').onclick = () => {
    if (player.cur === 0 || !player.item) return;
    camera.getWorldDirection(_v1); _v1.y = 0; _v1.normalize();
    spawnLoot(player.item, player.pos.x + _v1.x * 2, player.pos.y + .4, player.pos.z + _v1.z * 2);
    player.slots[player.cur] = null; player.using = null; player.reloading = 0;
    player.cur = 0; updateHotbar(); drawBag();
    $t('touchBagStatus').textContent = 'Objet déposé devant toi.';
    $t('touchBagEquip').focus({ preventScroll: true });
  };
  bag.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const stops = [...bag.querySelectorAll('button:not(:disabled)')], first = stops[0], last = stops.at(-1);
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  // ---- roue d'émotes : toutes les danses du jeu, même celles jamais demandées ----
  const em = document.createElement('section');
  em.id = 'touchEmotes'; em.hidden = true; em.setAttribute('role', 'dialog'); em.setAttribute('aria-modal', 'true'); em.setAttribute('aria-label', 'Choisir une émote');
  em.innerHTML = `<div class="temote-panel"><header><b>EMOTES</b><button type="button" id="touchEmoteClose">FERMER</button></header><div id="touchEmoteGrid" role="group" aria-label="Émotes">${Object.entries(EMOTES).map(([id, e]) => `<button type="button" class="temote" data-e="${id}">${e.name}</button>`).join('')}</div></div>`;
  document.body.appendChild(em);
  touchEmoteClose = () => { touchEmoteOpen = false; em.hidden = true; syncTouchUI(); };
  $t('tEmote').addEventListener('click', () => {
    if (state !== 'playing' || paused || !player || player.mode !== 'ground' || buildMode) return;
    touchResetFn?.(); // stoppe le joystick et les touches maintenues
    touchEmoteOpen = true; em.hidden = false; syncTouchUI();
    const eq = LOAD.emote || 'danse';
    for (const b of em.querySelectorAll('.temote')) b.toggleAttribute('aria-pressed', b.dataset.e === eq);
    $t('touchEmoteClose').focus({ preventScroll: true });
  });
  $t('touchEmoteClose').addEventListener('click', touchEmoteClose);
  for (const b of em.querySelectorAll('.temote')) {
    b.addEventListener('click', () => {
      if (state === 'playing' && !paused && player && player.alive && player.mode === 'ground') {
        // toucher la danse en cours l'arrête, sinon elle démarre
        player.emoting = player.emoting?.id === b.dataset.e ? null : { id: b.dataset.e, t: 0 };
        touchSyncFn?.();
      }
      touchEmoteClose();
    });
  }
  const joyBase = $t('joyBase'), joyKnob = $t('joyKnob');
  // ---- joystick flottant (moitié gauche de l'écran) ----
  let joyId = null, joyCX = 0, joyCY = 0, joyX = 0, joyY = 0;
  let JOY_R = 38;
  function joyApply() {
    // joystick analogique : amplitude du pouce = vitesse (zone morte 15 %)
    const mag = Math.hypot(joyX, joyY);
    const dead = 0.15;
    touchJoy.on = mag > dead;
    touchJoy.x = joyX / (mag || 1); touchJoy.y = joyY / (mag || 1);
    touchJoy.mag = Math.min(1, (mag - dead) / (0.9 - dead));
    // les touches virtuelles restent (dive du bus, émotes, autres systèmes)
    const k = (on, act) => { keys[BIND[act]] = on; };
    const fwd = joyY < -0.3, back = joyY > 0.3, left = joyX < -0.3, right = joyX > 0.3;
    k(fwd, 'forward'); k(back, 'back'); k(left, 'left'); k(right, 'right');
    // joystick à fond = sprint
    const spr = mag > 0.9 || (sprintOn && mag > dead);
    keys[BIND.sprint] = spr; keys.ShiftRight = spr;
  }
  function joyEnd() {
    joyId = null; joyX = joyY = 0;
    touchJoy.on = false; touchJoy.mag = 0;
    for (const a of ['forward', 'back', 'left', 'right', 'sprint']) keys[BIND[a]] = false;
    keys.ShiftRight = false;
    joyBase.classList.remove('on');
    joyBase.style.left = joyBase.style.top = '';
    joyKnob.style.transform = '';
  }
  // ---- caméra : glissement du doigt sur la zone de visée ----
  let lookId = null, lookX = 0, lookY = 0;
  function lookApply(dx, dy) {
    if (state !== 'playing' || paused || bigmapOpen) return;
    const adsOn = mouse.r && !buildMode && !editing && player && weaponOf(player) && !weaponOf(player).melee;
    const sens = (adsOn ? 0.0018 : 0.0048) * SET.sens;
    camYaw -= dx * sens; camPitch -= dy * sens;
    camPitch = clamp(camPitch, -1.35, 1.25);
  }
  // ---- boutons ----
  function press(code) {
    window.dispatchEvent(new KeyboardEvent('keydown', { code }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code }));
    touchSyncFn?.();
  }
  const hold = (el, on, off) => {
    el.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); if (el.disabled) return; el.classList.add('pressed'); on(); }, { passive: false });
    const release = () => { el.classList.remove('pressed'); off && off(); };
    el.addEventListener('touchend', (e) => { e.preventDefault(); if (!e.targetTouches.length) release(); }, { passive: false });
    el.addEventListener('touchcancel', release, { passive: true });
    el.addEventListener('keydown', e => {
      if (!['Space', 'Enter'].includes(e.code)) return;
      e.preventDefault(); e.stopPropagation();
      if (e.repeat || el.disabled) return;
      el.classList.add('pressed'); on();
    });
    el.addEventListener('keyup', e => {
      if (!['Space', 'Enter'].includes(e.code)) return;
      e.preventDefault(); e.stopPropagation(); release();
    });
    el.addEventListener('blur', release);
  };
  hold($t('tFire'), () => { mouse.l = true; onFirePress(); }, () => { mouse.l = false; });
  hold($t('tJump'), () => { press(BIND.jump); keys[BIND.jump] = true; }, () => { keys[BIND.jump] = false; });
  hold($t('tAds'), () => { mouse.r = true; }, () => { mouse.r = false; });
  // The right thumb can keep aiming while holding fire/ADS, not just tap a
  // stationary button. The left thumb remains free to move at the same time.
  const aimWhileHeld = (el) => {
    let id = null, x = 0, y = 0;
    el.addEventListener('touchstart', e => { const t = e.changedTouches[0]; id = t.identifier; x = t.clientX; y = t.clientY; }, { passive: true });
    el.addEventListener('touchmove', e => {
      const t = [...e.changedTouches].find(t => t.identifier === id);
      if (!t || !el.classList.contains('pressed')) return;
      e.preventDefault(); lookApply(t.clientX - x, t.clientY - y); x = t.clientX; y = t.clientY;
    }, { passive: false });
    const end = () => { id = null; };
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  };
  aimWhileHeld($t('tFire')); aimWhileHeld($t('tAds'));
  hold($t('tCrouch'), () => { press(BIND.crouch); keys[BIND.crouch] = true; }, () => { keys[BIND.crouch] = false; });
  // GLISSER : glissade dès qu'on avance (élan forcé), sinon simple accroupissement
  hold($t('tSlide'), () => {
    if (state !== 'playing' || paused || !player || player.mode !== 'ground') return;
    if (player.grounded && Math.hypot(player.vel.x, player.vel.z) > 3) player.sprint = true; // le temps de déclencher la glissade
    crouchOrSlide(player);
  }, null);
  $t('tInteract').addEventListener('touchstart', (e) => { e.preventDefault(); press(BIND.interact); }, { passive: false });
  $t('tReload').addEventListener('touchstart', (e) => { e.preventDefault(); press(BIND.reload); }, { passive: false });
  $t('tBuild').addEventListener('touchstart', (e) => { e.preventDefault(); press(BIND.buildToggle); }, { passive: false });
  hold($t('tEdit'), () => press(BIND.edit), null);
  $t('tSprint').addEventListener('click', () => { sprintOn = !sprintOn; joyApply(); touchSyncFn(); });
  $t('tMarker').addEventListener('click', () => press(BIND.marker));
  $t('tShoulder').addEventListener('click', () => press(BIND.shoulder));
  // SOIN : sélectionne et utilise le meilleur objet de soin du sac (vie d'abord, gros soin en priorité)
  $t('tHeal').addEventListener('click', () => {
    if (state !== 'playing' || paused || !player || !player.alive || player.mode !== 'ground' || buildMode || editing) return;
    const need = (it) => { const C = CONSUM[it.id]; return C.throw ? false : C.hp ? player.hp < C.maxHp : player.shield < C.maxSh; };
    const rank = (it) => { const C = CONSUM[it.id]; return C.hp ? 100 + C.hp : C.sh; };
    let best = -1;
    player.slots.forEach((s, i) => { if (s && s.kind === 'consum' && need(s) && (best < 0 || rank(s) > rank(player.slots[best]))) best = i; });
    if (best < 0) {
      const full = player.hp >= 100 && player.shield >= 100;
      showCenter('', full ? 'Santé et bouclier au maximum' : 'Aucun objet de soin dans le sac', 1.2);
      return;
    }
    selectSlot(best);
    const it = player.slots[best];
    if (!player.using) player.using = { item: it, t: 0, dur: CONSUM[it.id].dur };
    sfx('click', 0.4);
  });
  // SON : coupe et restaure le volume (réglage mémorisé)
  let volKeep = 0;
  $t('tSound').addEventListener('click', () => {
    if (SET.volume > 0) { volKeep = SET.volume; SET.volume = 0; } else SET.volume = volKeep || 0.8;
    saveSettings(SET); setVolumes(SET.volume, SET.music); touchSyncFn();
  });
  // ÉCRAN : plein écran
  $t('tFull').addEventListener('click', () => {
    const req = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    if (req && req.catch) req.catch(() => {});
  });
  $t('tRotate').addEventListener('click', () => press(BIND.reload));
  $t('tMaterial').addEventListener('click', () => press(BIND.matCycle));
  $t('tEditReset').addEventListener('click', () => { if (editing) { editing.mask = 0; editing.paint = null; sfx('click', .4); } }); // en édition : tout effacer (VALIDER rend la pièce pleine)
  $t('tEditCancel').addEventListener('click', () => { cancelEdit(); touchSyncFn(); });
  // boutons de pièces de construction : gros boutons dédiés au pouce, visibles en mode CONS
  for (const b of ui.querySelectorAll('#tPieces .tp')) {
    const choose = () => {
      if (state !== 'playing' || paused) return;
      cancelEdit(); buildPiece = b.dataset.p; setBuildMode(true); touchSyncFn();
    };
    b.addEventListener('touchstart', (e) => {
      e.preventDefault(); e.stopPropagation();
      choose();
    }, { passive: false });
    b.addEventListener('click', choose);
  }
  $t('tMap').addEventListener('touchstart', (e) => { e.preventDefault(); press(BIND.map); }, { passive: false });
  $t('tPause').addEventListener('touchstart', (e) => { e.preventDefault(); press('Escape'); }, { passive: false });
  // The touch handler suppresses compatibility clicks; native button activation
  // still needs its own click path for a keyboard or assistive technology.
  for (const [id, action] of [['tInteract','interact'],['tReload','reload'],['tBuild','buildToggle'],['tMap','map']]) {
    $t(id).addEventListener('click', () => press(BIND[action]));
  }
  $t('tPause').addEventListener('click', () => press('Escape'));
  // ---- événements tactiles globaux (document) : le calque #touchUI est
  // pointer-events:none, on écoute partout SAUF sur les boutons et le HUD tapable ----
  const skipTarget = (t) => t.closest && t.closest('.tbtn, #tPieces, #hotbar, #buildbar, #mats, #minimap, button, .panel, #bigmap, #pause, #gameSettings, #victory, #endscreen, #spectate, input, select');
  // reset complet des commandes tactiles (pause, carte, onglet caché)
  touchResetFn = () => {
    joyEnd(); lookId = null;
    sprintOn = false;
    mouse.l = mouse.r = false; keys[BIND.jump] = false; keys[BIND.sprint] = false;
    keys[BIND.crouch] = false;
    ui.querySelectorAll('.pressed').forEach(el => el.classList.remove('pressed'));
    keys.KeyW = keys.KeyS = keys.KeyA = keys.KeyD = false; keys.ShiftRight = false;
    touchSyncFn?.();
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) touchResetFn?.(); });
  window.addEventListener('resize', () => touchResetFn?.());
  // fermer la grande carte d'un simple geste sur téléphone
  const bigmapEl = document.getElementById('bigmap');
  if (bigmapEl?.querySelector('.bm-hint')) bigmapEl.querySelector('.bm-hint').textContent = 'Touche la carte ou le fond pour revenir au jeu.';
  if (bigmapEl) bigmapEl.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (bigmapOpen) { bigmapOpen = false; bigmapEl.classList.add('hidden'); syncTouchUI(); tryLock(); }
  }, { passive: false });
  document.addEventListener('touchstart', (e) => {
    if (state !== 'playing' || paused || bigmapOpen || settingsOpen || touchBagOpen || window.StormLandscape?.blocked) return;
    for (const t of e.changedTouches) {
      if (skipTarget(t.target)) continue;
      // Lower left is movement. Clamp the floating pad to the safe thumb zone.
      if (t.clientX < window.innerWidth * 0.44 && t.clientY > window.innerHeight * 0.42 && joyId === null) {
        const size = joyBase.offsetWidth, half = size / 2;
        const base = joyBase.getBoundingClientRect();
        const minX = base.left + half, maxX = Math.max(minX, $t('tBuild').getBoundingClientRect().left - half - 12);
        const minY = Math.max(half + 12, $t('counts').getBoundingClientRect().bottom + half + 8);
        const maxY = Math.max(minY, Math.min(innerHeight - 74, $t('bars').getBoundingClientRect().top - 12) - half);
        JOY_R = size * .32;
        joyId = t.identifier;
        joyCX = clamp(t.clientX, minX, maxX);
        joyCY = clamp(t.clientY, minY, maxY);
        joyBase.style.left = (joyCX - half) + 'px'; joyBase.style.top = (joyCY - half) + 'px';
        joyBase.classList.add('on');
      } else if (lookId === null) {
        lookId = t.identifier; lookX = t.clientX; lookY = t.clientY;
      }
    }
    if (!skipTarget(e.target)) e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) {
        let dx = t.clientX - joyCX, dy = t.clientY - joyCY;
        const d = Math.hypot(dx, dy);
        if (d > JOY_R) { dx *= JOY_R / d; dy *= JOY_R / d; }
        joyX = dx / JOY_R; joyY = dy / JOY_R;
        joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        joyApply();
      } else if (t.identifier === lookId) {
        lookApply(t.clientX - lookX, t.clientY - lookY);
        lookX = t.clientX; lookY = t.clientY;
      }
    }
    if (e.touches.length && !skipTarget(e.target)) e.preventDefault();
  }, { passive: false });
  const endT = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) { joyEnd(); joyKnob.style.transform = ''; }
      if (t.identifier === lookId) lookId = null;
    }
  };
  document.addEventListener('touchend', endT);
  document.addEventListener('touchcancel', endT);
  // ---- hotbar / buildbar / mats tapables (utile aussi à la souris) ----
  document.getElementById('hotbar').addEventListener('click', (e) => {
    const s = e.target.closest('.slot'); if (!s || state !== 'playing' || paused) return;
    const i = [...document.getElementById('hotbar').children].indexOf(s);
    if (i >= 0) { cancelEdit(); selectSlot(i); }
  });
  document.getElementById('buildbar').addEventListener('pointerdown', (e) => {
    const p = e.target.closest('.bpiece'); if (!p || state !== 'playing' || paused) return;
    cancelEdit(); buildPiece = p.dataset.p; setBuildMode(true);
  });
  document.getElementById('mats').addEventListener('pointerdown', (e) => {
    const m = e.target.closest('.mat'); if (!m || state !== 'playing' || paused) return;
    player.matSel = m.dataset.mat; updateHUDStatic(); sfx('click', 0.5);
  });
  // l'audio démarre au premier toucher (comme au premier clic clavier)
  document.addEventListener('touchstart', () => initAudio(), { once: true, passive: true, capture: true });
}
touchInit();
// Aim assist tactile : quand on tire sur téléphone, la caméra est doucement
// guidée vers l'ennemi le plus proche du réticule (comme Fortnite mobile).
function touchAimAssist(dt) {
  if (!IS_TOUCH || !mouse.l || buildMode || editing || !player || !player.alive || player.using) return;
  const W = weaponOf(player);
  if (!W || W.melee) return;
  const d = _aimD; camera.getWorldDirection(d);
  let best = null, bestCos = Math.cos(0.17); // ~10° autour du réticule
  for (const c of chars) {
    if (c.isPlayer || !c.alive || c.mode === 'bus' || c.mode === 'drive') continue;
    if (c.team !== undefined && player.team !== undefined && c.team === player.team) continue;
    const dx = c.pos.x - camera.position.x, dy = c.pos.y + 1.15 - camera.position.y, dz = c.pos.z - camera.position.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 2 || dist > 280) continue;
    const cos = (dx * d.x + dy * d.y + dz * d.z) / dist;
    if (cos > bestCos) { bestCos = cos; best = { dx, dy, dz }; }
  }
  if (!best) return;
  const yawT = Math.atan2(-best.dx, -best.dz);
  const pitchT = Math.atan2(best.dy, Math.hypot(best.dx, best.dz));
  const k = Math.min(1, dt * 4.5);
  camYaw = lerpAngle(camYaw, yawT, k);
  camPitch = clamp(lerp(camPitch, pitchT, k), -1.35, 1.25);
}
// sprint + accroupi = glissade (partagé par la touche clavier et le bouton tactile GLISSER)
function crouchOrSlide(ch) {
  if (ch.sprint && ch.grounded && !(ch.slideT > 0) && ch.mode === 'ground') {
    const sp = Math.hypot(ch.vel.x, ch.vel.z) || 1;
    ch.slideT = 0.95; ch.slideDir = new THREE.Vector3(ch.vel.x / sp, 0, ch.vel.z / sp); ch.crouchToggle = false; sfx('land', 0.35);
  } else if (ch.slideT > 0.2 && ch.grounded && play.dodge(ch, ch.vel.x, ch.vel.z)) { /* second appui pendant la glissade : roulade */ }
  else ch.crouchToggle = !ch.crouchToggle;
}
function dodgeInput() {
  let x = 0, z = 0; const s = Math.sin(camYaw), k = Math.cos(camYaw);
  if (down('forward')) { x -= s; z -= k; } if (down('back')) { x += s; z += k; }
  if (down('right')) { x += k; z -= s; } if (down('left')) { x -= k; z += s; }
  if (IS_TOUCH && touchJoy.on) { x = s * touchJoy.y + k * touchJoy.x; z = k * touchJoy.y - s * touchJoy.x; }
  if (play.dodge(player, x, z)) { if (buildMode) setBuildMode(false); play.stopAim(); }
}
function onAction(code) {
  if (window.StormLandscape?.blocked) return;
  if (touchBagOpen || touchEmoteOpen) { if (code === 'Escape') { touchBagClose?.(); touchEmoteClose?.(); } return; }
  const is = (a) => BIND[a] === code;
  if (state !== 'playing') return;
  if (code === 'Escape' || code === 'KeyP') { if (editing) { cancelEdit(); return; } if (settingsOpen) return; if (paused) { resumeGame(); return; } if (code === 'KeyP' || !locked) togglePause(true); return; }
  if (paused) return;
  if (is('map')) { bigmapOpen = !bigmapOpen; document.getElementById('bigmap').classList.toggle('hidden', !bigmapOpen); syncTouchUI(); if (bigmapOpen && lockApi) lockApi.unlock(); else tryLock(); }
  if (!player.alive) return;
  if (player.downed) { if (is('marker')) placeMarkerAhead(); return; }
  if (player.zip) { if (is('jump') || is('interact') || is('crouch')) play.dropZip(player, is('jump') ? 8 : 1); return; }
  if (is('dodge') && player.mode === 'ground' && !editing) { dodgeInput(); return; }
  if (player.mode === 'drive') { if (is('interact')) exitVehicle(player); if (is('jump') && player.vehicle) sfx('horn', 0.6); return; }
  if (is('jump')) {
    if (player.mode === 'bus') jumpFromBus(player);
    else if (player.mode === 'fall') deployGlider(player);
    else if (player.mode === 'glide') closeGlider(player);
    else if (player.mode === 'ground' && !player.grounded && !player.inWater && player.pos.y - groundBelow(player) > 2.5) deployGlider(player); // planeur à volonté, dès qu'on est en l'air
    else if (player.mode === 'ground') player.jumpBuf = 0.14; // saut mémorisé : déclenché dès qu'on touche le sol
  }
  if (is('buildToggle')) { if (editing) cancelEdit(); setBuildMode(!buildMode); }
  if (is('wall')) { cancelEdit(); buildPiece = 'wall'; setBuildMode(true); }
  if (is('floor')) { cancelEdit(); buildPiece = 'floor'; setBuildMode(true); }
  if (is('ramp')) { cancelEdit(); if (buildMode && buildPiece === 'ramp') buildRot = (buildRot + 1) % 4; buildPiece = 'ramp'; setBuildMode(true); }
  if (is('cone')) { cancelEdit(); buildPiece = 'cone'; setBuildMode(true); }
  if (is('edit')) startEdit();
  if (is('editReset')) resetEdit();
  if (is('shoulder')) { shoulderSide = -shoulderSide; sfx('click', 0.4); }
  if (is('matCycle')) { const i = MAT_ORDER.indexOf(player.matSel); player.matSel = MAT_ORDER[(i + 1) % 3]; updateHUDStatic(); sfx('click', 0.6); }
  if (is('reload')) { if (buildMode && buildPiece === 'ramp') { buildRot = (buildRot + 1) % 4; sfx('click', 0.4); } else if (!buildMode) startReload(player); }
  if (is('interact')) interact();
  if (is('marker')) placeMarkerAhead();
  if (is('emote') && player.mode === 'ground' && !buildMode) { player.emoting = player.emoting ? null : { id: LOAD.emote || 'danse', t: 0 }; }
  if (is('crouch')) crouchOrSlide(player);
  const dm = code.match(/^Digit([1-6])$/);
  if (dm) { cancelEdit(); selectSlot(+dm[1] - 1); }
}
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.target?.closest?.('button') && ['Space', 'Enter'].includes(e.code)) return;
  keys[e.code] = true;
  if (e.code === 'Tab' || e.code === 'Space' || e.code === 'AltLeft' || (e.altKey && e.code !== 'F4' && e.code !== 'Tab')) e.preventDefault();
  if (settingsOpen) return;
  onAction(e.code);
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'AltLeft') e.preventDefault(); });
let bigmapOpen = false, settingsOpen = false, shoulderSide = 1;

function setBuildMode(on) {
  if (!player || player.mode !== 'ground') { buildMode = false; return; }
  if (buildMode && !on) { player.cool = Math.max(player.cool, 0.12); player.equipT = player.equipDur = 0.15; }
  buildMode = on;
  if (on) { player.using = null; player.reloading = 0; player.emoting = null; }
  document.getElementById('crosshair').classList.toggle('build', on);
  const tp = document.getElementById('tPieces'); if (tp) tp.classList.toggle('on', on); // boutons pièces tactiles
  updateBuildBar(); updateHotbar();
}
function selectSlot(i) {
  if (!player.slots[i]) return;
  if (buildMode) setBuildMode(false);
  if (player.cur !== i) {
    player.cur = i; player.reloading = 0; player.using = null;
    const it = player.slots[i], W = it.kind === 'weapon' ? WEAPONS[it.id] : null;
    const eq = W && W.equip ? W.equip : 0.25;
    player.cool = Math.max(player.cool, eq); player.equipT = eq; player.equipDur = eq; sfx('equip', 0.5);
  }
  updateHotbar();
}
function togglePause(force) {
  if (state !== 'playing') return;
  paused = force === true ? true : !paused;
  document.getElementById('pause').classList.toggle('hidden', !paused);
  if (paused) { mouse.l = mouse.r = false; touchResetFn?.(); }
  syncTouchUI();
}
function resumeGame() { paused = false; resumeT = performance.now(); document.getElementById('pause').classList.add('hidden'); mouse.l = mouse.r = false; syncTouchUI(); tryLock(); }
document.getElementById('resumeBtn').onclick = (e) => { e.stopPropagation(); resumeGame(); };
document.getElementById('quitBtn').onclick = () => { placement = aliveTeams().size; finalizeXP(); sendResult('lobby'); };
document.getElementById('pauseSettings').onclick = () => openGameSettings();
function openGameSettings() {
  settingsOpen = true;
  syncTouchUI();
  const box = $('gameSettings'); box.classList.remove('hidden');
  settingsForm($('gsForm'), SET, (st, k) => {
    setVolumes(st.volume, st.music);
    if (k === 'viewDist' && scene.fog && camUnderwater) { scene.fog.near = UW_FOG_NEAR; scene.fog.far = UW_FOG_FAR; } // l'eau n'est pas affectée par la distance de vue ; le brouillard de plongée garde sa densité
    if (k === 'binds') refreshBindLabels();
    if (k === 'outline') outline.enabled = !!st.outline;
    if (k === 'outlineW') outline.width = st.outlineW;
    if (k === 'viewDist') { outline.uniforms.fadeNear.value = 70 * st.viewDist; outline.uniforms.fadeFar.value = 260 * st.viewDist; }
    if (k === 'quality') $('gsNote').textContent = 'La qualité graphique s\'applique à la prochaine partie.';
  });
}
document.getElementById('gsClose').onclick = () => { settingsOpen = false; $('gameSettings').classList.add('hidden'); syncTouchUI(); };
function refreshBindLabels() { document.querySelectorAll('kbd[data-a]').forEach((k) => { k.textContent = keyLabel(BIND[k.dataset.a]); }); }
document.getElementById('againBtn').onclick = () => sendResult('replay');
document.getElementById('lobbyBtn').onclick = () => sendResult('lobby');
document.getElementById('victoryQuit').onclick = () => endGame(true);
function sendResult(action) {
  finalizeXP();
  const res = { type: 'stormdrop-result', action, won: wonMatch, placement: wonMatch ? 1 : (placement || chars.filter((c) => c.alive && !c.hench).length), kills: player ? player.kills : 0, time: Math.round(gameT), xp: Math.round(matchXP), xpLog, stats };
  if (IN_FRAME) window.parent.postMessage(res, location.origin);
  else if (action === 'replay') location.reload(); else location.href = 'index.html';
}
function finalizeXP() {
  if (xpFinal || !player) return; xpFinal = true;
  addXP('Temps de survie', gameT * 3, true);
  addXP('Constructions', Math.min(300, stats.builds * 2), true);
  addXP('Dégâts infligés', Math.min(800, stats.damage * 0.5), true);
  const pl = wonMatch ? 1 : placement;
  if (wonMatch) addXP('Victoire', 2500, true);
}

// =====================================================================
// Combat
// =====================================================================
function magOf(it) { const W = WEAPONS[it.id]; return W.mag > 5 ? Math.round(W.mag * RAR[it.rarity].mag) : W.mag; }
function weaponOf(ch) { const it = ch.item; return it && it.kind === 'weapon' ? WEAPONS[it.id] : null; }
function startReload(ch) {
  const it = ch.item; if (!it || it.kind !== 'weapon' || it.id === 'pickaxe') return;
  const W = WEAPONS[it.id];
  if (it.mag >= magOf(it) || ch.reloading > 0) return;
  if (ch.isPlayer && ch.ammo[W.ammo] <= 0) return;
  ch.reloading = W.reload * RAR[it.rarity].reload;
  if (ch.isPlayer) sfx('reload', 0.5);
}
function finishReload(ch) {
  const it = ch.item; if (!it || it.kind !== 'weapon') return;
  const W = WEAPONS[it.id];
  const need = magOf(it) - it.mag;
  if (ch.isPlayer) { const got = Math.min(need, ch.ammo[W.ammo]); it.mag += got; ch.ammo[W.ammo] -= got; }
  else it.mag = magOf(it);
}
function falloff(W, dist) {
  if (!W.fall) return 1;
  const [a, b, c] = W.fall;
  if (dist <= a) return 1; if (dist >= b) return c;
  return lerp(1, c, (dist - a) / (b - a));
}
// Explosion de zone (Arc Ka-Boom) : dégâts + repoussement + casse les structures
function explodeAt(p, dmg, radius, attacker, wname) {
  fx.explosion(p, radius);
  sfxAt('boom', p, 1.5);
  flash.visible = false; flashT = 0.22; flashLight.position.copy(p); flashLight.position.y += 0.6; flashLight.color.setHex(0xff9a4a); flashLight.distance = 22; flashLight.intensity = 60;
  if (player && player.alive) { const d = player.pos.distanceTo(p); if (d < radius * 5) shake = Math.max(shake, 1.1 * (1 - d / (radius * 5))); }
  let dmgDone = 0;
  for (const c of chars) {
    if (!c.alive || c === attacker || c.mode === 'bus') continue;
    const d = c.pos.distanceTo(p);
    if (d < radius) {
      const k = 1 - (d / radius) * 0.6;
      damageChar(c, dmg * k, attacker, false, wname);
      dmgDone += dmg * k;
      const push = _bw.copy(c.pos).sub(p); push.y = 0; push.normalize();
      c.vel.addScaledVector(push, 6 * k); c.vel.y = Math.max(c.vel.y, 5 * k); c.grounded = false;
    }
  }
  if (attacker && attacker.isPlayer && dmgDone > 0) { stats.damage += dmgDone; showHitmarker(false, false, false); }
  physImpulse(p, radius * 2.2, 14); // souffle : butin et débris projetés
  collapseImp = null;
  queryCols(p.x, p.z, radius, tmpCols);
  for (const c of tmpCols) {
    if (!c.alive || c.indestructible || c.type !== 'box' || !c.mesh) continue;
    if (Math.abs((c.minY + c.maxY) / 2 - p.y) > radius) continue;
    if (p.x < c.minX - radius || p.x > c.maxX + radius || p.z < c.minZ - radius || p.z > c.maxZ + radius) continue;
    damageStruct(c, dmg * 0.9, attacker);
  }
  for (const v of vehicles) {
    const d = v.pos.distanceTo(p);
    if (!v.destroyed && d < radius + 1) {
      for (const pane of v.windows) if (!pane.broken) { pane.broken = true; pane.mesh.visible = false; removeTarget(pane.mesh); }
      damageVehicle(v, dmg * (1 - 0.5 * Math.min(1, d / radius)), attacker, p);
    }
  }
}
const _dir = new THREE.Vector3(), _o = new THREE.Vector3(), _mz = new THREE.Vector3(), _sA = new THREE.Vector3(), _sB = new THREE.Vector3(), _bw = new THREE.Vector3(), _hk = new THREE.Vector3();
function spreadDir(base, s, out) {
  out.copy(base);
  if (s <= 0) return out;
  const a = MR() * Math.PI * 2, r = Math.sqrt(MR()) * s;
  _sA.set(base.z, 0, -base.x); if (_sA.lengthSq() < 1e-6) _sA.set(1, 0, 0); _sA.normalize();
  _sB.crossVectors(base, _sA).normalize();
  out.addScaledVector(_sA, Math.cos(a) * r).addScaledVector(_sB, Math.sin(a) * r).normalize();
  return out;
}
const _imN = new THREE.Vector3();
// matière du sol au point touché (couleur des éclats)
function groundMat(p) { const h = terrainH(p.x, p.z); if (h < 1.6) return 'sand'; const b = biomeAt(p.x, p.z); return b === 'snow' ? 'snow' : b === 'desert' ? 'sand' : grassT && groundDirtW(p.x, p.z, 0) > 0.5 ? 'dirt' : 'grass'; }
function impactFX(hit, dir, mat, owner) {
  if (!fx.near(hit.point, 90)) return;
  if (hit.face && hit.object) _imN.copy(hit.face.normal).transformDirection(hit.object.matrixWorld); else if (hit.type === 'terrain') _imN.set(0, 1, 0); else _imN.copy(dir).negate();
  fx.impact(hit.point, _imN, mat, owner);
}
function fire(ch, origin, dir, ads) {
  const it = ch.item; if (!it || it.kind !== 'weapon') return false;
  const W = WEAPONS[it.id];
  if (ch.cool > 0 || ch.reloading > 0) return false;
  // tirer fait sauter le déguisement d'Ombre
  if (ch.isPlayer && ch.disguise) setDisguise(ch, false, true);
  if (W.melee) return melee(ch, origin, dir);
  if (it.mag <= 0) { startReload(ch); return false; }
  // Grappin de Skye : tire un câble qui attire vers le point d'impact
  if (W.grapple) {
    it.mag--; ch.cool = 1 / W.rate; ch.swing = 0.6;
    const hit = castRay(origin, dir, W.range, ch);
    if (ch.isPlayer) sfx('boing', 0.7); else sfxAt('boing', ch.pos, 0.6);
    if (hit) {
      tracer(origin, hit.point, 0x7fe0ff);
      const pull = _bw.copy(hit.point).sub(ch.pos);
      const dist = pull.length();
      pull.normalize().multiplyScalar(clamp(10 + dist * 0.45, 12, 28));
      ch.vel.copy(pull); ch.vel.y = Math.max(ch.vel.y, 7);
      ch.grounded = false; ch.noFall = true;
      burst(hit.point, 0x7fe0ff, 8, 4, 0.1);
    }
    return true;
  }
  it.mag--;
  ch.waterAimT = 0.8; // maintien vertical après un tir, même avec une arme lente
  ch.cool = 1 / (W.rate * (ch.isPlayer ? 1 : 0.5));
  const muzzle = ch.held && ch.held.userData.muzzle ? ch.held.userData.muzzle.getWorldPosition(_mz) : _mz.copy(ch.pos).add(_v1.set(0, 1.4, 0));
  const RR = RAR[it.rarity];
  let spread = (ads ? W.ads : W.spread) * RR.spread + ch.bloom;
  if (!ch.grounded) spread += 0.03;
  if (ch.crouch) spread *= 0.7;
  if (ch.isPlayer) { const v2 = ch.vel.x * ch.vel.x + ch.vel.z * ch.vel.z; if (v2 > 4) spread += ads ? 0.006 : 0.014; if (ch.sprint) spread += 0.01; }
  if (it.id === 'sniper' && ads) spread = ch.vel.lengthSq() > 4 ? 0.02 : 0;
  ch.bloom = Math.min(0.06, ch.bloom + W.bloom * (ads ? 0.6 : 1));
  let anyHit = false, headHit = false, killed = false, total = 0, lastT = null, shieldHit = false;
  for (let p = 0; p < W.pellets; p++) {
    spreadDir(dir, spread, _dir);
    const hit = castRay(origin, _dir, W.range, ch);
    const end = hit ? hit.point : _v1.copy(origin).addScaledVector(_dir, W.range);
    if (ch.isPlayer || ch.pos.distanceToSquared(player.pos) < 14400) tracer(muzzle, end, ch.isPlayer ? 0xfff1a8 : 0xffb070);
    if (!ch.isPlayer && player.alive && !(hit && hit.type === 'char' && hit.char === player)) bulletWhiz(origin, end);
    if (!hit) continue;
    // explosion (Arc Ka-Boom) : dégâts de zone au point d'impact
    if (W.aoe) { explodeAt(hit.point, W.aoeDmg, W.aoe, ch, W.name); anyHit = true; continue; }
    if (hit.type === 'char') {
      const t = hit.char;
      let dmg = W.dmg * RAR[it.rarity].mult * falloff(W, hit.distance) * (hit.head ? (W.head || 2) : 1);
      if (!ch.isPlayer) dmg *= t.isPlayer ? BOT_DMG * DIFF.dmg * THR.dmg : 0.9;
      if (t.team !== undefined && t.team === ch.team) continue;
      if (t.shield > 0) shieldHit = true;
      const r = damageChar(t, dmg, ch, hit.head, W.name, true);
      anyHit = true; headHit = headHit || hit.head; total += dmg; killed = killed || r; lastT = t; _hk.copy(hit.point);
      fx.hit(hit.point, shieldHit);
    } else if (hit.type === 'struct') {
      damageStruct(hit.col, W.dmg * (W.pellets > 1 ? 0.9 : 1), ch);
      impactFX(hit, _dir, hit.col.mat || 'stone', hit.col.alive ? hit.col : null);
    } else if (hit.type === 'vehicleGlass') {
      damageVehicleGlass(hit.pane, W.dmg, ch, hit.point);
    } else if (hit.type === 'vehicle') {
      damageVehicle(hit.vehicle, W.dmg, ch, hit.point); impactFX(hit, _dir, 'metal', null);
    } else {
      impactFX(hit, _dir, hit.type === 'terrain' ? groundMat(hit.point) : hit.type, null);
    }
  }
  if (ch.isPlayer && anyHit) { stats.damage += total; if (headHit) stats.headshots++; showHitmarker(headHit, killed, shieldHit); dmgNumber(_hk, total, headHit ? (shieldHit ? 'head shield' : 'head') : shieldHit ? 'shield' : ''); }
  sfxAt(W.sfx, muzzle, ch.isPlayer ? 0.9 : 0.8);
  if (ch.isPlayer || ch.pos.distanceToSquared(player.pos) < 6400) { flashT = 0.06; flashLight.position.copy(muzzle); flashLight.color.setHex(0xffc870); flashLight.distance = 10; flashLight.intensity = 12; fx.muzzle(muzzle, dir, it.id === 'shotgun' || it.id === 'sniper' ? 1.7 : it.id === 'smg' ? 0.8 : 1, ch.isPlayer); }
  if (ch.isPlayer) { const k = RR.recoil * (ads ? 0.7 : 1) * (ch.crouch ? 0.75 : 1); recoil += W.kick * k; recoilX += (MR() - 0.5) * 2 * W.kickX * k; }
  ch.shotKick = 1;
  if (ch.isPlayer) { FEEL.kickFov = Math.min(3, FEEL.kickFov + (ads ? 0.35 : 0.9) * Math.min(1.6, W.kick * 18 + 0.5)); if (W.pellets > 1) FEEL.kickFov = Math.min(3.5, FEEL.kickFov + 1); }
  if (it.mag <= 0) startReload(ch);
  return true;
}
let recoil = 0, recoilX = 0;
// balle ennemie qui passe à moins de 2,5 m de la tête du joueur : sifflement, du côté où elle passe
const SND = { cave: false, heartT: 0, whizT: 0, oceanT: 0, ocean: 0, finalOn: false, drop: false };
function bulletWhiz(a, b) {
  if (SND.whizT > 0) return;
  const hx = player.pos.x, hy = player.pos.y + 1.5, hz = player.pos.z;
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, L2 = abx * abx + aby * aby + abz * abz; if (L2 < 1) return;
  const t = Math.max(0, Math.min(1, ((hx - a.x) * abx + (hy - a.y) * aby + (hz - a.z) * abz) / L2));
  const cx = a.x + abx * t - hx, cy = a.y + aby * t - hy, cz = a.z + abz * t - hz;
  const d = Math.sqrt(cx * cx + cy * cy + cz * cz); if (d > 2.5 || t <= 0.02 || t >= 0.995) return;
  const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
  SND.whizT = 0.12; sfx('whiz', 0.65 * (1 - d / 3), Math.max(-1, Math.min(1, (cx * rx + cz * rz) / Math.max(0.3, d))));
}
// =====================================================================
// Sensations de jeu : caméra vivante, impacts, douilles, flou de vitesse, lueur, rayons de soleil
// =====================================================================
const FEEL = { kickFov: 0, landDip: 0, bobT: 0, bob: 0, roll: 0, hurtRoll: 0, hitStop: 0, killPulse: 0, blur: 0, prevHurt: 0, slideDust: 0, sunVis: 0, camK: 1 };
const FX_CAM = () => (SET.camFx === undefined ? 1 : SET.camFx);
// éclats d'impact des balles : matière différente = effet différent (terre, pierre/béton, bois, métal, eau)
function bulletImpact(pt, dir, type) {
  const wet = type === 'terrain' && ((pt.y < waveAt(pt.x, pt.z) + 0.15 && terrainH(pt.x, pt.z) < -0.2) || (riverSurfAt(pt.x, pt.z) !== null && pt.y < riverSurfAt(pt.x, pt.z) + 0.15 && pt.y > riverSurfAt(pt.x, pt.z) - 3));
  if (wet) { burst(pt, 0xbfeaff, 10, 4.5, 0.12, 0.8, 0.5); burst(pt, 0xffffff, 4, 2.5, 0.2, -0.1, 0.45); return; }
  if (type === 'terrain') { burst(pt, 0x8a6a42, 5, 4, 0.1, 1, 0.45); burst(pt, 0xcdb88a, 3, 1.3, 0.3, -0.12, 0.7); return; }
  if (type === 'tree') { burst(pt, 0xb8864e, 6, 4.5, 0.1, 1, 0.5); burst(pt, 0x6fbf4a, 2, 3, 0.14, 0.8, 0.6); return; }
  if (type === 'rock' || type === 'struct') { burst(pt, 0xffd48a, 7, 7, 0.07, 0.9, 0.35, 3.2); burst(pt, 0xb8b2a6, 3, 1.5, 0.3, -0.15, 0.6); return; }
  burst(pt, 0xffe2a8, 8, 7, 0.07, 0.9, 0.35, 3.2); burst(pt, 0xdddddd, 2, 1.2, 0.22, -0.1, 0.5);
}
// douilles éjectées (instances réutilisées) : rebondissent sur le sol puis s'effacent
const CASE_N = 28;
const caseIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.03, 0.09), new THREE.MeshBasicMaterial({ color: 0xffffff }), CASE_N);
caseIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); caseIM.frustumCulled = false; caseIM.setColorAt(0, new THREE.Color()); scene.add(caseIM);
const cases = []; for (let i = 0; i < CASE_N; i++) { cases.push({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), s: 1 }); caseIM.setMatrixAt(i, ZERO_M); }
let caseNext = 0;
function ejectCasing(muzzle, W) {
  if (!W || W.aoe || W.noCase) return;
  const c = cases[caseNext]; caseIM.setColorAt(caseNext, _c.set(W.pellets > 1 ? 0xd2392a : 0xe6b34a)); caseNext = (caseNext + 1) % CASE_N; caseIM.instanceColor.needsUpdate = true;
  const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
  c.life = 1.7; c.s = W.pellets > 1 ? 1.5 : 1; c.p.copy(muzzle).addScaledVector(_v1.set(rx, 0, rz), -0.15); c.p.y -= 0.12;
  c.v.set(rx * (2 + MR() * 1.4) + (MR() - 0.5), 2.6 + MR() * 1.6, rz * (2 + MR() * 1.4) + (MR() - 0.5)); c.r.set(MR() * 18, MR() * 18, MR() * 18);
}
function updateCasings(dt) {
  for (let i = 0; i < CASE_N; i++) {
    const c = cases[i]; if (c.life <= 0) continue;
    c.life -= dt; if (c.life <= 0) { caseIM.setMatrixAt(i, ZERO_M); continue; }
    c.v.y -= 18 * dt; c.p.addScaledVector(c.v, dt);
    const gy = terrainH(c.p.x, c.p.z) + 0.02;
    if (c.p.y < gy) { c.p.y = gy; if (c.v.y < -1) { if (c.v.y < -3 && MR() < 0.5) sfxAt('casing', c.p, 0.5); c.v.y *= -0.35; c.v.x *= 0.55; c.v.z *= 0.55; c.r.multiplyScalar(0.5); } else { c.v.set(0, 0, 0); c.r.set(0, 0, 0); } }
    dummy.position.copy(c.p); dummy.rotation.x += c.r.x * dt; dummy.rotation.y += c.r.y * dt; dummy.rotation.z += c.r.z * dt;
    const k = c.s * Math.min(1, c.life * 3.5); dummy.scale.set(k, k, k); dummy.updateMatrix(); caseIM.setMatrixAt(i, dummy.matrix);
  }
  caseIM.instanceMatrix.needsUpdate = true;
}
const _sunP = new THREE.Vector3();
// pilote le post-traitement et les petits effets d'ambiance du joueur, une fois par image (après la caméra)
function updateFeel(dt) {
  const F = outline.feel, on = SET.fx !== 0;
  const alive = player && player.alive && state === 'playing';
  FEEL.kickFov = Math.max(0, FEEL.kickFov - dt * (2 + FEEL.kickFov * 7));
  FEEL.landDip = Math.max(0, FEEL.landDip - dt * 1.6);
  FEEL.killPulse = Math.max(0, FEEL.killPulse - dt * 4);
  FEEL.hurtRoll *= Math.max(0, 1 - dt * 5);
  if (hurtFlash > FEEL.prevHurt + 0.15) FEEL.hurtRoll = (MR() < 0.5 ? -1 : 1) * 0.035;
  FEEL.prevHurt = hurtFlash;
  const lowHp = alive && player.hp < 35 ? (35 - player.hp) / 35 : 0;
  // flou de vitesse
  let bt = 0;
  if (alive && on) {
    if (player.mode === 'fall') bt = Math.min(0.5, Math.max(0, -player.vel.y - 12) / 90);
    else if (player.mode === 'glide') bt = 0.14 + Math.min(0.12, Math.abs(player.vel.z) * 0.002);
    else if (player.mode === 'drive' && player.vehicle) bt = Math.min(0.4, Math.abs(player.vehicle.speed) / 70);
    else if (player.mode === 'ground' && !scopeOn && !player.ads) bt = player.slideT > 0 ? 0.3 : player.sprint && player.grounded && Math.hypot(player.vel.x, player.vel.z) > 6 ? 0.16 : 0;
  }
  if (camUnderwater) bt = 0;
  FEEL.blur = lerp(FEEL.blur, bt, Math.min(1, dt * (bt > FEEL.blur ? 4 : 7)));
  F.blur = FEEL.blur;
  // aberration chromatique et flash de dégâts
  F.ca = on ? hurtFlash * 0.024 + FEEL.killPulse * 0.007 + (camUnderwater ? 0.002 : 0) : 0;
  F.flash = on ? hurtFlash * 0.14 : 0;
  // poussière de glissade
  if (alive && player.mode === 'ground' && player.slideT > 0 && player.grounded) {
    FEEL.slideDust -= dt; if (FEEL.slideDust <= 0) { FEEL.slideDust = 0.045; burst(_v1.set(player.pos.x, player.pos.y + 0.08, player.pos.z), stepSound(player) === 'step_snow' ? 0xf4f8ff : 0xd8c8a0, 3, 2.2, 0.16, -0.05, 0.55); }
  }
  updateCasings(dt);
  updateSoundscape(dt, alive, lowHp);
}
function updateSoundscape(dt, alive, lowHp) {
  SND.whizT = Math.max(0, SND.whizT - dt);
  SND.cave = !!(player && inGrotto(camera.position.x, camera.position.z) && camera.position.y < terrainH(camera.position.x, camera.position.z) + 1);
  // battements de cœur quand il reste peu de vie
  // vent : chute libre, planeur, véhicule rapide
  let w = 0;
  if (alive && !camUnderwater) {
    if (player.mode === 'fall') w = 0.35 + Math.min(0.65, Math.max(0, -player.vel.y - 10) / 50);
    else if (player.mode === 'glide') w = 0.3;
    else if (player.mode === 'drive' && player.vehicle) w = Math.min(0.5, Math.abs(player.vehicle.speed) / 60);
    else if (player.mode === 'bus') w = 0.15;
  }
  setWind(w);
  // mer : ressac quand on est près du rivage
  SND.oceanT -= dt;
  if (SND.oceanT <= 0) {
    SND.oceanT = 0.5; let o = 0;
    if (player && state === 'playing' && player.mode !== 'bus' && player.mode !== 'fall' && !SND.cave) {
      const px = camera.position.x, pz = camera.position.z; let wet = 0;
      for (let i = 0; i < 8; i++) { const a = i * 0.785; for (const r of [12, 30]) if (terrainH(px + Math.cos(a) * r, pz + Math.sin(a) * r) < -0.4) wet += r === 12 ? 1.4 : 0.6; }
      o = Math.min(1, wet / 8) * Math.max(0, 1 - Math.max(0, camera.position.y - 6) / 40);
    }
    SND.ocean = o;
  }
  setOcean(SND.ocean);
  // musique de fin de partie : 10 survivants ou moins, ou dernières zones
  if (alive && !SND.finalOn && !top1Pending) {
    const n = chars.filter((c) => c.alive && !c.hench).length;
    if (n <= 10 || storm.phase >= PHASES.length - 2) { SND.finalOn = true; playMusic('final'); }
  }
}
// application à la caméra (après lookAt) : ballant de course, inclinaison dans les virages, creux à l'atterrissage
function applyCamFeel(dt) {
  // balancement, roulis et choc d'atterrissage : gérés par le « corps de caméra » ; ici seulement le roulis quand on est touché
  const k = FX_CAM();
  if (!player.alive || state !== 'playing' || scopeOn || k <= 0) return;
  if (Math.abs(FEEL.hurtRoll) > 1e-4) camera.rotateZ(FEEL.hurtRoll * k);
}
function melee(ch, origin, dir) {
  ch.cool = 1 / WEAPONS.pickaxe.rate; ch.swing = 1;
  const hit = castRay(origin, dir, ch.isPlayer ? camDistNow + 3.2 : 2.8, ch);
  sfxAt('swing', ch.pos, 0.6);
  if (!hit) return true;
  if (ch.isPlayer && hit.point.distanceTo(ch.pos) > 3.6) return true;
  // sons d'impact différenciés : la signature (pitch, filtration) dépend du
  // matériau frappé et de l'intensité du coup (crit = plus haut, plus fort) ;
  // chaque coup varie légèrement (détune dans audio.js) pour ne jamais
  // sonner deux fois pareil.
  const pickSnd = (mat, cr, vol = 1) => sfxAt((cr ? 'crit' : 'pick') + mat, hit.point, vol * (0.92 + MR() * 0.16));
  if (hit.type === 'char') { damageChar(hit.char, 20, ch, false, 'Pioche'); if (ch.isPlayer) showHitmarker(false, false, 20); sfxAt('pick', hit.point, 1); }
  else if (hit.type === 'tree') { const cr = ch.isPlayer && weakCheck(hit, hit.tree); harvestTree(hit.tree, ch, cr, hit.point); burst(hit.point, 0x9c6a3a, 6, 4, 0.12); pickSnd('Wood', cr); }
  else if (hit.type === 'rock') { const cr = ch.isPlayer && weakCheck(hit, hit.rock); harvestRock(hit.rock, ch, cr, hit.point); burst(hit.point, 0x9aa3ad, 6, 4, 0.12); pickSnd('Stone', cr); }
  else if (hit.type === 'vehicleGlass') { damageVehicleGlass(hit.pane, 25, ch, hit.point); pickSnd('Metal', false, 0.5); }
  else if (hit.type === 'vehicle') { damageVehicle(hit.vehicle, 35, ch, hit.point); pickSnd('Metal', false, 0.8); }
  else if (hit.type === 'struct') {
    const c = hit.col;
    if (!c.indestructible) {
      const cr = ch.isPlayer && c.kind !== 'build' && weakCheck(hit, c);
      const gain = c.kind === 'build' ? 0 : cr ? 18 : 9;
      if (gain) { ch.mats[c.mat] = Math.min(999, ch.mats[c.mat] + gain); if (ch.isPlayer) matGain(c.mat, gain, hit.point); }
      damageStruct(c, c.kind === 'build' ? 60 : cr ? 110 : 55, ch); if (c.hp <= 0 || !c.alive) weakHide();
      burst(hit.point, 0xd0b080, 6, 4, 0.12);
      if (c.mat) pickSnd(c.mat[0].toUpperCase() + c.mat.slice(1), cr);
      else pickSnd('Stone', cr);
    } else { burst(hit.point, 0xd0b080, 6, 4, 0.12); pickSnd('Metal', false, 0.8); }
  } else { burst(hit.point, 0x9c8a5a, 4, 3, 0.1); sfxAt('pick', hit.point, 0.6); }
  // effet d'impact : onde de choc sur la surface, éclat, étincelles,
  // et une micro-secousse de caméra pour le joueur (le coup a du poids)
  pickImpactFX(hit.point, dir, hit.type);
  if (ch.isPlayer) shake = Math.max(shake, 0.22);
  return true;
}
function harvestTree(t, ch, crit, from) {
  if (!t.alive) return;
  const k = crit ? 2 : 1;
  t.hp -= 50 * k; ch.mats.wood = Math.min(999, ch.mats.wood + 14 * k); if (ch.isPlayer) matGain('wood', 14 * k, from || _v1.set(t.x, t.y + 1.5, t.z));
  if (t.hp <= 0 && ch.isPlayer) weakHide();
  t.shake = 0.25;
  if (t.hp <= 0) {
    t.alive = false; removeCollider(t.col);
    for (const im of t.ims) { im.setMatrixAt(t.i, ZERO_M); im.instanceMatrix.needsUpdate = true; }
    if (t.flora) flora.remove(t.flora);
    burst(_v1.set(t.x, t.y + 3, t.z), 0x4caf50, 22, 6, 0.4, 0.7, 1.2);
    sfxAt('break', _v1, 0.8);
    const ts = t.s || 1; // bûches et branchages
    spawnDebris(t.x, t.y + 1.6 * ts, t.z, 0.35 * ts, 1.5 * ts, 0.35 * ts, 0x6b4a2c, LOWQ ? 3 : 5, collapseImp, 2.5);
    spawnDebris(t.x, t.y + 3.5 * ts, t.z, 1.2 * ts, 0.8 * ts, 1.2 * ts, 0x3f8f3a, LOWQ ? 3 : 6, collapseImp, 4);
  }
}
function harvestRock(r, ch, crit, from) {
  if (!r.alive) return;
  const k = crit ? 2 : 1;
  r.hp -= 50 * k; ch.mats.stone = Math.min(999, ch.mats.stone + 12 * k); if (ch.isPlayer) matGain('stone', 12 * k, from || _v1.set(r.x, r.y + 0.8, r.z));
  if (r.hp <= 0 && ch.isPlayer) weakHide();
  if (r.hp <= 0) {
    r.alive = false; removeCollider(r.col); flora.remove(r.flora); rockIM.setMatrixAt(r.i, ZERO_M); rockIM.instanceMatrix.needsUpdate = true;
    burst(_v1.set(r.x, terrainH(r.x, r.z) + 1, r.z), 0x9aa3ad, 20, 6, 0.4, 1, 1.0); sfxAt('break', _v1, 0.8);
    spawnDebris(r.x, terrainH(r.x, r.z) + r.s * 0.5, r.z, r.s * 0.8, r.s * 0.45, r.s * 0.65, 0x8d949c, LOWQ ? 5 : 10, collapseImp, 4);
  }
}
function damageChar(t, dmg, attacker, head, wname, silent) {
  if (!t.alive) return false;
  if (t.downed) { // à terre : plus de bouclier, chaque balle entame la jauge de saignement
    if (attacker && attacker !== t && attacker.team !== undefined && attacker.team === t.team) return false;
    t.downHp -= dmg; t.lastHitBy = attacker; t.hurtT = 0.3;
    if (attacker && attacker.isPlayer && !silent) dmgNumber(_hk.copy(t.pos).add(_v2.set(0, 0.6, 0)), dmg, '');
    if (t.downHp <= 0) { kill(t, attacker || t.downBy, wname); return true; }
    return false;
  }
  if (t.isPlayer && top1Pending) return false; // top 1 scellé : plus rien ne peut te tuer pendant le ralenti
  if (attacker && attacker !== t && attacker.team !== undefined && attacker.team === t.team) return false;
  if (t.rollT > 0) dmg *= 0.5; // roulade : moitié des dégâts
  let shieldHit = t.shield > 0; const orig = dmg;
  if (attacker && attacker.isPlayer && !silent) dmgNumber(_hk.copy(t.pos).add(_v2.set(0, 1.6, 0)), orig, head ? 'head' : shieldHit ? 'shield' : '');
  shieldHit = false;
  if (t.shield > 0) { const s = Math.min(t.shield, dmg); t.shield -= s; dmg -= s; shieldHit = true; if (t.shield <= 0) { if (t.isPlayer || fx.near(t.pos, 80)) fx.shieldBreak(t.pos); if (t.isPlayer || (attacker && attacker.isPlayer)) sfx('shieldbreak', 0.6); if (t.isPlayer) uiShieldBreak(); } }
  t.hp -= dmg;
  t.lastHitBy = attacker; t.lastHead = !!head; t.hurtT = 0.3; t.hurtSide = MR() < 0.5 ? -1 : 1;
  if (t.isPlayer) { hurtFlash = 0.6; shake = Math.max(shake, Math.min(0.5, 0.12 + orig * 0.008)); sfx('hurt', 0.7); if (attacker) { hurtDir = Math.atan2(attacker.pos.x - t.pos.x, attacker.pos.z - t.pos.z); hurtDirT = 1.3; } if (t.disguise) setDisguise(t, false, true); }
  else onBotDamaged(t, attacker);
  if (t.hp <= 0) { if (canGoDown(t)) { goDown(t, attacker); return true; } kill(t, attacker, wname); return true; }
  return false;
}
// =====================================================================
// À TERRE & RÉANIMATION (Duo / Escouade) : un perso qui tombe à 0 PV alors
// qu'un coéquipier tient encore debout rampe au sol au lieu de mourir. Sa
// jauge de saignement (100) fond toute seule ; un coéquipier qui reste 5 s à
// côté de lui le relève avec 30 PV. Quand plus personne n'est debout dans
// l'équipe, tous les joueurs à terre sont éliminés d'un coup.
// =====================================================================
const REVIVE_T = 5, BLEED = 4.5, DOWN_HP = 100;
const isUp = (c) => c.alive && !c.downed;
function teamHasUpright(team, except) { for (const c of chars) if (c !== except && c.team === team && !c.hench && isUp(c) && c.mode !== 'bus') return true; return false; }
function canGoDown(t) {
  return TEAM_SIZE > 1 && !t.hench && !t.boss && !t.downed && (t.mode === 'ground' || t.mode === 'drive') && !matchOver && teamHasUpright(t.team, t);
}
function goDown(t, attacker) {
  if (t.vehicle) exitVehicle(t);
  t.downed = true; t.hp = 0; t.shield = 0; t.downHp = DOWN_HP; t.downBy = attacker && attacker !== t ? attacker : null;
  t.using = null; t.reloading = 0; t.emoting = null; t.reviveBy = null; t.reviveT = 0; t.crouchToggle = false; t.slideT = 0;
  if (t.disguise) setDisguise(t, false, true);
  burst(_v1.copy(t.pos).add(_v2.set(0, 0.8, 0)), 0xff8a3d, 16, 4, 0.2, 0.3, 0.8);
  if (t.isPlayer) {
    setBuildModeOff(); cancelEdit(); mouse.l = mouse.r = false;
    showCenter('À TERRE', `Rampe vers ton équipe · ${REVIVE_T} s de réanimation`, 2.4); sfx('hurt', 1);
  } else if (attacker && attacker.isPlayer) {
    sfx('elim', 0.45); showCenter(`${t.name} à terre`, 'Achève-le avant que son équipe le relève', 1.6); addXP('Mise à terre', 75);
  } else if (t.team === player.team) addKillFeedText(`<b>${t.name}</b> <span class="w">est à terre</span>`);
  // les ennemis proches qui le voient vont l'achever
}
function reviveChar(t, by) {
  t.downed = false; t.hp = 30; t.shield = 0; t.downHp = 0; t.reviveT = 0; t.reviveBy = null; t.downBy = null; t.hurtT = 0;
  if (by && by.reviving === t) by.reviving = null;
  burst(_v1.copy(t.pos).add(_v2.set(0, 1, 0)), 0x5fe35f, 26, 5, 0.2, 0.4, 1);
  if (t.isPlayer) { showCenter('RÉANIMÉ', `${by ? by.name : 'Ton équipe'} t'a relevé`, 1.8); sfx('heal', 0.9); }
  else if (by && by.isPlayer) { showCenter('COÉQUIPIER RÉANIMÉ', t.name, 1.6); sfx('heal', 0.8); addXP('Réanimation', 150); stats.revives = (stats.revives || 0) + 1; }
  else if (t.team === player.team) addKillFeedText(`<b>${by ? by.name : ''}</b> <span class="w">a relevé</span> <b>${t.name}</b>`);
}
// progression d'une réanimation : appelée chaque frame par le réanimateur
function reviveStep(by, t, dt) {
  if (!t || !t.alive || !t.downed || !isUp(by) || by.mode !== 'ground' || Math.hypot(t.pos.x - by.pos.x, t.pos.z - by.pos.z) > 2.8 || Math.abs(t.pos.y - by.pos.y) > 2) { if (t && t.reviveBy === by) { t.reviveBy = null; t.reviveT = 0; } by.reviving = null; return false; }
  if (t.reviveBy && t.reviveBy !== by && t.reviveBy.reviving === t) return false; // déjà pris en charge
  t.reviveBy = by; t.reviveT += dt; by.reviving = t;
  if (t.reviveT >= REVIVE_T) reviveChar(t, by);
  return true;
}
function updateDowned(ch, dt) {
  if (!ch.downed || !ch.alive) return;
  if (!ch.reviveBy) ch.downHp -= BLEED * dt; // la réanimation suspend le saignement
  else if (ch.reviveBy.reviving !== ch) { ch.reviveBy = null; ch.reviveT = 0; }
  if (ch.downHp <= 0) kill(ch, ch.downBy, 'saignement');
}
// élimination à la dernière ligne : si plus personne n'est debout, les blessés tombent avec
function wipeDowned(team, attacker) {
  if (TEAM_SIZE <= 1 || teamHasUpright(team)) return;
  for (const c of chars) if (c.alive && c.downed && c.team === team) kill(c, c.downBy || attacker, 'équipe éliminée');
}
// siphon : chaque élimination rend 50 (PV d'abord, puis bouclier)
function siphon(ch) {
  if (!ch || !isUp(ch) || ch.hench) return;
  let n = 50; const h = Math.min(n, 100 - ch.hp); ch.hp += h; n -= h; ch.shield = Math.min(100, ch.shield + n);
  if (ch.isPlayer) { const el = document.getElementById('siphonPop'); if (el) { el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); } }
}
let hurtFlash = 0, hurtDir = 0, hurtDirT = 0, spectateTarget = null;
const milestones = {};
function setBuildModeOff() { buildMode = false; for (const k in ghosts) ghosts[k].visible = false; updateBuildBar(); }
function kill(t, attacker, wname) {
  if (!t.alive) return;
  const wasDowned = t.downed;
  t.alive = false; t.hp = 0; t.downed = false; t.downHp = 0;
  if (t.reviving) { t.reviving.reviveBy = null; t.reviving.reviveT = 0; t.reviving = null; }
  if (attacker && attacker !== t && !t.hench && attacker.team !== t.team) siphon(attacker);
  const alive = chars.filter((c) => c.alive && !c.hench).length;
  // les hommes de main ne comptent pas dans les éliminations ni le classement
  if (attacker && attacker !== t && !t.hench) attacker.kills++;
  if (attacker && attacker.isPlayer && t !== attacker && !t.hench) stats.elims = (stats.elims || 0) + 1;
  addKillFeed(attacker, t, wname);
  if (t.isPlayer || fx.near(t.pos, 160)) fx.elim(t.pos, t.hench ? 0xffb02e : 0x7fe0ff);
  play.onKill(t, attacker, t.lastHead, attacker ? attacker.pos.distanceTo(t.pos) : 0);
  t.dieT = 0.6; t.climb = t.zip = null; t.rollT = 0;
  // drops
  for (let i = 1; i < 6; i++) { const it = t.slots[i]; if (it) spawnLoot(it, t.pos.x, t.pos.y + 0.5, t.pos.z); }
  for (const m of MAT_ORDER) if (t.mats[m] > 0) spawnLoot({ kind: 'mats', mat: m, amount: Math.min(t.mats[m], 100) }, t.pos.x, t.pos.y + 0.5, t.pos.z);
  for (const a in t.ammo) if (t.ammo[a] > 0) spawnLoot({ kind: 'ammo', type: a, amount: t.ammo[a] }, t.pos.x, t.pos.y + 0.5, t.pos.z);
  if (!t.isPlayer) { const w = t.slots.find((s, i) => i > 0 && s && s.kind === 'weapon'); if (w) spawnLoot(ammoFor(w.id), t.pos.x, t.pos.y + 0.5, t.pos.z); }
  // un boss lâche sa carte d'accès au coffre-fort de son POI
  if (t.boss && t.bossPoi) {
    spawnLoot({ kind: 'keycard', poi: t.bossPoi.key }, t.pos.x, t.pos.y + 0.6, t.pos.z);
    if (attacker && attacker.isPlayer) {
      addXP('Boss éliminé', 500);
      showCenter(`${t.name.toUpperCase()} ÉLIMINÉ`, 'Arme mythique + carte d\'accès au coffre-fort', 2.6);
    }
  } else if (t.hench && attacker && attacker.isPlayer) {
    addXP('Ombre éliminée', 60);
  }
  t.slots = [t.slots[0], null, null, null, null, null];
  if (attacker && attacker.isPlayer && t !== attacker && !t.hench) { sfx('elim', 0.7); showElimCard(t, wname, alive); addXP('Élimination', 250); }
  if (player.alive && !t.isPlayer) for (const [n, x] of [[25, 150], [10, 350], [5, 600]]) if (alive <= n && !milestones[n]) { milestones[n] = true; addXP('Top ' + n, x); }
  if (t.vehicle) { t.vehicle.driver = null; t.vehicle = null; updateVehicleHUD(); }
  const teams = aliveTeams();
  if (t.isPlayer) {
    elimBy = attacker && attacker !== t ? attacker.name : wname && wname !== 'tempête' ? { chute: 'une chute', 'météorite': 'une météorite', 'Baril explosif': 'un baril explosif' }[wname] || wname : 'la tempête'; setBuildModeOff(); cancelEdit();
    const mateAlive = mates.find((m) => m.alive);
    placement = teams.has(0) ? 0 : teams.size + 1;
    spectateTarget = mateAlive || (attacker && attacker !== t && attacker.alive ? attacker : null);
    if (!mateAlive) { finalizeXP(); playMusic('defeat'); setWind(0); setTimeout(() => endGame(false), spectateTarget ? 4200 : 1800); }
    else showCenter('ÉLIMINÉ', `Tu regardes ${mateAlive.name} — ton équipe est encore en jeu`, 3);
  } else {
    if (t.hench && teams.size === 1 && teams.has(0)) { /* les hommes de main ne déclenchent pas la victoire */ }
    else if (teams.size === 1 && teams.has(0)) { if (player.alive) beginTop1(); else { wonMatch = true; finalizeXP(); setTimeout(() => endGame(true), 1500); } }
    else if (!teams.has(0) && !player.alive && state === 'playing' && !xpFinal) { placement = teams.size + 1; finalizeXP(); setTimeout(() => endGame(false), 2500); }
    if (!player.alive && spectateTarget === t) spectateTarget = mates.find((m) => m.alive) || (attacker && attacker.alive ? attacker : null);
  }
  leaderboard.push({ name: t.name, kills: t.kills, team: t.team, place: t.hench ? null : (teams.has(t.team) ? null : teams.size + 1), by: attacker && attacker !== t ? attacker.name : 'Tempête' });
  if (!t.hench && !wasDowned) wipeDowned(t.team, attacker);
}
function addKillFeedText(html) {
  const kf = document.getElementById('killfeed');
  const d = document.createElement('div'); d.className = 'kf mine'; d.innerHTML = html; kf.prepend(d);
  while (kf.children.length > 6) kf.lastChild.remove();
  setTimeout(() => { d.style.opacity = '0'; setTimeout(() => d.remove(), 700); }, 5000);
}
function addKillFeed(a, t, w) {
  const kf = document.getElementById('killfeed');
  const d = document.createElement('div'); d.className = 'kf' + ((a && a.isPlayer) || (t && t.isPlayer) ? ' mine' : '');
  const nm = (c) => `<b class="${c && c.isPlayer ? 'me' : ''}">${c ? c.name : ''}</b>`;
  d.innerHTML = a && a !== t ? `${nm(a)} <i class="kf-ico" title="a éliminé">${SKULL_SVG}</i> ${nm(t)} ${w ? `<span class="w">${w}</span>` : ''}` : `<i class="kf-ico storm">${SKULL_SVG}</i> ${nm(t)} <span class="w">${w === 'chute' ? 'a fait une chute mortelle' : w === 'météorite' ? 'a été frappé par une météorite' : w === 'Baril explosif' ? 'a sauté sur un baril' : 'a succombé à la tempête'}</span>`;
  kf.prepend(d);
  while (kf.children.length > 6) kf.lastChild.remove();
  setTimeout(() => { d.style.opacity = '0'; setTimeout(() => d.remove(), 700); }, 6000);
}
let hmT = 0;
function showHitmarker(head, kill, shield) {
  const h = document.getElementById('hitmarker'); h.className = head ? 'head' : shield ? 'shield' : ''; if (kill) h.className += ' kill';
  h.style.opacity = 1; hmT = 0.15; if (kill) { FEEL.hitStop = 0.07; FEEL.killPulse = 1; } else if (head) FEEL.killPulse = Math.max(FEEL.killPulse, 0.4); sfx(head ? 'head' : shield ? 'shieldhit' : 'hit', 0.6); if (shield && head) sfx('shieldhit', 0.4);
}

// =====================================================================
// Bots
// =====================================================================
const bots = [];
function onBotDamaged(b, attacker) {
  if (!attacker || attacker === b) return;
  if (b.hench) { alertHenchmen(b.henchPoi, attacker); return; } // pas de construction, juste l'alerte
  if (!b.target || !b.target.alive || MR() < 0.5) { b.target = attacker; b.react = 0.15; }
  b.hitT = 1.4; // pris pour cible : esquive plus vive pendant 1,4 s
  // Les bots construisent peu : cooldown très long, faible probabilité, et une pièce à la fois.
  if (b.mode === 'ground' && b.grounded && b.buildCd <= 0 && !(b.buildQ && b.buildQ.length) && MR() < 0.06 + b.skill * 0.06 * DIFF.aim) {
    b.buildCd = rand(14, 26) / DIFF.aim;
    const mat = botMat(b, 40);
    if (!mat) return;
    const yaw = Math.atan2(-(attacker.pos.x - b.pos.x), -(attacker.pos.z - b.pos.z));
    const fake = { pos: b.pos, yaw };
    if (b.hp + b.shield < 60 && MR() < 0.35) botBox(b, mat, attacker); // box complète seulement en grand danger
    else {
      const t = computeTarget(fake, 'wall', 0); queueBuild(b, 'wall', t.cx, t.cz, t.y, t.d, mat);
      if (MR() < 0.15) { b.rampRush = rand(1.5, 2.5); }
    }
  }
}
function botMat(b, need) { for (const m of ['wood', 'stone', 'metal']) if (b.mats[m] >= need) return m; return null; }
function queueBuild(b, type, cx, cz, y, d, mat) { (b.buildQ || (b.buildQ = [])).push({ type, cx, cz, y, d, mat }); }
// Pose une pièce de la file toutes les ~0.6 s (comme un joueur qui appuie sur la touche), jamais tout d'un coup.
function botBuildQueue(b, dt) {
  if (!b.buildQ || !b.buildQ.length) return;
  b.qCd = (b.qCd || 0) - dt;
  if (b.qCd > 0) return;
  const q = b.buildQ.shift();
  placeBuild(b, q.type, q.cx, q.cz, q.y, q.d, q.mat);
  b.qCd = rand(0.5, 0.8) / Math.max(0.6, DIFF.aim);
}
function botBox(b, mat, attacker) {
  const cx = Math.floor(b.pos.x / CELL), cz = Math.floor(b.pos.z / CELL), y = buildBaseY(b.pos);
  // Mur face à l'attaquant en premier, puis les autres côtés.
  let first = 0;
  if (attacker) { const dx = attacker.pos.x - b.pos.x, dz = attacker.pos.z - b.pos.z; first = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 3 : 1) : (dz > 0 ? 2 : 0); }
  let n = 0;
  for (let k = 0; k < 4; k++) { const d = (first + k) % 4; const [wx, wz, wd] = normWall(cx, cz, d); if (!builds.has(buildKey('wall', wx, wz, y, wd))) { queueBuild(b, 'wall', cx, cz, y, d, mat); n++; } }
  if (MR() < 0.4) { queueBuild(b, 'cone', cx, cz, y + CELL, 0, mat); n++; }
  b.boxedT = 1e3; b.boxCell = cx * 1000 + cz; b.boxY = y; b.boxFace = first;
  b.editT = rand(0.4, 0.9); b.editStage = 0; b.boxFor = attacker || null;
}
// Édition par les bots : fenêtre pour tirer, puis porte pour sortir.
function botEditWall(b, d, mask) {
  const [wx, wz, wd] = normWall(Math.floor(b.pos.x / CELL), Math.floor(b.pos.z / CELL), d);
  const col = builds.get(buildKey('wall', wx, wz, b.boxY, wd));
  if (!col || !col.alive) return false;
  if (editing && editing.col === col) return false;
  applyEdit(col, mask); sfxAt('editok', col.mesh.position, 0.5); return true;
}
function botBoxEdit(b, dt) {
  if (!(b.boxedT > 0) || b.boxY === undefined) return;
  if (b.buildQ && b.buildQ.length) return; // la box n'est pas finie
  b.editT -= dt;
  if (b.editT > 0) return;
  const face = b.boxFace || 0;
  if (b.editStage === 0) {
    b.editStage = 1; b.editT = rand(1.8, 3.2);
    if ((b.target && b.target.alive) || (b.boxFor && b.boxFor.alive)) { botEditWall(b, face, 0x10); return; } // fenêtre au niveau des yeux
  }
  if (b.editStage === 1) {
    // Sortie : porte dans le mur face à l'ennemi (ou celui de la fenêtre).
    b.editStage = 2; botEditWall(b, face, 0x12); b.boxedT = 0.5; b.boxFor = null;
  }
}
function botRampStep(b, dt) {
  // une rampe à la fois, lentement
  b.rampRush -= dt; b.rampCd = (b.rampCd || 0) - dt;
  if (b.rampCd > 0 || !b.grounded) return;
  const mat = botMat(b, 20); if (!mat) { b.rampRush = 0; return; }
  b.rampCd = rand(0.9, 1.3) / Math.max(0.6, DIFF.aim);
  const fwd = { pos: b.pos, yaw: b.yaw };
  const r = computeTarget(fwd, 'ramp', 0); placeBuild(b, 'ramp', r.cx, r.cz, r.y, r.d, mat);
}
function randomLandPoint(cx, cz, r) {
  for (let k = 0; k < 30; k++) {
    const a = MR() * 6.283, d = Math.sqrt(MR()) * r;
    const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    if (Math.hypot(x / OVAL_X, z / OVAL_Z) < ISLAND_R && terrainH(x, z) > 1.8 && !riverNear(x, z, 2)) return new THREE.Vector3(x, 0, z);
  }
  return new THREE.Vector3(cx * 0.5, 0, cz * 0.5);
}
function canSee(a, b) {
  _o.copy(a.pos); _o.y += 1.6;
  _v3.copy(b.pos); _v3.y += 1.2;
  const dist = _o.distanceTo(_v3);
  if (play.smokes.length && play.blocked(_o, _v3)) return false;
  _dir.subVectors(_v3, _o).normalize();
  const h = castRay(_o, _dir, dist + 1, a);
  return h && h.type === 'char' && h.char === b;
}
// =====================================================================
// ÉVITEMENT DES MURS : plus aucun bot ne doit rester bloqué contre un mur.
// pathClear() reprend EXACTEMENT les règles horizontales de physics()
// (CH_R, CH_H, STEP) pour des points situés devant le personnage : un collider
// n'est un mur que s'il dépasse le pas (maxY > pieds + STEP) tout en restant
// sous la tête (minY < pieds + CH_H) — marches et rampes ne comptent donc pas.
// steerWalls() dévie le wish vers la première direction libre (alternance
// gauche/droite, angles croissants) et GARDE cette déviation tant que la voie
// directe reste bloquée : le bot longe le mur au lieu d'osciller, et reprend
// son cap dès que la voie est dégagée.
// =====================================================================
const tmpNavCols = [];
function pathClear(ch, nx, nz) {
  const cx = ch.pos.x + nx * 1.2, cz = ch.pos.z + nz * 1.2;
  queryCols(cx, cz, 2.0, tmpNavCols);
  for (const c of tmpNavCols) {
    if (c.type !== 'box' || !c.alive || c.passable) continue;
    if (ch.pos.y + CH_H <= c.minY || ch.pos.y + STEP >= c.maxY) continue; // même test que physics()
    for (const dist of [0.7, 1.7]) {
      const px = ch.pos.x + nx * dist, pz = ch.pos.z + nz * dist;
      const qx = clamp(px, c.minX, c.maxX), qz = clamp(pz, c.minZ, c.maxZ);
      if ((px - qx) * (px - qx) + (pz - qz) * (pz - qz) < (CH_R + 0.1) * (CH_R + 0.1)) return false;
    }
  }
  return true;
}
function steerWalls(ch, wish) {
  const d = Math.hypot(wish.x, wish.z);
  if (d < 1e-4) return;
  const nx = wish.x / d, nz = wish.z / d;
  if (pathClear(ch, nx, nz)) { ch.avoidX = 0; return; } // voie directe dégagée
  if (ch.avoidX) { // déviation en cours encore praticable : on la garde (pas d'oscillation)
    const l = Math.hypot(ch.avoidX, ch.avoidZ);
    if (l > 1e-4 && pathClear(ch, ch.avoidX / l, ch.avoidZ / l)) { wish.set(ch.avoidX, 0, ch.avoidZ); return; }
  }
  for (const a of [0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.2, -2.2, 2.8, -2.8]) {
    const rx = nx * Math.cos(a) - nz * Math.sin(a), rz = nx * Math.sin(a) + nz * Math.cos(a);
    if (pathClear(ch, rx, rz)) { ch.avoidX = rx; ch.avoidZ = rz; wish.set(rx, 0, rz); return; }
  }
  ch.avoidX = 0; // cerné de toutes parts : le débloquage existant (saut/rampe/nouveau cap) prend le relais
}
// bot à terre : il rampe vers le coéquipier debout le plus proche, en s'éloignant de son agresseur
function botDownedThink(b, dt) {
  let best = null, bd = 1e9;
  for (const c of chars) { if (c === b || c.team !== b.team || !isUp(c) || c.hench) continue; const d = Math.hypot(c.pos.x - b.pos.x, c.pos.z - b.pos.z); if (d < bd) { bd = d; best = c; } }
  const wish = _bw.set(0, 0, 0);
  if (best && bd > 1.6 && !b.reviveBy) { wish.set(best.pos.x - b.pos.x, 0, best.pos.z - b.pos.z).normalize(); b.yaw = lerpAngle(b.yaw, Math.atan2(-wish.x, -wish.z), Math.min(1, dt * 4)); }
  const sp = RUN * 0.28;
  b.vel.x = lerp(b.vel.x, wish.x * sp, Math.min(1, 10 * dt)); b.vel.z = lerp(b.vel.z, wish.z * sp, Math.min(1, 10 * dt));
}
// coéquipier à terre à secourir : le plus proche à moins de 80 m
function downedMateFor(b) {
  let best = null, bd = 80;
  for (const c of chars) { if (c === b || !c.alive || !c.downed || c.team !== b.team) continue; if (c.reviveBy && c.reviveBy !== b) continue; const d = Math.hypot(c.pos.x - b.pos.x, c.pos.z - b.pos.z); if (d < bd) { bd = d; best = c; } }
  return best;
}
function botThink(b, dt) {
  if (b.downed) { b.target = null; b.reviving = null; botDownedThink(b, dt); return; }
  b.think -= dt; b.buildCd -= dt; b.react -= dt;
  if (b.think <= 0) {
    b.think = rand(0.3, 0.6);
    // target acquisition
    if (!b.target || !b.target.alive || b.target.pos.distanceTo(b.pos) > 90 || (b.lostT > 3 && !(b.boxedT > 0))) {
      b.target = null; b.lostT = 0;
      // check the 3 nearest enemies in range for line of sight (allocation-free)
      let c1 = null, c2 = null, c3 = null, d1 = 1e9, d2 = 1e9, d3 = 1e9;
      const maxD = b.armed ? 70 : 7;
      for (const c of chars) {
        if (c === b || !c.alive || c.mode === 'bus' || c.team === b.team) continue;
        const d = c.pos.distanceTo(b.pos);
        if (d > maxD) continue;
        if (d < d1) { c3 = c2; d3 = d2; c2 = c1; d2 = d1; c1 = c; d1 = d; } else if (d < d2) { c3 = c2; d3 = d2; c2 = c; d2 = d; } else if (d < d3) { c3 = c; d3 = d; }
      }
      const best = c1 && canSee(b, c1) ? c1 : c2 && canSee(b, c2) ? c2 : c3 && canSee(b, c3) ? c3 : null;
      if (best) { b.target = best; b.react = rand(0.8, 1.6) * DIFF.react * THR.react; }
      // ennemi signalé par le joueur : les coéquipiers le prennent pour cible
      if (b.mate && ping.on && ping.kind === 'enemy' && ping.target.alive && ping.target.pos.distanceTo(b.pos) < 90 && b.target !== ping.target) { b.target = ping.target; b.react = rand(0.3, 0.6) * DIFF.react; }
    } else {
      b.seeing = canSee(b, b.target);
      if (!b.seeing) b.lostT += 0.45; else b.lostT = 0;
    }
    // secours : un coéquipier à terre passe avant le butin et la balade
    b.reviveGoal = TEAM_SIZE > 1 && !b.hench ? downedMateFor(b) : null;
    // waypoint selection
    const outside = Math.hypot(b.pos.x - storm.cx, b.pos.z - storm.cz) > storm.r - 6;
    const outNext = Math.hypot(b.pos.x - storm.nx, b.pos.z - storm.nz) > storm.nr - 4;
    if (storm.phase >= 0 && (outside || (outNext && b.wpKind !== 'storm'))) {
      b.wp = randomLandPoint(storm.nx, storm.nz, Math.max(4, storm.nr * 0.6)); b.wpKind = 'storm';
    } else if (b.reviveGoal) {
      b.wp = b.reviveGoal.pos; b.wpKind = 'revive';
    } else if (b.mate && !b.target && mateGoal() && Math.hypot(mateGoal().x - b.pos.x, mateGoal().z - b.pos.z) > 6) {
      const g = mateGoal(); b.wp = randomLandPoint(g.x, g.z, 3); b.wpKind = 'ping';
    } else if (b.lootGoal && b.lootGoal.valid()) {
      b.wp = b.lootGoal.pos; b.wpKind = 'loot';
    } else if (b.mate && player.alive && player.mode !== 'bus' && Math.hypot(player.pos.x - b.pos.x, player.pos.z - b.pos.z) > 10) {
      b.wp = randomLandPoint(player.pos.x, player.pos.z, 5); b.wpKind = 'follow';
    } else if (!b.wp || Math.hypot(b.wp.x - b.pos.x, b.wp.z - b.pos.z) < 3) {
      b.wp = randomLandPoint(storm.phase >= 0 ? storm.nx : b.pos.x, storm.phase >= 0 ? storm.nz : b.pos.z, storm.phase >= 0 ? Math.max(5, storm.nr * 0.8) : 40); b.wpKind = 'roam';
    }
    // pick weapon by distance
    if (b.target) {
      const d = b.target.pos.distanceTo(b.pos);
      let want = d < 12 ? 'shotgun' : d < 30 ? 'smg' : d > 55 ? 'sniper' : 'ar';
      let idx = b.slots.findIndex((s) => s && s.id === want);
      if (idx < 0) idx = b.slots.findIndex((s, i) => i > 0 && s && s.kind === 'weapon');
      if (idx > 0 && idx !== b.cur) { b.cur = idx; b.cool = 0.3; }
    }
    if (b.shield < 50 && !b.target && b.heals > 0 && b.mode === 'ground') { b.heals--; b.shield = Math.min(100, b.shield + 50); }
    if (!b.target) { if (b.mats.wood < 120) b.mats.wood += 4; autoPickups(b); botPickGoal(b); }
  }
  // movement
  const wish = _bw.set(0, 0, 0);
  let speed = RUN * 0.92;
  if (b.boxedT > 0) {
    b.boxedT -= dt;
    if (b.boxedT > 0 && b.heals > 0 && b.shield < 100 && !b.healing) { b.healing = 2.5; }
  }
  // le soin coule aussi hors de la caisse (repli tactique)
  if (b.healing > 0) { b.healing -= dt; if (b.healing <= 0) { b.healing = 0; if (b.heals > 0) { b.heals--; b.shield = Math.min(100, b.shield + 50); } } }
  if (b.hitT > 0) b.hitT = Math.max(0, b.hitT - dt);
  botBuildQueue(b, dt); botBoxEdit(b, dt);
  const rg = b.reviveGoal;
  if (rg && (!rg.alive || !rg.downed)) b.reviveGoal = null;
  else if (rg && (!b.target || b.seeing === false || Math.hypot(rg.pos.x - b.pos.x, rg.pos.z - b.pos.z) < 3)) {
    const dx = rg.pos.x - b.pos.x, dz = rg.pos.z - b.pos.z, d = Math.hypot(dx, dz);
    b.yaw = lerpAngle(b.yaw, Math.atan2(-dx, -dz), Math.min(1, dt * 6));
    if (d > 1.7) { wish.set(dx / d, 0, dz / d); steerWalls(b, wish); }
    else if (!reviveStep(b, rg, dt)) b.reviveGoal = null;
    b.vel.x = lerp(b.vel.x, wish.x * speed, Math.min(1, 12 * dt)); b.vel.z = lerp(b.vel.z, wish.z * speed, Math.min(1, 12 * dt));
    return;
  }
  if (b.reviving) { if (b.reviving.reviveBy === b) { b.reviving.reviveBy = null; b.reviving.reviveT = 0; } b.reviving = null; }
  if (b.rampRush > 0 && b.target && b.target.alive) { botRampStep(b, dt); }
  else if (b.target && b.target.alive && b.mode === 'ground' && b.buildCd <= 0 && b.target.pos.y > b.pos.y + 3 && b.target.pos.distanceTo(b.pos) < 40 && MR() < dt * 0.25 * DIFF.aim) { b.rampRush = rand(1.5, 3); b.buildCd = rand(8, 14); }
  if (b.target && b.target.alive && b.seeing !== false) {
    const tp = b.target.pos;
    const dx = tp.x - b.pos.x, dz = tp.z - b.pos.z, d = Math.hypot(dx, dz);
    b.yaw = lerpAngle(b.yaw, Math.atan2(-dx, -dz), Math.min(1, dt * 8));
    const W = weaponOf(b);
    const pref = !W || W.melee ? 2 : W === WEAPONS.shotgun ? 6 : W === WEAPONS.sniper ? 50 : W === WEAPONS.smg ? 14 : 24;
    const nx = dx / (d || 1), nz = dz / (d || 1);
    let approach = d > pref + 4 ? 1 : d < pref - 3 ? -0.7 : 0;
    // repli tactique : blessé, on garde ses distances et on se soigne au lieu de charger
    if (b.hp + b.shield < 45) {
      approach = d < 30 ? -1 : 0;
      if (b.mode === 'ground' && !b.healing && b.heals > 0) b.healing = 2.5;
    }
    if (b.rampRush > 0) approach = 1;
    if (b.boxedT > 0) approach = 0;
    b.strafeT -= dt; if (b.strafeT <= 0) { b.strafe = MR() < 0.5 ? -1 : 1; b.strafeT = rand(0.5, 1.6); }
    const strafeK = b.rampRush > 0 || b.boxedT > 0 ? 0 : 0.8;
    wish.set(nx * approach - nz * b.strafe * strafeK, 0, nz * approach + nx * b.strafe * strafeK);
    // esquive : sous le feu, on saute et on strafe plus souvent
    if (b.grounded && MR() < dt * (b.hitT > 0 ? 2.2 : 0.6)) b.vel.y = JUMP_V;
    if (b.hitT > 0 && b.grounded && b.skill * DIFF.aim > 0.4 && MR() < dt * 0.55) play.dodge(b, -nz * b.strafe, nx * b.strafe);
    if (b.react <= 0) play.botThrow(b, b.target, dt);
    // aim & shoot
    if (b.react <= 0 && W) {
      b.burst -= dt;
      if (b.burst < -rand(1.2, 2.4) * DIFF.react * THR.react) b.burst = rand(0.5, 1.1);
      if (b.burst > 0 || W.melee) {
        _o.copy(b.pos); _o.y += 1.55;
        _v3.copy(tp); _v3.y += b.target.downed ? rand(0.15, 0.5) : rand(0.9, 1.7);
        const dist = _o.distanceTo(_v3);
        // tir prédictif : on mène la cible mobile comme un vrai joueur
        _v3.addScaledVector(b.target.vel, Math.min(0.7, dist / 110));
        _v2.subVectors(_v3, _o).normalize();
        const err = (0.05 + dist * 0.0009) / (b.skill * DIFF.aim * THR.aim) + (b.target.vel.lengthSq() > 9 ? 0.03 : 0) + (b.target.crouch ? 0.01 : 0);
        _v2.x += (MR() - 0.5) * err * 2; _v2.y += (MR() - 0.5) * err * 2; _v2.z += (MR() - 0.5) * err * 2; _v2.normalize();
        if (W.melee) { if (dist < 2.8) fire(b, _o, _v2, false); }
        else if (dist < W.range) fire(b, _o, _v2, false);
      }
    }
    if (b.reloading <= 0 && b.item && b.item.kind === 'weapon' && b.item.mag === 0) startReload(b);
  } else if (b.wp && !(b.boxedT > 0)) {
    const dx = b.wp.x - b.pos.x, dz = b.wp.z - b.pos.z, d = Math.hypot(dx, dz);
    if (d > 0.5) { wish.set(dx / d, 0, dz / d); b.yaw = lerpAngle(b.yaw, Math.atan2(-dx, -dz), Math.min(1, dt * 5)); }
  }
  // stuck handling
  b.stuckT += dt;
  if (b.stuckT > 1) {
    const moved = Math.hypot(b.pos.x - b.lastP.x, b.pos.z - b.lastP.z);
    if (moved < 1.2 && wish.lengthSq() > 0.1) {
      b.stuckN++;
      if (b.grounded) b.vel.y = JUMP_V;
      if (b.stuckN > 2 && b.mats.wood >= 10 && b.grounded) {
        // ramp over obstacle
        const r = computeTarget(b, 'ramp', 0); placeBuild(b, 'ramp', r.cx, r.cz, r.y, r.d, 'wood');
      }
      if (b.stuckN > 4) { b.wp = randomLandPoint(b.pos.x, b.pos.z, 30); b.stuckN = 0; }
    } else b.stuckN = 0;
    b.lastP.copy(b.pos); b.stuckT = 0;
  }
  if (b.inWater) speed *= 0.55; else if (b.wadeD) speed *= 1 - 0.42 * b.wadeD / SWIM_DEPTH;
  keepApart(b, wish, 2.2);
  // évitement des murs : appliqué après toutes les décisions de mouvement
  // (poursuite, strafe, waypoint) pour que le bot longe les obstacles
  if (wish.lengthSq() > 0.01) steerWalls(b, wish);
  if (b.rollT > 0) { const sp = RUN * (0.7 + 1.1 * b.rollT / DODGE_T); b.vel.x = b.rollDir.x * sp; b.vel.z = b.rollDir.z * sp; return; }
  speed *= play.runK;
  const acc = b.flyT > 0 ? 0.5 : b.grounded ? 12 : 3;
  b.vel.x = lerp(b.vel.x, wish.x * speed, Math.min(1, acc * dt));
  b.vel.z = lerp(b.vel.z, wish.z * speed, Math.min(1, acc * dt));
}
// ESPACE PERSONNEL : un PNJ ne se colle pas à un autre. Les voisins à moins de
// r mètres (même niveau) le repoussent doucement ; immobile, il se décale juste
// assez pour libérer la place. Coéquipiers et Ombres d'un même POI compris.
function keepApart(ch, wish, r) {
  let px = 0, pz = 0;
  for (const o of chars) {
    if (o === ch || !o.alive || o.mode !== 'ground' || o.isPlayer) continue;
    const dx = ch.pos.x - o.pos.x; if (dx > r || dx < -r) continue;
    const dz = ch.pos.z - o.pos.z; if (dz > r || dz < -r) continue;
    if (Math.abs(ch.pos.y - o.pos.y) > 1.6) continue;
    const d = Math.hypot(dx, dz); if (d >= r) continue;
    const k = (1 - d / r) * (1 - d / r) * 2.2;
    if (d < 1e-3) { const a = (ch.patrolId || ch.name || '').length + o.pos.x; px += Math.cos(a) * k; pz += Math.sin(a) * k; }
    else { px += dx / d * k; pz += dz / d * k; }
  }
  if (!px && !pz) return;
  wish.x += px; wish.z += pz;
  const l = Math.hypot(wish.x, wish.z); if (l > 1) { wish.x /= l; wish.z /= l; }
}
function lerpAngle(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }
// =====================================================================
// Ombres & boss (POI espions) : patrouillent leur POI en suivant une ROUTINE
// FIXE (toujours les mêmes endroits, dans le même ordre), ignorent les joueurs
// déguisés, passent à l'attaque si on les touche, puis reprennent leur circuit.
// =====================================================================
// Circuit de patrouille FIXE de chaque POI espion : points praticables choisis
// à la main sur la surface réelle (hall de l'Agence en évitant bassin et
// escalier, pont du Yacht, plateforme de La Plateforme, caverne de la Grotte,
// tour du manoir du Requin). Les PNJ y spawnent aussi : jamais dans un mur.
// L'AGENCE : chaque PNJ a SON trajet, dans SA zone (plan non agrandi, x AGENCY_K) :
// Midas fait la ronde du hall, une Ombre garde l'armurerie, une la salle des
// serveurs, une le 1er étage (bureau de Midas + bureaux des agents), une le 2e,
// une le 3e et une le toit. Points tracés dans les allées libres (mobilier,
// colonnes, trous d'escalier et d'atrium évités). pause : arrêt pour inspecter
// la pièce ; pingpong : aller-retour (les circuits qui ne bouclent pas).
const AGENCY_ROUTES = [
  { y: 9.05, pts: [[0, 7.55, 2.5], [7.4, 7.55], [7.2, -1], [7.4, -7.6, 1.8], [0, -7.8], [-6.6, -7.4], [-6.6, 5.4, 1.5], [-4.5, 7.4]] },
  { y: 9.05, pingpong: true, pts: [[-10.4, 7.6, 1.5], [-15, 7.6], [-15, -4.8], [-18.6, -3.8, 2.5], [-18.6, 4, 2]] },
  { y: 9.05, pts: [[14.2, 7.6], [17.1, 7.6, 1.5], [17.1, 0, 1.2], [17.1, -7.6], [14.2, -7.6, 2.2], [14.2, 0]] },
  { y: 13.45, pingpong: true, pts: [[6.2, 3.4, 2], [6.2, -8.7], [-4.2, -8.7, 1.5], [-10.6, -7.6], [-17.6, -7.6, 1.5], [-17.6, 7.6, 2], [-10.6, 7.6]] },
  { y: 17.85, pingpong: true, pts: [[-10.4, -7.6, 2], [-3.5, -8.6], [7.6, -8.6, 1.2], [7.6, 4.2, 2.2]] },
  { y: 22.25, pingpong: true, pts: [[-6.3, 4.6, 2], [-6.3, -7.7], [6.3, -7.7, 1.4], [6.3, 3.8, 2]] },
  { y: 26.65, pingpong: true, pts: [[5, 8.7, 2.5], [10.5, 8.7], [10.5, -8.8, 1.5], [-6.3, -8.8], [-6.3, 8.7, 2.5]] },
];
function agencyRoute(p, i) {
  const R = AGENCY_ROUTES[i % AGENCY_ROUTES.length];
  const pts = R.pts.map(([dx, dz, pause]) => ({ x: p.x + dx * AGENCY_K, z: p.z + dz * AGENCY_K, pause: pause || 0 }));
  if (R.pingpong) for (let k = pts.length - 2; k > 0; k--) pts.push({ ...pts[k] });
  pts.y = R.y;
  return pts;
}
function spyPatrol(p, staffIndex = 0) {
  if (p.key === 'agency') return agencyRoute(p, staffIndex);
  const rel = {
    yacht: [[-18, 0], [-12, 0], [-3, 0], [4, 0], [11, 0], [23, 2], [23, -6.2], [11, -6.2], [-6, -6.1], [-18, -5.5]],
    // La Plateforme : tour du pont AUTOUR de la salle de contrôle fermée (x ±3,6, z -8,6..-1,4) —
    // l'ancien point (0, -4,6) était à l'intérieur : injoignable, les PNJ s'y entassaient
    rig: [[-6, 4], [0, 4.6], [6, 4], [5.2, -3.5], [5.2, -9.5], [0, -9.5], [-4.4, -9.5], [-4.4, -3.5], [-6.2, -0.5]],
    grotto: [[-7, 5], [1, 6.5], [8, -1], [1, -2.5], [-6, -2.5]], // évite le lagon, la base et le coffre-fort
    // Le Requin : ronde au sol — plage devant la gueule, hélipad à l'est,
    // passage étroit entre l'escalier et le coffre-fort (points alignés pour
    // que les PNJ le traversent sans se coincer), derrière la falaise,
    // contournement du phare puis retour par la plage ouest
    shark: [[0, 14], [9, 12], [16, 10], [18, 6], [12.5, 5.5], [12.5, 2], [12.5, -7], [11, -17], [5, -19], [-5, -20], [-14, -17], [-16, -6], [-8, 12]],
  }[p.key];
  if (!rel) return null;
  const cx = p.key === 'grotto' ? GROTTO.cavernX : p.x;
  const cz = p.key === 'grotto' ? GROTTO.cavernZ : p.z;
  const network = rel.map(([dx, dz], k) => ({ x: cx + dx, z: cz + dz, pause: 0 }));
  if (staffIndex === 0) return network;
  // Chaque Ombre garde un secteur distinct, pas le même tour décalé.
  // L'aller-retour suit les arêtes praticables ; aucune diagonale dans un mur.
  const count = SPY_STAFF[p.key].hench;
  const start = Math.floor((staffIndex - 1) * network.length / count);
  const span = Math.min(network.length - 1, Math.max(2, Math.ceil(network.length / count)));
  const sector = [];
  for (let i = 0; i <= span; i++) sector.push({ ...network[(start + i) % network.length], pause: i === Math.floor(span / 2) ? 2.2 : 0 }); // pause au milieu de SON secteur (les bouts sont partagés)
  for (let i = span - 1; i > 0; i--) sector.push({ ...network[(start + i) % network.length], pause: 0 });
  return sector;
}
function alertHenchmen(poi, attacker) {
  if (!attacker || !attacker.alive || attacker.hench) return; // jamais de riposte contre son propre camp
  for (const c of chars) {
    if (!c.hench || !c.alive || c.henchPoi !== poi) continue;
    if (!c.target || !c.target.alive) { c.target = attacker; c.react = rand(0.2, 0.6); c.alert = 8; }
  }
}
function henchThink(h, dt) {
  h.think -= dt; h.react -= dt;
  if (h.think <= 0) {
    h.think = rand(0.3, 0.6);
    // cible : ennemi visible du POI (jamais un autre homme de main, jamais un déguisé)
    if (!h.target || !h.target.alive || h.target.disguise || h.target.pos.distanceTo(h.pos) > 80 || h.lostT > 4) {
      if (h.target && h.target.disguise) h.target = null;
      h.target = null; h.lostT = 0;
      for (const c of chars) {
        if (c === h || !c.alive || c.mode === 'bus' || c.hench || c.disguise) continue;
        if (c.team !== undefined && c.team === h.team) continue;
        const d = c.pos.distanceTo(h.pos);
        if (d < 55 && inPOI(c.pos.x, c.pos.z, 10) === h.henchPoi && canSee(h, c)) { h.target = c; h.react = rand(0.6, 1.4); break; }
      }
    } else {
      h.seeing = canSee(h, h.target);
      if (!h.seeing) h.lostT += 0.45; else h.lostT = 0;
    }
    // Patrouille personnelle : boss et Ombres reprennent leur propre circuit ;
    // l'index n'avance qu'en patrouille, le circuit reprend après un combat
    if (!h.target && !(h.idleT > 0) && (!h.wp || Math.hypot(h.wp.x - h.pos.x, h.wp.z - h.pos.z) < 1.1)) {
      if (h.route && h.route.length) {
        // point d'inspection atteint : l'Ombre s'arrête et balaie la pièce du regard
        const here = h.wp && h.route[h.routeIdx];
        if (here && here.pause && !h.paused) { h.paused = true; h.idleT = here.pause * rand(0.8, 1.3); h.idleYaw = h.yaw; }
        else {
          h.paused = false;
          h.routeIdx = (h.routeIdx + 1) % h.route.length;
          h.wp = { x: h.route[h.routeIdx].x, z: h.route[h.routeIdx].z };
          h.wpBest = undefined; h.wpSkip = 0;
        }
      } else if (h.wpBox) h.wp = { x: h.wpBox.x + rand(-h.wpBox.hx, h.wpBox.hx), z: h.wpBox.z + rand(-h.wpBox.hz, h.wpBox.hz) };
      else { const p = h.henchPoi; h.wp = { x: p.x + rand(-p.r * 0.8, p.r * 0.8), z: p.z + rand(-p.r * 0.8, p.r * 0.8) }; }
    }
    if (!h.target && h.heals > 0 && h.shield < 50 && h.mode === 'ground') { h.heals--; h.shield = Math.min(100, h.shield + 50); }
    // ANTI-BLOCAGE de patrouille : s'il ne se rapproche plus de son point
    // (angle de mur, passage encombré), il saute puis vise le point suivant
    if (!h.target && h.wp && !(h.idleT > 0) && !(h.yieldT > 0)) {
      const dw = Math.hypot(h.wp.x - h.pos.x, h.wp.z - h.pos.z);
      if (h.wpBest === undefined || dw < h.wpBest - 0.4) { h.wpBest = dw; h.wpT = 0; }
      else if ((h.wpT = (h.wpT || 0) + 0.45) > 2.6) {
        h.wpT = 0; h.wpBest = undefined;
        if (h.grounded) h.vel.y = JUMP_V * 0.8;
        if (h.route && h.route.length && (h.wpSkip = (h.wpSkip || 0) + 1) >= 2) {
          h.wpSkip = 0; h.paused = false;
          h.routeIdx = (h.routeIdx + 1) % h.route.length;
          h.wp = { x: h.route[h.routeIdx].x, z: h.route[h.routeIdx].z };
        }
      }
    } else { h.wpBest = undefined; h.wpT = 0; }
  }
  if (h.alert > 0) h.alert -= dt;
  const wish = _bw.set(0, 0, 0);
  let speed = RUN * (h.target ? 0.9 : (h.patrolSpeed || 0.7));
  if (h.target) h.idleT = 0;
  if (h.idleT > 0) { // pause d'inspection : regard qui balaie lentement à gauche puis à droite
    h.idleT -= dt;
    h.yaw = lerpAngle(h.yaw, (h.idleYaw || 0) + Math.sin(h.idleT * 1.4) * 0.9, Math.min(1, dt * 2.5));
  }
  if (h.target && h.target.alive && h.seeing !== false) {
    const tp = h.target.pos;
    const dx = tp.x - h.pos.x, dz = tp.z - h.pos.z, d = Math.hypot(dx, dz);
    h.yaw = lerpAngle(h.yaw, Math.atan2(-dx, -dz), Math.min(1, dt * 8));
    const W = weaponOf(h);
    const pref = !W || W.melee ? 2 : W === WEAPONS.shotgun ? 6 : W === WEAPONS.sniper ? 40 : W === WEAPONS.smg ? 12 : 20;
    const nx = dx / (d || 1), nz = dz / (d || 1);
    const approach = d > pref + 4 ? 1 : d < pref - 3 ? -0.7 : 0;
    h.strafeT -= dt; if (h.strafeT <= 0) { h.strafe = MR() < 0.5 ? -1 : 1; h.strafeT = rand(0.5, 1.6); }
    wish.set(nx * approach - nz * h.strafe * 0.8, 0, nz * approach + nx * h.strafe * 0.8);
    if (h.grounded && MR() < dt * 0.5) h.vel.y = JUMP_V;
    // visée & tir
    if (h.react <= 0 && W) {
      h.burst -= dt;
      if (h.burst < -rand(1.2, 2.2)) h.burst = rand(0.5, 1.1);
      if (h.burst > 0 || W.melee) {
        _o.copy(h.pos); _o.y += 1.55;
        _v3.copy(tp); _v3.y += h.target.downed ? rand(0.15, 0.5) : rand(0.9, 1.7);
        const dist = _o.distanceTo(_v3);
        _v2.subVectors(_v3, _o).normalize();
        const err = (0.06 + dist * 0.001) / (h.skill * DIFF.aim * THR.aim) + (h.target.vel.lengthSq() > 9 ? 0.03 : 0);
        _v2.x += (MR() - 0.5) * err * 2; _v2.y += (MR() - 0.5) * err * 2; _v2.z += (MR() - 0.5) * err * 2; _v2.normalize();
        if (W.melee) { if (dist < 2.8) fire(h, _o, _v2, false); }
        else if (dist < W.range) fire(h, _o, _v2, false);
      }
    }
    if (h.reloading <= 0 && h.item && h.item.kind === 'weapon' && h.item.mag === 0) startReload(h);
  } else if (h.wp && !(h.idleT > 0)) {
    const dx = h.wp.x - h.pos.x, dz = h.wp.z - h.pos.z, d = Math.hypot(dx, dz);
    if (d > 0.5) { wish.set(dx / d, 0, dz / d); h.yaw = lerpAngle(h.yaw, Math.atan2(-dx, -dz), Math.min(1, dt * 5)); }
    if (d < 2.5) speed *= 0.55 + 0.45 * d / 2.5; // ralentit en arrivant au point (plus d'arrêt sec)
  }
  if (h.inWater) speed *= 0.55; else if (h.wadeD) speed *= 1 - 0.42 * h.wadeD / SWIM_DEPTH;
  // PRIORITÉ DE PASSAGE : en patrouille, l'Ombre qui croise un collègue de face
  // (boss prioritaire) s'arrête et le laisse passer, au lieu de le percuter.
  if (!h.target && wish.lengthSq() > 0.01) {
    h.yieldCd = (h.yieldCd || 0) - dt;
    let wait = false;
    if (h.yieldCd <= 0) for (const o of chars) {
      if (o === h || !o.alive || !o.hench || o.henchPoi !== h.henchPoi || o.mode !== 'ground') continue;
      const dx = o.pos.x - h.pos.x, dz = o.pos.z - h.pos.z, d = Math.hypot(dx, dz);
      if (d > 2.8 || d < 1e-3 || Math.abs(o.pos.y - h.pos.y) > 1.6) continue;
      if ((dx * wish.x + dz * wish.z) / d < 0.55) continue; // pas devant
      const prio = (c) => (c.boss ? 1e6 : 0) + (c.patrolId || '').length * 100 + (c.patrolId || '').charCodeAt((c.patrolId || '').length - 1);
      if (prio(o) > prio(h)) { wait = true; break; }
    }
    if (wait) {
      h.yieldT = (h.yieldT || 0) + dt;
      if (h.yieldT > 1.8) { h.yieldT = 0; h.yieldCd = 2.5; } // attend assez : il contourne
      else wish.set(0, 0, 0);
    } else h.yieldT = 0;
  }
  keepApart(h, wish, h.target ? 2.2 : 2.6);
  // évitement des murs (comme les autres bots) : l'ombre longe les obstacles
  if (wish.lengthSq() > 0.01) steerWalls(h, wish);
  const acc = h.grounded ? 12 : 3;
  h.vel.x = lerp(h.vel.x, wish.x * speed, Math.min(1, acc * dt));
  h.vel.z = lerp(h.vel.z, wish.z * speed, Math.min(1, acc * dt));
}

// =====================================================================
// Bus, drop, gliding
// =====================================================================
function jumpFromBus(ch) {
  if (ch.mode !== 'bus') return;
  ch.mode = 'fall'; ch.mesh.visible = true;
  ch.pos.copy(bus.pos).add(_v1.set(0, -3, 0));
  ch.vel.copy(bus.dir).multiplyScalar(12); ch.vel.y = -4;
  if (ch.isPlayer) { mates.forEach((m, i) => { if (m.mode === 'bus') m.jumpAt = Math.min(bus.t / bus.dur + 0.008 * (i + 1), 0.99); });
    sfx('whoosh', 0.6); playMusic('drop'); SND.drop = true; document.getElementById('busHint').style.display = 'none'; showCenter('', IS_TOUCH ? 'Regarde vers le bas pour plonger · SAUT ouvre le parachute' : `Plonge en regardant vers le bas · <kbd>${keyLabel(BIND.back)}</kbd> pour freiner · <kbd>${keyLabel(BIND.jump)}</kbd> ouvre le planeur`, 4); }
}
function deployGlider(ch) {
  if (ch.mode !== 'fall' && !(ch.mode === 'ground' && !ch.grounded)) return;
  if (ch.mode === 'ground' && ch.isPlayer) { setBuildModeOff(); cancelEdit(); ch.using = null; ch.reloading = 0; ch.emoting = null; }
  ch.mode = 'glide'; ch.manualFall = false; ch.parts.glider.visible = true; if (ch.isPlayer) { sfx('chute', 0.6); sfx('glide', 0.4); }
}
// referme le planeur à volonté : retour en chute libre (sans réouverture automatique près du sol)
function closeGlider(ch) {
  if (ch.mode !== 'glide') return;
  ch.mode = 'fall'; ch.manualFall = true; ch.parts.glider.visible = false;
  if (ch.isPlayer) sfx('whoosh', 0.4);
}
function groundBelow(ch) {
  let g = underGrotto(ch.pos.x, ch.pos.z, ch.pos.y) ? -1e9 : Math.max(terrainH(ch.pos.x, ch.pos.z), -0.9);
  queryCols(ch.pos.x, ch.pos.z, 1, tmpCols);
  for (const c of tmpCols) if (c.alive && c.maxY < ch.pos.y && c.maxY > g && ch.pos.x > c.minX && ch.pos.x < c.maxX && ch.pos.z > c.minZ && ch.pos.z < c.maxZ) g = c.maxY;
  return g;
}
function airControl(ch, wish, dt) {
  const h = ch.pos.y - groundBelow(ch);
  if (ch.mode === 'fall') {
    // dive: look down + forward = fast; back = air brake
    let dive;
    if (ch.isPlayer) {
      const fwdK = down('forward') ? 1 : down('back') ? -1 : 0;
      dive = clamp(clamp(-camPitch, 0, 1.3) / 1.3 * (fwdK >= 0 ? 1 : 0) + (fwdK > 0 ? 0.25 : 0), 0, 1);
      if (fwdK < 0) dive = -0.6;
    } else dive = ch.diveK ?? 0.7;
    const vy = dive >= 0 ? -(24 + dive * 30) : -18;
    if (ch.launchT > 0) { ch.launchT -= dt; ch.vel.y = 26; } else ch.vel.y = lerp(ch.vel.y, vy, Math.min(1, dt * 1.6));
    const sp = dive >= 0 ? 15 + (1 - dive) * 9 : 10;
    ch.vel.x = lerp(ch.vel.x, wish.x * sp, Math.min(1, dt * 2)); ch.vel.z = lerp(ch.vel.z, wish.z * sp, Math.min(1, dt * 2));
    const descending = ch.vel.y < 0 && !(ch.launchT > 0);
    if (!ch.isPlayer && descending && h < (ch.deployH || 40)) deployGlider(ch);
    // Hauteur max de chute libre : sous 30 m du sol, le planeur s'ouvre d'office —
    // même refermé à la main, impossible de finir la chute sans lui (comme Fortnite).
    if (descending && h < 30) deployGlider(ch);
    ch.windT = (ch.windT || 0) - dt; if (ch.isPlayer && ch.windT <= 0) { ch.windT = 1.1; sfx('whoosh', 0.25 + Math.max(0, dive) * 0.3); }
  } else if (ch.mode === 'glide') {
    const fwdK = ch.isPlayer ? (down('forward') ? 1 : down('back') ? -1 : 0) : 0.5;
    const vy = fwdK > 0 ? -8.5 : fwdK < 0 ? -4.8 : -6.5;
    ch.vel.y = lerp(ch.vel.y, ch.ventT > 0 ? 16 : vy, Math.min(1, dt * 3));
    if (ch.ventT > 0) ch.ventT -= dt;
    const sp = fwdK > 0 ? 16 : fwdK < 0 ? 8 : 13;
    ch.vel.x = lerp(ch.vel.x, wish.x * sp, Math.min(1, dt * 2)); ch.vel.z = lerp(ch.vel.z, wish.z * sp, Math.min(1, dt * 2));
  }
}

// =====================================================================
// Vehicles, launch pads, air vents
// =====================================================================
const vehicles = [];
const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.32, 12); wheelGeo.rotateZ(Math.PI / 2);
function makeVehicleMesh(kind, color) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const wheels = [], windows = [], targets = [];
  if (kind === 'car') {
    addBox(body, 2.0, 0.7, 4.0, 0, 0.75, 0, matC(color, { metalness: 0.35, roughness: 0.35 }));
    // Habitacle creux et six panneaux indépendants, pas un bloc bleu opaque.
    const glass = matC(0xb8e3ee, { transparent: true, opacity: 0.19, metalness: 0.02, roughness: 0.08, depthWrite: false, side: THREE.DoubleSide });
    for (const [name, w, h, d, x, z] of [
      ['pare-brise', 1.68, 0.55, 0.025, 0, -0.77],
      ['lunette arrière', 1.68, 0.55, 0.025, 0, 1.27],
      ['avant gauche', 0.025, 0.55, 0.88, -0.91, -0.25],
      ['arrière gauche', 0.025, 0.55, 0.88, -0.91, 0.75],
      ['avant droite', 0.025, 0.55, 0.88, 0.91, -0.25],
      ['arrière droite', 0.025, 0.55, 0.88, 0.91, 0.75],
    ]) {
      const mesh = addBox(body, w, h, d, x, 1.43, z, glass);
      mesh.name = `car-glass-${name}`; mesh.castShadow = false;
      const pane = { name, mesh, hp: 18, maxHp: 18, broken: false, vehicle: null };
      mesh.userData.vehicleGlass = pane; windows.push(pane);
    }
    for (const x of [-0.88, 0.88]) for (const z of [-0.75, 0.25, 1.25]) addBox(body, 0.08, 0.72, 0.08, x, 1.42, z, matC(color));
    for (const x of [-0.46, 0.46]) {
      addBox(body, 0.66, 0.15, 0.7, x, 1.04, 0.45, matC(0x414b55));
      addBox(body, 0.66, 0.52, 0.14, x, 1.24, 0.83, matC(0x414b55));
    }
    addBox(body, 1.65, 0.18, 0.35, 0, 1.15, -0.52, matC(0x38434b));
    addBox(body, 0.35, 0.08, 0.24, -0.46, 1.33, -0.3, matC(0x202a30));
    addBox(body, 1.84, 0.12, 2.04, 0, 1.78, 0.25, matC(color, { metalness: 0.35, roughness: 0.35 }));
    addBox(body, 2.05, 0.2, 0.3, 0, 0.55, -2.05, matC(0x222228)); addBox(body, 2.05, 0.2, 0.3, 0, 0.55, 2.05, matC(0x222228));
    addBox(body, 0.4, 0.18, 0.08, -0.65, 0.85, -2.02, matC(0xfff6c8, { emissive: 0xfff0a0, emissiveIntensity: 0.8 })); addBox(body, 0.4, 0.18, 0.08, 0.65, 0.85, -2.02, matC(0xfff6c8, { emissive: 0xfff0a0, emissiveIntensity: 0.8 }));
    addBox(body, 0.4, 0.15, 0.08, -0.65, 0.85, 2.02, matC(0xff3030, { emissive: 0xaa0000, emissiveIntensity: 0.6 })); addBox(body, 0.4, 0.15, 0.08, 0.65, 0.85, 2.02, matC(0xff3030, { emissive: 0xaa0000, emissiveIntensity: 0.6 }));
    // CHASSE-NEIGE : lame jaune en trois pans (moule courbe), bord d'attaque en
    // caoutchouc, bandes de danger, bras de poussée vers le pare-chocs, gyrophare
    {
      const plowM = matC(0xffb300, { metalness: 0.3, roughness: 0.45 }), dark = matC(0x23262b, { metalness: 0.4, roughness: 0.6 }), stripe = matC(0x16181c);
      const blade = new THREE.Group(); blade.position.set(0, 0, -2.55); body.add(blade);
      for (const [x, ry, w] of [[0, 0, 1.15], [-0.93, -0.42, 0.78], [0.93, 0.42, 0.78]]) {
        const pan = new THREE.Group(); pan.position.set(x, 0, Math.abs(x) * 0.18); pan.rotation.y = ry; blade.add(pan);
        addBox(pan, w, 0.36, 0.08, 0, 0.42, 0.02, plowM).rotation.x = 0.28;   // bas du moule (rentré)
        addBox(pan, w, 0.38, 0.08, 0, 0.78, -0.03, plowM).rotation.x = -0.32; // haut, recourbé vers l'avant
        addBox(pan, w, 0.08, 0.12, 0, 0.2, 0.06, stripe);                     // lame d'usure caoutchouc
        for (let k = -1; k <= 1; k++) addBox(pan, 0.09, 0.3, 0.02, k * w * 0.32, 0.8, -0.08, stripe).rotation.set(-0.32, 0, 0.6);
      }
      for (const x of [-0.55, 0.55]) { addBox(body, 0.12, 0.12, 0.62, x, 0.55, -2.28, dark); addBox(body, 0.2, 0.26, 0.1, x, 0.56, -2.08, dark); }
      addBox(body, 1.3, 0.1, 0.1, 0, 0.62, -2.45, dark); // traverse
      addBox(body, 0.34, 0.16, 0.24, 0, 1.92, 0.1, matC(0xff8a00, { emissive: 0xff6a00, emissiveIntensity: 1.2 })); // gyrophare
    }
    for (const [x, z] of [[-1, -1.3], [1, -1.3], [-1, 1.3], [1, 1.3]]) { const w = new THREE.Mesh(wheelGeo, matC(0x1d1d22)); w.position.set(x, 0.42, z); w.castShadow = true; g.add(w); wheels.push(w); }
  } else {
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.7, 4.2, 6, 1), matC(color, { roughness: 0.5 }));
    hull.rotation.x = Math.PI / 2; hull.scale.set(1, 1, 0.45); hull.position.y = 0.3; hull.castShadow = true; body.add(hull);
    addBox(body, 1.6, 0.12, 3.2, 0, 0.62, 0.2, matC(0xf2e6d0));
    addBox(body, 0.9, 0.7, 0.9, 0, 1.0, 0.6, matC(0x2b2f36));
    addBox(body, 1.2, 0.5, 0.1, 0, 1.2, -0.5, matC(0x9fd8ff, { roughness: 0.15 }));
    addBox(body, 0.3, 0.5, 0.3, 0, 0.5, 2.2, matC(0x333333));
  }
  g.traverse((m) => { if (m.isMesh && !m.userData.vehicleGlass) targets.push(m); });
  scene.add(g); return { g, body, wheels, windows, targets };
}
function spawnVehicle(kind, x, z, yaw, color = null) {
  const col = color ?? (kind === 'car' ? pick([0xe74c3c, 0x3498db, 0xf1c40f, 0x2ecc71, 0xff7ab0, 0xffffff]) : pick([0xff6a3d, 0xffd23f, 0x3fa9ff]));
  const m = makeVehicleMesh(kind, col);
  const v = { kind, mesh: m.g, body: m.body, wheels: m.wheels, windows: m.windows, hp: kind === 'car' ? 800 : 600, maxHp: kind === 'car' ? 800 : 600, destroyed: false, pos: new THREE.Vector3(x, kind === 'boat' ? -0.35 : terrainH(x, z), z), yaw, speed: 0, steer: 0, driver: null, col: null, engT: 0 };
  for (const mesh of m.targets) { mesh.userData.vehicle = v; addTarget(mesh); }
  for (const pane of v.windows) { pane.vehicle = v; addTarget(pane.mesh); }
  v.col = addCollider(vehBox(v)); v.col.vehicle = v;
  placeVehicleMesh(v, 0);
  vehicles.push(v); return v;
}
// volume du véhicule : boîte orientée (la voiture avec son chasse-neige déborde de 0,5 m à l'avant)
function vehOB(v, x = v.pos.x, z = v.pos.z, yaw = v.yaw) {
  const car = v.kind === 'car', c = Math.cos(yaw), s = Math.sin(yaw), off = car ? 0.22 : 0;
  return { x: x - s * off, z: z - c * off, c, s, hx: car ? 1.12 : 1.2, hz: car ? 2.45 : 2.2 };
}
function vehBox(v) {
  const o = vehOB(v), ac = Math.abs(o.c), as = Math.abs(o.s);
  const rx = o.hx * ac + o.hz * as, rz = o.hx * as + o.hz * ac;
  return { type: 'box', minX: o.x - rx, maxX: o.x + rx, minZ: o.z - rz, maxZ: o.z + rz, minY: v.pos.y, maxY: v.pos.y + (v.kind === 'car' ? 1.85 : 1.5), ob: o };
}
function updateVehicleHUD() {
  const v = player && player.alive && player.mode === 'drive' && player.vehicle;
  const row = $('vehicleRow'); if (!row) return;
  row.hidden = !v || v.kind !== 'car' || v.destroyed;
  if (row.hidden) return;
  const hp = Math.ceil(v.hp), pct = clamp(hp / v.maxHp * 100, 0, 100);
  $('vehicleFill').style.width = $('vehicleTrail').style.width = pct + '%';
  $('vehicleTxt').innerHTML = `VOITURE ${hp}<small>/${v.maxHp}</small>`;
  row.setAttribute('aria-valuenow', hp); row.setAttribute('aria-valuemax', v.maxHp);
}
function damageVehicleGlass(pane, amount, attacker, point) {
  if (!pane || pane.broken || pane.vehicle.destroyed) return;
  pane.hp = Math.max(0, pane.hp - amount);
  if (pane.hp <= 0) {
    pane.broken = true; pane.mesh.visible = false; removeTarget(pane.mesh);
    const p = point || pane.mesh.getWorldPosition(new THREE.Vector3());
    burst(p, 0xb6ecf4, 12, 4, 0.055, 0.7, 0.65); sfxAt('break', p, 0.35);
  }
  damageVehicle(pane.vehicle, amount * 0.2, attacker, point);
}
function damageVehicle(v, amount, attacker, point) {
  if (!v || v.destroyed || amount <= 0) return;
  v.hp = Math.max(0, v.hp - amount);
  if (point) burst(point, 0xffc46b, 4, 3, 0.06);
  if (v.hp <= 0) {
    v.destroyed = true; v.speed = 0;
    if (v.driver) exitVehicle(v.driver);
    for (const pane of v.windows) { pane.broken = true; pane.mesh.visible = false; removeTarget(pane.mesh); }
    // Ne pas altérer un matériau partagé par d'autres voitures.
    v.body.traverse((m) => { if (m.isMesh && !m.userData.vehicleGlass) m.material = matC(0x41454a, { roughness: 0.95 }); });
    burst(v.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xff9b3d, 28, 7, 0.35, 1, 1.1);
    spawnDebris(v.pos.x, v.pos.y + 0.9, v.pos.z, 0.9, 0.5, 1.8, 0x3a3e44, LOWQ ? 5 : 10, null, 6); // tôles arrachées
    sfxAt('break', v.pos, 0.9);
  }
  updateVehicleHUD();
}
function placeVehicleMesh(v, dt) {
  v.mesh.position.copy(v.pos); v.mesh.rotation.set(0, v.yaw, 0, 'YXZ');
  if (v.kind === 'car') {
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
    const hf = terrainH(v.pos.x + fx * 1.6, v.pos.z + fz * 1.6), hb = terrainH(v.pos.x - fx * 1.6, v.pos.z - fz * 1.6);
    v.mesh.rotation.x = Math.atan2(hf - hb, 3.2);
    for (const w of v.wheels) w.rotation.x -= v.speed * dt * 2.2;
    v.body.rotation.z = -v.steer * Math.min(1, Math.abs(v.speed) / 20) * 0.06;
  } else {
    v.mesh.position.y += Math.sin(gameT * 2 + v.pos.x) * 0.08;
    v.body.rotation.x = -Math.min(0.15, Math.abs(v.speed) * 0.008); v.body.rotation.z = Math.sin(gameT * 1.6) * 0.04 - v.steer * 0.08;
  }
}
// Spawn cars near POIs on flat land, boats on the coast
{
  let n = 0;
  for (const p of POIS) {
    if (n >= 8) break;
    for (let k = 0; k < 20; k++) {
      const a = rand(6.28), r = p.r + rand(2, 10), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, h = terrainH(x, z);
      if (h < 2 || Math.abs(terrainH(x + 2, z) - h) > 0.6 || Math.abs(terrainH(x, z + 2) - h) > 0.6) continue;
      queryCols(x, z, 3, tmpCols); if (tmpCols.some((c) => c.maxY > h + 0.3 && x > c.minX - 2.5 && x < c.maxX + 2.5 && z > c.minZ - 2.5 && z < c.maxZ + 2.5)) continue;
      spawnVehicle('car', x, z, rand(6.28)); n++; break;
    }
  }
  let b = 0;
  for (let k = 0; k < 400 && b < 5; k++) {
    const a = (b / 5) * 6.28 + rand(-0.4, 0.4), cr = coastR(Math.cos(a), Math.sin(a)) ;
    const r = rand(ISLAND_R * 0.86, ISLAND_R * 1.05), x = Math.cos(a) * r * OVAL_X, z = Math.sin(a) * r * OVAL_Z, h = terrainH(x, z);
    if (h > -1.6 || h < -5) continue;
    spawnVehicle('boat', x, z, a + Math.PI / 2); b++;
  }
}
function enterVehicle(ch, v) {
  if (ch.vehicle || v.driver || v.destroyed || v.hp <= 0 || !ch.alive) return false;
  v.driver = ch; ch.vehicle = v; ch.mode = 'drive'; ch.mesh.visible = false; ch.vel.set(0, 0, 0);
  if (ch.isPlayer) { setBuildModeOff(); cancelEdit(); sfx('horn', 0.4); showCenter('', IS_TOUCH ? 'Joystick : accélérer, freiner et tourner · AGIR : descendre' : `<kbd>${keyLabel(BIND.forward)}</kbd>/<kbd>${keyLabel(BIND.back)}</kbd> accélérer/freiner · <kbd>${keyLabel(BIND.interact)}</kbd> descendre`, 2.5); }
  updateVehicleHUD(); return true;
}
function exitVehicle(ch) {
  const v = ch.vehicle; if (!v) return;
  v.driver = null; ch.vehicle = null; ch.mode = 'ground';
  const rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
  ch.pos.set(v.pos.x + rx * 2.4, Math.max(v.pos.y, terrainH(v.pos.x + rx * 2.4, v.pos.z + rz * 2.4)) + 0.3, v.pos.z + rz * 2.4);
  ch.vel.set(v.speed * -Math.sin(v.yaw) * 0.3, 2, v.speed * -Math.cos(v.yaw) * 0.3); ch.grounded = false; ch.noFall = true;
  ch.mesh.visible = true;
  updateVehicleHUD();
}
function driveVehicle(p, dt) {
  const v = p.vehicle; if (!v) { p.mode = 'ground'; return; }
  const car = v.kind === 'car';
  const thr = down('forward') ? 1 : down('back') ? -1 : 0, st = (down('left') ? 1 : 0) - (down('right') ? 1 : 0);
  const MAX = car ? 26 : 22, ACC = car ? 14 : 10;
  if (thr > 0) v.speed = Math.min(MAX, v.speed + ACC * dt * (v.speed < 0 ? 2.5 : 1));
  else if (thr < 0) v.speed = Math.max(-MAX * 0.4, v.speed - ACC * dt * (v.speed > 0 ? 2.5 : 1));
  else v.speed -= v.speed * Math.min(1, dt * (car ? 1.2 : 0.7));
  if (down('jump') && car) v.speed -= v.speed * Math.min(1, dt * 4); // handbrake
  v.steer = lerp(v.steer, st, Math.min(1, dt * 6));
  v.yaw += v.steer * dt * (car ? 1.9 : 1.3) * clamp(v.speed / 10, -1, 1);
  const nx = v.pos.x - Math.sin(v.yaw) * v.speed * dt, nz = v.pos.z - Math.cos(v.yaw) * v.speed * dt;
  const h = terrainH(nx, nz);
  let ok = Math.hypot(nx, nz) < WORLD_R;
  if (car && h < -0.7) { ok = false; }
  if (!car && h > -0.25) { v.speed *= 1 - Math.min(1, dt * 3); if (h > 0.6) ok = false; }
  let smashed = 0;
  v.floorY = h;
  if (ok) {
    removeCollider(v.col);
    const nb = vehOB(v, nx, nz);
    let gy = car ? h : -0.35;
    // une voiture monte sur les rebords bas (socle de maison, perron, dalle) au lieu d'y buter
    queryCols(nb.x, nb.z, 4, tmpCols);
    if (car) for (const c of tmpCols) if (c.alive && c.type === 'box' && !c.passable && c.vehicle !== v && c.maxY > gy && c.maxY <= gy + 0.75 && colOver(c, nx, nz, 0.3)) gy = c.maxY;
    // CHASSE-NEIGE : lancée à plus de 4 m/s, la voiture rase d'un coup tout ce qui
    // se détruit (murs de maisons, portes, constructions, arbres, cactus) et
    // continue sa route en ralentissant un peu. Le reste (rochers, coffres-forts,
    // socles, mobilier, autres véhicules) l'arrête.
    const plow = car && Math.abs(v.speed) > 4;
    collapseImp = _dI.set(-Math.sin(v.yaw) * v.speed * 0.7, 2.5, -Math.cos(v.yaw) * v.speed * 0.7); // les morceaux partent devant la lame
    for (const c of tmpCols) {
      if (!c.alive || c.vehicle === v || c.passable) continue;
      const st = c.parent || c;
      if (c.type !== 'box' && !(plow && st.mesh && st.mesh.userData.struct)) continue;
      if (c.maxY <= gy + 0.75 || c.minY > gy + 1.6) continue;
      if (!obbHits(nb, c)) continue;
      if (c.tree && c.tree.alive && Math.abs(v.speed) > 3) { c.tree.hp = 1; harvestTree(c.tree, p, false); v.speed *= 0.75; shake = Math.max(shake, 0.4); continue; }
      if (plow && st.alive && !st.indestructible && (st.door || (st.mesh && st.mesh.userData.struct))) { damageStruct(st, (st.hp || 0) + 1e5, p); smashed++; continue; } // murs, portes, constructions
      if (plow && c.furn) { smashFurn(c.furn); smashed++; continue; } // mobilier des maisons
      if (c.type !== 'box') continue;
      ok = false; v.blockedBy = c;
      if (Math.abs(v.speed) > 12) { shake = 0.8; sfx('break', 0.5); }
      break;
    }
    if (car) v.floorY = gy;
  }
  collapseImp = null;
  // la voiture pousse ce qui traîne au sol (butin, débris) devant elle
  if (Math.abs(v.speed) > 2) { const fx2 = -Math.sin(v.yaw), fz2 = -Math.cos(v.yaw); physImpulse(_v3.set(v.pos.x + fx2 * 2.4, v.pos.y + 0.5, v.pos.z + fz2 * 2.4), 2.2, Math.abs(v.speed) * 0.5, _dN.set(fx2 * Math.sign(v.speed), 0.35, fz2 * Math.sign(v.speed))); }
  if (smashed) {
    v.speed *= Math.pow(0.9, smashed); shake = Math.max(shake, 0.55);
    sfx('break', 0.9); camKick(0.02);
    const fxp = _v1.set(v.pos.x - Math.sin(v.yaw) * 2.7, v.pos.y + 0.8, v.pos.z - Math.cos(v.yaw) * 2.7);
    burst(fxp, 0xd8c8a8, 14, 6, 0.3, 1, 0.9);
  }
  if (ok) { v.pos.x = nx; v.pos.z = nz; v.pos.y = car ? lerp(v.pos.y, v.floorY ?? h, v.floorY > v.pos.y ? 0.5 : 1) : -0.35; }
  else { const impact = Math.abs(v.speed); v.speed *= -0.25; if (impact > 7) damageVehicle(v, (impact - 7) * 5, p); }
  removeCollider(v.col);
  v.col = addCollider(vehBox(v)); v.col.vehicle = v;
  if (v.destroyed || p.vehicle !== v) return;
  // run over opponents
  if (Math.abs(v.speed) > 9) for (const c of chars) {
    if (c === p || !c.alive || c.mode !== 'ground' || (c.team !== undefined && c.team === p.team)) continue;
    if (Math.abs(c.pos.y - v.pos.y) < 2 && colOver(v.col, c.pos.x, c.pos.z, CH_R + 0.25)) { damageChar(c, Math.abs(v.speed) * 2.4, p, false, car ? 'Voiture' : 'Bateau'); c.vel.set(-Math.sin(v.yaw) * v.speed, 8, -Math.cos(v.yaw) * v.speed); }
  }
  placeVehicleMesh(v, dt);
  p.pos.copy(v.pos).y += 0.6; p.vel.set(0, 0, 0); p.grounded = true;
  v.engT -= dt; if (v.engT <= 0) { v.engT = 0.22; sfx('drive', 0.15 + Math.abs(v.speed) / MAX * 0.35); }
  if (!car && Math.abs(v.speed) > 6 && MR() < dt * 30) burst(_v1.set(v.pos.x + Math.sin(v.yaw) * 2, 0.1, v.pos.z + Math.cos(v.yaw) * 2), 0xffffff, 1, 2.5, 0.18, 0.6, 0.6);
  if (car && Math.abs(v.speed) > 14 && MR() < dt * 12) burst(_v1.set(v.pos.x + Math.sin(v.yaw) * 2, v.pos.y + 0.2, v.pos.z + Math.cos(v.yaw) * 2), 0xc8b088, 1, 1.5, 0.2, 0.3, 0.6);
}
// Launch pads (trampolines) and air vents (chimneys)
const pads = [], vents = []; // vents reste vide (colonnes d'air retirées)
const padTop = matC(0x3fa9ff, { emissive: 0x1a5fd6, emissiveIntensity: 0.5 }), padBase = matC(0xffd23f);
function placePad(x, z) {
  const h = terrainH(x, z); if (h < 2) return null;
  if (Math.abs(x) < 34 && Math.abs(z) < 24) return null; // empreinte de l'Agence (agrandie)
  queryCols(x, z, 2, tmpCols); if (tmpCols.some((c) => c.maxY > h + 0.3 && x > c.minX - 1.6 && x < c.maxX + 1.6 && z > c.minZ - 1.6 && z < c.maxZ + 1.6)) return null;
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.3, 16), padBase); base.position.y = 0.15; base.castShadow = true;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.12, 16), padTop); top.position.y = 0.34;
  g.add(base, top); g.position.set(x, h, z); scene.add(g);
  const pad = { x, z, y: h + 0.4, top, bounce: 0 }; pads.push(pad);
  propBox(x, h, z, 1.35, 1.35, 0.4); // socle solide (marchable, 40 cm, rayon 1,35 comme le modèle)
  return pad;
}
{
  // Les colonnes d'air (cheminées) ont été retirées : il ne reste que les trampolines.
  const spots = [];
  for (const p of POIS) spots.push([p.x + rand(-p.r * 0.5, p.r * 0.5), p.z + rand(-p.r * 0.5, p.r * 0.5)]);
  for (const p of POIS) spots.push([p.x + rand(-p.r, p.r), p.z + rand(-p.r, p.r)]);
  for (let i = 0; i < 14; i++) { const a = rand(6.28), r = rand(30, ISLAND_R * 0.7); spots.push([Math.cos(a) * r * OVAL_X, Math.sin(a) * r * OVAL_Z]); }
  spots.forEach(([x, z], i) => { if (i % 2 === 0) placePad(x, z); });
}
function updateMovers(ch, dt) {
  if (ch.mode !== 'ground' && ch.mode !== 'glide' && ch.mode !== 'fall') return;
  for (const p of pads) {
    if (ch.mode !== 'ground') break;
    const dx = ch.pos.x - p.x, dz = ch.pos.z - p.z;
    if (dx * dx + dz * dz < 1.4 && Math.abs(ch.pos.y - p.y) < 0.7) {
      ch.vel.y = 30; ch.grounded = false; ch.mode = 'fall'; ch.launchT = 0.8; ch.noFall = true; p.bounce = 1;
      if (ch.isPlayer) { sfx('boing', 0.8); setBuildModeOff(); cancelEdit(); } else sfxAt('boing', ch.pos, 0.8);
      if (!ch.isPlayer) ch.dropTarget = randomLandPoint(storm.phase >= 0 ? storm.nx : ch.pos.x, storm.phase >= 0 ? storm.nz : ch.pos.z, 40);
    }
  }
}
function updatePadsVents(dt) {
  for (const p of pads) { if (p.bounce > 0) p.bounce = Math.max(0, p.bounce - dt * 3); p.top.position.y = 0.34 + Math.sin(p.bounce * 12) * p.bounce * 0.25; }
}

// =====================================================================
// POI espions (thème Chapitre 2 Saison 2) : QG, coffres-forts,
// cabines de déguisement. Les hommes de main et boss sont spawnés
// dans startGame() — ils ne comptent pas dans les joueurs restants.
// =====================================================================
const vaults = [], booths = [];
const SPY_STAFF = {
  agency: { boss: 'Midas', skin: 'midas', weapon: 'drum', hp: 550, shield: 350, hench: 6 },
  shark: { boss: 'Skye', skin: 'skye', weapon: 'scar', hp: 450, shield: 300, hench: 3 },
  yacht: { boss: 'Meowscles', skin: 'meowscles', weapon: 'heavyar', hp: 500, shield: 300, hench: 3 },
  grotto: { boss: 'Brutus', skin: 'brutus', weapon: 'minigun', hp: 600, shield: 350, hench: 4 },
  rig: { boss: 'TNTina', skin: 'tntina', weapon: 'boombow', hp: 450, shield: 300, hench: 3 },
};
// Cherche un emplacement libre pour un coffre-fort (évite bâtiments et structures)
function vaultSpot(p) {
  for (let i = 0; i < 16; i++) {
    const a = rand(6.28), d = p.r * (i < 8 ? 0.55 : 0.8);
    const vx = p.x + Math.cos(a) * d, vz = p.z + Math.sin(a) * d;
    const h = Math.max(terrainH(vx, vz), 2.4);
    queryCols(vx, vz, 5, tmpCols);
    if (tmpCols.some((c) => c.alive && c.maxY > h + 0.3 && c.minX < vx + 3.5 && c.maxX > vx - 3.5 && c.minZ < vz + 3.5 && c.maxZ > vz - 3.5)) continue;
    return { x: vx, z: vz };
  }
  return { x: p.x + p.r * 0.55, z: p.z };
}
function buildVault(p, at, style) {
  let vx, vz, vy;
  if (at) { vx = at.x; vz = at.z; vy = at.y; }
  else { const s = vaultSpot(p); vx = s.x; vz = s.z; vy = Math.max(terrainH(vx, vz), 2.4); }
  curHouse = { boxes: [], deco: [], mesh: null };
  const wallM = matC(0xd0d4da, { metalness: 0.0, roughness: 0.65 }); // gris clair mat (plus de noir/acier sombre)
  makeStructBox(vx, vy - 0.35, vz, 7, 0.4, 7, wallM, { indestructible: true });
  makeStructBox(vx, vy, vz - 3.3, 7, 4, 0.6, wallM, { indestructible: true });
  makeStructBox(vx - 3.3, vy, vz, 0.6, 4, 7, wallM, { indestructible: true });
  makeStructBox(vx + 3.3, vy, vz, 0.6, 4, 7, wallM, { indestructible: true });
  makeStructBox(vx, vy + 4, vz, 7.4, style === 'agency' ? 0.95 : 0.6, 7.4, wallM, { indestructible: true }); // Agence : plafond affleurant sous la dalle du RDC (8,6)
  makeStructBox(vx - 2.4, vy, vz + 3.3, 2.6, 4, 0.6, wallM, { indestructible: true });
  makeStructBox(vx + 2.4, vy, vz + 3.3, 2.6, 4, 0.6, wallM, { indestructible: true });
  let door;
  if (style === 'agency') {
    // PORTE CIRCULAIRE DORÉE (icône de l'Agence de Fortnite) : gros disque doré
    // à rayons monté sur la face du mur, groupe scène + collider dédié —
    // openVault la retire proprement (removeCollider + scene.remove)
    const dGrp = new THREE.Group();
    const goldM = matC(0xffc400, { metalness: 0.4, roughness: 0.4, emissive: 0xd9a400, emissiveIntensity: 0.85 });
    const doorL = new THREE.PointLight(0xffd76e, 12, 14); doorL.position.set(vx, vy + 2.4, vz + 5.2); scene.add(doorL); // éclaire la porte depuis l'avant
    const rim = new THREE.Mesh(CYL_GEO, matC(0xb4bac2, { metalness: 0.1, roughness: 0.5 })); rim.scale.set(4.4, 0.7, 4.4); rim.rotation.x = Math.PI / 2; rim.position.set(0, 1.85, 0); dGrp.add(rim);
    const face = new THREE.Mesh(CYL_GEO, goldM); face.scale.set(3.8, 0.5, 3.8); face.rotation.x = Math.PI / 2; face.position.set(0, 1.85, 0.45); dGrp.add(face);
    const hub = new THREE.Mesh(CYL_GEO, matC(0xb4bac2, { metalness: 0.1, roughness: 0.5 })); hub.scale.set(1.1, 0.8, 1.1); hub.rotation.x = Math.PI / 2; hub.position.set(0, 1.85, 0.6); dGrp.add(hub);
    for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(BOX, goldM); sp.scale.set(0.45, 3.3, 0.55); sp.position.set(0, 1.85, 0.6); sp.rotation.z = k * Math.PI / 4; dGrp.add(sp); } // rayons en relief devant la face
    dGrp.position.set(vx, vy, vz + 3.35); dGrp.traverse((m) => { m.castShadow = true; }); scene.add(dGrp);
    door = addCollider({ type: 'box', minX: vx - 1.4, maxX: vx + 1.4, minY: vy, maxY: vy + 3.7, minZ: vz + 3.05, maxZ: vz + 4.4 }); // couvre toute la porte décalée (face + moyeu)
    door.mesh = dGrp; door.indestructible = true; door.hp = door.maxHp = 9999; // (alive: true par addCollider)
  } else {
    door = makeStructBox(vx, vy, vz + 3.3, 2.2, 3.6, 0.5, matC(0xffc400, { metalness: 0.75, roughness: 0.25 }), { indestructible: true });
  }
  // bandeau lumineux + terminal de scan au-dessus de la porte
  hdeco(BOX, 0xffc400, vx, vy + 3.75, vz + 3.6, 2.4, 0.18, 0.12, 0, 0, 0, null);
  const term = new THREE.Group();
  addBox(term, 0.5, 0.9, 0.4, 0, 0.45, 0, matC(0xb4bac2, { metalness: 0.1, roughness: 0.5 }));
  addBox(term, 0.3, 0.2, 0.06, 0, 0.75, 0.21, matC(0x39ff88, { emissive: 0x39ff88, emissiveIntensity: 1.2 })); // écran côté sud : visible en arrivant de la salle
  term.position.set(vx + 2.1, vy + 1.2, vz + 3.9); scene.add(term);
  const c1 = spawnChest(vx - 1.4, vy + 0.05, vz - 1.2); c1.vault = true;
  const c2 = spawnChest(vx + 1.4, vy + 0.05, vz - 1.2); c2.vault = true;
  ammoBoxes.push(spawnAmmoBox(vx, vy + 0.05, vz - 2.4));
  lootSpots.push({ x: vx, y: vy + 0.6, z: vz + 1 });
  // le grappin de Skye attend dans le coffre-fort du Requin
  if (p.key === 'shark') { const gw = { kind: 'weapon', id: 'grapple', rarity: 5, mag: 0 }; gw.mag = magOf(gw); spawnLoot(gw, vx + 0.8, vy + 0.6, vz + 1.4, false); }
  const H = curHouse; curHouse = null; finishHouse(H);
  const v = { poi: p, x: vx, y: vy, z: vz, door, open: false };
  vaults.push(v); c1.vaultRef = v; c2.vaultRef = v;
}
function buildPhoneBooth(p, at) {
  let bx, bz, by;
  if (at) { bx = at.x; bz = at.z; by = at.y; }
  else {
    let ok = false;
    for (let i = 0; i < 16 && !ok; i++) {
      const a = rand(6.28), d = p.r * (i < 8 ? 0.75 : 0.9);
      bx = p.x + Math.cos(a) * d; bz = p.z + Math.sin(a) * d;
      by = Math.max(terrainH(bx, bz), 2.4);
      queryCols(bx, bz, 3, tmpCols);
      ok = !tmpCols.some((c) => c.alive && c.maxY > by + 0.3 && c.minX < bx + 1.2 && c.maxX > bx - 1.2 && c.minZ < bz + 1.2 && c.maxZ > bz - 1.2);
    }
  }
  const g = new THREE.Group();
  addBox(g, 1.2, 2.6, 1.2, 0, 1.3, 0, matC(0x8f1d1d, { roughness: 0.6 }));
  addBox(g, 0.06, 2.0, 0.06, -0.5, 1.4, -0.55, matC(0xd8dde2, { metalness: 0.7 }));
  addBox(g, 0.06, 2.0, 0.06, 0.5, 1.4, -0.55, matC(0xd8dde2, { metalness: 0.7 }));
  addBox(g, 1.06, 0.3, 1.06, 0, 2.62, 0, matC(0x6e1414));
  addBox(g, 0.86, 0.6, 0.04, 0, 1.9, -0.61, matC(0x9fd8ff, { transparent: true, opacity: 0.4, roughness: 0.1 }));
  addBox(g, 0.86, 0.6, 0.04, 0, 1.2, -0.61, matC(0x9fd8ff, { transparent: true, opacity: 0.4, roughness: 0.1 }));
  addBox(g, 0.9, 0.22, 0.06, 0, 2.45, -0.62, matC(0xffd23f, { emissive: 0xffd23f, emissiveIntensity: 0.5 }));
  g.position.set(bx, by, bz); scene.add(g);
  const col = addCollider({ type: 'box', minX: bx - 0.65, maxX: bx + 0.65, minZ: bz - 0.65, maxZ: bz + 0.65, minY: by, maxY: by + 2.9 });
  col.indestructible = true;
  booths.push({ x: bx, y: by, z: bz, mesh: g, col, outfit: SHADOW_OUTFIT_IDS[booths.length % SHADOW_OUTFIT_IDS.length] }); // chaque cabine fournit sa tenue
}
const AGENCY_PAL = { wall: 0xe0ded6, trim: 0xffc400, accent: 0xffc400 };
// ---- La Grotte : matériau rocheux dédié + petit batcher (collider invisible +
// roches fusionnées en un seul maillage, mouchetures procédurales par pixel)
const CAVE_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 });
CAVE_MAT.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec3 vWP;
      float crHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float crNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(crHash(i), crHash(i + vec2(1.0, 0.0)), f.x), mix(crHash(i + vec2(0.0, 1.0)), crHash(i + vec2(1.0, 1.0)), f.x), f.y);
      }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      // strates et mouchetures de la roche, plus sombre dans les anfractuosités
      float strat = crNoise(vec2(vWP.x + vWP.z, vWP.y * 1.7) * 0.55);
      float mott = crNoise(vWP.xz * 1.3 + vWP.y * 0.8) * 0.6 + crNoise(vWP.xz * 3.1 + 9.0) * 0.4;
      diffuseColor.rgb *= 0.78 + strat * 0.3 + (mott - 0.5) * 0.18;
      diffuseColor.rgb *= 0.9 + 0.1 * smoothstep(0.25, 0.9, crNoise(vWP.xz * 0.22 + 31.0));`);
};
const CAVE_HIDDEN = new THREE.MeshStandardMaterial({ visible: false });
const grottoGeos = [];
let grottoWaterfallTex = null, grottoPoolPos = null, grottoSkullBounds = null;
function gdeco(geo, hex, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
  _de.set(rx, ry, rz, 'XYZ'); _dq.setFromEuler(_de);
  _dm.compose(_dp.set(x, y, z), _dq, _ds.set(sx, sy, sz));
  grottoGeos.push({ geo, color: hcol(hex), m: _dm.clone() });
}
// coque rocheuse : collider indestructible invisible + roche visible dans le maillage fusionné
function gshell(x, y, z, w, h, d, hex = 0x5b6472) {
  makeStructBox(x, y, z, w, h, d, CAVE_HIDDEN, { indestructible: true, shadow: false });
  gdeco(BOX, hex, x, y + h / 2, z, w, h, d);
}
// bloc ROCHEUX de la Grotte : collider invisible ; la roche visible n'est plus
// une boîte mais extraite de l'union de ces blocs (roche organique, caverock.js)
const grottoSdf = [], grottoExtra = [];
function grock(x, y, z, w, h, d) {
  makeStructBox(x, y, z, w, h, d, CAVE_HIDDEN, { indestructible: true, shadow: false });
  grottoSdf.push({ x, y: y + h / 2, z, hx: w / 2, hy: h / 2, hz: d / 2 });
}
// base de l'Ombre (Grotte) : métal sombre, vitrages et liserés lumineux, chacun
// fusionné en UN maillage (3 appels de rendu pour toute la base)
const gMetal = [], gGlass = [], gGlow = [];
function mdeco(geo, hex, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, list = gMetal) {
  _de.set(rx, ry, rz, 'XYZ'); _dq.setFromEuler(_de);
  _dm.compose(_dp.set(x, y, z), _dq, _ds.set(sx, sy, sz));
  list.push(colorize(geo.clone().applyMatrix4(_dm), hcol(hex)));
}
// bloc métallique praticable : collider indestructible + visuel fusionné (y = base)
function mshell(x, y, z, w, h, d, hex) {
  makeStructBox(x, y, z, w, h, d, CAVE_HIDDEN, { indestructible: true, shadow: false });
  mdeco(BOX, hex, x, y + h / 2, z, w, h, d);
}
// vitrage : collider + verre teinté (y = base)
function gpane(x, y, z, w, h, d) {
  makeStructBox(x, y, z, w, h, d, CAVE_HIDDEN, { indestructible: true, shadow: false });
  mdeco(BOX, 0xffffff, x, y + h / 2, z, w, h, d, 0, 0, 0, gGlass);
}
const gglow = (hex, x, y, z, w, h, d, geo = BOX) => mdeco(geo, hex, x, y, z, w, h, d, 0, 0, 0, gGlow);
let grottoRockMesh = null; // exposé à la QA : raycast vers le haut = « caverne couverte »
function finishGrotto() {
  if (!grottoGeos.length && !grottoExtra.length) return;
  const strip = (g) => { const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose(); for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') n.deleteAttribute(k); return n; };
  const geos = grottoGeos.map((g) => strip(colorize(g.geo.clone().applyMatrix4(g.m), g.color))).concat(grottoExtra);
  grottoExtra.length = 0;
  const mesh = new THREE.Mesh(mergeGeometries(geos), CAVE_MAT);
  geos.forEach((x) => x.dispose());
  mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh);
  grottoRockMesh = mesh;
  grottoGeos.length = 0;
  const batch = (list, mat, shadow) => {
    if (!list.length) return;
    const m = new THREE.Mesh(mergeGeometries(list), mat);
    list.forEach((x) => x.dispose()); list.length = 0;
    m.castShadow = shadow; m.receiveShadow = shadow; scene.add(m);
  };
  batch(gMetal, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.42 }), true);
  batch(gGlass, new THREE.MeshStandardMaterial({ color: 0x8fd3ff, transparent: true, opacity: 0.26, metalness: 0.2, roughness: 0.05, depthWrite: false }), false);
  batch(gGlow, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), false);
}
// ---- ROCHE ORGANIQUE DE LA GROTTE : la roche visible est extraite d'un champ
// de distance (caverock.js). Roche = union des blocs rocheux (colliders) +
// remplissage de la salle, de l'arche et du puits, MOINS l'air : salle à voûte
// arrondie, tunnel d'entrée en arche, puits, lagon. Le bruit froisse parois,
// voûte et cratère mais s'annule au ras du sol (on marche sur du plat).
function buildGrottoRock(G) {
  const KX = G.cavernX, KZ = G.cavernZ, FY = G.floor1, HW = 13.15;
  const ss = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  const rrect = (qx, qz, r) => { const ax = qx + r, az = qz + r; return Math.hypot(Math.max(ax, 0), Math.max(az, 0)) + Math.min(Math.max(ax, az), 0) - r; };
  const boxes = grottoSdf.concat([
    { x: KX, y: 8, z: KZ, hx: 14.2, hy: 5, hz: 14.2 },            // salle (comblée puis creusée)
    { x: 283, y: 6.1, z: 165, hx: 1.25, hy: 2.75, hz: 5.6 },       // arche
    { x: KX, y: 17.65, z: KZ, hx: (G.shaftX1 - G.shaftX0) / 2 + 0.1, hy: 4.8, hz: (G.shaftZ1 - G.shaftZ0) / 2 + 0.1 }, // puits
  ]);
  const lag = { x: (G.lagX0 + G.lagX1) / 2, y: (G.lagFloor + FY + 0.6) / 2, z: (G.lagZ0 + G.lagZ1) / 2, hx: (G.lagX1 - G.lagX0) / 2, hy: (FY + 0.6 - G.lagFloor) / 2, hz: (G.lagZ1 - G.lagZ0) / 2 };
  const shHX = (G.shaftX1 - G.shaftX0) / 2 - 0.15, shHZ = (G.shaftZ1 - G.shaftZ0) / 2 - 0.15;
  const shX = (G.shaftX0 + G.shaftX1) / 2, shZ = (G.shaftZ0 + G.shaftZ1) / 2;
  const air = (x, y, z) => {
    // salle : coins arrondis, voûte qui s'abaisse en berceau près des parois
    // (sauf au-dessus de la base de l'Ombre, adossée au coin nord-ouest)
    const dxz = rrect(Math.abs(x - KX) - HW, Math.abs(z - KZ) - HW, 2.5);
    const baseK = (1 - ss(271, 275, x)) * (1 - ss(160, 164, z));
    const ceil = 12.45 - 3.1 * (1 - baseK) * Math.pow(1 - ss(0, 5.5, -dxz), 2);
    let d = Math.max(dxz, y - ceil, FY - y);
    // tunnel d'entrée : arche (demi-largeur 5,5, clé de voûte 8,55) jusqu'au canyon
    if (x > 272) d = Math.min(d, Math.max(rrect(Math.abs(z - 165) - 5.5, y - 8.55, 2.7), FY - y, 274.5 - x));
    // puits : ouverture carrée aux angles adoucis, de la voûte au cratère
    d = Math.min(d, Math.max(rrect(Math.abs(x - shX) - shHX, Math.abs(z - shZ) - shHZ, 1.1), 9.5 - y));
    // lagon intérieur
    return Math.min(d, sdBox(x, y, z, lag));
  };
  const field = (x, y, z) => {
    const ar = air(x, y, z);
    if (ar < -2.4) return ar; // en plein dans l'air de la grotte
    // distance aux blocs, plafonnée à 2,5 m (seul le voisinage de la surface compte)
    let r = 2.5;
    for (let i = 0; i < boxes.length; i++) {
      const bb = boxes[i];
      if (Math.abs(x - bb.x) - bb.hx > 2.5 || Math.abs(y - bb.y) - bb.hy > 2.5 || Math.abs(z - bb.z) - bb.hz > 2.5) continue;
      const v = sdBox(x, y, z, bb); if (v < r) r = v;
    }
    let f = Math.min(-r, ar); // > 0 : roche (dans un bloc ET hors de l'air)
    if (f > -2.2 && f < 2.2) {
      const amp = ss(FY + 0.25, FY + 1.7, y);
      if (amp > 0) f += amp * (rockNoise(x, y, z) * 0.85 - 0.22);
    }
    return f;
  };
  const lin = (v) => Math.pow(Math.max(0, v), 2.2);
  const geo = surfaceNets({
    x0: 246, y0: -5, z0: 137, x1: 291.5, y1: 30.5, z1: 193, h: 0.72, field,
    // faces enterrées loin de toute cavité : invisibles, on ne les garde pas
    keep: (x, y, z) => !(y < terrainH(x, z) - 0.6 && air(x, y, z) > 1.3),
    color: (x, y, z, nx, ny, nz, o) => {
      const n = rockNoise(x * 0.6 + 40, y * 0.6, z * 0.6);
      const band = Math.sin(y * 1.55 + n * 2.4) * 0.5 + 0.5; // strates
      let r = 0.43 + band * 0.08 + n * 0.05, g = 0.39 + band * 0.07 + n * 0.04, b = 0.35 + band * 0.05 + n * 0.035;
      const inCave = y < 13 && Math.abs(x - KX) < 15.5 && Math.abs(z - KZ) < 15.5;
      if (ny > 0.8 && y < FY + 0.5) { // sol : poussière claire, flaques et zones humides plus sombres
        const wet = ss(-0.2, 0.6, rockNoise(x * 0.22 + 90, 0, z * 0.22));
        r = 0.5 - wet * 0.08 + n * 0.02; g = 0.45 - wet * 0.07 + n * 0.02; b = 0.39 - wet * 0.05 + n * 0.015;
        const sh = Math.hypot(x - shX, z - shZ); // mousse sous la lumière du puits
        const m = (1 - ss(3.5, 8.5, sh)) * ss(-0.5, 0.5, rockNoise(x * 0.3 - 20, 1, z * 0.3)) * 0.75;
        r += (0.3 - r) * m; g += (0.43 - g) * m; b += (0.2 - b) * m;
      } else if (inCave) { // voûte plus sombre (dégradé selon l'orientation), pied des parois sali
        const dk = (1 - 0.26 * ss(0.1, -0.9, ny)) * (0.84 + 0.16 * ss(FY, FY + 3, y));
        r *= dk; g *= dk; b *= dk * 1.03;
      }
      if (!inCave && ny > 0.5) { // dessus du cratère et de la falaise : mousse et herbe rase
        const m = Math.min(1, (ny - 0.5) * 2.4) * ss(-0.35, 0.15, n);
        r += (0.3 - r) * m; g += (0.45 - g) * m; b += (0.2 - b) * m;
      }
      if (x > 283.6 && y > FY) { r *= 1.12; g *= 1.1; b *= 1.08; } // falaise au soleil
      o[0] = lin(r); o[1] = lin(g); o[2] = lin(b);
    },
  });
  grottoExtra.push(geo);
  // bornes de la falaise est (QA : elle regarde l'océan)
  {
    const P = geo.attributes.position, sb = new THREE.Box3();
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      if (x > 282.5 && y > FY - 0.1 && z > 149 && z < 181) sb.expandByPoint(_dp.set(x, y, z));
    }
    grottoSkullBounds = sb;
  }
  // hauteur de la voûte au-dessus d'un point de la salle
  const ceilAt = (x, z) => { for (let y = FY + 2; y < 14; y += 0.1) if (field(x, y, z) > 0) return y; return 13; };
  const R = mulberry32(9071), rr = (a, b) => a + (b - a) * R();
  const blob = (...a) => grottoExtra.push(rockBlob(...a));
  // STALACTITES : grappes pendues à la voûte (hors du puits, de la base et de la cascade)
  for (let i = 0, n = 0; i < 400 && n < 46; i++) {
    const x = rr(KX - 12.6, KX + 12.6), z = rr(KZ - 12.6, KZ + 12.6);
    if (x > G.shaftX0 - 1.5 && x < G.shaftX1 + 1.5 && z > G.shaftZ0 - 1.5 && z < G.shaftZ1 + 1.5) continue;
    if (x < 272.5 && z < 161.5) continue;            // base de l'Ombre
    if (Math.hypot(x - 278.6, z - 153.7) < 2.5) continue; // cascade
    if (x > 276 && Math.abs(z - 165) < 6.5) continue; // arche d'entrée
    const cy = ceilAt(x, z); if (cy < 9.2) continue;
    const L = rr(0.9, 2.8) * (R() < 0.15 ? 1.6 : 1), w = rr(0.22, 0.5) * (0.6 + L * 0.2);
    blob(x, cy - L * 0.5 + 0.3, z, w, L * 0.5 + 0.35, w, 0x6e6861, i, { taper: 0.95, rough: 0.32 });
    if (R() < 0.5) { const L2 = L * rr(0.35, 0.6); blob(x + rr(-0.7, 0.7), cy - L2 * 0.5 + 0.25, z + rr(-0.7, 0.7), w * 0.6, L2 * 0.5 + 0.3, w * 0.6, 0x77716a, i + 50, { taper: 0.95, rough: 0.3 }); }
    n++;
  }
  // STALAGMITES et éboulis au pied des parois (emplacements libres de la salle)
  for (const [x, z, s] of [[281.2, 176.8, 1.0], [281.4, 174.7, 0.6], [256.9, 173.1, 0.7], [256.8, 177.2, 0.55], [280.6, 177.3, 0.5], [274.4, 177.4, 0.45]]) {
    blob(x, FY + s * 1.1, z, s * 0.55, s * 1.4, s * 0.55, 0x8a847c, x + z, { taper: -0.9, rough: 0.2 });
    blob(x + 0.5, FY + 0.1, z - 0.3, s * 0.5, s * 0.35, s * 0.45, 0x6f6a64, x * 3 + z, { rough: 0.3 });
  }
  // FALAISE : contreforts rocheux de part et d'autre de l'arche, éboulis au pied
  const archClamp = (p) => { // jamais dans le passage de l'arche (z 159,5-170,5, y < 9)
    if (p[0] > 281 && Math.abs(p[2] - 165) < 5.9 && p[1] < 9.1) {
      if (p[1] > 7.2) p[1] = 9.1; else p[2] = 165 + Math.sign(p[2] - 165 || 1) * 5.9;
    }
  };
  for (const [x, z, s] of [[286.6, 157.6, 0.9], [287.4, 156.2, 0.6], [286.4, 172.5, 1.0], [287.8, 174.2, 0.55], [288.6, 158.1, 0.45], [286.6, 178.0, 1.1], [286.6, 151.8, 1.0]])
    blob(x + 0.8, FY + s * 0.3, z, s * 0.8, s * 0.6, s * 0.7, 0x7f7a73, x + z * 3, { rough: 0.45, moss: 0.5, clamp: archClamp });
  // CRATÈRE : blocs éboulés et moussus autour du puits
  for (let i = 0, n = 0; i < 200 && n < 26; i++) {
    const x = rr(252, 281), z = rr(145, 185);
    if (x > G.shaftX0 - 2.6 && x < G.shaftX1 + 2.6 && z > G.shaftZ0 - 2.6 && z < G.shaftZ1 + 2.6) continue;
    const s = rr(0.6, 1.9);
    blob(x, 22.3 + s * 0.15, z, s * 1.2, s * 0.7, s, 0x7c766e, i * 1.3, { rough: 0.35, moss: 0.8 });
    n++;
  }
}
// La Plateforme : hauteurs du pont (dessous RIG_DY, dessus RIG_DT) — le POI
// est EN PLEINE MER (plus d'îlot dessous), les pieds s'ancrent sur les fonds.
const RIG_DY = 13.4, RIG_DT = 14.6;
// torchère de La Plateforme : flamme + lumière (animées dans updateWorld)
let rigFlare = null;
// animations vivantes des POI espions (cascade, bateau, bouées, radar,
// projecteurs…) : fonctions (dt, t) appelées depuis updateWorld
const spyFx = [];
function buildSpyPOI(p) {
  if (p.key === 'agency') {
    // ---- L'AGENCE : refonte totale extérieur + intérieur pour coller à
    // l'Agence de Fortnite (Chapitre 2 Saison 2) : grand bâtiment gris-beige
    // clair à bandes dorées, HAUTES FENÊTRES ÉTROITES en niches avec pilastres,
    // portique d'entrée à colonnes sur la façade sud avec fronton et enseigne
    // « THE AGENCY », braseros, tourniquets de sécurité, drapeaux GHOST bleus
    // aux quatre coins du toit, AILES EST/OUEST en retrait (silhouette en
    // gradins comme le vrai bâtiment), statue ATLAS chromée devant l'entrée,
    // HÉLIPAD SURÉLEVÉ au nord-est sur pilotis d'acier avec escalier. INTÉRIEUR
    // : ATRIUM CENTRAL OUVERT DU RDC AU TOIT (le « hollow centre ») en MARBRE
    // CLAIR brillant avec colonnes gris perle et bannières GHOST bleues,
    // statue dorée de Midas agenouillé tenant le globe au-dessus de sa tête
    // dans son bassin lumineux, bureau de Midas (chaise dorée) et salles de
    // réunion aux étages desservis par des ESCALIERS OUVERTS (RDC -> 1er ->
    // 2e -> 3e -> toit). Le COFFRE-FORT est au SOUS-SOL (AGENCY_BASE, voir
    // world.js) derrière la PORTE CIRCULAIRE DORÉE, avec son terminal de scan
    // d'empreinte.
    const A = AGENCY_BASE;
    const BX = p.x, BZ = p.z;                 // centre du bâtiment
    const LV = [9.05, 13.45, 17.85, 22.25, 26.65]; // base de chaque niveau + toit (LV[4], pour le palier de la dernière volée)
    // AGRANDISSEMENT : tout le plan (x, z) du bâtiment, des ailes, de l'hélipad et du parvis
    // est multiplié par K autour du centre (makeStructBox/hdeco/propBox appliquent AGX);
    // les positions posées à la main (lumières, bannières, coffres…) passent par X()/Z().
    const K = AGENCY_K;
    AGX = { k: K, X: (x) => BX + (x - BX) * K, Z: (z) => BZ + (z - BZ) * K };
    const X = AGX.X, Z = AGX.Z;
    // GRIS CLAIR : façade, sols, colonnes et soubassement en gris clair uniforme
    const FH = 4.4, WALL = 0xd6d9de, CORN = 0xb8bdc4, TRIML = 0xe6e9ed, GOLD = 0xffc400, GLASS = 0x27313f;
    const stoneM = () => matC(WALL, { roughness: 0.8 });
    // sol en gris clair brillant (hall et étages — plus aucun noir à l'Agence)
    const floorM = () => matC(0xdcdfe3, { roughness: 0.2, metalness: 0.0 });
    const oStone = { hp: 420, mat: 'stone' };
    // planchers : indestructibles (une grenade de garde faisait disparaître tout le hall)
    const oFloor = { indestructible: true, mat: 'stone' };
    curHouse = { boxes: [], deco: [], mesh: null };

    // ---- SOUS-SOL (cave du coffre-fort) : le terrain est creusé jusqu'à
    // 3,45 (world.js). Murs de cave épais (leur face interne affleure le bord
    // de la fouille, aucune bande de terrain ne dépasse), dalle au sol,
    // escalier de 12 marches qui descend du hall, coffre-fort au centre.
    const baseM = matC(0xc4c8ce, { metalness: 0.0, roughness: 0.7 });
    makeStructBox(BX, A.floor, BZ - 10, 26, 8.6 - A.floor, 1.0, baseM, { indestructible: true }); // mur nord
    makeStructBox(BX, A.floor, BZ + 10, 26, 8.6 - A.floor, 1.0, baseM, { indestructible: true }); // mur sud
    makeStructBox(BX - 13, A.floor, BZ, 1.0, 8.6 - A.floor, 20, baseM, { indestructible: true }); // mur ouest
    makeStructBox(BX + 13, A.floor, BZ, 1.0, 8.6 - A.floor, 20, baseM, { indestructible: true }); // mur est
    // dalle du sol de la cave (dessus à 3,65 : les marches y arrivent pile)
    makeStructBox(BX, A.floor, BZ, 25, 0.2, 19, matC(0xd2d5da, { metalness: 0.0, roughness: 0.5 }), { indestructible: true });
    // escalier : 12 marches de 0,45 qui descendent vers le nord, à l'ouest du
    // hall (trou dans la dalle du RDC : x -12,5..-8,5, z -9,5..+1)
    const stairM = matC(0xbfc3c9, { metalness: 0.0, roughness: 0.6 });
    for (let i = 0; i < 12; i++) {
      const top = LV[0] - 0.45 * (i + 1);
      makeStructBox(BX - 10.5, top - 0.9, BZ + 1.0 - (i + 0.5) * 0.85, 4, 0.9, 0.85, stairM, { indestructible: true });
      hdeco(BOX, 0x8a939f, BX - 10.5, top + 0.012, BZ + 1.0 - (i + 1) * 0.85 + 0.06, 3.9, 0.024, 0.08);
    }
    // Garde-corps sur le bord du trou, sans fermer son accès au sud.
    makeStructBox(BX - 8.45, LV[0], BZ - 4.3, 0.16, 1.02, 10.4, matC(0x9da9b4), { indestructible: true });
    hdeco(BOX, GOLD, BX - 8.45, LV[0] + 1.08, BZ - 4.3, 0.2, 0.08, 10.4);

    // SOUS-SOL B1 : couloir central/nord dégagé, archives au sud-ouest,
    // sécurité et équipements au sud-est. Les cloisons possèdent de vraies
    // ouvertures et restent sous la dalle du RDC.
    const FY = A.floor + 0.2, CH = 8.6 - FY;
    const partition = (x, z, w, d) => makeStructBox(BX + x, FY, BZ + z, w, CH, d, baseM, { indestructible: true });
    // Archives : entrée centrale de 3,3 m réels.
    partition(-6.95, 2, 3.1, 0.22);
    partition(-1.85, 2, 2.7, 0.22);
    makeStructBox(BX - 4.3, FY + 2.55, BZ + 2, 2.2, CH - 2.55, 0.22, baseM, { indestructible: true });
    partition(0, 5.7, 0.22, 7.6);
    // Local technique : porte à l'ouest, accessible depuis le couloir sud.
    partition(5, 2.5, 0.22, 1.2);
    partition(5, 7.4, 0.22, 4.2);
    makeStructBox(BX + 5, FY + 2.55, BZ + 4.2, 0.22, CH - 2.55, 2.2, baseM, { indestructible: true });
    partition(8.65, 2, 7.3, 0.22);
    // Poteaux alignés sous les colonnes du hall, socles et retombées de poutres.
    for (const x of [-5.5, 5.5]) for (const z of [-3, 3]) {
      if (x > 0 && z < 0) continue; // au nord-est, le mur porteur du coffre prend le relais
      makeStructBox(BX + x, FY, BZ + z, 0.52, CH, 0.52, baseM, { indestructible: true });
      hdeco(BOX, 0x8d99a4, BX + x, FY + 0.1, BZ + z, 0.7, 0.2, 0.7);
    }
    for (const z of [-3, 3]) {
      hdeco(BOX, 0xadb5bf, BX, 8.4, BZ + z, 25, 0.36, 0.5);
      const underside = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0x7e8a98 }));
      underside.position.set(BX, 8.205, Z(BZ + z)); underside.scale.set(25 * K, 0.025, 0.5 * K); scene.add(underside);
    }
    // Plinthes, joints de dalles et bande de guidage vers le coffre.
    for (const z of [-9.45, 9.45]) hdeco(BOX, 0x8997a4, BX, FY + 0.2, BZ + z, 24.8, 0.4, 0.08);
    for (let x = -12; x <= 12; x += 2) hdeco(BOX, 0xb5bec7, BX + x, FY + 0.009, BZ, 0.025, 0.018, 18.8);
    for (let z = -8; z <= 8; z += 2) hdeco(BOX, 0xb5bec7, BX, FY + 0.01, BZ + z, 24.8, 0.02, 0.025);
    for (const [x, z, w, d] of [[-5.8, -8.35, 6.2, 0.12], [-2.8, -5.6, 0.12, 5.6], [2.6, -2.8, 10.8, 0.12]]) hdeco(BOX, GOLD, BX + x, FY + 0.025, BZ + z, w, 0.025, d);
    // Réseaux au plafond : supports et raccords, jamais à hauteur de tête.
    for (const x of [-7.5, 3]) {
      hdeco(BOX, 0x718393, BX + x, 8.04, BZ, 0.16, 0.16, 18.3);
      for (const z of [-8, -4, 0, 4, 8]) hdeco(BOX, 0x505d69, BX + x, 8.29, BZ + z, 0.45, 0.5, 0.12);
    }
    hdeco(BOX, 0x8e9ba8, BX + 9.8, 8.1, BZ + 7.5, 3.5, 0.45, 0.7);
    // Luminaires émissifs fixés au plafond ; les lumières de la cave sont
    // réutilisées plus bas, sans multiplier les sources WebGL.
    for (const [x, z] of [[-10.5, -4], [-4, -5.8], [2, -1], [-4.5, 6.5], [8.8, 5.5]]) {
      hdeco(BOX, 0x64717e, BX + x, 8.46, BZ + z, 1.9, 0.18, 0.55);
      const lamp = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0xe2edff }));
      lamp.name = 'agency-basement-fixture';
      lamp.scale.set(1.7 * K, 0.04, 0.38 * K); lamp.position.set(X(BX + x), 8.34, Z(BZ + z)); scene.add(lamp);
    }
    const bSign = (text, x, y, z, width = 3.6, ry = 0) => {
      const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = Math.round(1024 * 0.68 / (width * K));
      const g = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
      g.fillStyle = '#344655'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffc400'; g.fillRect(0, h * 0.82, w, h * 0.1);
      g.fillStyle = '#f2f6ff'; g.font = `700 ${Math.floor(h * 0.43)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, w / 2, h * 0.43, w * 0.92);
      const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(width * K, 0.68), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
      sign.name = 'agency-basement-sign';
      sign.position.set(X(BX + x), y, Z(BZ + z)); sign.rotation.y = ry; scene.add(sign);
    };
    bSign('B1 · SECURITE', -6, 6.6, -9.43, 4.4);
    bSign('ARCHIVES', -4.1, 6.5, 1.86, 3.5, Math.PI);
    bSign('LOCAL TECHNIQUE', 4.86, 6.5, 4.1, 3.8, -Math.PI / 2);
    bSign('ACCES COFFRE →', 1.5, 6.6, -9.43, 4.8);
    // Archives : rayonnages métalliques, boîtes et classeurs. Les allées
    // restent larges ; aucune pile décorative devant une porte.
    for (const x of [-7.2, -2]) {
      for (const z of [4.4, 7.5]) {
        makeStructBox(BX + x, FY, BZ + z, 1.1, 2.5, 1.8, matC(0x86929d), { hp: 230, mat: 'metal' });
        for (let s = 0; s < 3; s++) {
          hdeco(BOX, 0xc7b28c, BX + x, FY + 0.4 + s * 0.7, BZ + z, 0.95, 0.48, 1.5);
          hdeco(BOX, 0xf2efdf, BX + x, FY + 0.42 + s * 0.7, BZ + z - 0.77, 0.45, 0.12, 0.025);
        }
      }
    }
    for (const x of [7, 9.3, 11.5]) {
      makeStructBox(BX + x, FY, BZ + 8.4, 1.4, 2.6, 1.1, matC(0x647484), { hp: 260, mat: 'metal' });
      for (let s = 0; s < 5; s++) hdeco(BOX, 0x30485b, BX + x, FY + 0.35 + s * 0.43, BZ + 7.82, 1.15, 0.22, 0.05);
    }
    makeStructBox(BX + 10, FY, BZ + 3.1, 3.6, 0.85, 1.05, matC(0x98a4ae), { hp: 250, mat: 'metal' });
    hdeco(BOX, 0x344655, BX + 10, FY + 1.22, BZ + 3.2, 2.2, 0.65, 0.16);
    hdeco(BOX, 0x76b8b4, BX + 10, FY + 1.22, BZ + 3.3, 1.95, 0.47, 0.025);
    // dalle du rez-de-chaussée (8,6 -> 9,05) avec le trou de l'escalier
    // (marbre clair brillant, comme le hall de l'Agence)
    const ceilingM = new THREE.MeshStandardMaterial({ color: 0xb9c2ce, roughness: 1, emissive: 0x748396, emissiveIntensity: 0.45 });
    const rdcSlab = (x, z, w, d) => {
      const c = makeStructBox(BX + x, 8.6, BZ + z, w, 0.45, d, floorM(), oFloor);
      // Sous-face neutre : le sol extérieur de l'éclairage hémisphérique
      // ne doit pas teinter le plafond intérieur en vert olive.
      const lining = new THREE.Mesh(BOX, ceilingM);
      lining.name = 'agency-basement-ceiling';
      lining.position.set(X(BX + x), 8.585, Z(BZ + z));
      lining.scale.set(w * K, 0.025, d * K); scene.add(lining);
      c.deco = [lining];
      return c;
    };
    rdcSlab(2.25, 0, 21.5, 20);          // partie est
    rdcSlab(-10.75, 5.5, 4.5, 9);       // bande ouest au sud du trou
    rdcSlab(-10.75, -9.75, 4.5, 0.5);   // bande ouest au nord du trou
    // seuil de la porte : la dalle du RDC s'étend sous l'épaisseur du mur sud
    makeStructBox(BX, 8.6, BZ + 10.375, 6, 0.45, 0.75, stoneM(), { indestructible: true });
    // soubassement (plinth) : terrasse de pierre autour du bâtiment qui masque
    // la pente du terrain entre la fouille du sous-sol et le plateau du POI
    // (le maillage terrain ne peut pas suivre la falaise verticale de la fouille,
    // il interpole sur 3,4 m : sans plinth, cette pente verte entrerait dans la
    // cave et se verrait derrière l'escalier). Le dessus dépasse le sol (9,0) de 3 cm : à la même hauteur, herbe et pierre clignotaient.
    makeStructBox(BX, A.floor, BZ + 12.25, 28, 9.03 - A.floor, 3.5, stoneM(), { indestructible: true });   // sud
    makeStructBox(BX, A.floor, BZ - 12.25, 28, 9.03 - A.floor, 3.5, stoneM(), { indestructible: true });   // nord
    makeStructBox(BX + 15.25, A.floor, BZ, 3.5, 9.03 - A.floor, 28, stoneM(), { indestructible: true });   // est
    makeStructBox(BX - 15.25, A.floor, BZ, 3.5, 9.03 - A.floor, 28, stoneM(), { indestructible: true });   // ouest

    // ---- MURS DU BÂTIMENT (4 niveaux, façade sud percée de la porte)
    const cN = [], cS = [], cE = [], cW = [];
    for (let f = 0; f < 4; f++) {
      const ly = LV[f];
      // niveau 0 : murs de 1,0 m d'épaisseur, alignés sur les murs de la cave
      // (sinon une fente verticale reste visible depuis le sous-sol, entre le
      // dessus du mur de cave et la face extérieure du mur du bâtiment)
      const th = f === 0 ? 1.0 : 0.5;
      cN[f] = makeStructBox(BX, ly, BZ - 10, 26, FH, th, stoneM(), oStone);
      // murs est/ouest : aux niveaux 0-1 ils sont percés de portes (hauteur 3,2, centrées sur z = +-7,6)
      // qui relient le bloc central aux ailes latérales. Ouest RDC : une seule porte (l'autre ouvrirait
      // sur l'escalier de la cave).
      const sideWall = (sx) => {
        if (f > 1) return makeStructBox(BX + sx * 13, ly, BZ, th, FH, 20, stoneM(), oStone);
        const doors = (sx < 0 && f === 0) ? [7.6] : [-7.6, 7.6];
        let z0 = -10, first = null;
        for (const dz of doors.concat([11.3])) {
          const z1 = dz > 10 ? 10 : dz - 1.3;
          if (z1 > z0 + 0.05) { const b = makeStructBox(BX + sx * 13, ly, BZ + (z0 + z1) / 2, th, FH, z1 - z0, stoneM(), oStone); first = first || b; }
          if (dz < 10) { makeStructBox(BX + sx * 13, ly + 3.2, BZ + dz, th, 1.2, 2.6, stoneM(), oStone); z0 = dz + 1.3; }
        }
        return first;
      };
      cE[f] = sideWall(1);
      cW[f] = sideWall(-1);
      if (f === 0) {
        // façade sud : grande porte centrale (x -3..3) + segments + linteau
        cS[f] = [makeStructBox(BX - 8, ly, BZ + 10, 10, FH, th, stoneM(), oStone), makeStructBox(BX + 8, ly, BZ + 10, 10, FH, th, stoneM(), oStone)];
        makeStructBox(BX, ly + 3.2, BZ + 10, 6, 1.2, th, stoneM(), oStone); // linteau de la porte
      } else cS[f] = [makeStructBox(BX, ly, BZ + 10, 26, FH, th, stoneM(), oStone)];
    }

    // ---- DALLES EN ANNEAU (niveaux 1-3 + toit) : chaque plancher ceinture
    // l'ATRIUM CENTRAL (trou x ±4,5, z ±4, ouvert du RDC au toit — la statue
    // de Midas monte au centre) et est percé du trou de l'escalier qui y
    // arrive. stairSide : côté du trou d'escalier ('E' : x 8..12,75,
    // 'O' : x -12,75..-8 ; trous z -5,5..5,5)
    const ringSlab = (y, stairSide) => {
      // bords affleurants aux murs (faces internes x ±12,75, z ±9,75) : aucune
      // fente sombre ne reste entre dalle et mur
      const mk = (cx, cz, w, d) => makeStructBox(BX + cx, y, BZ + cz, w, 0.45, d, floorM(), oFloor);
      if (stairSide === 'E') {
        mk(-8.625, 0, 8.25, 19.5);      // bande ouest (x -12,75..-4,5)
        mk(6.25, 0, 3.5, 19.5);        // bande est intérieure (x 4,5..8)
        mk(10.375, -7.625, 4.75, 4.25); // nord-est (x 8..12,75, z -9,75..-5,5)
        mk(10.375, 7.625, 4.75, 4.25);  // sud-est
      } else {
        mk(8.625, 0, 8.25, 19.5);       // bande est (x 4,5..12,75)
        mk(-6.25, 0, 3.5, 19.5);       // bande ouest intérieure (x -8..-4,5)
        mk(-10.375, -7.625, 4.75, 4.25); // nord-ouest (x -12,75..-8)
        mk(-10.375, 7.625, 4.75, 4.25);  // sud-ouest
      }
      mk(0, -6.875, 9, 5.75);           // nord de l'atrium (x -4,5..4,5, z -9,75..-4)
      mk(0, 6.875, 9, 5.75);            // sud de l'atrium (z 4..9,75)
    };
    ringSlab(LV[1] - 0.45, 'E'); // plancher du 1er (escalier RDC->1er à l'est)
    ringSlab(LV[2] - 0.45, 'O'); // plancher du 2e (escalier 1er->2e à l'ouest)
    ringSlab(LV[3] - 0.45, 'E'); // plancher du 3e (escalier 2e->3e à l'est)
    ringSlab(26.2, 'O');         // dalle de toit (escalier 3e->toit à l'ouest)

    // ---- ESCALIERS OUVERTS (façon Agence) : 4 volées alternées est/ouest,
    // 11 marches de 0,4 + palier d'arrivée qui s'aligne sur la dalle
    // supérieure. sgn -1 : monte vers le nord ; +1 : vers le sud.
    const stairM2 = matC(0xbfc3c9, { metalness: 0.0, roughness: 0.6 });
    const flight = (cx, sgn, f) => {
      for (let i = 0; i < 11; i++) {
        const top = LV[f] + 0.4 * (i + 1);
        makeStructBox(BX + cx, top - 0.9, BZ + sgn * (4.075 - 0.85 * i), 4, 0.9, 0.85, stairM2, { indestructible: true });
      }
      makeStructBox(BX + cx, LV[f + 1] - 0.45, BZ - sgn * 4.925, 4, 0.45, 1.15, stoneM(), oStone); // palier haut
    };
    flight(10.5, -1, 0);  // RDC -> 1er, à l'est, monte vers le sud
    flight(-10.5, 1, 1);  // 1er -> 2e, à l'ouest, monte vers le nord
    flight(10.5, -1, 2);  // 2e -> 3e, à l'est, monte vers le sud
    flight(-10.5, 1, 3);  // 3e -> toit, à l'ouest, monte vers le nord
    // Garde-corps ancrés SUR les dalles, pas dans le vide de l'atrium.
    // Le remplissage est solide ; le toit est protégé lui aussi.
    for (let f = 1; f <= 4; f++) {
      for (const [hx, hz, w, d] of [[0, -4.65, 9.4, 0.12], [0, 4.65, 9.4, 0.12], [-4.65, 0, 0.12, 9.4], [4.65, 0, 0.12, 9.4]]) {
        makeStructBox(BX + hx, LV[f], BZ + hz, w, 0.88, d, matC(0xaeb8c2), { indestructible: true });
        hdeco(BOX, GOLD, BX + hx, LV[f] + 1.02, BZ + hz, w === 0.12 ? 0.16 : w, 0.09, d === 0.12 ? 0.16 : d);
        for (let i = -2; i <= 2; i++) {
          hdeco(BOX, 0xe6e9ed, BX + hx + (w > d ? i * 2.15 : 0), LV[f] + 0.53, BZ + hz + (d > w ? i * 2.15 : 0), 0.14, 1.06, 0.14);
        }
      }
    }

    // ---- FENÊTRES ÉTROITES (comme la vraie Agence) : hautes niches verticales
    // en verre sombre à encadrement or, séparées par des PILASTRES de pierre,
    // avec meneaux dorés (3 panneaux par fenêtre)
    const win = (wall, u, f) => {
      const ly = LV[f], w = wall === 'N' || wall === 'S';
      // niveau 0 : murs de 1,0 m -> fenêtres affleurant la face extérieure
      const off = f === 0 ? (w ? 10.47 : 13.47) : (w ? 10.28 : 13.28);
      const px = w ? BX + u : (wall === 'E' ? BX + off : BX - off);
      const pz = w ? (wall === 'S' ? BZ + off : BZ - off) : BZ + u;
      const sx = w ? 1.15 : 0.14, sz = w ? 0.14 : 1.15;
      const col = (wall === 'N' ? cN : wall === 'S' ? cS : wall === 'E' ? cE : cW)[f];
      const par = Array.isArray(col) ? null : col;
      hdeco(BOX, GLASS, px, ly + 1.95, pz, sx, 3.1, sz, 0, 0, 0, par);
      hdeco(BOX, GOLD, px, ly + 0.5, pz, w ? 1.45 : 0.18, 0.14, w ? 0.18 : 1.45, 0, 0, 0, par); // allège or
      // meneaux : la fenêtre est divisée en 3 panneaux verticaux
      for (const m of [-0.38, 0.38]) {
        hdeco(BOX, WALL, px + (w ? m : 0), ly + 1.95, pz + (w ? 0 : m), w ? 0.06 : 0.14, 3.1, w ? 0.14 : 0.06, 0, 0, 0, par);
      }
    };
    for (let f = 0; f < 4; f++) {
      const usNS = [-10.5, -7, -3.5, 0, 3.5, 7, 10.5], usEW = [-6, -2, 2, 6];
      for (const u of usNS) { if (f === 0 && Math.abs(u) < 3) continue; win('N', u, f); win('S', u, f); }
      if (f > 1) for (const u of usEW) win('E', u, f), win('W', u, f); // niveaux 0-1 : face intérieure des ailes
    }
    // pilastres de pierre entre les fenêtres (rythme de façade de l'Agence)
    for (let f = 0; f < 4; f++) {
      const ly = LV[f];
      for (const u of [-8.75, -5.25, -1.75, 1.75, 5.25, 8.75]) {
        const off = f === 0 ? 10.44 : 10.25;
        hdeco(BOX, WALL, BX + u, ly + FH / 2, BZ - off, 0.55, FH, 0.14);
        hdeco(BOX, WALL, BX + u, ly + FH / 2, BZ + off, 0.55, FH, 0.14);
      }
      for (const u of [-4, 0, 4]) {
        const off = f === 0 ? 13.44 : 13.25;
        hdeco(BOX, WALL, BX + off, ly + FH / 2, BZ + u, 0.14, FH, 0.55);
        hdeco(BOX, WALL, BX - off, ly + FH / 2, BZ + u, 0.14, FH, 0.55);
      }
    }
    // bandes dorées entre les niveaux + corniche du toit
    for (const y of [13.45, 17.85, 22.25, 26.65]) {
      hdeco(BOX, CORN, BX, y - 0.22, BZ + 10.4, 26.8, 0.44, 0.36);
      hdeco(BOX, CORN, BX, y - 0.22, BZ - 10.4, 26.8, 0.44, 0.36);
      hdeco(BOX, CORN, BX + 13.4, y - 0.22, BZ, 0.36, 0.44, 20.8);
      hdeco(BOX, CORN, BX - 13.4, y - 0.22, BZ, 0.36, 0.44, 20.8);
    }
    // parapet du toit
    makeStructBox(BX, 26.65, BZ - 10, 26, 0.8, 0.5, stoneM(), oStone);
    makeStructBox(BX, 26.65, BZ + 10, 26, 0.8, 0.5, stoneM(), oStone);
    makeStructBox(BX + 13, 26.65, BZ, 0.5, 0.8, 20, stoneM(), oStone);
    makeStructBox(BX - 13, 26.65, BZ, 0.5, 0.8, 20, stoneM(), oStone);
    // garde-corps du bord du trou d'atrium, sur le toit : barres claires à liseré or
    for (const [hx, hz, w, d] of [[0, -4.18, 8.36, 0.1], [0, 4.18, 8.36, 0.1], [-4.18, 0, 0.1, 8.36], [4.18, 0, 0.1, 8.36]]) {
      hdeco(BOX, 0x9aa0a8, BX + hx, 27.0, BZ + hz, w, 0.8, d);
      hdeco(BOX, GOLD, BX + hx, 27.42, BZ + hz, w === 0.1 ? 0.14 : w, 0.08, d === 0.1 ? 0.14 : d);
    }

    // ---- COLONNES MASSIVES GRIS PERLE (comme la vraie Agence) : cylindres
    // clairs qui montent de niveau en niveau autour de l'atrium, encadrant
    // le corridor central et la statue — 4 par niveau (RDC et étages 1-3)
    for (let f = 0; f < 4; f++) {
      for (const [cx, cz] of [[-5.5, -3], [5.5, -3], [-5.5, 3], [5.5, 3]]) {
        hdeco(CYL_GEO, 0xb4b8be, BX + cx, LV[f] + FH / 2, BZ + cz, 0.8, FH, 0.8);
        propBox(BX + cx, LV[f], BZ + cz, 0.42, 0.42, FH); // colonne : solide
        hdeco(BOX, WALL, BX + cx, LV[f] + 0.08, BZ + cz, 1.15, 0.16, 1.15); // base
        hdeco(BOX, WALL, BX + cx, LV[f] + FH - 0.08, BZ + cz, 1.15, 0.16, 1.15); // chapiteau
      }
    }

    // ---- LAMBRIS CLAIR BAS (wainscot) le long des murs intérieurs de
    // chaque niveau (deux tons comme la vraie Agence : soubassement gris perle
    // + murs clairs) ; au RDC, la façade sud laisse la porte libre
    for (let f = 0; f < 4; f++) {
      const ly = LV[f];
      hdeco(BOX, 0xbfc3c9, BX, ly + 0.65, BZ - 9.78, 25.4, 1.3, 0.07); // mur nord
      hdeco(BOX, 0xbfc3c9, BX + 12.78, ly + 0.65, BZ, 0.07, 1.3, 19.4); // mur est
      hdeco(BOX, 0xbfc3c9, BX - 12.78, ly + 0.65, BZ, 0.07, 1.3, 19.4); // mur ouest
      if (f === 0) { // segments de part et d'autre de la porte (x -3..3)
        hdeco(BOX, 0xbfc3c9, BX - 7.875, ly + 0.65, BZ + 9.78, 9.75, 1.3, 0.07);
        hdeco(BOX, 0xbfc3c9, BX + 7.875, ly + 0.65, BZ + 9.78, 9.75, 1.3, 0.07);
      } else hdeco(BOX, 0xbfc3c9, BX, ly + 0.65, BZ + 9.78, 25.4, 1.3, 0.07); // mur sud
    }

    // ---- BANNIÈRES GHOST BLEUES suspendues dans l'atrium (niveaux 1-3,
    // comme les étendards bleus de la vraie Agence)
    {
      const bTex = canvasTex((g, s) => {
        g.fillStyle = '#1f3a8a'; g.fillRect(0, 0, s, s);
        g.strokeStyle = '#ffc400'; g.lineWidth = Math.floor(s * 0.035);
        g.strokeRect(s * 0.07, s * 0.05, s * 0.86, s * 0.9);
        // emblème GHOST : spectre arrondi avec deux yeux
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.arc(s / 2, s * 0.42, s * 0.2, Math.PI, 0);
        g.lineTo(s * 0.7, s * 0.62); g.lineTo(s * 0.62, s * 0.56);
        g.lineTo(s * 0.54, s * 0.62); g.lineTo(s * 0.46, s * 0.56);
        g.lineTo(s * 0.38, s * 0.62); g.lineTo(s * 0.3, s * 0.62);
        g.closePath(); g.fill();
        g.fillStyle = '#1f3a8a';
        g.beginPath(); g.arc(s * 0.44, s * 0.4, s * 0.035, 0, 7); g.arc(s * 0.56, s * 0.4, s * 0.035, 0, 7); g.fill();
      }, 128);
      const bMat = new THREE.MeshBasicMaterial({ map: bTex, side: THREE.DoubleSide });
      const banner = (x, y, z, ry) => {
        const b = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 3.3), bMat);
        b.position.set(X(x), y, Z(z)); b.rotation.y = ry; scene.add(b);
      };
      for (let f = 1; f <= 3; f++) {
        const y = LV[f] + 2.4;
        banner(BX, y, BZ - 4.6, 0); banner(BX, y, BZ + 4.6, Math.PI);
        banner(BX - 4.6, y, BZ, Math.PI / 2); banner(BX + 4.6, y, BZ, -Math.PI / 2);
      }
    }

    // ---- DRAPEAUX GHOST bleus aux quatre coins du toit
    for (const [fx, fz] of [[-11.5, -8.5], [11.5, -8.5], [-11.5, 8.5], [11.5, 8.5]]) {
      hdeco(BOX, 0xb2b7bd, BX + fx, 28.65, BZ + fz, 0.22, 4, 0.22);
      propBox(BX + fx, 26.65, BZ + fz, 0.16, 0.16, 4.4);
      hdeco(BOX, 0x1f3a8a, BX + fx + 1.1, 29.9, BZ + fz, 2.2, 1.4, 0.08);
      hdeco(BOX, 0xffffff, BX + fx + 1.1, 29.9, BZ + fz + 0.05, 0.7, 0.7, 0.02);
    }

    // ---- ATRIUM CENTRAL : statue dorée de Midas agenouillé (pose « Atlas » de
    // la vraie Agence : les deux bras tendus portent le globe au-dessus de la
    // tête), dressée dans son bassin rectangulaire lumineux au centre du hall
    // — l'atrium est ouvert du RDC au toit (le « hollow centre » de l'Agence),
    // la statue dépasse du 1er étage.
    {
      // bassin rectangulaire en pierre + eau lumineuse (le socle au milieu)
      hdeco(BOX, 0xa8adb4, BX, LV[0] + 0.35, BZ, 6.2, 0.7, 5.2);
      hdeco(BOX, 0x3fa9ff, BX, LV[0] + 0.71, BZ, 5.7, 0.08, 4.7); // eau : affleure au-dessus de la pierre (9,78 > 9,75)
      propBox(BX, LV[0], BZ, 3.1, 2.6, 0.8); // bassin : solide (bord haut de 0,8 : infranchissable)
      // anneau doré au sol autour du bassin (emblème du hall)
      hdeco(BOX, GOLD, BX, LV[0] + 0.03, BZ, 9.2, 0.06, 8.2);
      // socle blanc à degrés (posé sur le bassin : visible de 9,75 à 10,15)
      hdeco(BOX, 0xe6e8eb, BX, LV[0] + 0.88, BZ, 2.5, 0.25, 2.0);
      hdeco(BOX, 0xe6e8eb, BX, LV[0] + 1.13, BZ, 1.9, 0.25, 1.5);
      propBox(BX, LV[0] + 0.7, BZ, 0.95, 0.75, 0.45); // socle : solide (9,75-10,2)
      // statue (groupe scène, or métallique) : Midas agenouillé portant le
      // globe au-dessus de lui — origine du groupe = dessus du socle (10,15)
      const st = new THREE.Group();
      const gM = matC(0xffc400, { metalness: 0.85, roughness: 0.2 });
      const dM = matC(0x51607a, { metalness: 0.5 });
      addBox(st, 0.45, 0.9, 0.75, -0.42, 0.45, 0.15, gM);  // jambe agenouillée
      addBox(st, 0.45, 0.75, 0.45, 0.28, 0.375, -0.5, gM); // jambe avant pliée
      addBox(st, 1.3, 1.7, 0.7, 0, 1.75, -0.1, gM);        // torse dressé
      const aL = addBox(st, 0.35, 1.6, 0.35, -0.5, 3.1, -0.1, gM); aL.rotation.x = 0.35; // bras gauche vers le globe
      const aR = addBox(st, 0.35, 1.6, 0.35, 0.5, 3.1, -0.1, gM); aR.rotation.x = 0.35;  // bras droit
      addBox(st, 0.55, 0.6, 0.55, 0, 2.9, 0.05, dM);      // tête (costume sombre)
      addBox(st, 0.8, 0.16, 0.8, 0, 3.3, 0.05, gM);       // col du chapeau
      addBox(st, 1.1, 0.12, 1.1, 0, 3.38, 0.05, gM);      // bord du chapeau
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.85, 20, 14), matC(0x3fa9ff, { metalness: 0.3, roughness: 0.25, emissive: 0x0c3555, emissiveIntensity: 0.4 }));
      globe.position.set(0, 4.6, 0); globe.castShadow = true; st.add(globe);
      st.scale.setScalar(K); st.position.set(BX, LV[0] + 1.1, BZ); scene.add(st);
      // un rayon doré au sol au pied de la statue (les mains de Midas)
      hdeco(BOX, GOLD, BX, LV[0] + 0.035, BZ, 2.6, 0.06, 0.5);
      // éclairage de la statue depuis le bassin + projecteurs sous-marins cyan
      const stL = new THREE.PointLight(0xffd76e, 7, 16 * K); stL.position.set(BX, LV[0] + 4.5 * K, BZ); scene.add(stL);
      const uw1 = new THREE.PointLight(0x3fd0ff, 2.5, 7); uw1.position.set(X(BX - 2), LV[0] + 0.5, Z(BZ - 1.4)); scene.add(uw1);
      const uw2 = new THREE.PointLight(0x3fd0ff, 2.5, 7); uw2.position.set(X(BX + 2), LV[0] + 0.5, Z(BZ + 1.4)); scene.add(uw2);
    }

    // ---- INTÉRIEUR : accueil du RDC + aménagement des étages autour de l'atrium
    // tourniquets de sécurité blancs de part et d'autre de la porte (comme
    // l'entrée de la vraie Agence) avec bandeau LED vert
    for (const tx of [-2.6, 2.6]) {
      hdeco(BOX, 0xe6e8eb, BX + tx, LV[0] + 0.55, BZ + 8.3, 0.9, 1.1, 0.55);
      hdeco(BOX, 0x2bd94a, BX + tx, LV[0] + 1.05, BZ + 8.3, 0.7, 0.08, 0.05);
      propBox(BX + tx, LV[0], BZ + 8.3, 0.45, 0.28, 1.1);
    }
    // accueil (banque d'accueil) entre la porte et l'atrium, côté est du hall
    hdeco(BOX, 0x8a8f98, BX + 4.6, LV[0] + 0.5, BZ + 6.6, 3.2, 1.0, 0.9);
    hdeco(BOX, GOLD, BX + 4.6, LV[0] + 0.99, BZ + 6.6, 3.3, 0.08, 1.0);
    propBox(BX + 4.6, LV[0], BZ + 6.6, 1.6, 0.45, 1.0);
    hdeco(BOX, 0x46536e, BX + 4.6, LV[0] + 1.35, BZ + 7.15, 1.4, 0.8, 0.08);
    hdeco(BOX, 0x3fa9ff, BX + 4.6, LV[0] + 1.35, BZ + 7.1, 1.3, 0.7, 0.04);
    // 1er étage : BUREAU DE MIDAS (aile nord, face à l'atrium)
    hdeco(BOX, 0x8a8f98, BX - 1.4, LV[1] + 0.4, BZ - 6.5, 3.2, 0.8, 1.3);
    hdeco(BOX, GOLD, BX - 1.4, LV[1] + 0.79, BZ - 6.5, 3.3, 0.07, 1.4);
    propBox(BX - 1.4, LV[1], BZ - 6.5, 1.6, 0.65, 0.8);
    hdeco(BOX, 0x46536e, BX - 1.4, LV[1] + 1.15, BZ - 7.2, 2.0, 1.1, 0.08); // écran mural
    hdeco(BOX, 0x3fa9ff, BX - 1.4, LV[1] + 1.15, BZ - 7.14, 1.9, 1.0, 0.04);
    hdeco(CYL_GEO, 0x8a8f98, BX - 3.4, LV[1] + 0.3, BZ - 6.5, 0.7, 0.6, 0.7); // fauteuil de Midas
    propBox(BX - 3.4, LV[1], BZ - 6.5, 0.33, 0.33, 0.6);
    // 1er étage : SALLE DE RÉUNION (aile sud) — avec la CHAISE DORÉE de Midas
    // à la tête de la table, un coffre doré sur la table et deux lampes
    // suspendues en globes blancs (comme la salle de briefing de la vraie Agence)
    hdeco(BOX, 0xa8adb4, BX + 1.4, LV[1] + 0.36, BZ + 6.4, 3.4, 0.12, 1.5); // plateau
    hdeco(BOX, 0x8a8f98, BX + 1.4, LV[1] + 0.15, BZ + 6.4, 3.0, 0.3, 0.3);   // pied central
    propBox(BX + 1.4, LV[1], BZ + 6.4, 1.7, 0.75, 0.6);
    for (const s of [-1, 1]) { hdeco(BOX, 0x9aa1ab, BX + 1.4 + s * 1.1, LV[1] + 0.3, BZ + 5.3, 0.55, 0.6, 0.55); propBox(BX + 1.4 + s * 1.1, LV[1], BZ + 5.3, 0.27, 0.27, 0.6); } // chaises
    hdeco(BOX, GOLD, BX + 1.4, LV[1] + 1.0, BZ + 6.4, 0.7, 0.5, 0.45);      // coffre doré sur la table
    { const chL = new THREE.PointLight(0xffd76e, 2.5, 6); chL.position.set(X(BX + 1.4), LV[1] + 1.4, Z(BZ + 6.4)); scene.add(chL); }
    // chaise dorée de Midas à la tête sud de la table (l'icône de l'Agence)
    hdeco(CYL_GEO, GOLD, BX + 1.4, LV[1] + 0.3, BZ + 8.2, 0.55, 0.6, 0.55);
    hdeco(BOX, GOLD, BX + 1.4, LV[1] + 1.1, BZ + 8.55, 0.9, 1.0, 0.16);
    hdeco(BOX, GOLD, BX + 1.4, LV[1] + 0.62, BZ + 8.2, 0.8, 0.08, 0.6);
    propBox(BX + 1.4, LV[1], BZ + 8.2, 0.45, 0.4, 1.2);
    // lampes suspendues : globes blancs au bout de tiges gris perle
    for (const gx of [-0.6, 3.4]) {
      hdeco(BOX, 0xb2b7bd, BX + gx, LV[1] + 3.0, BZ + 6.4, 0.05, 1.4, 0.05);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), matC(0xf4f2ea, { emissive: 0xfff4d6, emissiveIntensity: 0.7 }));
      gl.position.set(X(BX + gx), LV[1] + 2.2, Z(BZ + 6.4)); scene.add(gl);
      const gll = new THREE.PointLight(0xfff0c8, 3, 8); gll.position.set(X(BX + gx), LV[1] + 2.2, Z(BZ + 6.4)); scene.add(gll);
    }
    // bancs blancs et jardinières le long des balcons des niveaux 1-3
    for (let f = 1; f <= 3; f++) {
      for (const s of [-1, 1]) {
        hdeco(BOX, 0xe6e8eb, BX + s * 7.5, LV[f] + 0.28, BZ + 8.6, 2.4, 0.55, 0.6); // banc blanc
        propBox(BX + s * 7.5, LV[f], BZ + 8.6, 1.2, 0.3, 0.5);
        hdeco(BOX, 0x8a8f98, BX + s * 7.5, LV[f] + 0.45, BZ + 7.4, 1.4, 0.9, 1.4); // jardinière
        hdeco(BOX, 0x2d5a35, BX + s * 7.5, LV[f] + 1.0, BZ + 7.4, 1.2, 0.5, 1.2); // plante
        propBox(BX + s * 7.5, LV[f], BZ + 7.4, 0.7, 0.7, 0.9);
      }
    }
    // 2e étage : postes d'agents (bureaux + écrans) dans les quatre coins
    for (const [wx, wz] of [[-6, -6.5], [6, -6.5], [-6, 6.5], [6, 6.5]]) {
      hdeco(BOX, 0xa8adb4, BX + wx, LV[2] + 0.4, BZ + wz, 1.8, 0.08, 0.9);
      hdeco(BOX, 0x8a8f98, BX + wx, LV[2] + 0.2, BZ + wz, 1.6, 0.4, 0.7);
      propBox(BX + wx, LV[2], BZ + wz, 0.9, 0.45, 0.8);
      hdeco(BOX, 0x46536e, BX + wx, LV[2] + 0.75, BZ + wz - 0.5, 1.3, 0.7, 0.06);
      hdeco(BOX, 0x3fa9ff, BX + wx, LV[2] + 0.75, BZ + wz - 0.46, 1.2, 0.6, 0.03);
    }
    // 3e étage : salon des agents (canapés + table basse + plantes)
    for (const s of [-1, 1]) {
      hdeco(BOX, 0x4a3826, BX, LV[3] + 0.35, BZ + s * 6.2, 4.4, 0.7, 1.1); // canapé
      propBox(BX, LV[3], BZ + s * 6.2, 2.2, 0.55, 0.7);
      hdeco(CYL_GEO, 0x2d5a35, BX + s * 8, LV[3] + 0.45, BZ + s * 6.2, 1.0, 0.9, 1.0); // plante
      propBox(BX + s * 8, LV[3], BZ + s * 6.2, 0.5, 0.5, 0.9);
    }
    hdeco(BOX, 0x8a8f98, BX, LV[3] + 0.3, BZ + 4.9, 1.6, 0.1, 0.9); // table basse
    propBox(BX, LV[3], BZ + 4.9, 0.8, 0.45, 0.35);

    // caméras de surveillance aux quatre coins du bâtiment
    for (const [cx2, cz2] of [[-12.8, -9.8], [12.8, -9.8], [-12.8, 9.8], [12.8, 9.8]]) {
      hdeco(BOX, 0x46536e, BX + cx2, 12.2, BZ + cz2, 0.5, 0.4, 0.8);
      hdeco(BOX, 0xff1e42, BX + cx2, 12.2, BZ + cz2 + (cz2 > 0 ? 0.42 : -0.42), 0.18, 0.18, 0.18);
    }

    // ---- AILES EST/OUEST (silhouette en gradins comme la vraie Agence) :
    // ailes basses de 2 niveaux collées aux flancs du bloc central, avec
    // toits plats sombres, fenêtres étroites et plaques GHOST dorées
    for (const s of [-1, 1]) {
      const wx = BX + s * 17; // centre d'aile : x ±17 (de 13 à 21)
      makeStructBox(BX + s * 21, 9.0, BZ, 1.0, 8.85, 20, stoneM(), oStone);   // mur extérieur (x ±21)
      makeStructBox(wx, 9.0, BZ - 10, 8, 8.85, 1.0, stoneM(), oStone);   // mur nord
      makeStructBox(wx, 9.0, BZ + 10, 8, 8.85, 1.0, stoneM(), oStone);   // mur sud
      // toit plat sombre (gravier) + corniche dorée
      makeStructBox(wx, 17.4, BZ, 8.5, 0.45, 21, stoneM(), oStone);
      hdeco(BOX, CORN, wx, 17.86, BZ, 8.4, 0.06, 20.9);
      hdeco(BOX, CORN, wx, 17.78, BZ + 10.15, 8.6, 0.4, 0.3);
      hdeco(BOX, CORN, wx, 17.78, BZ - 10.15, 8.6, 0.4, 0.3);
      // fenêtres étroites sur les deux niveaux, face extérieure (x ±21,5)
      for (let f = 0; f < 2; f++) {
        for (const u of [-6, -2, 2, 6]) {
          hdeco(BOX, GLASS, BX + s * 21.53, 11.0 + f * 4.4, BZ + u, 0.14, 3.1, 1.15);
          hdeco(BOX, GOLD, BX + s * 21.53, 9.5 + f * 4.4, BZ + u, 0.18, 0.14, 1.45);
        }
      }
      // plaque GHOST dorée au centre de l'aile
      hdeco(CYL_GEO, GOLD, BX + s * 21.56, 15.6, BZ, 1.1, 0.22, 1.1, 0, 0, Math.PI / 2);
      hdeco(BOX, 0x1f3a8a, BX + s * 21.6, 15.6, BZ, 0.06, 0.7, 0.7);
      // dalle du 1er étage dans l'aile (marbre clair, comme les mezzanines)
      makeStructBox(wx, 13.0, BZ, 7.5, 0.45, 19.5, floorM(), oStone);
      // fenêtres étroites sur les faces sud et nord de l'aile
      for (let f = 0; f < 2; f++) {
        for (const u of [-2.8, 0, 2.8]) {
          for (const zs of [10.53, -10.53]) {
            hdeco(BOX, GLASS, wx + u, 11.0 + f * 4.4, BZ + zs, 1.15, 3.1, 0.14);
            hdeco(BOX, GOLD, wx + u, 9.5 + f * 4.4, BZ + zs, 1.45, 0.14, 0.18);
          }
        }
      }
      // sol du rez-de-chaussée de l'aile (même dalle claire que le hall)
      makeStructBox(wx, 8.6, BZ, 7.5, 0.45, 19.5, floorM(), oStone);
      const wX = (dx) => wx + s * dx; // dx > 0 : vers l'extérieur de l'aile
      const desk = (x, z, ly, rot) => { // bureau + écran + chaise (rot : le bureau court selon z)
        hdeco(BOX, 0xa8adb4, x, ly + 0.8, z, 1.0, 0.08, 2.2);
        hdeco(BOX, 0x8a8f98, x, ly + 0.4, z, 0.9, 0.8, 2.0);
        hdeco(BOX, 0x46536e, x + s * 0.3, ly + 1.25, z, 0.06, 0.7, 1.3);
        hdeco(BOX, 0x3fa9ff, x + s * 0.26, ly + 1.25, z, 0.03, 0.6, 1.2);
        hdeco(BOX, 0x9aa1ab, x - s * 1.0, ly + 0.3, z, 0.55, 0.6, 0.55);
        propBox(x, ly, z, 0.55, 1.1, 0.85);
        propBox(x - s * 1.0, ly, z, 0.27, 0.27, 0.6); // chaise
      };
      if (s < 0) {
        // RDC ouest : ARMURERIE (râteliers d'armes le long du mur, caisses, coffre)
        for (const z of [-6.5, -2.2, 2.2, 6.5]) {
          hdeco(BOX, 0x929aa5, wX(3.4), 9.05 + 1.15, BZ + z, 0.35, 2.3, 3.2);
          for (let k = 0; k < 3; k++) hdeco(BOX, k % 2 ? GOLD : 0x59606b, wX(3.1), 9.05 + 1.0 + k * 0.5, BZ + z, 0.18, 0.12, 2.6);
          propBox(wX(3.4), 9.05, BZ + z, 0.35, 1.6, 2.3);
        }
        for (const [cx, cz] of [[0.5, -8], [0.5, -6.6], [-0.7, -8]]) { hdeco(BOX, 0x6b5a3a, wX(cx), 9.05 + 0.45, BZ + cz, 1.2, 0.9, 1.2); propBox(wX(cx), 9.05, BZ + cz, 0.6, 0.6, 0.9); }
        hdeco(BOX, 0x8a8f98, wX(0), 9.05 + 0.5, BZ + 0.5, 1.6, 1.0, 3.4); propBox(wX(0), 9.05, BZ + 0.5, 0.8, 1.7, 1.0); // table d'équipement
        spawnChest(X(wX(-0.5)), 9.05, Z(BZ + 5));
      } else {
        // RDC est : SALLE DES SERVEURS (deux rangées de baies avec voyants)
        for (const dx of [-1.6, 1.8]) for (const z of [-7.2, -4.4, -1.6, 1.2, 4.0, 6.8]) {
          if (dx < 0 && Math.abs(z) > 6) continue; // dégage les portes
          hdeco(BOX, 0x9aa3ae, wX(dx), 9.05 + 1.3, BZ + z, 1.1, 2.6, 1.9);
          hdeco(BOX, 0x6b7584, wX(dx), 9.05 + 1.3, BZ + z, 1.0, 2.4, 1.8);
          for (let k = 0; k < 4; k++) hdeco(BOX, k % 2 ? 0x3fff8a : 0x3fa9ff, wX(dx) - s * 0.56, 9.05 + 0.6 + k * 0.55, BZ + z, 0.04, 0.12, 1.4);
          propBox(wX(dx), 9.05, BZ + z, 0.55, 0.95, 2.6);
        }
        spawnChest(X(wX(3.2)), 9.05, Z(BZ + 0.2));
      }
      if (s < 0) {
        // 1er ouest : BUREAUX DES AGENTS (quatre postes le long du mur extérieur)
        for (const z of [-6.8, -2.3, 2.3, 6.8]) desk(wX(3.0), BZ + z, 13.45);
        hdeco(BOX, 0x2d5a35, wX(-1.0), 13.45 + 0.45, BZ + 0.0, 1.0, 0.9, 1.0); propBox(wX(-1.0), 13.45, BZ, 0.5, 0.5, 0.9);
      } else {
        // 1er est : SALLE DE BRIEFING (table holographique centrale + banquettes)
        hdeco(BOX, 0x8a8f98, wX(0), 13.45 + 0.4, BZ, 2.8, 0.8, 4.4);
        hdeco(BOX, 0x3fa9ff, wX(0), 13.45 + 0.85, BZ, 2.4, 0.06, 4.0);
        propBox(wX(0), 13.45, BZ, 1.4, 2.2, 0.85);
        for (const z of [-3.6, 3.6]) { hdeco(BOX, 0xe6e8eb, wX(0), 13.45 + 0.3, BZ + z, 2.6, 0.6, 0.7); propBox(wX(0), 13.45, BZ + z, 1.3, 0.35, 0.6); }
        hdeco(BOX, 0x46536e, wX(3.55), 13.45 + 1.8, BZ, 0.08, 1.8, 4.2); hdeco(BOX, 0x3fa9ff, wX(3.5), 13.45 + 1.8, BZ, 0.04, 1.6, 4.0); // écran mural
        const hl = new THREE.PointLight(0x5fb4ff, 3, 8); hl.position.set(X(wX(0)), 14.9, Z(BZ)); scene.add(hl);
      }
      // éclairage intérieur de l'aile
      const wingL = new THREE.PointLight(0xffe0b8, 5, 14 * K); wingL.position.set(X(wx), 15.8, BZ); scene.add(wingL);
    }

    // ---- AMÉNAGEMENT DÉTAILLÉ DES PIÈCES (tout en décor fusionné ; seuls les
    // meubles massifs ont une collision, posés hors des circuits des gardes)
    {
      const L0 = LV[0], L1 = LV[1], L2 = LV[2], L3 = LV[3];
      const hb = (hex, x, y, z, w, h, d) => hdeco(BOX, hex, BX + x, y + h / 2, BZ + z, w, h, d);
      const solid = (x, y, z, w, d, h) => propBox(BX + x, y, BZ + z, w / 2, d / 2, h);
      const WOOD = S(M.WOOD, 0x5a3a22), WOODL = S(M.WOOD, 0x9a6b44), CLOTH = (c) => S(M.CLOTH, c), METAL = S(M.IRON, 0x8d96a1);
      // éléments lumineux (écrans, lampes, voyants) : un seul maillage non éclairé
      const glowG = [];
      const glow = (hex, x, y, z, w, h, d) => {
        const g = BOX.clone(); g.scale(w * K, h, d * K); g.translate(X(BX + x), y, Z(BZ + z));
        const c = hcol(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
        g.setAttribute('color', new THREE.BufferAttribute(a, 3)); glowG.push(g);
      };
      // pseudo-hasard stable (mêmes couleurs de livres à chaque partie)
      let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const BOOK = [0x8a2f2a, 0x2f4f7a, 0x3f6b3a, 0xc9a24a, 0x6b4a7a, 0xe6dccb, 0x2b2b30, 0xb8664a];
      const bookcase = (x, y, z, w, ry = 0) => { // bibliothèque contre un mur nord/sud (ry = 0 : face au sud)
        const s = ry ? -1 : 1;
        hb(WOOD, x, y, z, w, 2.6, 0.45);
        for (let k = 0; k < 4; k++) {
          const sy = y + 0.12 + k * 0.62;
          hb(WOODL, x, sy, z + s * 0.02, w - 0.1, 0.05, 0.4);
          let bx = x - w / 2 + 0.12;
          while (bx < x + w / 2 - 0.15) {
            const bw = 0.06 + rnd() * 0.07, bh = 0.32 + rnd() * 0.18;
            if (rnd() > 0.08) hb(BOOK[(rnd() * BOOK.length) | 0], bx + bw / 2, sy + 0.05, z + s * 0.05, bw, bh, 0.3);
            bx += bw + 0.012;
          }
        }
        hb(WOOD, x, y + 2.6, z, w + 0.1, 0.08, 0.5);
      };
      const plantPot = (x, y, z, big = 1) => {
        hdeco(CYL_GEO, S(M.STONE, 0xe6e8eb), BX + x, y + 0.35 * big, BZ + z, 0.7 * big, 0.7 * big, 0.7 * big);
        hdeco(CYL_GEO, 0x3a2a1c, BX + x, y + 0.71 * big, BZ + z, 0.6 * big, 0.03, 0.6 * big);
        for (let k = 0; k < 5; k++) {
          const a = k * 1.26, r = 0.18 * big;
          hdeco(SPH_GEO, S(M.LEAF, k % 2 ? 0x3f7a3a : 0x4f8f45), BX + x + Math.cos(a) * r, y + (0.95 + (k % 3) * 0.22) * big, BZ + z + Math.sin(a) * r, 0.55 * big, 0.6 * big, 0.55 * big);
        }
        solid(x, y, z, 0.7 * big, 0.7 * big, 1.2 * big);
      };
      const chair = (x, y, z, face, hex = CLOTH(0x3a4a5e)) => { // chaise de bureau : face = direction regardée (0 N, 1 E, 2 S, 3 O)
        const dx = [0, 1, 0, -1][face], dz = [-1, 0, 1, 0][face];
        hb(hex, x, y + 0.42, z, 0.5, 0.08, 0.5);
        hb(hex, x - dx * 0.24, y + 0.5, z - dz * 0.24, dz ? 0.5 : 0.07, 0.55, dx ? 0.5 : 0.07);
        hb(0x2b2f36, x, y + 0.05, z, 0.06, 0.37, 0.06);
        hb(0x2b2f36, x, y, z, 0.5, 0.05, 0.08); hb(0x2b2f36, x, y, z, 0.08, 0.05, 0.5);
        solid(x, y, z, 0.5, 0.5, 0.95);
      };
      const frame = (x, y, z, w, h, axis, hex) => { // tableau au mur (axis 'z' : mur nord/sud)
        const d = 0.05;
        hb(S(M.TRIM, 0xc9a24a), x, y, z, axis === 'z' ? w + 0.14 : d, h + 0.14, axis === 'z' ? d : w + 0.14);
        hb(hex, x + (axis === 'x' ? Math.sign(-x) * 0.03 : 0), y + 0.07, z + (axis === 'z' ? Math.sign(-z) * 0.03 : 0), axis === 'z' ? w : d, h, axis === 'z' ? d : w);
      };

      // dallage de marbre : joints fins sur chaque dalle (jamais au-dessus d'un trou)
      const joints = (y, rects) => {
        for (const [x0, x1, z0, z1] of rects) {
          for (let x = Math.ceil(x0 / 2.5) * 2.5; x < x1 - 0.2; x += 2.5) if (x > x0 + 0.2) hb(0xc3c8cf, x, y, (z0 + z1) / 2, 0.035, 0.012, z1 - z0);
          for (let z = Math.ceil(z0 / 2.5) * 2.5; z < z1 - 0.2; z += 2.5) if (z > z0 + 0.2) hb(0xc3c8cf, (x0 + x1) / 2, y, z, x1 - x0, 0.012, 0.035);
        }
      };
      const ringRects = (side) => {
        const m = side === 'E' ? 1 : -1, R = [[-12.75, -4.5, -9.75, 9.75], [4.5, 8, -9.75, 9.75], [8, 12.75, -9.75, -5.5], [8, 12.75, 5.5, 9.75], [-4.5, 4.5, -9.75, -4], [-4.5, 4.5, 4, 9.75]];
        return R.map(([a, b, c, d]) => m > 0 ? [a, b, c, d] : [-b, -a, c, d]);
      };
      joints(L0 + 0.004, [[-8.45, 12.75, -9.5, 9.5], [-12.5, -8.45, 1.1, 9.5]]);
      joints(L1 + 0.004, ringRects('E')); joints(L2 + 0.004, ringRects('O')); joints(L3 + 0.004, ringRects('E'));
      // plafonniers : dalles lumineuses sous chaque plancher (hors atrium et trémies)
      for (let f = 0; f < 4; f++) {
        const m = (f + 1) % 2 ? 1 : -1, y = LV[f + 1] - 0.47;
        for (const [x, z] of [[-8.5, -7], [-8.5, 0], [-8.5, 7], [6.2, -7], [6.2, 7], [0, -7], [0, 7], [10.4, -7.6], [10.4, 7.6]]) {
          hb(0xd6dbe2, m * x, y - 0.02, z, 2.2, 0.03, 0.8);
          glow(0xf4f8ff, m * x, y - 0.04, z, 2.0, 0.02, 0.6);
        }
      }
      // escaliers : nez de marche dorés et contremarches plus sombres
      for (const [cx, sgn, f] of [[10.5, -1, 0], [-10.5, 1, 1], [10.5, -1, 2], [-10.5, 1, 3]]) {
        for (let i = 0; i < 11; i++) {
          const zc = sgn * (4.075 - 0.85 * i), top = LV[f] + 0.4 * (i + 1), front = zc + sgn * 0.425;
          hb(GOLD, cx, top - 0.005, front - sgn * 0.04, 3.9, 0.02, 0.07);
          hb(0xaab2bc, cx, top - 0.4, front + sgn * 0.004, 3.85, 0.38, 0.01);
        }
      }

      // == HALL (RDC) ==
      // salon d'attente à l'ouest : canapé bleu, fauteuils, table basse, lampadaire, tapis
      hb(CLOTH(0x22335c), -10.6, L0, 3.8, 3.9, 0.02, 4.3);
      hb(CLOTH(0xc9a24a), -10.6, L0 + 0.005, 3.8, 3.6, 0.02, 0.06);
      hb(CLOTH(0x2c4a7a), -11.95, L0, 3.8, 0.9, 0.45, 3.0); hb(CLOTH(0x2c4a7a), -12.3, L0 + 0.45, 3.8, 0.3, 0.55, 3.0);
      for (const z of [2.2, 5.4]) hb(CLOTH(0x23406b), -11.95, L0, z, 0.95, 0.65, 0.22);
      for (const z of [3.05, 4.55]) hb(CLOTH(0x3b5b8f), -11.85, L0 + 0.45, z, 0.6, 0.12, 1.35);
      solid(-11.95, L0, 3.8, 1.0, 3.3, 0.95);
      hb(WOOD, -10.25, L0, 3.8, 0.95, 0.38, 1.6); hb(S(M.STONE, 0xf0efe9), -10.25, L0 + 0.38, 3.8, 1.0, 0.05, 1.65);
      hb(GOLD, -10.25, L0 + 0.43, 3.4, 0.3, 0.12, 0.2); hb(0xe6dccb, -10.3, L0 + 0.43, 4.2, 0.45, 0.03, 0.32);
      solid(-10.25, L0, 3.8, 1.0, 1.65, 0.45);
      for (const z of [2.4, 5.2]) {
        hb(CLOTH(0x8a2f2a), -8.95, L0, z, 0.85, 0.45, 0.85); hb(CLOTH(0x8a2f2a), -8.6, L0 + 0.45, z, 0.18, 0.5, 0.85);
        for (const s of [-1, 1]) hb(CLOTH(0x7a2622), -8.95, L0 + 0.45, z + s * 0.36, 0.7, 0.2, 0.13);
        solid(-8.95, L0, z, 0.85, 0.85, 0.95);
      }
      hb(0x2b2f36, -12.1, L0, 1.55, 0.35, 0.04, 0.35); hb(0x9aa0a8, -12.1, L0, 1.55, 0.05, 1.7, 0.05);
      hb(S(M.CLOTH, 0xf2ead6), -12.1, L0 + 1.6, 1.55, 0.45, 0.35, 0.45); glow(0xffe6b0, -12.1, L0 + 1.62, 1.55, 0.3, 0.06, 0.3);
      // vitrines le long du mur nord : lingots, gemme, mallette, statuette dorée
      for (const [vx, item] of [[-3.6, 0], [0, 1], [3.6, 2]]) {
        hb(0x8a8f98, vx, L0, -9.05, 2.2, 0.95, 0.8); hb(GOLD, vx, L0 + 0.95, -9.05, 2.25, 0.05, 0.85);
        hb(S(GLASS_ID, 0xd8eef8), vx, L0 + 1.0, -9.05, 2.1, 0.75, 0.72);
        hb(0x2b2f36, vx, L0 + 1.75, -9.05, 2.2, 0.04, 0.8);
        if (item === 0) for (let k = 0; k < 6; k++) hb(GOLD, vx - 0.5 + (k % 3) * 0.5, L0 + 1.0 + Math.floor(k / 3) * 0.13, -9.05, 0.42, 0.12, 0.22);
        if (item === 1) { hb(0xe6e8eb, vx, L0 + 1.0, -9.05, 0.4, 0.25, 0.4); glow(0x5fe0ff, vx, L0 + 1.42, -9.05, 0.26, 0.26, 0.26); }
        if (item === 2) { hb(0x2b2f36, vx - 0.35, L0 + 1.0, -9.05, 0.7, 0.45, 0.16); hb(GOLD, vx - 0.35, L0 + 1.46, -9.05, 0.24, 0.04, 0.06); hb(GOLD, vx + 0.55, L0 + 1.0, -9.05, 0.22, 0.5, 0.22); hb(GOLD, vx + 0.55, L0 + 1.55, -9.05, 0.14, 0.14, 0.14); }
        glow(0xfff4d6, vx, L0 + 1.72, -9.05, 1.8, 0.02, 0.5);
        solid(vx, L0, -9.05, 2.2, 0.8, 1.8);
      }
      // grand écran de surveillance au mur nord : carte du monde et points d'alerte
      hb(0x2b3340, 0, L0 + 1.95, -9.68, 9.2, 2.3, 0.1);
      glow(0x0d2a4a, 0, L0 + 3.1, -9.62, 8.8, 1.95, 0.02);
      for (const [mx, my, mw, mh] of [[-3.2, 0.25, 1.6, 0.7], [-2.6, -0.45, 0.7, 0.8], [-0.3, 0.35, 1.0, 0.55], [0.2, -0.3, 0.8, 0.75], [1.9, 0.3, 2.2, 0.8], [3.3, -0.55, 0.8, 0.4]]) glow(0x2f7fbf, mx, L0 + 3.1 + my, -9.6, mw, mh, 0.02);
      for (const [mx, my, c] of [[-2.9, 0.4, 0xff3b3b], [0.4, 0.1, 0xffc400], [2.6, 0.5, 0xff3b3b], [-2.4, -0.6, 0x3fff8a]]) glow(c, mx, L0 + 3.1 + my, -9.59, 0.14, 0.14, 0.02);
      for (let k = -4; k <= 4; k++) glow(0x16426e, k, L0 + 3.1, -9.605, 0.015, 1.9, 0.01);
      // portique de sécurité à l'entrée (on passe au centre)
      for (const s of [-1, 1]) { hb(0xd9dde2, s * 0.95, L0, 8.75, 0.22, 2.3, 0.5); solid(s * 0.95, L0, 8.75, 0.22, 0.5, 2.3); }
      hb(0xd9dde2, 0, L0 + 2.3, 8.75, 2.12, 0.22, 0.5); glow(0x3fff8a, 0, L0 + 2.42, 8.5, 0.5, 0.06, 0.02);
      // horloges des fuseaux horaires au-dessus de l'accueil
      for (const [k, cx2] of [[0, 3.4], [1, 4.6], [2, 5.8]]) {
        hdeco(CYL_GEO, 0xf2efe6, BX + cx2, L0 + 3.2, BZ + 9.42, 0.75, 0.06, 0.75, Math.PI / 2);
        hb(0x2b2f36, cx2, L0 + 3.2, 9.38, 0.04, 0.28, 0.01);
        hdeco(BOX, 0x2b2f36, BX + cx2, L0 + 3.2, BZ + 9.38, 0.04, 0.2, 0.01, 0, 0, 0.6 + k * 1.3);
      }
      // grandes plantes dans les angles du hall
      plantPot(11.8, L0, -8.8, 1.3); plantPot(11.8, L0, 8.8, 1.3); plantPot(-4.3, L0, 8.8, 1.1);

      // == 1er : BUREAU DE MIDAS (nord) + SALLE DE RÉUNION (sud) ==
      hb(CLOTH(0x7a5a14), -1.4, L1, -6.5, 6, 0.02, 3.2); hb(CLOTH(0xc9a24a), -1.4, L1 + 0.005, -6.5, 5.6, 0.02, 2.8);
      hb(CLOTH(0x7a5a14), -1.4, L1 + 0.01, -6.5, 5.2, 0.02, 2.4);
      bookcase(1.5, L1, -9.47, 1.9); bookcase(3.5, L1, -9.47, 1.9); solid(2.5, L1, -9.47, 4.0, 0.5, 2.7);
      frame(-1.4, L1 + 2.2, -9.7, 2.2, 1.4, 'z', 0x8a6a1a); hb(GOLD, -1.4, L1 + 2.5, -9.66, 0.6, 0.8, 0.02);
      hdeco(SPH_GEO, 0x3f7fc0, BX + 3.8, L1 + 1.15, BZ - 5.2, 0.6, 0.6, 0.6); hdeco(SPH_GEO, S(M.LEAF, 0x5f9f4f), BX + 3.75, L1 + 1.2, BZ - 5.15, 0.4, 0.3, 0.45);
      hb(GOLD, 3.8, L1, -5.2, 0.08, 0.85, 0.08); hb(WOOD, 3.8, L1, -5.2, 0.5, 0.06, 0.5); solid(3.8, L1, -5.2, 0.5, 0.5, 1.5);
      glow(0xffd76e, -2.2, L1 + 0.9, -6.4, 0.18, 0.25, 0.18); hb(GOLD, -2.2, L1 + 0.8, -6.4, 0.05, 0.12, 0.05);
      for (const s of [-1, 1]) chair(1.4 + s * 1.1, L1, 7.5, 0);
      for (const z of [5.9, 6.9]) { chair(-0.75, L1, z, 1); chair(3.55, L1, z, 3); }
      hb(S(GLASS_ID, 0xd8eef8), 0.6, L1 + 0.42, 6.4, 0.12, 0.3, 0.12); hb(S(GLASS_ID, 0xd8eef8), 2.2, L1 + 0.42, 6.4, 0.12, 0.3, 0.12);
      hb(0x2b3340, -3.3, L1 + 1.0, 9.68, 2.2, 1.4, 0.08); glow(0x123a5c, -3.3, L1 + 1.7, 9.63, 2.0, 1.2, 0.02);
      for (const [bx2, h2] of [[-3.9, 0.4], [-3.5, 0.7], [-3.1, 0.55], [-2.7, 0.9]]) glow(0xffc400, bx2, L1 + 1.25 + h2 / 2, 9.61, 0.22, h2, 0.01);
      // ailes du 1er : bureaux des agents (ouest) et salle de briefing (est)
      for (const s of [-1, 1]) for (const z of [-9.15, 9.15]) for (let k = 0; k < 4; k++) {
        const cx3 = s * (14.4 + k * 1.0);
        hb(METAL, cx3, L1, z, 0.9, 1.35, 0.55);
        for (let d = 0; d < 3; d++) { hb(0x7d8692, cx3, L1 + 0.2 + d * 0.42, z - Math.sign(z) * 0.28, 0.8, 0.34, 0.01); hb(0x2b2f36, cx3, L1 + 0.34 + d * 0.42, z - Math.sign(z) * 0.29, 0.25, 0.04, 0.02); }
      }
      for (const s of [-1, 1]) for (const z of [-9.15, 9.15]) solid(s * 15.9, L1, z, 4.0, 0.6, 1.4);
      for (const z of [-4.55, 0, 4.55]) hb(CLOTH(0x52627a), -19.8, L1, z, 1.4, 1.35, 0.08);
      for (const z of [-6.8, -2.3, 2.3, 6.8]) { glow(0xffe6b0, -19.6, L1 + 1.05, z - 0.8, 0.14, 0.1, 0.14); hb(0xe6dccb, -19.7, L1 + 0.85, z + 0.5, 0.35, 0.04, 0.45); }
      hb(0xe6e8eb, -14.2, L1, 0, 0.45, 1.1, 0.45); hb(S(M.PANE, 0x7fc8ff), -14.2, L1 + 1.1, 0, 0.36, 0.45, 0.36); solid(-14.2, L1, 0, 0.5, 0.5, 1.6);
      for (const z of [-1.4, 0, 1.4]) { chair(15.1, L1, z, 1, CLOTH(0x2b2f36)); chair(18.9, L1, z, 3, CLOTH(0x2b2f36)); }
      for (const r of [0.6, 1.0]) glow(0x5fd0ff, 17, L1 + 1.5 + r * 0.6, 0, r * 2, 0.02, 0.04), glow(0x5fd0ff, 17, L1 + 1.5 + r * 0.6, 0, 0.04, 0.02, r * 2);
      glow(0x9fe8ff, 17, L1 + 1.3, 0, 0.5, 0.5, 0.5);

      // == 2e : OPEN SPACE DES AGENTS ==
      for (const [wx, wz] of [[-6, -6.5], [6, -6.5], [-6, 6.5], [6, 6.5]]) {
        chair(wx, L2, wz + 0.95, 0);
        hb(0x2b2f36, wx - 0.3, L2 + 0.44, wz, 0.7, 0.03, 0.22);
        glow(0xffe6b0, wx + 0.75, L2 + 0.75, wz - 0.2, 0.16, 0.1, 0.16); hb(0x2b2f36, wx + 0.75, L2 + 0.44, wz - 0.2, 0.04, 0.3, 0.04);
        hb(0xf2efe6, wx + 0.45, L2 + 0.44, wz + 0.15, 0.3, 0.05, 0.4);
      }
      hb(0xe6e8eb, 0, L2, 9.25, 1.3, 1.0, 0.8); hb(0x2b2f36, 0, L2 + 1.0, 9.25, 1.2, 0.08, 0.7); glow(0x3fff8a, 0.45, L2 + 0.85, 8.84, 0.12, 0.06, 0.02); solid(0, L2, 9.25, 1.3, 0.8, 1.1);
      hb(0xe6e8eb, 2.3, L2, 9.35, 0.45, 1.1, 0.45); hb(S(M.PANE, 0x7fc8ff), 2.3, L2 + 1.1, 9.35, 0.36, 0.45, 0.36); solid(2.3, L2, 9.35, 0.5, 0.5, 1.6);
      hb(0xb08a5a, -2.4, L2 + 1.0, 9.69, 2.4, 1.4, 0.05);
      for (let k = 0; k < 9; k++) hb([0xfff4b0, 0xf2efe6, 0xffd0d0, 0xd0e6ff][k % 4], -3.3 + (k % 3) * 0.85 + (k > 5 ? 0.2 : 0), L2 + 1.25 + Math.floor(k / 3) * 0.4, 9.66, 0.32, 0.28, 0.01);
      hb(0x2b3340, 1.8, L2 + 1.05, -9.69, 3.4, 1.9, 0.08); glow(0x0f2f4f, 1.8, L2 + 2.0, -9.64, 3.2, 1.7, 0.02);
      for (let k = 0; k < 5; k++) glow(k === 2 ? 0xff3b3b : 0x3fa9ff, 0.6 + k * 0.6, L2 + 2.4 - (k % 2) * 0.5, -9.62, 0.4, 0.22, 0.01);
      plantPot(-7, L2, -9.1, 0.9);

      // == 3e : SALON DES AGENTS ==
      for (const s of [-1, 1]) hb(CLOTH(0x6b2f2f), 0, L3, s * 6.0, 6.2, 0.02, 2.4), hb(CLOTH(0xc9a24a), 0, L3 + 0.004, s * 6.0, 5.8, 0.02, 2.0), hb(CLOTH(0x6b2f2f), 0, L3 + 0.008, s * 6.0, 5.6, 0.02, 1.8);
      hb(WOOD, 0, L3, 9.25, 6.2, 1.05, 0.7); hb(S(M.STONE, 0x2b2f36), 0, L3 + 1.05, 9.25, 6.4, 0.06, 0.85); solid(0, L3, 9.25, 6.2, 0.8, 1.15);
      for (const x of [-2.1, -0.7, 0.7, 2.1]) { hb(0x2b2f36, x, L3, 8.35, 0.08, 0.75, 0.08); hb(CLOTH(0x8a2f2a), x, L3 + 0.75, 8.35, 0.42, 0.08, 0.42); hb(GOLD, x, L3 + 0.3, 8.35, 0.32, 0.03, 0.32); }
      for (let k = 0; k < 2; k++) {
        hb(WOODL, 0, L3 + 1.6 + k * 0.6, 9.62, 5, 0.05, 0.25);
        for (let b = 0; b < 12; b++) glow([0xc98a1c, 0x3f8f3a, 0x9fe8ff, 0x8a2f2a][(b + k) % 4], -2.3 + b * 0.42, L3 + 1.8 + k * 0.6, 9.6, 0.1, 0.3, 0.1);
      }
      hb(0x1a1d22, 0, L3 + 1.25, -9.69, 4.4, 2.4, 0.08); glow(0x1f3a8a, 0, L3 + 2.45, -9.64, 4.2, 2.2, 0.02); glow(0xffffff, 0, L3 + 2.5, -9.62, 0.7, 0.7, 0.01);
      bookcase(-3.6, L3, -9.47, 1.8); bookcase(3.6, L3, -9.47, 1.8); solid(-3.6, L3, -9.47, 1.9, 0.5, 2.7); solid(3.6, L3, -9.47, 1.9, 0.5, 2.7);
      glow(0xffe6b0, -2.2, L3 + 0.6, 4.9, 0.2, 0.2, 0.2);
      plantPot(-11.8, L3, 8.9, 1.0); plantPot(8, L3, -8.9, 1.0);

      // tableaux encadrés aux étages (murs est/ouest intérieurs, entre les portes)
      for (let f = 1; f <= 3; f++) for (const s of [-1, 1]) for (const z of [-2.6, 2.6]) {
        if (f === 1 && Math.abs(z) > 6) continue;
        frame(s * 12.72, LV[f] + 2.0, z, 1.6, 1.1, 'x', [0x3f6b8a, 0x8a5a3a, 0x5a7a4a, 0x7a3a4a][(f + (s > 0 ? 1 : 0) + (z > 0 ? 2 : 0)) % 4]);
      }

      // maillage lumineux unique
      if (glowG.length) {
        const gm = mergeGeometries(glowG); glowG.forEach((g) => g.dispose());
        const mesh = new THREE.Mesh(gm, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
        mesh.name = 'agency-glow'; scene.add(mesh);
      }
    }

    // ---- TOIT DU BLOC CENTRAL : surface gravier sombre + groupes de
    // climatisation + garde-corps déjà en place ; le gravier est découpé
    // selon les rectangles de la dalle annulaire pour laisser OUVERTS le
    // trou de l'atrium (x ±4,5, z ±4) et la sortie de l'escalier ouest
    for (const [cx, cz, w, d] of [[8.625, 0, 8.25, 19.5], [-6.25, 0, 3.5, 19.5], [-10.375, -7.625, 4.75, 4.25], [-10.375, 7.625, 4.75, 4.25], [0, -6.875, 9, 5.75], [0, 6.875, 9, 5.75]]) {
      hdeco(BOX, 0xb2b7bd, BX + cx, 26.71, BZ + cz, w - 0.3, 0.06, d - 0.3);
    }
    // groupes de climatisation : caisson à grilles, ventilateur, pieds et gaines
    for (const [ax, az] of [[8.5, -6.6], [-8.5, 6], [2, -7.2]]) {
      hdeco(BOX, 0x8f969f, BX + ax, 26.7, BZ + az, 1.4, 0.1, 1.15);               // socle
      hdeco(BOX, 0x9aa0a8, BX + ax, 27.2, BZ + az, 1.3, 0.85, 1.05);
      for (let k = -2; k <= 2; k++) hdeco(BOX, 0x6f767f, BX + ax + k * 0.24, 27.15, BZ + az + 0.53, 0.05, 0.6, 0.02); // grille
      hdeco(CYL_GEO, 0x5b626b, BX + ax, 27.64, BZ + az, 0.8, 0.04, 0.8);          // hélice (grille)
      hdeco(CYL_GEO, 0xa8adb4, BX + ax, 27.66, BZ + az, 0.18, 0.05, 0.18);
      hdeco(BOX, 0xb7bdc4, BX + ax - 0.75, 26.9, BZ + az, 0.18, 0.18, 1.6);       // gaine vers le toit
      propBox(BX + ax, 26.65, BZ + az, 0.7, 0.58, 1.0);
    }
    // bouches d'aération et antennes de transmission
    for (const [vx, vz] of [[11.2, 2.5], [11.2, -2.5], [-11.8, -8.6]]) {
      hdeco(CYL_GEO, 0xa8adb4, BX + vx, 27.05, BZ + vz, 0.45, 0.8, 0.45);
      hdeco(CYL_GEO, 0x7f868f, BX + vx, 27.5, BZ + vz, 0.62, 0.1, 0.62);
      propBox(BX + vx, 26.65, BZ + vz, 0.25, 0.25, 0.9);
    }
    for (const [tx, tz, th] of [[12, -9.1, 4.2], [11.4, -9.1, 3.0]]) {
      hdeco(BOX, 0xb2b7bd, BX + tx, 26.65 + th / 2, BZ + tz, 0.08, th, 0.08);
      for (let k = 1; k <= 3; k++) hdeco(BOX, 0xb2b7bd, BX + tx, 26.65 + th * k / 4, BZ + tz, 0.5 - k * 0.1, 0.04, 0.04);
      hdeco(SPH_GEO, 0xff3030, BX + tx, 26.7 + th, BZ + tz, 0.14, 0.14, 0.14);
    }

    // ---- FAÇADE ET SILHOUETTE À LA FORTNITE : pierre rosée de taille, deux grandes tours rondes
    // (bastions) encadrant l'entrée, haute tour ronde centrale, rotondes sur les ailes, podiums
    // en terrasses avec escaliers et balustrades, quai, bassin et sculpture-fontaine devant.
    {
      const g = p.h, ST = WALL;
      const sM = () => matC(ST, { roughness: 0.85 });
      const sb = (x, y, z, w, h, d) => makeStructBox(BX + x, y, BZ + z, w, h, d, sM(), { hp: 600, mat: 'stone', indestructible: true });
      // BASTIONS de façade : seule la partie hors du bâtiment existe (segment de
      // disque coupé au nu du mur sud, z = 10). Avant, le cylindre entier
      // traversait le mur : courbe de pierre et collision invisible dans les
      // angles du hall et du 1er étage.
      const segGeos = new Map();
      const segGeo = (r, cut) => {
        const key = r.toFixed(3) + '/' + cut.toFixed(3);
        if (segGeos.has(key)) return segGeos.get(key);
        const a0 = Math.acos(Math.max(-1, Math.min(1, cut / r))), sh = new THREE.Shape(), N = 40;
        for (let i = 0; i <= N; i++) { const a = -a0 + 2 * a0 * i / N; if (i) sh.lineTo(r * Math.sin(a), r * Math.cos(a)); else sh.moveTo(r * Math.sin(a), r * Math.cos(a)); }
        sh.closePath();
        let gg = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 1 });
        gg.rotateX(Math.PI / 2); gg.translate(0, 0.5, 0); gg.clearGroups();
        const idx = []; for (let i = 0; i < gg.attributes.position.count; i++) idx.push(i); gg.setIndex(idx);
        segGeos.set(key, gg); return gg;
      };
      const segDeco = (hex, cx, cz, r, y, h, cut) => hdeco(segGeo(r, cut), hex, BX + cx, y + h / 2, BZ + cz, 1, h, 1);
      const propDiscCut = (x, y, z, r, h, n, zMin) => {
        const w = (2 * r) / n;
        for (let i = 0; i < n; i++) {
          const x0 = -r + i * w, x1 = x0 + w, far = Math.max(Math.abs(x0), Math.abs(x1));
          const hz = Math.sqrt(Math.max(0, r * r - far * far)); if (hz < 0.1) continue;
          const z0 = Math.max(z - hz, zMin), z1 = z + hz; if (z1 - z0 < 0.1) continue;
          propBox(x + (x0 + x1) / 2, y, (z0 + z1) / 2, w / 2, (z1 - z0) / 2, h);
        }
      };
      const drum = (cx, cz, r, y0, y1) => { hdeco(CYL_HI, ST, BX + cx, (y0 + y1) / 2, BZ + cz, 2 * r, y1 - y0, 2 * r); propDisc(BX + cx, y0, BZ + cz, r * 0.96, y1 - y0, 12); };
      const ring = (cx, cz, r, y, h = 0.5, grow = 0.45, hex = CORN) => hdeco(CYL_HI, hex, BX + cx, y + h / 2, BZ + cz, 2 * (r + grow), h, 2 * (r + grow));
      const rail = (x0, z0, x1, z1, y, posts = true) => {
        const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.1)), a = Math.atan2(x1 - x0, z1 - z0);
        if (posts) for (let i = 0; i <= n; i++) hdeco(BOX, TRIML, BX + x0 + (x1 - x0) * i / n, y + 0.4, BZ + z0 + (z1 - z0) * i / n, 0.16, 0.8, 0.16);
        hdeco(BOX, TRIML, BX + (x0 + x1) / 2, y + 0.84, BZ + (z0 + z1) / 2, 0.22, 0.1, L, 0, a, 0);
        hdeco(BOX, TRIML, BX + (x0 + x1) / 2, y + 0.1, BZ + (z0 + z1) / 2, 0.2, 0.12, L, 0, a, 0);
        // collision : on ne passe plus à travers les garde-corps (ni ne tombe des podiums par là)
        const ax = Math.abs(x1 - x0) < 0.05 * L, az = Math.abs(z1 - z0) < 0.05 * L;
        if (ax || az) propBox(BX + (x0 + x1) / 2, y, BZ + (z0 + z1) / 2, ax ? 0.14 : L / 2 + 0.08, az ? 0.14 : L / 2 + 0.08, 1.0);
        else { const m = Math.ceil(L / 0.5); for (let i = 0; i < m; i++) { const t = (i + 0.5) / m; propBox(BX + x0 + (x1 - x0) * t, y, BZ + z0 + (z1 - z0) * t, 0.12 + Math.abs(x1 - x0) / m / 2, 0.12 + Math.abs(z1 - z0) / m / 2, 1.0); } }
      };
      const circRail = (cx, cz, r, y, n = 28, gapA = null) => {
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
          if (gapA && Math.cos((a0 + a1) / 2 - gapA[0]) > gapA[1]) continue;
          rail(cx + Math.sin(a0) * r, cz + Math.cos(a0) * r, cx + Math.sin(a1) * r, cz + Math.cos(a1) * r, y, false);
          hdeco(BOX, TRIML, BX + cx + Math.sin(a0) * r, y + 0.4, BZ + cz + Math.cos(a0) * r, 0.16, 0.8, 0.16);
        }
      };
      // fenêtres hautes et étroites réparties sur un cylindre (angle 0 = vers le sud)
      const slits = (cx, cz, r, y, h, angs, w = 0.8) => {
        for (const a of angs) {
          const px = cx + Math.sin(a) * (r + 0.05), pz = cz + Math.cos(a) * (r + 0.05);
          hdeco(BOX, TRIML, BX + px, y + h / 2, BZ + pz, w + 0.5, h + 0.5, 0.2, 0, a, 0);
          hdeco(BOX, GLASS, BX + px + Math.sin(a) * 0.1, y + h / 2, BZ + pz + Math.cos(a) * 0.1, w, h, 0.2, 0, a, 0);
        }
      };
      const medallion = (cx, cz, r, y, R) => { // écusson GHOST rond sur la face sud d'une tour
        const zf = cz + r + 0.05;
        hdeco(CYL_HI, 0xc9a24a, BX + cx, y, BZ + zf, 2 * R * K, 0.2, 2 * R * K, Math.PI / 2, 0, 0);
        hdeco(CYL_HI, 0x7fa6d9, BX + cx, y, BZ + zf + 0.12, 1.6 * R * K, 0.2, 1.6 * R * K, Math.PI / 2, 0, 0);
        hdeco(CYL_HI, 0xf2eef0, BX + cx, y, BZ + zf + 0.24, 0.9 * R * K, 0.2, 0.9 * R * K, Math.PI / 2, 0, 0);
      };

      // -- bastions ronds de part et d'autre de l'entrée (2 niveaux), terrasse sommitale à balustrade
      for (const sx of [-1, 1]) {
        const cx = sx * 8.6, cz = 11.2, r = 4.7, cut = 10 - cz; // nu du mur sud
        segDeco(ST, cx, cz, r, g, 17.85 - g, cut);
        propDiscCut(BX + cx, g, BZ + cz, r * 0.96, 17.85 - g, 12, BZ + 10);
        segDeco(CORN, cx, cz, r + 0.35, g, 0.7, cut);         // socle
        segDeco(CORN, cx, cz, r + 0.4, 13.15, 0.5, cut);      // cordon du 1er niveau
        segDeco(CORN, cx, cz, r + 0.55, 17.35, 0.5, cut);     // corniche
        segDeco(CORN, cx, cz, r + 0.1, 17.85, 0.1, cut);      // dessus
        circRail(cx, cz, r + 0.2, 17.85, 30, [Math.PI, -(cut + 0.4) / (r + 0.2)]); // balustrade sommitale (côté extérieur)
        slits(cx, cz, r, 14.6, 2.4, [-0.62, 0.62, 1.25, -1.25]);
        medallion(cx, cz, r, 14.9, 1.3);
      }
      // -- haute tour ronde centrale (sur le toit, côté sud, hors du trou d'atrium)
      {
        const cx = 0, cz = 6.9, r = 2.9;
        drum(cx, cz, r, 26.65, 36.6);
        for (const y of [30.6, 33.9]) ring(cx, cz, r, y, 0.45, 0.35);
        ring(cx, cz, r, 36.1, 0.7, 0.55);
        hdeco(CYL_HI, CORN, BX + cx, 36.65, BZ + cz, 2 * (r + 0.55), 0.1, 2 * (r + 0.55));
        circRail(cx, cz, r + 0.3, 36.6, 20);
        slits(cx, cz, r, 27.6, 2.6, [-0.7, 0, 0.7], 0.7);
        slits(cx, cz, r, 31.3, 2.2, [-0.5, 0.5], 0.7);
        medallion(cx, cz, r, 34.9, 1.15);
        hdeco(BOX, 0xb2b7bd, BX + cx, 40.6, BZ + cz, 0.14, 8, 0.14);             // mât
        propBox(BX + cx, 36.6, BZ + cz, 0.1, 0.1, 8);
        hdeco(BOX, 0x1f3a8a, BX + cx + 1.1, 42.6, BZ + cz, 2.2, 1.5, 0.06);       // drapeau GHOST
        hdeco(BOX, 0xffffff, BX + cx + 1.1, 42.6, BZ + cz + 0.04, 0.7, 0.7, 0.02);
      }
      // -- rotondes sur les toits des ailes
      for (const sx of [-1, 1]) {
        const cx = sx * 17, cz = 0, r = 3.7;
        drum(cx, cz, r, 17.85, 23.3);
        ring(cx, cz, r, 22.8, 0.55, 0.5);
        hdeco(CYL_HI, CORN, BX + cx, 23.35, BZ + cz, 2 * (r + 0.5), 0.1, 2 * (r + 0.5));
        circRail(cx, cz, r + 0.3, 23.3, 22);
        slits(cx, cz, r, 19.3, 3.0, [sx * Math.PI / 2, sx * Math.PI / 2 + 0.6, sx * Math.PI / 2 - 0.6, 0.0, sx * 0.6], 0.8);
        hdeco(BOX, 0xb2b7bd, BX + cx, 26.2, BZ + cz, 0.12, 5.8, 0.12);          // petit mât
        hdeco(BOX, 0x1f3a8a, BX + cx + 0.9, 27.6, BZ + cz, 1.8, 1.1, 0.05);
      }

      // -- PODIUMS EN TERRASSES devant la façade (deux niveaux), séparés par le passage central
      for (const sx of [-1, 1]) {
        const x0 = 6.6, x1 = 31, cxP = sx * (x0 + x1) / 2, wP = x1 - x0;
        sb(cxP, g, 18.7, wP, 3.15, 7.4);                    // podium bas (dessus à 12,15)
        hdeco(BOX, CORN, BX + cxP, g + 3.15 - 0.15, BZ + 22.5, wP + 0.4, 0.3, 0.4);  // coping
        hdeco(BOX, CORN, BX + cxP, g + 0.3, BZ + 22.45, wP + 0.4, 0.6, 0.3);          // plinthe
        sb(sx * 18.2, g + 3.15, 17.0, 12.4, 3.0, 3.6);      // podium haut (dessus à 15,15)
        hdeco(BOX, CORN, BX + sx * 18.2, g + 6.0, BZ + 18.85, 12.8, 0.3, 0.4);
        // balustrades : bord sud du podium bas (hors escalier), bord sud du podium haut, bout extérieur
        rail(sx * 6.9, 22.3, sx * 23.6, 22.3, g + 3.15);
        rail(sx * 28.4, 22.3, sx * 30.8, 22.3, g + 3.15);
        rail(sx * 30.8, 22.3, sx * 30.8, 15.4, g + 3.15);
        rail(sx * 12.2, 18.6, sx * 24.2, 18.6, g + 6.15);
        rail(sx * 24.2, 18.6, sx * 24.2, 15.4, g + 6.15);
        // escalier extérieur : 7 marches, montée vers le nord, depuis le quai
        for (let k = 1; k <= 7; k++) sb(sx * 26, g, 26.9 - (k - 0.5) * 0.7, 4.2, k * 0.45, 0.7);
        for (const dx of [-2.2, 2.2]) {                      // joues + main courante inclinée
          sb(sx * 26 + dx, g, 24.65, 0.45, 1.2, 4.9);
          hdeco(BOX, TRIML, BX + sx * 26 + dx, g + 2.65, BZ + 24.45, 0.2, 0.12, 8.0, Math.atan2(3.15, 7.35), 0, 0);
        }
        // arbres ronds (houppiers vert vif) et buis taillés sur le podium
        for (const [tx, tz, th] of [[sx * 14.5, 19.2, g + 3.15], [sx * 25.5, 17.6, g + 3.15]]) {
          hdeco(CYL_GEO, 0x6b4a2c, BX + tx, th + 1.6, BZ + tz, 0.38, 3.2, 0.38); propBox(BX + tx, th, BZ + tz, 0.3, 0.3, 3.2);
          hdeco(SPH_GEO, 0x6fb83a, BX + tx, th + 4.4, BZ + tz, 4.2, 3.6, 4.2);
          hdeco(SPH_GEO, 0x82c845, BX + tx + 0.7, th + 5.2, BZ + tz - 0.4, 3.0, 2.4, 3.0);
        }
        for (const [bx, bz] of [[sx * 9.2, 19.8], [sx * 21.5, 20.6]]) { hdeco(SPH_GEO, 0x3f8f3a, BX + bx, g + 3.15 + 0.7, BZ + bz, 1.5, 1.4, 1.5); propBox(BX + bx, g + 3.15, BZ + bz, 0.55, 0.55, 1.3); }
        // bancs bleus aux deux bouts du quai
        for (const ex of [29.5]) {
          hdeco(BOX, 0x2c6fbb, BX + sx * ex, g + 0.5, BZ + 25.2, 1.0, 0.14, 1.9);
          hdeco(BOX, 0x2c6fbb, BX + sx * (ex + 0.4), g + 0.8, BZ + 25.2, 0.14, 0.6, 1.9);
          propBox(BX + sx * ex, g, BZ + 25.2, 0.6, 1.0, 0.8);
        }
      }
      // -- QUAI de pierre claire + chemin d'entrée, jusqu'au bassin
      hdeco(BOX, TRIML, BX, g + 0.03, BZ + 25.6, 62, 0.07, 7.2);
      hdeco(BOX, 0xe0e3e7, BX, g + 0.04, BZ + 17.6, 12.4, 0.07, 14.4);        // allée centrale
      hdeco(BOX, CORN, BX, g + 0.05, BZ + 29.15, 62.4, 0.5, 0.5);             // bord du quai
      rail(-31, 29.1, -5.9, 29.1, g + 0.3); rail(5.9, 29.1, 31, 29.1, g + 0.3);
      // (plus de bassin devant le quai : pelouse libre jusqu'à la fontaine)
      // -- SOCLE ROND DE LA FONTAINE qui avance dans l'eau, avec balustrade circulaire
      {
        const cx = 0, cz = 31.2, r = 5.6;
        hdeco(CYL_HI, 0xc9cdd3, BX + cx, g + 0.35, BZ + cz, 2 * r, 0.7, 2 * r);
        propDisc(BX + cx, g, BZ + cz, r * 0.96, 0.7, 12);
        hdeco(CYL_HI, CORN, BX + cx, g + 0.75, BZ + cz, 2 * (r + 0.25), 0.15, 2 * (r + 0.25));
        circRail(cx, cz, r - 0.4, g + 0.7, 26, [Math.PI, 0.9]);                // ouvert côté quai (nord)
        // sculpture chromée : sphère à emblème et deux lames incurvées
        const cM = matC(0xe9ecf1, { metalness: 0.25, roughness: 0.35 });
        const wx2 = X(BX + cx), wz2 = Z(BZ + cz - 0.6), by = g + 0.8;
        const sph = new THREE.Mesh(new THREE.SphereGeometry(1.7 * K * 0.7, 28, 20), cM); sph.position.set(wx2, by + 2.6, wz2); sph.castShadow = true; scene.add(sph);
        for (const sgn of [-1, 1]) {
          const bl = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), cM);
          bl.scale.set(0.38, 3.9, 1.5); bl.position.set(wx2 + sgn * 1.9, by + 3.0, wz2 + 0.1); bl.rotation.set(0, sgn * 0.5, -sgn * 0.28);
          bl.castShadow = true; scene.add(bl);
        }
        const em = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 24), matC(0xf2eef0, { metalness: 0.5, roughness: 0.3 }));
        em.rotation.x = Math.PI / 2; em.position.set(wx2, by + 2.6, wz2 + 1.55 * K * 0.7); scene.add(em);
        propDisc(BX + cx, g + 0.7, BZ + cz - 0.6, 1.3, 5.2, 8);
        const fl2 = new THREE.PointLight(0xbfd8ff, 3.5, 16); fl2.position.set(wx2, by + 4, Z(BZ + cz + 2)); scene.add(fl2);
      }
    }
    { const H = curHouse; curHouse = null; finishHouse(H); }

    // ---- HÉLIPAD SURÉLEVÉ au nord-est (comme la vraie Agence) : plateforme
    // octogonale sombre sur pilotis d'acier avec escalier, feux jaunes de
    // bord, cercle jaune + H, bidons de carburant rouge et blanc
    {
      const HX = BX + 24, HZ = BZ - 19, PT = 11.05; // plateforme : dessus à 11,45 (au-delà de l'aile est, approche libre)
      curHouse = { boxes: [], deco: [], mesh: null };
      // pilotis d'acier + entretoises
      for (const [lx, lz] of [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]]) {
        makeStructBox(HX + lx, p.h, HZ + lz, 0.5, PT - p.h, 0.5, matC(0x8a8f98, { metalness: 0.4, roughness: 0.5 }), { indestructible: true });
        hdeco(BOX, 0x8a8f98, HX + lx, p.h + 1.1, HZ, 0.18, 0.18, 7.2);
        hdeco(BOX, 0x8a8f98, HX, p.h + 1.1, HZ + lz, 7.2, 0.18, 0.18);
      }
      // plateforme (dessus à 11,45) + surface gravier
      makeStructBox(HX, PT, HZ, 9.5, 0.4, 9.5, matC(0x8a8f98, { metalness: 0.35, roughness: 0.6 }), { indestructible: true });
      hdeco(BOX, 0xb2b7bd, HX, PT + 0.41, HZ, 9.3, 0.04, 9.3);
      // cercle jaune + H (texture canvas)
      const hTex = canvasTex((g, s) => {
        g.fillStyle = '#8d929a'; g.fillRect(0, 0, s, s);
        g.strokeStyle = '#ffc400'; g.lineWidth = Math.floor(s * 0.05);
        g.beginPath(); g.arc(s / 2, s / 2, s * 0.32, 0, 7); g.stroke();
        g.fillStyle = '#ffc400';
        g.font = `bold ${Math.floor(s * 0.5)}px Arial`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('H', s / 2, s / 2);
      }, 256);
      const hDec = new THREE.Mesh(new THREE.PlaneGeometry(6.4 * K, 6.4 * K), new THREE.MeshBasicMaterial({ map: hTex }));
      hDec.rotation.x = -Math.PI / 2; hDec.position.set(X(HX), PT + 0.46, Z(HZ)); scene.add(hDec);
      // garde-corps périmétriques (ouverture au milieu de la face sud pour l'escalier)
      for (const [hx, hz, w, d] of [[0, -4.5, 9.4, 0.1], [-3.15, 4.5, 2.7, 0.1], [3.15, 4.5, 2.7, 0.1], [-4.5, 0, 0.1, 8.2], [4.5, 0, 0.1, 8.2]]) {
        hdeco(BOX, 0x9aa0a8, HX + hx, PT + 0.75, HZ + hz, w, 0.9, d);
        hdeco(BOX, 0x9aa0a8, HX + hx, PT + 0.5, HZ + hz, w, 0.08, d);
      }
      // feux de bord jaunes aux quatre coins
      for (const [ex, ez] of [[-3.9, -3.9], [3.9, -3.9], [-3.9, 3.9], [3.9, 3.9]]) {
        hdeco(BOX, 0xffc400, HX + ex, PT + 0.5, HZ + ez, 0.22, 0.22, 0.22);
        const el = new THREE.PointLight(0xffc400, 1.2, 5); el.position.set(X(HX + ex), PT + 0.8, Z(HZ + ez)); scene.add(el);
      }
      // bidons de carburant rouge et blanc + cage
      hdeco(BOX, 0xb03a2e, HX + 3.1, PT + 0.65, HZ + 3.2, 0.7, 0.8, 0.7);
      hdeco(BOX, 0xe6e8eb, HX + 2.3, PT + 0.65, HZ + 3.2, 0.7, 0.8, 0.7);
      hdeco(BOX, 0x9aa0a8, HX + 2.7, PT + 1.15, HZ + 3.2, 1.8, 0.08, 1.0);
      propBox(HX + 2.7, PT + 0.25, HZ + 3.2, 0.75, 0.38, 0.95);
      // ESCALIER D'ACIER : 5 marches qui descendent vers le chemin (au sud)
      for (let i = 0; i < 5; i++) {
        const top = PT + 0.4 - 0.45 * (i + 1);
        makeStructBox(HX, top - 0.45, HZ + 5.4 + i * 0.9, 3.2, 0.45, 0.9, matC(0x8a8f98, { metalness: 0.4, roughness: 0.55 }), { indestructible: true });
      }
      // rampe de l'escalier
      for (const rx of [-1.7, 1.7]) {
        hdeco(BOX, 0x9aa0a8, HX + rx, PT + 0.35, HZ + 7.4, 0.08, 0.75, 5.2);
      }
      // chemin pavé balisé du parvis nord de l'Agence vers l'escalier
      hdeco(BOX, 0xd3d6db, HX, p.h + 0.03, HZ + 10.5, 3.6, 0.06, 5);
      for (const s of [-1, 1]) {
        hdeco(BOX, 0xe6e8eb, HX + s * 2.1, p.h + 0.45, HZ + 10.5, 0.3, 0.9, 4.6);
        hdeco(BOX, 0xe6e8eb, HX + s * 2.1, p.h + 0.75, HZ + 8.0, 0.3, 0.5, 0.3);
        hdeco(BOX, 0xe6e8eb, HX + s * 2.1, p.h + 0.75, HZ + 12.9, 0.3, 0.5, 0.3);
        propBox(HX + s * 2.1, p.h, HZ + 10.5, 0.15, 2.45, 1.0);
      }
      { const H = curHouse; curHouse = null; finishHouse(H); }
    }

    // ---- STATUE ATLAS CHROMÉE devant l'entrée (comme la vraie Agence) :
    // figure agenouillée portant le globe au-dessus d'elle, au bout du
    // parvis, encadrée de deux arbres taillés et de deux bancs bleus
    {
      curHouse = { boxes: [], deco: [], mesh: null }; // contexte requis par hdeco
      const st2 = new THREE.Group();
      const cM = matC(0xc8ccd4, { metalness: 0.9, roughness: 0.15 });
      const dS = matC(0x51607a, { metalness: 0.4 });
      addBox(st2, 0.5, 1.0, 0.8, -0.45, 0.5, 0.2, cM);   // jambe agenouillée
      addBox(st2, 0.5, 0.8, 0.5, 0.3, 0.4, -0.55, cM);   // jambe avant pliée
      addBox(st2, 1.4, 1.8, 0.75, 0, 1.85, -0.1, cM);    // torse
      const bL = addBox(st2, 0.38, 1.7, 0.38, -0.55, 3.3, -0.1, cM); bL.rotation.x = 0.3;
      const bR = addBox(st2, 0.38, 1.7, 0.38, 0.55, 3.3, -0.1, cM); bR.rotation.x = 0.3;
      addBox(st2, 0.6, 0.65, 0.6, 0, 3.05, 0.05, dS);    // tête
      const globe2 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 14), matC(0x3fa9ff, { metalness: 0.4, roughness: 0.2, emissive: 0x0c3555, emissiveIntensity: 0.5 }));
      globe2.position.set(0, 4.95, 0); globe2.castShadow = true; st2.add(globe2);
      st2.scale.setScalar(0.65 * K);
      st2.position.set(BX, p.h + 0.9, Z(BZ + 23)); scene.add(st2);
      // socle métallique
      hdeco(BOX, 0xa8adb4, BX, p.h + 0.4, BZ + 23, 2.6, 0.8, 2.6);
      propBox(BX, p.h, BZ + 23, 1.3, 1.3, 0.85);
      const st2L = new THREE.PointLight(0xbfd8ff, 4, 12); st2L.position.set(BX, p.h + 4.2 * K, Z(BZ + 23)); scene.add(st2L);
      // deux arbres taillés sur touffes d'herbe + deux bancs bleus incurvés
      for (const tx of [-3.8, 3.8]) {
        hdeco(CYL_GEO, 0x6b4a2c, BX + tx, p.h + 1.2, BZ + 23, 0.22, 2.4, 0.22);
        hdeco(CYL_GEO, 0x2d5a35, BX + tx, p.h + 2.7, BZ + 23, 1.3, 1.4, 1.3);
        hdeco(CYL_GEO, 0x2d5a35, BX + tx, p.h + 3.7, BZ + 23, 0.9, 0.9, 0.9);
        propBox(BX + tx, p.h, BZ + 23, 0.25, 0.25, 3.9);
      }
      for (const bx of [-3.2, 3.2]) {
        hdeco(BOX, 0x2c6fbb, BX + bx, p.h + 0.3, BZ + 20.8, 1.8, 0.12, 0.6);
        hdeco(BOX, 0x2c6fbb, BX + bx, p.h + 0.55, BZ + 21.1, 0.5, 0.5, 0.12);
        hdeco(BOX, 0x2c6fbb, BX + bx, p.h + 0.55, BZ + 20.5, 0.5, 0.5, 0.12);
        propBox(BX + bx, p.h, BZ + 20.8, 0.9, 0.35, 0.5);
      }
      finishHouse(curHouse); curHouse = null;
    }

    // ---- TAPIS ROUGE : du seuil de la porte, sur la terrasse et le quai,
    // jusqu'à la statue Atlas — bordé de doré (visite officielle de l'Agence)
    curHouse = { boxes: [], deco: [], mesh: null };
    hdeco(BOX, 0x8f1d2c, BX, p.h + 0.08, BZ + 16.3, 4, 0.05, 10.7);
    hdeco(BOX, GOLD, BX - 2.1, p.h + 0.09, BZ + 16.3, 0.12, 0.06, 10.7);
    hdeco(BOX, GOLD, BX + 2.1, p.h + 0.09, BZ + 16.3, 0.12, 0.06, 10.7);
    hdeco(BOX, 0x8f1d2c, BX, LV[0] + 0.06, BZ + 6.75, 4, 0.05, 5.5);
    hdeco(BOX, GOLD, BX - 2.1, LV[0] + 0.07, BZ + 6.75, 0.12, 0.06, 5.5);
    hdeco(BOX, GOLD, BX + 2.1, LV[0] + 0.07, BZ + 6.75, 0.12, 0.06, 5.5);

    // ---- PALMIERS de part et d'autre de l'allée d'entrée : troncs inclinés
    // à segments et couronnes de palmes retombantes
    for (const sx of [-1, 1]) {
      const tx = BX + sx * 4.6, tz = BZ + 21.5, ty = p.h;
      hdeco(CYL_GEO, 0x8a6a45, tx, ty + 0.75, tz, 0.24, 1.5, 0.24);
      hdeco(CYL_GEO, 0x8a6a45, tx + sx * 0.18, ty + 2.1, tz, 0.21, 1.3, 0.21);
      hdeco(CYL_GEO, 0x8a6a45, tx + sx * 0.42, ty + 3.35, tz, 0.18, 1.1, 0.18);
      hdeco(CYL_GEO, 0x7a5c3a, tx + sx * 0.42, ty + 3.35, tz, 0.3, 0.25, 0.3);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + sx * 0.4;
        hdeco(BOX, 0x3f8f3a, tx + sx * 0.42 + Math.sin(a) * 1.05, ty + 4.15, tz + Math.cos(a) * 1.05, 0.5, 0.07, 2.4, -0.45, a, 0, null, 'YXZ');
      }
      propBox(tx, ty, tz, 0.3, 0.3, 3.6);
    }

    // ---- VOITURE GHOST de service : même modèle fonctionnel que les autres
    // voitures, donc habitacle creux, vitres cassables et vraie carrosserie.
    {
      const cx = BX + 14, cz = BZ + 26.8, cy = p.h;
      const v = spawnVehicle('car', X(cx), Z(cz), Math.PI / 2, 0x1c2740);
      v.mesh.name = 'agency-service-car';
      // Une bande sur le capot ne bouche pas les fenêtres.
      const stripe = addBox(v.body, 0.12, 0.025, 0.85, 0, 0.985, -1.45, matC(GOLD));
      stripe.userData.vehicle = v; addTarget(stripe);
    }

    // Deux places de service lisibles, sans barrer l'allée centrale ni les
    // escaliers du quai. Peinture et butées reposent sur le dallage existant.
    for (const cx of [BX + 14, BX + 20]) {
      for (const dz of [-1.35, 1.35]) hdeco(BOX, TRIML, cx, p.h + 0.09, BZ + 26.8 + dz, 5, 0.025, 0.07);
      hdeco(BOX, TRIML, cx - 2.5, p.h + 0.09, BZ + 26.8, 0.07, 0.025, 2.7);
      makeStructBox(cx - 2.1, p.h + 0.07, BZ + 26.8, 0.18, 0.16, 1.6, matC(CORN), { indestructible: true });
    }
    // Jardinières maçonnées sur les podiums, à l'écart des trajets des agents.
    for (const sx of [-1, 1]) {
      makeStructBox(BX + sx * 18.2, 15.15, BZ + 17.0, 5.8, 0.5, 1.2, stoneM(), { indestructible: true });
      hdeco(BOX, 0x584d3c, BX + sx * 18.2, 15.67, BZ + 17.0, 5.5, 0.06, 0.95);
      for (let i = -2; i <= 2; i++) hdeco(SPH_GEO, 0x426943, BX + sx * 18.2 + i, 15.95, BZ + 17.0, 1.25, 0.75, 1.0);
    }

    // ---- PARABOLE RADAR sur le toit (angle nord-ouest) : disque incliné
    // qui tourne lentement sur son mât, comme une base en veille
    {
      const rx2 = BX - 10.8, rz2 = BZ - 6.8;
      hdeco(CYL_GEO, 0x8a8f98, rx2, 27.3, rz2, 0.16, 1.3, 0.16);
      const dish2 = new THREE.Group();
      const disc2 = new THREE.Mesh(CYL_GEO, matC(0xe6e8eb, { roughness: 0.35, metalness: 0.35 }));
      disc2.scale.set(1.9, 0.24, 1.9); disc2.position.y = 0.55; disc2.rotation.x = -0.5; dish2.add(disc2);
      const arm2 = new THREE.Mesh(BOX, matC(0x8a8f98)); arm2.scale.set(0.1, 0.85, 0.1); arm2.position.set(0, 0.85, 0.4); dish2.add(arm2);
      dish2.position.set(X(rx2), 28, Z(rz2)); scene.add(dish2);
      spyFx.push((dt, t) => { dish2.rotation.y = t * 0.5; });
    }

    // ---- PROJECTEURS DE VEILLE sur le toit : deux faisceaux bleu pâle qui
    // balaient le ciel en continu, comme une base d'agents en alerte
    for (const [sx, sz, sp] of [[1, -1, 0.35], [-1, 1, -0.28]]) {
      const bx = BX + sx * 10.8, bz = BZ + sz * 6.5;
      hdeco(CYL_GEO, 0x8a8f98, bx, 26.95, bz, 0.5, 0.5, 0.5);
      hdeco(BOX, 0x6b7584, bx, 27.4, bz, 0.55, 0.45, 0.55);
      propBox(bx, 26.65, bz, 0.3, 0.3, 1.3);
      const head = new THREE.Group();
      const beam = new THREE.Mesh(new THREE.ConeGeometry(2.1, 22, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      beam.position.y = 11; beam.rotation.x = Math.PI; head.add(beam);
      const lens = new THREE.Mesh(BOX, matC(0xdfe8ff, { emissive: 0x9fc4ff, emissiveIntensity: 1.2 }));
      lens.scale.set(0.5, 0.5, 0.5); head.add(lens);
      head.rotation.z = 0.32;
      head.position.set(X(bx), 27.7, Z(bz)); scene.add(head);
      spyFx.push((dt, t) => {
        head.rotation.y = t * sp;
        beam.material.opacity = 0.012 + nightF * 0.095;
        lens.material.emissiveIntensity = 0.3 + nightF * 0.9;
      });
    }

    // ---- EMBLÈME GHOST PEINT SUR LE TOIT : médaillon bleu à l'effigie du
    // spectre, posé sur le gravier au nord (visible en atterrissant)
    {
      const gTex = canvasTex((g2, s) => {
        g2.fillStyle = '#1f3a8a'; g2.beginPath(); g2.arc(s / 2, s / 2, s * 0.48, 0, 7); g2.fill();
        g2.strokeStyle = '#ffc400'; g2.lineWidth = Math.floor(s * 0.04);
        g2.beginPath(); g2.arc(s / 2, s / 2, s * 0.42, 0, 7); g2.stroke();
        g2.fillStyle = '#ffffff';
        g2.beginPath(); g2.arc(s / 2, s * 0.4, s * 0.2, Math.PI, 0);
        g2.lineTo(s * 0.7, s * 0.62); g2.lineTo(s * 0.62, s * 0.56); g2.lineTo(s * 0.54, s * 0.62);
        g2.lineTo(s * 0.46, s * 0.56); g2.lineTo(s * 0.38, s * 0.62); g2.lineTo(s * 0.3, s * 0.62);
        g2.closePath(); g2.fill();
        g2.fillStyle = '#1f3a8a';
        g2.beginPath(); g2.arc(s * 0.44, s * 0.38, s * 0.035, 0, 7); g2.arc(s * 0.56, s * 0.38, s * 0.035, 0, 7); g2.fill();
      }, 256);
      const gPl = new THREE.Mesh(new THREE.PlaneGeometry(6.5 * K, 6.5 * K), new THREE.MeshBasicMaterial({ map: gTex, transparent: true, depthWrite: false }));
      gPl.rotation.x = -Math.PI / 2; gPl.position.set(X(BX - 3), 26.8, Z(BZ - 6.5)); scene.add(gPl);
    }
    finishHouse(curHouse); curHouse = null;

    // ---- enseigne « THE AGENCY » retirée : la façade reste nue, sans affiche

    // ---- éclairage : hall, étages de l'atrium, sous-sol et façade (portée x K)
    const hallL = new THREE.PointLight(0xffe0b8, 10, 26 * K); hallL.position.set(BX, 12, BZ); scene.add(hallL);
    for (let f = 1; f <= 3; f++) {
      const lE = new THREE.PointLight(0xffe0b8, 6, 18 * K); lE.position.set(X(BX + 7), LV[f] + 3, BZ); scene.add(lE);
      const lW = new THREE.PointLight(0xffe0b8, 6, 18 * K); lW.position.set(X(BX - 7), LV[f] + 3, BZ); scene.add(lW);
    }
    // sous-sol : lumière claire sur toute la cave (plus aucun coin sombre)
    for (const [bx2, bz2, rg] of [[0, 0, 24], [-10.5, -4, 18], [10, 2, 18]]) {
      const baseL = new THREE.PointLight(0xf2f6ff, 8, rg * K); baseL.position.set(X(BX + bx2), 8.15, Z(BZ + bz2)); scene.add(baseL);
    }
    const faceL = new THREE.PointLight(0xffe0b8, 8, 20 * K); faceL.position.set(BX, 14, Z(BZ + 16)); scene.add(faceL);

    // ---- COFFRE-FORT AU SOUS-SOL, comme dans la vraie Agence : en entrant par le
    // sud, premier grand couloir sur la DROITE (côté EST), descente d'escalier d'un
    // niveau et porte circulaire dorée au bout. Salle posée dans l'angle nord-est
    // de la cave (la cave est à 3,65 au-dessus de la dalle), porte tournée vers le sud.
    AGX = null; // la salle du coffre-fort garde ses dimensions (coordonnées absolues)
    buildVault(p, { x: BX + 12, y: 3.65, z: BZ - 9.5 }, 'agency');
    // cabine téléphonique de l'agent près du parvis (côté est de la terrasse)
    buildPhoneBooth(p, { x: X(BX + 11.5), y: p.h, z: Z(BZ + 13) });
    // ---- coffres et butin du hall (le reste est dans le coffre-fort)
    spawnChest(X(BX - 6), LV[0] + 0.05, Z(BZ - 4));
    spawnChest(X(BX + 7), LV[0] + 0.05, Z(BZ + 3));
    // ---- coffres des étages : deux par niveau (1er, 2e, 3e), posés à l'écart
    // du mobilier, des colonnes et des trous d'escalier/atrium
    spawnChest(X(BX - 8), LV[1] + 0.05, Z(BZ - 7));
    spawnChest(X(BX + 7.5), LV[1] + 0.05, Z(BZ + 5.5));
    spawnChest(X(BX - 6.25), LV[2] + 0.05, BZ);
    spawnChest(X(BX + 9), LV[2] + 0.05, Z(BZ + 6.5));
    spawnChest(X(BX - 8), LV[3] + 0.05, BZ);
    spawnChest(BX, LV[3] + 0.05, Z(BZ - 8.5));
    ammoBoxes.push(spawnAmmoBox(X(BX + 2), LV[0] + 0.05, Z(BZ - 6)));
    lootSpots.push({ x: BX, y: LV[0] + 0.6, z: Z(BZ - 5) });
    lootSpots.push({ x: X(BX - 8), y: LV[0] + 0.6, z: Z(BZ + 4) });
    lootSpots.push({ x: X(BX - 8), y: LV[1] + 0.6, z: Z(BZ - 7) });
    lootSpots.push({ x: X(BX + 9), y: LV[2] + 0.6, z: Z(BZ + 6.5) });
    lootSpots.push({ x: X(BX - 8), y: LV[3] + 0.6, z: BZ });
  } else if (p.key === 'shark') {
    // ---- LE REQUIN refait : UNE structure combinée. La gueule béante du
    // requin (mini grotte au niveau de l'îlot, coffre + cristaux) est creusée
    // dans la falaise rocheuse, et la GRANDE MAISON — villa blanche à deux
    // étages, balcon, terrasse sur le toit avec piscine et auvent doré —
    // repose directement sur le dos du requin. Entrée par la bouche (sud),
    // puis grand escalier extérieur à l'est qui grimpe sur la falaise.
    curHouse = { boxes: [], deco: [], mesh: null };
    const M = 0xf4f1ea, GL = 0x2c3a4a, DK = 0x3a3f47, GOLD = 0xffc400;
    const R1 = 0x6b7380, R2 = 0x59606c, R3 = 0x7a828e, RD = 0x4a515c;
    const h0 = p.h;                        // sol de l'îlot
    const CLX = p.x, CLZ = p.z - 10;       // centre de la falaise du requin
    const CT = h0 + 5;                     // sommet de la falaise = plancher de la maison
    const HX = CLX, HZ = CLZ;              // maison centrée sur la falaise
    const wallM = matC(M, { roughness: 0.5 });
    const cragGeo = new THREE.IcosahedronGeometry(0.5, 1);
    // Même format indexé que BOX/CYL pour le batch des bâtiments.
    cragGeo.setIndex(Array.from({ length: cragGeo.attributes.position.count }, (_, i) => i));
    // Toutes les barrières suivent les dimensions des dalles et possèdent
    // un remplissage solide. Les lisses décoratives restent batchées.
    const villaRail = (x, z, w, d, y) => {
      makeStructBox(x, y, z, w, 0.9, d, matC(0x80939c), { indestructible: true });
      hdeco(BOX, GOLD, x, y + 1.02, z, w > d ? w : 0.14, 0.08, d > w ? d : 0.14);
      const n = Math.max(1, Math.ceil(Math.max(w, d) / 2));
      for (let i = 0; i <= n; i++) hdeco(BOX, DK, x + (w > d ? (i / n - 0.5) * w : 0), y + 0.52, z + (d > w ? (i / n - 0.5) * d : 0), 0.12, 1.04, 0.12);
    };
    // Vraies baies : murs percés, allèges, linteaux, verre transparent et
    // meneaux. Le vitrage et sa collision disparaissent avec leur support.
    const glassM = matC(0x91bbc8, { transparent: true, opacity: 0.34, roughness: 0.18, metalness: 0.12, depthWrite: false });
    const villaWall = (ax, x, z, len, ly, height, ops) => {
      const side = { ax, x, z, len, out: 1 };
      wallWithOpenings(side, ly, height, 0.4, ops, M, { hp: 380, mat: 'metal' });
      for (const op of ops.filter((o) => o.kind === 'window')) {
        const px = x + (ax === 'x' ? op.u : 0), pz = z + (ax === 'z' ? op.u : 0);
        const gh = op.y1 - op.y0, support = op.lintel;
        const pane = new THREE.Mesh(BOX, glassM);
        pane.name = 'shark-villa-glass';
        pane.scale.set(ax === 'x' ? op.w : 0.08, gh, ax === 'z' ? op.w : 0.08);
        pane.position.set(px, ly + op.y0 + gh / 2, pz);
        scene.add(pane);
        const col = propBox(px, ly + op.y0, pz, ax === 'x' ? op.w / 2 : 0.04, ax === 'z' ? op.w / 2 : 0.04, gh);
        for (const v of [-0.5, 0, 0.5]) hdeco(BOX, GL, px + (ax === 'x' ? v * op.w : 0), ly + op.y0 + gh / 2, pz + (ax === 'z' ? v * op.w : 0), 0.1, gh, 0.1, 0, 0, 0, support);
        for (const y of [op.y0, op.y1]) hdeco(BOX, GL, px, ly + y, pz, ax === 'x' ? op.w + 0.12 : 0.16, 0.12, ax === 'z' ? op.w + 0.12 : 0.16, 0, 0, 0, support);
        spyFx.push(() => { if (!support.alive && pane.visible) { pane.visible = false; removePropCol(col); } });
      }
    };

    // ============ FALAISE DU REQUIN (coquille rocheuse + grotte) ============
    // murs de la coquille (indestructibles) : la grotte est DANS le rocher,
    // la bouche grande ouverte plein sud, face au boss et à l'escalier.
    const shell = (x, z, w, d) => makeStructBox(x, h0 - 0.7, z, w, 5.1, d, matC(R2, { roughness: 0.95 }), { indestructible: true });
    shell(CLX, CLZ - 5, 20, 2);            // dos du requin (nord)
    shell(CLX - 7, CLZ + 2, 2, 12);        // joue ouest
    shell(CLX + 7, CLZ + 2, 2, 12);        // joue est
    shell(CLX - 5.5, CLZ + 7, 5, 2);       // commissure ouest de la bouche
    shell(CLX + 5.5, CLZ + 7, 5, 2);       // commissure est
    // dalle du sommet de la falaise (plancher de la maison + passage devant).
    // Le grand escalier extérieur reste au SUD du bord de dalle (z CLZ+9) :
    // sa marche du haut affleure la dalle, on débouche dessus en marchant
    // tout droit — et aucune marche ne passe sous ce plafond bas.
    makeStructBox(CLX, h0 + 4.4, CLZ + 1, 22, 0.6, 16, matC(R2, { roughness: 0.95 }), { indestructible: true });
    // roches en surplomb pour casser les faces plates du rocher
    hdeco(BOX, R1, CLX - 8, h0 + 2.2, CLZ - 3, 3, 3.4, 3, 0.12, 0.3, 0.18);
    hdeco(BOX, R3, CLX + 8.5, h0 + 3, CLZ + 1, 2.6, 3.8, 2.6, 0.2, -0.25, 0.1);
    hdeco(BOX, R1, CLX - 6, h0 + 1.4, CLZ + 6.4, 2.2, 2.4, 2.2, 0.08, 0.5, 0.24);
    hdeco(BOX, R3, CLX + 5.5, h0 + 1, CLZ - 4.5, 2.4, 2, 2.4, 0.15, -0.4, 0.2);
    // mâchoire inférieure praticable (petit marchepied devant la bouche)
    makeStructBox(CLX, h0 - 0.25, CLZ + 10.75, 12, 0.7, 5.5, matC(R1, { roughness: 0.95 }), { indestructible: true });
    // mâchoire supérieure relevée, béante (déco au-dessus de l'entrée)
    hdeco(cragGeo, R1, CLX, CT + 0.2, CLZ + 12, 13, 1.6, 5.5, -0.12, 0, 0);
    // dents du haut (pointes en bas, accrochées à la mâchoire supérieure)
    for (let t = -3; t <= 3; t++)
      hdeco(PRISM_GEO, 0xfafcff, CLX + t * 1.35, h0 + 4.35 + (1 - Math.abs(t) / 3.6) * 1.15, CLZ + 13.6, 0.9, 1.6, 0.9, Math.PI, 0, 0);
    // dents du bas (plantées sur la mâchoire inférieure)
    // Une vraie entrée piétonne au milieu : plus de dent traversée par le
    // joueur. Les dents latérales sont solides, hors du couloir central.
    for (const t of [-3, -2, 2, 3]) {
      hdeco(PRISM_GEO, 0xfafcff, CLX + t * 1.5, h0 + 0.45, CLZ + 12.6, 0.85, 1.4, 0.85, 0, 0, 0);
      propBox(CLX + t * 1.5, h0 + 0.45, CLZ + 12.6, 0.33, 0.33, 1.1);
    }
    // yeux dorés furieux + narines + ouïes gravées sur les flancs
    hdeco(BOX, 0x111318, CLX - 6.3, h0 + 3.1, CLZ + 8.1, 1.1, 0.7, 1.3, 0, 0.3, 0);
    hdeco(BOX, 0x111318, CLX + 6.3, h0 + 3.1, CLZ + 8.1, 1.1, 0.7, 1.3, 0, -0.3, 0);
    hdeco(BOX, GOLD, CLX - 6.1, h0 + 3.1, CLZ + 8.75, 0.35, 0.3, 0.1, 0, -0.3, 0);
    hdeco(BOX, GOLD, CLX + 6.1, h0 + 3.1, CLZ + 8.75, 0.35, 0.3, 0.1, 0, 0.3, 0);
    hdeco(BOX, RD, CLX - 1.4, h0 + 3.7, CLZ + 8.15, 0.5, 0.3, 0.5, 0, 0, 0.2);
    hdeco(BOX, RD, CLX + 1.4, h0 + 3.7, CLZ + 8.15, 0.5, 0.3, 0.5, 0, 0, -0.2);
    for (const sgn of [-1, 1]) for (let g = 0; g < 3; g++)
      hdeco(BOX, RD, CLX + sgn * 8.15, h0 + 1.6 + g * 0.15, CLZ + 1 + g * 1.1, 0.15, 2.3, 0.7, 0, 0, sgn * 0.5);

    // Massif facetté : les joues et l'arrière relient la tête au terrain.
    // Les volumes n'empiètent ni sur la bouche centrale ni sur l'escalier est.
    for (const [dx, dz, sx, sy, sz] of [[-8.4, -3, 6, 6, 9], [8.4, -3, 5, 5.8, 8], [-7.6, 6, 4.3, 4.9, 5], [7.6, 6, 3.5, 4.9, 5], [-3, -6, 10, 5.4, 5], [4, -6, 9, 5, 5]]) {
      hdeco(cragGeo, R1, CLX + dx, h0 + sy * 0.4, CLZ + dz, sx, sy, sz, 0, dx * 0.07, 0);
    }
    // Sourcils et nez prolongent la silhouette plutôt que de laisser deux
    // yeux plaqués sous une dalle rectangulaire.
    for (const s of [-1, 1]) {
      hdeco(cragGeo, R3, CLX + s * 5.5, h0 + 4.1, CLZ + 9.3, 4.8, 2.0, 5.8, 0.08, s * 0.15, s * 0.15);
      hdeco(cragGeo, R1, CLX + s * 3.4, h0 + 5.3, CLZ + 11, 7, 1.6, 4, -0.15, s * 0.1, 0);
      hdeco(BOX, 0x20252b, CLX + s * 5.6, h0 + 3.15, CLZ + 10.6, 1.3, 0.55, 0.15, 0, s * 0.15, s * 0.13);
      hdeco(BOX, 0xd4a44b, CLX + s * 5.6, h0 + 3.15, CLZ + 10.71, 0.55, 0.24, 0.06);
    }

    // ============ MINI GROTTE (l'intérieur de la gueule) ============
    makeStructBox(CLX, h0 - 0.1, CLZ + 1, 12.4, 0.16, 10.2, matC(RD, { roughness: 0.95 }), { indestructible: true }); // sol de pierre
    // cristaux turquoise et caisses de matériel
    hdeco(PRISM_GEO, 0x9fe8e8, CLX - 4.4, h0 + 0.1, CLZ - 3.2, 0.7, 1.5, 0.7, 0, 0, 0.2);
    hdeco(PRISM_GEO, 0x9fe8e8, CLX - 3.5, h0 + 0.1, CLZ - 3.7, 0.5, 1.0, 0.5, 0, 0, -0.15);
    hdeco(PRISM_GEO, 0x9fe8e8, CLX + 4.5, h0 + 0.1, CLZ - 2.9, 0.6, 1.2, 0.6, 0, 0, 0.25);
    hdeco(BOX, 0x8a6a45, CLX + 4.2, h0 + 0.1, CLZ + 3.4, 1.2, 1.2, 1.2, 0, 0.3, 0);
    hdeco(BOX, 0x8a6a45, CLX + 4.2, h0 + 1.3, CLZ + 3.4, 1.0, 1.0, 1.0, 0, -0.2, 0);
    hdeco(BOX, 0x7a5c3a, CLX - 4.3, h0 + 0.1, CLZ + 3.2, 1.4, 0.8, 0.9, 0, 0.15, 0);
    const caveL = new THREE.PointLight(0x3fd0ff, 3.5, 9); caveL.position.set(CLX, h0 + 2.6, CLZ + 0.5); scene.add(caveL);
    spawnChest(CLX - 1.6, h0 + 0.2, CLZ - 2.6);
    ammoBoxes.push(spawnAmmoBox(CLX + 1.8, h0 + 0.1, CLZ - 2.4));
    lootSpots.push({ x: CLX, y: h0 + 0.6, z: CLZ + 1 });
    { const H = curHouse; curHouse = null; finishHouse(H); }

    // ============ GRANDE MAISON (villa blanche sur le dos du requin) ============
    curHouse = { boxes: [], deco: [], mesh: null };
    // ---- RDC (grand salon) : porte pleine hauteur au sud, baies vitrées
    const bay = (u, w, y0 = 0.65, y1 = 3.35) => ({ u, w, y0, y1, kind: 'window' });
    villaWall('x', HX, HZ - 5.1, 15, CT, 4.2, [bay(-3.5, 4), bay(3.5, 4)]);
    villaWall('x', HX, HZ + 5.1, 15, CT, 4.2, [bay(-4.35, 4.8), { u: 0, w: 2.4, y0: 0, y1: 3.4, kind: 'door' }, bay(4.35, 4.8)]);
    for (const s of [-1, 1]) villaWall('z', HX + s * 7.3, HZ, 10.2, CT, 4.2, [bay(-2.4, 3.2), bay(2.4, 3.2)]);
    hdeco(BOX, GOLD, HX, CT + 4.25, HZ - 5.1, 15, 0.16, 0.16);
    // ---- dalle du 1er avec trémie d'escalier : la trémie couvre TOUTE la
    // montée de l'escalier ouest (z HZ-4.5 .. HZ+3.6), sinon les marches
    // basses passent sous la dalle et son plafond à CT+4.2 éjecte le joueur
    makeStructBox(HX - 7.15, CT + 4.2, HZ, 1.3, 0.4, 10.6, matC(DK), { indestructible: true });
    makeStructBox(HX + 1.95, CT + 4.2, HZ, 11.7, 0.4, 10.6, matC(DK), { indestructible: true });
    makeStructBox(HX - 5.2, CT + 4.2, HZ - 4.6, 2.6, 0.4, 1.4, matC(DK), { indestructible: true });
    makeStructBox(HX - 5.2, CT + 4.2, HZ + 4.45, 2.6, 0.4, 1.7, matC(DK), { indestructible: true });
    // ---- escalier intérieur RDC -> 1er (le long du mur ouest, vers le nord)
    for (let s = 0; s < 11; s++)
      makeStructBox(HX - 5.2, CT, HZ + 3.2 - s * 0.68, 2.4, 0.2 + s * 0.4, 0.75, matC(0xc9c2b4, { roughness: 0.6 }), { indestructible: true });
    // ---- 1er (chambre + bureau) : porte-fenêtre au sud sur le balcon
    villaWall('x', HX, HZ - 4.3, 13, CT + 4.6, 3.4, [bay(-3.2, 3.6, 0.6, 2.8), bay(3.2, 3.6, 0.6, 2.8)]);
    villaWall('x', HX, HZ + 4.3, 13, CT + 4.6, 3.4, [bay(-3.85, 4.1, 0.6, 2.8), { u: 0, w: 2.4, y0: 0, y1: 2.6, kind: 'door' }, bay(3.85, 4.1, 0.6, 2.8)]);
    for (const s of [-1, 1]) villaWall('z', HX + s * 6.3, HZ, 8.6, CT + 4.6, 3.4, [bay(0, 6.4, 0.6, 2.8)]);
    hdeco(BOX, GOLD, HX, CT + 8.05, HZ - 4.3, 13, 0.16, 0.16);
    // ---- balcon en surplomb au sud du 1er
    makeStructBox(HX, CT + 4.2, HZ + 5.8, 13, 0.4, 3, matC(DK), { indestructible: true });
    villaRail(HX, HZ + 7.2, 12.8, 0.12, CT + 4.6);
    for (const s of [-1, 1]) villaRail(HX + s * 6.4, HZ + 5.8, 0.12, 2.8, CT + 4.6);
    // ---- escalier intérieur 1er -> toit : le long du mur EST (il ne peut pas
    // rester empilé au-dessus de l'escalier du RDC : la superposition des deux
    // montées laisserait 1,6 m de plafond et coincerait la tête du joueur)
    for (let s = 0; s < 10; s++)
      makeStructBox(HX + 5, CT + 4.6, HZ + 2.5 - s * 0.68, 2.2, 0.15 + s * 0.4, 0.75, matC(0xc9c2b4, { roughness: 0.6 }), { indestructible: true });
    // ---- dalle du toit avec écoutille au-dessus de l'escalier est
    makeStructBox(HX - 2.05, CT + 8, HZ, 11.5, 0.4, 10.6, matC(DK), { indestructible: true });
    makeStructBox(HX + 7.05, CT + 8, HZ, 1.5, 0.4, 10.6, matC(DK), { indestructible: true });
    makeStructBox(HX + 5, CT + 8, HZ - 4.8, 2.6, 0.4, 1.0, matC(DK), { indestructible: true });
    makeStructBox(HX + 5, CT + 8, HZ + 4.25, 2.6, 0.4, 2.1, matC(DK), { indestructible: true });
    // parapet plein (avec collider) devant la sortie d'escalier : sans lui, on
    // débouche sur le toit en marchant tout droit et on tombe du bord nord
    makeStructBox(HX + 5, CT + 8.4, HZ - 5.1, 2.6, 1.0, 0.25, wallM, { indestructible: true });
    // ---- terrasse sur le toit : piscine, auvent doré, transats, garde-corps
    hdeco(BOX, 0xffffff, HX + 1, CT + 8.45, HZ - 2, 5, 0.3, 3.5);
    hdeco(BOX, 0x9fe0e8, HX + 1, CT + 8.67, HZ - 2, 4.5, 0.22, 3);
    for (const [px2, pz2] of [[-4, 0.5], [2, 0.5], [-4, 4.2], [2, 4.2]]) makeStructBox(HX + px2, CT + 8.4, HZ + pz2, 0.35, 3, 0.35, matC(GOLD, { metalness: 0.6 }), { indestructible: true });
    makeStructBox(HX - 1, CT + 11.4, HZ + 2.35, 7.6, 0.35, 5.4, matC(DK), { indestructible: true });
    hdeco(BOX, GL, HX - 1, CT + 11.95, HZ + 4.9, 6.5, 1.5, 0.1);
    hdeco(BOX, 0x2c3a4a, HX - 2.5, CT + 8.5, HZ + 2.4, 0.8, 0.35, 1.9, 0, 0.3, 0);
    hdeco(BOX, 0x2c3a4a, HX - 0.5, CT + 8.5, HZ + 2.4, 0.8, 0.35, 1.9, 0, -0.2, 0);
    for (const s of [-1, 1]) {
      villaRail(HX, HZ + s * 5.15, 15.1, 0.12, CT + 8.4);
      villaRail(HX + s * 7.55, HZ, 0.12, 10.3, CT + 8.4);
    }
    // ---- aménagement intérieur : salon (RDC) puis chambre et bureau (1er)
    hdeco(BOX, 0xb99e7a, HX + 1, CT + 0.03, HZ + 1, 11, 0.06, 8);       // parquet RDC
    hdeco(BOX, 0x2c3a4a, HX + 1.5, CT + 0.09, HZ + 1.5, 5, 0.04, 3.4);  // tapis
    hdeco(BOX, 0x3a4a5c, HX + 2.6, CT + 0.2, HZ + 1.5, 1.1, 0.75, 4.2); // canapé
    hdeco(BOX, 0x3a4a5c, HX + 2.6, CT + 0.95, HZ - 0.7, 1.1, 1.5, 0.9); // dossier
    hdeco(BOX, 0x2c3a4a, HX + 1.2, CT + 0.45, HZ + 1.5, 1.4, 0.5, 2.4); // table basse
    hdeco(BOX, 0x59606c, HX - 3, CT + 0.1, HZ - 4.6, 2.6, 2.6, 0.7);    // cheminée
    hdeco(BOX, 0x111318, HX - 3, CT + 0.6, HZ - 4.35, 1.4, 1.2, 0.3);
    hdeco(BOX, 0xff8c3a, HX - 3, CT + 0.5, HZ - 4.3, 0.9, 0.5, 0.2);
    hdeco(BOX, 0x6b4a2e, HX + 6.6, CT + 0.1, HZ + 2.5, 0.8, 2.6, 3);    // bibliothèque
    hdeco(BOX, 0x111318, HX + 4.5, CT + 1.5, HZ - 4.75, 3, 1.7, 0.15);  // écran
    const salonL = new THREE.PointLight(0xffd76e, 6, 13); salonL.position.set(HX + 1, CT + 3, HZ); scene.add(salonL);
    const fireL = new THREE.PointLight(0xff8c3a, 4, 7); fireL.position.set(HX - 3, CT + 1, HZ - 3.5); scene.add(fireL);
    hdeco(BOX, 0xb99e7a, HX + 1, CT + 4.63, HZ, 11, 0.06, 8);           // parquet 1er
    hdeco(BOX, 0xf4f1ea, HX + 2.4, CT + 4.7, HZ - 1.5, 2.6, 0.55, 3.6); // lit
    hdeco(BOX, 0x2c3a4a, HX + 2.4, CT + 5.1, HZ - 1.5, 2.4, 0.25, 2.6); // couette
    hdeco(BOX, 0xf4f1ea, HX + 2.4, CT + 5.25, HZ - 2.6, 2.4, 0.2, 0.6); // oreillers
    hdeco(BOX, 0x6b4a2e, HX + 0.5, CT + 4.7, HZ - 2.9, 0.6, 0.5, 0.6);  // chevet
    hdeco(BOX, 0x8a8f98, HX - 2.5, CT + 4.7, HZ - 3, 2.6, 0.75, 1.1);   // bureau
    hdeco(BOX, 0x111318, HX - 2.5, CT + 5.5, HZ - 3.9, 2.2, 1.3, 0.1);  // écran du bureau
    hdeco(BOX, 0x6b4a2e, HX - 2.5, CT + 5.35, HZ - 2.2, 0.7, 0.35, 0.7);// chaise
    hdeco(BOX, 0x6b4a2e, HX + 2.5, CT + 4.7, HZ + 2.7, 1.2, 2.4, 2.6);  // armoire
    const bedL = new THREE.PointLight(0xffe9b8, 4, 10); bedL.position.set(HX + 1, CT + 6.8, HZ); scene.add(bedL);
    // butin de la maison : coffres au RDC et sur le toit, butin au 1er
    spawnChest(HX + 3.5, CT + 0.2, HZ - 2.5);
    spawnChest(HX + 4.5, CT + 8.5, HZ + 3.5);
    ammoBoxes.push(spawnAmmoBox(HX + 2, CT + 4.7, HZ + 1));
    lootSpots.push({ x: HX + 1, y: CT + 0.6, z: HZ + 2 });
    lootSpots.push({ x: HX - 2, y: CT + 5.2, z: HZ });
    lootSpots.push({ x: HX - 2, y: CT + 8.9, z: HZ - 2.5 });
    { const H = curHouse; curHouse = null; finishHouse(H); }

    // ============ alentours : escalier, phare, hélipad, rochers ============
    curHouse = { boxes: [], deco: [], mesh: null };
    // grand escalier extérieur (à l'est de la falaise) : de la plage sud au
    // bord de la dalle (z CLZ+9). La marche du haut affleure la dalle — on
    // débouche directement sur la terrasse devant la maison, sans marche
    // flottante et sans plafond bas au-dessus de la montée.
    for (let s = 0; s < 13; s++) {
      makeStructBox(CLX + 10, h0 - 0.15, CLZ + 18 - s * 0.75, 3.4, 0.35 + s * 0.4, 0.85, matC(M, { roughness: 0.5 }), { indestructible: true });
      hdeco(BOX, GOLD, CLX + 11.8, h0 + 0.65 + s * 0.4, CLZ + 18 - s * 0.75, 0.12, 0.9, 0.12);
    }
    // Promenade à joints : les trajets bouche/ponton/escalier/hélipad
    // partagent le même dallage, posé au sol sans marche infranchissable.
    for (const [dx, dz, w, d] of [[0, 7, 3.2, 10], [-6, 12, 15, 2.6], [7.5, 12, 12, 2.6], [12.5, 9, 2.8, 6]]) {
      hdeco(BOX, 0xb9b6aa, p.x + dx, h0 + 0.035, p.z + dz, w, 0.07, d);
      const n = Math.floor(Math.max(w, d) / 1.2);
      for (let i = 1; i < n; i++) hdeco(BOX, 0x8e938f, p.x + dx + (w > d ? (i / n - 0.5) * w : 0), h0 + 0.073, p.z + dz + (d > w ? (i / n - 0.5) * d : 0), w > d ? 0.035 : w, 0.006, d > w ? 0.035 : d);
    }
    // Le bunker reste accessible au sud, mais s'encastre désormais dans un
    // affleurement plutôt que d'être un cube posé au milieu de la pelouse.
    for (const [dx, dz, w, h, d] of [[17, -5.3, 9, 4.6, 2.8], [21.5, -0.6, 2.5, 4.1, 7]]) {
      hdeco(cragGeo, R2, p.x + dx, h0 + h * 0.42, p.z + dz, w, h, d, 0, 0.1, 0);
      propBox(p.x + dx, h0, p.z + dz, w * 0.32, d * 0.32, h * 0.7);
    }
    // rochers gris autour de l'île
    for (const [rx, rz, rs] of [[-14, -12, 3], [13, -14, 2.4], [17, 11, 2.8], [-16, 13, 2.2]]) {
      hdeco(BOX, 0x59606c, p.x + rx, p.h - 0.6, p.z + rz, rs, rs * 1.1, rs, 0.1, 0.4, 0.2);
    }
    // phare rouge et blanc
    {
      const lx = p.x - 13, lz = p.z - 9;
      makeStructBox(lx, p.h, lz, 2.6, 1, 2.6, matC(0x8d929a, { roughness: 0.6 }), { indestructible: true });
      for (let s = 0; s < 5; s++) hdeco(CYL_GEO, s % 2 ? 0xd2483a : 0xf4f1ea, lx, p.h + 1 + s * 1.5, lz, 1.7 - s * 0.08, 1.5, 1.7 - s * 0.08);
      hdeco(CYL_GEO, 0x2c3a4a, lx, p.h + 8.8, lz, 1.4, 1.1, 1.4);
      hdeco(BOX, 0xffd23f, lx, p.h + 9.4, lz, 0.9, 0.9, 0.9);
      hdeco(CYL_GEO, 0x3a3f47, lx, p.h + 10.3, lz, 0.2, 1.6, 0.2);
    }
    // hélipad en porte-à-faux au-dessus de l'eau
    {
      const hx = p.x + 17, hz = p.z + 10;
      makeStructBox(hx, p.h - 0.4, hz, 6, 0.5, 6, matC(0x3a3f47), { indestructible: true });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const x = hx + sx * 2.5, z = hz + sz * 2.5, foot = Math.min(p.h - 0.8, terrainH(x, z) - 0.3);
        makeStructBox(x, foot, z, 0.32, p.h - 0.4 - foot, 0.32, matC(0x8a8f98), { indestructible: true });
        hdeco(BOX, 0x8a8f98, x, p.h - 0.62, hz, 0.16, 0.16, 5.3);
      }
      hdeco(CYL_GEO, 0x1f2430, hx, p.h + 0.2, hz, 2.2, 0.5, 2.2);
      hdeco(BOX, 0xffd23f, hx - 0.75, p.h + 0.5, hz, 0.45, 0.06, 1.7);
      hdeco(BOX, 0xffd23f, hx + 0.75, p.h + 0.5, hz, 0.45, 0.06, 1.7);
      hdeco(BOX, 0xffd23f, hx, p.h + 0.5, hz, 1.5, 0.06, 0.45);
    }

    // ---- CASCADE DE LA FALAISE : l'eau déborde du sommet du rocher ouest et
    // retombe dans un bassin turquoise au pied de la falaise (texture
    // défilante + embruns, comme la cascade de la Grotte)
    {
      const wfx = CLX - 8.9, wfz = CLZ + 2.5;
      // Source aménagée alimentée par une conduite, déversoir puis bassin
      // bordé de pierre : l'eau ne naît plus dans le vide au-dessus du rocher.
      makeStructBox(wfx, CT - 0.2, wfz, 2.8, 0.18, 2.7, matC(RD), { indestructible: true });
      hdeco(BOX, 0x73cbd4, wfx, CT + 0.02, wfz, 2.3, 0.06, 2.2);
      hdeco(CYL_GEO, 0x879ca5, wfx + 0.8, CT + 0.28, wfz - 1.0, 0.24, 1.4, 0.24, 0, 0, Math.PI / 2);
      for (const s of [-1, 1]) makeStructBox(wfx, CT - 0.1, wfz + s * 1.25, 2.8, 0.45, 0.22, matC(R1), { indestructible: true });
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2;
        hdeco(cragGeo, R3, wfx + Math.cos(a) * 1.7, h0 + 0.15, wfz + Math.sin(a) * 2.05, 1, 0.6, 1, 0, a, 0);
      }
      const wfTex = canvasTex((g, s) => {
        g.fillStyle = 'rgba(190,230,255,0.9)'; g.fillRect(0, 0, s, s);
        for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.5})`; g.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 4, 12 + Math.random() * 30); }
      }, 128);
      wfTex.wrapS = wfTex.wrapT = THREE.RepeatWrapping;
      const wf = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.35, 5.6, 12, 1, true), new THREE.MeshBasicMaterial({ map: wfTex, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
      wf.position.set(wfx, h0 + 2.6, wfz); scene.add(wf);
      const pool = new THREE.Mesh(CYL_GEO, matC(0x53d8e8, { transparent: true, opacity: 0.7, roughness: 0.15 }));
      pool.scale.set(2.2, 0.14, 2.8); pool.position.set(wfx, h0 + 0.07, wfz); scene.add(pool);
      spyFx.push((dt) => {
        wfTex.offset.y -= dt * 0.85;
        if (MR() < dt * 2.5) burst(_v1.set(wfx + (MR() - 0.5) * 2.2, h0 + 0.1, wfz + (MR() - 0.5) * 2.4), 0xbfe8ff, 2, 2.2, 0.09, 0.4, 0.5);
      });
    }

    // ---- LANTERNES DE LA BOUCHE : deux mâts lumineux encadrent l'entrée de
    // la gueule (matériau émissif + point light chaude)
    for (const s of [-1, 1]) {
      const lx = CLX + s * 6.8, lz = CLZ + 11.8;
      hdeco(CYL_GEO, 0x3a3f47, lx, h0 + 1.3, lz, 0.12, 2.6, 0.12);
      hdeco(BOX, 0x3a3f47, lx, h0 + 3.05, lz, 0.46, 0.12, 0.46);
      const lamp = new THREE.Mesh(BOX, matC(0xffd9a0, { emissive: 0xff9a2e, emissiveIntensity: 1.6 }));
      lamp.scale.set(0.34, 0.42, 0.34); lamp.position.set(lx, h0 + 2.75, lz); scene.add(lamp);
      const ll = new THREE.PointLight(0xffb45e, 2.2, 7); ll.position.set(lx, h0 + 2.8, lz); scene.add(ll);
    }

    // ---- DRAPEAU GHOST + PARABOLE DE COMMUNICATION sur le toit de la villa
    hdeco(CYL_GEO, 0xb2b7bd, HX - 6.2, CT + 10.4, HZ - 4.6, 0.1, 4, 0.1);
    hdeco(BOX, 0x1f3a8a, HX - 5.1, CT + 11.7, HZ - 4.6, 1.9, 1.2, 0.06);
    hdeco(BOX, 0xffffff, HX - 5.1, CT + 11.7, HZ - 4.54, 0.55, 0.55, 0.02);
    {
      const dx = HX - 5.8, dz = HZ + 4.5;
      hdeco(CYL_GEO, 0x8a8f98, dx, CT + 9.2, dz, 0.14, 1.7, 0.14);
      const dish = new THREE.Group();
      const disc = new THREE.Mesh(CYL_GEO, matC(0xe6e8eb, { roughness: 0.4, metalness: 0.3 }));
      disc.scale.set(1.8, 0.22, 1.8); disc.position.y = 0.55; disc.rotation.x = -0.45; dish.add(disc);
      const arm = new THREE.Mesh(BOX, matC(0x8a8f98)); arm.scale.set(0.1, 0.8, 0.1); arm.position.set(0, 0.8, 0.35); dish.add(arm);
      dish.position.set(dx, CT + 10, dz); scene.add(dish);
      spyFx.push((dt, t) => { dish.rotation.y = t * 0.5; });
    }

    // ---- COIN PLAGE (côté ouest) : parasol, transats, serviette et ballon
    hdeco(CYL_GEO, 0xdac89d, p.x - 6.5, p.h + 0.018, p.z + 17.3, 10.5, 0.03, 7.5);
    hdeco(CYL_GEO, 0xd8d2c4, p.x - 6.2, p.h + 1.15, p.z + 17, 0.09, 2.3, 0.09, 0.22, 0, 0);
    hdeco(SPH_GEO, 0xe8563f, p.x - 6.5, p.h + 2.3, p.z + 17.3, 2.7, 1.0, 2.7);
    hdeco(SPH_GEO, 0xf4f1ea, p.x - 6.5, p.h + 2.85, p.z + 17.3, 0.35, 0.35, 0.35);
    hdeco(BOX, 0x3a4a5c, p.x - 8.8, p.h + 0.28, p.z + 16, 0.8, 0.22, 1.9, 0, 0.35, 0);
    hdeco(BOX, 0x3a4a5c, p.x - 8.15, p.h + 0.75, p.z + 15.5, 0.8, 0.55, 0.65, -0.4, 0.35, 0);
    hdeco(BOX, 0x3a4a5c, p.x - 4.4, p.h + 0.28, p.z + 18.7, 0.8, 0.22, 1.9, 0, -0.3, 0);
    hdeco(BOX, 0x3a4a5c, p.x - 4.75, p.h + 0.75, p.z + 19.25, 0.8, 0.55, 0.65, -0.4, -0.3, 0);
    hdeco(BOX, 0x3fa9ff, p.x - 5.2, p.h + 0.04, p.z + 19.9, 1.1, 0.05, 2.2, 0, 0.3, 0);
    hdeco(SPH_GEO, 0xf4f1ea, p.x - 7.6, p.h + 0.35, p.z + 19.2, 0.55, 0.55, 0.55);
    hdeco(BOX, 0xd2483a, p.x - 7.6, p.h + 0.35, p.z + 19.2, 0.57, 0.18, 0.57);

    // ---- PONTON EN BOIS au sud-ouest + barque amarrée + bouées : le ponton
    // part de la plage et s'avance 20 m au-dessus de l'eau
    {
      const px = p.x - 12, pz0 = p.z + 13, pz1 = p.z + 33;
      const deck = p.h + 0.45;
      makeStructBox(px, deck - 0.3, (pz0 + pz1) / 2, 2.8, 0.3, pz1 - pz0, matC(0x8a6a45, { roughness: 0.9 }), { indestructible: true });
      for (let i = 0; i <= 4; i++) for (const s of [-1, 1]) {
        const x = px + s * 1.18, z = pz0 + i * 5;
        const foot = Math.min(-0.8, terrainH(x, z) - 0.5), top = deck + 0.35;
        hdeco(CYL_GEO, 0x6b4a2c, x, (foot + top) / 2, z, 0.28, top - foot, 0.28);
        propBox(x, deck, z, 0.14, 0.14, 0.35);
        hdeco(BOX, 0x6b4a2c, px, deck - 0.4, z, 2.8, 0.22, 0.25);
      }
      for (let i = 0; i < 40; i++) hdeco(BOX, 0x6b4a2c, px, deck + 0.007, pz0 + 0.25 + i * 0.5, 2.75, 0.014, 0.025);
      hdeco(BOX, 0x6b4a2c, px - 1.45, p.h + 0.62, (pz0 + pz1) / 2, 0.14, 0.1, pz1 - pz0);
      hdeco(BOX, 0x6b4a2c, px + 1.45, p.h + 0.62, (pz0 + pz1) / 2, 0.14, 0.1, pz1 - pz0);
      hdeco(CYL_GEO, 0xffc400, px, p.h + 0.85, pz1 - 0.8, 0.14, 0.6, 0.14);
      // barque amarrée au bout du ponton (flotte, tangue et roule doucement)
      const boat = new THREE.Group();
      addBox(boat, 1.6, 0.5, 3.4, 0, 0.25, 0, matC(0x8a6a45, { roughness: 0.85 }));
      addBox(boat, 1.2, 0.16, 2.6, 0, 0.58, 0, matC(0x9a7a55, { roughness: 0.85 }));
      addBox(boat, 1.1, 0.1, 0.4, 0, 0.66, 0.4, matC(0x7a5c3a, { roughness: 0.9 }));
      addBox(boat, 1.1, 0.1, 0.4, 0, 0.66, -0.5, matC(0x7a5c3a, { roughness: 0.9 }));
      scene.add(boat);
      boat.position.set(px - 2.7, 0.42, pz1 - 3);
      spyFx.push((dt, t) => {
        boat.position.y = 0.42 + Math.sin(t * 1.1) * 0.08;
        boat.rotation.z = Math.sin(t * 0.9) * 0.04;
        boat.rotation.x = Math.sin(t * 0.7 + 1) * 0.03;
      });
      // deux bouées rouge et blanc qui dansent au large
      for (const [bx, bz, ph] of [[-7, 37, 0], [-18, 39, 1.7]]) {
        const bu = new THREE.Mesh(SPH_GEO, matC(0xd2483a)); bu.scale.set(0.78, 0.58, 0.78); bu.position.set(p.x + bx, 0.3, p.z + bz); scene.add(bu);
        const bt = new THREE.Mesh(SPH_GEO, matC(0xf4f1ea)); bt.scale.setScalar(0.34); bt.position.set(p.x + bx, 0.75, p.z + bz); scene.add(bt);
        spyFx.push((dt, t) => { const y = 0.3 + Math.sin(t * 1.4 + ph) * 0.12; bu.position.y = y; bt.position.y = y + 0.45; });
      }
    }
    { const H = curHouse; curHouse = null; finishHouse(H); }
    // aileron dans l'eau au large
    const fa = Math.atan2(p.z, p.x);
    const fin = new THREE.Mesh(PRISM_GEO, matC(0x6b7380));
    fin.scale.set(2.2, 3.2, 3.2); fin.rotation.z = -Math.PI / 2; fin.rotation.y = -fa;
    fin.position.set(p.x + Math.cos(fa) * (p.r + 20), 1.2, p.z + Math.sin(fa) * (p.r + 20));
    scene.add(fin);
  } else if (p.key === 'yacht') {
    // ---- LE YACHT : grand yacht de luxe à 4 niveaux, à flot en pleine mer (plus d'île autour).
    // Repère local (u le long du navire, bout à -u ; v en travers). Ligne de flottaison y = 0.
    const D0 = 2.4, D1 = 6.4, D2 = 10.2, D3 = 13.6; // dessus du pont principal / pont 2 / pont 3 / toit de la timonerie
    curHouse = { boxes: [], deco: [], mesh: null };
    const hullM = matC(0xf2f4f8, { metalness: 0.3, roughness: 0.4 });
    const deckM = matC(0xe9d7b0, { roughness: 0.7 });
    const cabM = matC(0xf4f5f8, { metalness: 0.15, roughness: 0.5 });
    const GL = 0x7fc4ee, GD = 0xffc400;
    const bx = (u0, u1, v0, v1, y0, y1, mat, o) => makeStructBox(p.x + (u0 + u1) / 2, y0, p.z + (v0 + v1) / 2, u1 - u0, y1 - y0, v1 - v0, mat, o || { indestructible: true });
    const dc = (hex, u, y, v, su, sy, sv, ry = 0) => hdeco(BOX, hex, p.x + u, y, p.z + v, su, sy, sv, 0, ry, 0);
    const pb = (u, y, v, hu, hv, h) => propBox(p.x + u, y, p.z + v, hu, hv, h);
    const rail = (u0, v0, u1, v1, y, col = true) => { // balustrade dorée (+ collider invisible)
      const L = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(L / 2.4));
      const ry = Math.atan2(u1 - u0, v1 - v0);
      for (let i = 0; i <= n; i++) dc(GD, u0 + (u1 - u0) * i / n, y + 0.45, v0 + (v1 - v0) * i / n, 0.1, 0.9, 0.1);
      dc(GD, (u0 + u1) / 2, y + 0.9, (v0 + v1) / 2, 0.1, 0.1, L + 0.12, ry);
      dc(GD, (u0 + u1) / 2, y + 0.45, (v0 + v1) / 2, 0.06, 0.06, L + 0.08, ry);
      if (col) pb((u0 + u1) / 2, y, (v0 + v1) / 2, Math.abs(u1 - u0) / 2 + 0.06, Math.abs(v1 - v0) / 2 + 0.06, 1.1);
    };
    // mur avec ouvertures : dir 'v' = mur perpendiculaire à l'axe du navire (u fixe), 'u' = mur le long du navire
    const wall = (dir, c, a0, a1, y0, y1, doors, mat) => {
      const t = 0.5; let a = a0;
      const seg = (s0, s1) => { if (s1 - s0 < 0.05) return; if (dir === 'v') bx(c - t / 2, c + t / 2, s0, s1, y0, y1, mat); else bx(s0, s1, c - t / 2, c + t / 2, y0, y1, mat); };
      for (const d of doors) { seg(a, d - 1.5); if (dir === 'v') bx(c - t / 2, c + t / 2, d - 1.5, d + 1.5, y1 - 0.8, y1, mat); else bx(d - 1.5, d + 1.5, c - t / 2, c + t / 2, y1 - 0.8, y1, mat); a = d + 1.5; }
      seg(a, a1);
    };

    // ---- COQUE (u -28..29) + étrave en gradins + pont principal en teck clair
    bx(-28, 29, -7, 7, -3, 2, hullM);
    bx(-28, 29, -7, 7, 2, D0, deckM);
    for (const [u0, u1, hw] of [[-31, -28, 6.2], [-33.5, -31, 4.6], [-35.5, -33.5, 3.0], [-37, -35.5, 1.4]]) { bx(u0, u1, -hw, hw, -3, 2, hullM); bx(u0, u1, -hw, hw, 2, D0, deckM); }
    dc(0x1f3a8a, 0.5, -0.1, -7.04, 57, 0.5, 0.06); dc(0x1f3a8a, 0.5, -0.1, 7.04, 57, 0.5, 0.06);   // ligne de flottaison bleue
    dc(GD, 0.5, 1.3, -7.06, 57, 0.3, 0.06); dc(GD, 0.5, 1.3, 7.06, 57, 0.3, 0.06);                  // liseré doré
    for (let i = 0; i < 17; i++) { const u = -25 + i * 3.3; dc(0x9fd8ff, u, 0.6, -7.07, 0.7, 0.7, 0.05); dc(0x9fd8ff, u, 0.6, 7.07, 0.7, 0.7, 0.05); }
    // plage arrière : plateforme de bain + 6 marches qui montent jusqu'au pont (on embarque depuis l'eau)
    bx(35, 38, -3.2, 3.2, -1.2, -0.4, deckM);
    for (let k = 1; k <= 6; k++) bx(35 - k, 36 - k, -2.5, 2.5, -1.2, -0.4 + (D0 + 0.4) / 6 * k, deckM);
    dc(GD, 36.5, -0.2, -3.25, 3, 0.1, 0.08); dc(GD, 36.5, -0.2, 3.25, 3, 0.1, 0.08);
    // garde-corps du pont principal (bords latéraux + étrave)
    rail(-28, -6.85, 29, -6.85, D0); rail(-28, 6.85, 29, 6.85, D0);
    rail(-31, -6.05, -28, -6.85, D0, false); rail(-31, 6.05, -28, 6.85, D0, false);
    for (const [u0, u1, hw0, hw1] of [[-31, -33.5, 6.05, 4.45], [-33.5, -35.5, 4.45, 2.85], [-35.5, -37, 2.85, 1.25]]) { rail(u0, -hw0, u1, -hw1, D0, false); rail(u0, hw0, u1, hw1, D0, false); }
    rail(-37, -1.25, -37, 1.25, D0, false);

    // ---- PONT PRINCIPAL : proue (jacuzzi, bains de soleil), SALON, plage arrière avec hélipad
    // jacuzzi
    dc(0xf4f5f8, -33, D0 + 0.35, 0, 3.4, 0.7, 3.4); dc(0x4fd0e0, -33, D0 + 0.72, 0, 2.7, 0.06, 2.7); dc(GD, -33, D0 + 0.74, 0, 3.5, 0.05, 3.5);
    pb(-33, D0, 0, 1.7, 1.7, 0.7);
    for (const v of [-3.2, 3.2]) { dc(0xffffff, -29, D0 + 0.3, v, 2.2, 0.6, 0.9); dc(0x2c6fbb, -29, D0 + 0.64, v, 2.1, 0.08, 0.8); dc(0xffffff, -29.9, D0 + 0.85, v, 0.3, 0.6, 0.85, 0); pb(-29, D0, v, 1.1, 0.45, 0.65); }
    // mât de proue + fanion GHOST
    dc(0xf4f1ea, -36.5, D0 + 2.2, 0, 0.14, 4.4, 0.14); dc(0x1f3a8a, -36.5, D0 + 3.9, 0.9, 0.05, 0.9, 1.7);
    // SALON : murs à portes (proue et poupe), baies vitrées, plafond = sol du pont 2
    wall('u', -5, -16, 8, D0, D1 - 0.4, [], cabM); wall('u', 5, -16, 8, D0, D1 - 0.4, [], cabM);
    wall('v', -16, -5, 5, D0, D1 - 0.4, [0], cabM); wall('v', 8, -5, 5, D0, D1 - 0.4, [0], cabM);
    for (const sv of [-1, 1]) for (let i = 0; i < 4; i++) { dc(GL, -13 + i * 6, D0 + 1.9, sv * 5.27, 4.2, 1.5, 0.06); dc(GD, -13 + i * 6, D0 + 2.7, sv * 5.28, 4.4, 0.1, 0.08); dc(GD, -13 + i * 6, D0 + 1.1, sv * 5.28, 4.4, 0.1, 0.08); }
    for (const u of [-16.3, 8.3]) { dc(GL, u, D0 + 1.8, -3.3, 0.06, 1.8, 1.0); dc(GL, u, D0 + 1.8, 3.3, 0.06, 1.8, 1.0); }
    // plafond du salon + dalle du pont 2 (u -17..9.5)
    bx(-17, 9.5, -6.4, 6.4, D1 - 0.4, D1, deckM);
    dc(0xc6b9a0, 0, D1 - 0.46, 0, 24, 0.06, 10);
    // mobilier du salon (couloir central libre)
    dc(0x8a1f2b, -4, D0 + 0.03, 0, 22, 0.05, 6);                                   // tapis
    for (const sv of [-1, 1]) for (const u of [-11, -3]) {
      dc(0xf1e8d6, u, D0 + 0.45, sv * 4.2, 4.2, 0.9, 0.9); dc(0xf1e8d6, u, D0 + 0.95, sv * 4.6, 4.2, 0.7, 0.2); pb(u, D0, sv * 4.2, 2.1, 0.5, 0.9);
      dc(0xb0873a, u, D0 + 0.3, sv * 2.7, 1.6, 0.6, 1.2); pb(u, D0, sv * 2.7, 0.8, 0.6, 0.6);
    }
    dc(0x5a3a22, 5.4, D0 + 0.55, 3.8, 3.4, 1.1, 1.0); dc(GD, 5.4, D0 + 1.12, 3.8, 3.5, 0.06, 1.1); pb(5.4, D0, 3.8, 1.7, 0.5, 1.1);   // bar
    for (const u of [4.2, 5.4, 6.6]) { dc(0xffc400, u, D0 + 0.4, 2.7, 0.5, 0.8, 0.5); pb(u, D0, 2.7, 0.25, 0.25, 0.8); }
    dc(GD, -4, D1 - 0.9, 0, 1.6, 0.9, 1.6); dc(GD, -4, D1 - 0.5, 0, 0.3, 0.6, 0.3);   // lustre
    // PLAGE ARRIÈRE : hélipad + transats
    hdeco(CYL_GEO, 0x2c313c, p.x + 23.5, D0 + 0.06, p.z, 9.2, 0.06, 9.2);
    hdeco(CYL_GEO, 0xf1c40f, p.x + 23.5, D0 + 0.1, p.z, 7.6, 0.06, 7.6);
    dc(0x22262f, 23.5 - 1.3, D0 + 0.15, 0, 0.5, 0.06, 3.4); dc(0x22262f, 23.5 + 1.3, D0 + 0.15, 0, 0.5, 0.06, 3.4); dc(0x22262f, 23.5, D0 + 0.15, 0, 2.6, 0.06, 0.5);
    for (const sv of [-1, 1]) { dc(0xffffff, 12.2, D0 + 0.3, sv * 5.0, 2.2, 0.6, 0.9); dc(0xffc400, 12.2, D0 + 0.64, sv * 5.0, 2.1, 0.08, 0.8); pb(12.2, D0, sv * 5.0, 1.1, 0.45, 0.65); }
    // escalier extérieur vers le pont 2 (9 marches, de u 17.6 à 9.5 côté tribord)
    const sN = 9, dh = (D1 - D0) / sN;
    for (let k = 1; k <= sN; k++) bx(18.5 - k, 19.5 - k, 2.6, 5.4, D0 - 0.05, D0 + dh * k, hullM);

    // ---- PONT 2 : salon-bar en plein air + SKY LOUNGE (cabine fermée)
    wall('u', -5, -15, -4, D1, D2 - 0.4, [], cabM); wall('u', 5, -15, -4, D1, D2 - 0.4, [], cabM);
    wall('v', -15, -5, 5, D1, D2 - 0.4, [], cabM); wall('v', -4, -5, 5, D1, D2 - 0.4, [0], cabM);
    for (const sv of [-1, 1]) for (let i = 0; i < 2; i++) { dc(GL, -12 + i * 5.2, D1 + 1.8, sv * 5.27, 4.0, 1.4, 0.06); dc(GD, -12 + i * 5.2, D1 + 2.6, sv * 5.28, 4.2, 0.1, 0.08); }
    dc(GL, -15.3, D1 + 1.8, 0, 0.06, 1.5, 7.0); dc(GD, -15.3, D1 + 2.6, 0, 0.08, 0.1, 7.2);
    bx(-15.5, -3.5, -5.5, 5.5, D2 - 0.4, D2, deckM);                              // toit du sky lounge = pont 3
    dc(0x2b6f8a, -9.5, D1 + 0.03, 0, 11, 0.05, 9);                                   // moquette
    dc(0xf1e8d6, -9.5, D1 + 0.5, -4.1, 7, 0.9, 1.0); dc(0xf1e8d6, -9.5, D1 + 1.0, -4.55, 7, 0.7, 0.2); pb(-9.5, D1, -4.1, 3.5, 0.5, 0.9);
    dc(0xf1e8d6, -9.5, D1 + 0.5, 4.1, 7, 0.9, 1.0); dc(0xf1e8d6, -9.5, D1 + 1.0, 4.55, 7, 0.7, 0.2); pb(-9.5, D1, 4.1, 3.5, 0.5, 0.9);
    dc(GD, -9.5, D1 + 0.55, 0, 3.6, 0.1, 2.2); dc(0x5a3a22, -9.5, D1 + 0.3, 0, 3.2, 0.5, 1.8); pb(-9.5, D1, 0, 1.7, 1.0, 0.6);
    // partie ouverte du pont 2 (aft) : banquette en U, table, bar de plein air
    dc(0xffffff, 3, D1 + 0.45, -4.6, 5.6, 0.9, 1.0); dc(0xffffff, 3, D1 + 1.0, -5.1, 5.6, 0.7, 0.2); pb(3, D1, -4.6, 2.8, 0.5, 0.9);
    dc(0xb0873a, 3, D1 + 0.4, -2.4, 2.4, 0.8, 1.4); pb(3, D1, -2.4, 1.2, 0.7, 0.8);
    dc(0x5a3a22, 7.6, D1 + 0.55, -3.6, 1.0, 1.1, 4.0); dc(GD, 7.6, D1 + 1.12, -3.6, 1.1, 0.06, 4.1); pb(7.6, D1, -3.6, 0.5, 2.0, 1.1);
    for (const sv of [4.2]) { dc(0xffffff, 6.5, D1 + 0.3, sv + 1.2, 2.2, 0.6, 0.9); dc(0x2c6fbb, 6.5, D1 + 0.64, sv + 1.2, 2.1, 0.08, 0.8); }
    // garde-corps du pont 2 (le palier d'escalier aft reste ouvert)
    rail(-17, -6.2, 9.5, -6.2, D1); rail(-17, 6.2, 9.5, 6.2, D1); rail(-17, -6.2, -17, 6.2, D1); rail(9.5, -6.2, 9.5, 2.2, D1); rail(9.5, 5.8, 9.5, 6.2, D1);
    // escalier vers le pont 3 (9 marches, côté tribord, jusqu'au toit du sky lounge)
    const s2 = 9, dh2 = (D2 - D1) / s2;
    for (let k = 1; k <= s2; k++) bx(5.5 - k, 6.5 - k, 2.8, 5.4, D1 - 0.05, D1 + dh2 * k, hullM);
    // ---- PONT 3 : solarium + TIMONERIE
    wall('u', -3.7, -14, -7, D2, D3 - 0.4, [], cabM); wall('u', 3.7, -14, -7, D2, D3 - 0.4, [], cabM);
    wall('v', -14, -3.7, 3.7, D2, D3 - 0.4, [], cabM); wall('v', -7, -3.7, 3.7, D2, D3 - 0.4, [0], cabM);
    for (const sv of [-1, 1]) { dc(GL, -10.5, D2 + 1.8, sv * 3.97, 6.4, 1.3, 0.06); dc(GD, -10.5, D2 + 2.55, sv * 3.98, 6.6, 0.1, 0.08); }
    dc(GL, -14.27, D2 + 1.8, 0, 0.06, 1.3, 6.6);
    bx(-14.5, -6.5, -4.2, 4.2, D3 - 0.4, D3, deckM);                                 // toit de la timonerie
    dc(0x39424e, -12.6, D2 + 0.6, 0, 1.2, 1.2, 5.6); dc(0x39ff88, -12.6, D2 + 1.25, 0, 0.9, 0.06, 4.8); pb(-12.6, D2, 0, 0.6, 2.8, 1.2);   // pupitre de pilotage
    dc(0x1f3a8a, -10, D2 + 0.45, 0, 0.8, 0.9, 0.8); pb(-10, D2, 0, 0.4, 0.4, 0.9);
    for (const sv of [-1, 1]) { dc(0xffffff, -5, D2 + 0.3, sv * 3.9, 2.2, 0.6, 0.9); dc(0xffc400, -5, D2 + 0.64, sv * 3.9, 2.1, 0.08, 0.8); pb(-5, D2, sv * 3.9, 1.1, 0.45, 0.65); }
    rail(-15.5, -5.4, -3.5, -5.4, D2); rail(-15.5, 5.4, -3.5, 5.4, D2); rail(-15.5, -5.4, -15.5, 5.4, D2); rail(-3.5, -5.4, -3.5, 2.5, D2);
    // mât radar, antennes, dôme satellite
    dc(0xf4f1ea, -9, D3 + 2.2, -1.5, 0.4, 4.4, 0.4); dc(GD, -9, D3 + 3.0, -1.5, 3.2, 0.2, 0.2); dc(GD, -9, D3 + 4.0, -1.5, 2.2, 0.2, 0.2);
    hdeco(CYL_GEO, 0xf4f1ea, p.x - 9, D3 + 4.6, p.z - 1.5, 1.0, 0.4, 1.0);
    hdeco(SPH_GEO, 0xf4f1ea, p.x - 11, D3 + 0.9, p.z + 2, 2.2, 2.2, 2.2);
    dc(0xb2b7bd, -7.6, D3 + 3.2, 2.5, 0.12, 6.4, 0.12); dc(0x1f3a8a, -7.6 - 0.9, D3 + 5.4, 2.5, 1.8, 1.0, 0.05);
    rail(-14.5, -4.2, -6.5, -4.2, D3, false); rail(-14.5, 4.2, -6.5, 4.2, D3, false);
    // ---- DÉTAILS DE LUXE : cheminée, jet-skis, bouées, mobilier, plantes, ancres, guirlande de pavillons…
    // cheminée profilée sur le toit de la timonerie (bande bleue, liseré doré, sortie noire)
    dc(0xf4f5f8, -12.8, D3 + 1.3, -2.6, 2.4, 2.6, 2.2); dc(0x1f3a8a, -12.8, D3 + 1.9, -2.6, 2.46, 0.55, 2.26); dc(GD, -12.8, D3 + 2.25, -2.6, 2.5, 0.1, 2.3);
    dc(0x22262f, -12.8, D3 + 2.7, -2.6, 2.1, 0.2, 1.9);
    hdeco(CYL_GEO, 0x2c313c, p.x - 12.8, D3 + 3.0, p.z - 2.6, 0.5, 0.7, 0.5);
    // feux de navigation (bâbord rouge / tribord vert), feu de mât blanc, projecteurs
    dc(0xff2a2a, -7.0, D2 + 2.65, -3.95, 0.3, 0.3, 0.12); dc(0x2aff5a, -7.0, D2 + 2.65, 3.95, 0.3, 0.3, 0.12);
    dc(0xfff6c8, -9, D3 + 5.0, -1.5, 0.3, 0.3, 0.3);
    for (const sv of [-1, 1]) { dc(0x39424e, -7.2, D3 + 0.25, sv * 3.6, 0.5, 0.5, 0.5); dc(0xfff6c8, -6.9, D3 + 0.25, sv * 3.6, 0.1, 0.3, 0.3); }
    dc(0xb2b7bd, -13.8, D3 + 2.6, 3.2, 0.08, 5.2, 0.08); dc(0xb2b7bd, -6.9, D3 + 2.0, -3.4, 0.08, 4.0, 0.08);     // antennes fouets
    // pavillons de fête de la proue à la coque (deux guirlandes)
    for (const sv of [-1, 1]) for (let i = 1; i <= 8; i++) {
      const t = i / 9, u = -36.5 + (-29.5 + 36.5) * t, y = D0 + 4.2 + (D0 + 1.4 - D0 - 4.2) * t - 0.55 * Math.sin(Math.PI * t), v = sv * 5.9 * t;
      dc([0xff3b3b, 0xffc400, 0x1f6fff, 0xffffff, 0x2cc56b][i % 5], u, y - 0.14, v, 0.26, 0.26, 0.05, Math.atan2(5.9 * sv, 7));
    }
    // plage arrière : deux jet-skis amarrés + bouée de sauvetage
    for (const [sv, col] of [[-1, 0xffc400], [1, 0x1f6fff]]) {
      dc(col, 36.6, 0.05, sv * 2.2, 2.4, 0.5, 0.9); dc(0xf4f5f8, 37.9, 0.12, sv * 2.2, 0.6, 0.3, 0.7); dc(0x22262f, 36.3, 0.42, sv * 2.2, 1.1, 0.2, 0.5); dc(0x39424e, 37.0, 0.55, sv * 2.2, 0.1, 0.35, 0.7);
    }
    // bouées de sauvetage orange sur les lisses du pont principal (+ filin blanc)
    for (const u of [-24, -10, 2, 14, 22.5]) for (const sv of [-1, 1]) {
      hdeco(CYL_GEO, 0xff5a1f, p.x + u, D0 + 0.55, p.z + sv * 6.92, 0.95, 0.12, 0.95, Math.PI / 2, 0, 0);
      hdeco(CYL_GEO, 0xf4f5f8, p.x + u, D0 + 0.55, p.z + sv * 6.98, 0.5, 0.12, 0.5, Math.PI / 2, 0, 0);
      for (const a of [0, Math.PI / 2]) hdeco(BOX, 0xffffff, p.x + u + Math.cos(a) * 0.36, D0 + 0.55 + Math.sin(a) * 0.36, p.z + sv * 6.95, 0.16, 0.16, 0.14, 0, 0, 0);
    }
    // ancres le long de la coque + guindeaux à la proue
    for (const sv of [-1, 1]) {
      dc(0x39424e, -26, 0.9, sv * 7.12, 0.2, 1.5, 0.1); dc(0x39424e, -26, 1.45, sv * 7.12, 0.9, 0.18, 0.1); dc(0x39424e, -26, 0.25, sv * 7.12, 0.8, 0.14, 0.1);
      hdeco(CYL_GEO, 0x39424e, p.x - 35.4, D0 + 0.25, p.z + sv * 0.8, 0.9, 0.5, 0.9); dc(GD, -35.4, D0 + 0.52, sv * 0.8, 0.5, 0.06, 0.5);
    }
    // taquets d'amarrage le long du pont
    for (let u = -24; u <= 24; u += 8) for (const sv of [-1, 1]) { dc(0xb2b7bd, u, D0 + 0.12, sv * 6.55, 0.5, 0.22, 0.14); dc(0xb2b7bd, u, D0 + 0.26, sv * 6.55, 0.14, 0.1, 0.34); }
    // lattes de teck sur le pont avant et la plage arrière
    for (let k = -6; k <= 6; k++) { dc(0xc9b583, -22.5, D0 + 0.012, k * 1.0 + 0.5, 11, 0.02, 0.05); }
    for (let k = -6; k <= 6; k++) dc(0xc9b583, 19.2, D0 + 0.012, k * 1.0 + 0.5, 20, 0.02, 0.05);
    // coin repas à l'arrière (bâbord) : table ronde, quatre chaises, parasol
    hdeco(CYL_GEO, 0x5a3a22, p.x + 16, D0 + 0.8, p.z - 2.6, 1.9, 0.08, 1.9); dc(0x39424e, 16, D0 + 0.4, -2.6, 0.18, 0.8, 0.18);
    for (const [cu, cv] of [[14.7, -2.6], [17.3, -2.6], [16, -3.9], [16, -1.3]]) { dc(0xf1e8d6, cu, D0 + 0.4, cv, 0.6, 0.1, 0.6); dc(0xf1e8d6, cu + (cu < 16 ? -0.28 : cu > 16 ? 0.28 : 0), D0 + 0.8, cv + (cv < -2.6 ? -0.28 : cv > -2.6 ? 0.28 : 0), cu === 16 ? 0.6 : 0.08, 0.7, cu === 16 ? 0.08 : 0.6); dc(0x5a3a22, cu, D0 + 0.2, cv, 0.1, 0.4, 0.1); }
    dc(0xe8e1d2, 16, D0 + 1.7, -2.6, 0.08, 1.9, 0.08); hdeco(SPH_GEO, 0xf4efe2, p.x + 16, D0 + 2.6, p.z - 2.6, 3.0, 0.8, 3.0); dc(GD, 16, D0 + 2.98, -2.6, 0.14, 0.2, 0.14);
    dc(0xffffff, 16, D0 + 0.86, -2.6, 0.3, 0.2, 0.3); pb(16, D0, -2.6, 0.9, 0.9, 0.8);
    // plantes en pot (palmiers d'intérieur et buissons)
    const plant = (u, y, v, s = 1) => {
      dc(0xb0873a, u, y + 0.3 * s, v, 0.7 * s, 0.6 * s, 0.7 * s); dc(0x5a3a22, u, y + 0.62 * s, v, 0.62 * s, 0.05, 0.62 * s);
      dc(0x6b4b2a, u, y + 1.2 * s, v, 0.14 * s, 1.1 * s, 0.14 * s);
      hdeco(SPH_GEO, 0x2f8f4a, p.x + u, y + 1.9 * s, p.z + v, 1.5 * s, 0.9 * s, 1.5 * s);
      hdeco(SPH_GEO, 0x49b062, p.x + u + 0.25 * s, y + 2.1 * s, p.z + v - 0.2 * s, 1.0 * s, 0.7 * s, 1.0 * s);
    };
    for (const [u, y, v] of [[9.2, D0, -6.0], [27.4, D0, -6.0], [27.4, D0, 6.0], [-17.4, D0, 5.9], [-14.7, D0, 3.9], [-14.7, D0, -3.9], [7.4, D0, -3.4], [-2.5, D0, 3.6], [-14.2, D1, 4.4], [-14.2, D1, -4.4], [8.6, D1, -5.6], [8.6, D1, 5.2], [-14.7, D2, 4.6], [-4.4, D2, -4.8]]) plant(u, y, v, 0.8);
    // cadres de tableau, miroir et enceintes dans le salon
    for (const [u, v, c] of [[-15.6, -3.2, 0x1f3a8a], [-15.6, 3.2, 0xc43b2f]]) { dc(GD, u, D0 + 2.3, v, 0.08, 1.4, 1.8); dc(c, u + 0.04, D0 + 2.3, v, 0.04, 1.2, 1.6); }
    dc(0x22262f, 7.5, D0 + 1.0, -4.5, 0.5, 2.0, 0.5); dc(0x22262f, 7.5, D0 + 1.0, 4.5, 0.5, 2.0, 0.5);
    // lampadaires de pont (feux chauds) le long du pont principal
    for (const u of [-20, -6, 18]) for (const sv of [-1, 1]) { dc(0x39424e, u, D0 + 0.6, sv * 6.5, 0.08, 1.2, 0.08); dc(0xfff0c0, u, D0 + 1.3, sv * 6.5, 0.24, 0.24, 0.24); }
    // plaque de nom « GHOST » sur le tableau arrière (de part et d'autre de l'échelle de bain)
    {
      const nc = document.createElement('canvas'); nc.width = 512; nc.height = 160; const ng = nc.getContext('2d');
      ng.fillStyle = '#10151f'; ng.fillRect(0, 0, 512, 160); ng.strokeStyle = '#ffc400'; ng.lineWidth = 6; ng.strokeRect(6, 6, 500, 148);
      ng.fillStyle = '#ffc400'; ng.font = '900 88px "Lilita One", "Barlow Condensed", Impact, sans-serif'; ng.textAlign = 'center'; ng.textBaseline = 'middle'; ng.fillText('GHOST', 256, 70);
      ng.font = '700 28px "Barlow Condensed", sans-serif'; ng.fillStyle = '#e9edf4'; ng.fillText('MONACO', 256, 132);
      const nt = new THREE.CanvasTexture(nc); nt.colorSpace = THREE.SRGBColorSpace; nt.anisotropy = 4;
      for (const sv of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.25), new THREE.MeshBasicMaterial({ map: nt })); m.position.set(p.x + 29.04, 1.0, p.z + sv * 4.8); m.rotation.y = Math.PI / 2; scene.add(m); }
    }
    // éclairage doux des salons
    for (const [u, y, v, I, d] of [[-4, D0 + 3.3, 0, 7, 16], [-9.5, D1 + 3.2, 0, 6, 13], [-10, D2 + 2.6, 0, 4, 9], [3, D1 + 2.8, -3, 4, 10], [23.5, D0 + 3, 0, 3, 14]]) {
      const L = new THREE.PointLight(0xffe3b0, I, d); L.position.set(p.x + u, y, p.z + v); scene.add(L);
    }
    const H = curHouse; curHouse = null; finishHouse(H);
    // butin : salon, pont 2, timonerie + coffre-fort en proue et cabine téléphonique
    spawnChest(p.x - 7, D0, p.z - 4.2);
    spawnChest(p.x - 7, D0, p.z + 4.2);
    spawnChest(p.x + 3, D1, p.z + 0.2);
    spawnChest(p.x - 5, D2, p.z - 3.8);
    lootSpots.push({ x: p.x - 4, y: D0 + 0.1, z: p.z });
    lootSpots.push({ x: p.x + 3, y: D1 + 0.1, z: p.z - 1 });
    lootSpots.push({ x: p.x - 10, y: D2 + 0.1, z: p.z });
    buildVault(p, { x: p.x - 23, y: D0, z: p.z });
    buildPhoneBooth(p, { x: p.x - 18, y: D0, z: p.z - 6.0 });
  } else if (p.key === 'grotto') {
    // ---- LA GROTTE : caverne SÈCHE (sol 3,4, au-dessus de la mer) entièrement
    // cachée sous la montagne rocheuse — PLUS D'OUVERTURE CÔTÉ ÎLE : la rampe à
    // ciel ouvert et la cheminée (trou béant) sont supprimées, la voûte est
    // PLEINE au-dessus de la salle. La seule entrée est la BOUCHE DU CRÂNE,
    // façade EST face à l'océan, au bout d'un canyon sec qui descend vers la
    // mer (GROTTO.cove*, voir world.js) : on entre à pied sec, plus jamais de
    // natation dans la grotte.
    // =============================================================
    const G = GROTTO;
    const KX = G.cavernX, KZ = G.cavernZ, FY = G.floor1;
    const ROCK_A = 0x5b6472, ROCK_B = 0x6a625a, ROCK_C = 0x77706a, ROCK_D = 0x58524c;
    // couleurs de la base de l'Ombre : métal noir, acier, rouge vif, or
    const BLK = 0x1b1e25, BLK2 = 0x2a2e37, STEEL = 0x4f5561, RED = 0xff2b2b, GOLD = 0xe0a83a, HAZ = 0xffc21a;
    // pont supérieur de la base (dessus à PT + 0,55 = 7,55)
    const PT = FY + 3.6;

    // ---- CAVERNE : grande salle sous la montagne (sol 3,4 au-dessus de la mer,
    // voûte 12,9). Le sol est en trois dalles autour du LAGON (coin nord-est) ;
    // dalles et parois descendent à -5 pour fermer le bassin sous l'eau.
    grock(KX, -5, 169.5, 31, 8.4, 22);       // dalle sud (z 158,5-180,5)
    grock(262.75, -5, 154, 18.5, 8.4, 9);    // dalle nord-ouest (x 253,5-272)
    grock(282.4, -5, 154, 4.2, 8.4, 9);      // dalle nord-est (x 280,3-284,5)
    const WH = 20.9;
    grock(KX, -5, KZ - 13.5, 28.6, WH, 1.4); // paroi nord (top 15,9)
    grock(KX, -5, KZ + 13.5, 28.6, WH, 1.4); // paroi sud
    grock(KX - 13.5, -5, KZ, 1.4, WH, 28.6); // paroi ouest (côté île : pleine)
    // paroi est : la FAÇADE CRÂNE (plus bas) — sa bouche est l'entrée à pied

    // ---- MONTAGNE : le relief du terrain (world.js) est la montagne ; ces
    // massifs forment la voûte et le fond du cratère sommital. Au centre, LE
    // PUITS (x 266-272, z 162-168) traverse toute la voûte : comme la vraie
    // base, on peut se jeter dans la Grotte depuis le sommet de la montagne.
    {
      const CZ = KZ, X0 = G.shaftX0, X1 = G.shaftX1, Z0 = G.shaftZ0, Z1 = G.shaftZ1;
      // ÉTAGE 0 (12,9 -> 17,9)
      grock(281.5, 12.9, CZ, 5, 5, 40);          // massif est (derrière la falaise)
      grock(272, 12.9, CZ - 17.2, 36, 5, 16);    // massif nord
      grock(269, 12.9, CZ + 13.85, 30, 5, 9.3);  // massif sud
      grock(256.5, 12.9, CZ, 4.2, 5, 28.6);      // massif ouest
      // massif central PERCÉ par le puits : quatre blocs autour de l'ouverture
      grock((258.25 + X0) / 2, 12.9, CZ, X0 - 258.25, 5, 19);
      grock((X1 + 279.75) / 2, 12.9, CZ, 279.75 - X1, 5, 19);
      grock(KX, 12.9, (155.5 + Z0) / 2, X1 - X0, 5, Z0 - 155.5);
      grock(KX, 12.9, (Z1 + 174.5) / 2, X1 - X0, 5, 174.5 - Z1);
      // ÉTAGE 1 (17,9 -> 22,4) : fond du cratère, percé lui aussi
      grock(282, 17.9, CZ, 4, 4.5, 40);
      grock(271, 17.9, CZ - 19, 34, 4.5, 14);
      grock(270, 17.9, CZ + 18.5, 28, 4.5, 9);
      grock(256.5, 17.9, CZ, 3, 4.5, 34);
      grock((258 + X0) / 2, 17.9, CZ, X0 - 258, 4.5, 28);
      grock((X1 + 280) / 2, 17.9, CZ, 280 - X1, 4.5, 28);
      grock(KX, 17.9, (151 + Z0) / 2, X1 - X0, 4.5, Z0 - 151);
      grock(KX, 17.9, (Z1 + 179) / 2, X1 - X0, 4.5, 179 - Z1);
      // comblement ouest : plus de tranchée entre le cratère et le flanc
      grock(251, 12.9, CZ, 8, 9.5, 50);
      // ÉTAGES 2-3 : bosses rocheuses qui ferment le cratère côté nord-est / sud-ouest
      grock(283, 22.4, CZ - 10, 6, 4, 16);
      grock(265, 22.4, CZ + 14, 8, 4, 10);
      grock(273, 22.4, CZ - 17, 30, 3.5, 5);
      grock(273, 22.4, CZ + 17, 26, 3.5, 5);
      grock(282, 26.4, CZ - 10, 5, 3, 7);
      grock(266, 26.4, CZ + 14, 6, 3, 7);
      // MARGELLE DU PUITS : cadre métallique noir, bandes de danger jaunes et
      // feux rouges aux angles — on le repère de loin depuis le ciel
      const RY = 22.4;
      mshell(KX, RY, Z0 - 0.45, X1 - X0 + 1.8, 0.45, 0.9, BLK);
      mshell(KX, RY, Z1 + 0.45, X1 - X0 + 1.8, 0.45, 0.9, BLK);
      mshell(X0 - 0.45, RY, KZ, 0.9, 0.45, Z1 - Z0, BLK);
      mshell(X1 + 0.45, RY, KZ, 0.9, 0.45, Z1 - Z0, BLK);
      for (let i = 0; i < 6; i++) {
        mdeco(BOX, HAZ, X0 + 0.5 + i, RY + 0.47, Z0 - 0.45, 0.45, 0.02, 0.86, 0, 0.6, 0);
        mdeco(BOX, HAZ, X0 + 0.5 + i, RY + 0.47, Z1 + 0.45, 0.45, 0.02, 0.86, 0, 0.6, 0);
      }
      for (const [cx2, cz2] of [[X0 - 0.45, Z0 - 0.45], [X1 + 0.45, Z0 - 0.45], [X0 - 0.45, Z1 + 0.45], [X1 + 0.45, Z1 + 0.45]]) {
        mdeco(BOX, BLK2, cx2, RY + 0.85, cz2, 0.3, 0.8, 0.3);
        gglow(RED, cx2, RY + 1.35, cz2, 0.36, 0.3, 0.36);
      }
      // parois du puits : anneaux de projecteurs (le puits s'illumine la nuit)
      for (const yy of [15.2, 20.2]) {
        gglow(0xfff1c8, KX, yy, Z0 + 0.03, 4, 0.18, 0.06);
        gglow(0xfff1c8, KX, yy, Z1 - 0.03, 4, 0.18, 0.06);
      }
      // colonne de lumière du jour qui tombe dans la caverne
      const beam = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0xfff2cc, transparent: true, opacity: 0.025, blending: THREE.AdditiveBlending, depthWrite: false }));
      beam.scale.set(X1 - X0 - 0.4, 19, Z1 - Z0 - 0.4); beam.position.set(KX, 12.9, KZ); scene.add(beam);
      // cible d'atterrissage au pied du puits (disque noir, anneau rouge)
      mdeco(CYL_GEO, BLK, KX, FY + 0.02, KZ, 6.4, 0.04, 6.4);
      gglow(RED, KX, FY + 0.03, KZ, 7.0, 0.03, 7.0, CYL_GEO);
      mdeco(CYL_GEO, BLK, KX, FY + 0.045, KZ, 6.0, 0.04, 6.0);
      gglow(RED, KX, FY + 0.06, KZ, 1.2, 0.03, 1.2, CYL_GEO);
    }
    // ---- BASE DE L'OMBRE (coin nord-ouest) : bâtiment métallique noir sur
    // deux niveaux adossé à la paroi — rez-de-chaussée vitré (armurerie,
    // écrans), pont supérieur avec salle de contrôle et bureau de Brutus,
    // escalier extérieur et passerelle qui traverse la caverne.
    {
      const BX0 = 256.2, BX1 = 271, BZ0 = 152.2, BZ1 = 160;
      const BXC = (BX0 + BX1) / 2, BZC = (BZ0 + BZ1) / 2;
      // pont supérieur (= plafond du rez-de-chaussée), dessus à 7,55
      mshell(BXC, PT, BZC, BX1 - BX0, 0.55, BZ1 - BZ0, BLK2);
      gglow(RED, BXC, PT - 0.05, BZ1 + 0.01, BX1 - BX0, 0.1, 0.04); // liseré rouge sous le pont
      // mur est (côté lagon) et façade vitrée sud avec une porte
      mshell(BX1 - 0.2, FY, BZC, 0.4, 3.6, BZ1 - BZ0, BLK);
      mshell(257.35, FY, BZ1 - 0.2, 2.3, 3.6, 0.4, BLK);            // trumeau ouest (pied de l'escalier)
      for (const [x0, x1] of [[258.5, 263.2], [265.2, 270.8]]) {   // porte : x 263,2-265,2
        const w = x1 - x0, xc = (x0 + x1) / 2;
        mshell(xc, FY, BZ1 - 0.2, w, 0.5, 0.4, BLK);                // allège
        gpane(xc, FY + 0.5, BZ1 - 0.2, w, 2.7, 0.12);               // vitrage
        mdeco(BOX, BLK, xc, FY + 3.4, BZ1 - 0.2, w, 0.4, 0.4);      // linteau
        for (let k = 0; k <= 2; k++) mdeco(BOX, BLK, x0 + w * k / 2, FY + 1.85, BZ1 - 0.2, 0.14, 2.7, 0.2); // montants
      }
      mdeco(BOX, BLK, 264.2, FY + 3.4, BZ1 - 0.2, 2.0, 0.4, 0.4);   // linteau de la porte
      gglow(RED, 264.2, FY + 3.15, BZ1 + 0.02, 1.6, 0.08, 0.04);
      // intérieur du rez-de-chaussée : grand écran, armurerie, bancs de contrôle
      gglow(0x37d2ff, 263, 5.3, BZ0 + 0.06, 4.2, 1.7, 0.05);
      gglow(0x0b2a3a, 263, 5.3, BZ0 + 0.08, 3.9, 1.45, 0.03);
      for (let k = 0; k < 4; k++) gglow(0x37d2ff, 261.4 + k * 1.1, 5.0 + (k % 2) * 0.35, BZ0 + 0.1, 0.8, 0.05, 0.02);
      for (const rx of [258.2, 259.6]) { // râteliers d'armes
        mdeco(BOX, BLK2, rx, FY + 1.3, BZ0 + 0.35, 1.2, 2.6, 0.5);
        for (let k = 0; k < 3; k++) mdeco(BOX, 0x0d0f13, rx, FY + 0.7 + k * 0.7, BZ0 + 0.62, 1.0, 0.12, 0.12);
      }
      mshell(267.5, FY, 154.2, 3.2, 0.95, 1.1, BLK2);               // console
      gglow(0x39ff88, 267.5, FY + 0.99, 154.2, 2.6, 0.03, 0.7);
      // pont supérieur : garde-corps (ouvert sur l'escalier et la passerelle)
      for (const [x0, x1] of [[258.5, 262], [264, BX1]]) {
        mdeco(BOX, STEEL, (x0 + x1) / 2, PT + 1.45, BZ1 - 0.05, x1 - x0, 0.08, 0.08);
        for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 1.7))) mdeco(BOX, STEEL, x, PT + 1.0, BZ1 - 0.05, 0.08, 0.9, 0.08);
      }
      mdeco(BOX, STEEL, BX1 - 0.05, PT + 1.45, BZC, 0.08, 0.08, BZ1 - BZ0);
      // SALLE DE CONTRÔLE (ouest du pont) : pupitres, mur d'écrans, auvent
      mshell(260, PT + 0.55, 154.0, 5.2, 0.9, 0.9, BLK2);
      for (let k = 0; k < 4; k++) gglow(k % 2 ? 0x37d2ff : RED, 258.2 + k * 1.2, PT + 1.5, 154.05, 0.9, 0.04, 0.5);
      gglow(0x0b2a3a, 260, PT + 3.0, BZ0 + 0.06, 5.6, 2.4, 0.04);
      gglow(RED, 260, PT + 3.0, BZ0 + 0.07, 1.6, 1.6, 0.4, new THREE.TorusGeometry(0.5, 0.06, 6, 24)); // emblème
      for (let k = 0; k < 3; k++) gglow(0x37d2ff, 258.1 + k * 1.9, PT + 2.2, BZ0 + 0.08, 1.4, 0.7, 0.03);
      mdeco(BOX, BLK, 260, PT + 3.65, 154.2, 6.6, 0.25, 4.0);       // auvent
      gglow(0xfff1c8, 260, PT + 3.5, 154.2, 5.6, 0.04, 0.12);
      // BUREAU DE BRUTUS (est du pont) : bureau noir et or, emblème, radar
      mshell(268, PT + 0.55, 154.6, 2.8, 0.8, 1.3, BLK);
      mdeco(BOX, GOLD, 268, PT + 1.37, 154.6, 2.9, 0.05, 1.4);
      gglow(0x39ff88, 267.3, PT + 1.42, 154.6, 0.9, 0.03, 0.7);
      mdeco(BOX, BLK2, 268, PT + 0.95, 153.3, 1.0, 1.4, 0.8);        // fauteuil
      gglow(GOLD, 268, PT + 3.2, BZ0 + 0.07, 2.4, 2.4, 0.4, new THREE.TorusGeometry(0.5, 0.07, 6, 28));
      gglow(RED, 268, PT + 3.2, BZ0 + 0.08, 0.9, 0.9, 0.03);
      // caisses sur le pont
      mshell(265.2, PT + 0.55, 153.2, 1.2, 1.1, 1.2, 0x6b5430);
      // ESCALIER extérieur (ouest) : du sol de la caverne au pont supérieur
      for (let i = 0; i < 9; i++) mshell(257.5, FY + 0.45 * (i + 1) - 1.0, 168 - 0.92 * i, 2.0, 1.0, 0.95, STEEL);
      mdeco(BOX, STEEL, 258.55, FY + 2.9, 164.3, 0.08, 0.08, 8.3, Math.atan2(4.0, 7.4), 0, 0);
      // PASSERELLE qui traverse la caverne jusqu'au tablier du mur sud
      mshell(263, 6.9, 167.8, 2.0, 0.5, 15.6, STEEL);
      for (const sxr of [262.05, 263.95]) mdeco(BOX, STEEL, sxr, 8.3, 167.8, 0.07, 0.07, 15.6);
      for (let z = 160.6; z < 175.6; z += 2.5) for (const sxr of [262.05, 263.95]) mdeco(BOX, STEEL, sxr, 7.85, z, 0.07, 0.9, 0.07);
      gglow(RED, 263, 6.86, 167.8, 0.1, 0.06, 15.4);
    }

    // ---- LAGON intérieur (coin nord-est) : bassin d'eau de mer sous la
    // voûte, alimenté par la cascade, avec une vedette de l'Ombre amarrée et
    // un escalier immergé pour en ressortir à la nage
    {
      const LX0 = G.lagX0, LX1 = G.lagX1, LZ0 = G.lagZ0, LZ1 = G.lagZ1;
      // escalier immergé le long du bord sud : première marche juste sous la surface
      for (let i = 0; i < 10; i++) {
        const top = -0.35 + 0.416 * i;
        mshell(272.5 + 0.8 * i, -5, 157.7, 0.8, top + 5, 1.6, STEEL);
      }
      // bordures du bassin (bandes jaunes de quai)
      mdeco(BOX, HAZ, LX0 - 0.15, FY + 0.02, (LZ0 + LZ1) / 2, 0.3, 0.04, LZ1 - LZ0);
      mdeco(BOX, HAZ, LX1 + 0.15, FY + 0.02, (LZ0 + LZ1) / 2, 0.3, 0.04, LZ1 - LZ0);
      mdeco(BOX, HAZ, (LX0 + LX1) / 2, FY + 0.02, LZ1 + 0.15, LX1 - LX0, 0.04, 0.3);
      // bittes d'amarrage
      for (const bx of [273.2, 279.2]) mdeco(CYL_GEO, BLK2, bx, FY + 0.3, LZ1 + 0.45, 0.35, 0.6, 0.35);
      // projecteurs immergés (le bassin luit en cyan)
      for (const bx of [274, 278]) gglow(0x5fe8ff, bx, -1.6, LZ0 + 0.1, 1.2, 0.5, 0.05);
      // VEDETTE de l'Ombre : coque noire, bande rouge, pare-brise (flotte et tangue)
      const boat = new THREE.Group();
      const hullM = matC(BLK, { metalness: 0.4, roughness: 0.4 });
      const hull = new THREE.Mesh(BOX, hullM); hull.scale.set(3.6, 0.7, 1.7); hull.position.y = 0.2; boat.add(hull);
      const nose = new THREE.Mesh(PRISM_GEO, hullM); nose.scale.set(1.7, 1.3, 0.7); nose.rotation.set(0, Math.PI / 2, Math.PI / 2); nose.position.set(2.15, 0.2, 0); boat.add(nose);
      const stripe = new THREE.Mesh(BOX, matC(RED, { emissive: RED, emissiveIntensity: 0.6 })); stripe.scale.set(3.62, 0.12, 1.72); stripe.position.y = 0.4; boat.add(stripe);
      const ws = new THREE.Mesh(BOX, matC(0x9fd8ff, { transparent: true, opacity: 0.45 })); ws.scale.set(0.08, 0.5, 1.3); ws.position.set(0.6, 0.8, 0); ws.rotation.z = 0.5; boat.add(ws);
      const seat = new THREE.Mesh(BOX, matC(0x3a3f4a)); seat.scale.set(0.8, 0.4, 1.2); seat.position.set(-0.6, 0.7, 0); boat.add(seat);
      boat.position.set(276.4, 0, 154.4); boat.rotation.y = 0.08; scene.add(boat);
      spyFx.push((dt, t) => { boat.position.y = Math.sin(t * 1.3) * 0.07 - 0.05; boat.rotation.z = Math.sin(t * 0.9) * 0.025; boat.rotation.x = Math.sin(t * 1.1) * 0.02; });
    }

    // ---- CASCADE : elle tombe de la voûte dans le lagon (angle nord-est)
    {
      grottoWaterfallTex = canvasTex((g, s) => {
        g.fillStyle = 'rgba(190,230,255,0.9)'; g.fillRect(0, 0, s, s);
        for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.5})`; g.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 4, 12 + Math.random() * 30); }
      }, 128);
      grottoWaterfallTex.wrapS = grottoWaterfallTex.wrapT = THREE.RepeatWrapping;
      const wf = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 12.9, 12, 1, true), new THREE.MeshBasicMaterial({ map: grottoWaterfallTex, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
      wf.position.set(278.6, 6.45, 153.7); scene.add(wf);
      grottoPoolPos = new THREE.Vector3(278.6, 0, 153.7); // éclaboussures au pied de la cascade
    }

    // ---- CRISTAUX LUMINEUX CYAN (maillage émissif fusionné)
    {
      const crysGeos = [];
      const crys = (x, y, z, s) => {
        _de.set(rand(-0.3, 0.3), 0, rand(-0.3, 0.3), 'XYZ'); _dq.setFromEuler(_de);
        _dm.compose(_dp.set(x, y, z), _dq, _ds.set(s, s * 1.8, s));
        crysGeos.push(colorize(PRISM_GEO.clone().applyMatrix4(_dm), hcol(0x9fe8ff)));
      };
      for (const [cx2, cy2, cz2, s] of [[281.2, 5.4, 159.4, 0.9], [263, 4.4, 177.2, 0.8], [281.2, 11.4, 171, 1.0], [273, 12.3, 152.8, 0.7], [258, 12.1, 174, 0.9], [256.6, 4.4, 175, 1.0]]) crys(cx2, cy2, cz2, s);
      const crysMesh = new THREE.Mesh(mergeGeometries(crysGeos), matC(0x53e0ff, { emissive: 0x17a0c8, emissiveIntensity: 1.7, roughness: 0.25 }));
      crysMesh.castShadow = true; scene.add(crysMesh);
    }

    // ---- LANTERNES (entrée) et éclairage de la caverne
    const lampM = matC(0xffd9a0, { emissive: 0xff9a2e, emissiveIntensity: 1.6 });
    const lampAt = (x, y, z) => { const l = new THREE.Mesh(BOX, lampM); l.scale.set(0.32, 0.5, 0.32); l.position.set(x, y, z); scene.add(l); };
    lampAt(279.5, 5.6, 158.0); // entrée de la caverne, sous l'arche rocheuse
    const addCaveLight = (x, y, z, color, intensity, dist) => { const L = new THREE.PointLight(color, intensity, dist); L.position.set(x, y, z); scene.add(L); };
    addCaveLight(KX + 2, 11, KZ + 5, 0xbfe2ff, 11, 32); // caverne
    addCaveLight(KX, 9.5, KZ, 0xfff0d0, 9, 18);         // lumière du puits
    addCaveLight(263, 6.6, 158.5, 0xff4848, 8, 15);     // base de l'Ombre (rouge)
    addCaveLight(276, 1.6, 155.5, 0x3fd8ff, 9, 15);     // lagon

    // ---- FAÇADE ROCHEUSE (face EST, face à l'océan) : la falaise est percée
    // d'une grande ARCHE naturelle (z 159,5-170,5, sol sec 3,4) au bout du
    // canyon. Les blocs ci-dessous ne sont que des colliders : la falaise
    // visible, l'arche et le tunnel sont sculptés dans la roche organique.
    {
      const FX = 283.0, FY = 3.4;
      grock(FX, 8.8, 165, 2.4, 12.1, 22);   // linteau et falaise au-dessus de l'arche (y 8,8-20,9)
      grock(FX, FY, 154.5, 2.4, 12.0, 10);  // pied de falaise nord (z 149,5-159,5)
      grock(FX, FY, 175.5, 2.4, 12.0, 10);  // pied de falaise sud (z 170,5-180,5)
      // contreforts de la falaise de part et d'autre de l'arche, et éperon au-dessus
      grock(285.1, FY, 154.6, 2.2, 13.5, 5.6);
      grock(285.2, FY, 175.6, 2.2, 14.5, 5.8);
      grock(284.9, 10.6, 165, 1.8, 9.5, 9.5);
      grock(285.6, FY, 150.6, 1.4, 8.5, 2.6);
      grock(285.7, FY, 179.4, 1.4, 9.0, 2.6);
      // lumière chaude rasante sur la falaise, et lueur au fond de l'arche
      addCaveLight(290, 11, 165, 0xffe0b8, 6, 16);
      addCaveLight(281, 7.2, 165, 0xffb060, 5, 11);
    }

    // ---- TABLIER MÉTALLIQUE le long du mur sud (relié à la passerelle) +
    // conteneur et caisses : habillage industriel de la base
    {
      const WM = 0x4f5561;
      gshell(267.3, 6.7, 176.7, 17.4, 0.5, 2.2, WM); // tablier le long du mur sud
      for (const cxp of [275, 268.5, 258.2]) gdeco(BOX, 0x39424e, cxp, 5.5, 177.3, 0.5, 1.2, 0.4); // consoles
      gdeco(BOX, 0x8a929e, 267.3, 7.9, 175.65, 17.4, 0.9, 0.1); // garde-corps
      for (let i = 0; i < 5; i++) gdeco(BOX, 0x8a929e, 275.5 - i * 4.1, 7.9, 175.65, 0.12, 0.9, 0.12); // poteaux
      // escalier d'accès depuis le sol de la caverne (côté ouest)
      for (let i = 0; i < 8; i++) gshell(259.8, 2.6 + 0.45 * i, 168.6 + i * 0.92, 2.2, 1.0, 0.95, WM);
      // conteneur de fret sous le tablier
      makeStructBox(270.5, 3.4, 176.2, 6.0, 2.8, 2.6, matC(0xb03a2e, { metalness: 0.3, roughness: 0.6 }), { hp: 320, mat: 'metal' });
      for (const [cx2, cz2] of [[257.4, 176.4], [257.4, 174.9], [280.6, 162.2]]) { gdeco(BOX, 0x8a6a3a, cx2, FY + 0.6, cz2, 1.2, 1.2, 1.2); propBox(cx2, FY, cz2, 0.6, 0.6, 1.2); }
    }

    // ---- SURFACE : deux bunkers et un hélipad sur le plateau du POI (13,4, plat)
    buildHouse(p.x - 5, p.z + 25, p.h, 10, 9, 2, 'bunker');
    buildHouse(p.x - 32, p.z + 15, p.h, 10, 8, 0, 'bunker');
    {
      const hx = p.x - 22, hz = p.z + 18;
      makeStructBox(hx, p.h - 0.35, hz, 6.4, 0.45, 6.4, matC(0x3a3f47, { metalness: 0.3, roughness: 0.6 }), { indestructible: true });
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.1, 20), matC(0x1f2430)); ring.position.set(hx, p.h + 0.2, hz); scene.add(ring);
      for (const [mx, mz, mw, md] of [[-0.7, 0, 0.4, 1.6], [0.7, 0, 0.4, 1.6], [0, 0, 1.4, 0.4]]) { const m = new THREE.Mesh(BOX, matC(0xffd23f)); m.scale.set(mw, 0.05, md); m.position.set(hx + mx, p.h + 0.26, hz + mz); scene.add(m); }
    }
    for (const [bx, bz, bs] of [[-26, 21, 2.6], [-14, -17, 3.2], [-34, 25, 2.2], [-28, 23, 2.8], [-22, -20, 2.4]])
      gshell(G.cx + bx, terrainH(G.cx + bx, G.cz + bz) - 0.5, G.cz + bz, bs, bs, bs * 1.3, ROCK_C);

    // ---- COFFRE-FORT (côté sud-est de la salle) ET CABINE
    buildVault(p, { x: 276.5, y: FY, z: 171 });
    buildPhoneBooth(p, { x: 266, y: FY, z: 175.4 });

    // ---- COFFRES, MUNITIONS ET BUTIN (sol, rez-de-chaussée de la base, pont)
    spawnChest(279.5, FY + 0.05, 160.6);
    spawnChest(262, FY + 0.05, 166);
    spawnChest(268.6, PT + 0.55, 156.8);
    spawnChest(262, FY + 0.05, 156.5);
    ammoBoxes.push(spawnAmmoBox(266, FY + 0.05, 161.3));
    ammoBoxes.push(spawnAmmoBox(261, PT + 0.55, 157.6));
    lootSpots.push({ x: 268, y: FY + 0.6, z: 157 });
    lootSpots.push({ x: 279, y: FY + 0.6, z: 164 });
    lootSpots.push({ x: 264, y: FY + 0.6, z: 173.5 });
    lootSpots.push({ x: 262.5, y: PT + 1.1, z: 157 });
    lootSpots.push({ x: 263, y: 7.95, z: 168 });

    // roche organique (salle, tunnel, puits, cratère), stalactites, rochers
    buildGrottoRock(G);
    // fusion de toutes les roches de la grotte en un seul maillage
    finishGrotto();
  } else if (p.key === 'rig') {
    // LA PLATEFORME — refonte totale : vraie plate-forme pétrolière EN PLEINE
    // MER (l'îlot dessous a été retiré du terrain). Quatre pieds géants ancrés
    // sur les fonds marins, entretoisements en X, pont principal 32x24 avec
    // garde-corps jaunes, tour de forage à croisillons, grue rouge, hélipad en
    // porte-à-faux, torchère allumée, canot de sauvetage et passerelle vers
    // la station de contrôle.
    const DY = RIG_DY, DT = RIG_DT; // dessous / dessus du pont
    curHouse = { boxes: [], deco: [], mesh: null };
    const STEEL = (m) => matC(0x46586a, Object.assign({ metalness: 0.4, roughness: 0.55 }, m));
    // entretoise / diagonale décorative entre deux points (coordonnées absolues)
    const brace = (x1, y1, z1, x2, y2, z2, hex = 0x3d4c5c) => {
      const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, L = Math.hypot(dx, dy, dz);
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, mz = (z1 + z2) / 2;
      if (Math.abs(dx) >= Math.abs(dz)) hdeco(BOX, hex, mx, my, mz, L, 0.24, 0.24, 0, 0, Math.atan2(dy, dx));
      else hdeco(BOX, hex, mx, my, mz, 0.24, 0.24, L, -Math.atan2(dy, dz), 0, 0);
    };
    // ---- STRUCTURE SOUS-MARINE : 4 pieds du fond marin (-6,5) au pont (DY)
    const LEGS = [[-12, -9], [12, -9], [-12, 9], [12, 9]];
    for (const [lx, lz] of LEGS) {
      makeStructBox(p.x + lx, -6.5, p.z + lz, 2.6, 21.1, 2.6, STEEL(), { indestructible: true });
      hdeco(CYL_GEO, 0x46586a, p.x + lx, 0.8, p.z + lz, 3.1, 1.5, 3.1); // jupe de flottaison
      hdeco(CYL_GEO, 0xf1c40f, p.x + lx, 0.1, p.z + lz, 3.1, 0.45, 3.1); // bande jaune à la ligne de flottaison
      hdeco(CYL_GEO, 0x8fa3ad, p.x + lx, DY - 1.4, p.z + lz, 3.3, 0.5, 3.3); // collier de jonction sous le pont
    }
    // entretoisements horizontaux (visibles à travers l'eau) + diagonales en X
    for (const y of [-2.5, 5.5]) {
      brace(p.x - 12, y, p.z - 9, p.x + 12, y, p.z - 9); brace(p.x - 12, y, p.z + 9, p.x + 12, y, p.z + 9);
      brace(p.x - 12, y, p.z - 9, p.x - 12, y, p.z + 9); brace(p.x + 12, y, p.z - 9, p.x + 12, y, p.z + 9);
    }
    for (const [ax, az] of [[-12, -9], [12, 9]]) {
      brace(p.x + ax, 0.5, p.z + az, p.x + ax, DY - 0.8, p.z - az, 0x51657a);
      brace(p.x + ax, DY - 0.8, p.z + az, p.x + ax, 0.5, p.z - az, 0x51657a);
      brace(p.x + ax, 0.5, p.z + az, p.x - ax, DY - 0.8, p.z + az, 0x51657a);
      brace(p.x + ax, DY - 0.8, p.z + az, p.x - ax, 0.5, p.z + az, 0x51657a);
    }
    // ---- PONT PRINCIPAL : plaque 32x24, dessus à DT (14,6)
    makeStructBox(p.x, DY, p.z, 32, 1.2, 24, matC(0x3d4c5c, { metalness: 0.35, roughness: 0.6 }), { indestructible: true });
    // jupe de coque sous le pont + hublots dorés sur les deux longs côtés
    const skirt = (sx2, sz2, w2, d2) => makeStructBox(p.x + sx2, DY - 2.1, p.z + sz2, w2, 2.1, d2, STEEL(), { indestructible: true });
    skirt(0, -11.8, 32, 1.2); skirt(0, 11.8, 32, 1.2); skirt(-15.4, 0, 1.2, 24); skirt(15.4, 0, 1.2, 24);
    for (let i = 0; i < 11; i++) {
      hdeco(BOX, 0xffd23f, p.x - 12.5 + i * 2.5, DY - 1.05, p.z - 12.5, 0.55, 0.55, 0.15);
      hdeco(BOX, 0xffd23f, p.x - 12.5 + i * 2.5, DY - 1.05, p.z + 12.5, 0.55, 0.55, 0.15);
    }
    // lignes de sécurité jaunes peintes au sol, le long des bords du pont
    for (const [rx, rz, rw, rd] of [[0, 11.6, 30, 0.5], [0, -11.6, 30, 0.5], [15.6, 0, 0.5, 23], [-15.6, 0, 0.5, 23]])
      hdeco(BOX, 0xf1c40f, p.x + rx, DT + 0.015, p.z + rz, rw, 0.03, rd);
    // ---- GARDE-CORPS JAUNES (décoratifs) : poteaux + deux lisses, trous
    // laissés pour l'hélipad (ouest), la passerelle (est) et la grue
    const rail = (x1, z1, x2, z2) => {
      const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz);
      const n = Math.max(2, Math.round(L / 3)), ry = -Math.atan2(dz, dx);
      const mx = p.x + (x1 + x2) / 2, mz = p.z + (z1 + z2) / 2;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        hdeco(BOX, 0xf1c40f, p.x + x1 + dx * t, DT + 0.55, p.z + z1 + dz * t, 0.12, 1.1, 0.12);
      }
      for (const rh of [0.45, 0.95]) hdeco(BOX, 0xf1c40f, mx, DT + rh, mz, L, 0.07, 0.07, 0, ry, 0);
    };
    rail(-15.6, 11.6, 15.6, 11.6); // sud
    rail(-15.6, -11.6, 15.6, -11.6); // nord
    rail(-15.6, -11.6, -15.6, -7); rail(-15.6, -1, -15.6, 11.6); // ouest (trou hélipad)
    rail(15.6, -11.6, 15.6, 4); rail(15.6, 9.5, 15.6, 11.6); // est (trou passerelle)
    // ---- CONTENEURS INDUSTRIELS le long du bord sud (le coffre-fort garde sa place)
    const CC = [0xc0392b, 0x2980b9, 0xf1c40f, 0x27ae60];
    for (let k = 0; k < 3; k++)
      makeStructBox(p.x - 10 + k * 7, DT, p.z + 9, 6.5, 2.8, 2.8, matC(CC[k], { metalness: 0.3, roughness: 0.6 }), { hp: 320, mat: 'metal' });
    makeStructBox(p.x - 12, DT, p.z - 2, 6.5, 2.8, 2.8, matC(0xecf0f1, { metalness: 0.3, roughness: 0.6 }), { hp: 320, mat: 'metal' });
    // barils
    for (const [bx, bz, c] of [[-4.5, -8.5, 0xb03a2e], [-3.4, -8.9, 0x2c5f8a], [-4.1, -7.6, 0xf1c40f], [12.5, 8.5, 0xb03a2e], [13.4, 7.8, 0x2c5f8a]]) {
      hdeco(CYL_GEO, c, p.x + bx, DT + 0.55, p.z + bz, 0.9, 1.1, 0.9);
      hdeco(CYL_GEO, 0x22262f, p.x + bx, DT + 1.12, p.z + bz, 0.95, 0.08, 0.95);
    }
    // ---- CONDUITES JAUNES + ÉVENTS le long du bord nord
    hdeco(BOX, 0xf1c40f, p.x - 3, DT + 1.35, p.z - 10.9, 22, 0.35, 0.35);
    hdeco(BOX, 0xf1c40f, p.x - 3, DT + 1.75, p.z - 10.9, 22, 0.35, 0.35);
    propBox(p.x - 3, DT + 1.2, p.z - 10.9, 11, 0.25, 0.7); propBox(p.x - 3, DT + 1.6, p.z - 10.9, 11, 0.25, 0.7); // conduites-garde-corps solides
    for (const [vx, vz] of [[-11, -8], [-11, -10.2]]) {
      hdeco(CYL_GEO, 0x8fa3ad, p.x + vx, DT + 3.2, p.z + vz, 0.7, 3.6, 0.7);
      hdeco(CYL_GEO, 0xf1c40f, p.x + vx, DT + 5.2, p.z + vz, 0.85, 0.5, 0.85);
      propBox(p.x + vx, DT + 1.4, p.z + vz, 0.85, 0.85, 4.3); // cheminée : solide
    }
    // ---- TOUR DE FORAGE (nord-est du pont) : 4 montants + croisillons + couronne
    {
      const dx = p.x + 10.5, dz = p.z - 9.5;
      for (const [ox, oz] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]])
        makeStructBox(dx + ox, DT, dz + oz, 0.9, 17, 0.9, matC(0x9aa7b4, { metalness: 0.5, roughness: 0.45 }), { indestructible: true });
      for (let lv = 0; lv < 4; lv++) {
        const y0 = DT + 1 + lv * 4, y1 = y0 + 4;
        brace(dx - 2.6, y0, dz - 2.6, dx - 2.6, y1, dz + 2.6, 0x8fa3ad); brace(dx - 2.6, y1, dz - 2.6, dx - 2.6, y0, dz + 2.6, 0x8fa3ad);
        brace(dx + 2.6, y0, dz - 2.6, dx + 2.6, y1, dz + 2.6, 0x8fa3ad); brace(dx + 2.6, y1, dz - 2.6, dx + 2.6, y0, dz + 2.6, 0x8fa3ad);
        brace(dx - 2.6, y0, dz - 2.6, dx + 2.6, y1, dz - 2.6, 0x8fa3ad); brace(dx - 2.6, y1, dz - 2.6, dx + 2.6, y0, dz - 2.6, 0x8fa3ad);
        brace(dx - 2.6, y0, dz + 2.6, dx + 2.6, y1, dz + 2.6, 0x8fa3ad); brace(dx - 2.6, y1, dz + 2.6, dx + 2.6, y0, dz + 2.6, 0x8fa3ad);
        // lisses horizontales de niveau
        for (const s of [-1, 1]) { hdeco(BOX, 0x8fa3ad, dx, y1, dz + s * 2.6, 5.2, 0.16, 0.16); hdeco(BOX, 0x8fa3ad, dx + s * 2.6, y1, dz, 0.16, 0.16, 5.2); }
      }
      // couronne + cabine de couronnement + balise
      hdeco(BOX, 0x9aa7b4, dx, DT + 17.6, dz, 6, 0.7, 6);
      hdeco(BOX, 0xbcd8e8, dx, DT + 18.7, dz, 2.6, 1.6, 2.6);
      hdeco(CYL_GEO, 0x22262f, dx, DT + 21.4, dz, 0.3, 1.9, 0.3);
      const beacon = new THREE.Mesh(CYL_GEO, new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
      beacon.scale.set(0.4, 0.4, 0.4); beacon.position.set(dx, DT + 22.6, dz); scene.add(beacon);
      // colonne de forage : traverse le pont jusqu'à la mer
      hdeco(CYL_GEO, 0x22262f, dx, DT - 2.6, dz, 0.6, 22, 0.6);
      propBox(dx, DT - 13, dz, 0.35, 0.35, 20); // colonne : solide
      // panneau rayé d'avertissement au pied
      for (let i = 0; i < 5; i++) hdeco(BOX, i % 2 ? 0x22262f : 0xf1c40f, dx - 2.6 + i * 1.3, DT + 1.4, dz + 3.1, 1.3, 2.8, 0.1);
    }
    // ---- GRUE ROUGE : mât + flèche inclinée + contrepoids + câble + crochet
    {
      const cx = p.x + 10, cz = p.z + 5, base = DT;
      makeStructBox(cx, base, cz, 1.3, 17, 1.3, matC(0xb03a2e, { metalness: 0.3, roughness: 0.5 }), { indestructible: true });
      hdeco(BOX, 0xb03a2e, cx - 5.5, base + 16.2, cz, 12, 0.7, 0.9, 0, 0, 0.1);
      hdeco(BOX, 0xb03a2e, cx + 2.2, base + 15.4, cz, 2.4, 1.4, 1.6);
      hdeco(BOX, 0xf1c40f, cx, base + 8.5, cz, 1.5, 1.2, 1.5); // cabine de grue
      propBox(cx - 5.5, base + 15.5, cz, 6, 0.45, 1.4); // flèche inclinée : solide
      propBox(cx + 2.2, base + 14.7, cz, 1.2, 0.8, 1.4); // contrepoids : solide
      hdeco(BOX, 0x22262f, cx - 10.6, base + 9, cz, 0.12, 12, 0.12);
      hdeco(BOX, 0x3a3f47, cx - 10.6, base + 2.6, cz, 0.7, 0.5, 0.7);
      propBox(cx - 10.6, base + 3, cz, 0.1, 0.1, 12); // câble : solide
      propBox(cx - 10.6, base + 2.35, cz, 0.35, 0.35, 0.5); // crochet : solide
    }
    // ---- TORCHÈRE (sud-ouest) : cheminée + flamme vivante + lumière
    {
      const fx = p.x - 14, fz = p.z + 10.5;
      propBox(fx, DT, fz, 0.6, 0.6, 12); // cheminée : solide
      hdeco(CYL_GEO, 0x8fa3ad, fx, DT + 6, fz, 1.1, 12, 1.1);
      hdeco(CYL_GEO, 0x3a3f47, fx, DT + 12.3, fz, 1.5, 0.6, 1.5); // couronne
      hdeco(CYL_GEO, 0xb03a2e, fx, DT + 0.4, fz, 1.6, 0.25, 1.6); // collier rouge
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2.6, 8), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.95 }));
      flame.position.set(fx, DT + 13.8, fz); scene.add(flame);
      const fl = new THREE.PointLight(0xff8c2a, 2.4, 26, 2); fl.position.set(fx, DT + 13.5, fz); scene.add(fl);
      rigFlare = { flame, light: fl };
    }
    // feux de navigation sur les coins du pont (rouge ouest / vert est)
    for (const [nx, nz, c] of [[-15.5, -11.5, 0xff3b30], [-15.5, 11.5, 0xff3b30], [15.5, -11.5, 0x2ecc71], [15.5, 11.5, 0x2ecc71]]) {
      hdeco(BOX, 0x3a3f47, p.x + nx, DT + 0.45, p.z + nz, 0.1, 0.9, 0.1);
      const dot = new THREE.Mesh(CYL_GEO, new THREE.MeshBasicMaterial({ color: c }));
      dot.scale.set(0.28, 0.28, 0.28); dot.position.set(p.x + nx, DT + 1, p.z + nz); scene.add(dot);
    }
    // ---- CANOT DE SAUVETAGE (sud-est) sur ses daviers
    {
      const bx = p.x + 13, bz = p.z + 10.8;
      hdeco(BOX, 0x8fa3ad, bx - 1.6, DT + 1.3, bz, 0.15, 1.5, 0.15); hdeco(BOX, 0x8fa3ad, bx + 1.6, DT + 1.3, bz, 0.15, 1.5, 0.15);
      hdeco(BOX, 0xe67e22, bx, DT + 1.05, bz, 3.4, 0.9, 1.3); // coque
      hdeco(BOX, 0xf5f6fa, bx, DT + 1.6, bz, 3.0, 0.3, 1.0); // cabine
      propBox(bx, DT + 0.7, bz, 1.7, 0.65, 0.5); // canot : solide
    }
    // ---- HÉLIPAD JAUNE en porte-à-faux à l'ouest (niveau du pont), marquage H
    makeStructBox(p.x - 20, DY + 0.4, p.z - 4, 8, 0.8, 8, matC(0x2b3a4a, { metalness: 0.3, roughness: 0.6 }), { indestructible: true });
    hdeco(BOX, 0xf1c40f, p.x - 20, DT + 0.02, p.z - 4, 7.2, 0.05, 7.2); // liseré jaune
    hdeco(BOX, 0x22262f, p.x - 20 - 0.9, DT + 0.07, p.z - 4, 0.55, 0.1, 2.6);
    hdeco(BOX, 0x22262f, p.x - 20 + 0.9, DT + 0.07, p.z - 4, 0.55, 0.1, 2.6);
    hdeco(BOX, 0x22262f, p.x - 20, DT + 0.07, p.z - 4, 1.8, 0.1, 0.55);
    // balises d'angle de l'hélipad
    for (const [hx, hz] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]]) {
      const dot = new THREE.Mesh(CYL_GEO, new THREE.MeshBasicMaterial({ color: 0xffd23f }));
      dot.scale.set(0.25, 0.25, 0.25); dot.position.set(p.x - 20 + hx, DT + 0.35, p.z - 4 + hz); scene.add(dot);
      hdeco(BOX, 0x3a3f47, p.x - 20 + hx, DT + 0.15, p.z - 4 + hz, 0.1, 0.5, 0.1);
    }
    // sous-structure de l'hélipad : poutre + diagonales
    makeStructBox(p.x - 18.5, DY - 2.4, p.z - 4, 5, 0.8, 1.2, STEEL(), { indestructible: true });
    brace(p.x - 16, DY - 1, p.z - 8, p.x - 20, DY - 1.6, p.z - 4, 0x51657a);
    brace(p.x - 16, DY - 1, p.z + 0, p.x - 20, DY - 1.6, p.z - 4, 0x51657a);
    // ---- PASSERELLE vers la station de contrôle (est) + station sur pied propre
    makeStructBox(p.x + 17, DY + 0.4, p.z + 7, 9, 0.8, 2.6, matC(0x2b3a4a, { metalness: 0.3, roughness: 0.6 }), { indestructible: true });
    hdeco(BOX, 0xf1c40f, p.x + 17, DT + 0.05, p.z + 7, 8.6, 0.06, 0.5); // ligne de sécurité centrale
    for (const [fx, fz] of [[-2.6, -1], [2.6, 1], [-2.6, 1], [2.6, -1]]) {
      hdeco(BOX, 0xf1c40f, p.x + 17 + fx, DT + 0.55, p.z + 7 + fz, 0.15, 1.1, 0.15);
      propBox(p.x + 17 + fx, DT, p.z + 7 + fz, 0.1, 0.1, 1.1); // poteaux : solides
    }
    for (const rh of [0.45, 0.95]) hdeco(BOX, 0xf1c40f, p.x + 17, DT + rh, p.z + 7, 8.6, 0.07, 0.07);
    makeStructBox(p.x + 24, -6.5, p.z + 7, 2.4, 21.1, 2.4, STEEL(), { indestructible: true });
    brace(p.x + 12, 0.5, p.z + 7, p.x + 24, DY - 0.8, p.z + 7, 0x51657a);
    makeStructBox(p.x + 24, DY + 0.2, p.z + 7, 7, 1, 7, matC(0x9fb4c7, { metalness: 0.2, roughness: 0.5 }), { indestructible: true });
    makeStructBox(p.x + 24, DT, p.z + 7, 4.6, 3, 3.6, matC(0xbcd8e8, { metalness: 0.1, roughness: 0.4 }), { indestructible: true });
    hdeco(BOX, 0x2c5f8a, p.x + 24, DT + 1.3, p.z + 5.15, 4.2, 0.8, 0.1); // baies vitrées
    hdeco(BOX, 0x2c5f8a, p.x + 24, DT + 1.3, p.z + 8.85, 4.2, 0.8, 0.1);
    hdeco(CYL_GEO, 0xf1c40f, p.x + 24, DT + 4.4, p.z + 7, 0.25, 3, 0.25); // antenne
    // radar satellite tourné vers le ciel
    hdeco(CYL_GEO, 0xd8e4ee, p.x + 21.5, DT + 4.6, p.z + 9.5, 2.2, 0.35, 2.2, 0.9, 0, 0);
    hdeco(BOX, 0x8fa3ad, p.x + 21.5, DT + 3.6, p.z + 9.5, 0.2, 1.6, 0.2);
    propBox(p.x + 24, DT + 2.9, p.z + 7, 0.25, 0.25, 3); // antenne : solide
    { const H = curHouse; curHouse = null; finishHouse(H); }
    spawnChest(p.x - 5, DT + 0.1, p.z + 6);
    spawnChest(p.x + 8, DT + 0.1, p.z + 6);
    spawnChest(p.x - 6, DT + 0.1, p.z - 6.5);
    lootSpots.push({ x: p.x, y: DT + 0.7, z: p.z });
    lootSpots.push({ x: p.x - 8, y: DT + 0.7, z: p.z - 2 });
    lootSpots.push({ x: p.x + 5, y: DT + 0.7, z: p.z - 3 });
    buildVault(p, { x: p.x, y: DT, z: p.z - 5 });
    buildPhoneBooth(p, { x: p.x - 8, y: DT, z: p.z + 5 });
    placePad(p.x + 16, p.z);
    placePad(p.x - 16, p.z);
  }
  if (p.key === 'shark') { // îlot réduit : le coffre-fort reste à l'est, à sa place (sinon vaultSpot le collerait à l'escalier)
    buildVault(p, { x: p.x + 17, y: 2.45, z: p.z }); buildPhoneBooth(p);
  } else if (p.key !== 'yacht' && p.key !== 'rig' && p.key !== 'grotto' && p.key !== 'agency') { buildVault(p); buildPhoneBooth(p); }
  if (p.key === 'agency') placePad(p.x - 44, p.z + 12);
}
const spySpot0 = lootSpots.length;
for (const p of POIS) if (p.spy) buildSpyPOI(p);
for (const b of riverFX.solids) propBox(...b); // rochers du bassin de la cascade

// =====================================================================
// GROTTE DE LA CASCADE : derrière le rideau d'eau, un boyau naturel s'enfonce sous le
// plateau, se resserre et tourne, puis s'ouvre sur une salle en dôme : stalactites,
// stalagmites, colonnes, cristaux luminescents, vasque d'eau turquoise, coffre et arme
// légendaire. Roche organique (surface nets) en calcaire stratifié ; les colliders
// sont des colonnes invisibles (murs autour de l'empreinte, toit au-dessus de l'air).
// =====================================================================
const fallsCave = { colliders: 0, loot: null, stalag: 0 };
{
  const Y0 = CAVE.floor, Rm = CAVE.room, rr = (a, b) => a + (b - a) * R();
  const MOUTH = CAVE_MOUTH;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // cache 2D (pas de 0,25 m) de l'empreinte et du dessus du plateau
  const G = 0.25, gx0 = CAVE.bx0, gz0 = CAVE.bz0, GW = Math.ceil((CAVE.bx1 - gx0) / G) + 2, GH = Math.ceil((CAVE.bz1 - gz0) / G) + 2;
  const cSD = new Float32Array(GW * GH), cFl = new Float32Array(GW * GH), cCe = new Float32Array(GW * GH), cTop = new Float32Array(GW * GH), cPr = new Float32Array(GW * GH), cTopR = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const x = gx0 + i * G, z = gz0 + j * G, c = caveAt(x, z), k = i + j * GW;
    cSD[k] = c ? c.sd : 99; cFl[k] = c ? c.floor : Y0; cCe[k] = c ? c.ceil : Y0; cPr[k] = c ? c.prog : 0; cTop[k] = terrainHNoCave(x, z);
    // façade de l'entrée : vraie paroi rocheuse (le maillage du terrain, trop grossier, y est percé)
    const ax = Math.abs(x - MOUTH.x), wt = ss(MOUTH.hw, MOUTH.hw - 2.5, ax) * ss(MOUTH.z - 5.5, MOUTH.z - 3.5, z) * ss(MOUTH.z + 1.2, MOUTH.z + 0.2, z);
    cTopR[k] = Math.max(cTop[k], cTop[k] + (MOUTH.top + (vnoise(x * 0.5, z * 0.5 + 4) - 0.5) * 2.2 - cTop[k]) * wt);
  }
  const look = (A, x, z) => {
    const fi = clamp((x - gx0) / G, 0, GW - 1.001), fj = clamp((z - gz0) / G, 0, GH - 1.001), i = fi | 0, j = fj | 0, u = fi - i, v = fj - j, k = i + j * GW;
    return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + GW] * (1 - u) + A[k + GW + 1] * u) * v;
  };
  // ---- colliders : colonnes de 0,5 m fusionnées par rangées
  const CS = 0.5, WALL0 = Y0 - 0.5, WALL1 = Y0 + 10;
  for (let z = CAVE.bz0; z < CAVE.bz1; z += CS) {
    let run = null;
    const flush = () => { if (run) { makeStructBox((run.x0 + run.x1) / 2, run.y0, z + CS / 2, run.x1 - run.x0, run.y1 - run.y0, CS, CAVE_HIDDEN, { indestructible: true, shadow: false }); fallsCave.colliders++; run = null; } };
    for (let x = CAVE.bx0; x < CAVE.bx1; x += CS) {
      const cx = x + CS / 2, cz = z + CS / 2, sd = look(cSD, cx, cz);
      if (cz > FALLS.z + 0.4 || sd > 1.6) { flush(); continue; } // devant la falaise : à l'air libre
      let y0, y1;
      if (sd < 0) { y0 = Math.round(look(cCe, cx, cz) * 2) / 2; y1 = y0 + 2; } // toit au-dessus de l'air
      else { y0 = WALL0; y1 = WALL1; }                                       // paroi
      if (Math.floor(look(cTop, cx, cz)) < y0 + 0.5) { flush(); continue; }
      if (run && run.y0 === y0 && run.y1 === y1) run.x1 = x + CS;
      else { flush(); run = { x0: x, x1: x + CS, y0, y1 }; }
    }
    flush();
  }
  // ---- roche visible : surface du champ « roche du plateau MOINS l'air de la galerie »
  const air = (x, y, z) => { const fl = look(cFl, x, z), ce = look(cCe, x, z); return Math.max(look(cSD, x, z), fl - y, y - ce); };
  const field = (x, y, z) => {
    // > 0 = roche : sous le dessus du plateau, hors de la galerie, derrière la façade de l'entrée
    const face = MOUTH.z + (rockNoise(x * 0.9, y * 0.9, 3.1) * 0.9) - z;
    let f = Math.min(look(cTopR, x, z) + 0.1 - y, air(x, y, z), Math.abs(x - MOUTH.x) < MOUTH.hw + 1 ? face : 99);
    if (f > -1.8 && f < 1.8) {
      const fl = look(cFl, x, z), n = rockNoise(x * 1.1, y * 1.1, z * 1.1);
      f -= ss(fl + 0.25, fl + 1.1, y) * (n * 0.55 - 0.1);                       // parois froissées, sol lisse
      f += ss(fl + 2.2, fl + 4, y) * Math.max(0, vnoise(x * 2.3 + 7, z * 2.3 - 3) - 0.62) * 1.6; // pendeloques de voûte
    }
    return f;
  };
  const lin = (v) => Math.pow(Math.max(0, v), 2.2);
  const geo = surfaceNets({
    x0: CAVE.bx0, y0: Y0 - 1.5, z0: CAVE.bz0, x1: CAVE.bx1, y1: Math.max(Y0 + Rm.h + 4, MOUTH.top + 2.5), z1: CAVE.bz1, h: 0.4, field,
    keep: (x, y, z) => { const fz = Math.abs(x - MOUTH.x) < MOUTH.hw && z > MOUTH.z - 5.5; return (look(cSD, x, z) < 2.6 || fz) && y < look(fz ? cTopR : cTop, x, z) - (fz ? -0.2 : 0.3); },
    color: (x, y, z, nx, ny, nz, o) => {
      const fl = look(cFl, x, z), pr = look(cPr, x, z), n = rockNoise(x * 0.7 + 11, y * 0.7, z * 0.7);
      const band = Math.sin(y * 2.3 + n * 2.6) * 0.5 + 0.5, fine = Math.sin(y * 7.1 + n * 4) * 0.5 + 0.5;
      // calcaire stratifié : beige, ocre, gris
      let r = 0.56 + band * 0.08 + fine * 0.03 + n * 0.05, g = 0.5 + band * 0.07 + fine * 0.025 + n * 0.04, b = 0.42 + band * 0.05 + n * 0.04;
      if (ny > 0.75 && y < fl + 0.6) { const w = 0.86 + n * 0.06; r = 0.42 * w; g = 0.38 * w; b = 0.33 * w; } // sol : argile humide
      else if (ny < -0.3) { const dk = 0.72 + 0.12 * n; r *= dk; g *= dk; b *= dk * 1.04; }                     // voûte plus sombre
      const wet = ss(0.25, 0, pr); // entrée : roche mouillée, mousse et algues (embruns de la cascade)
      if (wet > 0) { r *= 1 - wet * 0.25; g *= 1 - wet * 0.1; b *= 1 - wet * 0.2; if (ny > -0.2) { const m = wet * ss(-0.3, 0.3, n); r += (0.24 - r) * m; g += (0.4 - g) * m; b += (0.2 - b) * m; } }
      // coulées de calcite claire sur les parois de la salle
      if (pr > 0.9 && Math.abs(ny) < 0.6) { const fl2 = ss(0.55, 0.8, vnoise(x * 0.9 + z * 0.9, y * 0.25)); r += (0.82 - r) * fl2 * 0.6; g += (0.78 - g) * fl2 * 0.6; b += (0.7 - b) * fl2 * 0.6; }
      o[0] = lin(r); o[1] = lin(g); o[2] = lin(b);
    },
  });
  { const P = geo.attributes.position, pr = new Float32Array(P.count); for (let i = 0; i < P.count; i++) pr[i] = look(cPr, P.getX(i), P.getZ(i)); geo.setAttribute('aProg', new THREE.BufferAttribute(pr, 1)); }
  const PL = CAVE.pool, poolY = caveAt(PL.x, PL.z).water;
  const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  // ROCHE RÉALISTE (shader) : grain minéral en relief (bruit 3D sur la normale), veines sombres,
  // roche mouillée sombre et brillante au sol, près de la vasque et à l'entrée ; peu de lumière
  // ambiante au fond (contraste fort, la lueur des cristaux et de la vasque domine) ; reflets
  // ondoyants de l'eau projetés sur les parois autour de la vasque
  rockMat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = waterT; sh.uniforms.uOrg = { value: new THREE.Vector3(FALLS.x, CAVE.floor, FALLS.z) }; sh.uniforms.uPool = { value: new THREE.Vector4(PL.x, PL.z, PL.rx, PL.rz) }; sh.uniforms.uPoolY = { value: poolY };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aProg; uniform vec3 uOrg; varying float vProg; varying vec3 vWPc; varying vec3 vLP; varying float vUp;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPc = (modelMatrix * vec4(transformed, 1.0)).xyz; vLP = vWPc - uOrg; vProg = aProg; vUp = normal.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying float vProg; varying vec3 vWPc; varying vec3 vLP; varying float vUp; uniform float uT; uniform vec4 uPool; uniform float uPoolY;
      float h3(vec3 p) { vec3 p3 = fract(p * 0.1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
      float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float caveWet() {
        float pd = length((vWPc.xz - uPool.xy) / uPool.zw);
        return max(max(smoothstep(0.6, 0.9, vUp) * 0.75, smoothstep(1.7, 1.0, pd) * smoothstep(uPoolY + 1.2, uPoolY, vWPc.y)), smoothstep(0.22, 0.0, vProg));
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float g1 = n3(vLP * 3.1), g2 = n3(vLP * 9.5 + 7.0), g3 = n3(vLP * 0.8 + 3.0);
        float grain = g1 * 0.55 + g2 * 0.3 + g3 * 0.15;
        #ifdef CONC
        diffuseColor.rgb *= 0.86 + 0.3 * grain;                                     // calcite : grain fin, peu contrasté
        #else
        diffuseColor.rgb *= 0.62 + 0.7 * grain;
        #endif
        float vein = smoothstep(0.035, 0.0, abs(n3(vLP * vec3(1.3, 0.45, 1.3) + 11.0) - 0.5));
        diffuseColor.rgb *= 1.0 - vein * 0.5;
        float wetK = caveWet();
        diffuseColor.rgb *= 1.0 - wetK * 0.35;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float e = 0.05; vec3 p = vLP * 2.3; float b0 = n3(p);
          vec3 gA = vec3(n3(p + vec3(e, 0.0, 0.0)) - b0, n3(p + vec3(0.0, e, 0.0)) - b0, n3(p + vec3(0.0, 0.0, e)) - b0) / e;
          vec3 q = vLP * 7.5; float c0 = n3(q);
          vec3 gB = vec3(n3(q + vec3(e, 0.0, 0.0)) - c0, n3(q + vec3(0.0, e, 0.0)) - c0, n3(q + vec3(0.0, 0.0, e)) - c0) / e;
          #ifdef CONC
          vec3 gv = mat3(viewMatrix) * (gA * 0.12 + gB * 0.05);
          #else
          vec3 gv = mat3(viewMatrix) * (gA * 0.3 + gB * 0.11);
          #endif
          normal = normalize(normal - (gv - dot(gv, normal) * normal)); }
        roughnessFactor = mix(roughnessFactor, 0.22, caveWet());`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        #ifndef CONC
        { float pd = length((vWPc.xz - uPool.xy) / uPool.zw);
          float cz = smoothstep(1.7, 0.95, pd) * smoothstep(uPoolY + 3.5, uPoolY + 0.5, vWPc.y) * step(uPoolY + 0.15, vWPc.y) * (1.0 - smoothstep(0.5, 0.8, vUp));
          vec2 c = vWPc.xz * 1.6 + vec2(vWPc.y * 0.7);
          float ca = pow(0.5 + 0.5 * sin(c.x * 2.1 + uT * 1.3 + sin(c.y * 1.7 - uT) * 1.6), 6.0) + pow(0.5 + 0.5 * sin(c.y * 2.3 - uT * 1.1 + sin(c.x * 1.5 + uT * 0.8) * 1.6), 6.0);
          totalEmissiveRadiance += vec3(0.25, 0.8, 0.9) * ca * cz * 0.12; }
        #endif`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float ao = mix(0.6, 0.2, smoothstep(0.05, 0.55, vProg)) * (0.55 + 0.45 * n3(vLP * 0.8 + 3.0));
          reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao * 1.4; }`);
  };
  const rocks = new THREE.Mesh(geo, rockMat); rocks.castShadow = true; rocks.receiveShadow = true; scene.add(rocks);
  fallsCave.mesh = rocks;
  // ---- concrétions : stalactites (voûte), stalagmites (sol), colonnes ; calcite beige
  const sg = [], tint = (geo, c) => { const a = []; for (let i = 0; i < geo.attributes.position.count; i++) { const k = 0.9 + 0.2 * R(); a.push(lin(c[0] * k), lin(c[1] * k), lin(c[2] * k)); } geo.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); geo.deleteAttribute('uv'); return geo.index ? geo.toNonIndexed() : geo; };
  const reserved = [[Rm.x, Rm.z - Rm.rz * 0.62, 2.6], [Rm.x - 3.4, Rm.z - Rm.rz * 0.5, 2.2], [Rm.x + Rm.rx * 0.55, Rm.z + 0.6, 2.2], [CAVE.pool.x, CAVE.pool.z, 3.4]];
  const free = (x, z) => !reserved.some(([a, b, r]) => Math.hypot(x - a, z - b) < r);
  for (let k = 0, tries = 0; k < 70 && tries < 900; tries++) { // stalactites
    const x = rr(CAVE.bx0, CAVE.bx1), z = rr(CAVE.bz0, FALLS.z - 1), c = caveAt(x, z);
    if (!c || c.sd > -0.5 || c.ceil - c.floor < 2.6) continue;
    const L = rr(0.35, Math.min(2.2, (c.ceil - c.floor) * 0.38)), r0 = rr(0.07, 0.2) + L * 0.06;
    const g = new THREE.ConeGeometry(r0, L, 6, 1); g.rotateX(Math.PI); g.translate(x, look(cCe, x, z) - L / 2 + 0.25, z);
    sg.push(tint(g, [0.7, 0.64, 0.54])); k++;
  }
  for (let k = 0, tries = 0; k < 18 && tries < 700; tries++) { // stalagmites, surtout près des parois
    const x = rr(CAVE.bx0, CAVE.bx1), z = rr(CAVE.bz0, FALLS.z - 6), c = caveAt(x, z);
    if (!c || c.sd > -0.4 || c.sd < -2.8 || c.prog < 0.5 || !free(x, z)) continue;
    // le passage reste libre : dans le boyau, seulement au pied des parois ; dans la salle, hors de l'allée centrale
    const inRoom = ((x - Rm.x) / Rm.rx) ** 2 + ((z - Rm.z) / Rm.rz) ** 2 < 0.8;
    if (!inRoom && c.sd < -0.7) continue;
    { const P5 = CAVE.path[CAVE.path.length - 1], ex = Rm.x - P5.x, ez = Rm.z - P5.z, t = clamp(((x - P5.x) * ex + (z - P5.z) * ez) / (ex * ex + ez * ez), 0, 1);
      if (Math.hypot(x - P5.x - ex * t, z - P5.z - ez * t) < 1.4) continue; }
    const H = rr(0.5, 1.9), r0 = 0.16 + H * 0.16, y = c.floor - 0.05;
    const g = new THREE.CylinderGeometry(0.04, r0, H, 7, 3); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + H / 2) / H, bul = 1 + 0.18 * Math.sin(t * 9 + k); p.setX(i, p.getX(i) * bul); p.setZ(i, p.getZ(i) * bul); }
    g.translate(x, y + H / 2, z); sg.push(tint(g, [0.74, 0.68, 0.58]));
    if (r0 > 0.3) propBox(x, y, z, r0 * 0.7, r0 * 0.7, H);
    fallsCave.stalag++; k++;
  }
  for (const [ax, az] of [[Rm.x + Rm.rx * 0.42, Rm.z - Rm.rz * 0.35], [Rm.x - Rm.rx * 0.2, Rm.z + Rm.rz * 0.42]]) { // colonnes (stalactite + stalagmite soudées)
    const c = caveAt(ax, az); if (!c || c.sd > -0.8) continue;
    const H = c.ceil - c.floor + 0.4, g = new THREE.CylinderGeometry(0.55, 0.85, H, 9, 6); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + H / 2) / H, w = 0.55 + 0.75 * Math.pow(Math.abs(t - 0.55) * 1.7, 1.6) + 0.08 * Math.sin(t * 13); p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); }
    g.translate(ax, c.floor - 0.1 + H / 2, az); sg.push(tint(g, [0.76, 0.7, 0.6]));
    propBox(ax, c.floor, az, 0.6, 0.6, H);
  }
  const smG = mergeGeometries(sg); smG.setAttribute('aProg', new THREE.BufferAttribute(new Float32Array(smG.attributes.position.count).fill(1), 1));
  const concMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.02 }); concMat.onBeforeCompile = rockMat.onBeforeCompile; concMat.defines = { CONC: '' }; // même grain minéral que la roche
  const sm = new THREE.Mesh(smG, concMat);
  sg.forEach((g) => g.dispose()); sm.castShadow = true; sm.receiveShadow = true; scene.add(sm);
  // ---- cristaux luminescents en grappes au pied des parois de la salle
  const cg = [], spots = [];
  const crystal = (x, z, s) => {
    const y = caveAt(x, z).floor;
    for (let k = 0; k < 6; k++) {
      const g = new THREE.CylinderGeometry(0, 0.1 * s, (0.5 + R() * 0.9) * s, 6); g.translate(0, (0.25 + R() * 0.4) * s, 0);
      g.rotateZ((R() - 0.5) * 1.1); g.rotateX((R() - 0.5) * 0.8); g.translate(x + rr(-0.3, 0.3), y, z + rr(-0.3, 0.3));
      const c = new THREE.Color().setHSL(0.48 + R() * 0.1, 0.8, 0.58 + R() * 0.12); const cols = []; for (let i = 0; i < g.attributes.position.count; i++) cols.push(c.r, c.g, c.b);
      g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.deleteAttribute('uv'); cg.push(g.toNonIndexed());
    }
    spots.push([x, y, z]);
  };
  for (const a of [0.4, 1.3, 2.3, 3.4, 4.3, 5.4]) { const x = Rm.x + Math.cos(a) * Rm.rx * 0.78, z = Rm.z + Math.sin(a) * Rm.rz * 0.78, c = caveAt(x, z); if (c && c.sd < -0.3 && free(x, z)) crystal(x, z, rr(0.9, 1.4)); }
  const cm = new THREE.Mesh(mergeGeometries(cg), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0.92 }));
  cg.forEach((g) => g.dispose()); scene.add(cm);
  const glowTex = canvasTex((g, sz) => { const k = g.createRadialGradient(sz / 2, sz / 2, 0, sz / 2, sz / 2, sz / 2); k.addColorStop(0, 'rgba(120,255,240,0.5)'); k.addColorStop(1, 'rgba(120,255,240,0)'); g.fillStyle = k; g.fillRect(0, 0, sz, sz); }, 64);
  const glowM = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const [x, y, z] of spots) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), glowM); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.04, z); scene.add(m); }
  // ---- EAU DE LA VASQUE (et flaques du boyau) : couleur selon la profondeur réelle du creux,
  // eau limpide sur les bords, bleu-vert profond au centre, ondes des gouttes qui tombent de la
  // voûte, reflets de la voûte sombre et de la lueur des cristaux (Fresnel), scintillement
  const drips = [];
  const waterMat = new THREE.ShaderMaterial({
    uniforms: { uT: waterT, uDrips: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] } },
    transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute float aDepth; varying float vD; varying vec3 vW;
      void main() { vD = aDepth; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT; uniform vec4 uDrips[3]; varying float vD; varying vec3 vW;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        if (vD < 0.005) discard;
        vec2 g = vec2(0.0);
        for (int i = 0; i < 3; i++) {                      // ondes circulaires des gouttes (période, phase)
          vec4 d = uDrips[i]; float age = mod(uT + d.w, d.z); vec2 r = vW.xz - d.xy; float dist = length(r) + 1e-4;
          float wave = sin(dist * 14.0 - age * 9.0) * exp(-age * 1.6) * exp(-abs(dist - age * 0.65) * 5.0);
          g += r / dist * wave * 0.5;
        }
        g += (vec2(n(vW.xz * 3.0 + uT * 0.2), n(vW.zx * 3.0 - uT * 0.17)) - 0.5) * 0.06;
        vec3 N = normalize(vec3(-g.x, 1.0, -g.y)), V = normalize(cameraPosition - vW);
        float fr = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
        float dk = smoothstep(0.0, 0.7, vD);
        vec3 shallow = vec3(0.32, 0.72, 0.68), deep = vec3(0.02, 0.22, 0.3);
        vec3 body = mix(shallow, deep, dk) * (0.55 + 0.45 * (1.0 - dk));
        body += vec3(0.1, 0.5, 0.55) * 0.35;               // lueur des cristaux diffusée dans l'eau
        vec3 refl = mix(vec3(0.05, 0.07, 0.08), vec3(0.35, 0.9, 0.95), smoothstep(0.55, 0.95, n(N.xz * 6.0 + vW.xz * 0.4)) * 0.6);
        vec3 c = mix(body, refl, clamp(fr * 1.3, 0.0, 0.85));
        vec3 H = normalize(V + normalize(vec3(0.2, 1.0, 0.1)));
        c += vec3(0.75, 1.0, 1.0) * pow(max(dot(N, H), 0.0), 160.0) * 0.9;
        float a = mix(0.45, 0.94, dk) * smoothstep(0.0, 0.05, vD);
        gl_FragColor = vec4(c, a);
      }`,
  });
  const waterSheet = (cx, cz, sx, sz, y, seg) => {
    const g = new THREE.PlaneGeometry(sx, sz, seg, seg); g.rotateX(-Math.PI / 2);
    const P = g.attributes.position, dep = new Float32Array(P.count);
    for (let i = 0; i < P.count; i++) { const x = cx + P.getX(i), z = cz + P.getZ(i), c = caveAt(x, z); dep[i] = c ? Math.max(0, y - c.floor) : 0; }
    g.setAttribute('aDepth', new THREE.BufferAttribute(dep, 1));
    const m = new THREE.Mesh(g, waterMat); m.position.set(cx, y, cz); m.renderOrder = 2; scene.add(m); return m;
  };
  waterSheet(PL.x, PL.z, PL.rx * 2.6, PL.rz * 2.6, poolY, 40);
  // gouttes : trois points de la voûte au-dessus de la vasque, synchronisés avec les ondes
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4, x = PL.x + Math.cos(a) * PL.rx * 0.45, z = PL.z + Math.sin(a) * PL.rz * 0.45, top = caveAt(x, z).ceil - 0.15;
    const per = 2.3 + i * 0.7, ph = i * 0.9, fall = Math.sqrt(2 * (top - poolY) / 9.81);
    waterMat.uniforms.uDrips.value[i].set(x, z, per, ph);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), new THREE.MeshBasicMaterial({ color: 0xbff6ff, transparent: true, opacity: 0.85 }));
    m.scale.y = 1.8; scene.add(m); drips.push({ m, x, z, top, per, ph, fall });
  }
  // flaques dans les creux du boyau (l'eau affleure là où le sol est le plus bas)
  for (const k of [1.5, 2.6, 3.6]) {
    const i = Math.floor(k), t = k - i, A = CAVE.path[i], B = CAVE.path[i + 1], x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t;
    let lo = 1e9; for (let u = -0.8; u <= 0.8; u += 0.2) for (let v = -0.8; v <= 0.8; v += 0.2) { const c = caveAt(x + u, z + v); if (c && c.sd < -0.4) lo = Math.min(lo, c.floor); }
    if (lo < 1e8) waterSheet(x, z, 2.2, 2.2, lo + 0.07, 16);
  }
  fallsCave.update = () => {
    const t = waterT.value;
    for (const d of drips) { const age = ((t + d.ph) % d.per + d.per) % d.per, tf = d.per - age; // la goutte touche l'eau quand l'onde (âge 0) repart
      const k = tf < d.fall ? 1 - tf / d.fall : -1; d.m.visible = k >= 0; if (k >= 0) d.m.position.set(d.x, d.top - (d.top - poolY) * k * k, d.z); }
  };
  // ---- lumière : lueur froide des cristaux dans la salle, jour tamisé à l'entrée
  { const L = new THREE.PointLight(0x8fe8ff, 8.5, 17); L.position.set(Rm.x, Y0 + 3.6, Rm.z); scene.add(L);
    const E = new THREE.PointLight(0xdff2ff, 3, 10); E.position.set(CAVE.path[1].x, Y0 + 2.2, CAVE.path[1].z); scene.add(E); }
  // ---- trésor au fond de la salle : coffre, caisse de munitions, arme légendaire sur une dalle
  const [chx, chz] = reserved[0], c = spawnChest(chx, caveAt(chx, chz).floor, chz); c.fallsCave = true;
  { const [ax, az] = reserved[1]; ammoBoxes.push(spawnAmmoBox(ax, caveAt(ax, az).floor, az)); }
  const [lx, lz] = reserved[2], ly = caveAt(lx, lz).floor;
  { const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 0.35, 9), matC(0x9a8f7c, { roughness: 0.9, flatShading: true })); slab.position.set(lx, ly + 0.17, lz); slab.castShadow = slab.receiveShadow = true; scene.add(slab); }
  const it = { kind: 'weapon', id: pick(['ar', 'shotgun', 'sniper']), rarity: 4, mag: 0 }; it.mag = magOf(it);
  fallsCave.loot = spawnLoot(it, lx, ly + 0.55, lz, false);
  lootSpots.push({ x: Rm.x, y: caveAt(Rm.x, Rm.z).floor + 0.2, z: Rm.z });
}


// =====================================================================
// CIRCUIT DES DUNES : piste sinueuse de ~530 m (épingle, chicanes, enchaînements),
// vibreurs rouges et blancs dans chaque virage, ligne de départ à damier sous un
// portique à feux, grille avec trois voitures, tribune couverte, stands, murs de
// pneus. Chrono au tour quand on boucle la piste en voiture.
// =====================================================================
const circuit = (() => {
  const P = POIS.find((q) => q.key === 'circuit');
  if (!P) return null;
  const CX = P.x, CZ = P.z, Y = P.h, HW = 5;
  // ---- tracé : points de contrôle (repère local, +x à l'est, +z au sud), courbe de Catmull-Rom fermée,
  // lissée (rayon de virage ≥ 10 m) puis rééchantillonnée tous les ~0,5 m. Départ : milieu de la ligne droite sud.
  const CP = [[-10, 42], [30, 40], [56, 32], [66, 12], [60, -6], [44, -12], [30, -20], [30, -34], [46, -42], [64, -46], [78, -54], [74, -70], [54, -74], [36, -65], [12, -52], [-12, -60], [-38, -64], [-60, -52], [-64, -30], [-46, -20], [-32, -6], [-40, 10], [-56, 16], [-70, 26], [-66, 40], [-46, 44]];
  const crClosed = (Q, step) => {
    const out = [], n = Q.length;
    for (let i = 0; i < n; i++) {
      const p0 = Q[(i + n - 1) % n], p1 = Q[i], p2 = Q[(i + 1) % n], p3 = Q[(i + 2) % n];
      const m = Math.max(1, Math.floor(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
      for (let k = 0; k < m; k++) {
        const t = k / m, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    return out;
  };
  let Q = crClosed(CP, 2);
  for (let it = 0; it < 30; it++) Q = Q.map((q, i) => { const a = Q[(i + Q.length - 1) % Q.length], b = Q[(i + 1) % Q.length]; return [q[0] * 0.5 + (a[0] + b[0]) * 0.25, q[1] * 0.5 + (a[1] + b[1]) * 0.25]; });
  Q = crClosed(Q, 0.5);
  const n = Q.length, X = new Float32Array(n), Z = new Float32Array(n), TX = new Float32Array(n), TZ = new Float32Array(n), K = new Float32Array(n), A = new Float32Array(n + 1);
  for (let i = 0; i < n; i++) { X[i] = CX + Q[i][0]; Z[i] = CZ + Q[i][1]; }
  for (let i = 0; i < n; i++) {
    const a = (i + n - 1) % n, b = (i + 1) % n; let tx = X[b] - X[a], tz = Z[b] - Z[a]; const l = Math.hypot(tx, tz) || 1; TX[i] = tx / l; TZ[i] = tz / l;
    A[i + 1] = A[i] + Math.hypot(X[b] - X[i], Z[b] - Z[i]);
  }
  const L = A[n];
  for (let i = 0; i < n; i++) { // courbure signée (> 0 : le virage tourne vers +normale)
    const a = (i + n - 8) % n, b = (i + 8) % n;
    K[i] = (TX[a] * TZ[b] - TZ[a] * TX[b]) / Math.max(1, ((A[b] - A[a]) + L) % L);
  }
  const idx = (u) => { const d = (((u % 1) + 1) % 1) * L; let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (A[m] <= d) lo = m; else hi = m - 1; } return lo; };
  // point de la ligne médiane pour u ∈ [0, 1) ; off : décalage le long de la normale (-tz, tx)
  const at = (u, off = 0) => { const i = idx(u); return { x: X[i] - TZ[i] * off, z: Z[i] + TX[i] * off, tx: TX[i], tz: TZ[i], k: K[i], i }; };
  // ---- asphalte : texture (grain, lignes de bord blanches, traces de gomme), ruban continu
  const asph = canvasTex((g, sz) => {
    g.fillStyle = '#3a3c40'; g.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 2600; i++) { const v = 40 + MR() * 40; g.fillStyle = `rgba(${v},${v},${v + 4},.55)`; g.fillRect(MR() * sz, MR() * sz, 1.5, 1.5); }
    g.fillStyle = 'rgba(20,20,22,.35)'; g.fillRect(sz * 0.36, 0, sz * 0.08, sz); g.fillRect(sz * 0.56, 0, sz * 0.08, sz);
    g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, sz * 0.035, sz); g.fillRect(sz * 0.965, 0, sz * 0.035, sz);
  }, 256);
  asph.wrapS = asph.wrapT = THREE.RepeatWrapping;
  const pos = [], uv = [], ix = [], step = 2;
  for (let i = 0, v = 0; i <= n; i += step, v++) {
    const j = i % n;
    for (const sd of [-1, 1]) { pos.push(X[j] - TZ[j] * sd * HW, Y + 0.05, Z[j] + TX[j] * sd * HW); uv.push(sd < 0 ? 0 : 1, (i < n ? A[i] : L) / 10); }
    if (v) { const a = (v - 1) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); tg.setIndex(ix); tg.computeVertexNormals();
  const track = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: asph, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  track.receiveShadow = true; scene.add(track);
  // ---- vibreurs rouges et blancs dans chaque virage, des deux côtés ; damier de départ ; grille
  const kg = [], put = (geo, hex, x, y, z, ry = 0) => { geo.rotateY(ry); geo.translate(x, y, z); const c = new THREE.Color(hex), m = geo.attributes.position.count, a = []; for (let i = 0; i < m; i++) a.push(c.r, c.g, c.b); geo.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); geo.deleteAttribute('uv'); kg.push(geo.index ? geo.toNonIndexed() : geo); };
  const turns = []; // [début, fin, signe] des virages (|courbure| > 1/45)
  { let s0 = -1; for (let i = 0; i <= n; i++) { const on = i < n && Math.abs(K[i]) > 1 / 45; if (on && s0 < 0) s0 = i; if (!on && s0 >= 0) { if (i - s0 > 12) turns.push([s0, i - 1, Math.sign(K[(s0 + i) >> 1])]); s0 = -1; } } }
  for (const [i0, i1] of turns) {
    const a0 = A[i0] - 3, a1 = A[i1] + 3, m = Math.round((a1 - a0) / 1.2);
    for (let k = 0; k < m; k++) {
      const u = (a0 + (k + 0.5) / m * (a1 - a0)) / L;
      for (const sd of [-1, 1]) { const p = at(u, sd * (HW + 0.45)); put(new THREE.BoxGeometry(0.9, 0.09, 1.16), k % 2 ? 0xf4f4f0 : 0xd8282a, p.x, Y + 0.08, p.z, Math.atan2(p.tx, p.tz)); }
    }
  }
  const s0 = at(0), ry0 = Math.atan2(s0.tx, s0.tz);
  for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { const p = at(j * 0.5 / L, -HW + 0.5 + i); put(new THREE.BoxGeometry(1.0, 0.02, 0.5), (i + j) % 2 ? 0x111111 : 0xf8f8f8, p.x, Y + 0.075, p.z, ry0); }
  const grid = [];
  for (let k = 0; k < 4; k++) { const p = at(1 - (7 + k * 7) / L, k % 2 ? 2.2 : -2.2); grid.push(p); put(new THREE.BoxGeometry(2.4, 0.02, 0.2), 0xf4f4f0, p.x + p.tx * 1.4, Y + 0.075, p.z + p.tz * 1.4, Math.atan2(p.tx, p.tz)); }
  const km = new THREE.Mesh(mergeGeometries(kg), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })); kg.forEach((g) => g.dispose()); km.receiveShadow = true; scene.add(km);
  // ---- portique de départ : deux piliers, poutre, bandeau et cinq feux (la ligne droite est orientée est-ouest)
  const steel = matC(0x2b2f36, { metalness: 0.5, roughness: 0.45 });
  for (const sd of [-1, 1]) { const p = at(0, sd * (HW + 1.2)); makeStructBox(p.x, Y, p.z, 0.6, 6.2, 0.6, steel, { indestructible: true }); }
  makeStructBox(s0.x, Y + 5.4, s0.z, 0.8, 0.9, 2 * HW + 3, steel, { indestructible: true });
  const banner = canvasTex((g, sz) => {
    g.fillStyle = '#d8282a'; g.fillRect(0, 0, sz, sz / 4); g.fillStyle = '#fff'; let fs = sz / 9; g.font = `900 ${fs}px "Barlow Condensed", sans-serif`; const tw = g.measureText('CIRCUIT DES DUNES').width; if (tw > sz * 0.9) { fs *= sz * 0.9 / tw; g.font = `900 ${fs}px "Barlow Condensed", sans-serif`; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CIRCUIT DES DUNES', sz / 2, sz / 8);
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#111' : '#fff'; g.fillRect(i * sz / 16, sz / 4 - 6, sz / 16, 6); }
  }, 512);
  banner.repeat.set(1, 0.25); banner.offset.set(0, 0.75);
  for (const sd of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(2 * HW + 3, 1.6), new THREE.MeshBasicMaterial({ map: banner })); b.position.set(s0.x + s0.tx * sd * 0.42, Y + 6.1, s0.z + s0.tz * sd * 0.42); b.rotation.y = ry0 + (sd > 0 ? 0 : Math.PI); scene.add(b); }
  const lights = [];
  for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0x401010, toneMapped: false })); const p = at(0, -2 + k); l.position.set(p.x - s0.tx * 0.45, Y + 5.2, p.z - s0.tz * 0.45); scene.add(l); lights.push(l); }
  // ---- tribune couverte au sud de la ligne droite (gradins praticables), face à la piste
  let zs = -1e9; for (let i = 0; i < n; i++) if (Math.abs(X[i] - CX + 4) < 26) zs = Math.max(zs, Z[i]);
  const GZ = zs + HW + 4, TX0 = CX - 26, TX1 = CX + 18, seatA = matC(0x2f6fd6), seatB = matC(0xf2f2ee), conc = matC(0xb9b2a4);
  for (let t = 0; t < 6; t++) makeStructBox((TX0 + TX1) / 2, Y, GZ + 0.8 + t * 1.6, TX1 - TX0, 0.6 * (t + 1), 1.6, t % 2 ? seatA : seatB, { indestructible: true });
  makeStructBox((TX0 + TX1) / 2, Y, GZ + 0.8 + 6 * 1.6 + 0.2, TX1 - TX0, 7.2, 0.4, conc, { indestructible: true }); // mur du fond
  for (let k = 0; k <= 4; k++) makeStructBox(TX0 + k * (TX1 - TX0) / 4, Y, GZ + 10.4, 0.35, 7.4, 0.35, steel, { indestructible: true });
  makeStructBox((TX0 + TX1) / 2, Y + 7.4, GZ + 5.6, TX1 - TX0 + 1, 0.3, 11, matC(0xe8e4da), { indestructible: true }); // toit
  for (let k = 0; k < 8; k++) { const sx = TX0 + 2.5 + k * 5.6; makeStructBox(sx, Y, GZ - 0.9, 4.6, 0.9, 0.18, matC([0xffd23f, 0x2fb4ff, 0xd8282a, 0x2ecc71][k % 4]), { indestructible: true }); } // panneaux
  // ---- stands (garages) à l'intérieur, le long de la ligne droite
  let zi = 1e9; for (let i = 0; i < n; i++) if (Math.abs(X[i] - CX + 4) < 22 && Z[i] > CZ + 20) zi = Math.min(zi, Z[i]);
  const PZ = zi - HW - 5;
  makeStructBox(CX - 4, Y, PZ - 3, 40, 4.2, 6, matC(0xe9e5dc), { indestructible: true });
  makeStructBox(CX - 4, Y + 4.2, PZ - 3, 41, 0.35, 7.2, matC(0xd8282a), { indestructible: true });
  for (let k = 0; k < 6; k++) { const d = new THREE.Mesh(BOX, matC(0x24272c)); d.scale.set(4.6, 3.2, 0.1); d.position.set(CX - 21.5 + k * 7, Y + 1.6, PZ + 0.02); scene.add(d); }
  // ---- murs de pneus à l'extérieur de chaque virage (jamais sur une autre portion de piste)
  const tire = new THREE.TorusGeometry(0.42, 0.18, 6, 12); tire.rotateX(Math.PI / 2);
  const tg2 = [], nearTrack = (x, z, r) => { for (let i = 0; i < n; i += 4) if ((X[i] - x) ** 2 + (Z[i] - z) ** 2 < r * r) return true; return false; };
  for (const [i0, i1, sg] of turns) {
    const a0 = A[i0], a1 = A[i1], m = Math.max(2, Math.round((a1 - a0) / 2.6));
    for (let k = 0; k <= m; k++) {
      const p = at((a0 + (a1 - a0) * k / m) / L, -sg * (HW + 3.2));
      if (nearTrack(p.x, p.z, HW + 2.5) || (p.z > GZ - 2 && Math.abs(p.x - CX + 4) < 28)) continue;
      for (let h = 0; h < 3; h++) { const g = tire.clone(); g.translate(p.x, Y + 0.18 + h * 0.36, p.z); tg2.push(g); }
      propBox(p.x, Y, p.z, 0.6, 0.6, 1.1);
    }
  }
  if (tg2.length) { const tm = new THREE.Mesh(mergeGeometries(tg2), matC(0x18191b, { roughness: 0.9 })); tg2.forEach((g) => g.dispose()); tm.castShadow = true; scene.add(tm); }
  // ---- trois voitures sur la grille, face à la ligne
  for (let k = 0; k < 3; k++) { const p = grid[k]; spawnVehicle('car', p.x, p.z, Math.atan2(-p.tx, -p.tz), [0xd8282a, 0x2f6fd6, 0xffd23f][k]); }
  return { CX, CZ, Y, HW, L, n, X, Z, at, turns: turns.length, lights, best: Infinity, t0: -1, half: false, prevU: -1 };
})();
// position sur la piste : u ∈ [0, 1) le long de la ligne médiane et distance au centre de la piste
function circuitProgress(x, z) {
  const C = circuit; if (!C) return null;
  let bd = Infinity, bi = 0;
  for (let i = 0; i < C.n; i += 2) { const d = (C.X[i] - x) ** 2 + (C.Z[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } }
  const d = Math.sqrt(bd);
  return { d, u: bi / C.n, onTrack: d < C.HW + 1.5 };
}
// chrono au tour : départ quand on franchit la ligne dans le sens de la course, tour
// validé si l'on est passé par la moitié du circuit
function updateCircuit(dt) {
  const C = circuit; if (!C) return;
  const lit = Math.floor((gameT % 6) / 0.8); // feux qui s'allument un à un puis s'éteignent (ambiance)
  C.lights.forEach((l, k) => l.material.color.setHex(k < lit && lit <= 5 ? 0xff2a2a : 0x401010));
  const p = player;
  if (!p || !p.alive || p.mode !== 'drive' || !p.vehicle) { C.t0 = -1; C.prevU = -1; return; }
  const pr = circuitProgress(p.vehicle.pos.x, p.vehicle.pos.z);
  if (!pr || !pr.onTrack) return;
  if (pr.u > 0.4 && pr.u < 0.6) C.half = true;
  if (C.prevU > 0.9 && pr.u < 0.1) { // ligne franchie dans le sens de la course
    if (C.t0 >= 0 && C.half) {
      const t = gameT - C.t0, rec = t < C.best; if (rec) C.best = t;
      showCenter(rec ? 'MEILLEUR TOUR !' : 'TOUR BOUCLÉ', `${t.toFixed(2)} s${rec ? '' : ` · record ${C.best.toFixed(2)} s`}`, 2.6);
      sfx('pickup', 0.8);
    } else showCenter('CHRONO LANCÉ', 'Bouclez le circuit !', 1.6);
    C.t0 = gameT; C.half = false;
  }
  C.prevU = pr.u;
}
// =====================================================================
// PONTS DE BOIS sur la rivière (tablier praticable à pied et en voiture)
// =====================================================================
const bridges = [];
for (const bx of [-165, -248, -361]) {
  let bi = 0, bd = 1e9;
  for (let i = 0; i < RIVER.x.length; i++) { const d = Math.abs(RIVER.x[i] - bx); if (d < bd) { bd = d; bi = i; } }
  const x = RIVER.x[bi], z = RIVER.z[bi], w = RIVER.w[bi], y = RIVER.surf[bi] + 1.5, L = 2 * (w + 3.4);
  const wood = matC(0x8a5a34, { roughness: 0.85 }), dark = matC(0x5e3d22, { roughness: 0.9 });
  makeStructBox(x, y - 0.28, z, 4, 0.28, L, wood, { indestructible: true });
  for (const sd of [-1, 1]) {
    makeStructBox(x + sd * 1.9, y, z, 0.16, 1.0, L, dark, { indestructible: true }); // garde-corps
    for (let k = -2; k <= 2; k++) makeStructBox(x + sd * 1.9, y - 0.28 - 2.6, z + k * (L / 5), 0.3, 2.6, 0.3, dark, { indestructible: true }); // pilotis
  }
  bridges.push({ x, z, y, L });
}

// le loot des nouveaux emplacements (le spawn général a déjà tourné plus haut)
for (const s of lootSpots.slice(spySpot0)) {
  const it = R() < 0.65 ? randWeaponItem() : randConsum();
  spawnLoot(it, s.x, s.y, s.z, false);
  if (it.kind === 'weapon') spawnLoot(ammoFor(it.id), s.x + 0.8, s.y, s.z + 0.3, false);
}

// =====================================================================
// POI banner & map markers
// =====================================================================
let poiNow = null, poiAcc = 0;
function checkPOIBanner() {
  poiAcc += 1 / 60; if (poiAcc < 0.3) return; poiAcc = 0;
  const p = inPOI(player.pos.x, player.pos.z, 4);
  const h = terrainH(player.pos.x, player.pos.z);
  const name = p ? p.name : (h < 1.6 && h > -0.5 ? BIOME_NAMES.beach : BIOME_NAMES[biomeAt(player.pos.x, player.pos.z)]);
  if (name !== poiNow) {
    const named = !!p; poiNow = name;
    const el = document.getElementById('poiBanner');
    el.innerHTML = named ? `<small>VOUS ENTREZ DANS</small>${name.toUpperCase()}` : `<small>ZONE</small>${name.toUpperCase()}`;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); el.classList.toggle('minor', !named);
  }
}
const marker = { on: false, pos: new THREE.Vector3(), mesh: null };
{
  const g = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 120, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  beam.position.y = 60; g.add(beam);
  const dia = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), new THREE.MeshBasicMaterial({ color: 0xffd23f })); dia.position.y = 2; g.add(dia);
  g.visible = false; scene.add(g); marker.mesh = g; marker.dia = dia;
}
function setMarker(x, z) {
  if (marker.on && Math.hypot(marker.pos.x - x, marker.pos.z - z) < 4) { marker.on = false; marker.mesh.visible = false; sfx('click', 0.5); return; }
  marker.on = true; marker.pos.set(x, terrainH(x, z), z); marker.mesh.position.copy(marker.pos); marker.mesh.visible = true; sfx('edit', 0.6);
}
// PING : la touche marqueur vise d'abord un ennemi près du réticule (rouge,
// suivi en direct, tes coéquipiers IA l'engagent), puis un objet/coffre
// (bleu, ils vont le chercher) ; sinon elle pose le marqueur de lieu (jaune).
const ping = { on: false, kind: '', pos: new THREE.Vector3(), target: null, t: 0, label: '' };
function mateGoal() { return ping.on && ping.kind === 'loot' ? ping.pos : marker.on ? marker.pos : null; }
function pingAhead() {
  const d = _v2; camera.getWorldDirection(d);
  let best = null, bestCos = Math.cos(0.07);
  for (const c of chars) {
    if (c.isPlayer || !c.alive || c.team === player.team || c.mode === 'bus' || c.mode === 'drive') continue;
    const dx = c.pos.x - camera.position.x, dy = c.pos.y + 1 - camera.position.y, dz = c.pos.z - camera.position.z, dist = Math.hypot(dx, dy, dz);
    if (dist > 250) continue;
    const cos = (dx * d.x + dy * d.y + dz * d.z) / dist;
    if (cos > bestCos && canSee(player, c)) { bestCos = cos; best = c; }
  }
  if (best) { setPing('enemy', best.pos, best, best.boss ? best.name.toUpperCase() : best.hench ? 'Ombre' : 'Ennemi'); return; }
  const hit = castRay(camera.position, d, 700, player);
  const pt = hit ? hit.point : _v1.copy(camera.position).addScaledVector(d, 300);
  let lb = null, ld = 3;
  for (const L of loot) { if (!L.alive || L.item.kind === 'ammo' || L.item.kind === 'mats') continue; const dd = L.pos.distanceTo(pt); if (dd < ld) { ld = dd; lb = { pos: L.pos, label: L.item.kind === 'weapon' ? WEAPONS[L.item.id].name : L.item.kind === 'consum' ? CONSUM[L.item.id].name : 'Objet', css: L.item.kind === 'weapon' ? RAR[L.item.rarity].css : '' }; } }
  for (const c of chests) { if (c.opened) continue; const dd = Math.hypot(c.x - pt.x, c.y - pt.y, c.z - pt.z); if (dd < ld) { ld = dd; lb = { pos: _v3.set(c.x, c.y, c.z), label: 'Coffre' }; } }
  for (const c of drops) { if (!c.landed || c.opened) continue; const dd = Math.hypot(c.x - pt.x, c.y - pt.y, c.z - pt.z); if (dd < ld + 1) { ld = dd; lb = { pos: _v3.set(c.x, c.y, c.z), label: 'Largage' }; } }
  if (lb) { setPing('loot', lb.pos, null, lb.label, lb.css); return; }
  setMarker(pt.x, pt.z);
  if (marker.on) pingVoice('On se retrouve là-bas');
}
function setPing(kind, pos, target, label, css) {
  if (ping.on && ping.kind === kind && (target ? ping.target === target : ping.pos.distanceTo(pos) < 1.5)) { clearPing(); sfx('click', 0.5); return; }
  ping.on = true; ping.kind = kind; ping.pos.copy(pos); ping.target = target; ping.t = kind === 'enemy' ? 8 : 25; ping.label = label;
  const el = document.getElementById('pingLbl'); el.className = 'p-' + kind; el.style.setProperty('--pc', css || '');
  sfx(kind === 'enemy' ? 'shieldhit' : 'edit', 0.6);
  pingVoice(kind === 'enemy' ? `${label} repéré !` : `${label} ici`);
}
function clearPing() { ping.on = false; ping.target = null; document.getElementById('pingLbl').style.display = 'none'; }
function pingVoice(txt) { if (mates.some((x) => x.alive && !x.downed)) addKillFeedText(`<b>${player.name}</b> <span class="w">· ${txt}</span>`); }
function updatePing(dt) {
  const el = document.getElementById('pingLbl');
  if (!ping.on || !player) { el.style.display = 'none'; return; }
  ping.t -= dt;
  if (ping.kind === 'enemy') { if (!ping.target.alive) { clearPing(); return; } ping.pos.copy(ping.target.pos); }
  if (ping.t <= 0) { clearPing(); return; }
  _v1.copy(ping.pos).setY(ping.pos.y + (ping.kind === 'enemy' ? 2.4 : 1.4)).project(camera);
  if (_v1.z > 1) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  el.style.left = clamp((_v1.x + 1) / 2 * window.innerWidth, 24, window.innerWidth - 24) + 'px';
  el.style.top = clamp((1 - _v1.y) / 2 * window.innerHeight, 24, window.innerHeight - 24) + 'px';
  el.style.opacity = Math.min(1, ping.t);
  el.textContent = `${ping.label} · ${Math.round(ping.pos.distanceTo(player.pos))} m`;
}
function placeMarkerAhead() {
  if (player && player.alive && player.mode === 'ground') { pingAhead(); return; }
  const d = _v2; camera.getWorldDirection(d);
  const hit = castRay(camera.position, d, 700, player);
  const pt = hit ? hit.point : _v1.copy(camera.position).addScaledVector(d, 300);
  setMarker(pt.x, pt.z);
}
function updateMarker(dt) {
  const el = document.getElementById('markerLbl');
  if (!marker.on || !player) { el.style.display = 'none'; return; }
  marker.dia.rotation.y += dt * 2; marker.dia.position.y = 2 + Math.sin(gameT * 3) * 0.3;
  _v1.copy(marker.pos).setY(marker.pos.y + 3).project(camera);
  if (_v1.z > 1) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  el.style.left = clamp((_v1.x + 1) / 2 * window.innerWidth, 20, window.innerWidth - 20) + 'px';
  el.style.top = clamp((1 - _v1.y) / 2 * window.innerHeight, 20, window.innerHeight - 20) + 'px';
  el.textContent = Math.round(Math.hypot(marker.pos.x - player.pos.x, marker.pos.z - player.pos.z)) + ' m';
}

// =====================================================================
// Game start
// =====================================================================
const mates = [];
function warmupShaders() {
  // compile every material once (gliders, skins...) so the first jumps do not stutter
  const vis = [];
  for (const c of chars) { vis.push([c.mesh, c.mesh.visible], [c.parts.glider, c.parts.glider.visible]); c.mesh.visible = true; c.parts.glider.visible = true; }
  impIM.count = 1; dummy.position.set(0, -50, 0); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); impIM.setMatrixAt(0, dummy.matrix); impIM.setColorAt(0, _c.set(0xffffff));
  flora.warm(); grass.warm(); fx.warm();
  try { outline.compile(scene, camera); } catch (e) {}
  for (const [o, v] of vis) o.visible = v;
  impIM.count = 0;
}
function startGame() {
  document.getElementById('hud').classList.remove('hidden');
  state = 'playing'; gameT = 0;
  top1Pending = false; victoryCam = false; // reset de la séquence TOP 1
  player = new Char(LOAD.name || 'Joueur', true, LOAD);
  player.team = 0;
  player.keycards = {};
  player.mats.wood = 60;
  const used = new Set();
  const allNames = BOT_NAMES.concat(BOT_NAMES_X);
  for (let i = 0; i < BOT_COUNT; i++) {
    let nm = pick(allNames), k = 0; while (used.has(nm) && k++ < 40) nm = pick(allNames); if (used.has(nm)) nm = pick(allNames) + randi(2, 99); used.add(nm);
    if (Math.floor((i + 1) / TEAM_SIZE) === 0 && LOAD.mateNames && LOAD.mateNames[i]) { nm = String(LOAD.mateNames[i]).slice(0, 16); used.add(nm); }
    const b = new Char(nm, false, randomLoadout());
    // teams: first (TEAM_SIZE-1) bots are the player's squad mates
    b.team = Math.floor((i + 1) / TEAM_SIZE);
    b.mate = b.team === 0;
    b.jumpAt = rand(0.08, 0.92); b.think = rand(0.5); b.buildCd = 0; b.react = 0; b.strafe = 1; b.strafeT = 0; b.burst = 0; b.stuckT = 0; b.stuckN = 0; b.lastP = new THREE.Vector3(); b.lostT = 0;
    b.skill = rand(0.45, 0.85) * (b.mate ? 1.1 : 1); b.heals = randi(0, 2); b.mats.wood = randi(60, 200); if (R() < 0.4) b.mats.stone = randi(30, 120);
    b.lootDelay = rand(3, 9); b.armed = false; b.deployH = rand(22, 75); b.diveK = rand(0.3, 1); b.lodAcc = 0; b.lodPhase = i % 4;
    bots.push(b);
    if (b.mate) mates.push(b);
  }
  // ombres & boss des POI espions (hors compteur de joueurs) : ils spawnent
  // sur les points de leur circuit de patrouille fixe (jamais dans un mur)
  for (const p of POIS) {
    if (!p.spy) continue;
    const cfg = SPY_STAFF[p.key];
    const route = spyPatrol(p);
    // point d'appui : le pont du Yacht ou la plateforme de La Plateforme, sinon le terrain
    let sy, wpBox = null;
    if (p.key === 'yacht') { sy = 2.4 + 1.5; wpBox = { x: p.x - 4, z: p.z, hx: 3, hz: 1 }; }
    else if (p.key === 'rig') { sy = RIG_DT + 0.1; wpBox = { x: p.x, z: p.z, hx: 8, hz: 6 }; } // TNTina patrouille le pont
    // La Grotte : Brutus et ses ombres gardent la caverne souterraine
    else if (p.key === 'grotto') { sy = GROTTO.floor1 + 3.6 + 0.1; wpBox = { x: GROTTO.cavernX, z: GROTTO.cavernZ, hx: 10, hz: 10 }; }
    // L'Agence : le boss garde le hall du rez-de-chaussée (le coffre-fort est en sous-sol)
    else if (p.key === 'agency') { sy = p.h + 0.15; wpBox = { x: p.x, z: p.z, hx: 10 * AGENCY_K, hz: 7 * AGENCY_K }; }
    else sy = null; // terrain : hauteur calculée au point de spawn
    const spawnAt = (w) => {
      if (sy !== null && sy !== undefined) return sy;
      return Math.max(terrainH(w.x, w.z), 2.4) + 0.1;
    };
    const bossW = route ? route[0] : { x: p.x + rand(-6, 6), z: p.z + rand(-3, 3) };
    const boss = new Char(cfg.boss, false, { skin: cfg.skin, backpack: 'none', pickaxe: 'default', glider: 'default', emote: 'danse' });
    boss.hench = true; boss.boss = true; boss.bossPoi = p; boss.henchPoi = p; boss.wpBox = wpBox;
    boss.lodPhase = 0; boss.lodAcc = 0; // sinon les PNJ éloignés de la caméra ne pensent plus (NaN % 4)
    if (route) { boss.route = route; boss.routeIdx = 0; }
    boss.patrolId = `${p.key}-boss`; boss.patrolSpeed = 0.62;
    boss.pos.set(bossW.x, route && route.y ? route.y + 0.15 : spawnAt(bossW), bossW.z);
    boss.mode = 'ground'; boss.grounded = true; boss.mesh.visible = true;
    boss.hp = cfg.hp; boss.shield = cfg.shield; boss.heals = 3;
    boss.slots[1] = { kind: 'weapon', id: cfg.weapon, rarity: 5, mag: 0 }; boss.slots[1].mag = magOf(boss.slots[1]);
    boss.cur = 1; boss.armed = true; boss.ammo[WEAPONS[cfg.weapon].ammo] = 400;
    boss.mats.wood = 300;
    boss.skill = 1.05; boss.think = rand(0.5); boss.react = 0; boss.strafe = 1; boss.strafeT = 0; boss.burst = 0; boss.stuckT = 0; boss.stuckN = 0; boss.lastP = new THREE.Vector3(); boss.lostT = 0; boss.buildCd = 0; boss.alert = 0;
    addNameTag(boss, cfg.boss);
    for (let i = 0; i < cfg.hench; i++) {
      // les hommes de main portent les trois tenues de l'Ombre (agent, garde, officier)
      const h = new Char('Ombre', false, { skin: 'ombre', skinDef: SHADOW_OUTFITS[SHADOW_OUTFIT_IDS[i % SHADOW_OUTFIT_IDS.length]], backpack: 'none', pickaxe: 'default', glider: 'default', emote: 'danse' });
      h.hench = true; h.henchPoi = p; h.bossRef = boss; h.wpBox = wpBox;
      h.lodPhase = i % 4; h.lodAcc = 0; // mise à jour des PNJ éloignés (comme les bots)
      // spawn sur le circuit (décalé pour ne pas s'empiler) : jamais dans un mur
      const ownRoute = spyPatrol(p, i + 1);
      // départ à un point différent de son circuit pour chaque Ombre (pas de marche au pas)
      const k0 = ownRoute ? (ownRoute.y ? randi(0, ownRoute.length - 1) : 1 % ownRoute.length) : 0;
      const w = ownRoute ? ownRoute[k0] : (() => { const bp = randomLandPoint(p.x, p.z, p.r * 0.8); return { x: bp.x, z: bp.z }; })();
      if (ownRoute) { h.route = ownRoute; h.routeIdx = k0; }
      h.patrolId = `${p.key}-ombre-${i + 1}`; h.patrolSpeed = 0.6 + ((i * 37) % 7) * 0.025;
      h.pos.set(w.x, ownRoute && ownRoute.y ? ownRoute.y + 0.15 : spawnAt(w), w.z);
      h.mode = 'ground'; h.grounded = true; h.mesh.visible = true;
      h.hp = 100; h.shield = 50; h.heals = 1;
      h.slots[1] = randWeaponItem(1); h.cur = 1; h.armed = true;
      h.ammo[WEAPONS[h.slots[1].id].ammo] = 200;
      h.mats.wood = 100;
      h.skill = 0.85; h.think = rand(0.5); h.react = 0; h.strafe = 1; h.strafeT = 0; h.burst = 0; h.stuckT = 0; h.stuckN = 0; h.lastP = new THREE.Vector3(); h.lostT = 0; h.buildCd = 0; h.alert = 0;
    }
  }
  // squads share their jump point and landing zone
  const teamPlan = new Map();
  // bus route (changes every match)
  const a = rand(Math.PI * 2), off = rand(-70, 70);
  const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
  const perp = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(off);
  bus.start.copy(dir).multiplyScalar(-WORLD_R - 20).add(perp).setY(240);
  bus.end.copy(dir).multiplyScalar(WORLD_R + 20).add(perp).setY(240);
  bus.dir.copy(dir); bus.t = 0; bus.active = true; bus.ended = false; bus.mesh.visible = true;
  bus.mesh.rotation.order = 'YXZ'; bus.mesh.rotation.y = Math.atan2(-dir.x, -dir.z); // le nez de l'hélico pointe dans le sens du vol
  camYaw = Math.atan2(-dir.x, -dir.z) - 0.6; camPitch = -0.35;
  for (const b of bots) {
    if (b.mate) { b.jumpAt = 2; continue; } // mates follow the player
    let plan = TEAM_SIZE > 1 ? teamPlan.get(b.team) : null;
    if (!plan) {
      const jumpAt = rand(0.08, 0.92);
      const tgt = R() < 0.65 ? (() => { const p = pick(POIS); return randomLandPoint(p.x, p.z, p.r); })() : randomLandPoint(bus.start.x + (bus.end.x - bus.start.x) * jumpAt, bus.start.z + (bus.end.z - bus.start.z) * jumpAt, 60);
      plan = { jumpAt, tgt }; teamPlan.set(b.team, plan);
    }
    b.jumpAt = plan.jumpAt + (TEAM_SIZE > 1 ? rand(0, 0.02) : 0);
    b.dropTarget = TEAM_SIZE > 1 ? randomLandPoint(plan.tgt.x, plan.tgt.z, 8) : plan.tgt;
  }
  document.getElementById('busHint').style.display = 'block';
  document.getElementById('busHint').innerHTML = IS_TOUCH ? 'Appuie sur <b>SAUT</b> pour sauter de l\'hélico' : `Appuie sur <kbd>${keyLabel(BIND.jump)}</kbd> pour sauter de l'hélico · <kbd>${keyLabel(BIND.map)}</kbd> carte`;
  showCenter('L\'HÉLICO DÉCOLLE', 'Choisis ton point d\'atterrissage', 3);
  const modeName = { 1: 'Solo', 2: 'Duo', 4: 'Escouade' }[TEAM_SIZE];
  setTimeout(() => showCenter(`${modeName.toUpperCase()} · ${PLAYER_TOTAL} JOUEURS`, 'Personne n\'a d\'arme : fonce vers le butin', 2.6), 3200);
  updateHotbar(); updateHUDStatic(); updateBuildBar(); buildTeamHUD();
  warmupShaders(); playMusic('bus');
  missions?.start();
  tryLock();
}
function aliveTeams() { const s = new Set(); for (const c of chars) if (c.alive && !c.hench) s.add(c.team); return s; }
function buildTeamHUD() {
  const el = document.getElementById('teamHud');
  if (!mates.length) { el.style.display = 'none'; return; }
  el.innerHTML = mates.map((m, i) => `<div class="tm" id="tm${i}"><span class="tm-n">${m.name}</span><div class="tm-bars"><i class="s"></i><i class="h"></i></div></div>`).join('');
}
function updateTeamHUD() {
  mates.forEach((m, i) => {
    const e = document.getElementById('tm' + i); if (!e) return;
    e.classList.toggle('dead', !m.alive); e.classList.toggle('down', !!m.downed);
    e.querySelector('.s').style.width = (m.alive ? m.shield : 0) + '%';
    e.querySelector('.h').style.width = (m.alive ? Math.max(0, m.downed ? m.downHp : m.hp) : 0) + '%';
  });
}
window.addEventListener('pointerdown', () => initAudio());
window.addEventListener('keydown', () => initAudio());

let matchOver = false; // vrai dès qu'un top 1 est décidé : la zone s'arrête, plus rien ne bouge sauf le perso
// ---- Séquence TOP 1 : ralenti de 1,4 s puis caméra de face + stats ----
let top1Pending = false, top1Until = 0; // ralenti cinématique, déclenché sur l'horloge réelle
let victoryCam = false, victoryYaw = 0; // caméra devant le perso pour l'écran TOP 1
function beginTop1() {
  if (state !== 'playing' || !player.alive || top1Pending) return; // une seule fois : une mort de coéquipier ne relance pas le chrono
  top1Pending = true;
  top1Until = performance.now() + 1400; // 1,4 seconde de ralenti (temps réel, indépendant du framerate)
  { const sp = document.getElementById('top1Splash'); sp.classList.remove('on'); void sp.offsetWidth; sp.classList.add('on'); sfx('streak', 0.7); setTimeout(() => sp.classList.remove('on'), 2600); }
}
function startVictory() {
  if (state !== 'playing' || !player.alive) return;
  state = 'victory'; wonMatch = true; matchOver = true;
  if (player.downed) reviveChar(player, null); // victoire obtenue à terre : on se relève pour l'écran TOP 1
  // la caméra passe devant le perso : on le voit de face pendant les stats
  victoryCam = true; victoryYaw = camYaw;
  // stoppe l'emote (elle ferait tourner le dos du perso à la caméra) et ferme les menus ouverts
  if (player.emoting) player.emoting = null;
  if (paused) { paused = false; document.getElementById('pause').classList.add('hidden'); }
  if (settingsOpen) { settingsOpen = false; $('gameSettings').classList.add('hidden'); }
  mouse.l = mouse.r = false; setBuildModeOff(); cancelEdit(); player.using = null;
  if (player.mode !== 'ground') { player.mode = 'ground'; player.parts.glider.visible = false; }
  finalizeXP();
  document.getElementById('hud').classList.remove('hidden');
  document.getElementById('bigmap').classList.add('hidden');
  startConfetti();
  sfx('victory', 0.9); playMusic('victory');
  // danse de la victoire : l'emote équipée, face à la caméra, après le ralenti
  setTimeout(() => { if (victoryCam && player.alive) { player.emoting = { id: LOAD.emote || 'danse', t: 0 }; player.emoteYaw = camYaw; } }, 900);
  endGame(true); // les stats s'affichent directement, avec TOP 1 en gros
}
function endGame(won) {
  if (state === 'over') return;
  matchOver = true; // la partie est finie : le monde se fige
  state = 'over';
  if (lockApi) lockApi.unlock(); // libère la souris pour cliquer sur les boutons
  document.getElementById('victoryQuit').classList.add('hidden');
  document.getElementById('victory').classList.add('hidden');
  document.getElementById('spectate').style.display = 'none';
  document.getElementById('endXp').textContent = `+${Math.round(matchXP)} XP gagnés cette partie` + (missions && missions.done ? ` · ${missions.done} mission${missions.done > 1 ? 's' : ''} réussie${missions.done > 1 ? 's' : ''}` : '');
  missions?.stop();
  mouse.l = mouse.r = false; buildMode = false;
  const es = document.getElementById('endscreen');
  es.classList.remove('hidden'); es.classList.toggle('lose', !won); es.classList.toggle('win', won);
  document.getElementById('endPlace').textContent = won ? 'TOP 1' : '#' + placement;
  document.getElementById('endTitle').textContent = won ? 'VICTOIRE ROYALE' : 'ÉLIMINÉ';
  document.getElementById('endSub').textContent = won ? "Tu es le dernier survivant de l'île. Bien joué" + (LOAD.name ? ', ' + LOAD.name : '') + "." : `Éliminé par ${elimBy}`;
  const m = Math.floor(gameT / 60), s = Math.floor(gameT % 60);
  const nTeams = Math.ceil(PLAYER_TOTAL / TEAM_SIZE);
  document.getElementById('endStats').innerHTML = `<div><b>${player.kills}</b>Éliminations</div><div><b>${m}:${String(s).padStart(2, '0')}</b>Temps survécu</div><div><b>${won ? 1 : placement}/${nTeams}</b>Classement</div><div><b>${Math.round(stats.damage)}</b>Dégâts</div>`;
  const top = chars.filter((c) => !c.hench).slice().sort((a, b) => b.kills - a.kills || (b.alive - a.alive)).slice(0, 8);
  document.getElementById('endBoard').innerHTML = `<div class="lb-h">MEILLEURS ÉLIMINATEURS</div>` + top.map((c, i) => `<div class="lb ${c.isPlayer ? 'me' : c.team === 0 ? 'mate' : ''}"><span>${i + 1}</span><b>${c.name}</b><em>${c.alive ? 'en vie' : 'éliminé'}</em><i>${c.kills} élim.</i></div>`).join('');
  const xl = Object.entries(xpLog).sort((a, b) => b[1] - a[1]).slice(0, 6);
  document.getElementById('endXpList').innerHTML = xl.map(([k, v]) => `<div><span>${k}</span><b>+${Math.round(v)}</b></div>`).join('');
  if (won) playMusic('victory');
  document.getElementById('hud').classList.add('hidden');
}

// =====================================================================
// Interaction / pickup
// =====================================================================
function itemLabel(it) {
  if (it.kind === 'weapon') return `<span class="rar" style="color:${RAR[it.rarity].css}">${WEAPONS[it.id].name}</span> <span style="opacity:.75">${RAR[it.rarity].name}</span>`;
  if (it.kind === 'keycard') return `<span class="rar" style="color:#ffd23f">Carte d'accès</span> <span style="opacity:.75">${(POIS.find((p) => p.key === it.poi) || {}).name || ''}</span>`;
  if (it.kind === 'consum') return `${CONSUM[it.id].name} ×${it.count}`;
  if (it.kind === 'ammo') return `${AMMO_NAMES[it.type]} ×${it.amount}`;
  return `${it.mat} ×${it.amount}`;
}
function weaponCard(it) {
  if (it.kind !== 'weapon') return '';
  const W = WEAPONS[it.id], RR = RAR[it.rarity];
  const dmg = Math.round(W.dmg * RR.mult * (W.pellets || 1));
  const cur = player.slots.find((x) => x && x.kind === 'weapon' && x.id === it.id);
  const cmp = cur && cur !== it ? (it.rarity > cur.rarity ? ' <b class="up">▲</b>' : it.rarity < cur.rarity ? ' <b class="dn">▼</b>' : '') : '';
  return `<div class="wcard" style="border-color:${RR.css}"><span>Dégâts <b>${dmg}</b>${cmp}</span><span>Cadence <b>${W.rate}</b></span><span>Chargeur <b>${magOf(it)}</b></span><span>Recharge <b>${(W.reload * RR.reload).toFixed(1)} s</b></span></div>`;
}
function nearestInteract() {
  let best = null, bd = 2.6;
  // un coéquipier à terre passe avant tout le reste
  for (const c of chars) {
    if (c === player || !c.alive || !c.downed || c.team !== player.team) continue;
    const d = Math.hypot(c.pos.x - player.pos.x, c.pos.z - player.pos.z) + Math.abs(c.pos.y - player.pos.y) * 0.5;
    if (d < 2.6 && d < bd) { bd = d; best = { type: 'revive', c }; }
  }
  if (best) return best;
  for (const L of loot) {
    if (!L.alive || L.item.kind === 'ammo' || L.item.kind === 'mats') continue;
    const d = Math.hypot(L.pos.x - player.pos.x, L.pos.z - player.pos.z) + Math.abs(L.pos.y - player.pos.y) * 0.5;
    if (d < bd) { bd = d; best = { type: 'loot', L }; }
  }
  for (const c of chests) { if (c.opened) continue; const d = Math.hypot(c.x - player.pos.x, c.z - player.pos.z) + Math.abs(c.y - player.pos.y) * 0.5; if (d < bd + 0.3) { bd = d; best = { type: 'chest', c }; } }
  for (const c of drops) { if (!c.landed || c.opened) continue; const d = Math.hypot(c.x - player.pos.x, c.z - player.pos.z) + Math.abs(c.y - player.pos.y) * 0.5; if (d < bd + 0.6) { bd = d; best = { type: 'drop', c }; } }
  for (const c of ammoBoxes) { if (c.opened) continue; const d = Math.hypot(c.x - player.pos.x, c.z - player.pos.z) + Math.abs(c.y - player.pos.y) * 0.5; if (d < bd) { bd = d; best = { type: 'ammo', c }; } }
  for (const v of vaults) { if (v.open) continue; const d = Math.hypot(v.x - player.pos.x, (v.z + 3.6) - player.pos.z) + Math.abs(v.y - player.pos.y) * 0.5; if (d < 3.2 && d < bd) { bd = d; best = { type: 'vault', v }; } }
  for (const b of booths) { const d = Math.hypot(b.x - player.pos.x, b.z - player.pos.z) + Math.abs(b.y - player.pos.y) * 0.5; if (d < 2.8 && d < bd) { bd = d; best = { type: 'booth', b }; } }
  for (const dr of doors) { if (dr.broken || matchOver) continue; const d = Math.hypot(dr.hx - player.pos.x, dr.hz - player.pos.z) + Math.abs(dr.ly - player.pos.y) * 0.5; if (d < 2.4 && d < bd) { bd = d; best = { type: 'door', dr }; } }
  best = play.nearest(player, best, bd);
  if (!best) for (const v of vehicles) { if (v.driver || v.destroyed) continue; const d = Math.hypot(v.pos.x - player.pos.x, v.pos.z - player.pos.z) + Math.abs(v.pos.y - player.pos.y) * 0.3; if (d < 3.6) { best = { type: 'vehicle', v }; break; } }
  return best;
}
function interact() {
  if (!player.alive || player.mode !== 'ground') return;
  if (player.downed) return;
  const t = nearestInteract(); if (!t) return;
  if (t.type === 'revive') { if (player.reviving === t.c) { t.c.reviveBy = null; t.c.reviveT = 0; player.reviving = null; } else { setBuildModeOff(); cancelEdit(); player.reviving = t.c; } return; }
  if (t.type === 'chest') openChest(t.c);
  else if (t.type === 'door') toggleDoor(t.dr);
  else if (t.type === 'vault') openVault(t.v);
  else if (t.type === 'booth') setDisguise(player, !player.disguise, false, t.b.outfit);
  else if (t.type === 'drop') openDrop(t.c);
  else if (t.type === 'bench' || t.type === 'board' || t.type === 'zip') play.use(t);
  else if (t.type === 'vehicle') enterVehicle(player, t.v);
  else if (t.type === 'ammo') { openAmmoBox(t.c); addXP('Caisse de munitions', 20); for (let i = 0; i < 2; i++) { const id = pick(['ar', 'smg', 'shotgun', 'sniper']); spawnLoot(ammoFor(id), t.c.x, t.c.y + 0.5, t.c.z); } }
  else pickupItem(player, t.L);
}
function openChest(c, by = player) {
  // les coffres intérieurs d'un coffre-fort restent scellés tant qu'il est verrouillé
  if (c.vault && c.vaultRef && !c.vaultRef.open) {
    if (by === player) { sfx('warn', 0.6); showCenter('COFFRE-FORT VERROUILLÉ', `Élimine le boss de ${c.vaultRef.poi.name} pour sa carte d'accès`, 2.2); }
    return;
  }
  c.opened = true; c.lid.rotation.x = -1.2; c.lid.position.z = 0.3; c.lid.position.y = 0.95; c.light.intensity = 0;
  if (by === player) { stats.chests++; addXP('Coffre ouvert', 80); sfx('chest', 0.7); } else sfxAt('chest', _v1.set(c.x, c.y, c.z), 0.8);
  const w = randWeaponItem(c.vault ? 3 : 1);
  spawnLoot(w, c.x, c.y + 0.8, c.z); spawnLoot(ammoFor(w.id), c.x, c.y + 0.8, c.z);
  spawnLoot(randConsum(), c.x, c.y + 0.8, c.z);
  spawnLoot({ kind: 'mats', mat: pick(MAT_ORDER), amount: 30 }, c.x, c.y + 0.8, c.z);
  fx.pickup(_v1.set(c.x, c.y + 0.4, c.z), 0xffd23f); fx.glow(c.x, c.y + 0.9, c.z, 2.4, 0xffc030, 1.6, 0.4);
  if (play.gold) { const w2 = randWeaponItem(1); spawnLoot(w2, c.x, c.y + 0.8, c.z); spawnLoot(ammoFor(w2.id), c.x, c.y + 0.8, c.z); }
  // butin bonus des coffres-forts
  if (c.vault) {
    const w2 = randWeaponItem(2);
    spawnLoot(w2, c.x + 0.8, c.y + 0.8, c.z + 0.4); spawnLoot(ammoFor(w2.id), c.x + 0.8, c.y + 0.8, c.z + 0.4);
    spawnLoot({ kind: 'consum', id: 'shieldL', count: 2 }, c.x - 0.8, c.y + 0.8, c.z + 0.4);
    spawnLoot({ kind: 'mats', mat: pick(MAT_ORDER), amount: 60 }, c.x, c.y + 0.8, c.z + 0.6);
  }
}
function openVault(v) {
  if (!(player.keycards && player.keycards[v.poi.key])) {
    sfx('warn', 0.6);
    showCenter('COFFRE-FORT VERROUILLÉ', `Élimine le boss de ${v.poi.name} pour sa carte d'accès`, 2.4);
    return;
  }
  v.open = true;
  if (v.door && v.door.alive) {
    removeCollider(v.door); v.door.alive = false;
    scene.remove(v.door.mesh); removeTarget(v.door.mesh);
    if (v.door.house) rebuildHouse(v.door.house);
  }
  burst(_v1.set(v.x, v.y + 2.2, v.z + 3), 0xffc400, 26, 6, 0.22, 0.5, 1);
  sfxAt('break', _v1, 1); sfx('chest', 0.9);
  addXP('Coffre-fort ouvert', 300);
  showCenter('COFFRE-FORT OUVERT', `Le butin de ${v.poi.name} est à toi`, 2.2);
}
// Déguisement d'Ombre (cabine téléphonique rouge)
// DÉGUISEMENT : une vraie tenue de l'Ombre (modèle complet, cf. SHADOW_OUTFITS)
// remplace le corps du joueur. Elle suit toutes les animations : chaque frame,
// les articulations du joueur sont recopiées sur celles de la tenue (syncDisguise).
// L'arme reste celle du joueur (sa main n'est pas masquée).
const DISGUISE_JOINTS = ['hipL', 'hipR', 'kneeL', 'kneeR', 'torso', 'head', 'shL', 'shR', 'elL', 'elR'];
function setBodyHidden(ch, hide) {
  if (hide) {
    const P = ch.parts, keep = new Set();
    for (const root of [P.hand, P.glider, ch.disguiseMesh]) if (root) root.traverse((o) => keep.add(o));
    ch.hiddenBody = [];
    ch.mesh.traverse((o) => { if (o.isMesh && o.visible && !keep.has(o) && o.material !== hitMatInvisible) { o.visible = false; ch.hiddenBody.push(o); } });
  } else if (ch.hiddenBody) { for (const o of ch.hiddenBody) o.visible = true; ch.hiddenBody = null; }
}
function syncDisguise(ch) {
  const D = ch.disguiseParts, P = ch.parts;
  if (!D) return;
  for (const k of DISGUISE_JOINTS) D[k].rotation.copy(P[k].rotation); // les animations ne font que tourner les articulations
}
function setDisguise(ch, on, broke, outfit) {
  if (!ch || !ch.isPlayer || ch.disguise === on) return;
  ch.disguise = on;
  // enfilant le costume, les hommes de main perdent ta trace
  if (on) { for (const c of chars) if (c.hench && c.target === ch) c.target = null; }
  if (on) {
    const id = SHADOW_OUTFITS[outfit] ? outfit : (ch.disguiseId || SHADOW_OUTFIT_IDS[0]);
    if (!ch.disguiseMesh || ch.disguiseId !== id) {
      if (ch.disguiseMesh) ch.mesh.remove(ch.disguiseMesh);
      const m = makeCharMeshCos({ skin: 'ombre', skinDef: SHADOW_OUTFITS[id], backpack: 'none', pickaxe: 'default', glider: 'default', emote: 'danse' });
      m.group.remove(m.glider);
      ch.disguiseMesh = m.group; ch.disguiseParts = m; ch.disguiseId = id;
      ch.mesh.add(m.group);
    }
    ch.disguiseMesh.visible = true;
    setBodyHidden(ch, true);
    syncDisguise(ch);
  } else {
    if (ch.disguiseMesh) ch.disguiseMesh.visible = false;
    setBodyHidden(ch, false);
  }
  const el = document.getElementById('disguiseTag');
  if (el) { el.classList.toggle('on', on); if (on) el.textContent = 'DÉGUISEMENT · ' + SHADOW_OUTFITS[ch.disguiseId].name.toUpperCase(); }
  if (broke && !on) { showCenter('DÉGUISEMENT ROMPU', 'Les hommes de main t\'ont repéré', 1.6); sfx('warn', 0.5); }
  else sfx('click', 0.5);
}
function addNameTag(ch, text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(10,12,18,.55)';
  g.fillRect(24, 6, 208, 50);
  g.strokeStyle = 'rgba(255,200,60,.9)'; g.lineWidth = 3; g.strokeRect(24, 6, 208, 50);
  g.font = '700 30px "Barlow Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffd23f'; g.fillText(String(text).toUpperCase(), 128, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true }));
  s.scale.set(2.4, 0.6, 1); s.position.y = 2.75;
  ch.mesh.add(s); ch.nameTag = s;
}
function pickupItem(ch, L) {
  const it = L.item;
  if (it.kind === 'keycard') {
    ch.keycards = ch.keycards || {};
    ch.keycards[it.poi] = true;
    removeLoot(L);
    if (ch.isPlayer) { sfx('pickup', 0.6); showCenter('CARTE D\'ACCÈS', 'Suis la ligne bleue sur la carte jusqu\'au coffre-fort', 3); }
    return;
  }
  if (it.kind === 'consum') {
    const ex = ch.slots.findIndex((s) => s && s.kind === 'consum' && s.id === it.id && s.count < CONSUM[it.id].stack);
    if (ex > 0) { const add = Math.min(it.count, CONSUM[it.id].stack - ch.slots[ex].count); ch.slots[ex].count += add; it.count -= add; if (it.count <= 0) removeLoot(L); if (ch.isPlayer) { sfx('pickup', 0.5); updateHotbar(); } return; }
  }
  let slot = ch.slots.findIndex((s, i) => i > 0 && !s);
  if (slot < 0) {
    if (ch.cur === 0) { if (ch.isPlayer) showCenter('', 'Inventaire plein : sélectionne un objet à remplacer', 1.5); return; }
    slot = ch.cur;
    const old = ch.slots[slot];
    spawnLoot(old, ch.pos.x, ch.pos.y + 0.3, ch.pos.z);
  }
  ch.slots[slot] = it; removeLoot(L);
  if (ch.isPlayer) {
    fx.pickup(L.pos, it.kind === 'weapon' ? RAR[it.rarity].color : 0x7fe0ff);
    sfx('pickup', 0.5); pickToast(it);
    if (it.kind === 'weapon' && (ch.cur === 0 || slot === ch.cur)) { ch.cur = slot; }
    ch.reloading = 0; updateHotbar();
  }
}
function autoPickups(ch) {
  for (const L of loot) {
    if (!L.alive || (L.item.kind !== 'ammo' && L.item.kind !== 'mats')) continue;
    // ramassage automatique élargi : il suffit d'être juste à côté (2,6 m, la portée du E),
    // même si l'objet vient d'être lâché et n'est pas encore posé
    if (Math.hypot(L.pos.x - ch.pos.x, L.pos.z - ch.pos.z) < 2.6 && Math.abs(L.pos.y - ch.pos.y) < 2.2) {
      if (L.item.kind === 'ammo') { ch.ammo[L.item.type] = Math.min(999, ch.ammo[L.item.type] + L.item.amount); if (ch.isPlayer) showCenter('', `+${L.item.amount} ${AMMO_NAMES[L.item.type]}`, 0.9); }
      else { ch.mats[L.item.mat] = Math.min(999, ch.mats[L.item.mat] + L.item.amount); if (ch.isPlayer) matGain(L.item.mat, L.item.amount, L.pos); }
      removeLoot(L); if (ch.isPlayer) sfx('pickup', 0.35);
    }
  }
}
function botPickGoal(b) {
  if (b.goalCd > gameT) return; b.goalCd = gameT + 1.2;
  if (b.lootGoal && b.lootGoal.valid()) return;
  b.lootGoal = null;
  const free = b.slots.filter((x, i) => i > 0 && !x).length;
  if (b.armed && (free < 3 || storm.stage === 'shrink')) return;
  let best = null, bd = b.armed ? 22 : 45;
  for (const c of chests) { if (c.opened || Math.abs(c.y - b.pos.y) > 5) continue; const d = Math.hypot(c.x - b.pos.x, c.z - b.pos.z); if (d < bd) { bd = d; best = { kind: 'chest', ref: c }; } }
  for (const L of loot) { if (!L.alive || L.item.kind !== 'weapon' || L.claimed && L.claimed !== b) continue; if (b.slots.some((x) => x && x.id === L.item.id)) continue; const d = Math.hypot(L.pos.x - b.pos.x, L.pos.z - b.pos.z); if (d < bd) { bd = d; best = { kind: 'loot', ref: L }; } }
  if (!best) return;
  const r = best.ref;
  if (best.kind === 'loot') r.claimed = b;
  best.pos = new THREE.Vector3(best.kind === 'chest' ? r.x : r.pos.x, 0, best.kind === 'chest' ? r.z : r.pos.z);
  best.valid = () => best.kind === 'chest' ? !r.opened : r.alive;
  b.lootGoal = best; b.wp = best.pos; b.wpKind = 'loot';
}
function botLoot(b, dt) {
  b.lootT = (b.lootT || 0) + dt;
  const g = b.lootGoal;
  if (g && g.valid()) {
    const r = g.ref, gx = g.kind === 'chest' ? r.x : r.pos.x, gz = g.kind === 'chest' ? r.z : r.pos.z, gy = g.kind === 'chest' ? r.y : r.pos.y;
    if (Math.hypot(gx - b.pos.x, gz - b.pos.z) < 1.9 && Math.abs(gy - b.pos.y) < 2.5) {
      if (g.kind === 'chest') { openChest(r, b); b.goalCd = gameT + 0.9; }
      else { pickupItem(b, r); if (!b.ammo[WEAPONS[r.item.id].ammo]) b.ammo[WEAPONS[r.item.id].ammo] = 60; }
      b.lootGoal = null;
    }
  }
  if (b.armed) return;
  const wi = b.slots.findIndex((x, i) => i > 0 && x && x.kind === 'weapon');
  if (wi > 0) { b.armed = true; b.cur = wi; return; }
  if (b.lootT < 24 + b.lootDelay) return;
  // fallback so that no bot stays unarmed forever
  b.armed = true;
  b.slots[1] = randWeaponItem(); if (R() < 0.6) { let w2 = randWeaponItem(); while (w2.id === b.slots[1].id) w2 = randWeaponItem(); b.slots[2] = w2; }
  if (R() < 0.5) b.slots[3] = randConsum();
  b.cur = 1; b.shield = R() < 0.5 ? randi(25, 75) : 0;
}

// =====================================================================
// Player update
// =====================================================================
let camDistNow = 2.9, fovNow = 72, shoulderNow = 0.78;
const camTarget = new THREE.Vector3();
function onFirePress() {
  if (!player || !player.alive) return;
  if (buildMode) tryPlace();
}
let placeCd = 0;
function tryPlace() {
  if (!ghostTarget || placeCd > 0) return;
  const t = ghostTarget;
  if (buildTooHigh(t.type, t.y)) { placeCd = 0.3; showCenter('', 'Hauteur maximale atteinte', 0.8); return; }
  if (placeBuild(player, t.type, t.cx, t.cz, t.y, t.d, player.matSel)) { placeCd = 0.06; stats.builds++; updateHUDStatic(); }
  else if (player.mats[player.matSel] < BUILD_COST) { placeCd = 0.3; showCenter('', 'Pas assez de matériaux', 0.8); }
}
const _wish = new THREE.Vector3(), _fwd = new THREE.Vector3(), _right = new THREE.Vector3(), _aimD = new THREE.Vector3(), _aimO = new THREE.Vector3();
function updatePlayer(dt) {
  const p = player;
  if (!p.alive) return;
  if (state !== 'playing' && state !== 'victory') { p.vel.x *= 0.8; p.vel.z *= 0.8; p.vel.y -= GRAV * dt; physics(p, dt); if (p.emoting) p.emoting.t += dt; return; }
  p.yaw = camYaw; p.pitch = camPitch;
  if (IS_TOUCH) touchAimAssist(dt);
  const fwd = _fwd.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
  const right = _right.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
  const wish = _wish.set(0, 0, 0);
  const blocked = bigmapOpen;
  if (!blocked) {
    if (down('forward')) wish.add(fwd); if (down('back')) wish.sub(fwd);
    if (down('right')) wish.add(right); if (down('left')) wish.sub(right);
  }
  if (wish.lengthSq() > 0) wish.normalize();
  // joystick analogique : la vitesse suit l'inclinaison du pouce (0 → 1)
  if (IS_TOUCH && touchJoy.on && !blocked) {
    wish.set(0, 0, 0).addScaledVector(fwd, -touchJoy.y).addScaledVector(right, touchJoy.x).multiplyScalar(touchJoy.mag);
  }
  if (p.mode === 'bus') return;
  if (p.mode === 'drive') { driveVehicle(p, dt); return; }
  if (p.climb) { p.ads = false; play.climbStep(p, dt); return; }
  if (p.zip) { p.ads = false; play.zipStep(p, dt); checkPOIBanner(); return; }
  if (p.mode === 'fall' || p.mode === 'glide') {
    airControl(p, wish, dt); physics(p, dt);
    if (p.grounded) { p.mode = 'ground'; p.manualFall = false; p.parts.glider.visible = false; p.landT = 0.5; p.cool = Math.max(p.cool, 0.3); p.vel.y = 0; sfx('land', 0.6); if (SND.drop) { SND.drop = false; setTimeout(() => { if (!SND.finalOn && state === 'playing') stopMusic(4); }, 5000); } FEEL.landDip = 0.35; FEEL.kickFov = 0; shake = Math.max(shake, 0.3); if (stepSound(p) === 'step_snow') { burst(_v1.set(p.pos.x, p.pos.y + 0.1, p.pos.z), 0xf4f8ff, 18, 4.2, 0.16, 0.5, 0.8); addFootprint(p); addFootprint(p); } const poi = inPOI(p.pos.x, p.pos.z, 10); showCenter(poi ? poi.name.toUpperCase() : '', 'Fouille les maisons et les coffres', 2.2); }
    return;
  }
  if (p.downed) { // à terre : on rampe, rien d'autre
    p.ads = false; p.sprint = false; p.crouch = false; p.using = null; ghostTarget = null;
    const sp = RUN * 0.28 * (p.inWater ? 0.7 : 1);
    p.vel.x = lerp(p.vel.x, wish.x * sp, Math.min(1, 10 * dt)); p.vel.z = lerp(p.vel.z, wish.z * sp, Math.min(1, 10 * dt));
    applyGravity(p, dt);
    physics(p, dt); checkPOIBanner(); return;
  }
  const W = weaponOf(p);
  if (p.equipT > 0) p.equipT = Math.max(0, p.equipT - dt);
  // réanimation en cours : on reste près du blessé ; tirer ou construire l'interrompt
  if (p.reviving) { if (mouse.l || buildMode || editing) { if (p.reviving.reviveBy === p) { p.reviving.reviveBy = null; p.reviving.reviveT = 0; } p.reviving = null; } else reviveStep(p, p.reviving, dt); }
  const rolling = p.rollT > 0 && !p.inWater;
  const ads = mouse.r && !buildMode && !editing && W && !W.melee && p.reloading <= 0 && p.equipT <= 0 && !rolling;
  p.ads = ads;
  if (p.emoting) { p.emoting.t += dt; if (wish.lengthSq() > 0 || mouse.l || down('jump') || buildMode) p.emoting = null; }
  const sliding = p.slideT > 0 && p.grounded && !p.inWater;
  if (p.slideT > 0) { p.slideT -= dt; if (!p.grounded && p.vel.y > 0) p.slideT = 0; }
  p.crouch = (!!p.crouchToggle || sliding) && p.grounded;
  p.sprint = !sliding && (down('sprint') || keys.ShiftRight) && !ads && !p.using && !p.crouch && wish.lengthSq() > 0 && !mouse.l;
  let speed = RUN * 0.88 * play.runK;
  if (p.sprint) speed = RUN * 1.18 * play.runK;
  if (p.crouch && !sliding) speed *= 0.5;
  if (ads) speed *= 0.6; if (p.using) speed *= 0.45; if (p.inWater) speed *= 0.55;
  if (p.wadeD) speed *= 1 - 0.42 * p.wadeD / SWIM_DEPTH; // l'eau freine les jambes quand on patauge
  // dans l'eau, l'élan se garde : on accélère et on freine plus lentement qu'au sol
  // en l'air, l'élan d'une glissade, d'un grappin ou d'une onde de choc se garde
  const acc = p.inWater ? 3.2 : p.grounded ? 14 - 6 * (p.wadeD || 0) : p.flyT > 0 ? 0.5 : Math.hypot(p.vel.x, p.vel.z) > speed * 1.06 ? 1.1 : 4;
  if (rolling) {
    const sp = RUN * (0.75 + 1.25 * p.rollT / DODGE_T);
    p.vel.x = p.rollDir.x * sp; p.vel.z = p.rollDir.z * sp;
  } else if (sliding) {
    // slight steering, speed decays over the slide; dust under the feet
    if (wish.lengthSq() > 0) { p.slideDir.lerp(_v1.set(wish.x, 0, wish.z).normalize(), Math.min(1, dt * 2.2)).normalize(); }
    // en descente, la glissade dure et accélère
    const dn = p.gcol ? 0 : clamp(terrainH(p.pos.x, p.pos.z) - terrainH(p.pos.x + p.slideDir.x, p.pos.z + p.slideDir.z), 0, 0.7);
    if (dn > 0.1) p.slideT = Math.min(0.95, p.slideT + dt * (0.7 + dn));
    const k = p.slideT / 0.95, sp = RUN * (1.05 + 0.85 * k + dn * 0.9);
    p.vel.x = p.slideDir.x * sp; p.vel.z = p.slideDir.z * sp;
    p.slideFx = (p.slideFx || 0) - dt; if (p.slideFx <= 0) { p.slideFx = 0.06; fx.dust(p.pos, 2, 0xd0be98, 0.45, -p.vel.x * 0.1, -p.vel.z * 0.1); }
  } else {
    p.vel.x = lerp(p.vel.x, wish.x * speed, Math.min(1, acc * dt));
    p.vel.z = lerp(p.vel.z, wish.z * speed, Math.min(1, acc * dt));
  }
  // saut : tenu, mémorisé 0,14 s avant l'atterrissage, et toléré 0,12 s après avoir quitté le sol (même en courant)
  p.coyote = p.grounded ? 0.12 : Math.max(0, (p.coyote || 0) - dt);
  p.jumpBuf = Math.max(0, (p.jumpBuf || 0) - dt);
  // plongeon : « s'accroupir » (F) dans l'eau fait couler, on remonte en le relâchant
  p.diving = p.inWater && !!p.crouchToggle;
  if ((down('jump') || p.jumpBuf > 0) && (p.grounded || p.coyote > 0) && p.vel.y <= 2 && !p.inWater && !blocked) { p.vel.y = JUMP_V * (sliding ? 1.08 : 1) * (1 - 0.3 * (p.wadeD || 0)); p.grounded = false; p.coyote = 0; p.jumpBuf = 0; p.crouchToggle = false; p.slideT = 0; }
  // petit bond de nage : sauter en surface fait sortir la tête de l'eau (grimper
  // sur la berge) — une seule impulsion par appui, pas de saut répété en
  // maintenant Espace (le bond ne se relance qu'en retombant, après le délai)
  p.swimHopCd = Math.max(0, (p.swimHopCd || 0) - dt);
  if (p.inWater && p.diving && (down('jump') || p.jumpBuf > 0) && !blocked) { p.crouchToggle = false; p.diving = false; p.jumpBuf = 0; p.swimHopCd = 0.4; } // SAUT en plongée : on remonte
  if (p.inWater && !p.diving && (down('jump') || p.jumpBuf > 0) && !blocked && p.swimHopCd <= 0 && p.vel.y < 0.8 && p.pos.y > (p.waterSurf || 0) - FLOAT_FEET - 0.3) { p.vel.y = 3.6; p.swimHopCd = 0.85; p.jumpBuf = 0; }
  // dans l'eau : poussée d'Archimède amortie, houle, plongée (voir applyGravity)
  applyGravity(p, dt);
  physics(p, dt);
  if (!p.grounded && down('jump') && !blocked && !buildMode && !editing && !rolling) play.tryClimb(p, wish);
  if (p.landV > 4) { camKick(Math.min(0.5, p.landV / 45)); if (p.landV > 9 && !p.inWater) fx.ringDust(p.pos, 10, 0xcdbb95, Math.min(5, p.landV * 0.2)); }
  if (p.landV > 26 && !p.noFall && play.gravK === 1 && !grottoPad(p)) { const d = (p.landV - 26) * 6; damageChar(p, d, null, false, 'chute'); }
  if (p.grounded) p.noFall = false;
  autoPickups(p);
  updateEdit();
  if (p.reviving) { ghostTarget = null; checkPOIBanner(); return; } // mains occupées
  // build or fire
  placeCd -= dt;
  if (editing) { ghostTarget = null; play.stopAim(); }
  else if (buildMode) {
    play.stopAim();
    ghostTarget = computeTarget(p, buildPiece, camPitch, buildRot);
    if (mouse.l) tryPlace();
  } else {
    ghostTarget = null;
    const it = p.item, thr = it && it.kind === 'consum' && CONSUM[it.id].throw;
    if (thr) play.throwInput(p, it, mouse.l && !blocked && !rolling, dt); else play.stopAim();
    if (thr) { /* lancer : géré ci-dessus */ }
    else if (it && it.kind === 'consum') {
      if (mouse.l && !p.using) {
        const C = CONSUM[it.id];
        const needed = C.hp ? p.hp < C.maxHp : p.shield < C.maxSh;
        if (needed) p.using = { item: it, t: 0, dur: C.dur };
        else if (!p.useWarnT || p.useWarnT < gameT) { showCenter('', C.hp ? 'Santé déjà au maximum' : 'Bouclier déjà au maximum', 1); p.useWarnT = gameT + 1.2; }
      }
    } else if (mouse.l && W && !blocked && p.equipT <= 0 && !rolling) {
      const d = _aimD; camera.getWorldDirection(d);
      if (W.melee) fire(p, _aimO.copy(camera.position), d, false);
      else {
        // aim ray from camera, then fire from the character's shoulder toward the aim point
        const o = _aimO.copy(camera.position).addScaledVector(d, camDistNow * 0.9 + 0.3);
        fire(p, o, d, ads);
      }
    }
  }
  // consumable use
  if (p.using) {
    p.using.t += dt;
    if (p.slots[p.cur] !== p.using.item) p.using = null;
    else if (p.using.t >= p.using.dur) {
      const it = p.using.item, C = CONSUM[it.id];
      if (C.hp) p.hp = Math.min(C.maxHp, p.hp + C.hp); else p.shield = Math.min(C.maxSh, p.shield + C.sh);
      it.count--; sfx('heal', 0.6);
      if (it.count <= 0) { p.slots[p.cur] = null; p.cur = 0; }
      p.using = null; updateHotbar();
    }
  }
  checkPOIBanner();
}

// =====================================================================
// Character common update
// =====================================================================
function updateChar(ch, dt) {
  if (!ch.alive) {
    if (ch.dieT > 0) { ch.dieT -= dt; ch.mesh.scale.setScalar(Math.max(0.01, ch.dieT / 0.6)); ch.mesh.rotation.x = (1 - ch.dieT / 0.6) * -1.4; if (ch.dieT <= 0) ch.mesh.visible = false; }
    return;
  }
  ch.cool -= dt; ch.bloom = Math.max(0, ch.bloom - dt * 0.08);
  updateDowned(ch, dt); if (!ch.alive) return;
  ch.waterAimT = Math.max(0, (ch.waterAimT || 0) - dt);
  if (ch.reloading > 0) { ch.reloading -= dt; if (ch.reloading <= 0) { ch.reloading = 0; finishReload(ch); } }
  // décroissance du coup de pioche : ~0,36 s pour laisser respirer les 4 temps
  // (armé → frappe → rebond d'impact → retour) sans ralentir le rythme de minage
  if (ch.swing > 0) ch.swing = Math.max(0, ch.swing - dt * 2.8);
  // particules vertes de soin pendant l'utilisation d'un bandage / d'une potion
  if (ch.using && ch.alive) { ch.healFxT = (ch.healFxT || 0) - dt; if (ch.healFxT <= 0) { ch.healFxT = 0.16; burst(_v1.set(ch.pos.x, ch.pos.y + 1.15, ch.pos.z), 0x5fe35f, 2, 1.4, 0.1, 0.55, 0.9); } }
  if (!ch.isPlayer) {
    if (ch.mode === 'bus') {
      if (bus.t / bus.dur >= ch.jumpAt) jumpFromBus(ch);
    } else if (ch.mode === 'fall' || ch.mode === 'glide') {
      if (ch.mate && player.alive) { if (!ch.dropTarget || ch.dropTarget === ch._dt0) ch.dropTarget = ch._dt0 = new THREE.Vector3(); ch.dropTarget.set(player.pos.x + (ch.team * 0 + mates.indexOf(ch) - 1) * 4, 0, player.pos.z + 3); if (player.mode === 'glide' && ch.mode === 'fall') deployGlider(ch); }
      if (!ch.dropTarget) ch.dropTarget = randomLandPoint(ch.pos.x, ch.pos.z, 20);
      const dx = ch.dropTarget.x - ch.pos.x, dz = ch.dropTarget.z - ch.pos.z, d = Math.hypot(dx, dz);
      const wish = _v1.set(d > 2 ? dx / d : 0, 0, d > 2 ? dz / d : 0);
      ch.yaw = Math.atan2(-dx, -dz);
      airControl(ch, wish, dt); physics(ch, dt);
      if (ch.grounded) { ch.mode = 'ground'; ch.parts.glider.visible = false; ch.landT = 0.5; ch.cool = Math.max(ch.cool || 0, 0.3); ch.wp = randomLandPoint(ch.pos.x, ch.pos.z, 25); }
    } else {
      if (!ch.hench && !ch.downed) botLoot(ch, dt);
      if (ch.hench) henchThink(ch, dt); else botThink(ch, dt);
      applyGravity(ch, dt);
      physics(ch, dt);
      if (ch.landV > 26 && play.gravK === 1 && !grottoPad(ch)) damageChar(ch, (ch.landV - 26) * 6, null, false, 'chute');
    }
  }
  updateMovers(ch, dt);
  // storm damage
  if (storm.phase >= 0 && ch.mode !== 'bus') {
    const out = !matchOver && Math.hypot(ch.pos.x - storm.cx, ch.pos.z - storm.cz) > storm.r;
    ch.inStorm = out;
    if (out) { ch.stormTick -= dt; if (ch.stormTick <= 0) { ch.stormTick = 1; if (ch.isPlayer) { sfx('storm', 0.5); hurtFlash = 0.3; } if (ch.downed) { ch.downHp -= storm.dmg * 2; if (ch.downHp <= 0) kill(ch, ch.downBy, 'tempête'); } else { ch.hp -= storm.dmg; if (ch.hp <= 0) { if (canGoDown(ch)) goDown(ch, null); else kill(ch, null, 'tempête'); } } } }
    else ch.stormTick = 0.5;
  }
  ch.refreshHeld();
  if (ch.mode === 'ground' && ch.grounded && !ch.inWater) {
    const hs = Math.hypot(ch.vel.x, ch.vel.z);
    if (hs > 3) { ch.stepT = (ch.stepT || 0) - dt * hs / 7; if (ch.stepT <= 0) { ch.stepT = 0.36; const ss = stepSound(ch); if (ch.isPlayer) sfx(ss, 0.16); else if (player && ch.camD2 < 900) sfxAt(ss, ch.pos, 0.6); if (ss === 'step_snow') snowStep(ch, hs); else if (hs > 7 && (ch.isPlayer || ch.camD2 < 900)) fx.dust(ch.pos, 1, ss === 'step_sand' ? 0xe0cf9c : ss === 'step_grass' ? 0xa8b078 : 0xc0b8a8, 0.3, -ch.vel.x * 0.08, -ch.vel.z * 0.08); } }
  } else if (ch.mode === 'ground' && ch.inWater) {
    waterFX(ch, dt);
  }
  // pataugeage : chaque pas soulève une gerbe et un anneau, plus fort dans l'eau profonde
  if (ch.mode === 'ground' && ch.wadeD > 0.05 && ch.grounded) {
    const hs = Math.hypot(ch.vel.x, ch.vel.z);
    if (hs > 1.2) { ch.wadeT = (ch.wadeT || 0) - dt * hs / 6; if (ch.wadeT <= 0) { ch.wadeT = 0.34; const k = ch.wadeD / SWIM_DEPTH; const y = ch.waterSurf || 0;
      if (ch.isPlayer) sfx('step_water', 0.18 + 0.2 * k); else if (ch.camD2 < 900) sfxAt('step_water', ch.pos, 0.5);
      if (ch.camD2 < 3600 || ch.isPlayer) { burst(_v1.set(ch.pos.x + ch.vel.x * 0.06, y + 0.05, ch.pos.z + ch.vel.z * 0.06), 0xe4f7ff, 3 + Math.round(5 * k), 1.8 + 2.4 * k, 0.11, 0.9, 0.45); ripple(ch.pos.x, ch.pos.z, 0.3 + 0.35 * k, 0.6); } } }
  }
  // en sortant de l'eau, on ruisselle quelques secondes (gouttes qui tombent du corps)
  if (ch.wasInWaterFX && !ch.inWater && ch.mode === 'ground') ch.dripT = 2.2;
  if (ch.dripT > 0) { ch.dripT -= dt; ch.dripFx = (ch.dripFx || 0) - dt;
    if (ch.dripFx <= 0 && (ch.isPlayer || ch.camD2 < 900)) { ch.dripFx = 0.09; burst(_v1.set(ch.pos.x + (MR() - 0.5) * 0.5, ch.pos.y + 0.5 + MR() * 1.1, ch.pos.z + (MR() - 0.5) * 0.5), 0xcfeeff, 1, 0.4, 0.06, 1.2, 0.5); } }
  // éclaboussure à l'entrée dans l'eau : plus la chute est rapide, plus le plouf est gros
  if (ch.inWater && !ch.wasInWaterFX && ch.mode === 'ground') {
    const k = Math.min(1, (ch.splashV || 1) / 14);
    if (ch.isPlayer || ch.camD2 < 6400) splashFX(ch.pos.x, ch.pos.z, k);
    if (k > 0.45 && (ch.isPlayer || ch.camD2 < 3600)) ch.plungeT = 1.0; // gros plongeon : traînée de bulles en s'enfonçant
    if (ch.isPlayer) sfx('splash', 0.4 + 0.6 * k); else if (ch.camD2 < 3600) sfxAt('splash', ch.pos, 0.8);
  }
  ch.wasInWaterFX = ch.inWater;
  animateChar(ch, dt);
  charOverlay(ch, dt);
  if (ch.disguise) syncDisguise(ch);
}
// Couche d'animation par-dessus la pose : sursaut quand on est touché, visage vivant
// (clignements, grimace, bouche ouverte en chute libre et pendant les emotes), rotor du planeur
function charOverlay(ch, dt) {
  const P = ch.parts; if (!P || !ch.mesh.visible) return;
  if (P.glider.visible && P.glider.userData.spin) P.glider.userData.spin.rotation.y += dt * 16;
  if (!(ch.isPlayer || ch.camD2 < 900)) return;
  // sursaut : buste qui part en arrière, tête qui encaisse, du côté opposé au tir
  const hk = ch.hurtT > 0 && ch.alive && !ch.downed && ch.mode === 'ground' && !ch.emoting ? ch.hurtT / 0.3 : 0;
  if (hk > 0) { const e = Math.sin(hk * Math.PI) ; P.torso.rotation.x -= 0.2 * e; P.head.rotation.x -= 0.25 * e; P.torso.rotation.z += (ch.hurtSide || 1) * 0.1 * e; P.shR.rotation.x -= 0.25 * e; P.shL.rotation.x -= 0.25 * e; }
  // clignements toutes les 2 à 5 s
  ch.blinkT = (ch.blinkT ?? 1 + MR() * 3) - dt;
  let blink = 0; if (ch.blinkT < 0.14) { blink = Math.sin(Math.max(0, ch.blinkT) / 0.14 * Math.PI); if (ch.blinkT <= 0) ch.blinkT = 2 + MR() * 3; }
  const happy = ch.emoting || (victoryCam && ch.isPlayer) ? 1 : 0;
  const open = ch.mode === 'fall' && ch.vel.y < -25 ? 0.9 : ch.emoting ? 0.35 + 0.35 * Math.abs(Math.sin((ch.emoting.t || 0) * 5)) : 0;
  animFace(P.head, { blink: ch.alive ? blink : 1, hurt: ch.alive ? hk : 0, open, happy });
}
// Effets de nage : sillage en V et écume aux mains (crawl), petits anneaux sur
// place, bulles qui remontent en plongée et après un grand plongeon.
function waterFX(ch, dt) {
  const near = ch.isPlayer || ch.camD2 < 3600;
  const hs = Math.hypot(ch.vel.x, ch.vel.z), y = ch.waterSurf || 0;
  const pose = ch.waterPose;
  ch.wfxT = (ch.wfxT || 0) - dt;
  if (pose === 'crawl') {
    // entrée de main dans l'eau à chaque demi-cycle de bras : petite gerbe + clapotis
    const st = ch.animT * (0.95 + 0.35 * Math.min(1, hs / 5)), sg = Math.sin(st) > 0;
    if (sg !== ch.strokeS) {
      ch.strokeS = sg;
      if (near) {
        const side = sg ? 1 : -1, fx = -Math.sin(ch.yaw), fz = -Math.cos(ch.yaw), rx = Math.cos(ch.yaw), rz = -Math.sin(ch.yaw);
        burst(_v1.set(ch.pos.x + fx * 0.9 + rx * 0.35 * side, y + 0.08, ch.pos.z + fz * 0.9 + rz * 0.35 * side), 0xeef9ff, 4, 1.8, 0.1, 1, 0.4);
        if (ch.isPlayer) sfx('step_water', 0.14); else if (ch.camD2 < 900) sfxAt('step_water', ch.pos, 0.35);
      }
    }
    // sillage : anneaux qui s'ouvrent derrière le nageur
    if (ch.wfxT <= 0 && near) { ch.wfxT = 0.24; ripple(ch.pos.x - ch.vel.x * 0.1, ch.pos.z - ch.vel.z * 0.1, 0.3 + hs * 0.035, 0.45); if (hs > 3) burst(_v1.set(ch.pos.x - ch.vel.x * 0.12, y + 0.05, ch.pos.z - ch.vel.z * 0.12), 0xf4fbff, 2, 1.0, 0.09, 0.9, 0.5); }
  } else if (pose === 'tread' || pose === 'aim') {
    if (ch.wfxT <= 0 && near) { ch.wfxT = 1.1 + MR() * 0.5; ripple(ch.pos.x, ch.pos.z, 0.32, 0.5); }
  } else if (pose === 'dive') {
    // bulles d'air : partent de la tête et remontent en oscillant
    if (ch.wfxT <= 0 && near) { ch.wfxT = 0.32 + MR() * 0.2; burst(_v1.set(ch.pos.x, ch.pos.y + 1.0, ch.pos.z), 0xd9f3ff, 2 + (MR() < 0.3 ? 2 : 0), 0.5, 0.07, -0.18, 1.6); }
  }
  if (ch.plungeT > 0) { ch.plungeT -= dt; if (near && MR() < 0.6) burst(_v1.set(ch.pos.x + (MR() - 0.5) * 0.6, ch.pos.y + 0.6 + MR(), ch.pos.z + (MR() - 0.5) * 0.6), 0xe6f8ff, 2, 0.9, 0.08, -0.25, 1.4); }
}
function stepSound(ch) {
  const c = ch.gcol;
  if (c) { const m = c.parent ? c.parent.mat : c.mat; return m === 'metal' ? 'step_metal' : m === 'stone' ? 'step_stone' : 'step_wood'; }
  const h = terrainH(ch.pos.x, ch.pos.z);
  if (h < 1.6) return 'step_sand';
  const b = biomeAt(ch.pos.x, ch.pos.z);
  return b === 'snow' ? 'step_snow' : b === 'desert' ? 'step_sand' : 'step_grass';
}
// =====================================================================
// PRISE EN MAIN DES ARMES : cinématique inverse des bras.
// La pose de l'arme est décidée dans le repère du personnage (position de la
// poignée, direction du canon) ; le bras droit se plie pour amener la paume sur
// la poignée pistolet, l'arme est orientée vers la cible, puis le bras gauche
// va chercher le garde-main. Les deux mains tiennent vraiment l'arme, quelle que
// soit l'inclinaison du buste (accroupi, pas, recul).
// =====================================================================
// grip : paume droite ; fore : main gauche (null = arme tenue à une main) — repère de l'arme
const HOLD = {
  ar:      { grip: [0, -0.15, 0.15], fore: [0, -0.07, -0.36] },
  smg:     { grip: [0, -0.13, 0.07], fore: [0, -0.1, -0.36] },
  shotgun: { grip: [0, -0.15, 0.16], fore: [0, -0.07, -0.3] },
  sniper:  { grip: [0, -0.14, 0.13], fore: [0, -0.07, -0.34] },
  drum:    { grip: [0, -0.15, 0.1],  fore: [0, -0.12, -0.4] },
  minigun: { grip: [0, -0.16, 0.18], fore: [0, 0.14, -0.08], low: 1 },
  scar:    { grip: [0, -0.15, 0.16], fore: [0, -0.05, -0.38] },
  heavyar: { grip: [0, -0.16, 0.15], fore: [0, -0.05, -0.36] },
  boombow: { grip: [0, -0.05, 0.09], fore: [0, -0.13, 0.1], bow: 1 },
  grapple: { grip: [0, -0.15, 0.1],  fore: null },
};
const HOLD_SCALE = 0.86; // armes un peu réduites en main : proportions plus justes face au bras
const _ik = {
  t: new THREE.Vector3(), w: new THREE.Vector3(), e: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(),
  q: new THREE.Quaternion(), q2: new THREE.Quaternion(), qi: new THREE.Quaternion(), m: new THREE.Matrix4(),
  g: new THREE.Vector3(), f: new THREE.Vector3(), d: new THREE.Vector3(), eu: new THREE.Euler(0, 0, 0, 'YXZ'), qg: new THREE.Quaternion(),
};
// Bras à deux segments : sh (épaule, enfant du buste), el (coude, plie autour de x),
// hand (paume). target et pole sont dans le repère du buste.
function armIK(sh, el, hand, target, pole) {
  const E = el.position, H = hand.position, I = _ik;
  const t = I.t.copy(target).sub(sh.position);
  const L1 = E.length(), L2 = H.length();
  const d = Math.min(t.length(), (L1 + L2) * 0.995);
  // |E + Rx(β)·H|² = L1² + L2² + 2(Ex·Hx + Ey·Hy·cosβ)  (Ez = Hz = 0)
  const c = clamp((d * d - L1 * L1 - L2 * L2 - 2 * E.x * H.x) / (2 * E.y * H.y), -1, 1);
  const beta = clamp(Math.acos(c), 0.04, 2.6);
  const cb = Math.cos(beta), sb = Math.sin(beta);
  const w = I.w.set(E.x + H.x, E.y + H.y * cb, E.z + H.y * sb).normalize();
  t.normalize();
  const q = I.q.setFromUnitVectors(w, t);
  // vrille autour de l'axe épaule→main : le coude se place du côté du « pôle »
  const e = I.e.copy(E).applyQuaternion(q);
  const ep = I.a.copy(e).addScaledVector(t, -e.dot(t)), pp = I.b.copy(pole).addScaledVector(t, -pole.dot(t));
  if (ep.lengthSq() > 1e-6 && pp.lengthSq() > 1e-6) {
    ep.normalize(); pp.normalize();
    const ang = Math.atan2(I.e.crossVectors(ep, pp).dot(t), ep.dot(pp));
    q.premultiply(I.q2.setFromAxisAngle(t, ang));
  }
  sh.quaternion.copy(q);
  el.rotation.set(beta, 0, 0);
}
const _poleR = new THREE.Vector3(0.75, -0.55, 0.35).normalize(), _poleL = new THREE.Vector3(-0.8, -0.5, 0.1).normalize();
const _hold = { q0: new THREE.Quaternion(), q1: new THREE.Quaternion(), g: new THREE.Vector3(), lt: new THREE.Vector3(), inv: new THREE.Matrix4(), v: new THREE.Vector3() };
// h : { g: [x,y,z] paume droite (repère perso), yaw, pitch, roll, fore: 0..1 poids main gauche, lt: cible main gauche alternative }
function solveHold(ch, h) {
  const P = ch.parts, held = ch.held, spec = HOLD[ch.item.id];
  if (!held || !spec) return;
  const T = P.torso, I = _ik;
  T.updateMatrix();
  const inv = _hold.inv.copy(T.matrix).invert();
  // bras droit : paume sur la poignée
  const g = _hold.g.set(h.g[0], h.g[1], h.g[2]).applyMatrix4(inv);
  armIK(P.shR, P.elR, P.hand, g, _poleR);
  // orientation de l'arme : direction voulue (repère perso) ramenée dans le repère de la main
  I.qg.setFromEuler(I.eu.set(h.pitch, h.yaw, h.roll));
  P.elR.updateMatrix(); P.hand.updateMatrix();
  const qh = I.qi.copy(T.quaternion).multiply(P.shR.quaternion).multiply(P.elR.quaternion).multiply(P.hand.quaternion);
  held.quaternion.copy(qh.invert()).multiply(I.qg);
  held.scale.setScalar(HOLD_SCALE);
  // la poignée (et non l'origine de l'arme) vient dans la paume
  held.position.set(-spec.grip[0], -spec.grip[1], -spec.grip[2]).multiplyScalar(HOLD_SCALE).applyQuaternion(held.quaternion);
  if (h.kick) held.position.add(I.d.set(0, 0, h.kick).applyQuaternion(held.quaternion));
  // bras gauche : garde-main (ou cible imposée : chargeur, ceinture…)
  if (!spec.fore && !h.lt) return;
  const k = h.fore ?? 1;
  if (k <= 0.001) return;
  const f = I.f;
  if (spec.fore) f.set(spec.fore[0] - spec.grip[0], spec.fore[1] - spec.grip[1], spec.fore[2] - spec.grip[2]).multiplyScalar(HOLD_SCALE).applyQuaternion(I.qg).add(_hold.v.set(h.g[0], h.g[1], h.g[2]));
  if (h.lt) f.lerp(_hold.lt.set(h.lt[0], h.lt[1], h.lt[2]), spec.fore ? h.ltK : 1);
  f.applyMatrix4(inv);
  if (k >= 0.999) { armIK(P.shL, P.elL, _palmL(P), f, _poleL); return; }
  // mélange avec la pose libre (balancier) : on interpole les quaternions
  const q0 = _hold.q0.copy(P.shL.quaternion), b0 = P.elL.rotation.x;
  armIK(P.shL, P.elL, _palmL(P), f, _poleL);
  P.shL.quaternion.slerpQuaternions(q0, _hold.q1.copy(P.shL.quaternion), k);
  P.elL.rotation.x = lerp(b0, P.elL.rotation.x, k);
}
// paume gauche : symétrique de la droite (le mannequin n'a de pivot « main » qu'à droite)
function _palmL(P) {
  if (P.palmL) return P.palmL;
  const o = new THREE.Object3D(); o.position.set(-P.hand.position.x, P.hand.position.y, P.hand.position.z); o.userData.palmL = true;
  P.palmL = o; return o; // pas ajouté à la scène : seule sa position sert au calcul
}

function animateChar(ch, dt) {
  const P = ch.parts, m = ch.mesh;
  // ordre yaw→pitch→roulis : l'inclinaison de chute/planeur se fait dans le
  // repère du personnage (plongeon devant lui), pas selon l'axe mondial X
  m.rotation.order = 'YXZ';
  // le recul de tir décroit toujours, même si le perso est invisible/loin
  ch.shotKick = Math.max(0, (ch.shotKick || 0) - dt * 6);
  // minigun : le faisceau de canons tourne pendant le tir et ralentit ensuite
  if (ch.held && ch.held.userData.spin) { ch.spinV = Math.max(ch.shotKick > 0.05 ? 34 : 0, (ch.spinV || 0) - dt * 22); ch.held.userData.spin.rotation.z += ch.spinV * dt; }
  // temps de dégagement d'arme des bots (celui du joueur est géré dans updatePlayerPhysics)
  if (!ch.isPlayer && ch.equipT > 0) ch.equipT = Math.max(0, ch.equipT - dt);
  if (ch.mode === 'bus' || ch.mode === 'drive') { m.visible = false; return; }
  if (!(ch.isPlayer && scopeOn)) m.visible = ch.isPlayer || ch.camD2 < FULL_D2;
  const sh = ch.isPlayer || ch.camD2 < SHADOW_D2;
  if (sh !== ch.shadowOn) { ch.shadowOn = sh; m.traverse((o) => { if (o.isMesh && o.material !== hitMatInvisible) o.castShadow = sh; }); }
  m.position.copy(ch.pos);
  m.rotation.set(0, ch.yaw, 0);
  if (!m.visible) return; // far: hitboxes follow the position, the pose is not animated
  const hs = Math.hypot(ch.vel.x, ch.vel.z);
  ch.animT += dt * (4 + hs * 1.3);
  // intensité du pas (0 = immobile) et allure (0 = marche, 1 = course) lissées :
  // départs et arrêts s'enchaînent sans à-coup
  const gk = 1 - Math.exp(-dt * 8);
  ch.ampS = lerp(ch.ampS || 0, ch.grounded ? Math.min(1, hs / 6) : 0, gk);
  ch.runS = lerp(ch.runS || 0, clamp((hs - 4.5) / 4, 0, 1), gk);
  const sw = Math.sin(ch.animT) * ch.ampS * 0.8;
  P.torso.rotation.set(0, 0, 0);
  // remet les hanches à zéro chaque frame : la pose chute libre écarte les
  // jambes (rotation.z) et elle ne doit pas fuiter sur les autres animations
  P.hipL.rotation.z = 0; P.hipR.rotation.z = 0;
  relaxJoints(P); // coudes et genoux : chaque pose ci-dessous fixe sa propre flexion
  if (ch.mode === 'fall') {
    // CHUTE LIBRE façon Fortnite : tête en avant, pieds un peu plus hauts,
    // plongeon plus vertical quand on fonce vers le bas. Mains vides : la pioche
    // reste au sac pendant tout le saut, elle ne sort qu'après la réception.
    P.hand.visible = false;
    const fast = Math.min(1, Math.max(0, (-ch.vel.y - 24) / 30));
    m.rotation.x = -1.95 - fast * 0.55;
    m.rotation.z = Math.sin(ch.animT * 0.6) * 0.06; // léger roulis au vent
    const flap = Math.sin(ch.animT * 2.4) * 0.1;
    // jambes jointes qui traînent derrière, bras écartés du corps ramenés en arrière
    P.hipL.rotation.x = 0.3 + flap * 0.3; P.hipR.rotation.x = 0.3 - flap * 0.3;
    P.kneeL.rotation.x = -0.45 - flap * 0.4; P.kneeR.rotation.x = -0.3 + flap * 0.4; // genoux souples dans le vent
    P.shL.rotation.set(-0.55 + flap * 0.25, 0, -0.9); P.shR.rotation.set(-0.55 - flap * 0.25, 0, 0.9);
    P.elL.rotation.set(0.35, 0, 0); P.elR.rotation.set(0.35, 0, 0);
    P.head.rotation.set(0.55, 0, 0); // regarde dans la direction du saut
    return;
  }
  if (ch.mode === 'glide') {
    // PARACHUTE : suspendu sous la toile, jambes ballantes, léger balancement.
    // Les mains sont accrochées aux poignées des sangles : les bras suivent les
    // poignées (ARM.grip) même quand la toile balance.
    P.hand.visible = false;
    m.rotation.x = 0;
    const swing = Math.sin(gameT * 1.3) * 0.07;
    m.rotation.z = swing;
    P.hipL.rotation.x = 0.45 + Math.sin(gameT * 1.8) * 0.08; P.hipR.rotation.x = 0.25 - Math.sin(gameT * 1.8) * 0.08;
    // jambes ballantes : les genoux pendent sous les cuisses relevées
    P.kneeL.rotation.x = -0.55 - Math.sin(gameT * 1.8 + 0.6) * 0.12; P.kneeR.rotation.x = -0.35 + Math.sin(gameT * 1.8 + 0.6) * 0.12;
    P.elL.rotation.set(0, 0, 0); P.elR.rotation.set(0, 0, 0); // bras tendus vers les poignées
    P.head.rotation.set(-0.25, 0, 0);
    // la toile ne pivote PAS indépendamment du corps : les poignées restent
    // exactement sous les mains pendant le balancement (le corps entier oscille)
    const up = Math.atan2(ARM.grip[0] - ARM.sh[0], ARM.sh[1] - ARM.grip[1]) - Math.atan2(ARM.reach[0], -ARM.reach[1]);
    P.shR.rotation.set(0, 0, up); P.shL.rotation.set(0, 0, -up);
    return;
  }
  // RÉCEPTION : genoux pliés et bras en équilibre juste après l'atterrissage.
  // La pioche reste au sac 0,3 s (attaques bloquées via ch.cool), puis elle
  // remonte en douceur (animation de dégagement) — elle ne saute pas à l'écran.
  if (ch.landT > 0 && !ch.inWater) {
    ch.landT -= dt;
    P.hand.visible = ch.landT <= 0.2;
    const k = Math.min(1, ch.landT / 0.5);
    // cuisses vers l'avant, genoux fléchis : les pieds restent au sol (0,24 m d'amorti)
    m.position.y -= 0.24 * k;
    P.torso.rotation.x = -0.3 * k;
    P.hipL.rotation.x = 0.85 * k; P.hipR.rotation.x = 0.85 * k;
    P.kneeL.rotation.x = -1.5 * k; P.kneeR.rotation.x = -1.5 * k;
    P.shR.rotation.set(0.5 * k, 0, 0.9 * k); P.shL.rotation.set(0.5 * k, 0, -0.9 * k);
    P.elR.rotation.set(0.5 * k, 0, 0); P.elL.rotation.set(0.5 * k, 0, 0);
    P.head.rotation.set(0, 0, 0);
    if (ch.landT <= 0.2 && ch.item && ch.item.kind === 'weapon' && ch.equipT <= 0) ch.equipT = ch.equipDur = 0.3;
    return;
  }
  m.rotation.x = 0;
  P.hand.visible = !ch.emoting;
  if (ch.emoting) {
    const y = poseEmote(P, ch.emoting.id, ch.emoting.t);
    m.position.y += y;
    if (ch.isPlayer) m.rotation.y = (state === 'victory' || victoryCam) && ch.emoting ? (ch.emoteYaw ?? (ch.emoteYaw = camYaw + Math.PI)) : camYaw + Math.PI;
    return;
  }
  P.head.rotation.set(0, 0, 0);
  // NAGE — quatre allures :
  //  • sur place (tread) : corps vertical, jambes en « batteur à œufs » (cercles
  //    alternés), mains qui godillent sous la surface ; le corps suit la houle ;
  //  • tir / visée : buste droit, arme hors de l'eau, jambes qui battent ;
  //  • crawl en surface : corps à plat, roulis des épaules, bras en moulinets,
  //    battements de jambes, tête qui tourne sur le côté pour respirer tous les
  //    deux mouvements ;
  //  • plongée : brasse sous l'eau (traction des bras, ramené, glisse, ciseau des
  //    jambes) ; le corps s'incline selon qu'on descend ou qu'on remonte.
  if (ch.inWater && ch.mode === 'ground') {
    const surf = ch.waterSurf || 0;
    const sunk = surf - FLOAT_FEET - ch.pos.y;           // > 0 : sous la ligne de flottaison
    const dive = !!ch.diving || sunk > 0.5;
    const moving = Math.min(1, hs / 5); // 0 = sur place, 1 = nage à fond
    const ranged = ch.item && ch.item.kind === 'weapon' && ch.item.id !== 'pickaxe';
    const aiming = ranged && ((ch.waterAimT || 0) > 0 || (ch.isPlayer && (mouse.l || mouse.r)));
    const tread = !dive && (hs < 0.7 || aiming);
    P.head.rotation.set(0, 0, 0);
    if (tread) {
      m.rotation.x = 0; m.rotation.z = 0;
      const t = ch.animT;
      // batteur à œufs : chaque jambe décrit un cercle, en opposition de phase
      const kL = t * 3.1, kR = kL + Math.PI;
      P.hipL.rotation.set(0.42 + Math.sin(kL) * 0.26, 0, 0.18 + Math.cos(kL) * 0.14);
      P.hipR.rotation.set(0.42 + Math.sin(kR) * 0.26, 0, -0.18 - Math.cos(kR) * 0.14);
      P.kneeL.rotation.x = -0.95 - Math.max(0, Math.cos(kL)) * 0.45;
      P.kneeR.rotation.x = -0.95 - Math.max(0, Math.cos(kR)) * 0.45;
      P.torso.rotation.set(0.04, Math.sin(t * 0.7) * 0.06, Math.sin(t * 1.3) * 0.03);
      P.hand.visible = !!aiming;
      if (aiming) {
        const pitch = ch.isPlayer ? ch.pitch * 0.8 : 0, kick = (ch.shotKick || 0) * 0.24;
        P.torso.rotation.set(0, 0, 0);
        P.shR.rotation.set(Math.PI / 2 + pitch - 0.55 + kick, 0, 0);
        P.elR.rotation.set(0.55 + kick * 0.4, 0, 0);
        P.shL.rotation.set(Math.PI / 2 + pitch - 0.55 + kick, 0, -0.55);
        P.elL.rotation.set(0.45, 0, 0);
        if (ch.held) { ch.held.rotation.set(0, 0, 0); ch.held.position.set(0, 0, kick * 0.25); }
      } else {
        // godille : bras écartés juste sous la surface, avant-bras qui balaient en huit
        const sc = Math.sin(t * 2.6), sc2 = Math.sin(t * 5.2) * 0.12;
        P.shL.rotation.set(0.55 + sc2, sc * 0.35, -0.95 - sc * 0.12);
        P.shR.rotation.set(0.55 - sc2, -sc * 0.35, 0.95 - sc * 0.12);
        P.elL.rotation.set(0.75 + sc * 0.25, 0, 0); P.elR.rotation.set(0.75 - sc * 0.25, 0, 0);
      }
      P.head.rotation.set(aiming && ch.isPlayer ? -ch.pitch * 0.2 : Math.sin(t * 0.9) * 0.05, aiming ? 0 : Math.sin(t * 0.37) * 0.25, 0);
      ch.waterPose = aiming ? 'aim' : 'tread';
      return;
    }
    ch.waterPose = dive ? 'dive' : 'crawl';
    P.hand.visible = false; // on nage : l'arme reste au dos, bras libres
    if (dive) {
      // inclinaison selon la vitesse verticale : tête en bas quand on descend,
      // relevée quand on remonte vers la surface
      const vy = clamp(ch.vel.y, -4, 4.6);
      m.rotation.x = -1.5 + vy * 0.14; m.rotation.z = 0;
      m.position.y += 0.6;
      // cycle de brasse : traction (0-0,35), ramené (0,35-0,55), glisse (0,55-1)
      const c = (ch.animT * (0.75 + 0.55 * Math.max(moving, Math.abs(vy) / 4))) % 1;
      let ax, az, el;
      if (c < 0.35) { const u = c / 0.35; ax = 2.95 - u * 1.55; az = 0.15 + Math.sin(u * Math.PI) * 0.95; el = 0.1 + u * 0.5; }
      else if (c < 0.55) { const u = (c - 0.35) / 0.2; ax = 1.4 + u * 0.6; az = 0.5 - u * 0.4; el = 0.6 + Math.sin(u * Math.PI) * 1.2; }
      else { const u = (c - 0.55) / 0.45; ax = 2.0 + Math.min(1, u * 2.5) * 0.95; az = 0.1 + Math.min(1, u * 2.5) * 0.05; el = 0.6 * Math.max(0, 1 - u * 3); }
      P.shL.rotation.set(ax, 0, -az); P.shR.rotation.set(ax, 0, az);
      P.elL.rotation.set(el, 0, 0); P.elR.rotation.set(el, 0, 0);
      // ciseau des jambes : pliées pendant le ramené, fouet vers l'arrière à la glisse
      const fold = c >= 0.35 && c < 0.6 ? Math.sin((c - 0.35) / 0.25 * Math.PI) : 0;
      P.hipL.rotation.set(-0.1 + fold * 0.55, 0, 0.12 + fold * 0.3); P.hipR.rotation.set(-0.1 + fold * 0.55, 0, -0.12 - fold * 0.3);
      P.kneeL.rotation.x = P.kneeR.rotation.x = -0.15 - fold * 1.5;
      P.torso.rotation.set(0.05, 0, 0);
      P.head.rotation.set(0.3, 0, 0);
      return;
    }
    // CRAWL : corps à plat (poitrine relevée), un peu plus « sur l'eau » à pleine vitesse
    m.rotation.x = -1.12 - moving * 0.12;
    m.position.y += 0.25 + Math.sin(ch.animT * 1.6) * 0.03;
    const st = ch.animT * (0.95 + 0.35 * moving);
    P.torso.rotation.set(0.1, 0, Math.sin(st) * 0.24 * (0.35 + moving));
    m.rotation.z = Math.sin(st) * 0.08 * moving;          // le corps roule entier avec les épaules
    const kick = 0.22 + 0.5 * moving;
    const kf = Math.sin(st * 3.0);                          // 6 battements par cycle de bras
    P.hipL.rotation.set(kf * kick, 0, 0.04); P.hipR.rotation.set(-kf * kick, 0, -0.04);
    P.kneeL.rotation.x = -0.2 - Math.max(0, kf) * 0.55 * kick;
    P.kneeR.rotation.x = -0.2 - Math.max(0, -kf) * 0.55 * kick;
    // bras : la main entre devant, tire sous le corps (coude haut), ressort à la hanche
    // et revient par-dessus l'eau coude plié
    const aL = Math.sin(st), aR = Math.sin(st + Math.PI);
    const sw = 0.75 + 1.05 * moving;
    P.shL.rotation.set(-0.35 + aL * sw, 0, -0.15 - Math.max(0, -Math.cos(st)) * 0.35);
    P.shR.rotation.set(-0.35 + aR * sw, 0, 0.15 + Math.max(0, Math.cos(st)) * 0.35);
    P.elL.rotation.x = 0.2 + Math.max(0, -aL) * 1.25 * (0.3 + moving);
    P.elR.rotation.x = 0.2 + Math.max(0, -aR) * 1.25 * (0.3 + moving);
    // respiration : la tête tourne sur le côté du bras qui ressort, un cycle sur deux
    const br = Math.pow(Math.max(0, Math.sin(st * 0.5)), 6);
    P.head.rotation.set(-0.5 + br * 0.15, br * 1.0, -Math.sin(st) * 0.06 - br * 0.3);
    return;
  }
  ch.waterPose = null;
  const amp = ch.ampS, run = ch.runS, ph = ch.animT, sp = Math.sin(ph);
  // bras : balancent à l'opposé des jambes (jambe gauche devant = bras droit devant),
  // avec un léger retard de phase ; les coudes pompent en course
  const ap = Math.sin(ph - 0.3), armA = lerp(0.5, 0.95, run) * amp;
  const elBase = 0.22 + lerp(0.12, 1.2, run) * amp, armOut = 0.07 + 0.06 * run;
  let lean = 0;
  if (!ch.grounded) { // saut : une jambe repliée devant, l'autre tendue derrière
    P.hipL.rotation.x = 0.6; P.kneeL.rotation.x = -1.2; P.hipR.rotation.x = -0.25; P.kneeR.rotation.x = -0.5;
    P.torso.rotation.x = -0.08;
  } else {
    // JAMBES : foulée plus ample en course, cuisses légèrement portées vers l'avant ;
    // le genou se plie fort quand la jambe repasse devant (talon sous la fesse en sprint)
    // et reste fléchi en appui pour amortir
    const hipA = lerp(0.5, 0.78, run) * amp, fwd = 0.1 * run * amp, cph = Math.cos(ph + 0.35), kA = lerp(0.95, 1.65, run);
    P.hipL.rotation.x = sp * hipA + fwd; P.hipR.rotation.x = -sp * hipA + fwd;
    P.kneeL.rotation.x = -(0.06 + amp * (0.14 + kA * Math.max(0, cph)));
    P.kneeR.rotation.x = -(0.06 + amp * (0.14 + kA * Math.max(0, -cph)));
    // CORPS : rebond deux fois par cycle (haut au croisement des jambes en marche,
    // bas à l'appui en course), buste penché vers l'avant selon l'allure, épaules en
    // contre-rotation des hanches, transfert du poids d'une jambe sur l'autre ;
    // respiration légère à l'arrêt
    const c2 = Math.cos(2 * ph);
    m.position.y += amp * (lerp(0.03, -0.045, run) * c2 + 0.02 * run);
    lean = -(0.05 + 0.2 * run) * amp;
    P.torso.rotation.set(lean + Math.sin(gameT * 1.8) * 0.012 * (1 - amp), sp * lerp(0.14, 0.2, run) * amp, sp * 0.04 * amp);
    // la tête compense : regard stable droit devant
    P.head.rotation.set(-lean * 0.8, -P.torso.rotation.y * 0.75, -P.torso.rotation.z * 0.8);
  }
  const it = ch.item;
  const aimP = ch.isPlayer ? ch.pitch * 0.8 : 0;
  let holdNow = null; // pose d'arme à résoudre en fin d'animation (après accroupi, glissade…)
  if (it && it.kind === 'weapon' && it.id === 'pickaxe') {
    // PIOCHE : portée le manche incliné vers l'avant et le haut, tête devant ; le coup part en diagonale
    // (de l'épaule droite, en haut, vers la hanche gauche, en bas) avec rotation du buste et fouetté du poignet.
    if (ch.swing > 0) ch.restPk = 0; // après un coup, la pioche reste un moment en garde
    const s = ch.swing;
    const eq = ch.equipT > 0 ? clamp(ch.equipT / (ch.equipDur || 0.3), 0, 1) : 0;
    let ang, roll, el, tilt, hroll = 0.5, twist = 0, lean = 0, dip = 0;
    if (s > 0) {
      // COUP DE PIOCHE en 4 temps : armé (anticipation), frappe (accélération
      // franche, ease-in cubique : la tête part lentement puis claque), impact
      // (le choc rebondit : petit recul du bras, du manche et du buste), retour
      // (ease-out avec léger dépassement façon ressort, puis pose détendue).
      const k = 1 - s;                        // 0 = début du coup, 1 = fin
      const wind = Math.min(1, k / 0.2);
      const windE = 1 - (1 - wind) * (1 - wind);           // ease-out : l'armé s'installe vite
      const hit = clamp((k - 0.15) / 0.28, 0, 1);
      const eh = hit * hit;                                // ease-in : la descente démarre tôt puis claque
      const imp = clamp((k - 0.43) / 0.14, 0, 1);
      const impE = Math.sin(imp * Math.PI);                // bosse courte : rebond d'impact
      const rec = clamp((k - 0.57) / 0.43, 0, 1);
      const recE = 1 - Math.pow(1 - rec, 3);               // ease-out : freinage en douceur
      const over = Math.sin(rec * Math.PI) * 0.09;         // léger dépassement avant la pose
      ang  = lerp(lerp(0.55, 2.7, windE), 0.16, eh); ang  = lerp(ang, 0.55, recE) + impE * 0.3 + over * 0.5;
      roll = lerp(lerp(0.12, 0.95, windE), -0.78, eh); roll = lerp(roll, 0.12, recE) - impE * 0.18;
      el   = lerp(lerp(0.4, 1.35, windE), 0.06, eh); el   = lerp(el, 0.4, recE) + impE * 0.55;
      tilt = lerp(lerp(2.0, 3.0, windE), 1.0, eh); tilt = lerp(tilt, 2.0, recE) + impE * 0.22 + over;
      hroll = lerp(lerp(0.5, 1.0, windE), 1.42, eh); hroll = lerp(hroll, 0.5, recE) + impE * 0.12;
      twist = lerp(lerp(0, 0.6, windE), -0.55, eh); twist = lerp(twist, 0, recE) + impE * 0.12;
      lean = -0.16 * eh + 0.16 * recE + 0.1 * impE;        // le buste plonge dans la frappe, se relève au rebond
      dip = 0.05 * Math.max(0, eh - recE);                 // petit tassement des jambes pendant le coup
    } else {
      // au repos la pioche se cale sur l'épaule (coude plié, manche vers l'arrière) ;
      // en marchant elle redescend devant, prête à frapper, et suit le pas
      const rest = (1 - Math.min(1, ch.ampS * 2.5)) * (ch.restPk = lerp(ch.restPk || 0, 1, 1 - Math.exp(-dt * 3)));
      const br = Math.sin(gameT * 1.6) * 0.03;
      ang = lerp(lerp(0.5 + sw * 0.3 + run * 0.25, 0.32 + br, rest), 2.3, eq); roll = lerp(0.12, 0.28, rest);
      el = lerp(0.45 + run * 0.35, 1.75, rest); tilt = lerp(2.0, 2.15, rest); hroll = lerp(0.5, 0.2, rest);
    }
    P.shR.rotation.set(ang - el * 0.4, 0, roll); P.elR.rotation.set(el, 0, 0);
    P.shL.rotation.set(-ap * armA, 0, -armOut); P.elL.rotation.set(elBase + Math.max(0, -ap) * 0.45 * amp, 0, 0);
    if (ch.held) ch.held.rotation.set(tilt, 0, hroll); // hroll : la tête de la pioche penche en diagonale
    if (twist) P.torso.rotation.y += twist;
    if (lean) P.torso.rotation.x += lean;
    if (dip) m.position.y -= dip;
  } else if (it && it.kind === 'weapon') {
    // ARMES À FEU : tenues à deux mains (voir solveHold). On décide ici la pose de
    // l'arme dans le repère du personnage ; les bras suivent par cinématique inverse.
    const spec = HOLD[it.id] || HOLD.ar;
    const H = ch.holdS || (ch.holdS = { g: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, fore: 1, lt: null, ltA: [0, 0, 0], ltK: 0, kick: 0 });
    let k = 0, rp = 0;
    if (ch.reloading > 0) { const tot = WEAPONS[it.id].reload * RAR[it.rarity].reload; rp = clamp(1 - ch.reloading / tot, 0, 1); k = Math.sin(rp * Math.PI); }
    const eqK = ch.equipT > 0 ? clamp(ch.equipT / (ch.equipDur || 0.3), 0, 1) : 0, eqE = eqK * eqK * (3 - 2 * eqK); // 1 = l'arme sort à peine
    const kick = ch.shotKick || 0;
    const a = ch.adsS = lerp(ch.adsS || 0, ch.isPlayer && ch.ads ? 1 : 0, 1 - Math.exp(-dt * 12)); // épaulé (visée)
    const spr = ch.sprint && k === 0 ? run : 0, low = spec.low ? 1 : 0;
    // position « prêt à tirer » : crosse calée sous l'aisselle, canon devant ; en visée la crosse monte à l'épaule
    let gx = lerp(0.15, 0.11, a), gy = lerp(1.37, 1.43, a) - low * 0.12, gz = lerp(-0.2, -0.14, a);
    let pitch = aimP, yaw = lerp(0.12, 0.05, a), roll = 0;
    // le pas fait vivre l'arme : petit roulis et balancement vertical
    gy += sw * 0.018 * (1 - a) + Math.sin(gameT * 1.7) * 0.004; yaw += sw * 0.035 * (1 - a); roll += sw * 0.04 * (1 - a);
    // l'arme pivote autour de l'épaule droite pour suivre la visée verticale
    { const dy = gy - 1.5, dz = gz - 0.05, c = Math.cos(aimP), s2 = Math.sin(aimP); gy = 1.5 + dy * c - dz * s2; gz = 0.05 + dy * s2 + dz * c; }
    // SPRINT : arme abaissée en travers du buste, canon vers le sol à gauche
    if (spr > 0) { gx = lerp(gx, 0.13, spr); gy = lerp(gy, 1.22, spr); gz = lerp(gz, -0.16, spr); pitch = lerp(pitch, -0.6, spr); yaw = lerp(yaw, 0.75, spr); roll = lerp(roll, 0.55, spr); }
    // RECHARGE : l'arme penche vers l'intérieur et descend un peu
    if (k > 0) { gy -= k * 0.06; gz += k * 0.04; roll += k * 0.75; pitch += k * 0.18; yaw += k * 0.12; }
    // DÉGAINÉ : l'arme part de la cuisse droite, canon vers le sol, et remonte
    if (eqE > 0) { gx = lerp(gx, 0.27, eqE); gy = lerp(gy, 1.02, eqE); gz = lerp(gz, -0.02, eqE); pitch = lerp(pitch, -1.25, eqE); roll = lerp(roll, 0.5, eqE); yaw = lerp(yaw, -0.1, eqE); }
    // RECUL : l'arme part en arrière et se relève, puis revient
    gz += kick * 0.07; pitch += kick * 0.14; gy += kick * 0.015;
    H.g[0] = gx; H.g[1] = gy; H.g[2] = gz; H.pitch = pitch; H.yaw = yaw; H.roll = roll; H.kick = 0;
    H.fore = 1 - eqE; H.lt = null; H.ltK = 0;
    // main gauche pendant la recharge : garde-main → chargeur → ceinture (nouveau chargeur) → chargeur → garde-main
    if (k > 0 && spec.fore) {
      const mx = gx - 0.02, my = gy - 0.2, mz = gz - 0.16, bx = -0.17, by = 1.02, bz = -0.02;
      let u = 0, w = 1;
      if (rp < 0.25) { w = rp / 0.25; } else if (rp < 0.5) u = (rp - 0.25) / 0.25; else if (rp < 0.75) u = 1 - (rp - 0.5) / 0.25; else w = 1 - (rp - 0.75) / 0.25;
      u = u * u * (3 - 2 * u);
      H.ltA[0] = lerp(mx, bx, u); H.ltA[1] = lerp(my, by, u); H.ltA[2] = lerp(mz, bz, u); H.lt = H.ltA; H.ltK = w;
    }
    // buste de profil (épaule gauche en avant) : la main gauche atteint le garde-main ;
    // la tête compense et regarde droit devant
    const twist = lerp(-0.6, -0.68, a) * (1 - spr * 0.55) * (1 - eqE * 0.6);
    P.torso.rotation.y = P.torso.rotation.y * 0.35 + twist;
    P.head.rotation.y -= twist * 0.9;
    // bras gauche libre (balancier) : sert de pose de départ pendant le dégainé
    P.shL.rotation.set(-ap * armA, 0, -armOut); P.elL.rotation.set(elBase + Math.max(0, -ap) * 0.45 * amp, 0, 0);
    holdNow = H;
  } else if (it) {
    if (ch.using) {
      // SOIN : l'objet remonte devant le torse, la tête s'incline dessus,
      // petit tremblement pendant l'application + particules vertes (updateChar).
      P.shR.rotation.set(1.2 + Math.sin(gameT * 9) * 0.06, 0, -0.3); P.elR.rotation.set(0.95, 0, 0);
      P.shL.rotation.set(1.0 - Math.sin(gameT * 9) * 0.06, 0, 0.3); P.elL.rotation.set(0.9, 0, 0);
      P.head.rotation.set(0.3, 0, 0);
      if (ch.held) { ch.held.rotation.z = Math.sin(gameT * 8) * 0.08; }
    } else {
      const u = Math.sin(gameT * 10) * 0.2;
      P.shR.rotation.set(1.0 + u, 0, 0); P.elR.rotation.set(0.4, 0, 0); P.shL.rotation.set(0.8 - u, 0, -0.4); P.elL.rotation.set(0.4, 0, 0);
    }
  } else { // mains vides : bras décollés du corps, coude plus plié quand le bras passe devant
    P.shR.rotation.set(ap * armA, 0, armOut); P.shL.rotation.set(-ap * armA, 0, -armOut);
    P.elR.rotation.set(elBase + Math.max(0, ap) * 0.45 * amp, 0, 0); P.elL.rotation.set(elBase + Math.max(0, -ap) * 0.45 * amp, 0, 0);
  }
  if (buildMode && ch.isPlayer) { holdNow = null; P.shR.rotation.set(0.7, 0, 0); P.elR.rotation.set(0.6, 0, 0); P.shL.rotation.set(0.7, 0, -0.3); P.elL.rotation.set(0.6, 0, 0); }
  // glissade : jambe avant tendue, l'autre repliée dessous
  if (ch.crouch && ch.slideT > 0) { m.position.y -= 0.55; P.hipL.rotation.x = 1.25; P.kneeL.rotation.x = -0.15; P.hipR.rotation.x = 0.9; P.kneeR.rotation.x = -1.4; P.torso.rotation.x = -0.45; }
  // accroupi : cuisses vers l'avant, genoux pliés (les pieds restent sous le corps)
  else if (ch.crouch) { m.position.y -= 0.32; P.hipL.rotation.x += 0.95; P.hipR.rotation.x += 0.95; P.kneeL.rotation.x -= 1.65; P.kneeR.rotation.x -= 1.65; P.torso.rotation.x = -0.3; }
  if (ch.downed) { // à terre : à plat ventre, on rampe en tirant sur les bras
    holdNow = null;
    const cr = Math.sin(gameT * 6 + ch.pos.x) * Math.min(1, hs / 1.5);
    m.rotation.x = -1.32; m.position.y += 0.32; P.torso.rotation.set(0, 0, 0);
    P.shR.rotation.set(2.6 + cr * 0.5, 0, -0.25); P.shL.rotation.set(2.6 - cr * 0.5, 0, 0.25); P.elR.rotation.set(0.5, 0, 0); P.elL.rotation.set(0.5, 0, 0);
    P.hipL.rotation.set(-cr * 0.35, 0, 0.12); P.hipR.rotation.set(cr * 0.35, 0, -0.12); P.kneeL.rotation.x = -0.3; P.kneeR.rotation.x = -0.3;
    P.head.rotation.set(-0.9, 0, 0);
  } else if (ch.reviving) { // genou à terre, mains posées sur le blessé
    holdNow = null;
    m.position.y -= 0.32; P.hipL.rotation.x = 1.4; P.kneeL.rotation.x = -1.5; P.hipR.rotation.x = 0.2; P.kneeR.rotation.x = -2.0; P.torso.rotation.x = -0.35;
    const pu = Math.sin(gameT * 9) * 0.1; P.shR.rotation.set(1.3 + pu, 0, 0); P.shL.rotation.set(1.3 - pu, 0, 0); P.elR.rotation.set(0.6, 0, 0); P.elL.rotation.set(0.6, 0, 0);
  }
  // PATAUGER : l'eau freine les jambes -> genoux levés plus haut, buste penché en
  // avant pour fendre l'eau, bras un peu écartés pour l'équilibre
  if (ch.wadeD > 0.2 && ch.mode === 'ground' && !ch.crouch && !ch.downed && !ch.reviving) {
    const w = clamp(ch.wadeD / SWIM_DEPTH, 0, 1), mv = Math.min(1, hs / 3);
    P.hipL.rotation.x *= 1 + 0.7 * w; P.hipR.rotation.x *= 1 + 0.7 * w;
    P.kneeL.rotation.x *= 1 + 0.6 * w; P.kneeR.rotation.x *= 1 + 0.6 * w;
    P.torso.rotation.x -= 0.14 * w * mv;
    if (!ch.ads && !ch.using) { P.shL.rotation.z -= 0.32 * w; P.shR.rotation.z += 0.32 * w; }
  }
  if (ch.throwAnim > 0) { holdNow = null; const k = clamp(ch.throwAnim / 0.35, 0, 1); P.shR.rotation.set(0.5 + 2.6 * k * k, 0, 0.15); P.elR.rotation.set(0.2 + 0.9 * k, 0, 0); P.torso.rotation.y += 0.5 * (k - 0.4); }
  if (ch.rollT > 0 && !ch.inWater) { // ROULADE : corps en boule, un tour complet dans le sens du déplacement
    const k = 1 - ch.rollT / DODGE_T, e = k * k * (3 - 2 * k) * Math.PI * 2, tu = Math.sin(Math.PI * Math.min(1, k * 1.05)), fr = Math.abs(ch.rollF) >= Math.abs(ch.rollS), an = -e * Math.sign((fr ? ch.rollF : ch.rollS) || 1), H = 0.78;
    if (fr) m.rotation.x = an; else m.rotation.z = an;
    holdNow = null;
    const off = H * Math.sin(an), y = H * (1 - Math.cos(an)) - 0.42 * tu;
    if (fr) { m.position.x -= Math.sin(ch.yaw) * off; m.position.z -= Math.cos(ch.yaw) * off; } else { m.position.x += Math.cos(ch.yaw) * off; m.position.z -= Math.sin(ch.yaw) * off; }
    m.position.y += y;
    P.hipL.rotation.set(2.0 * tu, 0, 0); P.hipR.rotation.set(1.8 * tu, 0, 0); P.kneeL.rotation.x = -2.2 * tu; P.kneeR.rotation.x = -2.1 * tu; P.torso.rotation.set(-0.75 * tu, 0, 0); P.head.rotation.set(-0.5 * tu, 0, 0);
    P.shL.rotation.set(1.2 * tu, 0, 0.2); P.shR.rotation.set(1.2 * tu, 0, -0.2); P.elL.rotation.set(1.5 * tu, 0, 0); P.elR.rotation.set(1.5 * tu, 0, 0);
  } else if (ch.climb) { // ESCALADE : mains sur le rebord, traction, une jambe passe
    const k = clamp(ch.climb.t / ch.climb.dur, 0, 1), a = lerp(2.9, 0.5, k); P.hand.visible = false; holdNow = null;
    P.shL.rotation.set(a, 0, -0.2); P.shR.rotation.set(a, 0, 0.2); P.elL.rotation.set(0.9 * Math.sin(Math.PI * k), 0, 0); P.elR.rotation.set(0.9 * Math.sin(Math.PI * k), 0, 0);
    P.hipL.rotation.x = 1.5 * Math.sin(Math.PI * clamp(k * 1.2, 0, 1)); P.kneeL.rotation.x = -1.7 * Math.sin(Math.PI * clamp(k * 1.2, 0, 1)); P.hipR.rotation.x = -0.2; P.kneeR.rotation.x = -0.5 * (1 - k); P.torso.rotation.x = -0.35 * Math.sin(Math.PI * k); P.head.rotation.set(0.2 * (1 - k), 0, 0);
  } else if (ch.zip) { // TYROLIENNE : suspendu par les deux mains
    const s = Math.sin(gameT * 3) * 0.12; P.hand.visible = false; holdNow = null; P.shL.rotation.set(3.02, 0, 0.12); P.shR.rotation.set(3.02, 0, -0.12); P.elL.rotation.set(0.1, 0, 0); P.elR.rotation.set(0.1, 0, 0);
    P.hipL.rotation.set(0.35 + s, 0, 0); P.hipR.rotation.set(0.1 - s, 0, 0); P.kneeL.rotation.x = -0.6; P.kneeR.rotation.x = -0.35; P.torso.rotation.set(0.1, 0, 0); m.rotation.z = s * 0.35;
  } else if (ch.mode === 'ground' && m.rotation.z) m.rotation.z = 0;
  if (ch.hurtT > 0) { ch.hurtT -= dt; }
  // armes à feu : les deux mains se posent sur l'arme (en dernier : tient compte du buste final)
  if (holdNow) solveHold(ch, holdNow);
  else if (ch.held && ch.held.scale.x === HOLD_SCALE && !(it && it.kind === 'weapon' && it.id === 'pickaxe')) { ch.held.scale.setScalar(1); ch.held.position.set(0, 0, 0); ch.held.quaternion.identity(); }
  // traînée de frappe : arc lumineux qui suit la tête de la pioche
  updatePickTrail(ch, dt);
}

// =====================================================================
// Storm & bus update
// =====================================================================
function updateStorm(dt) {
  storm.mesh.material.uniforms.t.value += dt;
  if (storm.phase === -1) {
    // La zone apparaît 1 min après la FIN du bus (repli : à l'atterrissage
    // si le joueur est resté dans le bus jusqu'au bout, il est de toute
    // façon éjecté à la fin du bus — le compte à rebours démarre là).
    if (bus.ended) {
      storm.delay -= dt;
      if (storm.delay <= 0) { storm.phase = 0; startPhase(0); }
    }
  } else {
    // dégâts recalculés en direct selon les joueurs encore en jeu (phase
    // finale incluse)
    storm.dmg = stormDamageFor(chars.filter((c) => c.alive && !c.hench && !c.boss).length);
    if (storm.phase < PHASES.length) {
    storm.timer -= dt;
    const P = PHASES[storm.phase];
    if (storm.stage === 'wait' && storm.timer <= 0) { storm.stage = 'shrink'; storm.timer = P.shrink; storm.sx = storm.cx; storm.sz = storm.cz; storm.sr = storm.r; showCenter('LA TEMPÊTE SE REFERME', '', 2.5); sfx('warn', 0.6); sfx('stormclose', 0.7); }
    else if (storm.stage === 'shrink') {
      const t = 1 - Math.max(0, storm.timer) / P.shrink;
      storm.cx = lerp(storm.sx, storm.nx, t); storm.cz = lerp(storm.sz, storm.nz, t); storm.r = lerp(storm.sr, storm.nr, t);
      if (storm.timer <= 0) { storm.phase++; if (storm.phase < PHASES.length) startPhase(storm.phase); }
    }
    }
  }
  storm.mesh.visible = storm.phase >= 0;
  storm.mesh.position.set(storm.cx, 150, storm.cz);
  storm.mesh.scale.set(Math.max(0.1, storm.r), 1, Math.max(0.1, storm.r));
}
function startPhase(i) {
  const P = PHASES[i];
  if (i > 0 && player && player.alive) addXP('Tempête survécue', 120);
  if (i === 1 || i === 3) setTimeout(spawnSupplyDrop, 4000);
  storm.stage = 'wait'; storm.timer = P.wait;
  const maxOff = Math.max(0, (i === 0 ? 70 : storm.r) - P.r);
  for (let k = 0; k < 40; k++) {
    const a = MR() * 6.283, d = Math.sqrt(MR()) * maxOff;
    const x = (i === 0 ? 0 : storm.cx) + Math.cos(a) * d, z = (i === 0 ? 0 : storm.cz) + Math.sin(a) * d;
    if (terrainH(x, z) > 2 || k === 39) { storm.nx = x; storm.nz = z; break; }
  }
  storm.nr = P.r;
  // la zone commence en dehors de la carte : rayon 460 > côte (~400),
  // toute l'île est au sec au moment de la révélation
  if (i === 0) { storm.cx = 0; storm.cz = 0; storm.r = 460; }
  showCenter('ZONE SÛRE RÉVÉLÉE', `La tempête arrive dans ${P.wait} s — regarde la carte (${keyLabel(BIND.map)})`, 3);
  sfx('warn', 0.5);
}
function updateBus(dt) {
  if (!bus.active) return;
  bus.t += dt;
  const t = bus.t / bus.dur;
  bus.pos.lerpVectors(bus.start, bus.end, t);
  bus.mesh.position.copy(bus.pos);
  bus.mesh.position.y += Math.sin(bus.t * 1.5) * 0.4;
  // hélico : rotors qui tournent, nez légèrement piqué (vol en avant), petit roulis,
  // gyrophare qui clignote et « tchop » des pales tant que le joueur est à bord ou proche
  bus.rotor.rotation.y += dt * 24;
  bus.tailRotor.rotation.x += dt * 40;
  bus.mesh.rotation.x = -0.09 + Math.sin(bus.t * 0.9) * 0.015;
  bus.mesh.rotation.z = Math.sin(bus.t * 0.7) * 0.03;
  bus.beacon.visible = (bus.t % 1.1) < 0.18;
  bus.chop = (bus.chop || 0) - dt;
  if (bus.chop <= 0 && player) {
    bus.chop = 0.13;
    const d = player.mode === 'bus' ? 0 : player.pos.distanceTo(bus.pos);
    if (d < 160) sfx('rotor', (player.mode === 'bus' ? 0.5 : 0.5 * (1 - d / 160)));
  }
  if (t >= 1) {
    for (const c of chars) if (c.mode === 'bus' && c.alive) jumpFromBus(c);
    bus.active = false; bus.ended = true; bus.mesh.visible = false;
  }
}

// =====================================================================
// Camera
// =====================================================================
let scopeOn = false, camColDist = 4, shake = 0;
const _camO = new THREE.Vector3(), _camD = new THREE.Vector3();
function updateCamera(dt) {
  if (state === 'menu') {
    const t = performance.now() * 0.00004;
    camera.position.set(Math.cos(t) * 170, 70, Math.sin(t) * 170);
    camera.lookAt(0, 10, 0);
    return;
  }
  // TOP 1 : caméra devant le perso, on le voit de face derrière les stats
  if (victoryCam && player && player.alive && (state === 'victory' || state === 'over')) {
    const pivot = _v3.copy(player.pos).add(_v1.set(0, 1.5, 0));
    const fx = -Math.sin(victoryYaw), fz = -Math.cos(victoryYaw);
    // collision : un mur devant le perso ne doit ni cacher son visage ni être traversé
    // (marge 0,3 m ; plancher 0,2 m pour rester devant même un mur collé au visage)
    let cd = 5;
    _camO.copy(pivot); _camO.y += 0.2; _camD.set(fx, 0, fz);
    raycaster.set(_camO, _camD); raycaster.far = cd + 0.3; raycaster.near = 0;
    const hs = raycaster.intersectObjects(rayTargets, false);
    for (const h of hs) { const ud = h.object.userData; if (ud.struct && ud.struct.alive) { cd = Math.max(0.2, Math.min(cd, h.distance - 0.3)); break; } }
    const gy = Math.max(pivot.y + 0.5, terrainH(pivot.x + fx * cd, pivot.z + fz * cd) + 0.4);
    camera.position.set(pivot.x + fx * cd, gy, pivot.z + fz * cd);
    camTarget.copy(pivot).add(_v1.set(0, -0.15, 0));
    // écran large : le perso est cadré sur le tiers gauche, les stats occupent la droite
    if (window.innerWidth > 900 && state === 'over') { const off = 1.55 * cd / 5; camTarget.x += fz * off; camTarget.z += -fx * off; }
    camera.lookAt(camTarget);
    if (Math.abs(camera.fov - SET.fov) > 0.01) { camera.fov = SET.fov; camera.updateProjectionMatrix(); }
    player.mesh.visible = true;
    camDistNow = cd; shoulderNow = 0;
    return;
  }
  // edge-turn fallback when the browser refuses pointer lock
  if (!locked && state === 'playing' && !paused && mouse.inside && player.alive) {
    const ex = mouse.x / window.innerWidth, ey = mouse.y / window.innerHeight;
    if (ex < 0.06) camYaw += dt * 2.4 * (1 - ex / 0.06);
    if (ex > 0.94) camYaw -= dt * 2.4 * ((ex - 0.94) / 0.06);
    if (ey < 0.06) camPitch = Math.min(1.25, camPitch + dt * 1.4);
    if (ey > 0.94) camPitch = Math.max(-1.35, camPitch - dt * 1.4);
  }
  recoil = Math.max(0, recoil - dt * (0.25 + recoil * 6)); recoilX -= recoilX * Math.min(1, dt * 6);
  const W = player && player.alive ? weaponOf(player) : null;
  const ads = player && player.alive && player.ads && player.mode === 'ground';
  scopeOn = ads && W.scope;
  const BF = SET.fov;
  let dist = 2.9, sh = 0.78, fov = BF, up = 1.7; // vue rapprochée, au-dessus de l'épaule
  let pivot;
  if (!player.alive && spectateTarget && spectateTarget.alive && state === 'playing') {
    pivot = _v3.copy(spectateTarget.pos).add(_v1.set(0, 1.6, 0));
    camYaw = lerpAngle(camYaw, spectateTarget.yaw, Math.min(1, dt * 3)); camPitch = lerp(camPitch, -0.15, dt * 3); dist = 3.6; sh = 0.6;
    const sp = document.getElementById('spectate'); sp.style.display = 'block'; sp.textContent = `Spectateur : ${spectateTarget.name}`;
  } else if (!player.alive || state === 'over') {
    pivot = _v3.copy(player.pos).add(_v1.set(0, 1.5, 0));
    camYaw += dt * 0.15; dist = 9; sh = 0;
  } else if (player.mode === 'bus') { pivot = _v3.copy(bus.pos); dist = 22; sh = 0; }
  else if (player.mode === 'drive' && player.vehicle) { pivot = _v3.copy(player.vehicle.pos).add(_v1.set(0, 2.2, 0)); dist = player.vehicle.kind === 'boat' ? 7.6 : 6.6; sh = 0; fov = BF + Math.min(10, Math.abs(player.vehicle.speed) * 0.4); }
  else if (player.mode === 'fall' || player.mode === 'glide') { pivot = _v3.copy(player.pos).add(_v1.set(0, 1.4, 0)); dist = 5.4; sh = 0; fov = player.mode === 'fall' ? BF + 8 + Math.max(0, -player.vel.y - 30) * 0.3 : BF + 2; }
  else { pivot = _v3.copy(player.pos).add(_v1.set(0, player.crouch ? up - 0.4 : up, 0)); if (player.emoting) { dist = 4.4; sh = 0; } if (ads) { dist = 1.65; sh = 0.6; fov = W.scope ? 16 : BF * 0.68; } if (player.sprint) fov = BF + 6; if (editing || buildMode) dist = 3.8; }
  sh *= shoulderSide;
  camDistNow = lerp(camDistNow, dist, Math.min(1, dt * 10));
  shoulderNow = lerp(shoulderNow, sh, Math.min(1, dt * 10));
  fovNow = lerp(fovNow, fov, Math.min(1, dt * (scopeOn ? 20 : 10)));
  { const fv = fovNow + (player.alive ? FEEL.kickFov * FX_CAM() : 0); if (Math.abs(camera.fov - fv) > 0.01) { camera.fov = fv; camera.updateProjectionMatrix(); } }
  const pitch = camPitch + recoil, yawR = camYaw + recoilX;
  const d = _v2.set(-Math.sin(yawR) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yawR) * Math.cos(pitch));
  const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
  let cd = camDistNow;
  if (state === 'playing' && player.alive && player.mode === 'ground') {
    // origine du raycast avec le même décalage d'épaule réduit que la position finale
    // (utilise la distance lissée de la frame précédente), sinon le coin d'un mur
    // côté épaule peut être raté et laissait la caméra le traverser.
    const shRay = shoulderNow * Math.min(1, camColDist / 1.8);
    _camO.set(pivot.x + rx * shRay, pivot.y, pivot.z + rz * shRay); _camD.copy(d).negate();
    raycaster.set(_camO, _camD); raycaster.far = cd + 0.3; raycaster.near = 0;
    const hs = raycaster.intersectObjects(rayTargets, false);
    // Mur collé : CH_R (0.42 m) garantit que la caméra reste devant la face du mur
    // (le joueur ne peut pas s'approcher plus près que son rayon de collision).
    for (const h of hs) { const ud = h.object.userData; if (ud.struct && ud.struct.alive) { cd = Math.max(0.42, h.distance - 0.3); break; } }
  }
  camColDist = cd < camColDist ? cd : lerp(camColDist, cd, Math.min(1, dt * 4));
  cd = Math.min(cd, camColDist);
  // caméra très proche (mur derrière le joueur) : on réduit aussi le décalage d'épaule
  // pour que le joueur reste bien dans le cadre au lieu de sortir de l'écran.
  const shEff = shoulderNow * Math.min(1, cd / 1.8);
  camera.position.set(pivot.x - d.x * cd + rx * shEff, pivot.y - d.y * cd, pivot.z - d.z * cd + rz * shEff);
  const th = terrainH(camera.position.x, camera.position.z) + 0.4;
  // Grotte : la caméra reste entre le sol rocheux et le plafond du tunnel/de la
  // caverne. Uniquement quand le JOUEUR est lui-même sous la voûte — en surface
  // au-dessus de la grotte, la caméra garde son comportement normal. Hors du
  // volume couvert (cratère ouvert, ravin d'entrée côté cratère), l'exception
  // terrain ne s'applique pas : la caméra ne peut pas plonger sous le sol.
  const pInCave = player.alive && player.mode !== 'bus' && player.mode !== 'drive'
    && (() => { const pc = grottoCamCeil(player.pos.x, player.pos.z); return pc !== null && player.pos.y < pc; })();
  let gClamped = false;
  if (pInCave) {
    const gc = grottoCamCeil(camera.position.x, camera.position.z);
    if (gc !== null) {
      const gf = grottoCamFloor(camera.position.x, camera.position.z);
      if (gf !== null && camera.position.y < gf + 0.3) camera.position.y = gf + 0.3;
      if (camera.position.y > gc) camera.position.y = gc;
      gClamped = true;
    }
  }
  // Agence : le joueur est dans le sous-sol (coffre-fort) — la caméra reste
  // sous le plancher du rez-de-chaussée, sinon elle traverse le bâtiment.
  const pInBase = player.alive && player.mode !== 'bus' && player.mode !== 'drive'
    && player.pos.y < AGENCY_BASE.camCeil && inAgencyBasement(player.pos.x, player.pos.z);
  let aClamped = false;
  if (pInBase) {
    if (camera.position.y > AGENCY_BASE.camCeil) camera.position.y = AGENCY_BASE.camCeil;
    if (camera.position.y < AGENCY_BASE.floor + 0.4) camera.position.y = AGENCY_BASE.floor + 0.4;
    aClamped = true;
  }
  // dans le volume couvert de la Grotte, la caméra peut passer sous le niveau du
  // terrain au-dessus (le plafond rocheux la protège déjà)
  const camUnder = gClamped && camera.position.y < th - 0.75 && inGrotto(camera.position.x, camera.position.z);
  // idem dans le sous-sol de l'Agence : le plancher du RDC protège la caméra
  const camUnderAgency = aClamped && inAgencyBasement(camera.position.x, camera.position.z);
  if (camera.position.y < th && !camUnder && !camUnderAgency) camera.position.y = th;
  // plongée : la caméra suit sous la surface -> vue sous-marine (teinte bleue)
  // (sous la houle : le niveau de l'eau bouge avec les vagues)
  if (player.alive && player.diving) { const ws = surfAt(camera.position.x, camera.position.z, player.pos.y) - 0.45; if (camera.position.y > ws) camera.position.y = ws; }
  camTarget.copy(camera.position).add(d);
  camera.lookAt(camTarget);
  applyCamFeel(dt);
  if (player.alive) player.mesh.visible = !scopeOn && player.mode !== 'bus' && player.mode !== 'drive';
  // corps de la caméra : petit choc à la réception, balancement de course, roulis en déplacement latéral
  if (state === 'playing' && player.alive && player.mode === 'ground' && !scopeOn) {
    camDipV += (-camDip * 130 - camDipV * 15) * dt; camDip += camDipV * dt;
    const hs = Math.hypot(player.vel.x, player.vel.z), vr = player.vel.x * rx + player.vel.z * rz, k = player.grounded && !player.inWater && !player.ads ? clamp((hs - 3) / 6, 0, 1) * (player.sprint ? 1.4 : 0.8) : 0;
    camBob = lerp(camBob, k, Math.min(1, dt * 6));
    camRoll = lerp(camRoll, clamp(-vr / RUN, -1, 1) * (player.ads ? 0.004 : 0.011) + (player.slideT > 0 ? 0.03 : 0), Math.min(1, dt * 6));
    const ck = FX_CAM(); camera.position.y += (camDip + Math.sin(player.animT * 2) * 0.016 * camBob) * ck; const bx = Math.sin(player.animT) * 0.014 * camBob * ck; camera.position.x += rx * bx; camera.position.z += rz * bx;
    if (Math.abs(camRoll) > 1e-4) camera.rotateZ(camRoll * ck);
  }
  if (shake > 0) { shake = Math.max(0, shake - dt * 2.4); const q = performance.now() * 0.001, a = (shake * shake * 0.22 + shake * 0.05) * FX_CAM(); camera.position.x += Math.sin(q * 71) * a; camera.position.y += Math.sin(q * 83 + 2) * a; camera.position.z += Math.sin(q * 67 + 4) * a; camera.rotateZ(Math.sin(q * 59) * a * 0.12); }
  // teinte sous-marine : la caméra passe sous la surface (mer ou eau de la Grotte)
  const crs = riverSurfAt(camera.position.x, camera.position.z);
  const uw = (camera.position.y < waveAt(camera.position.x, camera.position.z) - 0.08 && (terrainH(camera.position.x, camera.position.z) < -0.35 || inGrotto(camera.position.x, camera.position.z)))
    || (crs !== null && crs > 0.3 && camera.position.y < crs - 0.08 && camera.position.y > crs - 3.5); // plongée dans la rivière ou le bassin
  uwTop = crs !== null && crs > 0.3 && camera.position.y > crs - 3.5 ? crs : 0;
  if (uw !== camUnderwater) camUnderwater = uw;
  $('uwTint').style.opacity = camUnderwater ? 0.55 : 0;
  // brouillard de plongée : présent en permanence (pas de recompilation de shader) mais
  // invisible au-dessus de l'eau — il devient bleu et dense dès qu'on est immergé,
  // on voit alors de l'eau tout autour, y compris sous la surface
  if (camUnderwater) { scene.fog.near = UW_FOG_NEAR; scene.fog.far = UW_FOG_FAR; scene.fog.color.copy(UW_FOG_DAY).lerp(UW_FOG_NIGHT, nightF); }
  else { scene.fog.near = 1e8; scene.fog.far = 2e8; }
}
let camUnderwater = false, camDip = 0, camDipV = 0, camBob = 0, camRoll = 0;
function camKick(k) { camDipV -= k * 6; }
const UW_FOG_DAY = new THREE.Color(0x16608e), UW_FOG_NIGHT = new THREE.Color(0x03101c);

// =====================================================================
// HUD
// =====================================================================
const $ = (id) => document.getElementById(id);
const ICONS = {
  ar: '<svg viewBox="0 0 64 32"><path fill-rule="evenodd" d="M2.0 15.5L2.9 15.5L4.4 17.2L10.5 14.2L14.8 12.4L20.8 12.5L20.8 12.8L19.1 12.8L19.1 13.1L15.3 13.2L14.4 20.0L17.1 20.4L18.9 15.7L19.4 15.7L19.4 14.2L19.7 13.4L21.4 13.4L21.7 13.5L21.9 15.0L22.4 14.9L22.5 13.5L24.5 13.5L25.9 17.0L26.9 17.1L26.9 20.9L27.6 24.9L29.5 28.6L32.4 27.1L32.4 26.6L31.0 23.5L30.7 23.3L30.2 20.5L30.2 16.5L29.8 16.4L29.8 13.5L30.6 11.7L33.2 11.9L33.2 12.2L44.1 12.2L44.2 15.5L45.3 15.5L45.4 12.2L52.6 12.2L52.6 11.7L53.0 11.7L53.0 10.3L58.8 10.3L58.8 10.6L60.0 10.6L60.0 10.8L60.8 10.6L60.8 10.8L61.2 10.8L61.2 10.6L62.0 10.6L62.0 8.9L61.2 8.9L61.2 8.7L60.5 8.9L60.4 8.7L60.0 8.7L60.0 8.9L58.8 8.9L58.8 9.1L53.0 9.1L53.0 8.1L51.9 8.1L51.9 7.1L52.6 7.1L52.6 6.5L52.3 6.5L52.2 6.2L51.4 6.3L51.4 4.7L51.0 4.7L51.0 6.1L50.2 6.2L50.2 6.5L49.4 6.5L49.3 6.2L48.8 6.2L48.8 6.5L47.9 6.5L47.9 6.2L47.3 6.2L47.3 6.5L46.5 6.5L46.4 6.2L45.9 6.2L45.9 6.5L45.0 6.5L45.0 6.2L44.5 6.2L44.4 6.5L43.6 6.5L43.5 6.2L43.0 6.2L43.0 6.5L42.2 6.5L42.1 6.2L41.6 6.2L41.5 6.5L40.7 6.5L40.7 6.2L40.2 6.2L40.1 6.5L39.3 6.5L39.2 6.2L38.7 6.2L38.7 6.5L37.8 6.5L37.8 6.2L37.3 6.2L37.2 6.5L36.4 6.5L36.4 6.2L35.8 6.2L35.8 6.5L35.0 6.5L34.9 6.2L34.4 6.2L34.3 6.5L33.5 6.5L33.5 6.2L33.0 6.2L32.9 6.5L32.1 6.5L32.0 6.2L31.5 6.2L31.4 6.5L30.7 6.5L30.6 6.2L30.1 6.2L30.0 6.5L29.2 6.5L29.1 6.2L28.6 6.2L28.6 6.5L27.8 6.5L27.7 6.2L27.2 6.2L27.1 6.5L26.3 6.5L26.3 6.2L25.7 6.2L25.7 6.5L24.9 6.5L24.9 6.2L24.4 6.2L24.4 5.7L24.2 5.7L24.2 3.8L23.3 3.8L23.3 3.4L20.7 3.4L20.7 3.7L20.5 3.7L20.5 6.1L20.0 6.2L19.9 6.5L19.1 6.5L19.1 6.2L18.6 6.2L18.5 6.5L17.7 6.5L17.6 6.2L17.1 6.2L17.0 6.5L16.2 6.5L16.2 6.2L15.8 6.1L15.8 5.2L15.3 5.2L15.4 6.4L14.5 6.5L14.5 7.3L3.5 7.8L3.1 10.0L2.9 9.9L2.9 8.3L2.0 8.3zM30.6 7.1L50.5 7.1L50.5 8.1L33.0 8.1L33.0 7.9L32.0 7.9L31.9 8.1L30.6 8.1z"/></svg>',
  smg: '<svg viewBox="0 0 64 32"><path fill-rule="evenodd" d="M2.0 17.0L3.4 17.0L3.4 20.7L4.2 20.7L4.2 12.7L4.0 12.7L4.0 10.0L16.5 10.0L16.6 13.2L19.2 13.3L18.3 21.4L18.8 21.5L18.3 28.1L25.2 28.7L25.8 21.5L26.6 21.4L27.0 13.2L27.9 13.3L27.9 15.9L28.3 15.9L28.3 13.2L31.1 13.2L31.4 15.0L32.0 15.0L32.1 13.2L41.0 13.2L40.6 18.3L43.5 18.3L43.7 13.1L46.6 12.9L46.7 11.0L48.4 11.0L48.5 11.8L49.0 11.8L49.1 12.0L49.5 12.0L49.6 11.8L52.9 11.8L52.9 12.0L53.4 12.0L53.4 11.8L56.7 11.8L56.8 12.0L57.2 12.0L57.3 11.8L60.6 11.8L60.6 12.0L61.1 12.0L61.1 11.8L61.7 11.8L61.7 11.6L62.0 11.6L62.0 9.0L61.7 8.9L61.7 8.7L61.1 8.6L49.1 8.6L48.5 8.7L48.4 9.6L46.7 9.6L46.6 8.5L45.6 8.4L45.6 6.7L45.0 6.7L45.0 8.5L39.5 8.3L39.4 7.7L38.2 7.7L38.2 7.0L37.7 7.0L37.6 6.7L37.0 6.7L37.0 7.0L35.9 7.0L35.9 6.7L35.2 6.7L35.2 7.0L34.2 7.0L34.1 6.7L33.4 6.7L33.4 7.0L32.4 7.0L32.3 6.7L31.7 6.7L31.6 7.0L30.6 7.0L30.6 6.7L29.9 6.7L29.8 7.0L29.1 7.0L29.1 6.2L28.9 6.1L28.9 3.8L27.8 3.8L27.8 3.3L24.5 3.3L24.5 3.6L24.3 3.7L24.3 5.9L24.5 5.9L24.5 6.1L24.3 6.2L24.2 7.0L23.5 7.0L23.4 6.7L22.8 6.7L22.8 7.0L21.7 7.0L21.7 6.7L21.0 6.7L21.0 7.0L19.9 7.0L19.9 6.7L19.2 6.7L19.2 7.0L17.8 7.0L17.8 7.7L16.6 7.7L16.5 9.2L3.9 9.2L3.8 8.9L2.0 8.9z"/></svg>',
  shotgun: '<svg viewBox="0 0 64 32"><path fill-rule="evenodd" d="M62.0 11.6L60.2 11.6L60.2 10.3L59.7 10.3L59.7 11.6L37.3 11.6L37.3 12.0L35.6 12.0L35.5 11.4L20.5 11.4L20.4 11.2L5.7 10.9L3.5 15.4L3.3 15.4L3.3 12.2L2.1 12.2L2.1 20.4L2.9 20.4L3.3 21.7L8.6 20.9L17.0 18.8L20.4 17.7L20.5 17.4L22.4 17.5L22.4 20.0L22.8 20.0L22.8 17.4L25.3 17.5L25.6 19.2L26.2 19.2L26.3 17.5L28.2 17.6L32.9 17.1L33.5 17.2L33.5 18.4L50.0 18.4L50.5 16.5L54.1 16.5L54.1 16.7L56.2 16.5L56.2 14.4L55.1 14.4L55.1 14.0L60.1 14.0L60.2 14.2L61.4 14.2L61.4 12.1L62.0 12.0zM51.0 14.0L54.1 14.0L54.1 14.3L51.0 14.4z"/></svg>',
  sniper: '<svg viewBox="0 0 64 32"><path fill-rule="evenodd" d="M42.3 17.8L42.3 18.6L50.6 18.6L50.6 18.2L43.3 18.2L43.3 17.8zM2.0 21.1L2.2 21.2L2.2 21.4L5.0 21.4L7.1 19.2L11.5 19.7L14.7 18.3L18.3 18.3L18.4 18.7L17.7 22.4L19.9 22.7L21.1 18.3L38.1 18.0L38.2 15.9L50.8 15.9L50.8 15.7L57.7 15.7L57.7 16.3L62.0 16.3L62.0 14.1L57.7 14.1L57.7 14.7L50.8 14.7L50.8 14.5L30.5 14.5L30.5 15.5L27.9 15.5L27.9 14.0L29.5 13.9L29.5 13.5L29.2 13.5L29.2 13.2L28.8 13.2L28.8 13.5L28.1 13.5L28.1 13.2L27.7 13.2L27.7 13.5L27.0 13.5L27.0 12.2L27.4 12.2L27.4 12.7L32.1 12.7L32.2 12.5L32.2 9.8L32.1 9.6L27.4 9.6L27.3 10.2L27.0 10.2L27.0 10.0L26.2 10.0L26.1 10.2L23.5 10.2L23.5 9.3L22.3 9.3L22.3 10.2L21.0 10.2L21.0 10.0L20.2 10.0L20.2 10.2L19.0 10.2L19.0 9.8L16.8 9.8L16.8 12.5L19.0 12.5L19.0 12.1L20.2 12.1L20.2 12.3L21.0 12.3L21.0 12.1L26.1 12.1L26.2 13.2L25.5 13.2L25.5 13.5L24.9 13.5L24.9 13.2L24.5 13.2L24.4 13.5L23.8 13.5L23.8 13.2L23.4 13.2L23.3 13.5L22.7 13.5L22.7 13.2L22.3 13.2L22.3 13.5L21.6 13.5L21.6 13.2L21.2 13.2L21.1 13.5L20.6 13.5L20.5 13.2L20.1 13.2L20.1 13.5L19.5 13.5L19.4 13.2L19.0 13.2L19.0 13.5L18.4 13.5L18.4 13.2L18.0 13.2L17.9 13.5L17.4 13.5L17.4 13.9L17.6 14.0L17.6 14.4L17.0 14.4L16.4 13.4L11.4 13.4L11.3 12.9L7.1 12.9L7.0 13.5L2.5 14.2L2.4 17.0L2.0 17.1z"/></svg>',
  drum: '<svg viewBox="0 0 64 32"><path fill-rule="evenodd" d="M2.0 17.7L2.5 18.1L2.5 18.6L2.9 18.6L4.4 20.0L11.5 17.1L18.8 15.9L21.2 15.9L20.9 19.0L20.8 19.2L20.5 19.2L20.5 21.3L20.1 21.3L20.1 21.8L20.5 21.9L20.3 23.2L20.5 24.2L25.9 24.2L26.0 24.9L30.1 24.9L30.1 24.2L35.6 24.2L35.6 21.9L36.0 21.8L36.0 21.3L35.6 21.3L35.6 19.2L34.7 19.2L34.6 18.7L30.8 18.7L30.9 15.9L35.5 15.9L35.6 14.5L36.9 14.5L37.0 14.7L37.5 14.7L37.6 14.5L39.0 14.5L39.2 14.8L39.8 16.9L44.0 22.3L48.3 21.0L48.3 14.5L49.5 14.5L49.5 14.7L50.1 14.7L50.2 14.5L51.6 14.5L51.6 14.7L52.2 14.7L52.3 14.5L53.7 14.5L53.7 14.7L54.3 14.7L54.4 14.5L55.6 14.5L55.6 13.5L59.6 13.5L59.6 14.1L62.0 14.1L62.0 11.4L59.6 11.4L59.6 12.0L55.6 12.0L55.6 11.1L54.4 11.1L54.3 11.0L53.7 11.0L53.7 11.1L52.3 11.1L52.2 11.0L51.6 11.0L51.6 11.1L50.2 11.1L50.1 11.0L49.5 11.0L49.5 11.1L48.1 11.1L48.0 11.0L47.4 11.0L47.4 11.1L46.0 11.1L45.9 11.0L45.3 11.0L45.3 11.1L43.9 11.1L43.8 11.0L43.2 11.0L43.2 11.1L41.8 11.1L41.7 11.0L41.1 11.0L41.1 11.1L39.7 11.1L39.6 11.0L39.0 11.0L39.0 11.1L37.6 11.1L37.5 11.0L35.6 11.1L35.5 9.9L20.5 9.9L20.4 7.6L20.6 7.6L20.6 7.1L19.4 7.1L19.4 7.6L19.7 7.6L19.6 9.9L4.6 10.8L3.5 13.7L3.2 13.6L3.2 11.8L2.5 11.8L2.5 16.5z"/></svg>',
  minigun: '<svg viewBox="0 0 64 32"><path fill-rule="evenodd" d="M2.2 7.0L2.2 10.4L2.0 10.4L2.2 14.2L3.9 14.2L4.0 15.4L5.7 15.4L5.8 15.1L8.1 15.1L7.6 19.2L7.0 19.2L7.0 20.0L7.1 20.1L7.1 28.6L20.7 28.6L20.7 20.1L20.9 20.0L20.9 19.2L20.2 19.1L20.3 15.1L23.7 15.1L23.7 15.3L24.9 15.3L24.9 15.1L27.0 15.1L27.0 17.8L27.9 17.8L27.9 14.4L40.8 14.4L40.8 15.1L43.0 15.1L43.0 14.4L54.3 14.4L54.4 16.4L56.6 16.4L56.6 14.4L58.9 14.4L58.9 15.7L62.0 15.7L62.0 5.4L58.9 5.4L58.9 6.8L56.6 6.8L56.6 4.8L54.4 4.8L54.3 6.8L43.0 6.8L43.0 6.1L40.8 6.1L40.8 6.8L27.9 6.8L27.9 3.4L27.0 3.4L27.0 4.1L18.3 4.1L18.3 6.1L5.8 6.1L5.7 5.7L4.0 5.7L3.9 7.0zM43.0 12.4L54.3 12.4L54.4 12.6L43.0 12.7zM56.6 11.4L58.9 11.4L58.9 12.6L56.6 12.7zM27.9 11.4L32.4 11.4L32.5 12.4L40.8 12.4L40.8 12.6L27.9 12.7zM56.6 8.5L58.9 8.5L58.9 9.7L56.6 9.7zM43.0 8.5L54.3 8.5L54.4 8.8L43.0 8.8zM27.9 9.7L27.9 8.5L40.8 8.5L40.8 8.8L32.5 8.8L32.4 9.7z"/></svg>',
  scar: '<svg viewBox="0 0 64 32"><path fill-rule="evenodd" d="M2.0 16.0L2.1 16.2L5.9 18.1L9.4 15.6L13.8 15.0L15.5 15.0L14.7 21.6L17.3 22.1L19.6 15.4L19.8 15.4L19.8 17.2L20.1 17.2L20.1 15.2L22.3 15.3L22.5 16.6L23.0 16.6L23.0 15.2L27.4 15.1L27.5 19.7L28.2 24.5L29.8 27.8L32.7 26.3L32.6 25.7L31.2 22.7L30.8 19.6L30.9 15.0L35.3 15.0L35.3 14.2L38.4 14.1L38.4 14.8L50.4 14.8L50.4 14.2L50.0 14.2L49.9 13.9L51.3 13.8L51.3 12.8L53.4 12.8L53.5 12.5L58.6 12.5L58.6 12.8L59.8 12.8L59.8 12.9L60.2 12.9L60.3 12.8L60.6 12.8L60.6 12.9L62.0 12.8L62.0 11.0L61.0 11.0L61.0 10.9L60.3 11.0L60.2 10.9L59.8 10.9L59.8 11.0L58.6 11.0L58.6 11.2L53.5 11.2L53.4 11.0L51.3 11.0L51.3 9.6L51.1 9.6L51.0 9.4L53.1 9.3L53.1 8.8L52.7 8.8L52.7 8.5L52.2 8.5L52.1 8.8L51.3 8.8L51.3 8.5L50.6 8.5L50.6 7.4L50.2 7.4L50.2 8.4L49.4 8.5L49.4 8.8L48.6 8.8L48.6 8.5L48.1 8.5L48.0 8.8L47.2 8.8L47.2 8.5L46.7 8.5L46.7 8.8L45.9 8.8L45.8 8.5L45.3 8.5L45.3 8.8L44.5 8.8L44.5 8.5L44.0 8.5L43.9 8.8L43.1 8.8L43.1 8.5L42.6 8.5L42.5 8.8L41.8 8.8L41.7 8.5L41.2 8.5L41.1 8.8L40.4 8.8L40.4 8.5L39.8 8.5L39.8 8.8L39.0 8.8L39.0 8.5L38.5 8.5L38.4 8.8L37.6 8.8L37.6 8.5L37.1 8.5L37.0 8.8L36.3 8.8L36.2 8.5L35.7 8.5L35.7 8.8L34.9 8.8L34.9 8.5L34.4 8.5L34.3 8.8L33.5 8.8L33.5 8.5L33.0 8.5L33.0 8.8L32.2 8.8L32.1 8.5L31.6 8.5L31.6 8.8L30.8 8.8L30.8 8.5L30.3 8.5L30.2 8.8L29.4 8.8L29.4 8.5L28.9 8.5L28.9 8.8L28.1 8.8L28.0 8.5L27.5 8.5L27.4 8.8L26.7 8.8L26.7 4.6L25.1 4.6L25.0 5.0L24.1 5.0L24.1 5.2L23.3 5.2L23.3 4.2L21.9 4.2L21.8 5.0L20.8 5.0L20.8 5.2L20.4 5.2L20.4 4.8L19.2 4.8L19.1 4.9L19.1 7.9L19.2 8.1L20.6 8.1L20.6 8.8L19.8 8.8L19.8 8.5L19.3 8.5L19.2 8.8L18.5 8.8L18.4 8.5L17.9 8.5L17.9 8.8L17.1 8.8L17.0 8.5L16.6 8.5L16.5 8.8L15.7 8.8L15.7 8.5L15.2 8.5L15.1 8.8L14.1 8.8L14.0 9.1L5.8 9.5L2.9 10.2L2.7 10.5L2.0 10.5zM47.2 14.0L48.0 13.9L48.1 14.2L47.2 14.2zM45.8 14.0L46.7 13.9L46.7 14.2L45.9 14.2zM48.6 13.9L49.4 13.9L49.4 14.2L48.6 14.2zM25.3 8.3L26.1 8.2L26.1 8.8L25.4 8.8z"/></svg>',
  heavyar: '<svg viewBox="0 0 64 32"><path fill-rule="evenodd" d="M2.0 17.4L2.3 17.5L2.3 17.8L4.8 17.8L8.9 14.6L16.5 14.3L15.7 20.5L18.1 20.9L20.3 15.4L20.5 15.5L20.5 16.4L20.8 16.4L20.8 14.5L22.8 14.6L23.0 15.7L23.4 15.7L23.5 14.5L26.5 14.4L26.9 19.7L27.8 26.2L29.3 29.6L32.4 28.4L32.4 28.0L31.1 25.2L30.2 19.3L29.9 14.8L30.0 14.3L32.3 14.2L32.4 13.9L47.0 13.3L47.0 13.8L46.4 13.8L46.4 14.4L57.2 14.4L57.2 13.8L49.0 13.8L48.9 13.3L50.9 13.1L51.0 11.7L52.8 11.7L52.9 12.1L53.2 12.1L53.3 12.0L54.8 12.0L54.9 12.1L55.1 12.1L55.2 12.0L56.7 12.0L56.8 12.1L57.1 12.1L57.2 11.7L58.8 11.7L58.9 12.0L60.0 12.0L60.0 12.2L60.3 12.2L60.4 12.0L60.7 12.0L60.7 12.2L61.0 12.2L61.1 12.0L62.0 12.0L62.0 10.1L61.1 10.1L61.0 10.0L60.4 10.1L60.3 10.0L60.0 10.0L60.0 10.1L58.9 10.1L58.8 10.4L57.2 10.4L57.1 10.0L52.9 10.0L52.8 10.4L51.0 10.4L50.9 8.9L49.9 8.9L49.9 8.5L51.8 8.5L51.8 7.9L51.4 7.9L51.4 7.6L51.0 7.6L50.9 7.9L50.2 7.9L50.1 7.6L49.5 7.6L49.4 6.3L49.0 6.3L49.1 7.6L48.4 7.6L48.4 7.9L47.6 7.9L47.6 7.6L47.1 7.6L47.0 7.9L46.4 7.9L46.3 7.6L45.8 7.6L45.8 7.9L45.1 7.9L45.0 7.6L44.6 7.6L44.5 7.9L43.8 7.9L43.7 7.6L43.3 7.6L43.2 7.9L42.5 7.9L42.5 7.6L42.0 7.6L42.0 7.9L41.2 7.9L41.2 7.6L40.8 7.6L40.7 7.9L40.0 7.9L39.9 7.6L39.4 7.6L39.4 7.9L38.7 7.9L38.7 7.6L38.2 7.6L38.1 7.9L37.4 7.9L37.4 7.6L36.9 7.6L36.9 7.9L36.1 7.9L36.1 7.6L35.6 7.6L35.6 7.9L34.9 7.9L34.8 7.6L34.4 7.6L34.3 7.9L33.6 7.9L33.5 7.6L33.1 7.6L33.0 7.9L32.3 7.9L32.3 7.6L31.8 7.6L31.8 7.9L31.0 7.9L31.0 7.6L30.5 7.6L30.5 7.9L29.8 7.9L29.7 7.6L29.2 7.6L29.2 7.9L28.5 7.9L28.5 7.6L28.0 7.6L27.9 7.9L27.2 7.9L27.1 7.6L26.7 7.6L26.7 7.9L26.3 7.9L26.3 7.7L25.9 7.6L25.9 7.4L25.4 7.4L25.4 7.7L24.7 7.7L24.6 7.4L24.4 7.3L24.4 6.7L26.9 6.7L27.0 6.5L26.9 2.7L24.6 2.7L24.5 3.2L23.4 3.2L23.4 3.4L21.8 3.4L21.7 2.4L20.2 2.4L20.2 3.4L19.6 3.4L19.6 3.2L18.7 3.2L18.6 3.4L17.8 3.4L17.8 2.9L16.1 2.9L16.0 3.1L16.1 6.5L17.8 6.5L17.8 5.9L18.6 5.9L18.7 6.2L19.0 6.2L19.0 7.7L18.3 7.7L18.2 7.4L17.8 7.4L17.7 7.7L16.5 7.6L16.5 7.9L15.5 7.9L15.4 8.2L5.4 8.3L2.4 10.8L2.3 11.1L2.0 11.1zM44.6 8.5L48.6 8.5L48.7 8.8L44.7 8.8z"/></svg>',
  boombow: '<svg viewBox="0 0 64 32"><path fill-rule="evenodd" d="M31.8 16.7L31.8 17.6L32.5 17.6L32.5 16.7zM25.7 13.2L25.2 13.4L25.2 13.8L25.4 14.2L25.8 14.2L26.2 14.0L26.2 13.6L26.0 13.2zM33.3 2.0L32.8 2.2L32.4 2.6L28.8 3.6L25.5 7.0L23.9 11.1L21.8 11.2L21.5 14.2L21.1 14.6L19.5 14.6L19.5 19.0L21.4 19.0L21.6 20.8L23.9 20.9L25.5 25.0L28.8 28.4L32.4 29.4L32.8 29.8L33.3 30.0L33.8 29.8L34.1 29.5L34.1 28.6L33.8 28.3L33.3 28.2L32.6 28.3L25.1 21.1L24.8 20.3L24.4 20.4L24.2 20.2L24.6 17.3L31.4 17.3L31.4 16.9L24.7 16.9L24.7 16.7L26.2 16.7L26.3 16.2L40.5 16.2L40.5 16.8L41.2 16.8L44.5 16.1L44.4 15.8L41.2 15.2L40.5 15.2L40.5 15.8L26.3 15.8L26.2 15.3L24.8 15.3L24.6 11.8L24.8 11.7L25.1 10.9L32.6 3.7L33.3 3.8L33.8 3.7L34.1 3.4L34.1 2.5L33.8 2.2zM25.5 22.0L25.8 21.9L31.9 27.8L31.9 28.0L29.5 27.5L26.4 24.4zM31.9 4.0L31.9 4.2L25.8 10.1L25.5 10.0L26.4 7.6L29.5 4.5z"/></svg>',
  grapple: '<svg viewBox="0 0 64 32"><path fill-rule="evenodd" d="M58.2 13.7L58.0 13.7L57.4 16.1L57.9 16.2L58.7 13.9zM9.5 9.9L9.5 11.6L14.5 11.6L14.5 9.9zM57.1 9.8L56.7 10.2L58.9 13.3L59.4 12.9zM4.7 20.0L14.4 18.9L15.4 18.9L13.8 29.3L18.4 30.0L21.0 22.8L21.3 22.6L21.3 21.8L22.3 19.2L24.9 19.2L25.2 21.5L26.0 21.5L26.1 19.2L35.0 19.5L35.4 16.9L47.9 16.9L47.9 17.4L50.1 17.4L50.1 16.1L50.6 16.0L50.6 14.3L54.6 14.3L54.7 15.2L56.9 15.2L56.9 12.4L54.7 12.4L54.6 13.3L50.6 13.3L50.6 11.6L50.1 11.6L50.1 10.2L49.0 10.2L49.0 7.9L47.9 7.9L47.9 10.8L36.3 10.8L36.2 10.4L31.0 10.4L31.6 7.7L31.1 5.4L30.0 3.7L28.2 2.5L26.0 2.0L23.7 2.5L22.1 3.6L20.9 5.4L20.4 7.8L21.0 10.4L15.9 10.3L15.6 12.2L10.6 12.7L9.1 12.7L9.0 12.9L4.6 13.3z"/></svg>',
  keycard: '<svg viewBox="0 0 64 32"><rect x="16" y="4" width="30" height="24" rx="3"/></svg>',
  pickaxe: '<svg viewBox="0 0 64 32"><path d="M14 4c12-4 26-2 36 6l-3 3c-6-4-12-6-17-6L16 30h-6L26 8c-4 0-8 0-12 2z"/></svg>',
  bandage: '<svg viewBox="0 0 64 32"><rect x="18" y="6" width="28" height="20" rx="10"/></svg>',
  frag: '<svg viewBox="0 0 64 32"><path d="M27 5h9l5 3-1 2-5-2v3a9.5 9.5 0 1 1-8 0V8h-2V5zM23 20h18v-2H23z" fill-rule="evenodd"/></svg>',
  choc: '<svg viewBox="0 0 64 32"><path d="M32 9a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM32 2a14 14 0 0 1 14 14h-3A11 11 0 0 0 32 5zm0 28a14 14 0 0 1-14-14h3a11 11 0 0 0 11 11z"/></svg>',
  fumi: '<svg viewBox="0 0 64 32"><path d="M28 3h8v4h-8zM25 8h14v21H25zM25 14h14v3H25zM12 10c4-5 9 0 5 3s0 6 4 4M52 10c-4-5-9 0-5 3s0 6-4 4" fill-rule="evenodd"/></svg>',
  medkit: '<svg viewBox="0 0 64 32"><path d="M16 6h32v20H16zM29 9v5h-5v4h5v5h6v-5h5v-4h-5V9z" fill-rule="evenodd"/></svg>',
  shieldS: '<svg viewBox="0 0 64 32"><circle cx="32" cy="19" r="10"/><rect x="29" y="3" width="6" height="7"/></svg>',
  shieldL: '<svg viewBox="0 0 64 32"><path d="M24 4h16v6l6 8v12H18V18l6-8z"/></svg>',
};
function updateHotbar() {
  if (!player) return;
  const hb = $('hotbar');
  hb.innerHTML = player.slots.map((s, i) => {
    if (!s) return IS_TOUCH ? '<button type="button" class="slot" disabled aria-label="Emplacement vide"></button>' : `<div class="slot"><span class="num">${i + 1}</span></div>`;
    const r = s.kind === 'weapon' ? s.rarity : (s.id === 'shieldL' || s.id === 'medkit') ? 2 : 1;
    const nm = s.kind === 'weapon' ? WEAPONS[s.id].name : CONSUM[s.id].name;
    const cnt = s.kind === 'consum' ? `<span class="cnt">${s.count}</span>` : s.kind === 'weapon' && s.id !== 'pickaxe' ? `<span class="cnt">${s.mag}</span>` : '';
    const tag = IS_TOUCH ? 'button' : 'div';
    const attrs = IS_TOUCH ? `type="button" aria-label="${nm}" aria-pressed="${i === player.cur && !buildMode}"` : '';
    return `<${tag} ${attrs} class="slot r${s.id === 'pickaxe' ? 0 : r} ${i === player.cur && !buildMode ? 'sel' : ''}"><span class="num">${i + 1}</span>${cnt}${ICONS[s.id] || ''}<span class="nm">${nm}</span></${tag}>`;
  }).join('');
}
function updateBuildBar() {
  $('buildbar').classList.toggle('on', buildMode);
  document.querySelectorAll('.bpiece').forEach((e) => e.classList.toggle('sel', e.dataset.p === buildPiece));
  document.querySelectorAll('#tPieces .tp').forEach(e => {
    const selected = e.dataset.p === buildPiece;
    e.classList.toggle('sel', selected); e.setAttribute('aria-pressed', String(selected));
  });
}
function updateHUDStatic() {
  if (!player) return;
  // le compteur affiche matShown, qui suit player.mats avec le léger
  // retard des matériaux en cours d'aspiration (ils volent en arc vers
  // le compteur) ; une dépense recolle immédiatement, sans attendre,
  // et un gain direct (bois de départ, debug) saute le vol.
  for (const m of MAT_ORDER) {
    if (player.mats[m] < matShown[m]) matShown[m] = player.mats[m];
    else if (player.mats[m] > matShown[m] + matPending[m]) matShown[m] = player.mats[m] - matPending[m];
    matEl(m).textContent = matShown[m];
  }
  document.querySelectorAll('.mat').forEach((e) => e.classList.toggle('sel', e.dataset.mat === player.matSel));
}
// ---------------------------------------------------------------------
// Aspiration du loot : les matériaux récoltés ne s'affichent pas d'un coup,
// ils volent en arc (Bézier quadratique) depuis le point de récolte jusqu'à
// leur compteur HUD, qui pulse à chaque arrivée. Le total affiché rattrape
// la valeur réelle au fil des arrivées.
// ---------------------------------------------------------------------
const matShown = { wood: 0, stone: 0, metal: 0 };
const matPending = { wood: 0, stone: 0, metal: 0 }; // en vol vers le compteur
const matFlights = [];
const matTickT = { v: -1 };
const MAT_ICON = {
  wood: '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="6" rx="1"/><rect x="2" y="13" width="20" height="6" rx="1"/></svg>',
  stone: '<svg viewBox="0 0 24 24"><rect x="2" y="4" width="9" height="7" rx="1"/><rect x="13" y="4" width="9" height="7" rx="1"/><rect x="6" y="13" width="12" height="7" rx="1"/></svg>',
  metal: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="7" cy="7" r="1.3"/><circle cx="17" cy="7" r="1.3"/><circle cx="7" cy="17" r="1.3"/><circle cx="17" cy="17" r="1.3"/></svg>',
};
function matEl(mat) { return $('mat' + mat[0].toUpperCase() + mat.slice(1)); }
const _mfp = new THREE.Vector3();
function matGain(mat, n, from) {
  stats.harvested += n;
  matFly(mat, n, from);
}
function matFly(mat, n, from) {
  const layer = $('matFly');
  if (!layer || !player || !player.alive || state !== 'playing') { if (player) { matShown[mat] = player.mats[mat]; matPending[mat] = 0; updateHUDStatic(); } return; }
  // point de départ écran : le point de récolte projeté (bord de l'écran si derrière la caméra)
  let sx = innerWidth / 2, sy = innerHeight * 0.6;
  if (from) {
    _mfp.set(from.x, from.y, from.z).project(camera);
    if (_mfp.z < 1) { sx = (_mfp.x * 0.5 + 0.5) * innerWidth; sy = (-_mfp.y * 0.5 + 0.5) * innerHeight; }
  }
  sx = Math.min(innerWidth - 30, Math.max(30, sx)); sy = Math.min(innerHeight - 30, Math.max(30, sy));
  // cible : le centre du compteur concerné
  const dst = matEl(mat).getBoundingClientRect();
  const tx = dst.left + dst.width / 2, ty = dst.top + dst.height / 2;
  const k = Math.max(2, Math.min(5, 2 + Math.floor(n / 8)));
  const per = Math.floor(n / k);
  matPending[mat] += n;
  for (let i = 0; i < k; i++) {
    const d = document.createElement('div');
    d.className = 'mf mf-' + mat;
    d.innerHTML = MAT_ICON[mat];
    layer.appendChild(d);
    matFlights.push({
      d, mat, amt: i === k - 1 ? n - per * (k - 1) : per,
      t: -i * 0.055, dur: 0.5 + i * 0.045,
      sx, sy: sy - i * 5, tx, ty,
      cx: (sx + tx) / 2 + (MR() - 0.5) * 170, cy: Math.min(sy, ty) - 90 - MR() * 80,
    });
  }
}
function updateMatFly(dt) {
  if (!matFlights.length) return;
  const flush = !player.alive || state !== 'playing';
  for (let i = matFlights.length - 1; i >= 0; i--) {
    const f = matFlights[i];
    if (flush) { // fin de partie : tout arrive d'un coup
      matShown[f.mat] = Math.min(player.mats[f.mat], matShown[f.mat] + f.amt);
      matPending[f.mat] = Math.max(0, matPending[f.mat] - f.amt);
      f.d.remove(); matFlights.splice(i, 1); continue;
    }
    f.t += dt;
    if (f.t < 0) { f.d.style.opacity = 0; continue; }
    const kk = f.t / f.dur;
    if (kk >= 1) { // arrivée : le compteur pulse et monte
      matShown[f.mat] = Math.min(player.mats[f.mat], matShown[f.mat] + f.amt);
      matPending[f.mat] = Math.max(0, matPending[f.mat] - f.amt);
      const el = matEl(f.mat);
      el.textContent = matShown[f.mat];
      el.parentElement.classList.remove('pulse'); void el.parentElement.offsetWidth; el.parentElement.classList.add('pulse');
      if (gameT - matTickT.v > 0.09) { matTickT.v = gameT; sfx('plip', 0.22); }
      f.d.remove(); matFlights.splice(i, 1); continue;
    }
    const e = Math.pow(kk, 1.6); // accélère en approche : effet d'aspiration
    const u = 1 - e;
    const x = u * u * f.sx + 2 * u * e * f.cx + e * e * f.tx;
    const y = u * u * f.sy + 2 * u * e * f.cy + e * e * f.ty;
    f.d.style.opacity = Math.min(1, f.t * 10);
    f.d.style.transform = `translate(${x}px,${y}px) scale(${1 - e * 0.35})`;
  }
  if (flush) updateHUDStatic();
}
let centerT = 0;
// carte d'élimination (nom, arme, distance, XP) + séries rapprochées (double, triple…)
const STREAK_NAMES = ['', '', 'DOUBLE ÉLIMINATION', 'TRIPLE ÉLIMINATION', 'QUADRUPLE ÉLIMINATION'];
const UI = { streakN: 0, streakT: 0 };
const SKULL_SVG = '<svg viewBox="0 0 24 24"><path d="M12 2C7 2 3.5 5.6 3.5 10.2c0 2.6 1.2 4.6 3 5.9V19a1 1 0 0 0 1 1h1.5v-2h2v2h2v-2h2v2h1.5a1 1 0 0 0 1-1v-2.9c1.8-1.3 3-3.3 3-5.9C20.5 5.6 17 2 12 2zm-3.6 11.2a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2zm7.2 0a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2z"/></svg>';
function restartAnim(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function showElimCard(t, wname, alive) {
  const now = gameT; UI.streakN = now - UI.streakT < 7 ? UI.streakN + 1 : 1; UI.streakT = now;
  const dist = Math.round(t.pos.distanceTo(player.pos)), head = !!t.lastHead;
  const c = $('elimCard');
  c.innerHTML = `<div class="ec-ico">${SKULL_SVG}</div><div class="ec-txt"><small>${head ? 'TIR À LA TÊTE · ' : ''}ÉLIMINATION</small><b>${t.name}</b><em>${wname || 'Élimination'} · ${dist} m · ${alive} restants</em></div><div class="ec-xp">+250</div>`;
  c.classList.toggle('head', head); restartAnim(c, 'on');
  // la consigne passagère du centre laisse la place à la carte d'élimination
  if (centerT > 0) { centerT = 0; $('centerMsg').style.opacity = 0; }
  if (IS_TOUCH) $('poiBanner').classList.remove('on'); // petit écran : le bandeau de zone s'efface aussi
  // les séries (DOUBLÉ, TRIPLÉ…) sont annoncées par les médailles de play.js
  const k = $('killsN'); if (k) restartAnim(k.closest('.count') || k, 'bump');
}
// notification de ramassage avec la couleur de rareté ; son spécial pour épique et mieux
function pickToast(it) {
  if (!it || (it.kind !== 'weapon' && it.kind !== 'consum')) return;
  const r = it.kind === 'weapon' ? it.rarity : (it.id === 'shieldL' || it.id === 'medkit') ? 2 : 1;
  const R = RAR[r], nm = it.kind === 'weapon' ? WEAPONS[it.id].name : CONSUM[it.id].name;
  const box = $('pickToasts'); const d = document.createElement('div');
  d.className = 'ptoast' + (r >= 3 ? ' hi' : ''); d.style.setProperty('--rc', R.css);
  d.innerHTML = `<div class="pt-ico">${ICONS[it.id] || ''}</div><div><small>${R.name}${it.kind === 'consum' ? ' · ×' + it.count : ''}</small><b>${nm}</b></div>`;
  box.prepend(d); while (box.children.length > 3) box.lastChild.remove();
  setTimeout(() => d.remove(), 2900);
  if (r >= 3) sfx('rare', 0.45);
}
function uiShieldBreak() { const b = $('bars'); restartAnim(b, 'sbreak'); restartAnim($('shieldBreak'), 'on'); }
function showCenter(title, sub, dur = 2) {
  const c = $('centerMsg'); c.innerHTML = `${title}${sub ? `<small>${sub}</small>` : ''}`; c.style.opacity = 1; centerT = dur;
}
let hudAcc = 0, lastSlotsSig = '', heartT = 0;
function updateHUD(dt) {
  if (!player) return;
  touchSyncFn?.();
  updateMatFly(dt);
  if (hmT > 0) { hmT -= dt; if (hmT <= 0) $('hitmarker').style.opacity = 0; }
  if (centerT > 0) { centerT -= dt; if (centerT <= 0) $('centerMsg').style.opacity = 0; }
  hurtFlash = Math.max(0, hurtFlash - dt);
  $('vignette').style.opacity = Math.min(1, hurtFlash * 1.4);
  $('hud').classList.toggle('dead', !player.alive);
  { // presque mort : pulsation rouge et battement de cœur
    const lo = player.alive && !player.downed && state === 'playing' ? clamp((36 - player.hp) / 24, 0, 1) : 0; heartT -= dt;
    $('lowHp').style.opacity = lo ? (lo * (0.55 + 0.45 * Math.pow(Math.max(0, Math.sin(gameT * 5.2)), 3))).toFixed(2) : 0;
    if (lo > 0.25 && heartT <= 0) { heartT = 1.05; sfx('heart', 0.25 + lo * 0.4); }
    const dg = $('dodgeUI'), cd = player.dodgeCd > 0 ? 1 - player.dodgeCd / DODGE_CD : 1; dg.classList.toggle('on', cd < 1 && player.alive); if (cd < 1) dg.style.setProperty('--k', cd.toFixed(3));
  }
  $('hud').classList.toggle('downed', !!player.downed);
  updateVehicleHUD();
  hurtDirT = Math.max(0, hurtDirT - dt);
  const dd = $('dmgDir'); dd.style.opacity = Math.min(1, hurtDirT * 1.5);
  if (hurtDirT > 0) dd.style.transform = `rotate(${(-(hurtDir - camYaw - Math.PI)) * 180 / Math.PI}deg)`;
  $('stormOverlay').style.opacity = player.inStorm && player.alive ? 1 : 0;
  $('scope').style.display = scopeOn ? 'block' : 'none';
  $('crosshair').style.display = scopeOn || player.mode === 'bus' ? 'none' : 'block';
  // crosshair spread
  const W = weaponOf(player);
  let g = 9;
  if (W && !W.melee) g = 6 + ((mouse.r ? W.ads : W.spread) + player.bloom) * 260;
  $('crosshair').style.setProperty('--g', Math.min(40, g) + 'px');
  hudAcc += dt;
  if (hudAcc < 0.1) return;
  hudAcc = 0;
  { // the trail lags behind the fill (CSS transition delay) to show how much a hit took
    const hp = Math.max(0, Math.ceil(player.hp)), sh = Math.ceil(player.shield);
    $('hpFill').style.width = $('hpTrail').style.width = hp + '%'; $('hpTxt').innerHTML = `${hp}<small>/100</small>`;
    $('shieldFill').style.width = $('shieldTrail').style.width = sh + '%'; $('shieldTxt').innerHTML = `${sh}<small>/100</small>`;
    const bs = $('bars').classList; bs.toggle('low', hp <= 30 && hp > 15); bs.toggle('crit', hp <= 15); bs.toggle('shFull', sh >= 100); bs.toggle('shEmpty', sh <= 0);
    // éclat quand la vie ou le bouclier remonte (soin, potion, recharge)
    if (UI.lastHp !== undefined && hp > UI.lastHp) restartAnim($('bars'), 'healH');
    if (UI.lastSh !== undefined && sh > UI.lastSh) restartAnim($('bars'), 'healS');
    UI.lastHp = hp; UI.lastSh = sh;
  }
  { let n = 0; for (const c of chars) if (c.alive && !c.hench) n++; $('aliveN').textContent = n; }
  $('killsN').textContent = player.kills;
  { let tk = 0; for (const c of chars) if (!c.hench && c.team === player.team) tk += c.kills; $('teamKillsN').textContent = tk; }
  updateTeamHUD();
  updateHUDStatic();
  const it = player.item;
  if (buildMode) $('ammoInfo').innerHTML = `${player.mats[player.matSel]} <small>${player.matSel === 'wood' ? 'bois' : player.matSel === 'stone' ? 'pierre' : 'métal'} · ${keyLabel(BIND.matCycle)} changer · clic droit</small>`;
  else if (it && it.kind === 'weapon' && it.id !== 'pickaxe') { const Wd = WEAPONS[it.id]; $('ammoInfo').innerHTML = `<span class="wn" style="color:${RAR[it.rarity].css}">${Wd.name}</span>` + (player.reloading > 0 ? `<small>Rechargement…</small>` : IS_TOUCH ? `<span class="touch-ammo-values">${it.mag}<small>/ ${player.ammo[Wd.ammo]}</small></span>` : `${it.mag} <small>/ ${player.ammo[Wd.ammo]}</small>`); }
  else $('ammoInfo').innerHTML = '';
  const sig = player.slots.map((s) => s ? (s.id + (s.mag ?? '') + (s.count ?? '')) : '-').join() + player.cur + buildMode;
  if (sig !== lastSlotsSig) { lastSlotsSig = sig; updateHotbar(); }
  // storm text
  let st = '';
  if (storm.phase === -1) st = 'Zone en préparation';
  else if (storm.phase >= PHASES.length) st = 'Zone finale';
  else { const s = Math.max(0, Math.ceil(storm.timer)); const tt = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; st = storm.stage === 'wait' ? `Fermeture dans ${tt}` : `Se referme · ${tt}`; }
  { const mt = st.match(/\d+:\d\d/); const si = $('stormInfo'); $('stormText').textContent = mt ? mt[0] : '--'; si.title = st; si.dataset.full = st; }
  $('stormInfo').classList.toggle('closing', storm.phase >= 0 && storm.phase < PHASES.length && storm.stage !== 'wait');
  // prompt
  const pr = $('prompt');
  if (player.alive && player.downed) { pr.style.display = 'block'; pr.innerHTML = player.reviveBy ? `${player.reviveBy.name} te relève…` : 'À TERRE · rampe vers un coéquipier'; }
  else if (player.alive && player.reviving) pr.style.display = 'none'; // la barre de réanimation porte déjà l'info
  else if (player.alive && player.mode === 'ground') {
    const t = nearestInteract();
    if (t) { pr.style.display = 'block'; pr.innerHTML = `<kbd>${keyLabel(BIND.interact)}</kbd> ${t.type === 'bench' || t.type === 'board' || t.type === 'zip' ? play.prompt(t) : t.type === 'revive' ? (player.reviving === t.c ? `Annuler la réanimation de ${t.c.name}` : `Réanimer ${t.c.name}`) : t.type === 'drop' ? 'Ouvrir le largage' : t.type === 'chest' ? 'Ouvrir le coffre' : t.type === 'door' ? (t.dr.open ? 'Fermer la porte' : 'Ouvrir la porte') : t.type === 'ammo' ? 'Ouvrir la caisse de munitions' : t.type === 'vault' ? (player.keycards && player.keycards[t.v.poi.key] ? 'Ouvrir le coffre-fort' : `Coffre-fort · carte de ${t.v.poi.name} requise`) : t.type === 'booth' ? (player.disguise ? 'Retirer le déguisement' : `Enfiler la tenue : ${SHADOW_OUTFITS[t.b.outfit || 'agent'].name}`) : t.type === 'vehicle' ? (t.v.kind === 'car' ? 'Conduire la voiture' : 'Piloter le bateau') : 'Ramasser ' + itemLabel(t.L.item) + weaponCard(t.L.item)}`; }
    else pr.style.display = 'none';
  } else if (player.alive && player.mode === 'drive') { pr.style.display = 'block'; pr.innerHTML = `<kbd>${keyLabel(BIND.interact)}</kbd> Descendre · ${Math.round(Math.abs(player.vehicle.speed) * 3.6)} km/h`; }
  else pr.style.display = 'none';
  const ub = $('useBar');
  ub.classList.toggle('revive', !!(player.downed || player.reviving));
  if (player.downed) { ub.style.display = 'block'; if (player.reviveBy) { $('useLabel').textContent = 'Réanimation'; $('useFill').style.width = (player.reviveT / REVIVE_T * 100) + '%'; } else { $('useLabel').textContent = `Saignement · ${Math.ceil(player.downHp / BLEED)} s`; $('useFill').style.width = Math.max(0, player.downHp) + '%'; } }
  else if (player.reviving) { ub.style.display = 'block'; $('useLabel').textContent = `Réanimation de ${player.reviving.name} · ${keyLabel(BIND.interact)} annuler`; $('useFill').style.width = (player.reviving.reviveT / REVIVE_T * 100) + '%'; }
  else if (player.using) { ub.style.display = 'block'; $('useLabel').textContent = CONSUM[player.using.item.id].name + '…'; $('useFill').style.width = (player.using.t / player.using.dur * 100) + '%'; }
  else if (player.reloading > 0 && W && !W.melee) { ub.style.display = 'block'; $('useLabel').textContent = 'Rechargement'; $('useFill').style.width = (100 - player.reloading / (W.reload * RAR[player.item.rarity].reload) * 100) + '%'; }
  else ub.style.display = 'none';
  $('busHint').style.display = player.mode === 'bus' ? 'block' : 'none';
}

// Minimap — carte pré-rendue haute résolution (1024px) : relief ombré
// (hillshade lumière nord-ouest), biomes, forêts mouchetées, écume sur la
// ligne de rivage, empreintes des bâtiments (dont ceux des POI espions).
const mapCanvas = document.createElement('canvas'); mapCanvas.width = mapCanvas.height = 1024;
{
  const g = mapCanvas.getContext('2d');
  const N = 1024, S = WORLD_R * 2 + 40;
  const img = g.createImageData(N, N);
  const H = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++)
    H[j * N + i] = terrainH((i / N - 0.5) * S, (j / N - 0.5) * S);
  const step = S / N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const h = H[j * N + i];
    const x = (i / N - 0.5) * S, z = (j / N - 0.5) * S;
    let r, gg, b;
    const mrs = riverSurfAt(x, z);
    if (mrs !== null && h < mrs) { r = 58; gg = 162; b = 218; } // rivière, lac et bassin
    else if (h < 0) {
      const d = clamp(-h / 6, 0, 1);
      r = 36 - d * 12; gg = 150 - d * 46; b = 205 - d * 38;
      if (h > -0.55) { r += 70; gg += 60; b += 42; } // écume près de la rive
    } else if (h < 1.6) { r = 236; gg = 216; b = 150; }
    else if (h > 40) { r = 235; gg = 240; b = 250; }
    else if (h > 26) { r = 140; gg = 145; b = 150; }
    else {
      const n = fbm(x * 0.05, z * 0.05); r = 100 - n * 20; gg = 190 - n * 30; b = 70;
      const bw = biomeW(x, z);
      r = lerp(r, 232, bw.desert); gg = lerp(gg, 196, bw.desert); b = lerp(b, 120, bw.desert);
      r = lerp(r, 50, bw.forest * 0.6); gg = lerp(gg, 140, bw.forest * 0.6); b = lerp(b, 60, bw.forest * 0.6);
      r = lerp(r, 236, bw.snow); gg = lerp(gg, 242, bw.snow); b = lerp(b, 250, bw.snow);
      // feuillage sombre moucheté dans les forêts
      if (bw.forest > 0.35 && h < 32 && vnoise(i * 0.77 + 13, j * 0.77 + 31) > 0.82) { r *= 0.55; gg *= 0.68; b *= 0.55; }
    }
    if (h >= 0) {
      // relief : lumière venant du nord-ouest (pentes exposées éclaircies)
      const hx = (H[j * N + Math.min(N - 1, i + 1)] - H[j * N + Math.max(0, i - 1)]) / (2 * step);
      const hz = (H[Math.min(N - 1, j + 1) * N + i] - H[Math.max(0, j - 1) * N + i]) / (2 * step);
      const sh = clamp(1 + (hx + hz) * 0.4, 0.55, 1.45);
      r *= sh; gg *= sh; b *= sh;
    }
    const k = (j * N + i) * 4; img.data[k] = r; img.data[k + 1] = gg; img.data[k + 2] = b; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // empreintes des bâtiments : maisons destructibles (brun) et structures des
  // POI espions, indestructibles (gris acier) — pont de La Plateforme inclus
  for (const s of structs) {
    if (s.kind !== 'house') continue;
    const x = (s.minX / S + 0.5) * N, z = (s.minZ / S + 0.5) * N;
    const w = Math.max(1, (s.maxX - s.minX) / S * N), d = Math.max(1, (s.maxZ - s.minZ) / S * N);
    g.fillStyle = s.indestructible ? 'rgba(52,62,78,.92)' : 'rgba(110,84,58,.92)';
    g.fillRect(x, z, w, d);
    g.strokeStyle = s.indestructible ? 'rgba(170,190,210,.55)' : 'rgba(60,44,28,.6)';
    g.lineWidth = 0.6;
    g.strokeRect(x, z, w, d);
  }
  // piste du circuit et ponts
  if (circuit) {
    g.strokeStyle = 'rgba(58,60,64,.95)'; g.lineWidth = Math.max(2, circuit.HW * 2 / S * N); g.beginPath();
    for (let i = 0; i <= 240; i++) { const p = circuit.at(i / 240); const x = (p.x / S + 0.5) * N, z = (p.z / S + 0.5) * N; if (i) g.lineTo(x, z); else g.moveTo(x, z); }
    g.closePath(); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1; g.stroke();
  }
  mapCanvas.S = S; mapCanvas.N = N;
}
const mm = $('minimap').getContext('2d');
// Grande carte zoomable : la molette grossit la carte (centrée sur le curseur),
// le glisser-déplacer la fait défiler, le clic place un marqueur.
const bigView = { cx: 0, cz: 0, w: WORLD_R * 2 + 30 };
function clampBigView() {
  const lim = WORLD_R + 20;
  bigView.cx = Math.max(-lim, Math.min(lim, bigView.cx));
  bigView.cz = Math.max(-lim, Math.min(lim, bigView.cz));
}
const bigmapCanvas = $('bigmapCanvas');
let bmDrag = null;
bigmapCanvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const r = bigmapCanvas.getBoundingClientRect();
  const oldW = bigView.w;
  const mx = ((e.clientX - r.left) / r.width - 0.5) * oldW + bigView.cx;
  const mz = ((e.clientY - r.top) / r.height - 0.5) * oldW + bigView.cz;
  const nw = Math.max(140, Math.min(WORLD_R * 2 + 30, oldW * Math.exp(e.deltaY * 0.0014)));
  bigView.cx = mx - (mx - bigView.cx) * (nw / oldW);
  bigView.cz = mz - (mz - bigView.cz) * (nw / oldW);
  bigView.w = nw;
  clampBigView();
  if (bigmapOpen) drawMap(bm, 720, bigView.cx, bigView.cz, bigView.w, true);
}, { passive: false });
bigmapCanvas.addEventListener('mousedown', (e) => {
  bmDrag = { x: e.clientX, y: e.clientY, cx: bigView.cx, cz: bigView.cz, moved: false };
});
window.addEventListener('mousemove', (e) => {
  if (!bmDrag || !bigmapOpen) return;
  const dx = e.clientX - bmDrag.x, dy = e.clientY - bmDrag.y;
  if (Math.hypot(dx, dy) > 4) bmDrag.moved = true;
  if (bmDrag.moved) {
    const r = bigmapCanvas.getBoundingClientRect();
    const s = r.width / bigView.w;
    bigView.cx = bmDrag.cx - dx / s;
    bigView.cz = bmDrag.cz - dy / s;
    clampBigView();
    drawMap(bm, 720, bigView.cx, bigView.cz, bigView.w, true);
  }
});
window.addEventListener('mouseup', (e) => {
  if (!bmDrag) return;
  const drag = bmDrag; bmDrag = null;
  if (drag.moved || !bigmapOpen) return;
  const r = bigmapCanvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width - 0.5) * bigView.w + bigView.cx;
  const z = ((e.clientY - r.top) / r.height - 0.5) * bigView.w + bigView.cz;
  setMarker(x, z);
});
const bm = $('bigmapCanvas').getContext('2d');
function w2m(x, z, cx, cz, scale, size) { return [(x - cx) * scale + size / 2, (z - cz) * scale + size / 2]; }
// Icône de POI dessiné à la main : forme dédiée pour chaque POI espion
// (derrick, aileron, yacht, crâne, étoile), point blanc pour les autres.
function drawPOIIcon(ctx, p, x, z, s) {
  ctx.save(); ctx.translate(x, z);
  ctx.lineWidth = Math.max(1, s * 0.16); ctx.strokeStyle = '#0a2a4a';
  ctx.fillStyle = p.spy ? '#ffd23f' : '#ffffff';
  if (p.key === 'rig') { // derrick de forage
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s, s); ctx.lineTo(-s, s); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(0, s); ctx.stroke();
  } else if (p.key === 'shark') { // aileron de requin
    ctx.beginPath(); ctx.moveTo(-s, s); ctx.quadraticCurveTo(0, -s, s * 0.5, s); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (p.key === 'yacht') { // coque + voile
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.6, s * 0.3); ctx.lineTo(0, s * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillRect(-s, s * 0.3, 2 * s, s * 0.5); ctx.strokeRect(-s, s * 0.3, 2 * s, s * 0.5);
  } else if (p.key === 'grotto') { // crâne
    ctx.beginPath(); ctx.arc(0, 0, s * 0.85, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0a2a4a';
    ctx.beginPath(); ctx.arc(-s * 0.32, -s * 0.12, s * 0.2, 0, 7); ctx.arc(s * 0.32, -s * 0.12, s * 0.2, 0, 7); ctx.fill();
    ctx.fillRect(-s * 0.1, s * 0.28, s * 0.2, s * 0.3);
  } else if (p.key === 'agency') { // étoile de l'Agence
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const rr = i % 2 ? s * 0.45 : s; const a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else { // lieu classique
    ctx.beginPath(); ctx.arc(0, 0, s * 0.5, 0, 7); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}
function drawMap(ctx, size, cx, cz, viewW, full) {
  const S = mapCanvas.S, N = mapCanvas.N, scale = size / viewW;
  ctx.save(); ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#12406b'; ctx.fillRect(0, 0, size, size);
  const sx = ((cx - viewW / 2) / S + 0.5) * N, sz = ((cz - viewW / 2) / S + 0.5) * N, sw = viewW / S * N;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(mapCanvas, sx, sz, sw, sw, 0, 0, size, size);
  // grille discrète (grande carte : 100 m)
  if (full) {
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1;
    const g0 = Math.ceil(-viewW / 2 / 100) * 100;
    for (let gx = g0; gx <= viewW / 2; gx += 100) { const [x] = w2m(gx, 0, cx, cz, scale, size); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, size); ctx.stroke(); }
    for (let gz = g0; gz <= viewW / 2; gz += 100) { const [, z] = w2m(0, gz, cx, cz, scale, size); ctx.beginPath(); ctx.moveTo(0, z); ctx.lineTo(size, z); ctx.stroke(); }
  }
  // tempête : dégradé violet + double liseré
  if (storm.phase >= 0) {
    const [scx, scz] = w2m(storm.cx, storm.cz, cx, cz, scale, size);
    const R = Math.max(0, storm.r * scale);
    const grd = ctx.createRadialGradient(scx, scz, R * 0.5, scx, scz, Math.max(R, size * 1.6));
    grd.addColorStop(0, 'rgba(120,40,220,.16)'); grd.addColorStop(0.8, 'rgba(110,30,210,.42)'); grd.addColorStop(1, 'rgba(95,20,195,.55)');
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.rect(0, 0, size, size); ctx.arc(scx, scz, R, 0, Math.PI * 2, true); ctx.fill();
    ctx.strokeStyle = '#d6b3ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(scx, scz, R, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(214,179,255,.4)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(scx, scz, Math.max(0, R - 4), 0, Math.PI * 2); ctx.stroke();
    if (storm.phase < PHASES.length) {
      const [nx, nz] = w2m(storm.nx, storm.nz, cx, cz, scale, size);
      // zone sûre suivante : anneau blanc net + halo pour bien la marquer
      ctx.save();
      ctx.shadowColor = 'rgba(255,255,255,.95)'; ctx.shadowBlur = 14;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(nx, nz, Math.max(2, storm.nr * scale), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(nx, nz, Math.max(2, storm.nr * scale), 0, Math.PI * 2); ctx.stroke();
      if (player.alive && Math.hypot(player.pos.x - storm.nx, player.pos.z - storm.nz) > storm.nr) {
        const [px, pz] = w2m(player.pos.x, player.pos.z, cx, cz, scale, size);
        ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.moveTo(px, pz); ctx.lineTo(nx, nz); ctx.stroke(); ctx.setLineDash([]);
      }
    }
  }
  if (full) {
    ctx.font = `800 ${Math.round(size / 30)}px "Barlow Condensed", sans-serif`; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
    ctx.fillText(document.getElementById('stormInfo').dataset.full || '', 14, 30);
  }
  // icônes des POI (toutes les cartes) + noms (grande carte)
  for (const p of POIS) {
    const [x, z] = w2m(p.x, p.z, cx, cz, scale, size);
    if (x < -24 || z < -24 || x > size + 24 || z > size + 24) continue;
    drawPOIIcon(ctx, p, x, z, full ? 10 : (p.spy ? 5.5 : 3.5));
    if (full) {
      ctx.font = `700 ${Math.round(size / 44)}px "Barlow Condensed", sans-serif`; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillText(p.name.toUpperCase(), x + 1, z + 15);
      ctx.fillStyle = p.spy ? '#ffd23f' : '#fff'; ctx.fillText(p.name.toUpperCase(), x, z + 14);
    }
  }
  // trajectoire du bus (pointillés) sur toutes les cartes
  if (bus.active) {
    const [a1, b1] = w2m(bus.start.x, bus.start.z, cx, cz, scale, size), [a2, b2] = w2m(bus.end.x, bus.end.z, cx, cz, scale, size);
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a1, b1); ctx.lineTo(a2, b2); ctx.stroke(); ctx.setLineDash([]);
  }
  // grande carte : nord + échelle
  if (full) {
    ctx.font = `800 ${Math.round(size / 26)}px "Barlow Condensed", sans-serif`; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 3;
    ctx.strokeText('N', size / 2, size / 26 + 8); ctx.fillStyle = '#fff'; ctx.fillText('N', size / 2, size / 26 + 8);
    const L = 100 * scale;
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.fillRect(18, size - 22, L, 3); ctx.fillRect(18, size - 26, 3, 8); ctx.fillRect(18 + L - 3, size - 26, 3, 8);
    ctx.font = `700 ${Math.round(size / 52)}px "Barlow Condensed", sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('100 m', 18 + L / 2, size - 30);
  } else {
    // mini-carte : rose nord discrète en haut
    ctx.font = '800 12px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 2.5;
    ctx.strokeText('N', size / 2, 14); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillText('N', size / 2, 14);
  }
  // ligne bleue pointillée vers le coffre-fort quand on a la carte
  for (const v of vaults) {
    if (v.open || !(player.keycards && player.keycards[v.poi.key])) continue;
    const [px, pz] = w2m(player.pos.x, player.pos.z, cx, cz, scale, size);
    const [vx, vz] = w2m(v.x, v.z, cx, cz, scale, size);
    ctx.setLineDash([7, 7]); ctx.strokeStyle = 'rgba(63,169,255,.95)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(px, pz); ctx.lineTo(vx, vz); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#0a2a4a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(vx, vz, 5, 0, 7); ctx.fill(); ctx.stroke();
  }
  play.drawMap(ctx, (x, z) => w2m(x, z, cx, cz, scale, size), full);
  for (const v of vehicles) { const [x, z] = w2m(v.pos.x, v.pos.z, cx, cz, scale, size); if (x < 0 || z < 0 || x > size || z > size) continue; ctx.fillStyle = v.kind === 'car' ? '#ff6a3d' : '#ffffff'; ctx.beginPath(); ctx.arc(x, z, full ? 4 : 3, 0, 7); ctx.fill(); }
  for (const m of mates) { if (!m.alive || m.mode === 'bus') continue; const [x, z] = w2m(m.pos.x, m.pos.z, cx, cz, scale, size); ctx.fillStyle = '#5fe3ff'; ctx.strokeStyle = '#003a55'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, z, 5, 0, 7); ctx.fill(); ctx.stroke(); }
  if (ping.on) { const [x, z] = w2m(ping.pos.x, ping.pos.z, cx, cz, scale, size); ctx.fillStyle = ping.kind === 'enemy' ? '#ff4d6a' : '#4fc3ff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, z, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  if (marker.on) { const [x, z] = w2m(marker.pos.x, marker.pos.z, cx, cz, scale, size); ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, z - 12); ctx.lineTo(x + 6, z - 4); ctx.lineTo(x, z + 2); ctx.lineTo(x - 6, z - 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  for (const d of drops) { if (d.opened) continue; const [x, z] = w2m(d.x, d.z, cx, cz, scale, size); ctx.fillStyle = '#3fa9ff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.fillRect(x - 5, z - 5, 10, 10); ctx.strokeRect(x - 5, z - 5, 10, 10); }
  // bus
  if (bus.active) { const [x, z] = w2m(bus.pos.x, bus.pos.z, cx, cz, scale, size); ctx.fillStyle = '#3fa9ff'; ctx.beginPath(); ctx.arc(x, z, 6, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.stroke(); }
  // player arrow
  const pp = player.mode === 'bus' ? bus.pos : player.pos;
  const [px, pz] = w2m(pp.x, pp.z, cx, cz, scale, size);
  ctx.translate(px, pz); ctx.rotate(-camYaw);
  ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
let mapAcc = 0;
function updateMaps(dt) {
  mapAcc += dt; if (mapAcc < 0.066) return; mapAcc = 0;
  const pp = player.mode === 'bus' ? bus.pos : player.pos;
  drawMap(mm, 200, pp.x, pp.z, player.mode === 'bus' ? 260 : 120, false);
  if (bigmapOpen) drawMap(bm, 720, bigView.cx, bigView.cz, bigView.w, true);
}

// =====================================================================
// Ghost update & world animation
// =====================================================================
function updateGhost() {
  for (const k in ghosts) ghosts[k].visible = false;
  if (!buildMode || !ghostTarget || !player.alive) return;
  const t = ghostTarget;
  let { cx, cz, d } = t;
  if (t.type === 'wall') [cx, cz, d] = normWall(cx, cz, d);
  const g = ghosts[t.type];
  pieceTransform(t.type, cx, cz, t.y, d, g);
  const exists = builds.has(buildKey(t.type, cx, cz, t.y, d));
  const tooHigh = buildTooHigh(t.type, t.y);
  g.material = tooHigh || player.mats[player.matSel] < BUILD_COST || exists || buildBlocked(t.type, cx, cz, t.y, d) ? GHOST_BAD : GHOST_MAT;
  g.visible = !exists || true;
}
function updateWorld(dt) {
  // cascade : grondement selon la distance, brume et écume au pied de la chute
  if (riverFX.foot) {
    const f = riverFX.foot, fd = camera.position.distanceTo(f);
    setFalls(state === 'playing' && !camUnderwater ? Math.pow(clamp(1 - fd / 95, 0, 1), 1.4) : 0);
    if (fd < 140 && (riverFX.mist -= dt) <= 0) {
      riverFX.mist = LOWQ ? 0.22 : 0.1;
      fx.smoke(f.x + rand(-2.8, 2.8), f.y + 0.1, f.z + rand(-1.2, 1.2), 1, { s: 2.4, spread: 1.4, up: 1.6, life: 2.4, hex: 0xf2f8ff, a: 0.2, vz: FALLS.dz * 0.8, vx: FALLS.dx * 0.8 });
      if (MR() < 0.5) burst(_v1.set(f.x + rand(-2.5, 2.5), f.y + 0.2, f.z + rand(-1, 1)), 0xf4fbff, 4, 3.5, 0.14, 1, 0.6);
    }
  }
  if (fallsCave.update && Math.hypot(camera.position.x - FALLS.x, camera.position.z - FALLS.z) < 60) fallsCave.update();
  // torchère de La Plateforme : flamme et lumière vivantes
  if (rigFlare) {
    rigFlare.light.intensity = 2.3 + Math.sin(gameT * 17) * 0.5 + Math.sin(gameT * 7.3) * 0.4;
    const s = 1 + Math.sin(gameT * 11) * 0.1 + Math.sin(gameT * 23) * 0.05;
    rigFlare.flame.scale.set(s, 1 + Math.sin(gameT * 9) * 0.12, s);
  }
  // animations des POI espions (cascade du Requin, barque, bouées, radar et
  // projecteurs de l'Agence)
  for (const a of spyFx) a(dt, gameT);
  for (const L of loot) {
    if (!L.alive) continue;
    L.t += dt;
    const lTh = terrainH(L.pos.x, L.pos.z);
    // dans la Grotte, le butin tombe sur les dalles rocheuses (colliders), pas sur le terrain au-dessus
    const lUnder = underGrotto(L.pos.x, L.pos.z, L.pos.y);
    if (L.vel.lengthSq() > 0.01 || L.pos.y > lTh + 0.05 || lUnder) {
      L.vel.y -= 20 * dt; L.pos.addScaledVector(L.vel, dt);
      let gy = lUnder ? -1e9 : lTh;
      queryCols(L.pos.x, L.pos.z, 0.6, tmpCols);
      for (const c of tmpCols) {
        if (!c.alive || c.type !== 'box' || c.passable) continue;
        const top = colTop(c, L.pos.x, L.pos.z);
        if (top <= L.pos.y + 0.5 && colOver(c, L.pos.x, L.pos.z, 0)) { if (top > gy) gy = top; continue; }
        // l'objet bute sur les murs et rebondit au lieu de les traverser
        if (L.pos.y + 0.5 > c.minY && L.pos.y < top && colPush(c, L.pos.x, L.pos.z, 0.3)) {
          L.pos.x += _push.x; L.pos.z += _push.z;
          const l = Math.hypot(_push.x, _push.z) || 1, nx = _push.x / l, nz = _push.z / l, vn = L.vel.x * nx + L.vel.z * nz;
          if (vn < 0) { L.vel.x -= 1.5 * vn * nx; L.vel.z -= 1.5 * vn * nz; }
        }
      }
      if (L.pos.y <= gy) {
        L.pos.y = gy;
        if (L.vel.y < -3) { L.vel.y *= -0.35; L.vel.x *= 0.6; L.vel.z *= 0.6; } // rebond
        else {
          // au sol : glisse et freine ; sur une pente raide, il dévale doucement
          L.vel.y = 0; L.vel.x *= Math.max(0, 1 - dt * 6); L.vel.z *= Math.max(0, 1 - dt * 6);
          if (gy === lTh && !lUnder) { const gx = terrainH(L.pos.x + 0.5, L.pos.z) - terrainH(L.pos.x - 0.5, L.pos.z), gz = terrainH(L.pos.x, L.pos.z + 0.5) - terrainH(L.pos.x, L.pos.z - 0.5); if (gx * gx + gz * gz > 0.36) { L.vel.x -= gx * 6 * dt; L.vel.z -= gz * 6 * dt; } }
          if (L.vel.lengthSq() < 0.02) L.vel.set(0, 0, 0);
        }
      }
    }
    L.model.rotation.y += dt * 1.4;
    L.model.position.y = 0.55 + Math.sin(L.t * 2.2) * 0.1;
  }
  chestHumT -= dt;
  // cascade de la Grotte : défilement de la texture + embruns au pied
  if (grottoWaterfallTex) {
    grottoWaterfallTex.offset.y -= dt * 0.85;
    if (grottoPoolPos && MR() < dt * 2.5) burst(_v1.set(grottoPoolPos.x + (MR() - 0.5) * 2.4, 0.1, grottoPoolPos.z + (MR() - 0.5) * 2.4), 0xbfe8ff, 2, 2.2, 0.09, 0.4, 0.5);
  }
  let nearC = null, nearD = 11;
  const pp = player.pos;
  for (const c of chests) {
    if (c.opened) continue;
    const dx = c.x - pp.x, dz = c.z - pp.z, d2 = dx * dx + dz * dz;
    if (d2 > 3600) { if (c.light.intensity) c.light.intensity = 0; continue; }
    const d = Math.sqrt(d2), near = clamp(1 - (d - 3) / 12, 0, 1);
    c.light.intensity = (0.4 + near * 2.6) * (1 + Math.sin(gameT * 5 + c.x) * 0.25);
    c.light.distance = 4 + near * 5;
    c.lid.position.y = 0.72 + Math.max(0, Math.sin(gameT * 9 + c.z)) * 0.05 * near;
    if (near > 0.3 && MR() < dt * 6 * near) burst(_v1.set(c.x + (MR() - 0.5), c.y + 0.9, c.z + (MR() - 0.5)), 0xffd23f, 1, 1.2, 0.07, -0.15, 0.9);
    if (d < nearD && Math.abs(c.y - pp.y) < 6) { nearD = d; nearC = c; }
  }
  if (nearC && chestHumT <= 0 && player.alive) { chestHumT = 1.5; sfxAt('hum', _v1.set(nearC.x, nearC.y, nearC.z), 1.6); }
  for (const t of tracers) if (t.life > 0) { t.life -= dt; t.m.material.opacity = Math.max(0, t.life / 0.07) * 0.9; if (t.life <= 0) t.m.visible = false; }
  if (flashT > 0) { flashT -= dt; if (flashT <= 0) { flash.visible = false; flashLight.intensity = 0; } }
  for (const s of buildList) if (s.shake > 0) { s.shake -= dt; }
}

// =====================================================================
// Supply drops
// =====================================================================
const drops = [];
const beamDropGeo = new THREE.CylinderGeometry(0.35, 0.35, 160, 10, 1, true); beamDropGeo.translate(0, 80, 0);
const beamDropMat = new THREE.MeshBasicMaterial({ color: 0x3fa9ff, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
function spawnSupplyDrop() {
  if (state !== 'playing') return;
  const p = randomLandPoint(storm.nx, storm.nz, Math.max(6, storm.nr * 0.7));
  const g = new THREE.Group();
  const crate = new THREE.Group();
  addBox(crate, 1.5, 1.2, 1.5, 0, 0.6, 0, matC(0x2f6fe8, { emissive: 0x0a2a70, emissiveIntensity: 0.4 }));
  addBox(crate, 1.56, 0.18, 1.56, 0, 1.15, 0, matC(0xffd23f, { metalness: 0.4, roughness: 0.4 }));
  addBox(crate, 1.56, 0.18, 1.56, 0, 0.1, 0, matC(0xffd23f, { metalness: 0.4, roughness: 0.4 }));
  addBox(crate, 0.2, 1.24, 1.56, 0, 0.6, 0, matC(0xffd23f));
  g.add(crate);
  // Grand ballon ovale qui porte la caisse.
  const balloon = makeBallon(2.9); balloon.position.y = 5.2; g.add(balloon);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cableBetween(g, x * 0.75, 1.24, z * 0.75, x * 2.0, 2.0, z * 2.0, 0.03, matC(0x333333));
  const light = { intensity: 2, distance: 10, color: 0x3fa9ff, y: 2, obj: g };
  g.position.set(p.x, 125, p.z); scene.add(g);
  const beam = new THREE.Mesh(beamDropGeo, beamDropMat); beam.position.set(p.x, terrainH(p.x, p.z), p.z); scene.add(beam);
  drops.push({ x: p.x, z: p.z, y: 125, mesh: g, balloon, beam, light, landed: false, opened: false });
  if (player.alive) { showCenter('LARGAGE EN APPROCHE', 'Repère le faisceau bleu sur la carte', 2.6); sfx('warn', 0.5); }
}
// A fixed number of real point lights follows the closest glowing chests / drops.
// Keeping the count constant means shaders never recompile when chests or drops appear, and each pixel only loops over a few lights.
const LIGHT_POOL = Array.from({ length: LOWQ ? 2 : 4 }, () => { const l = new THREE.PointLight(0xffffff, 0, 6); scene.add(l); return l; });
const _lc = [];
function updateLightPool() {
  _lc.length = 0;
  const pp = player ? player.pos : camera.position;
  for (const c of chests) if (!c.opened && c.light.intensity > 0) _lc.push(c.light);
  for (const d of drops) if (!d.opened && d.light.intensity > 0) _lc.push(d.light);
  for (const v of _lc) { const o = v.obj.position; v.d2 = (o.x - pp.x) ** 2 + (o.z - pp.z) ** 2; }
  _lc.sort((a, b) => a.d2 - b.d2);
  for (let i = 0; i < LIGHT_POOL.length; i++) {
    const L = LIGHT_POOL[i], v = _lc[i];
    if (!v) { L.intensity = 0; continue; }
    L.position.copy(v.obj.position); L.position.y += v.y; L.color.setHex(v.color); L.intensity = v.intensity; L.distance = v.distance;
  }
}
function updateDrops(dt) {
  for (const d of drops) {
    if (d.opened) continue;
    if (!d.landed) {
      d.y -= 5 * dt; d.sway = (d.sway || 0) + dt;
      d.mesh.rotation.z = Math.sin(d.sway * 1.3) * 0.08; d.mesh.rotation.x = Math.cos(d.sway * 1.1) * 0.06;
      let gy = terrainH(d.x, d.z), sup = null, sl = null;
      queryCols(d.x, d.z, 1, tmpCols);
      for (const c of tmpCols) {
        if (!c.alive) continue;
        if (d.x <= c.minX || d.x >= c.maxX || d.z <= c.minZ || d.z >= c.maxZ) continue;
        if (c.type === 'box') { if (c.maxY > gy && c.maxY < d.y + 0.5) { gy = c.maxY; sup = c; sl = null; } }
        else if (c.type === 'slope') {
          // toit à deux pentants : la caisse se pose sur la pente, pas dans la toiture
          const h = slopeH(c, d.x, d.z);
          if (h > gy && h < d.y + 0.5) { gy = h; sup = c; sl = c; }
        }
      }
      // le faisceau désigne la surface sur laquelle la caisse va se poser (toit inclus)
      if (d.beam) d.beam.position.y = gy;
      d.mesh.position.y = d.y; d.mesh.rotation.y += dt * 0.4;
      if (d.y <= gy) {
        d.y = gy; d.landed = true; d.sup = sup;
        const yaw = d.mesh.rotation.y; // cap capturé avant toute réorientation
        d.mesh.rotation.set(0, yaw, 0);
        if (sl) {
          // caisse posée à plat sur la pente du toit : on aligne sa base sur
          // la normale de pente (gradient signé — le second versant a une
          // amplitude négative), puis on conserve son cap autour de cet axe.
          const s = (sl.y1 - sl.y0) / (sl.e1 - sl.e0);
          const n = new THREE.Vector3(sl.axis === 'x' ? -s : 0, 1, sl.axis === 'z' ? -s : 0).normalize();
          const up = new THREE.Vector3(0, 1, 0);
          d.mesh.quaternion.setFromUnitVectors(up, n);
          d.mesh.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(up, yaw));
        }
        // le repère bleu a rempli son rôle : la caisse et sa lumière prennent le relais
        if (d.beam) { scene.remove(d.beam); d.beam = null; }
        sfxAt('land', d.mesh.position, 1); burst(_v1.set(d.x, gy + 0.3, d.z), 0xd8c8a0, 16, 6, 0.25, 1, 0.8);
        // collision ajustée aux bornes mondiales de la caisse seule (sans ballon
        // ni câbles) : une caisse inclinée dépasse la boîte de 1,06/1,3 d'origine
        d.mesh.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(d.mesh.children[0]);
        d.col = propBox((bb.min.x + bb.max.x) / 2, gy, (bb.min.z + bb.max.z) / 2, Math.max(0.75, (bb.max.x - bb.min.x) / 2), Math.max(0.75, (bb.max.z - bb.min.z) / 2), Math.max(1.2, bb.max.y - gy));
      } // caisse 1,5 m carrée : la boîte englobe le modèle quelle que soit l'inclinaison
    } else if (d.sup && !d.sup.alive) {
      // le support a été détruit (toit cassé sous la caisse) : elle retombe au sol
      d.landed = false; d.sup = null;
      if (d.col) { removePropCol(d.col); d.col = null; }
      d.mesh.rotation.set(0, d.mesh.rotation.y, 0);
    } else if (d.balloon.visible) {
      // canopy collapses and drifts away
      d.cT = (d.cT || 0) + dt;
      d.balloon.position.y = Math.max(2.0, 5.2 - d.cT * 3); d.balloon.position.x += dt * 1.5; d.balloon.scale.y = Math.max(0.06, 1.15 * (1 - d.cT * 0.8));
      if (d.cT > 1.6) d.balloon.visible = false;
    }
    d.light.intensity = 1.5 + Math.sin(gameT * 5) * 0.8;
  }
}
function openDrop(d) {
  d.opened = true; stats.supply++; addXP('Largage ouvert', 150);
  if (d.beam) { scene.remove(d.beam); d.beam = null; } d.light.intensity = 0;
  d.mesh.children[0].scale.set(1, 0.4, 1);
  sfx('chest', 0.8);
  const w = randWeaponItem(3); spawnLoot(w, d.x, d.y + 1, d.z); spawnLoot(ammoFor(w.id), d.x, d.y + 1, d.z); spawnLoot(ammoFor(w.id), d.x, d.y + 1, d.z);
  spawnLoot({ kind: 'consum', id: 'shieldL', count: 2 }, d.x, d.y + 1, d.z);
  spawnLoot({ kind: 'mats', mat: 'wood', amount: 100 }, d.x, d.y + 1, d.z); spawnLoot({ kind: 'mats', mat: 'stone', amount: 100 }, d.x, d.y + 1, d.z); spawnLoot({ kind: 'mats', mat: 'metal', amount: 100 }, d.x, d.y + 1, d.z);
  // la caisse aplatie reste visible 1,5 s : la collision part avec le modèle
  setTimeout(() => { removePropCol(d.col); scene.remove(d.mesh); }, 1500);
}

// =====================================================================
// Harvest weak points
// =====================================================================
const weakTex = canvasTex((g, s) => {
  g.clearRect(0, 0, s, s);
  g.strokeStyle = '#7fe0ff'; g.lineWidth = 12; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 10, 0, 7); g.stroke();
  g.fillStyle = 'rgba(80,190,255,.55)'; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 22, 0, 7); g.fill();
  g.fillStyle = '#e6fbff'; g.beginPath(); g.arc(s / 2, s / 2, 12, 0, 7); g.fill();
});
const weak = { key: null, pos: new THREE.Vector3(), t: 0, sprite: new THREE.Sprite(new THREE.SpriteMaterial({ map: weakTex, depthTest: false, transparent: true })) };
weak.sprite.scale.set(0.55, 0.55, 1); weak.sprite.visible = false; weak.sprite.renderOrder = 20; scene.add(weak.sprite);
function weakHide() { weak.sprite.visible = false; weak.key = null; }
function weakCheck(hit, key) {
  let crit = false;
  if (weak.key === key && weak.sprite.visible) {
    _v1.copy(weak.pos).project(camera);
    const px = _v1.x * window.innerWidth / 2, py = _v1.y * window.innerHeight / 2;
    if (Math.hypot(px, py) < 46) crit = true;
  }
  weak.key = key;
  const right = _v2.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
  weak.pos.copy(hit.point).addScaledVector(right, (MR() - 0.5) * 0.9);
  weak.pos.y += (MR() - 0.5) * 1.1;
  _v3.copy(camera.position).sub(hit.point).normalize();
  weak.pos.addScaledVector(_v3, 0.25);
  weak.sprite.position.copy(weak.pos); weak.sprite.visible = true; weak.t = 3.5;
  if (crit) { burst(hit.point, 0x7fe0ff, 10, 5, 0.12, 0.6, 0.6); }
  return crit;
}
function updateWeak(dt) {
  if (!weak.sprite.visible) return;
  weak.t -= dt;
  const it = player && player.item;
  if (weak.t <= 0 || !player.alive || !it || it.id !== 'pickaxe' || buildMode) weakHide();
  else weak.sprite.material.rotation += dt * 2;
}

// =====================================================================
// Confetti (victory)
// =====================================================================
const confCanvas = document.getElementById('confetti');
const confCtx = confCanvas.getContext('2d');
let confetti = [], confOn = false, confSpawn = 0;
const CONF_COLS = ['#ffd23f', '#ff4d6a', '#3fa9ff', '#5fe35f', '#c27bff', '#ffffff', '#ff9d00'];
function startConfetti() {
  confOn = true; confCanvas.style.display = 'block';
  confCanvas.width = window.innerWidth; confCanvas.height = window.innerHeight;
  for (let i = 0; i < 260; i++) addConfetti(true);
}
function addConfetti(burstMode) {
  const W = confCanvas.width, H = confCanvas.height;
  confetti.push({
    x: burstMode ? W / 2 + (MR() - 0.5) * 200 : MR() * W, y: burstMode ? H * 0.45 : -20,
    vx: burstMode ? (MR() - 0.5) * 1400 : (MR() - 0.5) * 60, vy: burstMode ? -400 - MR() * 900 : 80 + MR() * 120,
    r: MR() * 6, vr: (MR() - 0.5) * 12, w: 6 + MR() * 8, h: 10 + MR() * 10, c: CONF_COLS[Math.floor(MR() * CONF_COLS.length)], life: 6 + MR() * 3,
  });
}
function updateConfetti(dt) {
  if (!confOn) return;
  confSpawn += dt;
  if (state === 'victory' || state === 'over') while (confSpawn > 0.02) { confSpawn -= 0.02; if (confetti.length < 500) addConfetti(false); }
  const ctx = confCtx; ctx.clearRect(0, 0, confCanvas.width, confCanvas.height);
  for (let i = confetti.length - 1; i >= 0; i--) {
    const p = confetti[i];
    p.vy += 600 * dt; p.vx *= 1 - dt * 1.8; p.vy = Math.min(p.vy, 160 + p.w * 6);
    p.x += p.vx * dt + Math.sin(p.r) * 20 * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.life -= dt;
    if (p.y > confCanvas.height + 30 || p.life <= 0) { confetti.splice(i, 1); continue; }
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.abs(Math.cos(p.r * 1.3)) + 0.15);
    ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
  }
}

// =====================================================================
// VIE AMBIANTE : oiseaux posés qui s'envolent quand on approche, papillons
// au-dessus de l'herbe (jour), lucioles (nuit), poissons qui sautent avec
// leur plouf, anneaux à la surface de l'eau (plongeons, sillage de nage).
// =====================================================================
const AMB = { t: 0, fishT: 4 };

// ---- anneaux à la surface de l'eau ----
const ripples = [];
{
  const rg = new THREE.RingGeometry(0.38, 0.6, 26); rg.rotateX(-Math.PI / 2); // anneau épais, lisible de loin
  for (let i = 0; i < 36; i++) {
    const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; m.renderOrder = 2; scene.add(m);
    ripples.push({ m, life: 0, max: 0.8, s: 1 });
  }
}
function ripple(x, z, scale = 1, alpha = 1) {
  const r = ripples.find((q) => q.life <= 0) || ripples[0];
  r.life = r.max = 0.7 + 0.25 * scale; r.s = scale; r.a = alpha;
  r.m.position.set(x, surfAt(x, z) + 0.04, z); r.m.visible = true;
}
function updateRipples(dt) {
  for (const r of ripples) {
    if (r.life <= 0) continue;
    r.life -= dt;
    if (r.life <= 0) { r.m.visible = false; continue; }
    const k = 1 - r.life / r.max;
    r.m.position.y = surfAt(r.m.position.x, r.m.position.z) + 0.04; // l'anneau suit la houle
    r.m.scale.setScalar((0.6 + k * 3.6) * r.s);
    r.m.material.opacity = (1 - k) * 0.65 * (r.a ?? 1);
  }
}
// éclaboussure : gerbe blanche + anneau à la surface
function splashFX(x, z, k = 1) {
  const y = surfAt(x, z);
  burst(_v1.set(x, y + 0.15, z), 0xeaf8ff, 14 + Math.round(16 * k), 3.4 + 3.8 * k, 0.18, 0.95, 0.7);
  burst(_v1.set(x, y + 0.1, z), 0xffffff, 6 + Math.round(6 * k), 5 + 4 * k, 0.1, 1, 0.5); // gouttelettes hautes
  if (k > 0.5) burst(_v1.set(x, y + 0.2, z), 0xf6fcff, 8, 1.6, 0.26, 0.7, 0.9); // couronne d'écume des gros plongeons
  ripple(x, z, 0.9 + k);
  if (k > 0.4) ripple(x, z, 0.5 + k * 0.5);
}

// ---- impact de pioche : onde de choc + éclat + étincelles ----
// L'effet claque au moment du contact : anneau additif qui s'étend sur la
// surface frappée, flash court et gerbe d'étincelles chaudes.
const pickShocks = [];
{
  const sg = new THREE.RingGeometry(0.3, 0.52, 22);
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.visible = false; m.renderOrder = 3; scene.add(m);
    pickShocks.push({ m, life: 0, max: 0.3 });
  }
}
const pickFlashes = [];
{
  const fg = new THREE.OctahedronGeometry(0.3, 0);
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.visible = false; m.renderOrder = 3; scene.add(m);
    pickFlashes.push({ m, life: 0, max: 0.16 });
  }
}
function pickImpactFX(point, dir, type) {
  // orientation de l'onde de choc : couchée sur la surface frappée.
  // Terrain : normale de la pente locale (l'anneau suit le sol). Autres
  // surfaces (murs, arbres, rochers, persos) : face au joueur.
  const n = _v2.copy(dir).multiplyScalar(-1);
  if (type === 'terrain') {
    const e = 0.4;
    const hL = terrainH(point.x - e, point.z), hR = terrainH(point.x + e, point.z);
    const hD = terrainH(point.x, point.z - e), hU = terrainH(point.x, point.z + e);
    n.set(-(hR - hL) / (2 * e), 1, -(hU - hD) / (2 * e)).normalize();
  }
  // onde de choc : anneau posé sur la surface, légèrement décollé
  const s = pickShocks.find((q) => q.life <= 0) || pickShocks[0];
  s.life = s.max = 0.3;
  s.m.position.copy(point).addScaledVector(n, 0.05);
  s.m.lookAt(_v1.copy(point).add(n));
  s.m.visible = true;
  // éclat d'impact : flash court qui gonfle puis s'éteint
  const f = pickFlashes.find((q) => q.life <= 0) || pickFlashes[0];
  f.life = f.max = 0.16;
  f.m.position.copy(point).addScaledVector(n, 0.06);
  f.m.rotation.set(MR() * 3, MR() * 3, 0);
  f.m.visible = true;
  // étincelles chaudes projetées hors de la surface
  burst(point, 0xffe2a8, 8, 6, 0.1, 1, 0.4);
  burst(point, 0xfff6d8, 5, 8, 0.08, 1, 0.3);
}
function updatePickFX(dt) {
  for (const s of pickShocks) {
    if (s.life <= 0) continue;
    s.life -= dt;
    if (s.life <= 0) { s.m.visible = false; continue; }
    const k = 1 - s.life / s.max;
    s.m.scale.setScalar(0.5 + k * 2.6);
    s.m.material.opacity = (1 - k) * 0.9;
  }
  for (const f of pickFlashes) {
    if (f.life <= 0) continue;
    f.life -= dt;
    if (f.life <= 0) { f.m.visible = false; continue; }
    const k = 1 - f.life / f.max;
    f.m.scale.setScalar(0.6 + k * 1.2);
    f.m.material.opacity = (1 - k) * 0.95;
  }
}

// ---- traînée de frappe : arc lumineux qui suit la tête de la pioche ----
// Ruban en éventail (étroit à la queue, large à la tête), additif comme
// l'anneau d'impact : il reste lisible même à distance. Chaque personnage
// qui frappe un coup de pioche réutilise un slot du pool.
const PICK_TRAIL_MAX = 16;
const pickTrailPool = [];
function makePickTrail() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PICK_TRAIL_MAX * 2 * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(PICK_TRAIL_MAX * 2 * 3), 3));
  const idx = [];
  for (let i = 0; i < PICK_TRAIL_MAX - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.visible = false; m.renderOrder = 3; m.frustumCulled = false;
  scene.add(m);
  const tr = { m, g, ch: null, samples: [], fade: 0 };
  pickTrailPool.push(tr);
  return tr;
}
const _pt = new THREE.Vector3(), _ptD = new THREE.Vector3(), _ptC = new THREE.Vector3(), _ptS = new THREE.Vector3();
function updatePickTrail(ch, dt) {
  const it = ch.item;
  const on = ch.alive && ch.mode === 'ground' && ch.swing > 0.02 && it && it.kind === 'weapon' && it.id === 'pickaxe' && ch.held;
  let tr = ch._pickTrail;
  if (on && (!tr || tr.ch !== ch)) {
    tr = ch._pickTrail = pickTrailPool.find((q) => q.ch === null) || makePickTrail();
    tr.ch = ch; tr.samples.length = 0; tr.fade = 1;
  }
  if (!tr || tr.ch !== ch) return;
  tr.seenF = frameN;
  if (on) {
    if (tr.fade < 1) tr.samples.length = 0; // nouveau coup : on repart de zéro
    tr.fade = 1;
    // position monde de la tête de la pioche (elle pivote avec le manche) ;
    // on rafraîchit la chaîne de matrices pour échantillonner la pose
    // exacte du coup en cours, même quand le rendu n'a pas encore tourné
    ch.held.updateWorldMatrix(true, false);
    _pt.set(0, 0, -0.68); ch.held.localToWorld(_pt);
    const last = tr.samples[tr.samples.length - 1];
    if (!last || _pt.distanceToSquared(last.p) > 0.0004) {
      tr.samples.push({ p: _pt.clone(), age: 0 });
      if (tr.samples.length > PICK_TRAIL_MAX) tr.samples.shift();
    }
  } else {
    tr.fade -= dt * 7; // le coup est fini : la traînée s'éteint vite
  }
  const n = tr.samples.length;
  if (n < 2 || tr.fade <= 0) {
    tr.m.visible = false;
    if (tr.fade <= 0) tr.ch = null;
    return;
  }
  // enveloppe d'intensité : discrète à l'armé, pleine pendant la frappe,
  // elle retombe doucement au retour — l'arc "claque" au moment du contact
  let env = 1;
  if (ch.swing > 0) {
    const k = 1 - ch.swing;
    env = k < 0.12 ? 0.3 + (k / 0.12) * 0.7 : k < 0.6 ? 1 : Math.max(0.25, 1 - (k - 0.6) * 1.5);
  }
  const I = env * tr.fade;
  const pos = tr.g.attributes.position.array, col = tr.g.attributes.color.array;
  for (let i = 0; i < n; i++) {
    const s = tr.samples[i];
    s.age += dt;
    const k = i / (n - 1); // 0 = queue, 1 = tête
    _ptD.subVectors(tr.samples[Math.min(n - 1, i + 1)].p, tr.samples[Math.max(0, i - 1)].p);
    _ptC.subVectors(camera.position, s.p);
    _ptS.crossVectors(_ptD, _ptC);
    if (_ptS.lengthSq() < 1e-6) _ptS.set(0, 1, 0); else _ptS.normalize();
    // éventail : quasi rien à la queue, large à la tête (l'arc couvre le geste)
    const w = 0.05 + 0.5 * k * k;
    pos[i * 6] = s.p.x + _ptS.x * w; pos[i * 6 + 1] = s.p.y + _ptS.y * w; pos[i * 6 + 2] = s.p.z + _ptS.z * w;
    pos[i * 6 + 3] = s.p.x - _ptS.x * w; pos[i * 6 + 4] = s.p.y - _ptS.y * w; pos[i * 6 + 5] = s.p.z - _ptS.z * w;
    const a = Math.pow(k, 1.6) * I; // queue éteinte, tête brillante (additif)
    col[i * 6] = a; col[i * 6 + 1] = a * 0.93; col[i * 6 + 2] = a * 0.76;
    col[i * 6 + 3] = a; col[i * 6 + 4] = a * 0.93; col[i * 6 + 5] = a * 0.76;
  }
  tr.g.setDrawRange(0, (n - 1) * 6);
  tr.g.attributes.position.needsUpdate = true;
  tr.g.attributes.color.needsUpdate = true;
  tr.m.visible = true;
}

// Un perso qui meurt, nage, s'éloigne ou monte en voiture en plein coup n'est plus animé
// jusqu'à updatePickTrail : sa traînée s'éteint ici au lieu de rester figée à l'écran
// (bots lointains : animés une image sur quatre, d'où la marge de 5 images).
function sweepPickTrails(dt) {
  for (const tr of pickTrailPool) {
    if (tr.ch && frameN - tr.seenF > 5) { tr.fade -= dt * 7; tr.m.visible = false; if (tr.fade <= 0) { tr.ch = null; tr.samples.length = 0; } }
  }
}

// ---- oiseaux : posés au sol, ils s'envolent quand un personnage approche,
// tournent en croissant puis vont se poser plus loin ----
const birdBodyG = new THREE.BoxGeometry(0.09, 0.08, 0.24);
const birdTailG = new THREE.BoxGeometry(0.05, 0.03, 0.12).translate(0, 0, 0.17);
const birdWingLG = new THREE.BoxGeometry(0.24, 0.016, 0.11).translate(-0.12, 0, 0.02);
const birdWingRG = new THREE.BoxGeometry(0.24, 0.016, 0.11).translate(0.12, 0, 0.02);
const BIRD_COLS = [0x4a4f5c, 0xe8e8ec, 0x8a6a4a, 0x5c6b4a];
const birds = [];
function birdPerchSpot(b, farFromPlayer) {
  const px = player ? player.pos.x : 0, pz = player ? player.pos.z : 0;
  for (let k = 0; k < 14; k++) {
    const a = MR() * 6.283, r = (farFromPlayer ? 70 : 25) + MR() * 110;
    const x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
    if (Math.hypot(x, z) > WORLD_R - 40) continue;
    const h = terrainH(x, z);
    if (h < 0.8 || h > 32) continue;
    b.p.set(x, h + 0.12, z); return true;
  }
  return false;
}
function makeBird() {
  const grp = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: BIRD_COLS[Math.floor(MR() * BIRD_COLS.length)] });
  const wl = new THREE.Mesh(birdWingLG, mat), wr = new THREE.Mesh(birdWingRG, mat);
  grp.add(new THREE.Mesh(birdBodyG, mat), new THREE.Mesh(birdTailG, mat), wl, wr);
  scene.add(grp);
  const b = {
    grp, wl, wr, state: 'perch', landing: false, p: new THREE.Vector3(), v: new THREE.Vector3(),
    target: new THREE.Vector3(), t: MR() * 20, cruiseT: 0, flapV: 12,
    cx: 0, cz: 0, cr: 25, cw: 0.3, alt: 18,
  };
  if (!birdPerchSpot(b, false)) b.p.set(MR() * 100, 6, MR() * 100);
  birds.push(b); return b;
}
function updateBirds(dt) {
  while (birds.length < 12) makeBird();
  for (const b of birds) {
    b.t += dt;
    if (b.state === 'perch') {
      // un personnage à moins de 11 m : envol !
      for (const ch of chars) {
        if (!ch.alive || ch.mode === 'bus') continue;
        const dx = ch.pos.x - b.p.x, dz = ch.pos.z - b.p.z, d2 = dx * dx + dz * dz;
        if (d2 < 121) {
          const d = Math.max(0.6, Math.sqrt(d2));
          b.state = 'fly'; b.landing = false; b.cruiseT = 0; b.flapV = 16;
          b.v.set(-dx / d * 7, 6.5 + MR() * 3, -dz / d * 7);
          const px = player ? player.pos.x : 0, pz = player ? player.pos.z : 0;
          b.cx = px + (MR() - 0.5) * 130; b.cz = pz + (MR() - 0.5) * 130;
          b.cr = 18 + MR() * 26; b.cw = (MR() < 0.5 ? -1 : 1) * (0.22 + MR() * 0.28); b.alt = 14 + MR() * 13;
          break;
        }
      }
      if (b.state === 'perch') {
        b.grp.position.copy(b.p);
        b.grp.rotation.set(0, b.t * 0.1, 0); // tourne tranquillement la tête
        b.wl.rotation.z = -0.12; b.wr.rotation.z = 0.12; // ailes pliées
        continue;
      }
    }
    // en vol : croissant autour d'un centre, puis descente vers un nouveau perchoir
    b.cruiseT += dt;
    if (b.cruiseT > 21 && !b.landing) { b.landing = true; if (!birdPerchSpot(b, true)) b.cruiseT = 0, b.landing = false; else b.target.copy(b.p); }
    let tx, ty, tz;
    if (b.landing) { tx = b.target.x; ty = b.target.y + 0.12; tz = b.target.z; }
    else { const a = b.t * b.cw; tx = b.cx + Math.cos(a) * b.cr; ty = b.alt; tz = b.cz + Math.sin(a) * b.cr; }
    const dx = tx - b.p.x, dy = ty - b.p.y, dz = tz - b.p.z;
    const d = Math.hypot(dx, dy, dz) || 1, sp = b.landing ? 7.5 : 11.5;
    b.v.lerp(_v1.set(dx / d * sp, dy / d * sp, dz / d * sp), Math.min(1, dt * 2.4));
    if (b.landing && d < 2.6) {
      b.state = 'perch'; b.landing = false; b.flapV = 12;
      b.p.copy(b.target); b.grp.position.copy(b.p);
      continue;
    }
    b.p.addScaledVector(b.v, dt);
    if (!b.landing) b.p.y = Math.max(b.p.y, terrainH(b.p.x, b.p.z) + 2.5); // jamais sous le sol
    b.flapV = b.landing ? 7 : 13;
    b.grp.position.copy(b.p);
    b.grp.rotation.order = 'YXZ';
    const hs = Math.hypot(b.v.x, b.v.z);
    if (hs > 0.3) b.grp.rotation.y = Math.atan2(-b.v.x, -b.v.z);
    b.grp.rotation.x = Math.atan2(b.v.y, Math.max(hs, 0.3));
    const f = Math.sin(b.t * b.flapV) * 0.85;
    b.wl.rotation.z = -f; b.wr.rotation.z = f;
  }
}

// ---- papillons : volettent au-dessus de l'herbe, le jour seulement ----
const bflyBodyG = new THREE.BoxGeometry(0.018, 0.018, 0.07);
const bflyWingLG = new THREE.PlaneGeometry(0.085, 0.065).rotateX(-Math.PI / 2).translate(-0.048, 0, 0);
const bflyWingRG = new THREE.PlaneGeometry(0.085, 0.065).rotateX(-Math.PI / 2).translate(0.048, 0, 0);
const BFLY_COLS = [0xfff2b0, 0xffb84d, 0x7ec8ff, 0xff8ad4, 0xfff5f5];
const bflies = [];
function makeBfly() {
  const grp = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: BFLY_COLS[Math.floor(MR() * BFLY_COLS.length)], side: THREE.DoubleSide });
  const wl = new THREE.Mesh(bflyWingLG, mat), wr = new THREE.Mesh(bflyWingRG, mat);
  grp.add(new THREE.Mesh(bflyBodyG, mat), wl, wr);
  scene.add(grp);
  const b = { grp, wl, wr, hx: 0, hz: 0, ph: MR() * 9, sp: 0.6 + MR() * 0.6, t: MR() * 9 };
  bflies.push(b); return b;
}
function updateBflies(dt) {
  const show = !!player && nightF < 0.45 && player.mode !== 'bus';
  while (bflies.length < 12) makeBfly();
  for (const b of bflies) {
    b.t += dt;
    b.grp.visible = show;
    if (!show) continue;
    const px = player.pos.x, pz = player.pos.z;
    // « maison » près du joueur : les papillons suivent la zone de jeu
    const dx = b.hx - px, dz = b.hz - pz;
    if (dx * dx + dz * dz > 3600) { b.hx = px + (MR() - 0.5) * 55; b.hz = pz + (MR() - 0.5) * 55; b.ph = MR() * 9; }
    const x = b.hx + Math.sin(b.t * 0.55 + b.ph) * 5.5 + Math.sin(b.t * 1.3 + b.ph * 2) * 2;
    const z = b.hz + Math.cos(b.t * 0.48 + b.ph) * 5.5;
    const g = terrainH(x, z);
    if (g < -0.25) { b.hx = px + (MR() - 0.5) * 40; b.hz = pz + (MR() - 0.5) * 40; continue; } // au-dessus de l'eau : on déménage
    const y = Math.max(g, 0.2) + 0.55 + Math.sin(b.t * 1.7 + b.ph) * 0.35;
    const mvx = x - b.grp.position.x, mvz = z - b.grp.position.z;
    b.grp.position.set(x, y, z);
    if (Math.hypot(mvx, mvz) > 0.002) b.grp.rotation.y = Math.atan2(-mvx, -mvz);
    const f = Math.sin(b.t * 17 * b.sp) * 1.05;
    b.wl.rotation.z = -f; b.wr.rotation.z = f;
  }
}

// ---- lucioles : points lumineux qui dérivent au-dessus de l'herbe, la nuit ----
const FF_N = 42;
const ffPos = new Float32Array(FF_N * 3);
const ffHome = []; for (let i = 0; i < FF_N; i++) ffHome.push({ x: 0, z: 0, ph: MR() * 9, ph2: MR() * 9 });
const ffGeo = new THREE.BufferGeometry();
ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
const ffMat = new THREE.PointsMaterial({ color: 0xd6ff9e, size: 0.12, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
const ffPts = new THREE.Points(ffGeo, ffMat); ffPts.frustumCulled = false; scene.add(ffPts);
function updateFireflies() {
  ffMat.opacity = nightF * 0.9;
  ffPts.visible = nightF > 0.06 && !!player;
  if (!ffPts.visible) return;
  const px = player.pos.x, pz = player.pos.z, t = AMB.t;
  for (let i = 0; i < FF_N; i++) {
    const h = ffHome[i];
    const dx = h.x - px, dz = h.z - pz;
    if (dx * dx + dz * dz > 2500) { h.x = px + (MR() - 0.5) * 65; h.z = pz + (MR() - 0.5) * 65; h.ph = MR() * 9; }
    const x = h.x + Math.sin(t * 0.7 + h.ph) * 4;
    const z = h.z + Math.cos(t * 0.6 + h.ph * 1.3) * 4;
    ffPos[i * 3] = x; ffPos[i * 3 + 2] = z;
    ffPos[i * 3 + 1] = Math.max(terrainH(x, z), 0.15) + 0.6 + Math.sin(t * 1.1 + h.ph2) * 0.7;
  }
  ffGeo.attributes.position.needsUpdate = true;
}

// ---- poissons : sautent en arc hors de l'eau avec un plouf à chaque bout ----
const fishGeo = mergeGeometries([
  new THREE.BoxGeometry(0.07, 0.16, 0.3),
  new THREE.BoxGeometry(0.045, 0.1, 0.14).translate(0, 0.02, 0.24), // queue
]);
const fishMat = new THREE.MeshStandardMaterial({ color: 0xa8ccd6, roughness: 0.3, metalness: 0.55 });
const fishes = [];
function spawnFish() {
  if (!player) return;
  for (let k = 0; k < 8; k++) {
    const a = MR() * 6.283, r = 13 + MR() * 38;
    const x = player.pos.x + Math.cos(a) * r, z = player.pos.z + Math.sin(a) * r;
    if (Math.hypot(x, z) > WORLD_R + 30 || inGrotto(x, z)) continue;
    if (terrainH(x, z) > -1.5) continue;
    const m = new THREE.Mesh(fishGeo, fishMat); scene.add(m);
    const dir = MR() * 6.283;
    fishes.push({ m, p: new THREE.Vector3(x, -1.15, z), v: new THREE.Vector3(Math.cos(dir) * 1.4, 6.2 + MR() * 2.4, Math.sin(dir) * 1.4), wet: true, t: 0 });
    return;
  }
}
function updateFishes(dt) {
  AMB.fishT -= dt;
  if (AMB.fishT <= 0) { AMB.fishT = 2.5 + MR() * 5; if (state === 'playing') spawnFish(); }
  for (let i = fishes.length - 1; i >= 0; i--) {
    const q = fishes[i];
    q.t += dt;
    q.v.y -= 21 * dt;
    q.p.addScaledVector(q.v, dt);
    q.m.position.copy(q.p);
    q.m.rotation.order = 'YXZ';
    const hs = Math.hypot(q.v.x, q.v.z);
    if (hs > 0.05) q.m.rotation.y = Math.atan2(-q.v.x, -q.v.z);
    q.m.rotation.x = Math.atan2(q.v.y, Math.max(hs, 0.05));
    if (q.wet && q.p.y > 0) { // sortie de l'eau : petit plouf
      q.wet = false; ripple(q.p.x, q.p.z, 0.5);
      burst(_v1.set(q.p.x, 0.1, q.p.z), 0xeaf8ff, 5, 2.2, 0.1, 0.9, 0.4);
    }
    if (!q.wet && q.p.y < -0.1 && q.v.y < 0) { // retombée : plouf final
      ripple(q.p.x, q.p.z, 0.7);
      burst(_v1.set(q.p.x, 0.1, q.p.z), 0xeaf8ff, 7, 2.6, 0.11, 0.9, 0.45);
      if (player && (player.pos.x - q.p.x) ** 2 + (player.pos.z - q.p.z) ** 2 < 2500) sfx('plip', 0.35);
      scene.remove(q.m); fishes.splice(i, 1); continue;
    }
    if (q.t > 4.5) { scene.remove(q.m); fishes.splice(i, 1); }
  }
}

// ---- NEIGE : flocons qui tombent dans le massif enneigé + traces de pas ----
// Les flocons forment une boîte qui suit la caméra ; leur densité suit le poids
// « neige » du biome sous la caméra (rien ailleurs, rien sous l'eau). Chaque pas
// dans la neige laisse une empreinte qui s'estompe doucement (couleur qui rejoint
// celle de la neige) et soulève une petite bouffée poudreuse.
const SNOWF_N = LOWQ ? 500 : 1400, SNOWF_BOX = 34, SNOWF_H = 22;
const snowF = { k: 0, pos: new Float32Array(SNOWF_N * 3), seed: [] };
{
  for (let i = 0; i < SNOWF_N; i++) snowF.seed.push({ x: MR() * SNOWF_BOX, y: MR() * SNOWF_H, z: MR() * SNOWF_BOX, v: 1.1 + MR() * 1.2, ph: MR() * 6.28, a: 0.3 + MR() * 0.6 });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(snowF.pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
  const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  snowF.mat = new THREE.PointsMaterial({ size: 0.22, map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false, color: 0xffffff });
  snowF.pts = new THREE.Points(g, snowF.mat); snowF.pts.frustumCulled = false; snowF.pts.visible = false; scene.add(snowF.pts);
}
function updateSnowfall(dt) {
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
  // seulement au-dessus du massif enneigé (pas sur la mer voisine ni sous l'eau)
  const want = camUnderwater ? 0 : biomeW(cx, cz).snow * clamp((terrainH(cx, cz) - 1.5) / 3, 0, 1);
  snowF.k += (want - snowF.k) * Math.min(1, dt * 0.8);
  snowF.mat.opacity = snowF.k * 0.9;
  snowF.pts.visible = snowF.k > 0.02;
  if (!snowF.pts.visible) return;
  const t = AMB.t, wx = Math.sin(t * 0.13) * 1.2 + 0.8, wz = Math.cos(t * 0.11) * 0.8;
  const wrap = (v, n) => ((v % n) + n) % n - n / 2;
  for (let i = 0; i < SNOWF_N; i++) {
    const q = snowF.seed[i];
    snowF.pos[i * 3] = cx + wrap(q.x + t * wx + Math.sin(t * q.a * 2 + q.ph) * 0.6 - cx, SNOWF_BOX);
    snowF.pos[i * 3 + 1] = cy + wrap(q.y - t * q.v - cy, SNOWF_H) + 4;
    snowF.pos[i * 3 + 2] = cz + wrap(q.z + t * wz + Math.cos(t * q.a * 1.7 + q.ph) * 0.6 - cz, SNOWF_BOX);
  }
  snowF.pts.geometry.attributes.position.needsUpdate = true;
}
const FOOT_N = 260, footPrints = [];
let footIM = null, footNext = 0;
{
  const fg = new THREE.CircleGeometry(0.5, 10); fg.rotateX(-Math.PI / 2); fg.scale(0.22, 1, 0.36);
  footIM = new THREE.InstancedMesh(fg, new THREE.MeshLambertMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), FOOT_N);
  for (let i = 0; i < FOOT_N; i++) { footIM.setMatrixAt(i, ZERO_M); footIM.setColorAt(i, _c.set(0xffffff)); footPrints.push({ life: 0 }); }
  footIM.frustumCulled = false; footIM.receiveShadow = true; scene.add(footIM);
}
const FOOT_C = new THREE.Color(0x8fa3c4), FOOT_SNOW = new THREE.Color(0xe9eef7);
function addFootprint(ch) {
  ch.footSide = -(ch.footSide || 1);
  const rx = Math.cos(ch.yaw), rz = -Math.sin(ch.yaw);
  const x = ch.pos.x + rx * 0.17 * ch.footSide, z = ch.pos.z + rz * 0.17 * ch.footSide;
  const i = footNext; footNext = (footNext + 1) % FOOT_N;
  dummy.position.set(x, Math.max(ch.pos.y, terrainH(x, z)) + 0.1, z); dummy.rotation.set(0, ch.yaw, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
  footIM.setMatrixAt(i, dummy.matrix); footIM.instanceMatrix.needsUpdate = true;
  footPrints[i].life = 26;
  footIM.setColorAt(i, FOOT_C); footIM.instanceColor.needsUpdate = true;
}
function updateFootprints(dt) {
  let dirty = false;
  for (let i = 0; i < FOOT_N; i++) {
    const f = footPrints[i];
    if (f.life <= 0) continue;
    f.life -= dt; dirty = true;
    if (f.life <= 0) { footIM.setMatrixAt(i, ZERO_M); footIM.instanceMatrix.needsUpdate = true; continue; }
    if ((i + frameN) % 6 === 0) footIM.setColorAt(i, _c.copy(FOOT_SNOW).lerp(FOOT_C, Math.min(1, f.life / 18)));
  }
  if (dirty) footIM.instanceColor.needsUpdate = true;
}
// pas dans la neige : empreinte + bouffée de poudreuse (appelée à chaque pas)
function snowStep(ch, hs) {
  if (ch.gcol || ch.wadeD > 0) return;
  if (!(ch.isPlayer || ch.camD2 < 2500)) return;
  addFootprint(ch);
  burst(_v1.set(ch.pos.x, ch.pos.y + 0.08, ch.pos.z), 0xf4f8ff, hs > 8 ? 4 : 2, 1.2 + hs * 0.12, 0.09, 0.55, 0.45);
}
function updateAmbient(dt) {
  AMB.t += dt;
  updateSnowfall(dt);
  updateFootprints(dt);
  updateBirds(dt);
  updateBflies(dt);
  updateFireflies();
  updateFishes(dt);
}

// =====================================================================
// Day / night cycle
// =====================================================================
const TOD_KEYS = [
  // t, skyTop, skyMid, fog, sun colour, sun int, hemi int
  [0.0, 0x03061a, 0x0e1838, 0x1c2850, 0x8fa8ff, 0.55, 0.55],
  [0.22, 0x2c3f88, 0xc196a6, 0xffb98a, 0xffb070, 1.4, 0.8],
  [0.32, 0x1f6fd6, 0x8cc6f2, 0xd2ecff, 0xffe8c4, 2.4, 1.15],
  [0.68, 0x1f6fd6, 0x8cc6f2, 0xd2ecff, 0xffe8c4, 2.4, 1.15],
  [0.78, 0x2e3478, 0xb9879e, 0xffa477, 0xff9050, 1.5, 0.85],
  [0.88, 0x03061a, 0x0e1838, 0x1c2850, 0x8fa8ff, 0.55, 0.55],
  [1.0, 0x03061a, 0x0e1838, 0x1c2850, 0x8fa8ff, 0.55, 0.55],
];
let tod = pick([0.3, 0.42, 0.5, 0.62, 0.7, 0.74]); // starting time of day changes every match
const DAY_LEN = 900; // seconds for a full day
let nightF = 0; // facteur nuit (0 = plein jour, 1 = nuit noire) : lucioles, papillons, eau
const _ca = new THREE.Color(), _cb = new THREE.Color();
let todAcc = 1;
function lerpHex(a, b, t, out) { return out.set(a).lerp(_cb.set(b), t); }
const _cT = new THREE.Color();
function updateDayNight(dt) {
  tod = (tod + dt / DAY_LEN) % 1; todAcc += dt; if (todAcc < 0.25) return; todAcc = 0;
  let i = 0; while (i < TOD_KEYS.length - 2 && TOD_KEYS[i + 1][0] <= tod) i++;
  const A = TOD_KEYS[i], B = TOD_KEYS[i + 1], t = (tod - A[0]) / (B[0] - A[0]);
  if (skyMat) { lerpHex(A[1], B[1], t, skyMat.uniforms.top.value); lerpHex(A[2], B[2], t, skyMat.uniforms.mid.value); }
  lerpHex(A[3], B[3], t, FOG_COL); if (skyMat) skyMat.uniforms.bot.value.copy(FOG_COL);
  lerpHex(A[4], B[4], t, sunLight.color); const sunI = lerp(A[5], B[5], t); sunLight.intensity = sunI * 1.12 + 0.1; hemi.intensity = lerp(A[6], B[6], t) * 1.4 + 0.2; // ombres et nuits nettement plus claires
  const night = clamp(1 - sunI / 1.2, 0, 1);
  nightF = night;
  // l'eau reflète le ciel du moment (plein jour, crépuscule aurore/rouge ou nuit)
  if (skyMat) { WSKY.top.copy(skyMat.uniforms.top.value); WSKY.mid.copy(skyMat.uniforms.mid.value); }
  WSKY.night.value = night;
  const nightK = clamp((night - 0.12) / 0.38, 0, 1); // nuit « visuelle » : 1 en pleine nuit
  if (skyMat) skyMat.uniforms.uNight.value = nightK;
  // sun path (moon at night keeps light from above)
  const ang = (tod - 0.25) * Math.PI * 2, el = Math.sin(ang);
  const sx = Math.cos(ang) * 110, sy = Math.max(35, Math.abs(el) * 130), sz = 50;
  SUN_OFF.set(sx, sy, sz);
  if (skyMat) {
    // vrai soleil (peut passer sous l'horizon) et lune à l'opposé, un peu décalée
    skyMat.uniforms.sunDir.value.set(Math.cos(ang) * 800, el * 800, 350).normalize();
    skyMat.uniforms.moonDir.value.set(-Math.cos(ang) * 800, -el * 800 + 120, -350).normalize();
    skyMat.uniforms.glow.value = el > 0 ? 1 : 0.2;
    // l'eau reflète le soleil le jour, la lune la nuit
    WSKY.sun.copy(el > 0 ? skyMat.uniforms.sunDir.value : skyMat.uniforms.moonDir.value);
    if (WSKY.sun.y < 0.05) { WSKY.sun.y = 0.05; WSKY.sun.normalize(); }
  }
  // nuages : teinte du moment (blancs le jour, dorés au crépuscule, gris-bleu la nuit)
  {
    const dusk = clamp(1 - Math.abs(el) / 0.35, 0, 1) * (1 - nightK * 0.7);
    const U = CLOUD_U, dk = dusk * 0.85, nk = nightK * 0.95;
    U.cLit.value.set(0xffffff).lerp(_cT.set(0xffcf96), dk).lerp(_cT.set(0x5a678f), nk);
    U.cMid.value.set(0xd6e2f6).lerp(_cT.set(0xf29a86), dk).lerp(_cT.set(0x3f4b76), nk);
    U.cShade.value.set(0x93a8d4).lerp(_cT.set(0x8a6fa6), dk).lerp(_cT.set(0x222a4a), nk);
    U.cRim.value.set(0xffffff).lerp(_cT.set(0xffd9a0), dk).lerp(_cT.set(0x9fb4e8), nk).multiplyScalar(1 - nightK * 0.5);
    if (skyMat) { U.cHaze.value.copy(skyMat.uniforms.mid.value); U.sunDir.value.copy(el > -0.05 ? skyMat.uniforms.sunDir.value : skyMat.uniforms.moonDir.value); if (U.sunDir.value.y < 0.08) { U.sunDir.value.y = 0.08; U.sunDir.value.normalize(); } }
  }
  renderer.toneMappingExposure = 1.2 + night * 0.3;
  const lampOn = night > 0.4;
  for (const c of chests) if (!c.opened && lampOn && c.light.intensity) c.light.intensity *= 1.4;
}

// =====================================================================
// Main loop
// =====================================================================
const clock = new THREE.Clock();
let frameN = 0;
// Persos visibles de loin : maillage complet jusqu'à ~105 m (au lieu de 75)
const FULL_D = LOWQ ? 70 : HIGHQ ? 130 : 105, FULL_D2 = FULL_D * FULL_D, SHADOW_D2 = (HIGHQ ? 60 : 40) ** 2, LOD_D2 = 110 * 110, IMP_D2 = (650 * SET.viewDist) ** 2;
// Silhouettes lointaines : formes humanoïdes à la vraie taille du perso (~1,8 m :
// jambes, torse, bras, tête) dans un seul mesh instancié (un draw call).
// Visibles jusqu'à 650 m : même à la lunette du sniper (portée 600), on voit les persos.
const impGeo = mergeGeometries([
  new THREE.BoxGeometry(0.16, 0.85, 0.16).translate(-0.13, 0.425, 0),
  new THREE.BoxGeometry(0.16, 0.85, 0.16).translate(0.13, 0.425, 0),
  new THREE.BoxGeometry(0.52, 0.62, 0.3).translate(0, 1.16, 0),
  new THREE.BoxGeometry(0.14, 0.55, 0.14).translate(-0.35, 1.12, 0),
  new THREE.BoxGeometry(0.14, 0.55, 0.14).translate(0.35, 1.12, 0),
  new THREE.SphereGeometry(0.19, 6, 5).translate(0, 1.66, 0),
]);
const impIM = new THREE.InstancedMesh(impGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), 128);
impIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); impIM.frustumCulled = false; impIM.count = 0; scene.add(impIM);
const IMP_COLS = [0xff6a3d, 0x3fa9ff, 0xffd23f, 0x5fe35f, 0xc27bff, 0xff4d8a, 0x40e0d0, 0xffffff];
function updateImpostors() {
  let n = 0;
  for (const c of chars) {
    if (c.isPlayer || !c.alive || c.mode === 'bus' || c.mode === 'drive' || c.camD2 < FULL_D2 || c.camD2 > IMP_D2 || n >= 128) continue;
    dummy.position.copy(c.pos); dummy.rotation.set(c.mode === 'fall' ? -1.1 : 0, c.yaw, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); // silhouette humanoïde à taille réelle
    impIM.setMatrixAt(n, dummy.matrix);
    if (c.impC === undefined) c.impC = IMP_COLS[chars.indexOf(c) % IMP_COLS.length];
    impIM.setColorAt(n, _c.set(c.team === 0 ? 0x5fe3ff : c.impC));
    n++;
  }
  impIM.count = n; impIM.instanceMatrix.needsUpdate = true; if (impIM.instanceColor) impIM.instanceColor.needsUpdate = true;
}
let fpsAcc = 0, fpsN = 0;
const THREAT_NAMES = ['', 'MENACE II · les adversaires s\'affûtent', 'MENACE III · adversaires aguerris', 'MENACE MAX · seuls les meilleurs restent'];
function updateThreat(dt) {
  THR.acc += dt; if (THR.acc < 0.5) return; THR.acc = 0;
  const alive = chars.reduce((n, c) => n + (c.alive && !c.hench ? 1 : 0), 0);
  const prog = Math.max(Math.max(0, storm.phase) / (PHASES.length - 1), 1 - alive / (BOT_COUNT + 1));
  const lvl = Math.min(3, Math.floor(prog * 4));
  if (lvl <= THR.lvl) return;
  THR.lvl = lvl;
  THR.aim = 1 + 0.12 * lvl; THR.react = 1 / (1 + 0.12 * lvl); THR.dmg = 1 + 0.06 * lvl; THR.xp = 1 + 0.25 * lvl;
  if (player && player.alive && !matchOver) {
    const e = $('diffTag'); e.textContent = THREAT_NAMES[lvl] + ` · missions ×${THR.xp.toFixed(2).replace(/\.?0+$/, '')}`;
    e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); sfx('threat', 0.5);
  }
}
function step(dt) {
  if (state === 'menu' || paused || touchBagOpen || window.StormLandscape?.blocked) return;
  gameT += dt;
  if (matchOver) {
    // Un top 1 est décidé : la zone et le monde entier sont figés, seul le perso bouge encore.
    // (les portes aussi sont gelées : plus rien ne bouge)
    updatePlayer(dt);
    updateMarker(dt); updatePing(dt);
    frameN++;
    for (const c of chars) if (c.isPlayer) updateChar(c, dt);
    sweepPickTrails(dt); fx.update(dt);
    return;
  }
  waterT.value += dt; windT.value += dt; SKY_T.value += dt;
  updateBus(dt);
  updateStorm(dt);
  updateThreat(dt);
  missions?.update(dt);
  if (player.mode === 'bus' && bus.active) { player.pos.copy(bus.pos); }
  updatePlayer(dt);
  updateDoors(dt);
  frameN++;
  for (const c of chars) {
    const cp = camera.position, dx = c.pos.x - cp.x, dz = c.pos.z - cp.z;
    c.camD2 = dx * dx + dz * dz;
    // far bots: simplified, updated every 4th frame with accumulated time (staggered)
    if (!c.isPlayer && c.alive && c.mode === 'ground' && c.camD2 > LOD_D2 && !(c.target && c.target.isPlayer)) {
      c.lodAcc += dt;
      if ((frameN + c.lodPhase) % 4 !== 0) continue;
      const d = Math.min(c.lodAcc, 0.1); c.lodAcc = 0; updateChar(c, d); continue;
    }
    c.lodAcc = 0;
    updateChar(c, dt);
  }
  sweepPickTrails(dt);
  updateImpostors();
  if (frameN % 180 === 0 && loot.length > 150) { let j = 0; for (let i = 0; i < loot.length; i++) if (loot[i].alive) loot[j++] = loot[i]; loot.length = j; }
  updatePadsVents(dt);
  updateMarker(dt); updatePing(dt);
  updateDayNight(dt);
  updateAmbient(dt);
  updateRipples(dt);
  updatePickFX(dt);
  updateBuilds(dt);
  updateWorld(dt);
  // dérive des nuages au vent (retour en boucle de l'autre côté du ciel)
  for (const c of clouds) { c.position.x += c.userData.wind * dt; if (c.position.x > 1180) c.position.x = -1180; }
  updateParticles(dt);
  updateDebris(dt); processCollapse(); updateCircuit(dt);
  updateDrops(dt);
  updateLightPool();
  updateWeak(dt);
  play.update(dt); fx.update(dt);
}
function frame() {
  requestAnimationFrame(frame);
  const rawDt = clock.getDelta(), dt = Math.min(rawDt, 0.05); adaptRes(rawDt);
  // ralenti du top 1 : 1,4 s sur l'horloge réelle, le monde tourne au ralenti
  let sdt = dt;
  if (FEEL.hitStop > 0) { FEEL.hitStop -= dt; sdt = dt * 0.12; }
  if (top1Pending) {
    if (performance.now() >= top1Until) { top1Pending = false; startVictory(); }
    else sdt = dt * 0.22;
  }
  // sur téléphone, les contrôles tactiles disparaissent devant les menus + reset des commandes
  syncTouchUI();
  step(sdt);
  updateCamera(dt);
  updateUnderwaterFX();
  if (state !== 'menu') {
    updateGhost();
    updateHUD(dt);
    updateDmgNums(dt);
    updateMaps(dt);
    const lp = player.alive ? player.pos : camera.position;
    sunLight.position.copy(lp).add(SUN_OFF); sunLight.target.position.copy(lp);
  } else { sunLight.position.copy(SUN_OFF).multiplyScalar(1.5); sunLight.target.position.set(0, 0, 0); }
  updateLamps(); cullSmall(dt);
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = (shadowN++ & 1) === 0; // ombres recalculées une image sur deux
  grass.uniforms.uVH.value = renderer.domElement.height; // taille d'un pixel à l'écran : les brins lointains ne descendent jamais sous ~1 pixel
  flora.update(camera.position); bendGrass(); grass.update(camera.position);
  updateFeel(dt);
  syncLin(); syncPost(); outline.render(scene, camera);
  updateConfetti(dt);
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 0.5) { $('perf').textContent = Math.round(fpsN / fpsAcc) + ' fps'; fpsAcc = 0; fpsN = 0; }
}
requestAnimationFrame(frame);

// Testing hooks
// advanceTime : hook d'avance rapide POUR LES TESTS UNIQUEMENT. Les scripts QA
// (qa-c2s2, qa-anim) l'appellent des milliers de fois et ne lisent que l'état du
// jeu (positions, modes, DOM) — jamais les pixels. Le rendu complet de la scène
// coûtait plusieurs secondes par appel sur les runners CI en headless (1 seule
// frame = 1 à 6 s en logiciel) : un evaluate pouvait dépasser les 30 min du
// protocolTimeout et tuer le workflow. On simule donc sans rendre ; la boucle
// rAF normale continue de rendre la scène en temps réel de son côté.
window.advanceTime = (ms) => { const n = Math.ceil(ms / 16.67); for (let i = 0; i < n; i++) { step(1 / 60); updateCamera(1 / 60); } updateGhost(); updateHUD(0.2); updateMaps(0.2); syncLin(); scene.updateMatrixWorld(); };
window.render_game_to_text = () => JSON.stringify({
  state, t: Math.round(gameT), player: player && { pos: player.pos.toArray().map((v) => +v.toFixed(1)), mode: player.mode, hp: Math.round(player.hp), shield: player.shield, kills: player.kills, mats: player.mats, slots: player.slots.map((s) => s && (s.id + (s.mag !== undefined ? ':' + s.mag : ''))), cur: player.cur, buildMode },
  build: { piece: buildPiece, rotation: buildRot, editing: !!editing }, marker: { on: marker.on, pos: marker.pos.toArray() }, shoulder: shoulderSide, inventoryOpen: touchBagOpen,
  alive: chars.filter((c) => c.alive && !c.hench).length, storm: { phase: storm.phase, r: Math.round(storm.r), stage: storm.stage }, builds: builds.size,
});
window.__game = { houses: grassHouses, relief: { RIVER, FALLS, CAVE, MASSIF_RAMP, caveAt, terrainMeshH, mountainW, slopeLimit, riverNear: (x, z, pad) => { const r = riverNear(x, z, pad); return r && { ...r }; }, riverSurfAt, get circuit() { return circuit; }, circuitProgress, fallsCave }, rocks, clouds, get play() { return play; }, fx, flora, grass, doors, structs, rebuildHouse, towers, outline,
  ambient: { get birds() { return birds; }, get bflies() { return bflies; }, get fishes() { return fishes; }, get fireflies() { return ffPts; }, get ripples() { return ripples; }, get nightF() { return nightF; }, splashFX, ripple, spawnFish, updateDayNight }, vehicles, enterVehicle, exitVehicle, startEdit, confirmEdit, applyEdit, builds, mates, setMarker, pads, vents, get editing() { return editing; }, botBox, leaderboard, get tod() { return tod; }, set tod(v) { tod = v; }, drops, spawnSupplyDrop, weak, stats, get xp() { return matchXP; }, chests, ammoBoxes, get gameT() { return gameT; }, get busActive() { return bus.active; }, get bus() { return bus; }, waveAt, get footprints() { return footPrints.filter((f) => f.life > 0).length; }, get snowfall() { return snowF.k; },  damage: (...a) => damageChar(...a), damageStruct, resetEdit, debris, explodeAt, houseZones, buildBlocked, buildBaseY, get debrisAwake() { return debAwake; }, colsRaw: (x, z, r) => queryCols(x, z, r, []).filter((c) => c.alive !== false), exitVehicle, colsAt: (x, z, r) => { const o = []; queryCols(x, z, r, o); return o.filter((c) => c.alive !== false).map((c) => ({ kind: c.kind, type: c.type, minX: c.minX, maxX: c.maxX, minZ: c.minZ, maxZ: c.maxZ, minY: c.minY, maxY: c.maxY, passable: !!c.passable })); }, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geo: renderer.info.memory.geometries, targets: rayTargets.length }), stepOnly: (dt) => step(dt), castRay, terrainH: terrainH, camera, THREE, POIS, loot, bots, spawnLoot, randWeaponItem, pickupItem, interact, selectSlot, fire, terrainH, get player() { return player; }, chars, keys, mouse, setCam: (y, p) => { camYaw = y; camPitch = p; }, startGame, jumpFromBus: () => jumpFromBus(player), setBuildMode, placeBuild, computeTarget, storm, vaults, booths, SPY_STAFF, openVault, openChest, setDisguise: (on, outfit) => setDisguise(player, on, false, outfit), SHADOW_OUTFITS, get bosses() { return chars.filter((c) => c.boss); }, get henchmen() { return chars.filter((c) => c.hench); }, doors, toggleDoor, win: () => startVictory(), get matchOver() { return matchOver; }, get grottoSkullBounds() { return grottoSkullBounds; }, get terrainMesh() { return terrainMeshRef; }, get grottoRockMesh() { return grottoRockMesh; }, inGrotto, get scene() { return scene; },
  PHASES, stormDamageFor, get playerTotal() { return PLAYER_TOTAL; }, propCols, binds: BIND, settings: SET, get busEnded() { return bus.ended; }, matGain, matFlights: () => matFlights.length, pickTrailPool, goDown, reviveChar, canGoDown, ping, pingAhead, get marker() { return marker; },
  // capture libre (QA visuelle) : rendu depuis un point de vue arbitraire
  FEEL, SET, SND, UI, beginTop1, showElimCard, pickToast, uiShieldBreak, bulletImpact, updateFeel, bulletWhiz, audioInfo, sfx,
  snapPost: (x, y, z, lx, ly, lz) => { const p0 = camera.position.clone(), q0 = camera.quaternion.clone(); camera.position.set(x, y, z); camera.lookAt(lx, ly, lz); camera.updateMatrixWorld(); updateFeel(0.016); flora.update(camera.position); grass.update(camera.position); syncLin(); syncPost(); outline.render(scene, camera); const u = renderer.domElement.toDataURL('image/png'); camera.position.copy(p0); camera.quaternion.copy(q0); return u; },
  snap: (x, y, z, lx, ly, lz) => { const p0 = camera.position.clone(), q0 = camera.quaternion.clone(); camera.position.set(x, y, z); camera.lookAt(lx, ly, lz); camera.updateMatrixWorld(); flora.update(camera.position); grass.update(camera.position); renderer.render(scene, camera); const u = renderer.domElement.toDataURL('image/png'); camera.position.copy(p0); camera.quaternion.copy(q0); return u; } };
// storm est aussi exposé directement : window.__game.storm

play = createPlay({
  THREE, scene, camera, BOX, matC, addBox, bake, terrainH, queryCols, inGrotto, fx, sfx, sfxAt, showCenter, addXP, chars, bots, vehicles, doors, chests, POIS, MR, rand, pick, clamp, lerp, $, RAR, WEAPONS, storm, stats,
  propBox, makeStructBox, destroyStruct, explodeAt, spawnLoot, randWeaponItem, ammoFor, magOf, randomLandPoint, setBuildModeOff, updateHotbar, updateHUDStatic, camKick,
  shakeCam: (k) => { shake = Math.max(shake, k); }, breakDisguise: (p) => { if (p.disguise) setDisguise(p, false, true); },
  matTotal: () => player.mats.wood + player.mats.stone + player.mats.metal,
  surfH: (c, x, z) => c.type === 'slope' ? slopeH(c, x, z) : c.type === 'ramp' ? rampH(c, x, z) : c.type === 'cone' ? coneH(c, x, z) : null,
  topAt: (x, z) => { let y = terrainH(x, z); for (const c of queryCols(x, z, 0.5, [])) if (c.alive && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) y = Math.max(y, c.type === 'slope' ? slopeH(c, x, z) : c.maxY); return y; },
  get player() { return player; }, get gameT() { return gameT; }, get state() { return state; },
});
missions = createMissions({
  get player() { return player; }, stats, storm, sfx,
  addXP, xpK: () => THR.xp,
  aliveCount: () => chars.reduce((n, c) => n + (c.alive && !c.hench ? 1 : 0), 0),
  missionFX: () => { if (!player) return; fx.pickup(player.pos, 0xffd23f); fx.ring(player.pos.x, player.pos.y + 0.9, player.pos.z, 3.2, 0xffd23f, 1.6, 0.5); camKick(0.12); },
  banner: (title, sub) => { const b = $('mBanner'); b.innerHTML = `<b>${title}</b><span>${sub}</span>`; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); },
});
cutGrass();
// LAMPES : chaque lampe du décor était calculée pour chaque pixel de l'image (49 sur l'île, plus de la
// moitié du temps de rendu). Elles restent en place (et continuent de clignoter) mais ne sont plus rendues
// directement : un petit nombre de lampes réelles prend, à chaque image, la place des plus proches.
const LAMPS = [], LAMP_SLOTS = [];
scene.traverse((o) => { if (o.isPointLight) LAMPS.push(o); });
for (const l of LAMPS) l.layers.disableAll();
for (let i = 0; i < (LOWQ ? 2 : HIGHQ ? 5 : 3); i++) { const l = new THREE.PointLight(0xffffff, 0, 6); l.userData.slot = true; scene.add(l); LAMP_SLOTS.push(l); }
const _lampL = [];
// Petits objets lointains : pas dessinés (coffres, caisses, portes, modèles du butin)
let cullT = 0, shadowN = 0;
function cullSmall(dt) {
  cullT -= dt; if (cullT > 0) return; cullT = 0.25;
  const c = camera.position, R1 = (LOWQ ? 60 : HIGHQ ? 110 : 85) ** 2, R2 = (LOWQ ? 45 : HIGHQ ? 80 : 65) ** 2, near = (p, r) => (p.x - c.x) ** 2 + (p.z - c.z) ** 2 + (p.y - c.y) ** 2 < r;
  if (scopeOn) { for (const d of doors) d.group.visible = true; for (const q of chests) q.mesh.visible = true; return; } // lunette : on voit loin
  for (const d of doors) d.group.visible = near(d.group.position, R1);
  for (const q of chests) q.mesh.visible = near(q.mesh.position, R1);
  for (const q of ammoBoxes) q.mesh.visible = near(q.mesh.position, R2);
  for (const l of loot) if (l.alive) { l.model.visible = near(l.pos, R2); l.mesh.visible = near(l.pos, R1 * 4); }
}
function updateLamps() {
  _lampL.length = 0;
  for (const l of LAMPS) {
    if (!(l.intensity > 0)) continue;
    let on = true; for (let o = l; o && o !== scene; o = o.parent) if (!o.visible) { on = false; break; }
    if (!on) continue;
    if (l.parent === scene) _v1.copy(l.position); else _v1.setFromMatrixPosition(l.matrixWorld);
    const d = _v1.distanceTo(camera.position) - (l === flashLight ? 60 : l.distance * 0.5); if (d > 70) continue;
    l.userData.score = d; _lampL.push(l);
  }
  _lampL.sort((a, b) => a.userData.score - b.userData.score);
  const n = LAMP_SLOTS.length, next = _lampL[n] ? _lampL[n].userData.score : 70;
  for (let i = 0; i < n; i++) {
    const S_ = LAMP_SLOTS[i], l = _lampL[i];
    if (!l) { S_.intensity = 0; continue; }
    if (l.parent === scene) S_.position.copy(l.position); else S_.position.setFromMatrixPosition(l.matrixWorld);
    S_.color.copy(l.color); S_.distance = l.distance; S_.decay = l.decay;
    S_.intensity = l.intensity * clamp((next - l.userData.score) / 5, 0, 1); // s'éteint en douceur avant de céder sa place
  }
}
// Auto-start the match once everything is built
refreshLabels();
setTimeout(() => {
  startGame();
  const ld = document.getElementById('loading'); if (ld) { ld.classList.add('done'); setTimeout(() => ld.remove(), 600); }
  window.focus();
}, 250);
