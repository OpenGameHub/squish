// Makes src/levels.js. Run: node tools/make-levels.js (takes a few minutes; levels change only if you edit the plan)
const fs = require('fs'), path = require('path');
const R = require('../src/rules.js'), rng = require('./rng.js');

// Chance that random legal play wins, plus one winning line. Shared positions are only solved once.
function analyse(w, h, cells, queue) {
  const memo = queue.map(() => new Map());
  function go(c, d) {
    const key = c.join('');
    if (memo[d].has(key)) return memo[d].get(key);
    let p = 0, n = 0, line = null;
    for (let i = 0; i < c.length; i++) {
      if (c[i]) continue;
      n++;
      const r = R.drop(w, h, c, i, queue[d]);
      if (r.cells.every((x) => !x)) { p++; line = [i]; continue; } // clearing early also wins
      if (d + 1 === queue.length) continue;
      const sub = go(r.cells, d + 1);
      if (sub.p) { p += sub.p; line = line || [i, ...sub.line]; }
    }
    const out = { p: n ? p / n : 0, line };
    memo[d].set(key, out);
    return out;
  }
  return go(cells, 0);
}
module.exports = { analyse };

if (require.main === module) {
  // [levels, width, height, jellies, colours, stones, pieces, aim for 1-in-N odds from, to, seconds]
  const PLAN = [
    [1, 4, 4, 7, 2, 0, 1, 3, 9, 2], [2, 4, 4, 8, 2, 0, 2, 20, 90, 4], [3, 5, 5, 13, 3, 0, 2, 60, 400, 25],
    [6, 5, 5, 14, 3, 0, 3, 300, 4000, 90], [4, 5, 5, 13, 3, 1, 3, 700, 5000, 70],
    [5, 5, 5, 14, 3, 1, 4, 5000, 1e9, 150], [5, 5, 5, 16, 4, 1, 4, 5000, 1e9, 200], [4, 5, 5, 17, 3, 2, 4, 5000, 1e9, 200],
  ];
  const rnd = rng(2027), out = [];
  for (const [count, w, h, m, cols, stones, k, lo, hi, secs] of PLAN) {
    const found = [], end = Date.now() + secs * 1000;
    while (Date.now() < end || found.length < count) {
      const c = Array(w * h).fill(0);
      for (let n = 0; n < m;) {
        const i = Math.floor(rnd() * w * h);
        if (!c[i]) { c[i] = n < stones ? R.STONE : 1 + Math.floor(rnd() * cols); n++; }
      }
      const queue = Array.from({ length: k }, () => 1 + Math.floor(rnd() * cols));
      const a = analyse(w, h, c, queue);
      if (!a.p || a.line.length < k) continue;
      const odds = Math.round(1 / a.p);
      if (odds < lo || odds > hi) continue;
      found.push({ board: c.join('').match(new RegExp('.{' + w + '}', 'g')).join('/'), queue: queue.join(''), odds, line: a.line });
    }
    found.sort((a, b) => a.odds - b.odds);
    // early tiers climb evenly, later ones keep only the hardest boards found
    const picked = k < 3 || lo === 300 ? Array.from({ length: count }, (_, i) => found[Math.floor((i + 0.5) * found.length / count)]) : found.slice(-count);
    out.push(...picked);
    console.log(w + 'x' + h, 'pieces', k, 'found', found.length, 'odds', picked.map((l) => l.odds).join(' '));
  }
  fs.writeFileSync(path.join(__dirname, '../src/levels.js'), '// Made by tools/make-levels.js. odds: random play wins 1 time in this many. line: one solution.\n(function (root) {\n  const L = [\n' + out.map((l) => '    ' + JSON.stringify(l)).join(',\n') + ',\n  ];\n  root.LEVELS = L;\n  if (typeof module === \'object\' && module.exports) module.exports = L;\n})(typeof window !== \'undefined\' ? window : globalThis);\n');
}
