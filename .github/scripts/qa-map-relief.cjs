#!/usr/bin/env node
// Relief de la carte : côte découpée, collines, massif enneigé, rivière (lac → cascade → estuaire),
// grotte cachée derrière la cascade, circuit dans le désert, îlots au large.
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

    // 1) relief statique
    const st = await page.evaluate(() => {
      const g = window.__game, R = g.relief, H = g.terrainH, RV = R.RIVER, F = R.FALLS;
      let maxH = 0; for (let x = -250; x <= 75; x += 4) for (let z = -400; z <= -175; z += 4) maxH = Math.max(maxH, H(x, z));
      let hills = 0; for (let x = -475; x <= 475; x += 10) for (let z = -475; z <= 475; z += 10) if (H(x, z) > 10) hills++;
      // rivière : surface au-dessus du lit tout du long, ne remonte jamais vers l'aval
      let bad = 0, up = 0, n = RV.x.length;
      for (let i = 0; i < n; i++) { if (H(RV.x[i], RV.z[i]) > RV.surf[i] - 0.6) bad++; if (i && RV.surf[i] > RV.surf[i - 1] + 1e-6) up++; }
      const mouth = RV.surf[n - 1];
      // POI : tous à terre
      const wet = g.POIS.filter((p) => !p.noFlat && !p.spy && H(p.x, p.z) < 1).map((p) => p.name);
      // îlots : terres émergées au-delà de la côte principale
      let islet = 0; for (let a = 0; a < 6.283; a += 0.02) for (let r = 505; r < 590; r += 3) { const x = Math.cos(a) * r, z = Math.sin(a) * r; if (H(x, z) > 1.5) { islet++; break; } }
      return { maxH: +maxH.toFixed(1), hills, n, bad, up, mouth: +mouth.toFixed(2), drop: +F.drop.toFixed(1), wet, islet };
    });
    check('massif montagneux (sommet > 45 m)', st.maxH > 45, st.maxH);
    check('collines un peu partout (> 10 m)', st.hills > 120, st.hills);
    check('rivière : eau au-dessus du lit sur tout le cours', st.n > 60 && st.bad === 0, { n: st.n, bad: st.bad });
    check('rivière : descend toujours vers la mer et s\'y jette', st.up === 0 && st.mouth < 0.6, { up: st.up, mouth: st.mouth });
    check('cascade de plus de 12 m', st.drop > 12, st.drop);
    check('tous les villages sont à terre', st.wet.length === 0, st.wet);
    check('îlots au large', st.islet >= 3, st.islet);

    // 2) grotte derrière la cascade : fermée, accessible, coffre et arme légendaire
    const cv = await page.evaluate(() => {
      const g = window.__game, R = g.relief, C = R.CAVE, F = R.FALLS, cave = R.fallsCave;
      const cx = C.room.x, cz = C.room.z;
      const roof = g.colsRaw(cx, cz, 1).filter((c) => c.minX <= cx && c.maxX >= cx && c.minZ <= cz && c.maxZ >= cz && c.minY > C.floor + 2.5);
      const chest = g.chests.find((c) => c.fallsCave);
      const legend = cave.loot && cave.loot.item && cave.loot.item.rarity >= 4;
      // la cascade masque l'entrée : l'entrée est juste derrière la nappe d'eau
      const behind = R.caveAt(C.path[0].x, F.z - 1).sd < 0 && Math.abs(C.path[0].x - F.x) < 4;
      return { floor: +C.floor.toFixed(2), colliders: cave.colliders, roof: roof.length, chest: !!chest, legend: !!legend, behind, mesh: !!cave.mesh };
    });
    check('grotte : salle couverte (plafond solide)', cv.colliders > 20 && cv.roof > 0 && cv.mesh, cv);
    check('grotte : entrée cachée derrière la cascade', cv.behind, cv);
    check('grotte : coffre et arme légendaire', cv.chest && cv.legend, cv);

    // 3) on peut marcher dans la grotte jusqu'au fond (au sec), et le courant entraîne le nageur
    const walk = await page.evaluate(() => {
      const g = window.__game, p = g.player, R = g.relief, C = R.CAVE, F = R.FALLS;
      g.jumpFromBus(); window.advanceTime(1500); p.hp = p.shield = 10000; g.setDisguise(true);
      const P0 = C.path[0]; p.mode = 'ground'; p.pos.set(P0.x, R.caveAt(P0.x, P0.z + 2.5).floor + 0.3, P0.z + 2.5); p.vel.set(0, 0, 0); p.grounded = true;
      window.advanceTime(600);
      // on suit le boyau sinueux point par point jusqu'au centre de la salle
      for (const t of [...C.path, C.room]) for (let i = 0; i < 200; i++) {
        const dx = t.x - p.pos.x, dz = t.z - p.pos.z, d = Math.hypot(dx, dz); if (d < 0.6) break;
        p.pos.x += dx / d * 0.08; p.pos.z += dz / d * 0.08; window.advanceTime(17);
      }
      const fl = R.caveAt(p.pos.x, p.pos.z);
      const inside = { x: +p.pos.x.toFixed(1), y: +p.pos.y.toFixed(2), z: +p.pos.z.toFixed(1), dry: !p.inWater, room: Math.hypot(p.pos.x - C.room.x, p.pos.z - C.room.z) < 2, floorOk: !!fl && fl.sd < 0 && Math.abs(p.pos.y - fl.floor) < 0.8 };
      // courant : un nageur posé au milieu de la rivière dérive vers l'aval
      const RV = R.RIVER, i = Math.floor(RV.x.length * 0.55), x0 = RV.x[i], z0 = RV.z[i];
      p.pos.set(x0, RV.surf[i] - 0.9, z0); p.vel.set(0, 0, 0); p.grounded = false;
      window.advanceTime(2500);
      const rv = R.riverNear(p.pos.x, p.pos.z, 0.5);
      const drift = (p.pos.x - x0) * RV.tx[i] + (p.pos.z - z0) * RV.tz[i];
      return { inside, swim: p.inWater, drift: +drift.toFixed(2), onRiver: !!rv };
    });
    check('grotte : on marche à pied sec jusqu\'au fond', walk.inside.dry && walk.inside.floorOk && walk.inside.room, walk.inside);
    check('rivière : on y nage et le courant entraîne vers l\'aval', walk.swim && walk.drift > 1.5 && walk.onRiver, walk);

    // 3b) falaises : la paroi de la cascade (hors de l'entrée) est infranchissable, on glisse au pied
    const cl = await page.evaluate(() => {
      const g = window.__game, p = g.player, F = g.relief.FALLS, H = g.terrainH;
      let best = null;
      // pied de la paroi, à l'écart de l'entrée de la grotte : sol bas, falaise 2 m devant (vers -z)
      for (let dx = 7; dx <= 14 && !best; dx += 0.5) for (let dz = 8; dz >= -2; dz -= 0.25) {
        const x = F.x + dx, z = F.z + dz;
        if (H(x, z) < F.floor + 1.5 && H(x, z - 2) > H(x, z) + 6) { best = { x, z }; break; }
      }
      if (!best) return { found: false };
      const h0 = H(best.x, best.z);
      p.mode = 'ground'; p.pos.set(best.x, h0 + 0.05, best.z); p.vel.set(0, 0, 0); p.grounded = true;
      g.setCam(0, 0); g.keys.KeyW = true; let maxY = p.pos.y;
      for (let i = 0; i < 40; i++) { window.advanceTime(100); if (i % 6 === 0) g.keys.Space = !g.keys.Space; maxY = Math.max(maxY, p.pos.y); }
      g.keys.KeyW = false; g.keys.Space = false;
      // vasque de la grotte : eau présente au-dessus du fond
      const C = g.relief.CAVE, pc = g.relief.caveAt(C.pool.x, C.pool.z);
      return { found: true, climb: +(maxY - h0).toFixed(2), z: +p.pos.z.toFixed(1), pool: pc && pc.water ? +(pc.water - pc.floor).toFixed(2) : 0 };
    });
    check('falaise : on ne gravit pas une paroi trop raide (même en sautant)', cl.found && cl.climb < 2.6, cl);
    check('grotte : vasque remplie d\'eau', cl.pool > 0.4, cl);

    // 3c) montagnes : les flancs (massif du nord, montagne de La Grotte) ne se gravissent pas
    const mt = await page.evaluate(() => {
      const g = window.__game, p = g.player, R = g.relief, H = g.terrainH, out = [];
      const tryClimb = (cx, cz) => {
        // pied du flanc : on part de loin et on marche vers le centre de la montagne
        for (let r = 140; r > 20; r -= 2) for (let a = 0; a < 6.28; a += 0.35) {
          const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, h = H(x, z);
          if (h < 4 || h > 12 || g.POIS.some((q) => Math.hypot(x - q.x, z - q.z) < q.r * 1.7)) continue;
          const x2 = x - Math.cos(a) * 25, z2 = z - Math.sin(a) * 25;
          if (R.mountainW(x2, z2, H(x2, z2)) < 0.8 || H(x2, z2) < h + 12) continue;
          p.mode = 'ground'; p.pos.set(x, h + 0.05, z); p.vel.set(0, 0, 0); p.grounded = true;
          const yaw = Math.atan2(Math.cos(a), Math.sin(a)); g.setCam(yaw, 0); g.keys.KeyW = true; let maxY = p.pos.y;
          for (let i = 0; i < 60; i++) { window.advanceTime(100); if (i % 6 === 0) g.keys.Space = !g.keys.Space; maxY = Math.max(maxY, p.pos.y); }
          g.keys.KeyW = false; g.keys.Space = false;
          const top = H(x2, z2);
          return { start: +h.toFixed(1), top: +top.toFixed(1), reached: +maxY.toFixed(1), blocked: maxY < top - 4 };
        }
        return null;
      };
      out.push(tryClimb(R.FALLS.x + 6, -268), tryClimb(269, 165));
      return out;
    });
    check('montagnes : flancs infranchissables (massif, montagne de La Grotte)', mt.every((m) => m && m.blocked), mt);

    // 3d) rampe d'accès : depuis la plaine on monte à pied jusqu'au grand plateau vert du massif
    const rp = await page.evaluate(() => {
      const g = window.__game, p = g.player, R = g.relief.MASSIF_RAMP, H = g.terrainH;
      const sx = R.bx + (R.bx - R.ax) * 0.1, sz = R.bz + (R.bz - R.az) * 0.1, h0 = H(sx, sz);
      p.mode = 'ground'; p.pos.set(sx, h0 + 0.05, sz); p.vel.set(0, 0, 0); p.grounded = true;
      const tx = R.ax - 18, tz = R.az - 6; g.keys.KeyW = true; let maxY = p.pos.y;
      for (let i = 0; i < 320; i++) {
        g.setCam(Math.atan2(-(tx - p.pos.x), -(tz - p.pos.z)), 0); window.advanceTime(100); maxY = Math.max(maxY, p.pos.y);
        if (Math.hypot(tx - p.pos.x, tz - p.pos.z) < 3) break;
      }
      g.keys.KeyW = false;
      // plateau : surface marchable (pente douce) au-dessus de 22 m autour du sommet de la rampe
      let flat = 0;
      for (let x = R.ax - 60; x <= R.ax + 30; x += 3) for (let z = R.az - 40; z <= R.az + 30; z += 3) {
        const h = H(x, z); if (h < 22) continue;
        const sl = Math.max(Math.abs(H(x + 1, z) - H(x - 1, z)), Math.abs(H(x, z + 1) - H(x, z - 1))) / 2;
        if (sl < g.relief.slopeLimit(x, z, h)) flat++;
      }
      return { start: +h0.toFixed(1), reached: +maxY.toFixed(1), end: +p.pos.y.toFixed(1), flat };
    });
    check('massif : une rampe douce monte de la plaine jusqu\'au plateau', rp.start < 14 && rp.end > 24, rp);
    check('massif : grand plateau vert marchable au sommet', rp.flat > 250, rp);

    // 4) circuit : piste plate, voitures sur la grille, chrono au tour
    const ck = await page.evaluate(() => {
      const g = window.__game, C = g.relief.circuit, P = g.POIS.find((q) => q.key === 'circuit');
      let dev = 0; for (let i = 0; i < 80; i++) for (const o of [-4, 0, 4]) { const q = C.at(i / 80, o); dev = Math.max(dev, Math.abs(g.terrainH(q.x, q.z) - P.h)); }
      const cars = g.vehicles.filter((v) => Math.hypot(v.pos.x - P.x, v.pos.z - P.z) < P.r).length;
      const desert = g.POIS.find((q) => q.key === 'circuit');
      const pr = [0.05, 0.3, 0.55, 0.8].every((u) => { const q = C.at(u, 3); return g.relief.circuitProgress(q.x, q.z).onTrack; }) && !g.relief.circuitProgress(P.x, P.z).onTrack;
      return { dev: +dev.toFixed(2), cars, landmark: !!desert.landmark, pr };
    });
    check('circuit : piste plane', ck.dev < 0.35, ck.dev);
    check('circuit : voitures sur la grille de départ', ck.cars >= 3, ck.cars);
    check('circuit : la piste est reconnue pour le chrono (pas le centre)', ck.pr, ck.pr);

    check('aucune erreur JavaScript', errors.length === 0, errors);
    console.log(`\n${count} contrôles OK`);
  } catch (e) {
    console.error('FAIL |', e.message);
    process.exitCode = 1;
  } finally { await browser.close(); }
})();
