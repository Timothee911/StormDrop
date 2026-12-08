#!/usr/bin/env node
// Chasse-neige des voitures et formes exactes des collisions.
//  • une voiture lancée rase un mur de maison d'un coup et continue ;
//  • un mur indestructible (coffre-fort) l'arrête ;
//  • voiture en diagonale : plus de mur invisible autour de sa carrosserie ;
//  • tronc rond, rocher bombé (petit : on l'enjambe, gros : il bloque) ;
//  • personne ne reste enfoncé dans un mur après 20 s de partie simulée.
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
    await page.evaluate(() => {
      const g = window.__game, p = g.player;
      g.jumpFromBus(); p.hp = p.shield = 1e6; p.mode = 'ground'; p.grounded = true;
      // utilitaires de test : colliders réellement à moins de r du point (la grille renvoie des cases de 8 m)
      g.near = (x, z, r) => g.colsRaw(x, z, r).filter((c) => Math.hypot(x - Math.max(c.minX, Math.min(x, c.maxX)), z - Math.max(c.minZ, Math.min(z, c.maxZ))) < r);
      window.__drive = (v, yaw, x, z, speed, secs) => {
        v.destroyed = false; v.hp = v.maxHp; v.yaw = yaw; v.pos.set(x, g.terrainH(x, z), z); v.speed = speed; v.steer = 0; v.blockedBy = null;
        if (g.player.vehicle) g.exitVehicle(g.player);
        g.enterVehicle(g.player, v);
        const k = g.binds.forward; g.keys[k] = true;
        for (let i = 0; i < secs * 60; i++) g.stepOnly(1 / 60);
        g.keys[k] = false;
      };
    });

    // 1) CHASSE-NEIGE : mur de maison (destructible) devant la voiture
    const plow = await page.evaluate(() => {
      const g = window.__game, v = g.vehicles.find((c) => c.kind === 'car' && !c.destroyed);
      // un mur extérieur de maison au rez-de-chaussée, posé sur un terrain assez plat
      const walls = g.structs.filter((c) => c.alive && c.kind === 'house' && !c.indestructible && c.house && c.maxY - c.minY > 2.5 && c.minY > 1 && Math.abs(c.minY - g.terrainH((c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2)) < 0.5);
      for (const w of walls) {
        const thinX = w.maxX - w.minX < 0.6, cx = (w.minX + w.maxX) / 2, cz = (w.minZ + w.maxZ) / 2;
        if (!thinX && w.maxZ - w.minZ > 0.6) continue;
        // côté extérieur : on recule de 9 m du mur, perpendiculairement
        for (const sgn of [1, -1]) {
          const sx = thinX ? cx + sgn * 9 : cx, sz = thinX ? cz : cz + sgn * 9;
          const h = g.terrainH(sx, sz); if (Math.abs(h - w.minY) > 0.6) continue;
          const path = g.near((sx + cx) / 2, (sz + cz) / 2, 4.5).filter((c) => c.maxY > h + 0.7 && c.minY < h + 1.6 && c.kind !== 'house');
          if (path.length) continue;
          const yaw = Math.atan2(sx - cx, sz - cz); // l'avant de la voiture est -z local
          const hp0 = w.hp;
          window.__drive(v, yaw, sx, sz, 16, 1.6);
          const b = v.blockedBy; return { blk: b && { kind: b.kind, ind: !!b.indestructible, prop: b.kind === 'prop', y: [+b.minY.toFixed(2), +b.maxY.toFixed(2)], sz: [+(b.maxX - b.minX).toFixed(2), +(b.maxZ - b.minZ).toFixed(2)], gy: +v.pos.y.toFixed(2), d: +Math.hypot((b.minX + b.maxX) / 2 - cx, (b.minZ + b.maxZ) / 2 - cz).toFixed(2), mat: b.mat }, found: true, alive: w.alive, hp0, carSpeed: +v.speed.toFixed(1), passed: Math.hypot(v.pos.x - sx, v.pos.z - sz) > 10, carHp: v.hp };
        }
      }
      return { found: false };
    });
    check('chasse-neige : un mur de maison trouvé pour le test', plow.found, plow);
    check('chasse-neige : le mur est rasé d\'un seul coup', plow.alive === false, plow);
    check('chasse-neige : la voiture continue sa route à travers le mur', plow.passed, plow);

    // 2) mur indestructible : la voiture s'arrête net
    const vault = await page.evaluate(() => {
      const g = window.__game, v = g.vehicles.find((c) => c.kind === 'car' && !c.destroyed);
      const walls = g.structs.filter((c) => c.alive && c.indestructible && c.maxY - c.minY > 3 && Math.max(c.maxX - c.minX, c.maxZ - c.minZ) > 5 && Math.min(c.maxX - c.minX, c.maxZ - c.minZ) < 1 && Math.abs(c.minY - g.terrainH((c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2)) < 0.6);
      for (const w of walls) {
        const thinX = w.maxX - w.minX < 1, cx = (w.minX + w.maxX) / 2, cz = (w.minZ + w.maxZ) / 2;
        for (const sgn of [1, -1]) {
          const sx = thinX ? cx + sgn * 8 : cx, sz = thinX ? cz : cz + sgn * 8, h = g.terrainH(sx, sz);
          if (Math.abs(h - w.minY) > 0.6) continue;
          if ([0.25, 0.5, 0.75, 1].some((f) => g.near(cx + (sx - cx) * f, cz + (sz - cz) * f, 2.8).some((c) => c !== w && c.maxY > h + 0.7 && c.minY < h + 1.6))) continue;
          window.__drive(v, Math.atan2(sx - cx, sz - cz), sx, sz, 16, 1.5);
          const d = thinX ? Math.abs(v.pos.x - cx) : Math.abs(v.pos.z - cz);
          const b = v.blockedBy; return { found: true, alive: w.alive, d: +d.toFixed(2), same: b === w, blk: b && { kind: b.kind, y: [+b.minY.toFixed(2), +b.maxY.toFixed(2)], gy: +v.pos.y.toFixed(2), sz: [+(b.maxX - b.minX).toFixed(2), +(b.maxZ - b.minZ).toFixed(2)] } };
        }
      }
      return { found: false };
    });
    check('mur indestructible : il tient et arrête la voiture', vault.found && vault.alive && vault.same && vault.d > 2 && vault.d < 4, vault);

    // 3) voiture en diagonale : on peut se coller à la carrosserie, plus de bord invisible
    const diag = await page.evaluate(() => {
      const g = window.__game, p = g.player, v = g.vehicles.find((c) => c.kind === 'car' && !c.destroyed);
      if (p.vehicle) g.exitVehicle(p);
      const x = 120, z = -40; v.speed = 0; v.yaw = Math.PI / 4; v.pos.set(x, g.terrainH(x, z), z);
      g.enterVehicle(p, v); g.stepOnly(1 / 60); g.exitVehicle(p); // une frame au volant recalcule le collider à sa place
      const col = g.near(x, z, 1).find((c) => c.ob);
      // coin de l'ancienne boîte alignée : à 2,6 m du centre en diagonale « vide »
      const tx = x + 2.1, tz = z + 2.2;
      p.pos.set(tx, g.terrainH(tx, tz) + 0.05, tz); p.vel.set(0, 0, 0); p.mode = 'ground'; p.grounded = true;
      const before = p.pos.clone(); for (let i = 0; i < 10; i++) g.stepOnly(1 / 60);
      const freeMove = Math.hypot(p.pos.x - before.x, p.pos.z - before.z);
      // contre la portière : la poussée remet le joueur à CH_R de la carrosserie
      const rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw), sx = x + rx * 1.3, sz = z + rz * 1.3;
      p.pos.set(sx, g.terrainH(sx, sz) + 0.05, sz); p.vel.set(0, 0, 0);
      for (let i = 0; i < 10; i++) g.stepOnly(1 / 60);
      const side = (p.pos.x - x) * rx + (p.pos.z - z) * rz;
      return { hasOB: !!col, inAABB: col && tx > col.minX && tx < col.maxX && tz > col.minZ && tz < col.maxZ, freeMove: +freeMove.toFixed(3), side: +side.toFixed(2) };
    });
    check('voiture en diagonale : collider orienté', diag.hasOB, diag);
    check('voiture en diagonale : pas de mur invisible dans le coin de l\'ancienne boîte', diag.inAABB && diag.freeMove < 0.05, diag);
    check('voiture en diagonale : la portière repousse à la bonne distance', diag.side > 1.45 && diag.side < 1.65, diag);

    // 4) tronc rond, rochers bombés
    const nature = await page.evaluate(() => {
      const g = window.__game, p = g.player, out = {};
      if (p.vehicle) g.exitVehicle(p);
      // marche réelle vers +x : caméra tournée vers +x, touche « avancer » enfoncée
      const walk = (x, z, secs) => {
        p.pos.set(x, g.terrainH(x, z) + 0.02, z); p.vel.set(0, 0, 0); p.mode = 'ground'; p.grounded = true;
        g.setCam(-Math.PI / 2, 0); const k = g.binds.forward; g.keys[k] = true;
        for (let i = 0; i < secs * 60; i++) g.stepOnly(1 / 60);
        g.keys[k] = false; for (let i = 0; i < 20; i++) g.stepOnly(1 / 60);
      };
      const trees = [];
      for (let k = 0; k < 400 && trees.length < 1; k++) {
        const x = (Math.random() - 0.5) * 700, z = (Math.random() - 0.5) * 700;
        for (const c of g.near(x, z, 30)) if (c.ell && !c.ell.dome && c.tree && c.tree.alive && g.near(c.ell.x, c.ell.z, 5).length === 1 && Math.abs(g.terrainH(c.ell.x - 3, c.ell.z) - g.terrainH(c.ell.x, c.ell.z)) < 0.4) { trees.push(c); break; }
      }
      if (trees[0]) {
        const e = trees[0].ell; walk(e.x - 4, e.z, 2);
        out.tree = { gap: +(Math.hypot(p.pos.x - e.x, p.pos.z - e.z) - e.rx).toFixed(3) };
      }
      const rocks = [];
      for (let k = 0; k < 600 && rocks.length < 40; k++) {
        const x = (Math.random() - 0.5) * 800, z = (Math.random() - 0.5) * 800;
        for (const c of g.near(x, z, 30)) if (c.ell && c.ell.dome && c.rock.alive && !rocks.includes(c) && g.near(c.ell.x, c.ell.z, c.ell.rx + 4).length === 1 && Math.abs(g.terrainH(c.ell.x - c.ell.rx - 2, c.ell.z) - c.ell.base) < 0.06 && Math.abs(g.terrainH(c.ell.x - c.ell.rx - 0.5, c.ell.z) - c.ell.base) < 0.06) rocks.push(c); // abord de niveau avec le pied du rocher (sinon la marche fait plus de 0,32 : on bute, voulu)
      }
      const small = rocks.find((c) => c.ell.rx < 1.0), big = rocks.find((c) => c.ell.rx > 2.0);
      if (small) { const e = small.ell; walk(e.x - e.rx - 2, e.z, 1.2); out.small = { over: p.pos.x > e.x - 0.2, y: +(p.pos.y - e.base).toFixed(2), at: [+e.x.toFixed(1), +e.z.toFixed(1), +e.rx.toFixed(2), +(e.ry || 0).toFixed(2)], px: +p.pos.x.toFixed(2) }; }
      if (big) { const e = big.ell; walk(e.x - e.rx - 2, e.z, 1.5); out.big = { stopped: p.pos.x < e.x - e.rx * 0.6, gap: +((e.x - p.pos.x) - e.rx).toFixed(2) }; }
      return out;
    });
    check('tronc rond : on s\'arrête à 42 cm de l\'écorce (rayon du perso)', nature.tree && Math.abs(nature.tree.gap - 0.42) < 0.08, nature.tree);
    check('petit rocher bombé : on l\'enjambe', !nature.small || nature.small.over, nature.small);
    check('gros rocher : il bloque', !nature.big || nature.big.stopped, nature.big);

    // 5) 20 s de partie : aucun personnage enfoncé dans un mur plein
    const stuck = await page.evaluate(() => {
      const g = window.__game;
      for (let i = 0; i < 20 * 60; i++) g.stepOnly(1 / 60);
      const bad = [];
      for (const c of g.chars) {
        if (!c.alive || c.mode !== 'ground' || c.mode === 'drive') continue;
        for (const k of g.near(c.pos.x, c.pos.z, 1)) {
          if (k.type !== 'box' || k.passable || k.maxY - k.minY < 1) continue;
          const inside = c.pos.x > k.minX + 0.12 && c.pos.x < k.maxX - 0.12 && c.pos.z > k.minZ + 0.12 && c.pos.z < k.maxZ - 0.12;
          if (inside && c.pos.y + 0.9 > k.minY && c.pos.y + 0.9 < k.maxY && !k.ob) bad.push({ name: c.name, kind: k.kind || (k.tree ? 'tree' : k.rock ? 'rock' : '?'), at: [+c.pos.x.toFixed(1), +c.pos.y.toFixed(1), +c.pos.z.toFixed(1)] });
        }
      }
      return { n: g.chars.length, bad };
    });
    check('aucun personnage enfoncé dans un mur après 20 s', stuck.bad.length === 0, stuck);
    check('aucune erreur JavaScript', errors.length === 0, errors);
    console.log(`\n${count} contrôles OK`);
  } catch (e) {
    console.error('FAIL |', e.message);
    process.exitCode = 1;
  } finally { await browser.close(); }
})();
