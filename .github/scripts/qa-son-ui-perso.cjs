#!/usr/bin/env node
// Son, interface et personnages : moteur audio (variations, sons 3D, boucles, musiques par phase),
// carte d'élimination et séries, notifications de ramassage, bouclier brisé, danse de victoire,
// nouvelles tenues / planeurs / pioches / emotes, visages animés.
const assert = require('node:assert/strict');
const puppeteer = require('puppeteer');
(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  let count = 0;
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = (fn) => { window.__qaFrame = fn; return 1; }; });
    await page.goto(`${process.env.QA_URL || 'http://localhost:8090'}/game.html?lowq`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__game?.player?.mode === 'bus', { polling: 200, timeout: 90000 });
    const check = (name, ok, detail) => { assert.ok(ok, `${name}: ${JSON.stringify(detail)}`); count++; console.log(`PASS | ${name}${detail === undefined ? '' : ' | ' + JSON.stringify(detail)}`); };

    // ---------- SON ----------
    const a = await page.evaluate(async () => {
      const A = await import('./js/audio.js');
      A.initAudio(); const out = { thrown: null };
      try {
        for (const n of ['ar', 'shotgun', 'whiz', 'shieldbreak', 'heart', 'casing', 'uihover', 'uiclick', 'streak', 'xp', 'rare', 'tick', 'stormclose', 'step_grass'])
          A.sfx(n, 0.5, 0.2, { lp: 2500, rev: 0.4 });
        A.setWind(0.8); A.setOcean(0.6);
        out.songs = [];
        for (const s of ['lobby', 'bus', 'drop', 'final', 'victory', 'defeat']) { A.playMusic(s); out.songs.push(A.audioInfo().music); }
        out.info = A.audioInfo(); A.stopMusic(0.5); out.after = A.audioInfo().music;
      } catch (e) { out.thrown = e.message; }
      return out;
    });
    check('son : tous les nouveaux effets se jouent (filtre de distance + écho) sans erreur', a.thrown === null, a.thrown);
    check('son : une musique par phase (salon, hélico, saut, fin, victoire, défaite)', a.songs.join() === 'lobby,bus,drop,final,victory,defeat', a.songs);
    check('son : boucles de vent et de mer pilotées', a.info.wind > 0.7 && a.info.ocean > 0.5, a.info);
    check('son : arrêt de la musique en fondu', a.after === null, a.after);

    const g = await page.evaluate(() => {
      const G = window.__game, p = G.player, out = {};
      G.jumpFromBus(); window.advanceTime(20000); p.hp = p.shield = 10000;
      p.mode = 'ground'; p.pos.set(-300, G.terrainH(-300, 0), 0); p.vel.set(0, 0, 0); window.advanceTime(300);
      // balle ennemie qui frôle la tête
      G.SND.whizT = 0;
      G.bulletWhiz(p.pos.clone().add({ x: -30, y: 1.6, z: 1.2 }), p.pos.clone().add({ x: 30, y: 1.6, z: 1.2 }));
      out.whiz = G.SND.whizT > 0;
      G.SND.whizT = 0;
      G.bulletWhiz(p.pos.clone().add({ x: -30, y: 1.6, z: 20 }), p.pos.clone().add({ x: 30, y: 1.6, z: 20 }));
      out.noWhiz = G.SND.whizT === 0;
      // ---------- INTERFACE ----------
      const bots = G.bots.filter((x) => x.alive).slice(0, 2);
      bots[0].shield = 0; G.damage(bots[0], 500, p, true, 'Fusil d’assaut');
      const ec = document.getElementById('elimCard');
      out.card = { on: ec.classList.contains('on'), name: ec.textContent.includes(bots[0].name), head: ec.classList.contains('head') };
      bots[1].shield = 0; G.damage(bots[1], 500, p, false, 'Fusil à pompe');
      const st = document.getElementById('medal');
      out.streak = { on: st.classList.contains('on'), txt: st.textContent };
      G.pickToast({ kind: 'weapon', id: 'sniper', rarity: 4, mag: 1 });
      const t = document.querySelector('#pickToasts .ptoast');
      out.toast = t ? { txt: t.textContent, hi: t.classList.contains('hi') } : null;
      p.shield = 10; G.damage(p, 20, bots[0], false, 'Fusil');
      out.sbreak = document.getElementById('shieldBreak').classList.contains('on');
      // ---------- PERSONNAGES ----------
      // visage : grimace quand on est touché
      window.advanceTime(50);
      let F = null; p.parts.head.traverse((o) => { if (!F && o.userData.face) F = o.userData.face; }); if (!F && p.mesh) p.mesh.traverse((o) => { if (!F && o.userData.face) F = o.userData.face; });
      out.face = F ? { lids: F.lids.length, brows: F.brows.length, squint: F.lids.some((l) => l.visible), browMoved: Math.abs(F.brows[0].position.y - F.brows[0].userData.base.y) > 0.0005 } : null;
      // victoire : la danse démarre face à la caméra
      p.hp = 100; G.win();
      return out;
    });
    check('son 3D : sifflement d’une balle qui frôle la tête, rien si elle passe loin', g.whiz && g.noWhiz, { whiz: g.whiz, noWhiz: g.noWhiz });
    check('interface : carte d’élimination (nom, tir à la tête)', g.card.on && g.card.name && g.card.head, g.card);
    check('interface : série « DOUBLÉ » en ruban', g.streak.on && /DOUBL/.test(g.streak.txt), g.streak);
    check('interface : notification de ramassage avec rareté', g.toast && /Légendaire/i.test(g.toast.txt) && g.toast.hi, g.toast);
    check('interface : bouclier brisé signalé', g.sbreak, g.sbreak);
    check('personnage : visage animé (paupières, sourcils) et grimace quand on est touché', g.face && g.face.lids === 2 && g.face.brows === 2 && g.face.squint && g.face.browMoved, g.face);
    await new Promise((r) => setTimeout(r, 1600));
    const v = await page.evaluate(() => { const G = window.__game, p = G.player; window.advanceTime(100); return { emote: p.emoting && p.emoting.id, win: document.getElementById('endscreen').classList.contains('win') }; });
    check('victoire : écran TOP 1 et danse de l’emote équipée', v.win && !!v.emote, v);

    // catalogue : chaque nouveauté se construit sans erreur
    const c = await page.evaluate(async () => {
      const C = await import('./js/cosmetics.js');
      const out = { missing: [], thrown: null, spin: false, emotes: {} };
      try {
        for (const k of C.NEW_ITEMS) { const [cat, id] = k.split(':'); const tab = { skin: C.SKINS, glider: C.GLIDERS, pickaxe: C.PICKAXES, emote: C.EMOTES }[cat]; if (!tab || !tab[id]) out.missing.push(k); }
        for (const id of ['pilote', 'chef', 'viking', 'pecheur', 'dj', 'braise']) { const m = C.makeCharMesh({ ...C.DEFAULT_LOADOUT, skin: id }); if (!m.head.children.length) out.missing.push('mesh:' + id); }
        for (const id of ['ancre', 'spatule']) if (C.makePickaxe(id).children.length < 4) out.missing.push('pick:' + id);
        out.spin = !!C.makeParachute('rotor').userData.spin;
        for (const id of ['nuit', 'cerf']) if (C.makeParachute(id).children.length < 8) out.missing.push('glider:' + id);
        const m = C.makeCharMesh(C.DEFAULT_LOADOUT);
        for (const id of ['helice', 'vague', 'zen']) out.emotes[id] = +C.poseEmote(m, id, 0.7).toFixed(2);
      } catch (e) { out.thrown = e.message; }
      return out;
    });
    check('personnages : 6 tenues, 2 pioches, 3 planeurs et 3 emotes construits', c.thrown === null && c.missing.length === 0, c);
    check('planeur Rotor Pliant : pales animables', c.spin, c.spin);
    check('emote Lévitation Zen : le personnage flotte', c.emotes.zen > 0.2, c.emotes);
    check('aucune erreur JavaScript', errors.length === 0, errors.slice(0, 3));
    console.log(`\n${count} contrôles OK`);
  } catch (e) { console.error('ECHEC', e.message); process.exitCode = 1; } finally { await browser.close(); }
})();
