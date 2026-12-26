// Squish rules. Cells: 0 empty, 1-5 jelly colours, 9 stone. Pure: input states are never changed.
(function (root) {
  'use strict';
  const STONE = 9, POP = 5;
  const nbCache = {};
  function neighbours(w, h) {
    const key = w + 'x' + h;
    if (nbCache[key]) return nbCache[key];
    const nb = [];
    for (let i = 0; i < w * h; i++) {
      const x = i % w, y = (i / w) | 0;
      nb.push([x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]);
    }
    return (nbCache[key] = nb);
  }

  // Put colour c on cell i. Returns the new cells plus the waves of trapped jellies and what popped.
  function drop(w, h, cells0, i, c) {
    if (cells0[i]) return { ok: false };
    const nb = neighbours(w, h), cells = cells0.slice();
    cells[i] = c;
    const waves = [];
    let fresh = [i];
    // A jelly that changed colour can trap others itself, so keep going until a wave traps nothing.
    while (fresh.length) {
      const caught = new Set();
      for (const f of fresh) {
        for (let d = 0; d < 4; d++) {
          const line = [];
          let p = nb[f][d];
          while (p >= 0 && cells[p] && cells[p] !== STONE && cells[p] !== c) { line.push(p); p = nb[p][d]; }
          if (line.length && p >= 0 && cells[p] === c) line.forEach((q) => caught.add(q));
        }
      }
      fresh = [...caught];
      fresh.forEach((q) => { cells[q] = c; });
      if (fresh.length) waves.push(fresh);
    }
    const popped = [], stones = [], seen = new Set();
    for (let s = 0; s < cells.length; s++) {
      if (cells[s] !== c || seen.has(s)) continue;
      const group = [s];
      seen.add(s);
      for (let g = 0; g < group.length; g++) for (const q of nb[group[g]]) if (q >= 0 && cells[q] === c && !seen.has(q)) { seen.add(q); group.push(q); }
      if (group.length >= POP) popped.push(...group);
    }
    for (const p of popped) for (const q of nb[p]) if (q >= 0 && cells[q] === STONE && !stones.includes(q)) stones.push(q);
    const settled = cells.slice(); // the board after trapping, before popping: the view needs it
    popped.forEach((p) => { cells[p] = 0; });
    stones.forEach((p) => { cells[p] = 0; });
    return { ok: true, cells, settled, waves, popped, stones };
  }

  // ---------- endless
  function rand(s) { // mulberry32, state kept in the game so runs can be replayed
    s.rng = (s.rng + 0x6D2B79F5) >>> 0;
    let t = s.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const colours = (turn) => (turn < 15 ? 4 : 5);
  const stoneEvery = (turn) => Math.max(1, 4 - Math.floor(turn / 30));
  const nextColour = (s) => 1 + Math.floor(rand(s) * colours(s.turn));
  function newEndless(seed) {
    const s = { mode: 'endless', w: 6, h: 6, cells: Array(36).fill(0), rng: seed >>> 0, turn: 0, score: 0, queue: [], untilStone: 5, status: 'play' };
    while (s.cells.filter(Boolean).length < 8) s.cells[Math.floor(rand(s) * 36)] = nextColour(s);
    for (let i = 0; i < 3; i++) s.queue.push(nextColour(s));
    return s;
  }
  function newLevel(def) {
    const rows = def.board.split('/');
    return { mode: 'level', w: rows[0].length, h: rows.length, cells: rows.join('').split('').map(Number), queue: def.queue.split('').map(Number), turn: 0, score: 0, status: 'play' };
  }
  function play(state, i) {
    if (state.status !== 'play') return { ok: false };
    const r = drop(state.w, state.h, state.cells, i, state.queue[0]);
    if (!r.ok) return r;
    const s = Object.assign({}, state, { cells: r.cells, queue: state.queue.slice(1), turn: state.turn + 1 });
    const n = r.popped.length;
    r.points = n ? n * n * 2 + r.stones.length * 20 : 0;
    s.score += r.points;
    r.newStone = -1;
    if (s.mode === 'level') {
      if (s.cells.every((c) => !c)) s.status = 'won';
      else if (!s.queue.length || s.cells.every(Boolean)) s.status = 'lost';
    } else {
      s.queue.push(nextColour(s));
      if (--s.untilStone <= 0) {
        s.untilStone = stoneEvery(s.turn);
        const free = s.cells.flatMap((c, q) => (c ? [] : [q]));
        if (free.length) { r.newStone = free[Math.floor(rand(s) * free.length)]; s.cells[r.newStone] = STONE; }
      }
      if (s.cells.every(Boolean)) s.status = 'lost';
    }
    r.state = s;
    return r;
  }
  // A cell that still leads to an empty board, or -1. Only for levels, which have at most 4 jellies.
  function solve(state) {
    const { w, h, queue } = state, dead = queue.map(() => new Set());
    function go(cells, d) {
      if (d === queue.length || dead[d].has(cells.join(''))) return -1;
      for (let i = 0; i < cells.length; i++) {
        const r = drop(w, h, cells, i, queue[d]);
        if (r.ok && (r.cells.every((c) => !c) || go(r.cells, d + 1) >= 0)) return i;
      }
      dead[d].add(cells.join(''));
      return -1;
    }
    return go(state.cells, 0);
  }
  const api = { STONE, POP, solve, drop, play, newLevel, newEndless };
  root.SquishRules = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
