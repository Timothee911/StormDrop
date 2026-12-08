// Terrain, noise and map data (deterministic)
// Une île ~2,3x plus large que la version initiale pour retrouver l'échelle
// d'une grande carte battle royale, sans changer l'échelle des bâtiments.
// v22 : île agrandie de 25 % (MAP_K) — les POI s'écartent du centre, la toundra
// commence loin de l'Agence. La Grotte reste à sa place (bâtie en coordonnées
// absolues) et s'ouvre sur la mer par une baie profonde.
export const MAP_K = 1.25;
const S = (v) => v * MAP_K;
export const ISLAND_R = 500;
// 615 : le maillage terrain (2*615+120 = 1350 m, 400 cases) garde des cases de 3,375 m
export const WORLD_R = 615;
export const CELL = 4;
// Île ovale : étirée de 10 % d'ouest en est et aplatie de 10 % du nord au sud (rapport ~1,22).
// Les POI restent aux mêmes coordonnées : Le Requin reste un îlot ; le Yacht et
// La Plateforme sont en pleine mer (plus d'îlot aplani en dessous d'eux).
export const OVAL_X = 1.1, OVAL_Z = 0.9;

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(i, j) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z);
  const fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, z) {
  let s = 0, a = 0.5, f = 1;
  for (let k = 0; k < 4; k++) { s += a * vnoise(x * f, z * f); f *= 2.03; a *= 0.5; }
  return s / 0.9375;
}
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------------
// CÔTE : une silhouette découpée (caps, anses, deux grandes baies) au lieu d'un
// ovale bosselé. Le détail fin s'éteint du côté de La Grotte pour que son canyon
// débouche toujours sur la mer. x, z sont en coordonnées « ramenées au cercle ».
// ---------------------------------------------------------------------
const TAU = Math.PI * 2;
const angD = (a, b) => { const d = (((a - b + Math.PI) % TAU) + TAU) % TAU - Math.PI; return d; };
const ANG_GROTTO = Math.atan2(165 / OVAL_Z, 300 / OVAL_X);
const ANG_COVE = Math.atan2(165 / OVAL_Z, 303 / OVAL_X); // sortie du canyon de la Grotte
const BAYS = [
  { a: Math.atan2(-232 / OVAL_Z, 262 / OVAL_X), w: 0.11, k: 0.085 }, // baie du désert (nord-est)
  { a: Math.atan2(228 / OVAL_Z, -186 / OVAL_X), w: 0.1, k: 0.075 },  // anse de la Ferme (sud-ouest)
  { a: Math.atan2(-60 / OVAL_Z, -340 / OVAL_X), w: 0.05, k: 0.05 },  // estuaire de la rivière (ouest)
];
export function coastR(x, z) {
  const ang = Math.atan2(z, x), c = Math.cos(ang), s = Math.sin(ang);
  let k = 0.86 + 0.14 * vnoise(c * 2.2 + 5, s * 2.2 + 5);
  const calm = smooth(0.18, 0.42, Math.abs(angD(ang, ANG_GROTTO)));
  k += ((vnoise(c * 5.5 + 11, s * 5.5 - 3) - 0.5) * 0.13 + (vnoise(c * 14 + 2, s * 14 + 7) - 0.5) * 0.05) * calm;
  for (const b of BAYS) { const d = angD(ang, b.a) / b.w; k -= b.k * Math.exp(-d * d); }
  // baie de la Grotte : la côte garde son ancien rayon devant le canyon (qui débouche sur la mer)
  const dc = angD(ang, ANG_COVE) / 0.15;
  k *= 1 - (1 - 1 / MAP_K) * Math.exp(-dc * dc);
  return ISLAND_R * k;
}
// Falaises : sur certains secteurs de côte, la terre se relève puis plonge net
// dans la mer (0 = plage douce, 1 = falaise). Jamais devant les plages et ports.
const BEACHY = [[S(-265), S(164)], [S(-256), S(41)], [372, 18], [S(-292), S(-246)], [300, 165], [S(-340), S(-72)], [S(-300), S(156)]];
export function cliffAt(x, z) {
  const ang = Math.atan2(z / OVAL_Z, x / OVAL_X);
  let c = smooth(0.5, 0.64, vnoise(Math.cos(ang) * 3.1 + 21, Math.sin(ang) * 3.1 - 8));
  for (const [bx, bz] of BEACHY) c *= smooth(55, 110, Math.hypot(x - bx, z - bz));
  return c;
}
// Îlots rocheux au large : on peut y nager, y atterrir, s'y abriter.
export const ISLETS = [
  { x: 128, z: -338, r: 19, h: 8 }, { x: 398, z: 34, r: 15, h: 6 }, { x: -122, z: 334, r: 17, h: 7 },
  { x: -392, z: -128, r: 13, h: 5 }, { x: 262, z: 300, r: 12, h: 9 }, { x: -24, z: -352, r: 11, h: 6 },
].map((i) => ({ x: S(i.x), z: S(i.z), r: i.r * 1.15, h: i.h }));
// MASSIF DU NORD : un haut plateau (~26 m) coiffé de trois sommets enneigés, d'où
// part la rivière ; son rebord sud est creusé d'un cirque où tombe la cascade.
export const MASSIF = { x: S(-70), z: S(-215), rx: 80 * 1.15, rz: 52 * 1.15, top: 26,
  peaks: [{ x: S(-100), z: S(-232), a: 34, r: 33 }, { x: S(-40), z: S(-246), a: 27, r: 27 }, { x: S(-72), z: S(-258), a: 20, r: 22 }] };
// RAMPE D'ACCÈS AU MASSIF : une longue colline en pente douce (≤ ~15°) qui part du plateau (côté est)
// et descend vers la plaine du circuit ; sommet d'herbe praticable et flancs en talus
export const MASSIF_RAMP = { ax: -5, az: -258, bx: 62, bz: -192, ha: 27, hb: 12, w: 9 };
function rampAt(x, z) {
  const R = MASSIF_RAMP, ex = R.bx - R.ax, ez = R.bz - R.az, L2 = ex * ex + ez * ez;
  const t = ((x - R.ax) * ex + (z - R.az) * ez) / L2;
  if (t < -0.05 || t > 1.25) return null;
  const tc = Math.max(0, Math.min(1, t)), d = Math.abs((x - R.ax) * ez - (z - R.az) * ex) / Math.sqrt(L2);
  const hr = R.ha + (R.hb - R.ha) * smooth(0, 1, tc) - Math.max(0, t - 1) * Math.sqrt(L2) * 0.35;
  return { h: hr - Math.max(0, d - R.w) * 0.75, core: (1 - smooth(R.w, R.w + 4, d)) * (1 - smooth(1, 1.12, t)) };
}
function massifH(x, z) {
  const q = Math.hypot((x - MASSIF.x) / MASSIF.rx, (z - MASSIF.z) / MASSIF.rz);
  if (q > 2.2) return -99;
  const k = 1 - smooth(1, 1.5, q); // flancs raides : le massif se dresse en falaises au-dessus de la plaine
  let h = MASSIF.top * k;
  for (const p of MASSIF.peaks) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r) h += p.a * Math.pow(1 - d / p.r, 1.4); }
  const rid = 1 - Math.abs(2 * vnoise(x * 0.045 + 3, z * 0.045 - 5) - 1);
  return h + rid * 2.2 * k + (fbm(x * 0.09, z * 0.09) - 0.5) * 1.2 * k; // dessus du plateau plus régulier : grand replat d'herbe
}

function rawH(x, z) {
  const ux = x / OVAL_X, uz = z / OVAL_Z; // coordonnées « ramenées au cercle » pour la forme de la côte
  const r = Math.hypot(ux, uz);
  const coast = coastR(ux, uz), cl = cliffAt(x, z);
  const wid = 0.28 - 0.2 * cl; // largeur de la pente vers la mer : longue plage ou falaise
  const m = 1 - smooth(coast * (1 - wid), coast, r);
  const hills = fbm(x * 0.011 + 3, z * 0.011 + 7);
  const roll = fbm(x * 0.026 - 9, z * 0.026 + 21); // collines plus fines
  const mount = Math.max(0, fbm(x * 0.006 + 11, z * 0.006 + 2) - 0.46) * 2.3;
  let h = 2.2 + hills * 11 + (roll - 0.45) * 8 + mount * mount * 52;
  // dunes du désert : crêtes allongées (bruit en arêtes)
  const bw = biomeW(x, z);
  if (bw.desert > 0.01) h += bw.desert * (1 - Math.abs(2 * vnoise(x * 0.03 + z * 0.012, z * 0.055 - 4) - 1)) * 4.2;
  h += cl * 9 * smooth(coast * 0.7, coast * 0.88, r); // falaises : la côte se relève avant de plonger
  h = Math.max(h, massifH(x, z));
  { const rp = rampAt(x, z); if (rp && rp.h > h) h = rp.h; }
  h = h * m + (1 - m) * -6;
  for (const i of ISLETS) {
    const d = Math.hypot(x - i.x, z - i.z);
    if (d < i.r * 1.6) h = Math.max(h, -6 + (i.h + 6) * smooth(i.r * 1.6, i.r * 0.3, d) + (fbm(x * 0.2, z * 0.2) - 0.5) * 2.5 * smooth(i.r, 0, d));
  }
  return h;
}

// Carte inspirée du Chapitre 2 Saison 2 : cinq POI espions (L'Agence au
// centre, Le Requin, Le Yacht, La Grotte, La Plateforme) + lieux classiques.
export const POIS = [
  { name: "L'Agence", key: 'agency', spy: true, x: 0, z: 0, r: 62, style: 'agency' },
  { name: 'Le Requin', key: 'shark', spy: true, x: -292, z: -246, r: 24, style: 'shark' },
  { name: 'Le Yacht', key: 'yacht', spy: true, x: 412, z: -82, r: 42, style: 'yacht' },
  // La Grotte est sur la grande île : une caverne SÈCHE cachée sous une
  // montagne rocheuse, entrée par la grande arche rocheuse face à l'océan.
  { name: 'La Grotte', key: 'grotto', spy: true, x: 200, z: 165, r: 46, style: 'grotto' },
  { name: 'La Plateforme', key: 'rig', spy: true, x: -356, z: 192, r: 30, style: 'rig' },
  { name: 'Bois-Joli', x: -164, z: -132, r: 34, style: 'wood' },
  { name: 'Port-Rouillé', fixed: true, x: 372, z: 18, r: 37, style: 'brick' },
  { name: 'Ferme Fumante', x: -96, z: 187, r: 32, style: 'wood' },
  { name: 'Colline Cobalt', x: 78, z: -210, r: 32, style: 'adobe' },
  { name: 'Oasis Sèche', x: 237, z: -132, r: 30, style: 'adobe' },
  { name: 'Plage Coquillage', x: -265, z: 164, r: 29, style: 'beach' },
  { name: 'Docks Dorés', x: -256, z: 41, r: 32, style: 'brick' },
  { name: 'Village Vent', fixed: true, x: 118, z: 72, r: 34, style: 'wood' },
  { name: 'Mont Grêle', x: 160, z: 247, r: 28, style: 'chalet' },
  { name: 'Chalets Givrés', x: 41, z: 256, r: 28, style: 'chalet' },
  // lieux-dits sans village : circuit automobile du désert, cascade du massif
  { name: 'Circuit des Dunes', key: 'circuit', landmark: true, fixed: true, x: 150, z: -125, r: 108, style: 'circuit' },
  { name: 'Chutes Cachées', key: 'falls', landmark: true, noFlat: true, x: -75, z: -160, r: 18, style: 'falls' },
];
// carte agrandie : tous les lieux s'écartent du centre (sauf l'Agence et La Grotte, fixes)
for (const p of POIS) if (p.key !== 'agency' && p.key !== 'grotto' && !p.fixed) { p.x = S(p.x); p.z = S(p.z); }
for (const p of POIS) p.h = Math.max(2.5, rawH(p.x, p.z));
// Villages : plateau calé sur la grille de construction (multiples de 4 m) pour que
// les sols, plafonds et toits des maisons tombent pile sur les étages des constructions.
for (const p of POIS) if (!p.spy && !p.noFlat) p.h = Math.max(4, Math.round(p.h / 4) * 4);
// La Grotte : le POI reste un plateau (13,4) côté île mais la caverne est
// désormais SÈCHE (sol 3,4, au-dessus de la mer) et entièrement CACHÉE sous
// la montagne rocheuse : plus de rampe à ciel ouvert ni de cheminée — la seule
// entrée est la arche rocheuse (façade EST face à l'océan), au bout d'un
// canyon sec qui descend vers la mer.
POIS.find((p) => p.key === 'grotto').h = 13.4;
// L'Agence : légèrement surélevée (9) pour que son sous-sol (coffre-fort) reste
// au-dessus du niveau de la mer.
POIS.find((p) => p.key === 'agency').h = 9;

// CASCADE : la rivière du plateau tombe de DROP m dans un cirque creusé au rebord sud
// du massif. Le mur du cirque est abrupt côté cascade, en pente douce côté aval.
export const FALLS = { x: S(-75), z: S(-166), dx: 0, dz: 1, rc: 14, drop: 12 };
FALLS.px = FALLS.x + FALLS.dx * FALLS.rc; FALLS.pz = FALLS.z + FALLS.dz * FALLS.rc;
// terrain AVANT le lit de la rivière et la grotte de la cascade
function terrainH0(x, z) {
  let h = rawH(x, z);
  for (let i = 0; i < POIS.length; i++) {
    const p = POIS[i];
    if (p.key === 'yacht' || p.key === 'rig' || p.noFlat) continue; // Yacht et Plateforme flottent en pleine mer : plus d'îlot aplani autour
    const dx = x - p.x, dz = z - p.z;
    const d2 = dx * dx + dz * dz, lim = p.r * 1.7;
    if (d2 < lim * lim) {
      const t = 1 - smooth(p.r, lim, Math.sqrt(d2));
      h += (p.h - h) * t;
    }
  }
  // LA MONTAGNE DE LA GROTTE : un vrai pic (crête visible ~32 m, l'analytique
  // 44 étant creusé en cratère au-dessus de la caverne) au-dessus de la
  // salle. Le profil en t^1.3 donne des flancs rocheux praticables (le joueur
  // peut la gravir) qui dominent largement les massifs stylisés de la voûte —
  // ceux-ci deviennent le noyau interne, entièrement enterré. Les creusements
  // qui suivent (trou de la caverne puis canyon sec) s'appliquent APRÈS : la
  // voûte reste enterrée et le canyon découpe le flanc est en gorge ouverte.
  {
    const d = Math.hypot(x - GROTTO.cavernX, z - GROTTO.cavernZ);
    const R = 62, PEAK = 44;
    if (d < R) {
      const t = 1 - smooth(0, R, d), cone = GROTTO.bowlH + (PEAK - GROTTO.bowlH) * Math.pow(t, 1.3);
      // pied du cône fondu dans le terrain voisin (plus de marche circulaire)
      if (cone > h) h += (cone - h) * smooth(R, R - 16, d);
    }
  }
  // La Grotte : le terrain s'abaisse légèrement sous l'empreinte de la caverne
  // pour ne jamais traverser son sol — ce creusement est CACHÉ sous la voûte
  // rocheuse (plus de cheminée : la montagne est pleine au-dessus de la salle).
  {
    const dx = Math.max(0, Math.abs(x - GROTTO.holeX) - GROTTO.holeHX);
    const dz = Math.max(0, Math.abs(z - GROTTO.holeZ) - GROTTO.holeHZ);
    const d = Math.hypot(dx, dz);
    if (d < GROTTO.holeBlend) {
      const t = smooth(0, GROTTO.holeBlend, d);
      h = GROTTO.holeY + (h - GROTTO.holeY) * t * t * t;
    }
  }
  // LAGON INTÉRIEUR de la Grotte (coin nord-est de la caverne) : le terrain
  // plonge sous le niveau de la mer pour que l'eau apparaisse dans le bassin.
  // Le creusement déborde sous les dalles rocheuses (cachées) pour que le
  // maillage rendu reste bien au fond dans tout le bassin.
  {
    const dx = Math.max(0, GROTTO.digX0 - x, x - GROTTO.digX1);
    const dz = Math.max(0, GROTTO.digZ0 - z, z - GROTTO.digZ1);
    const d = Math.hypot(dx, dz);
    if (d < 1.5) h = Math.min(h, GROTTO.lagFloor + (h - GROTTO.lagFloor) * smooth(0, 1.5, d));
  }
  // Canyon sec de la Grotte : palier plat à floor1 devant la falaise percée de l'arche
  // puis pente continue qui descend vers la mer — on entre à pied sec, sans
  // jamais nager (l'eau de mer s'arrête au bas de la pente).
  {
    if (x > GROTTO.coveX0 && x < GROTTO.coveX1) {
      const t = (x - GROTTO.coveX0) / (GROTTO.coveX1 - GROTTO.coveX0);
      const w = GROTTO.coveW0 + (GROTTO.coveW1 - GROTTO.coveW0) * t;
      const perp = Math.abs(z - GROTTO.cz);
      if (perp < w + GROTTO.coveBlend) {
        const slope = smooth(GROTTO.coveFlatX1, GROTTO.coveX1, x);
        const floor = GROTTO.floor1 + (GROTTO.coveSeaFloor - GROTTO.floor1) * slope;
        h = floor + (h - floor) * smooth(w, w + GROTTO.coveBlend, perp);
      }
    }
  }
  // Sous-sol de l'Agence : le terrain s'abaisse sous le bâtiment (la cave du
  // coffre-fort) — les dalles et escaliers du bâtiment servent de sol.
  {
    if (x > AGENCY_BASE.x0 && x < AGENCY_BASE.x1 && z > AGENCY_BASE.z0 && z < AGENCY_BASE.z1)
      h = Math.min(h, AGENCY_BASE.floor);
  }
  // cirque de la cascade
  if (FALLS.floor !== undefined) {
    const dx = x - FALLS.px, dz = z - FALLS.pz, d = Math.hypot(dx, dz);
    if (d < FALLS.rc + 16 && h > FALLS.floor) {
      const up = d > 0.01 ? -(dx * FALLS.dx + dz * FALLS.dz) / d : 0; // 1 = côté cascade
      const ew = 14 - 11.5 * smooth(-0.25, 0.45, up);
      h = FALLS.floor + (h - FALLS.floor) * smooth(FALLS.rc, FALLS.rc + ew, d);
    }
  }
  return h;
}
// terrain sans la grotte de la cascade (dessus du plateau au-dessus de la grotte)
export function terrainHNoCave(x, z) {
  const h = terrainH0(x, z);
  return RIVER.ready ? riverCarve(x, z, h) : h;
}
export function terrainH(x, z) {
  if (CAVE.ready && x > CAVE.bx0 && x < CAVE.bx1 && z > CAVE.bz0 && z < CAVE.bz1) { const c = caveAt(x, z); if (c && c.sd < 0) return c.floor; }
  return terrainHNoCave(x, z);
}

// MONTAGNES : poids 0..1 (massif du nord, montagne de La Grotte, reliefs montagneux du bruit
// « mount ») au-dessus de ~12 m. Sur une montagne, la pente praticable tombe à SLOPE_MOUNT :
// les flancs sont de la roche grise qu'on ne peut pas gravir (seuls les replats restent verts).
export const SLOPE_MAX = 1.2, SLOPE_MOUNT = 0.45;
export function mountainW(x, z, h) {
  const qm = Math.hypot((x - MASSIF.x) / MASSIF.rx, (z - MASSIF.z) / MASSIF.rz);
  let w = 1 - smooth(1.55, 1.9, qm);
  w = Math.max(w, 1 - smooth(56, 68, Math.hypot(x - GROTTO.cavernX, z - GROTTO.cavernZ)));
  const mt = Math.max(0, fbm(x * 0.006 + 11, z * 0.006 + 2) - 0.46) * 2.3;
  w = Math.max(w, smooth(0.12, 0.22, mt));
  const rp = rampAt(x, z); if (rp) w *= 1 - rp.core; // la rampe reste une colline d'herbe praticable
  return w * smooth(8, 13, h);
}
export function slopeLimit(x, z, h) { return SLOPE_MAX + (SLOPE_MOUNT - SLOPE_MAX) * mountainW(x, z, h); }

export function inPOI(x, z, pad = 0) {
  for (const p of POIS) if (Math.hypot(x - p.x, z - p.z) < p.r + pad) return p;
  return null;
}

// La Grotte : caverne SÈCHE (sol 3,4, au-dessus du niveau de la mer) entièrement
// cachée sous une VRAIE MONTAGNE (voir terrainH). Deux entrées, comme la
// Grotte d'origine : le grand PUITS au fond du cratère sommital (on s'y jette
// depuis le sommet) et la grande arche rocheuse (façade EST face à l'océan), au
// bout d'un canyon sec qui découpe la montagne en gorge.
//   bowlH          : hauteur du plateau du POI (13,4), pied de la montagne
//   holeX/Z, holeHX/HZ, holeY : creusement du terrain SOUS la caverne (empreinte
//                              cachée sous la voûte rocheuse, jamais visible)
//   cavernX/Z, cavernR, floor1 : caverne (sol 3,4 AU-DESSUS de la mer,
//                              voûte ~12,9 : on n'y nage plus jamais)
//   mouthHalfZ : demi-largeur de la arche rocheuse (passage dans la façade)
//   coveX0/X1, coveFlatX1, coveW0/W1, coveBlend, coveSeaFloor : canyon sec —
//       palier plat à floor1 devant la façade (jusqu'à coveFlatX1) puis pente
//       continue qui descend vers la mer (sous le niveau de l'eau à coveX1)
export const GROTTO = {
  cx: 240, cz: 165, bowlH: 13.4,
  holeX: 269, holeZ: 165, holeHX: 9.9, holeHZ: 9.2, holeY: 2.6, holeBlend: 10,
  cavernX: 269, cavernZ: 165, cavernR: 13.5, floor1: 3.4,
  mouthHalfZ: 5.5,
  coveX0: 280, coveX1: 303, coveFlatX1: 287, coveW0: 9, coveW1: 16, coveBlend: 8, coveSeaFloor: -3.5,
  // PUITS : grande ouverture au sommet de la montagne, on tombe dans la caverne
  shaftX0: 266, shaftX1: 272, shaftZ0: 162, shaftZ1: 168,
  // LAGON intérieur : bassin visible (lag*) et creusement du terrain (dig*)
  lagX0: 272, lagX1: 280.3, lagZ0: 152.2, lagZ1: 158.5, lagFloor: -3.5,
  digX0: 271, digX1: 281.5, digZ0: 150.5, digZ1: 160,
};
// Sous-sol de l'Agence (bâtiment centré en 0,0) : empreinte de la cave et
// hauteur du plancher de la cave. Le terrain y est abaissé (AGENCY_BASE.floor)
// sous les dalles du bâtiment — la physique y est celle des colliders.
// L'Agence est agrandie d'un facteur AGENCY_K (x, z) : mêmes hauteurs, plan 1,5x plus grand.
export const AGENCY_K = 1.5;
// Les bornes sont calées sur la grille du maillage terrain (cellule 3,375 m) : le dernier sommet creusé
// tombe sous le mur de la cave (x ±20,25) ou sous le soubassement (z ±16,875), jamais dans la salle.
export const AGENCY_BASE = { x0: -20.4, x1: 20.4, z0: -17.0, z1: 17.0, floor: 3.45, camCeil: 8.5 };
export function inAgencyBasement(x, z) {
  return x > AGENCY_BASE.x0 && x < AGENCY_BASE.x1 && z > AGENCY_BASE.z0 && z < AGENCY_BASE.z1;
}
// Empreinte souterraine de la Grotte (caverne sous la voûte + arche rocheuse
// et son palier sec) : le moteur s'en sert pour savoir qu'un point SOUS le
// terrain est dans la grotte (le sol y est fait de colliders rocheux).
export function inGrotto(x, z) {
  if (Math.hypot(x - GROTTO.cavernX, z - GROTTO.cavernZ) < GROTTO.cavernR + 2) return true;
  // arche rocheuse + palier sec devant la façade (côté océan)
  return x > GROTTO.coveX0 - 1 && x < GROTTO.coveFlatX1 && Math.abs(z - GROTTO.cz) < GROTTO.mouthHalfZ + 1.5;
}

// Plafond caméra de la Grotte : hauteur maximale que la caméra tierce personne
// peut prendre dans la caverne et la arche rocheuse (juste sous les massifs de
// plafond), pour qu'elle ne glisse jamais au-dessus de la voûte dans la roche.
// Retourne null ailleurs (extérieur, canyon à ciel ouvert).
export function grottoCamCeil(x, z) {
  // arche rocheuse : le mur frontal (y 8,8) coiffe le passage, la caméra
  // reste sous le visage (x 281,3-284,7, côté océan)
  if (x > GROTTO.coveX0 + 1.3 && x < GROTTO.coveX0 + 4.7 && Math.abs(z - GROTTO.cz) < GROTTO.mouthHalfZ + 1) return 7.9;
  // puits : ouvert jusqu'au ciel, la caméra suit librement
  if (x > GROTTO.shaftX0 + 0.6 && x < GROTTO.shaftX1 - 0.6 && z > GROTTO.shaftZ0 + 0.6 && z < GROTTO.shaftZ1 - 0.6) return null;
  // caverne : massifs de voûte de 12,9 à 17,9, la caméra reste sous les massifs
  if (Math.hypot(x - GROTTO.cavernX, z - GROTTO.cavernZ) < GROTTO.cavernR + 2) return 12;
  return null;
}

// Sol rocheux sous la caméra dans la Grotte : marche la PLUS HAUTE qui couvre le
// point (indice minimal des dalles couvrantes), ou dalle du sol de la caverne.
// Sert de plancher caméra pour qu'elle ne s'enfonce jamais dans une marche.
export function grottoCamFloor(x, z) {
  // caverne : dalle du sol
  if (Math.hypot(x - GROTTO.cavernX, z - GROTTO.cavernZ) < GROTTO.cavernR + 1) return GROTTO.floor1;
  // palier de la arche rocheuse (côté océan) : sol plat
  if (x > GROTTO.coveX0 - 0.5 && x < GROTTO.coveFlatX1 && Math.abs(z - GROTTO.cz) < GROTTO.mouthHalfZ + 1) return GROTTO.floor1;
  return null;
}

// Biomes: snow (south-east hills), desert (north-east), forest (west), plains, beach (coast)
export function biomeW(x, z) {
  const n = (vnoise(x * 0.02 + 50, z * 0.02 + 9) - 0.5) * 30;
  // toundra au sud, loin de l'Agence (bord de l'Agence z 62, neige à partir de z ~150)
  const snow = smooth(150, 195, z + n) * smooth(-40, -5, x + n);
  const desert = smooth(-55, -92, z + n) * smooth(-5, 30, x - n);
  const forest = smooth(-40, -78, x + n) * (1 - snow) * (1 - desert);
  return { snow, desert, forest };
}
export function biomeAt(x, z) {
  const b = biomeW(x, z);
  if (b.snow > 0.5) return 'snow';
  if (b.desert > 0.5) return 'desert';
  if (b.forest > 0.5) return 'forest';
  return 'plains';
}
export const BIOME_NAMES = { snow: 'Toundra', desert: 'Désert', forest: 'Forêt', plains: 'Prairies', beach: 'Plage' };

// =====================================================================
// RIVIÈRE : un lac de montagne sur le plateau, un torrent jusqu'au rebord, la
// cascade dans le cirque, puis une rivière qui serpente dans la forêt jusqu'à
// l'estuaire de la côte ouest. Le niveau d'eau ne remonte jamais vers l'aval et
// reste sous les berges ; le lit est creusé dans le terrain (on nage au milieu,
// on patauge au bord).
// =====================================================================
// [x, z, demi-largeur, profondeur]
const RIVER_UP = [[-58, -238, 9, 2.0], [-62, -224, 4.5, 1.4], [-73, -207, 3.5, 1.3], [-87, -191, 3.5, 1.3], [-88, -178, 4.2, 1.3], [-81, -169.5, 5.2, 1.2]].map(([x, z, w, d]) => [S(x), S(z), w, d]).concat([[FALLS.x, FALLS.z, 5.6, 1.0]]);
const RIVER_DN = [[FALLS.px, FALLS.pz, 10.5, 3.6]].concat([[-77, -134, 5, 2.2], [-87, -118, 5, 2.3], [-104, -103, 5, 2.3], [-127, -86, 5.5, 2.3], [-158, -69, 5.5, 2.3], [-198, -59, 6, 2.4], [-242, -64, 6, 2.4], [-288, -70, 6.5, 2.4], [-330, -73, 7, 2.5], [-372, -76, 8, 3]].map(([x, z, w, d]) => [S(x), S(z), w, d]));
export const RIVER = { ready: false, x: [], z: [], tx: [], tz: [], w: [], dep: [], surf: [], s: [], fall: 0, grid: new Map(), G: 12, BANK: 28 };
export const CAVE = { floor: 0, ready: false, path: [], room: null };
function crSample(P, out, step) { // Catmull-Rom échantillonné tous les `step` m
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), p1[2] + (p2[2] - p1[2]) * t, p1[3] + (p2[3] - p1[3]) * t]);
    }
  }
  out.push(P[P.length - 1].slice());
}
{
  const up = [], dn = []; crSample(RIVER_UP, up, 1.5); crSample(RIVER_DN, dn, 1.5);
  const all = up.concat(dn), R = RIVER;
  R.fall = up.length - 1;
  const crossMin = (x, z, tx, tz, w) => { let m = Infinity; for (let o = -(w + 1.5); o <= w + 1.5; o += 1) m = Math.min(m, terrainH0(x - tz * o, z + tx * o)); return m; };
  let s = 0, surf = Infinity;
  for (let i = 0; i < all.length; i++) {
    const [x, z, w, dep] = all[i], j = Math.min(all.length - 1, i + 1), k = Math.max(0, i - 1);
    let tx = all[j][0] - all[k][0], tz = all[j][1] - all[k][1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    if (i > 0) s += Math.hypot(x - all[i - 1][0], z - all[i - 1][1]);
    if (i === R.fall + 1) { FALLS.top = surf; FALLS.low = surf - FALLS.drop; FALLS.floor = FALLS.low + 1.5; surf = FALLS.low; }
    else surf = Math.min(surf, crossMin(x, z, tx, tz, w) - 0.45);
    surf = Math.max(surf, 0.05);
    R.x.push(x); R.z.push(z); R.tx.push(tx); R.tz.push(tz); R.w.push(w); R.dep.push(dep); R.surf.push(surf); R.s.push(s);
  }
  // pente limitée (5 %) : au lieu d'un toboggan d'eau, le lit s'enfonce plus tôt en gorge
  // (passe arrière : l'eau ne fait que descendre, jamais au-dessus des berges)
  for (let i = R.x.length - 1; i > 0; i--) {
    if (i === R.fall + 1) continue; // la cascade elle-même
    const lim = Math.max(0.05, R.surf[i]) + 0.05 * (R.s[i] - R.s[i - 1]);
    if (R.surf[i - 1] > lim) R.surf[i - 1] = lim;
  }
  FALLS.top = R.surf[R.fall]; FALLS.low = R.surf[R.fall + 1]; FALLS.floor = FALLS.low + 1.5; FALLS.drop = FALLS.top - FALLS.low;
  // grille d'accélération : échantillons proches de chaque case
  for (let i = 0; i < R.x.length - 1; i++) {
    const r = Math.max(R.w[i], R.w[i + 1]) + R.BANK, x0 = Math.min(R.x[i], R.x[i + 1]) - r, x1 = Math.max(R.x[i], R.x[i + 1]) + r, z0 = Math.min(R.z[i], R.z[i + 1]) - r, z1 = Math.max(R.z[i], R.z[i + 1]) + r;
    for (let gx = Math.floor(x0 / R.G); gx <= Math.floor(x1 / R.G); gx++) for (let gz = Math.floor(z0 / R.G); gz <= Math.floor(z1 / R.G); gz++) {
      const key = gx * 4096 + gz; let a = R.grid.get(key); if (!a) R.grid.set(key, a = []); a.push(i);
    }
  }
  R.ready = true;
  // GROTTE DE LA CASCADE : galerie naturelle sous le plateau. Un boyau sinueux part du
  // rebord, derrière le rideau d'eau, se resserre, tourne, puis s'ouvre sur une salle en
  // dôme. Empreinte = union lissée d'un tube à largeur variable (bords bruités) et d'une
  // salle elliptique ; le sol monte doucement vers la salle ; voûte en arc.
  const fx = FALLS.x, fz = FALLS.z; // falaise en z = fz, la montagne s'étend vers -z
  CAVE.floor = FALLS.floor;
  // [décalage latéral (x), profondeur dans la falaise (vers -z), demi-largeur, hauteur sous voûte]
  CAVE.path = [[-1.2, -1.0, 2.2, 3.3], [-2.4, 2.2, 2.0, 3.1], [-3.6, 5.6, 1.6, 2.7], [-2.6, 9.0, 1.5, 2.6], [0.0, 12.0, 1.8, 2.9], [2.4, 14.6, 2.3, 3.4]]
    .map(([u, d, w, h]) => ({ x: fx + u, z: fz - d, w, h }));
  CAVE.room = { x: fx + 3.8, z: fz - 20.5, rx: 7.4, rz: 6.2, h: 6.4 };
  // vasque d'eau dans un creux de la salle (ellipse, fond en cuvette)
  CAVE.pool = { x: CAVE.room.x - CAVE.room.rx * 0.55, z: CAVE.room.z + 1.2, rx: 2.9, rz: 2.2, depth: 0.75 };
  CAVE.bx0 = fx - 9; CAVE.bx1 = fx + 13.5; CAVE.bz0 = CAVE.room.z - CAVE.room.rz - 3.5; CAVE.bz1 = fz + 4;
  CAVE.ready = true;
}
// grotte de la cascade : { sd (distance signée au bord, < 0 dedans), floor, ceil, prog (0 entrée → 1 salle) } ou null hors de la zone
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export function caveAt(x, z) {
  const C = CAVE;
  if (!C.ready || x < C.bx0 || x > C.bx1 || z < C.bz0 || z > C.bz1) return null;
  const P = C.path, n = P.length;
  let sdT = 1e9, pg = 0, W = 1, Hh = 3;
  for (let i = 0; i < n - 1; i++) {
    const a = P[i], b = P[i + 1], bx = b.x - a.x, bz = b.z - a.z, L2 = bx * bx + bz * bz;
    const t = Math.max(0, Math.min(1, ((x - a.x) * bx + (z - a.z) * bz) / L2));
    const w = a.w + (b.w - a.w) * t, d = Math.hypot(a.x + bx * t - x, a.z + bz * t - z) - w * (1 + 0.24 * (vnoise(x * 0.5 + 31, z * 0.5 - 17) - 0.5));
    if (d < sdT) { sdT = d; pg = (i + t) / (n - 1); W = w; Hh = a.h + (b.h - a.h) * t; }
  }
  const R = C.room, q = Math.hypot((x - R.x) / R.rx, (z - R.z) / R.rz);
  const sdR = (q - 1 - 0.16 * (vnoise(x * 0.32 - 9, z * 0.32 + 4) - 0.5)) * Math.min(R.rx, R.rz);
  const sd = smin(sdT, sdR, 2.4), room = sdR < sdT;
  const prog = room ? 1 : pg * 0.85;
  let floor = C.floor + 1.1 * smooth(0.1, 1, prog) + 0.22 * (vnoise(x * 0.55 + 3, z * 0.55 + 8) - 0.5) * smooth(0.05, 0.3, prog);
  let water = null; const floor0 = floor;
  if (C.pool) { const P = C.pool, dp = Math.hypot((x - P.x) / P.rx, (z - P.z) / P.rz) + 0.12 * (vnoise(x * 1.1 + 5, z * 1.1) - 0.5);
    if (dp < 1.15) { const base = C.floor + 1.1; water = base - 0.1; floor -= P.depth * smooth(1.1, 0.35, dp); } }
  const wl = room ? Math.min(R.rx, R.rz) : W, hl = room ? R.h : Hh, t = Math.min(1, Math.max(0, -sd / wl));
  const ceil = floor0 + 0.9 + (hl - 0.9) * Math.sqrt(1 - (1 - t) * (1 - t)) + 0.45 * (vnoise(x * 0.8 - 5, z * 0.8 + 2) - 0.5);
  return { sd, floor, ceil, prog, water: water !== null && floor < water ? water : null };
}
// maillage du terrain : le plateau recouvre toute la galerie (la voûte est faite de roche organique) ;
// l'embouchure, derrière la cascade, est percée dans le shader du terrain
export function terrainMeshH(x, z) {
  return terrainHNoCave(x, z); // l'embouchure est percée dans le shader du terrain (voir main.js)
}
// point le plus proche de la rivière : { i, t, d, w, surf, dep, tx, tz } ou null
const _rv = { i: 0, t: 0, d: 0, w: 0, surf: 0, dep: 0, tx: 0, tz: 0, side: 0 };
export function riverNear(x, z, pad = 0) {
  const R = RIVER, a = R.grid.get(Math.floor(x / R.G) * 4096 + Math.floor(z / R.G));
  if (!a) return null;
  let best = Infinity, bi = -1, bt = 0, bside = 0;
  for (const i of a) {
    if (i === R.fall) continue; // pas de lit entre le rebord et le bassin : c'est la chute
    const ax = R.x[i], az = R.z[i], bx = R.x[i + 1] - ax, bz = R.z[i + 1] - az, L2 = bx * bx + bz * bz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / L2));
    const px = ax + bx * t - x, pz = az + bz * t - z, d2 = px * px + pz * pz;
    if (d2 < best) { best = d2; bi = i; bt = t; bside = (x - ax) * bz - (z - az) * bx; }
  }
  if (bi < 0) return null;
  const d = Math.sqrt(best), w = R.w[bi] + (R.w[bi + 1] - R.w[bi]) * bt;
  if (d > w + pad) return null;
  _rv.i = bi; _rv.t = bt; _rv.d = d; _rv.w = w; _rv.side = bside;
  _rv.surf = R.surf[bi] + (R.surf[bi + 1] - R.surf[bi]) * bt; _rv.dep = R.dep[bi] + (R.dep[bi + 1] - R.dep[bi]) * bt;
  _rv.tx = R.tx[bi]; _rv.tz = R.tz[bi];
  return _rv;
}
function riverCarve(x, z, h) {
  const r = riverNear(x, z, RIVER.BANK);
  if (!r) return h;
  const q = r.d / r.w;
  const P = q < 1 ? r.surf - r.dep * (1 - q * q) + 0.35 * q * q : r.surf + 0.35 + (r.d - r.w) * 0.55;
  return Math.min(h, P);
}
// surface de l'eau douce (rivière, lac, bassin) au point, ou null hors de l'eau
export function riverSurfAt(x, z) {
  const r = riverNear(x, z, 0.3);
  return r ? r.surf : null;
}
