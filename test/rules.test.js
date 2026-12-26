// Run: node --test test/*.test.js
// Every shipped level must be beatable by replaying its stored solution through the real rules.
const test = require('node:test'), assert = require('node:assert'), rng = require('../tools/rng.js');

test('squish: levels solve, input never changes, endless ends', () => {
  const R = require('../src/rules.js'), L = require('../src/levels.js');
  assert.strictEqual(L.length, 30);
  for (const l of L) {
    let s = R.newLevel(l);
    assert.ok(R.drop(s.w, s.h, s.cells, s.cells.indexOf(0), 7).popped.length === 0);
    for (const i of l.line) { const before = JSON.stringify(s), r = R.play(s, i); assert.ok(r.ok); assert.strictEqual(JSON.stringify(s), before); s = r.state; }
    assert.strictEqual(s.status, 'won');
    for (s = R.newLevel(l); s.status === 'play';) s = R.play(s, R.solve(s)).state;
    assert.strictEqual(s.status, 'won', 'hints lead to a win');
  }
  assert.strictEqual(R.solve(R.newLevel({ board: '12/00', queue: '1' })), -1, 'a lost board has no hint');
  // trap, chain and pop: 1 dropped at the left turns the 2 and 3 between it and the far 1, then all five pop
  const r = R.drop(5, 1, [0, 2, 3, 1, 1], 0, 1);
  assert.deepStrictEqual([r.waves, r.popped.length, r.cells], [[[1, 2]], 5, [0, 0, 0, 0, 0]]);
  assert.deepStrictEqual(R.drop(4, 1, [0, 2, 9, 1], 0, 1).waves, [], 'stones block a trap');
  const rnd = rng(1);
  let s = R.newEndless(1);
  while (s.status === 'play') { assert.ok(s.turn < 5000); const r2 = R.play(s, Math.floor(rnd() * 36)); if (r2.ok) s = r2.state; }
});
