#!/usr/bin/env node
// Physique des objets : débris, effondrement, butin, souffle et réinitialisation d'édition.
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
    // terrain plat et dégagé, joueur posé à côté (les débris ne naissent que près de la caméra)
    const site = await page.evaluate(() => {
      const g = window.__game, p = g.player;
      g.jumpFromBus(); p.hp = p.shield = 1e6; p.mats.wood = p.mats.stone = p.mats.metal = 999;
      for (let k = 0; k < 3000; k++) {
        const x = Math.round((Math.random() - 0.5) * 500 / 4) * 4, z = Math.round((Math.random() - 0.5) * 500 / 4) * 4, h = g.terrainH(x, z);
        if (h < 2 || g.inGrotto(x, z) || h - Math.floor(h / 4) * 4 > 2) continue; // le sol posé à y+4 ne doit pas toucher le terrain (sinon il reste ancré)
        let flat = true; for (let i = -2; i <= 4 && flat; i++) for (let j = -2; j <= 4 && flat; j++) if (Math.abs(g.terrainH(x + i * 4, z + j * 4) - h) > 0.8) flat = false;
        if (!flat || g.colsRaw(x + 6, z + 6, 14).length) continue;
        p.mode = 'ground'; p.pos.set(x - 6, h + 0.1, z - 6); p.vel.set(0, 0, 0); p.grounded = true;
        g.camera.position.set(x - 8, h + 3, z - 8);
        return { x, z, h, cx: x / 4, cz: z / 4, y: Math.floor(h / 4) * 4 };
      }
      return null;
    });
    check('site plat trouvé', !!site, site);

    // 1) EFFONDREMENT : un sol tenu par deux murs tient tant qu'il reste un mur, puis s'écroule
    const coll = await page.evaluate((S) => {
      const g = window.__game, p = g.player, find = (t, cx, cz, y, d) => g.structs.find((c) => c.alive && c.kind === 'build' && c.ptype === t && c.key && c.key.startsWith(t) && c.cx === cx && c.cz === cz && Math.abs(c.y - y) < 0.1 && (t !== 'wall' || c.d === d));
      const ok = [g.placeBuild(p, 'wall', S.cx, S.cz, S.y, 0, 'wood'), g.placeBuild(p, 'wall', S.cx, S.cz + 1, S.y, 0, 'wood'), g.placeBuild(p, 'floor', S.cx, S.cz, S.y + 4, 0, 'wood')];
      for (let i = 0; i < 60; i++) g.stepOnly(1 / 60);
      const all = g.structs.filter((c) => c.alive && c.kind === 'build' && Math.abs(c.minX - S.x) < 5 && Math.abs(c.minZ - S.z) < 9);
      const floor = all.find((c) => c.ptype === 'floor'), walls = all.filter((c) => c.ptype === 'wall').sort((a, b) => a.minZ - b.minZ);
      if (!floor || walls.length < 2) return { ok, n: all.length };
      return { ok, floorKey: floor.key, w0: walls[0].key, w1: walls[1].key };
    }, site);
    check('trois pièces construites (2 murs + 1 sol)', coll.ok && coll.ok.every(Boolean) && coll.floorKey, coll);
    const after1 = await page.evaluate((C) => {
      const g = window.__game, get = (k) => g.structs.find((c) => c.key === k);
      g.damageStruct(get(C.w0), 1e6, null);
      const deb = g.debris.filter((d) => d.on).length;
      for (let i = 0; i < 90; i++) g.stepOnly(1 / 60);
      return { floorAlive: !!(get(C.floorKey) && get(C.floorKey).alive), deb };
    }, coll);
    check('mur cassé : il éclate en débris solides', after1.deb >= 3, after1);
    check('le sol tient encore sur le second mur', after1.floorAlive, after1);
    const after2 = await page.evaluate((C) => {
      const g = window.__game, get = (k) => g.structs.find((c) => c.key === k);
      g.damageStruct(get(C.w1), 1e6, null);
      for (let i = 0; i < 90; i++) g.stepOnly(1 / 60);
      const f = get(C.floorKey);
      return { floorAlive: !!(f && f.alive) };
    }, coll);
    check('dernier appui cassé : le sol s\'écroule', !after2.floorAlive, after2);

    // 2) les débris retombent, rebondissent, se posent au sol (jamais dessous) puis disparaissent
    const settle = await page.evaluate((S) => {
      const g = window.__game;
      for (let i = 0; i < 4 * 60; i++) g.stepOnly(1 / 60);
      const on = g.debris.filter((d) => d.on);
      const under = on.filter((d) => d.p.y < g.terrainH(d.p.x, d.p.z) - 0.05).length;
      const awake = g.debrisAwake; const aw = on.filter((d) => !(d.rest > 0.4)).map((d) => ({ y: +(d.p.y - g.terrainH(d.p.x, d.p.z)).toFixed(2), v: [+d.v.x.toFixed(2), +d.v.y.toFixed(2), +d.v.z.toFixed(2)], w: +d.w.length().toFixed(2), r: +d.r.toFixed(2), life: +d.life.toFixed(1), rest: +d.rest.toFixed(2) }));
      for (let i = 0; i < 6 * 60; i++) g.stepOnly(1 / 60);
      return { aw, on: on.length, under, awake, left: g.debris.filter((d) => d.on).length };
    }, site);
    check('débris posés sur le sol, aucun sous le terrain', settle.under === 0, settle);
    check('débris immobiles après 4 s', settle.awake === 0, settle);
    check('débris effacés après quelques secondes', settle.left === 0, settle);

    // 3) BUTIN : lancé contre un mur, il rebondit au lieu de le traverser ; le souffle le projette
    const lootT = await page.evaluate((S) => {
      const g = window.__game, p = g.player;
      g.placeBuild(p, 'wall', S.cx + 2, S.cz + 3, S.y, 0, 'stone');
      for (let i = 0; i < 30; i++) g.stepOnly(1 / 60);
      const wz = (S.cz + 3) * 4, x = (S.cx + 2) * 4 + 2;
      const L = g.spawnLoot({ kind: 'consum', id: 'bandage', n: 1 }, x, g.terrainH(x, wz - 1.6) + 0.6, wz - 1.6, false);
      L.vel.set(0, 2, 14);
      for (let i = 0; i < 90; i++) g.stepOnly(1 / 60);
      const side = L.pos.z < wz;
      // souffle : un objet au repos est projeté
      const L2 = g.spawnLoot({ kind: 'consum', id: 'bandage', n: 1 }, x - 6, g.terrainH(x - 6, wz - 6) + 0.1, wz - 6, false);
      for (let i = 0; i < 30; i++) g.stepOnly(1 / 60);
      const p0 = L2.pos.clone();
      g.explodeAt(new g.THREE.Vector3(x - 7.5, p0.y + 0.3, wz - 6), 0, 3, null, 'test');
      let maxH = 0; for (let i = 0; i < 60; i++) { g.stepOnly(1 / 60); maxH = Math.max(maxH, L2.pos.y - p0.y); }
      return { side, z: +L.pos.z.toFixed(2), wz, moved: +L2.pos.distanceTo(p0).toFixed(2), maxH: +maxH.toFixed(2) };
    }, site);
    check('butin lancé contre un mur : il ne le traverse pas', lootT.side, lootT);
    check('explosion : le butin au sol est projeté', lootT.moved > 1 && lootT.maxH > 0.2, lootT);

    // 4) RÉINITIALISER une pièce éditée (touche dédiée)
    const reset = await page.evaluate((S) => {
      const g = window.__game, p = g.player;
      g.placeBuild(p, 'wall', S.cx + 4, S.cz, S.y, 0, 'wood');
      const col = g.structs.find((c) => c.alive && c.kind === 'build' && c.ptype === 'wall' && Math.abs(c.minX - (S.cx + 4) * 4) < 0.01 && Math.abs(c.minZ - (S.cz * 4 - 0.11)) < 0.01);
      if (!col) return { col: false };
      g.applyEdit(col, 0b000010010); const edited = col.editMask, subs = (col.subs || []).length;
      g.resetEdit(col);
      return { col: true, key: g.binds.editReset, edited, subs, after: col.editMask, solid: !col.subs && col.alive };
    }, site);
    check('touche « réinitialiser » : Y par défaut', reset.key === 'KeyY', reset);
    check('réinitialiser : la pièce éditée redevient pleine', reset.col && reset.edited !== 0 && reset.after === 0 && reset.solid, reset);
    check('aucune erreur JavaScript', errors.length === 0, errors);
    console.log(`\n${count} contrôles OK`);
  } catch (e) {
    console.error('FAIL |', e.message);
    process.exitCode = 1;
  } finally { await browser.close(); }
})();
