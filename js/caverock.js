// Roche organique de la Grotte : la caverne, le tunnel d'entrée, le puits et
// les massifs du cratère ne sont plus des boîtes empilées mais UNE surface
// rocheuse continue, extraite d'un champ de distance (SDF) par « surface nets ».
//   - la roche = union des blocs de collision (boîtes) + remplissage des vides,
//     moins les volumes d'air (salle voûtée, tunnel en arche, puits, lagon) ;
//   - un bruit 3D froisse les parois (strates, bosses, anfractuosités) mais
//     reste nul au ras du sol pour que l'on marche sur un sol plat ;
//   - normales lissées (pas de facettes en escalier), couleurs par sommet : sol
//     poussiéreux, parois en strates, voûte sombre, mousse sur le dessus.
// Les colliders du jeu restent les boîtes : la roche visible les épouse.
import * as THREE from 'three';

// ---- bruit de valeur 3D (déterministe)
function hash3(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  const c000 = hash3(xi, yi, zi), c100 = hash3(xi + 1, yi, zi), c010 = hash3(xi, yi + 1, zi), c110 = hash3(xi + 1, yi + 1, zi);
  const c001 = hash3(xi, yi, zi + 1), c101 = hash3(xi + 1, yi, zi + 1), c011 = hash3(xi, yi + 1, zi + 1), c111 = hash3(xi + 1, yi + 1, zi + 1);
  return l(l(l(c000, c100, fx), l(c010, c110, fx), fy), l(l(c001, c101, fx), l(c011, c111, fx), fy), fz);
}
// fbm centré sur 0 (≈ -1..1)
export function rockNoise(x, y, z) {
  return (vnoise3(x * 0.32, y * 0.42, z * 0.32) - 0.5) * 1.3
    + (vnoise3(x * 0.8 + 17, y * 0.95, z * 0.8 - 9) - 0.5) * 0.55
    + (vnoise3(x * 1.9 - 5, y * 2.1 + 3, z * 1.9) - 0.5) * 0.22;
}

export const sdBox = (px, py, pz, b) => {
  const qx = Math.abs(px - b.x) - b.hx, qy = Math.abs(py - b.y) - b.hy, qz = Math.abs(pz - b.z) - b.hz;
  const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0);
  return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0);
};

// Surface nets : champ f(x,y,z) (< 0 = air, > 0 = roche) échantillonné sur une
// grille ; renvoie une géométrie NON indexée, normales lissées.
//   o = {x0,y0,z0,x1,y1,z1,h, field(x,y,z), keep(cx,cy,cz,nx,ny,nz) -> bool,
//        color(cx,cy,cz,nx,ny,nz, out[3])}
export function surfaceNets(o) {
  const h = o.h;
  const nx = Math.ceil((o.x1 - o.x0) / h) + 1, ny = Math.ceil((o.y1 - o.y0) / h) + 1, nz = Math.ceil((o.z1 - o.z0) / h) + 1;
  const F = new Float32Array(nx * ny * nz);
  const id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
    F[id(i, j, k)] = o.field(o.x0 + i * h, o.y0 + j * h, o.z0 + k * h);
  // un sommet par cellule traversée : moyenne des points de passage sur ses arêtes
  const cx = nx - 1, cy = ny - 1, cz = nz - 1;
  const cid = (i, j, k) => i + cx * (j + cy * k);
  const V = new Int32Array(cx * cy * cz).fill(-1);
  const P = [];
  const E = [[0, 0, 0, 1, 0, 0], [0, 1, 0, 1, 1, 0], [0, 0, 1, 1, 0, 1], [0, 1, 1, 1, 1, 1],
    [0, 0, 0, 0, 1, 0], [1, 0, 0, 1, 1, 0], [0, 0, 1, 0, 1, 1], [1, 0, 1, 1, 1, 1],
    [0, 0, 0, 0, 0, 1], [1, 0, 0, 1, 0, 1], [0, 1, 0, 0, 1, 1], [1, 1, 0, 1, 1, 1]];
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const e of E) {
      const a = F[id(i + e[0], j + e[1], k + e[2])], b = F[id(i + e[3], j + e[4], k + e[5])];
      if ((a < 0) === (b < 0)) continue;
      const t = a / (a - b);
      sx += e[0] + (e[3] - e[0]) * t; sy += e[1] + (e[4] - e[1]) * t; sz += e[2] + (e[5] - e[2]) * t; n++;
    }
    if (!n) continue;
    V[cid(i, j, k)] = P.length / 3;
    P.push(o.x0 + (i + sx / n) * h, o.y0 + (j + sy / n) * h, o.z0 + (k + sz / n) * h);
  }
  // un quad par arête de grille traversée (entre les 4 cellules qui la partagent)
  const T = [], NA = new Float32Array(P.length);
  const tri = (a, b, c) => {
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az;
    const vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    const L = Math.hypot(fx, fy, fz); if (L < 1e-9) return;
    if (o.keep && !o.keep((ax + P[b * 3] + P[c * 3]) / 3, (ay + P[b * 3 + 1] + P[c * 3 + 1]) / 3, (az + P[b * 3 + 2] + P[c * 3 + 2]) / 3, fx / L, fy / L, fz / L)) return;
    T.push(a, b, c);
    for (const v of [a, b, c]) { NA[v * 3] += fx; NA[v * 3 + 1] += fy; NA[v * 3 + 2] += fz; } // pondéré par l'aire
  };
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) { tri(a, c, b); tri(a, d, c); } else { tri(a, b, c); tri(a, c, d); }
  };
  for (let k = 1; k < cz; k++) for (let j = 1; j < cy; j++) for (let i = 0; i < cx; i++) { // arêtes X
    const a = F[id(i, j, k)], b = F[id(i + 1, j, k)]; if ((a < 0) === (b < 0)) continue;
    quad(V[cid(i, j - 1, k - 1)], V[cid(i, j, k - 1)], V[cid(i, j, k)], V[cid(i, j - 1, k)], a < 0);
  }
  for (let k = 1; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 1; i < cx; i++) { // arêtes Y
    const a = F[id(i, j, k)], b = F[id(i, j + 1, k)]; if ((a < 0) === (b < 0)) continue;
    quad(V[cid(i - 1, j, k - 1)], V[cid(i - 1, j, k)], V[cid(i, j, k)], V[cid(i, j, k - 1)], a < 0);
  }
  for (let k = 0; k < cz; k++) for (let j = 1; j < cy; j++) for (let i = 1; i < cx; i++) { // arêtes Z
    const a = F[id(i, j, k)], b = F[id(i, j, k + 1)]; if ((a < 0) === (b < 0)) continue;
    quad(V[cid(i - 1, j - 1, k)], V[cid(i, j - 1, k)], V[cid(i, j, k)], V[cid(i - 1, j, k)], a < 0);
  }
  // normales LISSES (moyenne des faces voisines) et couleur par sommet : la
  // roche ondule sans facettes en escalier ni taches anguleuses
  const nv = P.length / 3, CA = new Float32Array(P.length), done = new Uint8Array(nv), c3 = [0, 0, 0];
  for (const v of T) {
    if (done[v]) continue; done[v] = 1;
    const L = Math.hypot(NA[v * 3], NA[v * 3 + 1], NA[v * 3 + 2]) || 1;
    NA[v * 3] /= L; NA[v * 3 + 1] /= L; NA[v * 3 + 2] /= L;
    o.color(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], NA[v * 3], NA[v * 3 + 1], NA[v * 3 + 2], c3);
    CA[v * 3] = c3[0]; CA[v * 3 + 1] = c3[1]; CA[v * 3 + 2] = c3[2];
  }
  const pos = new Float32Array(T.length * 3), nor = new Float32Array(T.length * 3), col = new Float32Array(T.length * 3);
  for (let q = 0; q < T.length; q++) {
    const v = T[q] * 3;
    pos[q * 3] = P[v]; pos[q * 3 + 1] = P[v + 1]; pos[q * 3 + 2] = P[v + 2];
    nor[q * 3] = NA[v]; nor[q * 3 + 1] = NA[v + 1]; nor[q * 3 + 2] = NA[v + 2];
    col[q * 3] = CA[v]; col[q * 3 + 1] = CA[v + 1]; col[q * 3 + 2] = CA[v + 2];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// Rocher / stalactite : icosaèdre froissé par le bruit, facettes plates.
// (sx, sy, sz) : demi-tailles ; taper > 0 effile vers le bas (stalactite) ou
// < 0 vers le haut (stalagmite) ; clamp(x,y,z,out) optionnel pour repousser
// des sommets hors d'un passage.
const _ico = [new THREE.IcosahedronGeometry(1, 1), new THREE.IcosahedronGeometry(1, 2)];
export function rockBlob(x, y, z, sx, sy, sz, hex, seed = 0, opt = {}) {
  const g = _ico[opt.detail ?? 1].clone().toNonIndexed();
  g.deleteAttribute('uv');
  const p = g.attributes.position, c = new THREE.Color(hex);
  const rough = opt.rough ?? 0.35, taper = opt.taper ?? 0, rot = opt.rot ?? seed * 1.7;
  const cr = Math.cos(rot), sr = Math.sin(rot);
  const tmp = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    let px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const n = 1 + rough * rockNoise(px * 2.2 + seed * 7.1, py * 2.2 + seed * 3.3, pz * 2.2 - seed * 5.7);
    px *= n; py *= n; pz *= n;
    if (taper) { const t = taper > 0 ? (1 - py) / 2 : (1 + py) / 2; const k = Math.max(0.06, 1 - Math.abs(taper) * t); px *= k; pz *= k; }
    let wx = x + (px * cr - pz * sr) * sx, wy = y + py * sy, wz = z + (px * sr + pz * cr) * sz;
    if (opt.clamp) { tmp[0] = wx; tmp[1] = wy; tmp[2] = wz; opt.clamp(tmp); wx = tmp[0]; wy = tmp[1]; wz = tmp[2]; }
    p.setXYZ(i, wx, wy, wz);
  }
  g.computeVertexNormals(); // non indexé : normales de facette (look low-poly)
  const nrm = g.attributes.normal, cols = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const up = nrm.getY(i), v = 0.82 + 0.25 * (up * 0.5 + 0.5) + 0.08 * Math.sin(i * 12.9898 + seed);
    let r = c.r * v, gg = c.g * v, b = c.b * v;
    if (opt.moss && up > 0.55) { const m = Math.min(1, (up - 0.55) * 3) * opt.moss; r += (0.075 - r) * m; gg += (0.15 - gg) * m; b += (0.04 - b) * m; }
    cols[i * 3] = r; cols[i * 3 + 1] = gg; cols[i * 3 + 2] = b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return g;
}
