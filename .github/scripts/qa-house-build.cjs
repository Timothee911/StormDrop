#!/usr/bin/env node
// Construire dans une maison : murs, sols et escaliers tombent pile entre les murs du bâtiment,
// jamais dedans (maisons calées sur la grille de 4 m, pose refusée dans un mur).
const assert = require('node:assert/strict');
const puppeteer = require('puppeteer');
(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  let count = 0;
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = (fn) => { window.__qaFrame = fn; return 1; }; });
    await page.goto(`${process.env.QA_URL || 'http://localhost:8090'}/game.html?lowq`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__game?.player?.mode === 'bus', { polling: 200, timeout: 60000 });
    const check = (name, ok, detail) => {
      assert.ok(ok, `${name}: ${JSON.stringify(detail)}`); count++;
      console.log(`PASS | ${name}${detail === undefined ? '' : ' | ' + JSON.stringify(detail)}`);
    };

    // 1) toutes les maisons et tours sont calées sur la grille
    const grid = await page.evaluate(() => {
      const g = window.__game, Z = g.houseZones, m4 = (v) => Math.abs(v / 4 - Math.round(v / 4)) < 1e-6;
      const bad = Z.filter((z) => !(m4(z.x0) && m4(z.x1) && m4(z.z0) && m4(z.z1)));
      const village = Z.filter((z) => g.POIS.some((p) => !p.spy && Math.hypot((z.x0 + z.x1) / 2 - p.x, (z.z0 + z.z1) / 2 - p.z) < p.r + 4));
      const badY = village.filter((z) => z.off !== 0);
      return { n: Z.length, bad: bad.length, village: village.length, badY: badY.length };
    });
    check('emprises des bâtiments sur les lignes de la grille (multiples de 4 m)', grid.n > 20 && grid.bad === 0, grid);
    check('sols des maisons de village à une hauteur de construction (multiple de 4 m)', grid.village > 15 && grid.badY === 0, grid);

    // 4) un meuble sur le passage d'un mur est brisé
    const furn = await page.evaluate(() => {
      const g = window.__game, p = g.player; g.jumpFromBus(); p.mats.wood = 1e6;
      for (const z of g.houseZones) {
        for (const c of g.colsRaw((z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2, 8)) {
          if (!c.furn || c.furn.gone) continue;
          const i = Math.floor((c.minX + c.maxX) / 2 / 4), k = Math.floor((c.minZ + c.maxZ) / 2 / 4), y = Math.floor((c.minY + 0.6 - z.off) / 4) * 4 + z.off;
          if (g.buildBlocked('ramp', i, k, y, 0)) continue;
          const ok = g.placeBuild(p, 'ramp', i, k, y, 0, 'wood');
          if (ok) return { ok, gone: !!c.furn.gone };
        }
      }
      return { ok: false };
    });
    check('meuble sur le passage : brisé par la construction', furn.ok && furn.gone, furn);
    // 2) dans chaque bâtiment : toutes les pièces possibles, puis contrôle qu'aucune n'est dans un mur
    const res = await page.evaluate(() => {
      const g = window.__game, p = g.player;
      g.jumpFromBus(); p.mats.wood = p.mats.stone = p.mats.metal = 1e6;
      const ovl = (a, b) => a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY && a.minZ < b.maxZ && a.maxZ > b.minZ;
      const shrink = (c, m) => ({ minX: c.minX + m, maxX: c.maxX - m, minY: c.minY + m, maxY: c.maxY - m, minZ: c.minZ + m, maxZ: c.maxZ - m });
      const out = { houses: 0, placed: 0, perimRefused: 0, perimTried: 0, inner: 0, innerOK: 0, ramps: 0, inWall: [], storeys: 0 };
      for (const z of g.houseZones) {
        const baseY = z.y0 + 1, storeys = Math.max(1, Math.floor((z.y1 - 1 - baseY - 0.5) / 4)) ;
        out.houses++; out.storeys += storeys;
        const i0 = Math.round(z.x0 / 4), i1 = Math.round(z.x1 / 4), k0 = Math.round(z.z0 / 4), k1 = Math.round(z.z1 / 4);
        for (let s = 0; s < Math.min(storeys, 2); s++) {
          const y = baseY + s * 4;
          for (let i = i0; i < i1; i++) for (let k = k0; k < k1; k++) {
            for (const d of [0, 1]) { // mur nord (d 0) et ouest (d 1) de la case
              const onPerim = d === 0 ? (k === k0) : (i === i0);
              const ok = g.placeBuild(p, 'wall', i, k, y, d, 'wood');
              if (onPerim) { out.perimTried++; if (!ok) out.perimRefused++; } else { out.inner++; if (ok) out.innerOK++; }
              if (ok) out.placed++;
            }
            if (g.placeBuild(p, 'ramp', i, k, y, 0, 'wood')) { out.ramps++; out.placed++; }
            if (g.placeBuild(p, 'floor', i, k, y, 0, 'wood')) out.placed++;
          }
        }
      }
      // aucune pièce construite ne rentre dans un mur, un plancher ou un escalier de bâtiment
      for (const b of g.structs) {
        if (!b.alive || b.kind !== 'build') continue;
        const core = b.ptype === 'wall' ? (b.maxX - b.minX > 1 ? { ...shrink(b, 0.3), minZ: b.minZ, maxZ: b.maxZ } : { ...shrink(b, 0.3), minX: b.minX, maxX: b.maxX })
          : b.ptype === 'floor' ? { ...shrink(b, 0.3), minY: b.minY, maxY: b.maxY } : shrink(b, 0.3);
        for (const c of g.colsRaw((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2, 4)) {
          if (c === b || c.kind === 'build' || c.furn) continue;
          const hit = c.type === 'ramp' && !c.key ? (b.ptype !== 'floor' && ovl(core, shrink(c, 0.3)))
            : (c.kind === 'house' || c.door) && ovl(core, c) && (b.ptype !== 'floor' || (c.minY < b.minY - 0.17 && c.maxY > b.maxY + 0.2));
          if (hit && out.inWall.length < 5) out.inWall.push({ piece: b.key, other: [c.minX, c.maxX, c.minY, c.maxY, c.minZ, c.maxZ].map((v) => +v.toFixed(2)) });
        }
      }
      return out;
    });
    check('constructions posées dans les bâtiments', res.placed > 200, { houses: res.houses, placed: res.placed });
    check('murs sur les murs extérieurs : pose refusée (jamais dans le mur)', res.perimTried > 50 && res.perimRefused === res.perimTried, { tried: res.perimTried, refused: res.perimRefused });
    check('murs intérieurs : posés entre les murs de la maison', res.inner > 20 && res.innerOK / res.inner > 0.8, { inner: res.inner, ok: res.innerOK });
    check('escaliers posés dans les pièces', res.ramps > 50, { ramps: res.ramps });
    check('aucune pièce construite dans un mur, un plancher ou un escalier de bâtiment', res.inWall.length === 0, res.inWall);

    // 3) le fantôme vise la bonne hauteur dans une maison, même hors grille (bunkers de La Grotte)
    const ty = await page.evaluate(() => {
      const g = window.__game, p = g.player, r = [];
      for (const z of g.houseZones) {
        const baseY = z.y0 + 1, x = (z.x0 + z.x1) / 2 + 0.5, zz = (z.z0 + z.z1) / 2 + 0.5;
        p.pos.set(x, baseY + 0.15, zz);
        const t = g.computeTarget(p, 'wall', 0);
        if (Math.abs(t.y - baseY) > 1e-6) r.push({ baseY, y: t.y });
      }
      return { bad: r.slice(0, 4), nBad: r.length, offGrid: g.houseZones.filter((z) => z.off).length };
    });
    check('dans une maison, la construction part du sol de la maison (aussi hors grille)', ty.nBad === 0 && ty.offGrid >= 1, ty);

    check('aucune erreur JavaScript', errors.length === 0, errors);
    console.log(`\n${count} contrôles OK`);
  } catch (e) {
    console.error('FAIL |', e.message);
    process.exitCode = 1;
  } finally { await browser.close(); }
})();
