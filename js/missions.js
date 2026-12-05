// MISSIONS DE PARTIE : trois objectifs toujours visibles pendant la partie.
// Chaque mission appartient à une « chaîne » (éliminations, coffres, dégâts…)
// et monte en PALIERS : dès qu'un palier est rempli, la mission suivante de la
// même chaîne, plus exigeante, prend sa place. Chaque réussite donne de l'XP
// (de plus en plus), une bannière, un son et un éclat de particules.
// Rien n'est stocké ici : la progression se lit dans les compteurs du jeu.

const CHAINS = {
  elim:    { ico: '✦', txt: (n) => `Élimine ${n} adversaire${n > 1 ? 's' : ''}`, tiers: [1, 3, 6, 10], xp: [150, 300, 500, 800], val: (G) => G.player.kills || 0 },
  chest:   { ico: '▣', txt: (n) => `Ouvre ${n} coffre${n > 1 ? 's' : ''}`, tiers: [2, 5, 9, 14], xp: [100, 200, 320, 480], val: (G) => G.stats.chests || 0 },
  dmg:     { ico: '✹', txt: (n) => `Inflige ${n} dégâts`, tiers: [150, 500, 1200, 2500], xp: [100, 220, 400, 650], val: (G) => Math.floor(G.stats.damage || 0) },
  storm:   { ico: '◎', txt: (n) => `Survis à ${n} tempête${n > 1 ? 's' : ''}`, tiers: [1, 3, 5, 7], xp: [120, 260, 450, 700], val: (G) => Math.max(0, G.storm.phase) },
  build:   { ico: '▲', txt: (n) => `Construis ${n} éléments`, tiers: [8, 25, 60], xp: [80, 180, 320], val: (G) => G.stats.builds || 0 },
  harvest: { ico: '⛏', txt: (n) => `Récolte ${n} matériaux`, tiers: [100, 300, 700], xp: [80, 180, 320], val: (G) => Math.floor(G.stats.harvested || 0) },
  head:    { ico: '◉', txt: (n) => `${n} tir${n > 1 ? 's' : ''} à la tête`, tiers: [2, 6, 15], xp: [120, 260, 450], val: (G) => G.stats.headshots || 0 },
  top:     { ico: '♛', txt: (n) => n === 1 ? 'Remporte la partie' : `Atteins le top ${n}`, tiers: null, xp: [120, 250, 450, 900], val: (G) => G.aliveCount(), lower: true },
};

export function createMissions(G) {
  const $ = (id) => document.getElementById(id);
  const root = $('missions');
  const slots = [];
  let done = 0, acc = 0;

  // paliers du « top N » adaptés au nombre de joueurs de la partie
  const topTiers = () => { const N = G.aliveCount(); return [Math.max(10, Math.round(N / 2)), 10, 5, 1].filter((n, i, a) => n < N && a.indexOf(n) === i); };
  const tiersOf = (key) => key === 'top' ? (slots.topT || (slots.topT = topTiers())) : CHAINS[key].tiers;

  function render(s) {
    const C = CHAINS[s.key], goal = tiersOf(s.key)[s.tier];
    const cur = C.lower ? (s.ok ? goal : G.aliveCount()) : Math.min(goal, s.v);
    const k = C.lower ? (s.ok ? 1 : 0) : Math.min(1, s.v / goal);
    s.el.querySelector('.msn-t').textContent = C.txt(goal);
    s.el.querySelector('.msn-n').textContent = C.lower ? (s.ok ? '✔' : `${cur}`) : `${cur}/${goal}`;
    s.el.querySelector('.msn-bar u').style.width = (k * 100).toFixed(1) + '%';
    s.el.querySelector('.msn-ico').textContent = C.ico;
    s.el.querySelector('.msn-lv').textContent = ['I', 'II', 'III', 'IV', 'V'][s.tier] || '';
  }
  function newSlot(key, i) {
    const el = document.createElement('div'); el.className = 'msn';
    el.innerHTML = '<span class="msn-ico"></span><span class="msn-t"></span><span class="msn-lv"></span><span class="msn-n"></span><i class="msn-bar"><u></u></i>';
    const s = { key, tier: 0, v: 0, ok: false, el, wait: 0 };
    root.appendChild(el); slots[i] = s;
    // un palier déjà dépassé (ex. coffres ouverts avant l'affichage) est validé à la suite
    render(s); el.classList.add('in'); setTimeout(() => el.classList.remove('in'), 600);
    return s;
  }
  function pickChain(exclude) {
    const pool = Object.keys(CHAINS).filter((k) => !exclude.includes(k) && (k !== 'top' || tiersOf('top').length));
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }
  function complete(s) {
    const C = CHAINS[s.key], xp = Math.round(C.xp[Math.min(s.tier, C.xp.length - 1)] * (G.xpK ? G.xpK() : 1));
    s.ok = true; done++; render(s);
    s.el.classList.add('ok');
    G.addXP('Mission', xp);
    G.sfx('mission', 0.75);
    G.missionFX(xp);
    const head = root.querySelector('.mh-n'); if (head) head.textContent = done;
    G.banner('MISSION RÉUSSIE', `${C.txt(tiersOf(s.key)[s.tier])} · +${xp} XP`);
    s.wait = 2.2; // le temps de lire, puis palier suivant
  }
  function advance(i) {
    const s = slots[i], tiers = tiersOf(s.key);
    if (s.tier + 1 < tiers.length) { // palier suivant de la même chaîne
      s.tier++; s.ok = false; s.el.classList.remove('ok'); s.el.classList.add('up');
      setTimeout(() => s.el.classList.remove('up'), 700); render(s); return;
    }
    // chaîne terminée : une nouvelle chaîne prend la place
    const key = pickChain(slots.map((x) => x.key));
    s.el.remove();
    if (key) { const n = newSlot(key, i); root.insertBefore(n.el, root.children[i + 1] || null); } else slots[i] = { dead: true, key: s.key };
  }

  return {
    start() {
      root.innerHTML = '<div class="mh"><b>MISSIONS</b><span class="mh-s">★ <span class="mh-n">0</span></span></div>';
      slots.length = 0; slots.topT = null; done = 0;
      // toujours une mission de combat, puis deux chaînes au hasard
      const keys = ['elim']; while (keys.length < 3) { const k = pickChain(keys); if (!k) break; keys.push(k); }
      keys.forEach((k, i) => newSlot(k, i));
      root.classList.add('on');
    },
    update(dt) {
      if (!root.classList.contains('on')) return;
      acc += dt; if (acc < 0.2) return; const step = acc; acc = 0;
      const p = G.player; if (!p) return;
      if (!p.alive) { root.classList.add('dim'); return; }
      for (let i = 0; i < slots.length; i++) {
        const s = slots[i]; if (!s || s.dead) continue;
        if (s.ok) { s.wait -= step; if (s.wait <= 0) advance(i); continue; }
        const C = CHAINS[s.key], goal = tiersOf(s.key)[s.tier], v = C.val(G);
        if (v !== s.v) { s.v = v; render(s); s.el.classList.remove('tick'); void s.el.offsetWidth; s.el.classList.add('tick'); }
        if (C.lower ? v <= goal : v >= goal) complete(s);
      }
    },
    stop() { root.classList.remove('on'); },
    get done() { return done; },
  };
}
