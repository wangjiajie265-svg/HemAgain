"use strict";
// Exhaust all suffixes of the smallest square, including its diagonals.
// The memo key contains the two unused edge sets, position and next face.
const assert = require("node:assert/strict");
const h = require("../web/core");
function run() {
  const V = [0, 1, 21, 22],
    E = V.flatMap((a, i) => V.slice(i + 1).map((b) => [a, b]));
  let graphs = 0,
    states = 0,
    blocked = 0,
    moves = 0;
  for (let mask = 1; mask < 64; mask++) {
    const edges = E.filter((_, i) => mask & (1 << i));
    const startSet = [...new Set(edges.flat())];
    const visited = new Set([startSet[0]]);
    for (let i = 0; i < V.length; i++)
      for (const [a, b] of edges)
        if (visited.has(a) || visited.has(b)) {
          visited.add(a);
          visited.add(b);
        }
    if (visited.size !== startSet.length) continue;
    graphs++;
    for (const start of startSet) {
      const memo = new Map(),
        seen = new Set(),
        all = (1 << edges.length) - 1;
      const id = (u, f, b, turn) => [u, f, b, turn].join();
      function next(u, f, b, turn) {
        let list = [];
        edges.forEach(([a, z], i) => {
          let bit = 1 << i;
          if ((turn ? b : f) & bit && (a === u || z === u))
            list.push([a === u ? z : a, turn ? f : f - bit, turn ? b - bit : b, 1 - turn]);
        });
        return list;
      }
      function possible(u, f, b, turn) {
        if (!f && !b) return u === start && turn === 0;
        const k = id(u, f, b, turn);
        if (!memo.has(k))
          memo.set(
            k,
            next(u, f, b, turn).some((v) => possible(...v)),
          );
        return memo.get(k);
      }
      function visit(u, f, b, turn, path, last) {
        const k = id(u, f, b, turn);
        if (seen.has(k)) return;
        seen.add(k);
        states++;
        const viable = possible(u, f, b, turn);
        if (viable) last = path.length - 1;
        else blocked++;
        const result = h.analyze({ edges, path });
        assert.equal(result.kept, last);
        assert.equal(result.undo === 0, viable);
        const options = next(u, f, b, turn);
        if (viable) {
          const good = options.filter((q) => possible(...q)).map((q) => q[0]);
          assert.deepEqual(result.good, good);
          moves += good.length;
        }
        for (let q of options) visit(...q, [...path, q[0]], last);
      }
      visit(start, all, all, 0, [start], 0);
    }
  }
  return { graphs, states, blocked, moves };
}
if (require.main === module) console.log(run());
module.exports = run;
