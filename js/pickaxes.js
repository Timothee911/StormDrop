// PIOCHES : 18 modèles refaits de zéro. Repère commun : la main tient l'outil à
// l'origine, l'outil part vers l'avant (axe -z), la tête est vers z ≈ -0,9 à -1,3,
// le plan de frappe est x-z (les pointes partent sur les côtés). Chaque modèle est
// sculpté (manches tournés, têtes découpées et biseautées, grips enroulés, gemmes)
// puis fusionné en un maillage par matériau, mis en cache : 50 joueurs = 50 copies
// légères des mêmes géométries.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const MATS = new Map();
function M(color, rough = 0.6, metal = 0, emissive = 0, ei = 1) {
  const k = [color, rough, metal, emissive, ei].join('/');
  let m = MATS.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: Math.min(metal, 0.55), // pas de carte d'environnement en jeu : un métal pur paraîtrait noir
 emissive, emissiveIntensity: emissive ? ei : 0 }); MATS.set(k, m); }
  return m;
}
// palette partagée
const C = {
  ash: () => M(0x9a6a3c, 0.72), ashDark: () => M(0x6b4527, 0.78), leather: () => M(0x3b2618, 0.85), leatherRed: () => M(0x7a2a22, 0.8),
  steel: () => M(0xaab4c0, 0.32, 0.85), steelDark: () => M(0x5d6672, 0.4, 0.8), polish: () => M(0xe4ebf2, 0.18, 0.95),
  gold: () => M(0xffc63a, 0.25, 0.9), brass: () => M(0xc9963a, 0.35, 0.8), black: () => M(0x1c1d24, 0.55, 0.3),
};

const V2 = (x, y) => new THREE.Vector2(x, y);
const UP = new THREE.Vector3(0, 1, 0);
const YZ = new THREE.Matrix4().set(0, 0, -1, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 1);
// forme fermée à partir d'une liste de points ; un point [x, y, cx, cy] trace une courbe
function shp(pts, holes = []) {
  const s = new THREE.Shape();
  pts.forEach((p, i) => { if (!i) s.moveTo(p[0], p[1]); else if (p.length === 4) s.quadraticCurveTo(p[2], p[3], p[0], p[1]); else s.lineTo(p[0], p[1]); });
  s.closePath();
  for (const h of holes) { const ph = new THREE.Path(); ph.absarc(h[0], h[1], h[2], 0, Math.PI * 2, true); s.holes.push(ph); }
  return s;
}

function kit(g) {
  const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  return {
    add,
    // manche tourné : profil [[rayon, avancée]] (avancée croissante vers la tête)
    lathe(prof, m, seg = 16) { const geo = new THREE.LatheGeometry(prof.map(([r, s]) => V2(r, s)), seg); geo.rotateX(-Math.PI / 2); return add(geo, m); },
    // anneau autour de l'axe (cerclage, bague, grip), légèrement incliné possible
    ring(r, t, s, m, tilt = 0, x = 0, y = 0) { const o = add(new THREE.TorusGeometry(r, t, 6, 18), m, x, y, -s); o.rotation.x = tilt; return o; },
    // plaque découpée et biseautée : plan 'xz' (épaisseur en y) ou 'yz' (épaisseur en x)
    ext(shape, depth, m, o = {}) {
      const bev = o.bevel ?? 0.012;
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: o.curve || 10 });
      geo.translate(0, 0, -depth / 2);
      if (o.plane === 'yz') geo.applyMatrix4(YZ); else geo.rotateX(-Math.PI / 2);
      return add(geo, m, o.x || 0, o.y || 0, 0);
    },
    // segment effilé entre deux points [x, y, avancée]
    seg(a, b, r1, r2, m, n = 10) {
      const A = new THREE.Vector3(a[0], a[1], -a[2]), B = new THREE.Vector3(b[0], b[1], -b[2]), d = B.clone().sub(A), len = d.length();
      const o = add(new THREE.CylinderGeometry(r2, r1, len, n), m, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
      o.quaternion.setFromUnitVectors(UP, d.multiplyScalar(1 / len)); return o;
    },
    tube(pts, r, m, rs = 8, closed = false) {
      const c = new THREE.CatmullRomCurve3(pts.map(([x, y, s]) => new THREE.Vector3(x, y, -s)));
      return add(new THREE.TubeGeometry(c, Math.max(8, pts.length * 6), r, rs, closed), m);
    },
    ball(r, x, y, s, m, sx = 1, sy = 1, sz = 1, w = 14) { const o = add(new THREE.SphereGeometry(r, w, Math.round(w * 0.7)), m, x, y, -s); o.scale.set(sx, sy, sz); return o; },
    gem(r, x, y, s, m, sy = 1.4) { const o = add(new THREE.OctahedronGeometry(r, 0), m, x, y, -s); o.scale.y = sy; return o; },
    bx(w, h, d, x, y, s, m, ry = 0, rz = 0) { const o = add(new THREE.BoxGeometry(w, h, d), m, x, y, -s); o.rotation.set(0, ry, rz); return o; },
    cone(r, h, x, y, s, m, n = 8) { const o = add(new THREE.ConeGeometry(r, h, n), m, x, y, -s); o.rotation.x = -Math.PI / 2; return o; },
    // grip enroulé : ruban en spirale (anneaux inclinés qui se chevauchent)
    wrap(s0, s1, r, m, step = 0.034, t = 0.011) { for (let s = s0; s <= s1 + 1e-6; s += step) { const o = add(new THREE.TorusGeometry(r, t, 5, 16), m, 0, 0, -s); o.rotation.x = 0.32; } },
  };
}

// manche standard : bout renflé (pommeau), fût légèrement galbé
function handle(K, m, len = 0.9, r = 0.04, knob = 0.055) {
  return K.lathe([[0, -0.22], [knob * 0.7, -0.215], [knob, -0.19], [knob, -0.16], [r * 0.95, -0.13], [r, 0.1], [r * 1.12, len * 0.6], [r * 1.02, len], [0, len + 0.005]], m);
}

const BUILD = {
  // ---------------------------------------------------------------- commun
  default(K) {
    handle(K, C.ash(), 0.86);
    K.wrap(-0.1, 0.17, 0.045, C.leather());
    K.ring(0.047, 0.012, -0.13, C.steelDark()); K.ring(0.047, 0.012, 0.2, C.steelDark());
    K.lathe([[0, 0.76], [0.06, 0.765], [0.07, 0.8], [0.07, 0.99], [0.055, 1.01], [0, 1.012]], C.steelDark()); // œil
    // fer à deux pointes recourbées vers l'avant, arête polie
    // fer en arche : dos bombé, deux pointes qui retombent vers le manche
    K.ext(shp([[-0.48, 0.8], [0, 1.08, -0.3, 1.08], [0.48, 0.8, 0.3, 1.08], [0.06, 0.92, 0.26, 0.92], [-0.06, 0.92], [-0.48, 0.8, -0.26, 0.92]]), 0.075, C.steel(), { bevel: 0.016 });
    K.ext(shp([[-0.47, 0.82], [0, 1.1, -0.3, 1.1], [0.47, 0.82, 0.3, 1.1], [0, 1.05, 0.3, 1.05], [-0.47, 0.82, -0.3, 1.05]]), 0.05, C.polish(), { bevel: 0.006 });
    K.bx(0.05, 0.1, 0.05, 0, 0, 1.02, C.brass()); // coin de serrage
    for (const x of [-0.035, 0.035]) K.ball(0.014, x, 0.06, 0.93, C.brass());
    K.bx(0.16, 0.084, 0.03, 0, 0, 0.9, M(0xff7a1a, 0.5)); // bande peinte
  },
  // ------------------------------------------------------------ peu commun
  hache(K) {
    K.tube([[0, 0, -0.2], [0, 0, 0.2], [0.02, 0, 0.55], [0, 0, 0.98]], 0.04, C.ash(), 10);
    K.ball(0.05, 0, 0, -0.2, C.ash(), 1, 1, 0.8);
    K.wrap(-0.12, 0.12, 0.046, C.leather());
    K.ring(0.044, 0.014, 0.42, M(0xb3261e, 0.6)); K.ring(0.044, 0.014, 0.46, M(0xb3261e, 0.6)); // bandes de bûcheron
    K.lathe([[0, 0.82], [0.058, 0.83], [0.066, 0.86], [0.066, 1.0], [0, 1.01]], C.steelDark());
    // fer : joue sombre forgée + tranchant poli en éventail
    K.ext(shp([[-0.04, 1.04], [-0.3, 1.1, -0.16, 1.1], [-0.3, 0.78], [-0.04, 0.82, -0.16, 0.86]]), 0.06, C.steelDark(), { bevel: 0.014 });
    K.ext(shp([[-0.28, 1.12], [-0.46, 1.2, -0.36, 1.18], [-0.48, 0.72, -0.58, 0.96], [-0.28, 0.76, -0.36, 0.72]]), 0.035, C.polish(), { bevel: 0.008 });
    K.bx(0.1, 0.07, 0.14, 0.07, 0, 0.93, C.steelDark()); // talon
    K.ball(0.016, -0.12, 0.042, 0.95, C.brass()); K.ball(0.016, -0.12, -0.042, 0.95, C.brass());
  },
  os(K) {
    const bone = M(0xeee3c8, 0.7), boneDark = M(0xc9b58e, 0.8);
    K.lathe([[0, -0.3], [0.05, -0.29], [0.07, -0.24], [0.06, -0.17], [0.045, -0.1], [0.04, 0.3], [0.044, 0.6], [0.055, 0.76], [0, 0.78]], bone);
    for (const x of [-0.045, 0.045]) K.ball(0.065, x, 0, -0.26, bone); // condyles
    K.ball(0.1, 0.05, 0.03, 0.88, bone); K.seg([0, 0, 0.74], [0.04, 0.02, 0.86], 0.055, 0.062, bone); // tête fémorale
    K.ball(0.06, -0.06, 0, 0.78, bone); // trochanter
    for (const [s, a] of [[0.35, 0.4], [0.5, -0.5], [0.62, 0.3]]) K.bx(0.006, 0.09, 0.02, 0.043, 0, s, boneDark, 0, a); // fissures
    K.wrap(-0.08, 0.14, 0.05, M(0x7a5a34, 0.95), 0.03, 0.014); // corde
    K.ring(0.05, 0.016, 0.5, C.leather()); K.ring(0.05, 0.016, 0.54, C.leather()); // lanière
    for (const a of [0, 2.1, 4.2]) K.cone(0.022, 0.1, Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0.52, M(0xfff6e0, 0.5), 5).rotation.set(0, 0, 0); // crocs liés
  },
  banane(K) {
    const peel = M(0xffd23f, 0.5), tipM = M(0x5a3b1e, 0.8);
    K.tube([[0, 0, -0.08], [0.04, 0.02, 0.3], [0.16, 0.04, 0.66], [0.36, 0.03, 0.92], [0.55, 0, 1.02]], 0.085, peel, 5);
    for (const a of [0, 1.26, 2.51, 3.77, 5.03]) K.tube([[Math.cos(a) * 0.082, Math.sin(a) * 0.082, 0.0], [0.04 + Math.cos(a) * 0.084, 0.02 + Math.sin(a) * 0.084, 0.3], [0.16 + Math.cos(a) * 0.084, 0.04 + Math.sin(a) * 0.084, 0.66]], 0.008, M(0xe8b622, 0.6), 4); // arêtes
    K.cone(0.04, 0.16, 0, 0, -0.14, tipM, 6).rotation.x = Math.PI / 2;
    K.ball(0.04, 0.57, 0, 1.03, tipM);
    for (const s of [0.45, 0.25]) K.ball(0.02, 0.06, 0.08, s, M(0x7a5520, 0.8), 1.6, 0.5, 1); // taches
    // bâton de TNT scotché + mèche allumée
    K.seg([0.11, 0.06, 0.38], [0.18, 0.07, 0.64], 0.04, 0.04, M(0xd8322a, 0.6), 10);
    K.ring(0.1, 0.012, 0.47, M(0xcfcfcf, 0.6), 0.4, 0.08, 0.04);
    K.tube([[0.18, 0.07, 0.64], [0.2, 0.12, 0.7], [0.17, 0.15, 0.75]], 0.008, M(0x2b2017, 0.9), 4);
    K.ball(0.03, 0.17, 0.15, 0.76, M(0xffc04a, 0.4, 0, 0xff7a1a, 2.2));
  },
  spatule(K) {
    K.lathe([[0, -0.24], [0.04, -0.23], [0.045, -0.15], [0.04, 0.2], [0.032, 0.42], [0, 0.43]], C.black());
    K.ring(0.026, 0.008, -0.17, C.steel()); // trou d'accroche
    for (const s of [-0.05, 0.1, 0.25]) K.ball(0.012, 0, 0.042, s, C.brass());
    K.seg([0, 0, 0.42], [0, 0.04, 0.78], 0.02, 0.018, C.polish());
    K.ext(shp([[-0.16, 0.76], [0.16, 0.76], [0.21, 1.18], [0.17, 1.22, 0.21, 1.22], [-0.17, 1.22], [-0.21, 1.18, -0.21, 1.22]],
      [[-0.09, 0.9, 0.022], [0, 0.9, 0.022], [0.09, 0.9, 0.022], [-0.09, 1.04, 0.022], [0, 1.04, 0.022], [0.09, 1.04, 0.022]]), 0.016, C.polish(), { bevel: 0.006, y: 0.045 });
    K.ext(shp([[-0.2, 1.17], [0.2, 1.17], [0.2, 1.2], [-0.2, 1.2]]), 0.03, M(0x6b4a2a, 0.6, 0.3), { bevel: 0.004, y: 0.045 }); // bord culotté
  },
  // ------------------------------------------------------------------ rare
  sucre(K) {
    const white = M(0xfff8f2, 0.18), red = M(0xff2e4d, 0.22), green = M(0x1f9a4a, 0.5);
    const pts = [[0, 0, -0.12], [0, 0, 0.5], [0, 0, 0.86], [0.04, 0, 1.02], [0.17, 0, 1.08], [0.3, 0, 1.02], [0.34, 0, 0.88], [0.32, 0, 0.8]];
    K.tube(pts, 0.062, white, 12);
    // rayures en spirale sur la tige
    for (let k = 0; k < 3; k++) { const h = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * Math.PI * 9 + k * 2.09; h.push([Math.cos(a) * 0.062, Math.sin(a) * 0.062, -0.1 + t * 0.94]); } K.tube(h, 0.016, red, 5); }
    for (const [x, s, a] of [[0.07, 1.06, 0.6], [0.22, 1.07, -0.5], [0.33, 0.93, 1.4]]) { const o = K.ring(0.064, 0.016, s, red, 0, x, 0); o.rotation.set(Math.PI / 2, a, 0); }
    K.ball(0.062, 0, 0, -0.12, white);
    // nœud vert à la base de la crosse
    for (const sx of [-1, 1]) { const o = K.ring(0.06, 0.02, 0.8, green, 0, sx * 0.07, 0.05); o.rotation.set(0, sx * 0.6, 0); }
    K.ball(0.03, 0, 0.06, 0.8, green);
    for (const sx of [-1, 1]) K.seg([0, 0.06, 0.8], [sx * 0.08, 0.07, 0.66], 0.014, 0.01, green);
  },
  glace(K) {
    const shaft = M(0x22344e, 0.45, 0.4), ice = M(0xc8f0ff, 0.12, 0.2, 0x4ab8ff, 0.6), iceDeep = M(0x7fd4ff, 0.15, 0.2, 0x2a90ff, 0.7);
    handle(K, shaft, 0.86, 0.036, 0.05);
    K.wrap(-0.1, 0.16, 0.042, M(0x3fa9ff, 0.7));
    K.ring(0.044, 0.012, 0.22, C.steel()); K.ring(0.044, 0.012, -0.14, C.steel());
    K.lathe([[0, 0.78], [0.055, 0.79], [0.062, 0.82], [0.062, 0.98], [0, 1.0]], C.steel());
    // pic dentelé d'un côté, herminette large de l'autre
    K.ext(shp([[0, 0.98], [-0.2, 1.06, -0.1, 1.04], [-0.44, 1.2, -0.34, 1.12], [-0.36, 1.1], [-0.33, 1.1], [-0.27, 1.03], [-0.24, 1.03], [-0.18, 0.96], [0, 0.84, -0.1, 0.88]]), 0.06, C.steel(), { bevel: 0.012 });
    K.ext(shp([[0, 0.97], [0.26, 1.0, 0.14, 1.0], [0.3, 0.9], [0.26, 0.84], [0, 0.86, 0.14, 0.84]]), 0.05, C.steel(), { bevel: 0.01 });
    // givre : grappes de cristaux sur la tête et le manche
    for (const [x, y, s, r] of [[-0.12, 0.05, 1.0, 0.06], [-0.18, -0.04, 1.05, 0.045], [0.14, 0.06, 0.95, 0.05], [0.06, -0.05, 0.92, 0.04], [0.05, 0.05, 0.6, 0.045], [-0.05, -0.04, 0.5, 0.035]]) K.gem(r, x, y, s, r > 0.048 ? ice : iceDeep, 1.8);
    K.ring(0.05, 0.014, 0.72, ice);
  },
  cle(K) {
    const chrome = M(0xd2d9e2, 0.22, 0.9), rubber = M(0xd6332a, 0.75);
    // manche plat percé d'un trou de suspension
    K.ext(shp([[-0.05, -0.2], [0.05, -0.2], [0.06, 0.7], [-0.06, 0.7]], [[0, -0.12, 0.028]]), 0.045, chrome, { bevel: 0.012 });
    K.ext(shp([[-0.062, -0.08], [0.062, -0.08], [0.066, 0.28], [-0.066, 0.28]]), 0.07, rubber, { bevel: 0.014 }); // grip caoutchouc
    for (let s = -0.04; s < 0.27; s += 0.05) K.bx(0.15, 0.09, 0.012, 0, 0, s, M(0xa82720, 0.8));
    // tête : mâchoire fixe en crochet + mâchoire mobile + vis moletée
    K.ext(shp([[-0.1, 0.68], [0.12, 0.68], [0.16, 0.86], [0.12, 1.12, 0.2, 1.06], [0.02, 1.12], [0.02, 0.98], [0.07, 0.94], [0.05, 0.84], [-0.1, 0.84]]), 0.06, chrome, { bevel: 0.014 });
    K.ext(shp([[-0.1, 0.84], [-0.03, 0.84], [-0.03, 0.98], [-0.08, 1.06], [-0.14, 1.06], [-0.14, 0.9]]), 0.055, C.steelDark(), { bevel: 0.012 });
    const worm = K.add(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 14), C.steelDark(), -0.06, 0, -0.78); worm.rotation.z = Math.PI / 2;
    for (let i = -2; i <= 2; i++) { const o = K.ring(0.041, 0.006, 0.78, C.polish(), 0, -0.06 + i * 0.018, 0); o.rotation.set(0, Math.PI / 2, 0); }
    K.ball(0.016, 0.03, 0.03, 0.5, C.brass()); // poinçon
  },
  flambeau(K) {
    handle(K, C.ashDark(), 0.66, 0.038, 0.05);
    K.wrap(-0.1, 0.12, 0.044, M(0x4a3420, 0.9));
    for (const s of [0.2, 0.45]) K.ring(0.046, 0.013, s, M(0x3a3d44, 0.5, 0.7));
    // panier en fer forgé (barreaux courbes) autour du foyer
    K.lathe([[0, 0.64], [0.05, 0.64], [0.09, 0.7], [0.07, 0.72], [0, 0.72]], M(0x3a3d44, 0.5, 0.7));
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; K.tube([[Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0.7], [Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.82], [Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.94]], 0.012, M(0x3a3d44, 0.5, 0.7), 4); }
    K.ring(0.13, 0.012, 0.9, M(0x3a3d44, 0.5, 0.7));
    K.ball(0.09, 0, 0, 0.78, M(0x3a2010, 0.9, 0, 0xff5a10, 0.8)); // braises
    // flamme en trois couches
    K.cone(0.13, 0.42, 0, 0, 1.02, M(0xff5a1a, 0.6, 0, 0xff3a00, 1.6), 10);
    K.cone(0.085, 0.32, 0.02, 0.01, 1.0, M(0xffb43a, 0.5, 0, 0xff9a1a, 1.9), 10);
    K.cone(0.045, 0.2, 0, 0, 0.94, M(0xfff4c0, 0.4, 0, 0xffe98a, 2.2), 8);
  },
  ancre(K) {
    const iron = M(0x3c4854, 0.55, 0.7), rust = M(0x8a4a2a, 0.85, 0.3), rope = M(0xd8c08a, 0.95), wood = C.ashDark();
    K.lathe([[0, -0.08], [0.04, -0.07], [0.04, 0.88], [0, 0.9]], iron);
    const ring = K.add(new THREE.TorusGeometry(0.08, 0.022, 8, 18), iron, 0, 0, 0.16); ring.rotation.y = Math.PI / 2;
    K.wrap(-0.04, 0.2, 0.048, rope, 0.03, 0.014);
    K.bx(0.56, 0.06, 0.07, 0, 0, 0.3, wood); for (const x of [-0.29, 0.29]) K.ball(0.04, x, 0, 0.3, iron); // jas en bois
    // couronne et bras : arc forgé + pattes en fer de lance
    K.ext(shp([[-0.36, 0.64], [0, 0.98, -0.36, 0.98], [0.36, 0.64, 0.36, 0.98], [0.3, 0.64], [0, 0.9, 0.29, 0.9], [-0.3, 0.64, -0.29, 0.9]]), 0.07, iron, { bevel: 0.014 });
    for (const sx of [-1, 1]) K.ext(shp([[sx * 0.33, 0.52], [sx * 0.43, 0.7], [sx * 0.33, 0.66], [sx * 0.25, 0.72]]), 0.06, rust, { bevel: 0.01 });
    K.ball(0.05, 0, 0, 0.96, iron);
    for (const [x, y, s] of [[0.05, 0.04, 0.6], [-0.2, 0.04, 0.86], [0.24, -0.04, 0.82], [0.04, -0.03, 0.44]]) K.ball(0.022, x, y, s, M(0xd8d0c0, 0.9), 1, 0.6, 1); // bernacles
    K.tube([[0, 0.05, 0.2], [0.12, 0.08, 0.32], [0.16, 0.06, 0.5], [0.08, 0.06, 0.62], [0.03, 0.04, 0.66]], 0.014, rope, 5); // cordage pendant
  },
  // ------------------------------------------------------------------ épique
  epee(K) {
    const dark = M(0x1a1c26, 0.45, 0.5), neon = M(0x39ff88, 0.3, 0.1, 0x39ff88, 1.6), blade = M(0x56607a, 0.25, 0.5);
    K.lathe([[0, -0.2], [0.05, -0.19], [0.055, -0.15], [0.034, -0.12], [0.034, 0.12], [0.04, 0.14], [0, 0.15]], dark);
    K.wrap(-0.1, 0.1, 0.037, M(0x0f3a26, 0.8), 0.028, 0.009);
    K.gem(0.035, 0, 0, -0.21, neon, 1);
    K.ext(shp([[-0.24, 0.14], [-0.04, 0.17], [0.04, 0.17], [0.24, 0.14], [0.26, 0.2], [0.06, 0.22], [-0.06, 0.22], [-0.26, 0.2]]), 0.06, dark, { bevel: 0.012 }); // garde
    for (const x of [-0.24, 0.24]) K.gem(0.028, x, 0, 0.17, neon, 1);
    K.ext(shp([[-0.075, 0.2], [0.075, 0.2], [0.06, 1.06], [0, 1.28], [-0.06, 1.06]]), 0.02, blade, { bevel: 0.012 });
    K.ext(shp([[-0.014, 0.26], [0.014, 0.26], [0.01, 1.0], [-0.01, 1.0]]), 0.05, neon, { bevel: 0 }); // gorge lumineuse
    for (const sx of [-1, 1]) K.ext(shp([[sx * 0.084, 0.22], [sx * 0.1, 0.22], [sx * 0.082, 1.07], [0, 1.33], [sx * 0.07, 1.07]]), 0.014, neon, { bevel: 0 }); // tranchants néon
  },
  marteau(K) {
    const dark = M(0x262a36, 0.45, 0.5), head = M(0x5f6b80, 0.28, 0.85), glow = M(0x7fe0ff, 0.2, 0.1, 0x3ab8ff, 1.6), gold = C.gold();
    handle(K, dark, 0.82, 0.04, 0.06);
    K.wrap(-0.1, 0.2, 0.046, C.leather());
    for (const s of [0.26, 0.5]) K.ring(0.047, 0.014, s, gold);
    // tête massive biseautée (profil arrondi extrudé sur la largeur)
    K.ext(shp([[-0.15, 0.78], [0.15, 0.78], [0.17, 0.82, 0.17, 0.78], [0.17, 1.14], [0.15, 1.18, 0.17, 1.18], [-0.15, 1.18], [-0.17, 1.14, -0.17, 1.18], [-0.17, 0.82], [-0.15, 0.78, -0.17, 0.78]]), 0.46, head, { plane: 'yz', bevel: 0.03 });
    for (const sx of [-1, 1]) { const f = K.add(new THREE.CylinderGeometry(0.15, 0.17, 0.05, 20), gold, sx * 0.27, 0, -0.98); f.rotation.z = Math.PI / 2; } // faces de frappe cerclées d'or
    for (const sx of [-1, 1]) K.ext(shp([[0.02, 0.86], [-0.05, 0.98], [0.0, 0.98], [-0.03, 1.1], [0.06, 0.95], [0.01, 0.95], [0.05, 0.86]]), 0.02, glow, { bevel: 0, plane: 'yz', x: sx * 0.24 }); // éclairs
    K.ext(shp([[-0.2, 0.96], [0.2, 0.96], [0.2, 1.0], [-0.2, 1.0]]), 0.38, glow, { bevel: 0, y: 0 }); // bandeau runique
    K.ball(0.05, 0, 0.18, 0.98, glow);
  },
  pelle(K) {
    const gold = C.gold(), deep = M(0xb8861a, 0.3, 0.9), ruby = M(0xff2a4a, 0.15, 0.3, 0xa0001e, 0.8);
    K.lathe([[0, -0.08], [0.036, -0.07], [0.036, 0.8], [0, 0.82]], C.ash());
    // poignée en D dorée derrière la main
    const d = K.add(new THREE.TorusGeometry(0.1, 0.022, 8, 18, Math.PI), gold, 0, 0, 0.14); d.rotation.set(Math.PI / 2, 0, 0);
    for (const sx of [-1, 1]) K.seg([sx * 0.1, 0, -0.14], [0, 0, -0.04], 0.02, 0.026, gold);
    for (const s of [0.05, 0.4]) K.ring(0.04, 0.012, s, gold);
    K.lathe([[0, 0.76], [0.045, 0.77], [0.06, 0.86], [0, 0.87]], gold);
    // fer bombé à pointe arrondie, couronne et rubis en relief
    K.ext(shp([[-0.2, 0.86], [0.2, 0.86], [0.24, 1.14, 0.24, 0.98], [0, 1.36, 0.18, 1.32], [-0.24, 1.14, -0.18, 1.32], [-0.2, 0.86, -0.24, 0.98]]), 0.03, gold, { bevel: 0.014 });
    K.ext(shp([[-0.09, 1.0], [0.09, 1.0], [0.1, 1.12], [0.05, 1.07], [0, 1.15], [-0.05, 1.07], [-0.1, 1.12]]), 0.02, deep, { bevel: 0.006, y: 0.03 });
    K.gem(0.03, 0, 0.045, 1.2, ruby, 1);
    K.ext(shp([[-0.2, 0.86], [0.2, 0.86], [0.2, 0.9], [-0.2, 0.9]]), 0.07, deep, { bevel: 0.008 }); // marche-pied
  },
  katana(K) {
    const dark = M(0x1a1030, 0.5, 0.2), silk = M(0xff2e7d, 0.6), edge = M(0xffd6ec, 0.2, 0.3, 0xff2e7d, 1.7), steel = M(0x9aa0b8, 0.22, 0.5);
    K.lathe([[0, -0.24], [0.04, -0.235], [0.042, -0.2], [0.034, -0.18], [0.036, 0.12], [0, 0.13]], dark);
    for (let s = -0.15; s < 0.1; s += 0.055) for (const r of [0.6, -0.6]) { const o = K.bx(0.074, 0.012, 0.03, 0, 0, s, silk); o.rotation.set(0, 0, r); } // tressage en losanges
    K.ball(0.044, 0, 0, -0.24, M(0xc9963a, 0.35, 0.8), 1, 1, 0.6); // kashira
    K.ext(shp([[-0.11, 0.12], [0.11, 0.12], [0.11, 0.16], [-0.11, 0.16]]), 0.14, dark, { bevel: 0.02 }); // tsuba
    for (const sx of [-1, 1]) K.ball(0.018, sx * 0.09, 0.05, 0.14, silk);
    K.bx(0.034, 0.05, 0.05, 0, 0.005, 0.19, C.gold()); // habaki
    // lame courbe (dos et tranchant en arc), plan yz : la courbure monte
    K.ext(shp([[0.03, 0.17], [0.07, 1.26, 0.02, 0.8], [0.1, 1.34], [-0.0, 1.26, 0.02, 1.32], [-0.025, 0.17, -0.04, 0.78]]), 0.014, steel, { bevel: 0.008 });
    K.ext(shp([[-0.03, 0.22], [-0.012, 0.22, -0.02, 0.22], [0.002, 1.24, -0.025, 0.78], [-0.006, 1.26]]), 0.03, edge, { bevel: 0 }); // tranchant néon
  },
  raquette(K) {
    const frame = M(0x22232b, 0.4, 0.3), neon = M(0x39ff88, 0.4, 0, 0x1fc46a, 0.9), str = M(0xf2fff6, 0.5, 0, 0xffffff, 0.15);
    K.lathe([[0, -0.2], [0.048, -0.19], [0.05, -0.16], [0.042, -0.14], [0.042, 0.2], [0.03, 0.34], [0, 0.35]], frame);
    K.wrap(-0.14, 0.17, 0.046, neon, 0.03, 0.01);
    // gorge ouverte en V + tamis ovale (cadre double, protège-cadre)
    for (const sx of [-1, 1]) K.tube([[0, 0, 0.32], [sx * 0.08, 0, 0.5], [sx * 0.15, 0, 0.66]], 0.022, frame, 6);
    const ov = (r, t, m, s) => { const o = K.add(new THREE.TorusGeometry(r, t, 8, 32), m, 0, 0, -s); o.rotation.x = Math.PI / 2; o.scale.set(0.82, 1.18, 1); return o; };
    ov(0.27, 0.03, frame, 0.95); ov(0.27, 0.012, neon, 0.95).position.y = 0.032;
    for (let i = -4; i <= 4; i++) K.bx(0.008, 0.008, 0.6 * Math.sqrt(1 - (i / 5) ** 2), i * 0.044, 0, 0.95, str);
    for (let i = -5; i <= 5; i++) K.bx(0.42 * Math.sqrt(1 - (i / 6) ** 2), 0.008, 0.008, 0, 0, 0.95 + i * 0.054, str);
    K.ball(0.07, 0.24, 0.12, 1.2, M(0xd8ff3a, 0.8)); // balle
  },
  guitare(K) {
    const body = M(0xc0162e, 0.25, 0.2), guard = M(0xf4f2ee, 0.4), dark = M(0x1a1a22, 0.5, 0.2), chrome = C.polish(), bolt = M(0xffe14a, 0.3, 0, 0xffb400, 1.4);
    // manche avec frettes, tête sous la main
    K.bx(0.075, 0.04, 0.82, 0, 0, 0.27, M(0x5a3a22, 0.6));
    for (let i = 0; i < 9; i++) K.bx(0.078, 0.046, 0.006, 0, 0.002, 0.05 + i * 0.07, chrome);
    K.ext(shp([[-0.05, -0.24], [0.05, -0.24], [0.08, -0.12], [0.04, -0.12], [0.04, -0.05], [-0.04, -0.05]]), 0.035, dark, { bevel: 0.008 });
    for (const sx of [-1, 1]) for (const s of [-0.2, -0.14]) K.bx(0.04, 0.02, 0.02, sx * 0.055, 0.03, s, chrome);
    // caisse double pan coupé
    K.ext(shp([[-0.2, 0.66], [-0.24, 0.96, -0.3, 0.78], [-0.14, 1.12, -0.24, 1.08], [-0.06, 1.04], [0, 1.0], [0.06, 1.1], [0.16, 1.18, 0.12, 1.2], [0.22, 0.9, 0.28, 1.06], [0.18, 0.66, 0.26, 0.74], [0, 0.6, 0.1, 0.58]]), 0.07, body, { bevel: 0.02 });
    K.ext(shp([[-0.1, 0.68], [0.06, 0.66], [0.1, 0.76], [-0.02, 0.8], [-0.12, 0.76]]), 0.01, guard, { bevel: 0.004, y: 0.05 });
    for (const s of [0.74, 0.88]) K.bx(0.12, 0.03, 0.04, 0, 0.055, s, dark);
    K.bx(0.12, 0.03, 0.03, 0, 0.055, 0.98, chrome);
    K.ext(shp([[0.06, 0.92], [0.02, 1.0], [0.07, 1.0], [0.03, 1.1], [0.12, 0.96], [0.07, 0.96], [0.11, 0.92]]), 0.01, bolt, { bevel: 0, y: 0.05 });
    for (const x of [-0.03, -0.01, 0.01, 0.03]) K.bx(0.004, 0.004, 1.2, x, 0.045, 0.38, M(0xdfe4ee, 0.3, 0.7));
  },
  // ------------------------------------------------------------- légendaire
  faux(K) {
    const dark = M(0x24243a, 0.4, 0.5), moon = M(0xdfe8ff, 0.12, 0.5, 0x6a8aff, 0.9), edge = M(0xffffff, 0.2, 0.2, 0x9fc4ff, 1.8), gold = C.gold();
    K.tube([[0, 0, -0.26], [0.02, 0, 0.2], [-0.02, 0, 0.6], [0.02, 0.02, 1.0]], 0.035, dark, 10);
    K.ball(0.05, 0, 0, -0.27, gold);
    K.seg([0.02, 0, 0.36], [0.14, 0, 0.42], 0.022, 0.018, dark); K.ball(0.026, 0.14, 0, 0.42, gold); // poignée latérale
    K.wrap(-0.12, 0.1, 0.042, M(0x3a2a5a, 0.8));
    K.lathe([[0, 0.92], [0.05, 0.93], [0.06, 1.0], [0.045, 1.06], [0, 1.07]], gold);
    // lame croissant de lune, fil lumineux
    K.ext(shp([[0.06, 1.06], [-0.3, 1.32, -0.06, 1.3], [-0.62, 1.12, -0.52, 1.36], [-0.34, 1.18, -0.5, 1.18], [0.04, 0.96, -0.12, 1.12]]), 0.03, moon, { bevel: 0.012 });
    K.ext(shp([[0.02, 1.0], [-0.34, 1.19, -0.12, 1.14], [-0.62, 1.12, -0.5, 1.2], [-0.33, 1.15, -0.5, 1.15], [0.02, 0.97, -0.12, 1.1]]), 0.05, edge, { bevel: 0 });
    // emblème lunaire au collier + étoiles
    K.ext(shp([[0.0, 0.9], [0.0, 1.1, 0.13, 1.0], [0.0, 1.06, 0.07, 1.0]]), 0.02, gold, { bevel: 0.004, y: 0.06 });
    for (const [x, s] of [[-0.2, 1.24], [-0.42, 1.24]]) K.gem(0.022, x, 0.03, s, edge, 1);
  },
  trident(K) {
    const sea = M(0x1f6a8a, 0.3, 0.6), gold = C.gold(), tip = M(0x9ff0ff, 0.15, 0.3, 0x2ab8ff, 1.4), coral = M(0xff6a5a, 0.6), pearl = M(0xfff6ee, 0.15, 0.3, 0x88aaff, 0.3);
    K.lathe([[0, -0.3], [0.045, -0.29], [0.05, -0.22], [0.036, -0.18], [0.038, 0.82], [0, 0.84]], sea);
    { const h = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * Math.PI * 14; h.push([Math.cos(a) * 0.04, Math.sin(a) * 0.04, -0.15 + t * 0.95]); } K.tube(h, 0.008, gold, 4); } // spirale d'or
    K.ball(0.05, 0, 0, -0.32, pearl);
    K.lathe([[0, 0.76], [0.07, 0.78], [0.1, 0.86], [0.07, 0.92], [0, 0.93]], gold); // couronne
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; K.cone(0.02, 0.07, Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0.91, gold, 4); }
    // tête à trois fourches barbelées
    K.ext(shp([[-0.3, 0.9], [0.3, 0.9], [0.32, 1.32], [0.27, 1.2], [0.23, 1.24], [0.25, 0.98], [0.04, 0.98], [0.04, 1.36], [0, 1.46], [-0.04, 1.36], [-0.04, 0.98], [-0.25, 0.98], [-0.23, 1.24], [-0.27, 1.2], [-0.32, 1.32]]), 0.05, gold, { bevel: 0.012 });
    for (const [x, s] of [[-0.3, 1.33], [0, 1.47], [0.3, 1.33]]) K.cone(0.03, 0.12, x, 0, s + 0.05, tip, 6);
    K.gem(0.035, 0, 0.04, 1.02, pearl, 1);
    for (const [x, s, a] of [[0.07, 0.6, 0.6], [-0.06, 0.42, -0.7]]) { K.seg([0, 0, s], [x, 0.03, s + 0.1], 0.012, 0.008, coral, 5); K.seg([x * 0.6, 0.02, s + 0.06], [x * 1.3, 0.04, s + 0.08], 0.008, 0.005, coral, 5); }
  },
};
const ALIAS = {};

const BAKED = new Map();
function bake(id) {
  const g = new THREE.Group();
  (BUILD[id] || BUILD.default)(kit(g));
  g.updateMatrixWorld(true);
  const by = new Map();
  g.traverse((o) => {
    if (!o.isMesh) return;
    let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geo.applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') geo.deleteAttribute(k);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    geo.clearGroups();
    if (!by.has(o.material)) by.set(o.material, []);
    by.get(o.material).push(geo);
  });
  const parts = [];
  for (const [m, list] of by) { const geo = mergeGeometries(list); list.forEach((x) => x.dispose()); geo.computeBoundingSphere(); parts.push([geo, m]); }
  return parts;
}
export const PICKAXE_IDS = Object.keys(BUILD);
export function makePickaxe(id = 'default') {
  id = ALIAS[id] || id;
  if (!BUILD[id]) id = 'default';
  let parts = BAKED.get(id);
  if (!parts) { parts = bake(id); BAKED.set(id, parts); }
  const g = new THREE.Group();
  for (const [geo, m] of parts) { const o = new THREE.Mesh(geo, m); o.castShadow = true; g.add(o); }
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0, -0.7); g.add(muzzle); g.userData.muzzle = muzzle;
  return g;
}
