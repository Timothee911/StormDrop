// Procedural Web Audio sound effects (no files needed)
let ctx = null, master = null, sfxBus = null, musicBus = null, noiseBuf = null, revIn = null;
// hauteur aléatoire du son en cours : chaque tir, pas, coup sonne un peu différemment
let PF = 1;
const NOVAR = new Set(['hit', 'head', 'shieldhit', 'click', 'uihover', 'uiclick', 'warn', 'victory', 'elim', 'chest', 'tick', 'streak', 'heart', 'xp']);
// boucles d'ambiance : vent (chute, planeur, vitesse) et ressac de la mer
const LOOPS = {};
let VOL = 0.8, MUS = 0.5;
export function setVolumes(v, m) { VOL = v; MUS = m; if (master) { sfxBus.gain.value = 0.55 * VOL; musicBus.gain.value = 0.22 * MUS * Math.max(0.0001, VOL > 0 ? 1 : 0); } }

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.connect(master); musicBus = ctx.createGain(); musicBus.connect(master); setVolumes(VOL, MUS);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // réverbération (réponse impulsionnelle générée) : écho des tirs lointains et de la Grotte
    const len = Math.floor(ctx.sampleRate * 2.2), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const b = ir.getChannelData(c); for (let i = 0; i < len; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) * (i < 400 ? i / 400 : 1); }
    const conv = ctx.createConvolver(); conv.buffer = ir; revIn = ctx.createGain(); revIn.gain.value = 0.8;
    const revLp = ctx.createBiquadFilter(); revLp.type = 'lowpass'; revLp.frequency.value = 3200;
    revIn.connect(conv); conv.connect(revLp); revLp.connect(sfxBus);
  } catch (e) { ctx = null; }
  resumeMusicIfPending();
}

// sortie d'un son : volume -> (filtre passe-bas de distance) -> panoramique -> bus, + envoi vers la réverbération
function out(vol, pan, o) {
  const g = ctx.createGain(); g.gain.value = vol;
  let n = g;
  if (o && o.lp && o.lp < 16000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(300, o.lp); f.Q.value = 0.5; g.connect(f); n = f; }
  if (ctx.createStereoPanner) {
    const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
    n.connect(p); p.connect(sfxBus);
  } else n.connect(sfxBus);
  if (o && o.rev > 0.01 && revIn) { const r = ctx.createGain(); r.gain.value = Math.min(1, o.rev); n.connect(r); r.connect(revIn); }
  return g;
}
function noise(dest, t0, dur, type, freq, q, attack, peak) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq * PF; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(dest);
  s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.05);
}
function tone(dest, t0, dur, type, f0, f1, peak) {
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0 * PF, t0);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1 * PF), t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.05);
}

let lastName = '', lastT = 0;
export function sfx(name, vol = 1, pan = 0, opts) {
  if (!ctx || vol < 0.02) return;
  const t = ctx.currentTime;
  // même son déclenché plusieurs fois dans la même milliseconde (plombs du fusil à pompe) : un seul
  if (name === lastName && t - lastT < 0.004) return; lastName = name; lastT = t;
  PF = NOVAR.has(name) ? 1 : 0.94 + Math.random() * 0.12;
  const o = out(vol, pan, opts);
  switch (name) {
    case 'ar': noise(o, t, 0.22, 'lowpass', 2600, 0.7, 0.002, 0.9); tone(o, t, 0.1, 'sine', 160, 45, 0.7); break;
    case 'smg': noise(o, t, 0.12, 'lowpass', 3400, 0.7, 0.002, 0.6); tone(o, t, 0.06, 'square', 220, 80, 0.15); break;
    case 'shotgun': noise(o, t, 0.45, 'lowpass', 1500, 0.6, 0.003, 1.2); tone(o, t, 0.2, 'sine', 110, 35, 1.0); break;
    case 'sniper': noise(o, t, 0.08, 'highpass', 3000, 0.7, 0.001, 0.9); noise(o, t, 0.8, 'lowpass', 900, 0.5, 0.005, 1.1); tone(o, t, 0.35, 'sine', 90, 30, 1.0); break;
    case 'pick': noise(o, t, 0.12, 'bandpass', 700, 1.5, 0.002, 0.9); tone(o, t, 0.08, 'triangle', 260, 140, 0.3); break;
    // --- impacts de pioche différenciés : chaque matériau a sa signature
    // (pitch, filtration, résonance) et chaque coup varie légèrement
    // (détune aléatoire) pour ne jamais sonner deux fois pareil.
    case 'pickWood': { const p = 0.93 + Math.random() * 0.13; // bois : mat, sourd, épais
      noise(o, t, 0.11, 'bandpass', 640 * p, 1.4, 0.002, 0.9);
      tone(o, t, 0.09, 'triangle', 255 * p, 135, 0.4);
      tone(o, t + 0.012, 0.05, 'sine', 135 * p, 92, 0.3); break; }
    case 'pickStone': { const p = 0.93 + Math.random() * 0.13; // pierre : claquement sec, brillant
      noise(o, t, 0.08, 'bandpass', 1750 * p, 2.2, 0.001, 0.85);
      tone(o, t, 0.045, 'square', 430 * p, 310, 0.2);
      noise(o, t + 0.012, 0.11, 'lowpass', 950 * p, 0.8, 0.004, 0.4); break; }
    case 'pickMetal': { const p = 0.93 + Math.random() * 0.13; // métal : clang qui sonne, deux partiels
      tone(o, t, 0.16, 'triangle', 760 * p, 690, 0.32);
      tone(o, t, 0.11, 'sine', 1280 * p, 1210, 0.22);
      noise(o, t, 0.05, 'highpass', 2600 * p, 0.8, 0.001, 0.4); break; }
    case 'critWood': { const p = 1.22 + Math.random() * 0.13; // crit : même matériau, plus fort, plus haut, qui sonne
      noise(o, t, 0.14, 'bandpass', 900 * p, 1.6, 0.001, 1.0);
      tone(o, t, 0.12, 'triangle', 330 * p, 175, 0.5);
      tone(o, t + 0.02, 0.14, 'sine', 880 * p, 1500, 0.2); break; }
    case 'critStone': { const p = 1.22 + Math.random() * 0.13;
      noise(o, t, 0.1, 'bandpass', 2300 * p, 2.4, 0.001, 0.95);
      tone(o, t, 0.06, 'square', 560 * p, 400, 0.24);
      tone(o, t + 0.02, 0.16, 'sine', 950 * p, 1900, 0.22); break; }
    case 'critMetal': { const p = 1.22 + Math.random() * 0.13;
      tone(o, t, 0.22, 'triangle', 990 * p, 880, 0.38);
      tone(o, t, 0.16, 'sine', 1660 * p, 1560, 0.26);
      tone(o, t + 0.02, 0.2, 'sine', 1320 * p, 2600, 0.18);
      noise(o, t, 0.06, 'highpass', 3200 * p, 0.9, 0.001, 0.45); break; }
    case 'swing': noise(o, t, 0.15, 'bandpass', 1800, 2.0, 0.04, 0.25); break;
    case 'hit': tone(o, t, 0.06, 'square', 1500, 1500, 0.12); break;
    case 'head': tone(o, t, 0.09, 'square', 2400, 2400, 0.14); tone(o, t + 0.03, 0.08, 'sine', 3200, 3200, 0.12); break;
    case 'shieldhit': tone(o, t, 0.08, 'triangle', 900, 1400, 0.2); break;
    case 'build': tone(o, t, 0.09, 'triangle', 320, 180, 0.4); noise(o, t, 0.07, 'bandpass', 2000, 1.0, 0.002, 0.3); break;
    case 'break': noise(o, t, 0.35, 'lowpass', 1200, 0.8, 0.003, 0.9); tone(o, t, 0.2, 'sawtooth', 140, 50, 0.25); break;
    case 'reload': tone(o, t, 0.05, 'square', 600, 400, 0.12); tone(o, t + 0.35, 0.05, 'square', 800, 500, 0.14); break;
    case 'pickup': tone(o, t, 0.16, 'sine', 420, 980, 0.3); break;
    case 'chest': [523, 659, 784, 1046].forEach((f, i) => tone(o, t + i * 0.07, 0.25, 'triangle', f, f, 0.25)); break;
    case 'door': tone(o, t, 0.22, 'sawtooth', 90, 170, 0.1); noise(o, t + 0.16, 0.1, 'lowpass', 900, 1.2, 0.01, 0.25); break;
    case 'hurt': noise(o, t, 0.2, 'lowpass', 600, 0.8, 0.005, 0.6); break;
    case 'elim': [392, 523, 659].forEach((f, i) => tone(o, t + i * 0.05, 0.4, 'triangle', f, f, 0.22)); break;
    case 'jump': tone(o, t, 0.12, 'sine', 240, 420, 0.12); break;
    case 'glide': noise(o, t, 0.6, 'bandpass', 500, 0.6, 0.15, 0.25); break;
    case 'heal': tone(o, t, 0.4, 'sine', 500, 900, 0.2); tone(o, t + 0.1, 0.4, 'sine', 700, 1200, 0.15); break;
    case 'storm': noise(o, t, 0.5, 'lowpass', 300, 0.5, 0.1, 0.5); tone(o, t, 0.5, 'sawtooth', 70, 60, 0.08); break;
    case 'warn': tone(o, t, 0.3, 'square', 660, 660, 0.12); tone(o, t + 0.35, 0.3, 'square', 660, 660, 0.12); break;
    case 'victory': [523, 659, 784, 1046, 1318].forEach((f, i) => tone(o, t + i * 0.12, 0.6, 'triangle', f, f, 0.25)); break;
    case 'step': noise(o, t, 0.07, 'lowpass', 500, 0.8, 0.003, 0.5); break;
    case 'step_grass': noise(o, t, 0.08, 'bandpass', 1400, 0.6, 0.004, 0.35); break;
    case 'step_sand': noise(o, t, 0.12, 'highpass', 2200, 0.5, 0.01, 0.25); break;
    case 'step_snow': noise(o, t, 0.14, 'bandpass', 900, 1.4, 0.02, 0.45); noise(o, t + 0.03, 0.06, 'highpass', 3000, 0.7, 0.004, 0.12); break;
    case 'step_wood': tone(o, t, 0.06, 'triangle', 190, 120, 0.35); noise(o, t, 0.05, 'bandpass', 700, 2, 0.002, 0.3); break;
    case 'step_stone': tone(o, t, 0.04, 'square', 420, 300, 0.08); noise(o, t, 0.05, 'highpass', 1800, 1, 0.002, 0.35); break;
    case 'step_metal': tone(o, t, 0.12, 'triangle', 820, 760, 0.12); tone(o, t, 0.1, 'sine', 1240, 1180, 0.06); break;
    case 'step_water': noise(o, t, 0.22, 'bandpass', 600, 0.8, 0.03, 0.5); break;
    case 'splash': noise(o, t, 0.55, 'lowpass', 1100, 0.6, 0.006, 1.1); tone(o, t, 0.2, 'sine', 190, 70, 0.5); break;
    case 'plip': tone(o, t, 0.1, 'sine', 950, 320, 0.3); break;
    case 'equip': tone(o, t, 0.05, 'square', 500, 700, 0.07); noise(o, t + 0.04, 0.06, 'bandpass', 2500, 2, 0.002, 0.25); break;
    case 'edit': tone(o, t, 0.06, 'sine', 1200, 1500, 0.12); break;
    case 'editok': tone(o, t, 0.08, 'triangle', 600, 900, 0.2); noise(o, t, 0.1, 'bandpass', 1500, 1.5, 0.003, 0.3); break;
    case 'boing': tone(o, t, 0.45, 'sine', 180, 720, 0.45); tone(o, t, 0.3, 'triangle', 90, 300, 0.2); break;
    case 'whoosh': noise(o, t, 1.2, 'bandpass', 700, 0.5, 0.25, 0.6); break;
    case 'chute': noise(o, t, 0.3, 'lowpass', 900, 0.6, 0.01, 0.5); tone(o, t, 0.2, 'sine', 160, 120, 0.15); break;
    case 'horn': tone(o, t, 0.35, 'square', 330, 330, 0.12); tone(o, t, 0.35, 'square', 415, 415, 0.1); break;
    case 'engine': tone(o, t, 0.16, 'sawtooth', 60 + vol * 0, 70, 0.12); break;
    case 'hum': tone(o, t, 0.6, 'sine', 523, 523, 0.06); tone(o, t + 0.15, 0.6, 'sine', 784, 784, 0.04); tone(o, t + 0.3, 0.5, 'sine', 1046, 1046, 0.03); break;
    case 'land': noise(o, t, 0.18, 'lowpass', 700, 0.8, 0.004, 0.7); break;
    case 'drive': noise(o, t, 0.25, 'lowpass', 220, 1.2, 0.02, 0.6); break;
    case 'crit': tone(o, t, 0.12, 'sine', 900, 1800, 0.35); noise(o, t, 0.1, 'bandpass', 1200, 2, 0.002, 0.6); break;
    case 'rotor': noise(o, t, 0.11, 'lowpass', 260, 1.4, 0.006, 0.7); tone(o, t, 0.09, 'sine', 62, 44, 0.35); break; // pale d'hélico : « tchop » sourd
    case 'boom': noise(o, t, 1.1, 'lowpass', 900, 0.5, 0.004, 1.5); noise(o, t, 0.16, 'highpass', 1800, 0.6, 0.002, 0.5); tone(o, t, 0.7, 'sine', 95, 26, 1.3); noise(o, t + 0.12, 1.5, 'lowpass', 260, 0.6, 0.05, 0.6); break;
    case 'shock': tone(o, t, 0.5, 'sine', 620, 70, 0.8); noise(o, t, 0.45, 'bandpass', 900, 0.7, 0.004, 0.9); tone(o, t, 0.3, 'triangle', 1400, 200, 0.25); break;
    case 'shieldbreak': noise(o, t, 0.35, 'highpass', 3200, 0.8, 0.002, 0.6); [2600, 1950, 3300, 1500].forEach((f, i) => tone(o, t + i * 0.03, 0.22, 'triangle', f, f * 0.6, 0.16)); break;
    case 'climb': noise(o, t, 0.16, 'bandpass', 900, 0.9, 0.03, 0.45); tone(o, t + 0.1, 0.08, 'triangle', 170, 110, 0.25); break;
    case 'roll': noise(o, t, 0.34, 'bandpass', 620, 0.8, 0.06, 0.6); noise(o, t + 0.18, 0.14, 'lowpass', 420, 0.8, 0.01, 0.6); break;
    case 'throw': noise(o, t, 0.22, 'bandpass', 1500, 1.2, 0.05, 0.5); break;
    case 'clank': tone(o, t, 0.09, 'triangle', 1250, 820, 0.22); noise(o, t, 0.05, 'highpass', 2500, 1, 0.002, 0.3); break;
    case 'tick': tone(o, t, 0.05, 'square', 1900, 1900, 0.1); break;
    case 'hiss': noise(o, t, 2.2, 'highpass', 2600, 0.5, 0.15, 0.4); break;
    case 'forge': [0, 0.14, 0.3].forEach((d, i) => { tone(o, t + d, 0.3, 'triangle', 1500 + i * 260, 1300 + i * 260, 0.28); noise(o, t + d, 0.06, 'bandpass', 3000, 1.4, 0.002, 0.6); }); tone(o, t + 0.42, 0.5, 'sine', 780, 1560, 0.25); break;
    case 'mission': [523, 659, 784, 1046].forEach((f, i) => tone(o, t + i * 0.07, 0.28, 'triangle', f, f, 0.2)); tone(o, t + 0.3, 0.7, 'sine', 1568, 1568, 0.12); noise(o, t + 0.28, 0.4, 'highpass', 5200, 0.6, 0.01, 0.18); break;
    case 'threat': tone(o, t, 0.55, 'sawtooth', 110, 98, 0.12); tone(o, t + 0.18, 0.7, 'sawtooth', 98, 82, 0.12); noise(o, t, 0.8, 'lowpass', 300, 0.7, 0.2, 0.4); break;
    case 'contract': [392, 523, 784].forEach((f, i) => tone(o, t + i * 0.09, 0.3, 'square', f, f, 0.09)); tone(o, t + 0.27, 0.5, 'triangle', 1046, 1046, 0.18); break;
    case 'zip': noise(o, t, 0.4, 'bandpass', 2100, 3, 0.05, 0.45); tone(o, t, 0.35, 'sawtooth', 240, 330, 0.05); break;
    case 'medal': [659, 880, 1318].forEach((f, i) => tone(o, t + i * 0.06, 0.34, 'triangle', f, f, 0.22)); break;
    case 'meteor': noise(o, t, 2.4, 'bandpass', 420, 0.5, 0.9, 0.9); tone(o, t, 2.4, 'sawtooth', 190, 60, 0.12); break;
    case 'event': [196, 294, 392, 587].forEach((f, i) => tone(o, t + i * 0.13, 0.5, 'sawtooth', f, f, 0.1)); tone(o, t + 0.5, 0.9, 'triangle', 784, 784, 0.22); break;
    case 'heart': tone(o, t, 0.14, 'sine', 62, 40, 1.0); tone(o, t + 0.2, 0.16, 'sine', 54, 36, 0.8); break;
    case 'click': tone(o, t, 0.04, 'square', 900, 900, 0.08); break;
    // --- nouveaux sons
    case 'whiz': noise(o, t, 0.22, 'bandpass', 2600, 3.5, 0.08, 0.55); tone(o, t, 0.18, 'sine', 1900, 700, 0.07); break; // balle qui frôle
    case 'casing': tone(o, t, 0.05, 'triangle', 3400, 3200, 0.06); tone(o, t + 0.08, 0.04, 'triangle', 4200, 4000, 0.04); break;
    case 'uihover': tone(o, t, 0.045, 'sine', 1250, 1400, 0.05); break;
    case 'uiclick': tone(o, t, 0.07, 'triangle', 650, 1150, 0.14); noise(o, t, 0.04, 'bandpass', 3000, 1.5, 0.001, 0.12); break;
    case 'streak': [659, 784, 988, 1319].forEach((f, i) => tone(o, t + i * 0.06, 0.32, 'square', f, f, 0.07)); tone(o, t + 0.24, 0.5, 'triangle', 1319, 1319, 0.16); break;
    case 'xp': tone(o, t, 0.12, 'sine', 880, 1320, 0.1); break;
    case 'rare': [1046, 1318, 1568, 2093].forEach((f, i) => tone(o, t + i * 0.05, 0.4, 'sine', f, f, 0.08)); break; // objet épique ou légendaire ramassé
    case 'stormclose': noise(o, t, 1.6, 'lowpass', 220, 0.7, 0.4, 0.8); tone(o, t, 1.4, 'sawtooth', 55, 42, 0.08); break;
  }
}
// boucle continue (bruit filtré) dont on règle le niveau chaque image : vent et mer
function loop(name, type, freq, q) {
  if (LOOPS[name]) return LOOPS[name];
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = 0;
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start();
  return (LOOPS[name] = { f, g, lvl: 0 });
}
export function setWind(level) {
  if (!ctx) return; const L = loop('wind', 'bandpass', 500, 0.7); const t = ctx.currentTime;
  level = Math.max(0, Math.min(1, level)); if (Math.abs(level - L.lvl) < 0.01) return; L.lvl = level;
  L.g.gain.setTargetAtTime(level * 0.55, t, 0.15); L.f.frequency.setTargetAtTime(380 + level * 1100, t, 0.2);
}
export function setOcean(level) {
  if (!ctx) return; const L = loop('ocean', 'lowpass', 520, 0.4); const t = ctx.currentTime;
  level = Math.max(0, Math.min(1, level)); L.lvl = level;
  // ressac : le niveau ondule lentement comme des vagues qui se brisent
  const sw = 0.55 + 0.45 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1);
  L.g.gain.setTargetAtTime(level * 0.32 * sw, t, 0.25);
}
// grondement d'une cascade (bruit large, grave et chuintant)
export function setFalls(level) {
  if (!ctx) return; const L = loop('falls', 'bandpass', 700, 0.35); const t = ctx.currentTime;
  level = Math.max(0, Math.min(1, level)); if (Math.abs(level - L.lvl) < 0.01) return; L.lvl = level;
  L.g.gain.setTargetAtTime(level * 0.5, t, 0.3);
}
export function audioInfo() { return { ctx: !!ctx, music: musName, wind: LOOPS.wind ? LOOPS.wind.lvl : 0, ocean: LOOPS.ocean ? LOOPS.ocean.lvl : 0 }; }

// ---------------------------------------------------------------------------
// Musique procédurale : une ambiance par phase (salon, hélico, saut, fin de partie,
// victoire, défaite), batterie synthétisée, fondu enchaîné entre deux morceaux
// ---------------------------------------------------------------------------
let musTimer = null, musStep = 0, musName = null, musGain = null;
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
// k/s/h : grosse caisse, caisse claire, charleston (16 pas) ; arp : arpège sur l'accord
const D_POP = { k: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0], s: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], h: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1] };
const D_DRIVE = { k: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], s: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], h: [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1] };
const D_TENSE = { k: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0], s: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1], h: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] };
const SONGS = {
  lobby: { bpm: 112, prog: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], lead: [76, 0, 74, 72, 0, 72, 74, 76, 0, 79, 76, 74, 72, 0, 69, 0], bass: [1, 0, 0, 1, 0, 0, 1, 0], steps: 16, drums: D_POP, dv: 0.6 },
  bus: { bpm: 100, prog: [[50, 57, 62], [48, 55, 60], [46, 53, 58], [45, 52, 57]], lead: [0, 0, 69, 0, 0, 0, 67, 0, 0, 0, 65, 0, 64, 0, 0, 0], bass: [1, 0, 1, 0, 1, 0, 1, 0], steps: 16, drums: { k: D_POP.k, s: D_POP.s, h: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0] }, dv: 0.45, rotor: true },
  drop: { bpm: 132, prog: [[52, 59, 64], [48, 55, 60], [55, 62, 67], [50, 57, 62]], lead: [76, 0, 79, 0, 83, 0, 79, 76, 0, 74, 0, 76, 79, 0, 0, 0], bass: [1, 1, 0, 1, 1, 0, 1, 1], arp: true, steps: 16, drums: D_DRIVE, dv: 0.85 },
  final: { bpm: 124, prog: [[45, 52, 57], [45, 52, 57], [41, 48, 53], [43, 50, 55]], lead: [0, 0, 0, 0, 69, 0, 0, 68, 0, 0, 0, 0, 64, 0, 65, 0], bass: [1, 1, 1, 1, 1, 1, 1, 1], arp: true, steps: 16, drums: D_TENSE, dv: 0.9, minor: true },
  victory: { bpm: 132, prog: [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]], lead: [72, 76, 79, 84, 0, 79, 84, 0, 77, 81, 84, 0, 79, 83, 86, 88], bass: [1, 0, 1, 0, 1, 0, 1, 0], steps: 16, once: 3, drums: D_DRIVE, dv: 0.8 },
  defeat: { bpm: 76, prog: [[57, 60, 64], [53, 57, 60], [52, 56, 59], [45, 52, 57]], lead: [72, 0, 0, 71, 0, 0, 69, 0, 0, 0, 68, 0, 0, 0, 0, 0], bass: [1, 0, 0, 0, 1, 0, 0, 0], steps: 16, once: 1, dv: 0 },
};
function mtone(t, f, dur, type, peak, dest) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
}
function mnoise(t, dur, type, freq, peak, dest) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
function kick(t, v, dest) { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16); const g = ctx.createGain(); g.gain.setValueAtTime(0.9 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.3); }
export function playMusic(name) {
  if (!ctx) { musName = name; return; }
  if (musName === name && musTimer) return;
  stopMusic(0.9); musName = name; musStep = 0;
  const S = SONGS[name]; if (!S) return;
  const dest = ctx.createGain(); dest.gain.setValueAtTime(0.0001, ctx.currentTime); dest.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 0.6); dest.connect(musicBus); musGain = dest;
  const stepDur = 60 / S.bpm / 4; let next = ctx.currentTime + 0.1, bars = 0;
  const timer = setInterval(() => {
    if (!ctx) return;
    while (next < ctx.currentTime + 0.25) {
      const bar = Math.floor(musStep / S.steps) % S.prog.length, st = musStep % S.steps, ch = S.prog[bar];
      if (st === 0) { ch.forEach((n) => mtone(next, NOTE(n), stepDur * 14, 'triangle', 0.1, dest)); bars++; if (S.once && bars > S.once * S.prog.length) { clearInterval(timer); if (musTimer === timer) { musTimer = null; musName = null; } return; } }
      if (S.bass && st % 2 === 0 && S.bass[(st / 2) % S.bass.length]) mtone(next, NOTE(ch[0] - 12), stepDur * 1.8, S.minor ? 'sawtooth' : 'sine', S.minor ? 0.09 : 0.28, dest);
      if (S.drums && S.dv) {
        const D = S.drums;
        if (D.k[st]) kick(next, S.dv, dest);
        if (D.s[st]) { mnoise(next, 0.16, 'bandpass', 1800, 0.32 * S.dv, dest); mtone(next, 190, 0.08, 'triangle', 0.12 * S.dv, dest); }
        if (D.h[st]) mnoise(next, st % 4 === 2 ? 0.07 : 0.035, 'highpass', 7200, 0.09 * S.dv, dest);
      }
      if (S.arp && st % 2 === 1) mtone(next, NOTE(ch[(st >> 1) % 3] + 12), stepDur * 1.6, 'square', 0.022, dest);
      if (S.rotor && st % 2 === 0) mnoise(next, 0.06, 'lowpass', 240, 0.12, dest);
      const l = S.lead[st]; if (l) mtone(next, NOTE(l), stepDur * 3, 'square', 0.03, dest);
      musStep++; next += stepDur;
    }
  }, 60);
  musTimer = timer;
}
// arrête la musique ; fade > 0 : fondu de sortie (en secondes) au lieu d'une coupure
export function stopMusic(fade = 0) {
  if (musTimer) clearInterval(musTimer);
  if (musGain && ctx) { const g = musGain; if (fade > 0) { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(g.gain.value, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + fade); setTimeout(() => g.disconnect(), fade * 1000 + 600); } else g.disconnect(); }
  musTimer = null; musName = null; musGain = null;
}
export function resumeMusicIfPending() { if (ctx && musName && !musTimer) { const n = musName; musName = null; playMusic(n); } }
