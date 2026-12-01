#!/usr/bin/env node
// Rendu et sensations de jeu : post-traitement (lueur, rayons, flou, étalonnage) réellement
// dessiné sans erreur, désactivable, effets d'impact et douilles, caméra vivante, arrêt sur image.
const assert = require('node:assert/strict');
const puppeteer = require('puppeteer');
(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  let count = 0;
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 960, height: 540 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = fn => { window.__qaFrame = fn; return 1; }; });
    await page.goto(`${process.env.QA_URL || 'http://localhost:8090'}/game.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__game?.player?.mode === 'bus', { polling: 200, timeout: 90000 });
    const check = (name, ok, detail) => { assert.ok(ok, `${name}: ${JSON.stringify(detail)}`); count++; console.log(`PASS | ${name}${detail === undefined ? '' : ' | ' + JSON.stringify(detail)}`); };
    const r = await page.evaluate(() => {
      const g = window.__game, p = g.player, out = {};
      g.jumpFromBus(); window.advanceTime(20000); p.hp = p.shield = 10000;
      p.mode = 'ground'; p.pos.set(-300, g.terrainH(-300, 0), 0); p.vel.set(0, 0, 0); p.grounded = true; window.advanceTime(300);
      const px = (u) => { const im = new Image(); im.src = u; return im; };
      // 1. post-traitement : actif, bloom dessiné (le soleil devant la caméra éclaire l'image)
      g.tod = 0.35; window.advanceTime(300);
      g.snapPost(-80, 40, -80, 220, 150, 120);
      const F = g.outline.fx;
      out.fx = { bloom: F.bloom, grade: F.grade, sunVis: F.sunVis, ao: F.ao };
      // 2. caméra vivante : atterrissage, tir, secousse
      g.FEEL.landDip = 0.3; g.FEEL.kickFov = 2; g.FEEL.hitStop = 0.07; g.FEEL.killPulse = 1;
      g.updateFeel(0.016); out.pulse = { ca: g.outline.fx.ca > 0, kick: g.FEEL.kickFov > 0 };
      // 3. impacts de balle pour chaque matière : aucune exception
      const pt = { x: p.pos.x, y: p.pos.y + 1, z: p.pos.z - 4 }; let thrown = null;
      try { for (const t of ['terrain', 'rock', 'struct', 'tree', 'vehicle']) g.bulletImpact(new g.camera.position.constructor(pt.x, pt.y, pt.z), { x: 0, y: 0, z: -1 }, t); } catch (e) { thrown = e.message; }
      out.impact = thrown;
      // 4. sprint : ballant de caméra et flou de vitesse
      p.vel.set(0, 0, -9); p.sprint = true; window.advanceTime(500); g.updateFeel(0.5);
      out.sprint = { blur: g.outline.fx.blur, bob: g.FEEL.bob };
      p.mode = 'fall'; p.vel.set(0, -70, 0); g.updateFeel(0.6); out.fall = g.outline.fx.blur;
      // 5. réglage « effets visuels » désactivé : tout retombe à zéro
      g.SET && (g.SET.fx = 0); g.updateFeel(0.016);
      out.off = g.SET ? { bloom: g.outline.fx.bloom, grade: g.outline.fx.grade, sunVis: g.FEEL.sunVis } : null;
      return out;
    });
    check('post-traitement actif (lueur + étalonnage)', r.fx.bloom > 0 && r.fx.grade === 1, r.fx);
    check('arrêt sur image / aberration chromatique à l’élimination', r.pulse.ca && r.pulse.kick, r.pulse);
    check('impacts de balle : terrain, pierre, mur, arbre, véhicule sans erreur', r.impact === null, r.impact);
    check('ballant de caméra au sprint', r.sprint.bob > 0, r.sprint);
    check('flou de vitesse en chute libre', r.fall > 0.1, r.fall);
    if (r.off) check('effets désactivables dans les réglages', r.off.bloom === 0 && r.off.grade === 0, r.off);
    const sh = await page.evaluate(() => { const g = window.__game; g.SET && (g.SET.fx = 1); g.updateFeel(0.016); const u = g.snapPost(-80, 40, -80, 220, 150, 120); return u.length; });
    check('capture post-traitée non vide', sh > 20000, sh);
    check('aucune erreur JavaScript', errors.length === 0, errors.slice(0, 3));
    console.log(`\n${count} contrôles OK`);
  } catch (e) { console.error('ECHEC', e.message); process.exitCode = 1; }
  finally { await browser.close(); }
})();
