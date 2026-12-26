(function () {
  'use strict';
  const R = window.SquishRules, sfx = window.Sfx;
  const COL = { 1: '#ff5d6c', 2: '#ffc22e', 3: '#3fb4ff', 4: '#7ddb4f', 5: '#c58bff' };
  const DARK = { 1: '#8f1626', 2: '#7a5200', 3: '#0a4a7d', 4: '#28640c', 5: '#552092' };
  const G = { state: null, shown: [], age: [], aim: -1, hint: -1, cur: 0, keys: false, L: null, time: 0 };

  function reset(state) { G.state = state; G.shown = state.cells.slice(); G.age = state.cells.map(() => 9); G.aim = G.hint = -1; }
  function layout(W, H) {
    const s = G.state, top = 74, T = Math.min((W - 28) / s.w, (H - top - 10) / s.h, 84);
    G.L = { T, x: (W - T * s.w) / 2, y: top + (H - top - T * s.h) / 2 };
  }
  function hit(x, y) {
    const { T, x: ox, y: oy } = G.L, c = Math.floor((x - ox) / T), r = Math.floor((y - oy) / T);
    return c < 0 || r < 0 || c >= G.state.w || r >= G.state.h ? -1 : r * G.state.w + c;
  }
  const mid = (i) => [G.L.x + (i % G.state.w + 0.5) * G.L.T, G.L.y + (Math.floor(i / G.state.w) + 0.5) * G.L.T];
  const set = (i, c) => { G.shown[i] = c; G.age[i] = 0; };

  function place(i) {
    if (i < 0) return;
    const before = G.state, r = R.play(before, i);
    if (!r.ok) return sfx.deny();
    Kit.remember(before); Kit.clearTip();
    const c = before.queue[0];
    G.state = r.state; G.hint = -1;
    set(i, c); sfx.select();
    let t = 0.16;
    r.waves.forEach((wave, n) => {
      Kit.after(t, () => { wave.forEach((q) => set(q, c)); sfx.pop(n + 1); });
      t += 0.24;
    });
    if (r.popped.length) {
      t += 0.1;
      Kit.after(t, () => {
        let x = 0, y = 0;
        r.popped.forEach((q) => { const m = mid(q); x += m[0]; y += m[1]; Kit.burst(m[0], m[1], COL[c], G.L.T * 0.13); G.shown[q] = 0; });
        r.stones.forEach((q) => { Kit.burst(...mid(q), '#b9c4c2', G.L.T * 0.13); G.shown[q] = 0; });
        const n = r.popped.length;
        Kit.float(before.mode === 'level' ? n + ' popped!' : '+' + r.points, x / n, y / n, DARK[c], Math.min(48, 20 + n * 2));
        sfx.pop(Math.min(8, n - 3)); if (n >= 9) sfx.combo(3);
      });
      t += 0.2;
    }
    if (r.newStone >= 0) { Kit.after(t, () => { set(r.newStone, R.STONE); sfx.drop(); }); t += 0.15; }
    Kit.after(t, () => {
      Kit.refresh();
      if (r.state.status !== 'play') Kit.end(r.state.status === 'won', r.state.score);
    });
  }

  // Each colour has its own body shape and face, so colour is never the only clue.
  function jelly(c, x, y, r, col, squash) {
    c.save(); c.translate(x, y); c.scale(1 + squash, 1 - squash);
    if (col === R.STONE) {
      c.fillStyle = '#8b9896'; c.beginPath();
      [[-.8, .3], [-.55, -.6], [.1, -.85], [.75, -.4], [.85, .4], [.3, .8], [-.45, .78]].forEach(([a, b], i) => (i ? c.lineTo(a * r, b * r) : c.moveTo(a * r, b * r)));
      c.fill(); c.strokeStyle = '#5d6967'; c.lineWidth = r * 0.1; c.beginPath(); c.moveTo(-r * .3, -r * .3); c.lineTo(0, 0); c.lineTo(-r * .1, r * .4); c.stroke();
      c.restore(); return;
    }
    c.fillStyle = COL[col]; c.beginPath();
    if (col === 1) c.arc(0, 0, r * 0.92, 0, 7);
    if (col === 2) c.roundRect(-r * .84, -r * .84, r * 1.68, r * 1.68, r * 0.36);
    if (col === 3) { c.moveTo(0, -r); c.bezierCurveTo(r * .5, -r * .5, r * .95, 0, r * .85, r * .45); c.bezierCurveTo(r * .7, r * 1.05, -r * .7, r * 1.05, -r * .85, r * .45); c.bezierCurveTo(-r * .95, 0, -r * .5, -r * .5, 0, -r); }
    if (col === 4) for (let a = 0; a <= 48; a++) { const t = a / 48 * Math.PI * 2, q = r * (0.86 + 0.12 * Math.cos(t * 6)); c.lineTo(Math.cos(t) * q, Math.sin(t) * q); }
    if (col === 5) { c.moveTo(-r * .85, r * .8); c.lineTo(-r * .85, -r * .1); c.arc(0, -r * .1, r * .85, Math.PI, 0); c.lineTo(r * .85, r * .8); c.lineTo(r * .42, r * .55); c.lineTo(0, r * .85); c.lineTo(-r * .42, r * .55); c.closePath(); }
    c.fill();
    c.fillStyle = 'rgba(255, 255, 255, .45)'; c.beginPath(); c.ellipse(-r * .36, -r * .42, r * .2, r * .11, -.6, 0, 7); c.fill();
    c.fillStyle = c.strokeStyle = DARK[col]; c.lineWidth = r * 0.1; c.lineCap = 'round';
    const ey = r * 0.02;
    [-1, 1].forEach((d) => { c.beginPath(); c.arc(d * r * 0.3, ey, r * 0.11, 0, 7); c.fill(); });
    c.beginPath();
    if (col === 2) { c.moveTo(-r * .16, r * .34); c.lineTo(r * .16, r * .34); }
    else if (col === 4 || col === 5) c.arc(0, r * .34, r * .09, 0, 7);
    else c.arc(0, r * .2, r * .2, 0.3, Math.PI - 0.3);
    c.stroke();
    c.restore();
  }

  // The menu shows one move on a loop: a red drops in, the trapped jellies turn, and all five pop.
  function art(c, W, H, t) {
    const T = t % 4.2, x0 = W / 2 - 104;
    [1, 2, 3, 5, 1].forEach((col, i) => {
      const x = x0 + i * 52, turn = 1.3 + i * 0.12, pop = 2.7 + i * 0.05;
      let y = H / 2, r = 25, squash = Math.sin(t * 3 + i) * 0.03;
      if (!i && T < 0.9) y -= Math.max(0, 0.9 - T) ** 2 * 90;
      if (!i && T >= 0.9 && T < 1.5) squash = Math.sin((T - 0.9) * 24) * 0.22 * (1 - (T - 0.9) / 0.6);
      if (i && i < 4 && T > turn) { col = 1; if (T < turn + 0.6) squash = Math.sin((T - turn) * 24) * 0.22 * (1 - (T - turn) / 0.6); }
      if (T > pop) r *= Math.max(0, 1 + (T - pop) * 2 - (T - pop) ** 2 * 30);
      if (T > 3.6 && i) r = 25 * (T - 3.6) / 0.6;
      if (r > 1) jelly(c, x, y, r, T > 3.6 ? [1, 2, 3, 5, 1][i] : col, squash);
    });
  }

  G.jelly = jelly;
  window.Game = G;
  Kit.run({
    id: 'squish', title: 'Squish', tagline: 'Trap jellies. Turn them. Pop the lot.', extra: 'Endless', levels: window.LEVELS,
    boardLabel: 'Squish board. Arrow keys move, Enter places a jelly.',
    confetti: Object.values(COL), overText: 'Board full!', lostText: 'You ran out of jellies before the board was empty.',
    extraTip: 'Pop jellies to make room. Grey stones keep falling, faster and faster. A full board ends the game.',
    tips: {
      1: 'Tap an empty space to drop the jelly. Make a group of 5 to pop it, and leave nothing behind.',
      2: 'Jellies in a line between two of the same colour turn that colour.',
      4: 'You always see every jelly you will get. Plan backwards from the last one.',
      13: 'Stones never change colour and they block lines. Pop jellies next to a stone to break it.',
    },
    help: ['Tap an empty space to drop the next jelly.', 'Trap other jellies in a straight line between two of the same colour, and they all turn that colour. Turned jellies can trap more.', 'A group of 5 or more touching jellies pops.', 'Levels: empty the whole board with the jellies you are given.', 'Endless: do not let the board fill up.'],
    start(def) { reset(def ? R.newLevel(def) : R.newEndless((Math.random() * 2 ** 32) >>> 0)); },
    restore: reset, art, hintText: 'Drop the next jelly on the marked space.',
    hint() { G.hint = R.solve(G.state); return G.hint < 0 ? 'dead' : 'move'; },
    hud() {
      const s = G.state;
      return s.mode === 'level' ? { sub: 'Empty the board', num: s.queue.length, label: 'jellies left', low: s.queue.length === 1 }
        : { sub: 'Stone in ' + s.untilStone, num: s.score, label: 'score' };
    },
    down(x, y) { G.keys = false; G.aim = hit(x, y); }, move(x, y) { G.aim = hit(x, y); },
    up() { const i = G.aim; G.aim = -1; place(i); }, cancel() { G.aim = -1; },
    key(k) {
      const { w, h } = G.state, x = G.cur % w, y = Math.floor(G.cur / w);
      if (k === 'Enter') return place(G.cur);
      if (!G.keys) { G.keys = true; if (G.cur >= w * h) G.cur = 0; return; }
      const nx = Math.max(0, Math.min(w - 1, x + (k === 'ArrowRight') - (k === 'ArrowLeft'))), ny = Math.max(0, Math.min(h - 1, y + (k === 'ArrowDown') - (k === 'ArrowUp')));
      G.cur = ny * w + nx;
    },
    draw(c, W, H, dt) {
      const s = G.state;
      layout(W, H); G.time += dt;
      const { T, x: ox, y: oy } = G.L;
      // queue: the big one is next
      const q = s.queue, step = Math.min(50, (W - 100) / Math.max(1, q.length)), qx = W / 2 - (q.length - 1) * step / 2;
      q.forEach((col, i) => {
        if (!i) { c.fillStyle = '#f3fff9'; c.beginPath(); c.roundRect(qx - 29, 6, 58, 58, 18); c.fill(); }
        jelly(c, qx + i * step + (i ? 8 : 0), 35, i ? 14 : 22, col, 0);
      });
      c.fillStyle = '#0a3533'; c.beginPath(); c.roundRect(ox - 6, oy - 6, T * s.w + 12, T * s.h + 12, 20); c.fill();
      for (let i = 0; i < G.shown.length; i++) {
        const [x, y] = mid(i), col = G.shown[i];
        G.age[i] += dt;
        c.fillStyle = '#165c59'; c.beginPath(); c.roundRect(x - T / 2 + 2, y - T / 2 + 2, T - 4, T - 4, T * 0.2); c.fill();
        const a = G.age[i], wob = Kit.reduceMotion || a > 0.6 ? 0 : Math.sin(a * 24) * 0.22 * (1 - a / 0.6);
        if (col) jelly(c, x, y, T * 0.42, col, wob);
      }
      if (G.hint >= 0) {
        const [x, y] = mid(G.hint), r = T * (0.3 + 0.05 * Math.sin(G.time * 5));
        c.strokeStyle = '#ffe27a'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
      }
      const aim = G.keys ? G.cur : G.aim;
      if (aim >= 0 && aim < G.shown.length && Kit.canPlay()) {
        const [x, y] = mid(aim);
        if (!G.shown[aim]) { c.globalAlpha = 0.6; jelly(c, x, y, T * 0.42, s.queue[0], 0); c.globalAlpha = 1; }
        c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.roundRect(x - T / 2 + 2, y - T / 2 + 2, T - 4, T - 4, T * 0.2); c.stroke();
      }
    },
  });
})();
