"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const h = require("../web/core");
const oracle = require("../tools/oracle");
test("every nonempty connected graph in a four-hole square, both diagonals available", () => {
  assert.deepEqual(oracle(), { graphs: 60, states: 8192, blocked: 784, moves: 10824 });
});
test("all fixture completions use every edge exactly once per face", () => {
  for (let id = 0; id < 3; id++) {
    const d = h.slipped(id),
      r = h.analyze(d, true);
    assert.equal(r.undo, 6);
    assert.equal(r.first.reason, "stranded");
    assert.deepEqual(r.route.slice(0, r.kept + 1), d.path.slice(0, r.kept + 1));
    assert.equal(r.route.at(-1), r.route[0]);
    assert.equal(r.route.length, r.total + 1);
    const faces = [new Set(), new Set()];
    for (let i = 1; i < r.route.length; i++) faces[(i - 1) % 2].add(h.key(r.route[i - 1], r.route[i]));
    assert.deepEqual(faces[0], faces[1]);
    assert.deepEqual(faces[1], new Set(d.edges.map((e) => h.key(...e))));
    assert.equal(h.analyze({ ...d, path: r.route }).undo, 0);
  }
});
test("a valid stroke can separate a branch even before an invalid repeat", () => {
  const d = {
    edges: [
      [0, 1],
      [1, 2],
    ],
    path: [0, 1, 0, 1],
  };
  const r = h.analyze(d, true);
  assert.equal(r.kept, 1);
  assert.equal(r.first.reason, "stranded");
  assert.deepEqual(r.good, [2]);
  assert.deepEqual(r.route, [0, 1, 2, 1, 0]);
});
test("off-pattern, repeated and extra strokes can be unwound", () => {
  const edges = [[0, 1]];
  for (const [path, reason, undo] of [
    [[0, 21, 22], "outside", 2],
    [[0, 1, 0, 1], "repeat", 1],
  ]) {
    const r = h.analyze({ edges, path }, true);
    assert.equal(r.first.reason, reason);
    assert.equal(r.undo, undo);
    assert.deepEqual(r.route, [0, 1, 0]);
  }
});
test("odd circuits can run in the same direction on both sides", () => {
  const d = {
    edges: [
      [0, 1],
      [1, 22],
      [22, 0],
    ],
    path: [0, 1, 22, 0, 1, 22, 0],
  };
  assert.equal(h.analyze(d).undo, 0);
});
test("invalid grids, jumps, crossings without a hole and duplicate segments", () => {
  for (const d of [
    {
      edges: [
        [0, 22],
        [1, 21],
      ],
      path: [0],
    },
    {
      edges: [
        [0, 1],
        [1, 0],
      ],
      path: [1],
    },
    { edges: [[0, 1]], path: [0, 20] },
    { edges: [[0, 1]], path: [2] },
    { edges: [[20, 21]], path: [20] },
  ])
    assert.throws(() => h.validate(d));
});
