"use strict";
const Hem = (() => {
  const width = 21,
    height = 17;
  const xy = (i) => [i % width, Math.floor(i / width)],
    at = (x, y) => x + y * width;
  const name = (i) => String.fromCharCode(65 + (i % width)) + (1 + Math.floor(i / width));
  function key(a, b) {
    return a < b ? a + "-" + b : b + "-" + a;
  }
  function valid(n) {
    return Number.isInteger(n) && n >= 0 && n < width * height;
  }
  function near(a, b) {
    if (!valid(a) || !valid(b)) return false;
    const [x, y] = xy(a),
      [u, v] = xy(b);
    return Math.max(Math.abs(x - u), Math.abs(y - v)) === 1;
  }
  function incident(edges) {
    const nbr = new Map();
    for (const [a, b] of edges) {
      if (!nbr.has(a)) nbr.set(a, []);
      if (!nbr.has(b)) nbr.set(b, []);
      nbr.get(a).push(b);
      nbr.get(b).push(a);
    }
    return nbr;
  }
  function reachable(nbr, left, from) {
    const seen = new Set([from]);
    for (const u of seen)
      for (const v of nbr.get(u) || []) {
        if (left.get(key(u, v))) seen.add(v);
      }
    return seen;
  }
  function validate(raw) {
    if (!raw || !Array.isArray(raw.edges) || raw.edges.length < 1 || raw.edges.length > 320)
      throw Error("图样需包含 1 到 320 段线");
    const keys = new Set();
    const edges = raw.edges.map((e) => {
      if (!Array.isArray(e) || e.length !== 2 || !near(...e)) throw Error("图样只能连接相邻的两个孔");
      const id = key(...e);
      if (keys.has(id)) throw Error("图样含重复线段");
      keys.add(id);
      return e.slice();
    });
    const { path } = raw;
    if (!Array.isArray(path) || !path.length || path.length > 1001 || !path.every(valid))
      throw Error("起点或针序格式无效");
    const nbr = incident(edges);
    if (!nbr.has(path[0])) throw Error("请从图样的孔位开始");
    for (let i = 1; i < path.length; i++)
      if (!near(path[i - 1], path[i])) throw Error("每一针须落到相邻的孔位");
    if (reachable(nbr, new Map(edges.map((e) => [key(...e), 3])), path[0]).size !== nbr.size)
      throw Error("图样不连通。请连接所有分支，交叉线只有在孔位相交才连通。");
    return { edges, path: path.slice() };
  }
  // A mask of 3 means both the front (1) and back (2) are still available.
  function setup(edges, first) {
    return {
      nbr: incident(edges),
      left: new Map(edges.map((e) => [key(...e), 3])),
      start: first,
      u: first,
      next: 1,
      remaining: 2 * edges.length,
    };
  }
  function probe(g, v, keep = false) {
    const id = key(g.u, v),
      old = g.left.get(id);
    if (!old && old !== 0) return { reason: "outside" };
    if (!(old & g.next)) return { reason: "repeat" };
    g.left.set(id, old ^ g.next);
    const seen = reachable(g.nbr, g.left, v);
    let hidden = [];
    for (const [a, neighbors] of g.nbr)
      if (!seen.has(a)) {
        for (const b of neighbors) if (a < b && g.left.get(key(a, b))) hidden.push([a, b]);
      }
    if (hidden.length) {
      g.left.set(id, old);
      return { reason: "stranded", hidden };
    }
    if (keep) {
      g.u = v;
      g.next ^= 3;
      g.remaining--;
    } else g.left.set(id, old);
    return { reason: null };
  }
  function choices(g) {
    const good = [],
      bad = [];
    for (let v of g.nbr.get(g.u)) {
      const q = probe(g, v);
      if (q.reason) bad.push({ v, ...q });
      else good.push(v);
    }
    return { good, bad };
  }
  function choose(g, prev) {
    const [x, y] = xy(g.u),
      [a, b] = xy(prev ?? g.u);
    const options = (g.nbr.get(g.u) || []).filter((v) => g.left.get(key(g.u, v)) & g.next);
    const cost = (v) => {
      if (prev === v) return 4;
      const [u, w] = xy(v);
      return -((x - a) * (u - x) + (y - b) * (w - y)) / Math.hypot(u - x, w - y);
    };
    options.sort((u, v) => cost(u) - cost(v) || u - v);
    for (const v of options) if (!probe(g, v, true).reason) return v;
    throw Error("无法完成此图样");
  }
  function analyze(raw, complete = false) {
    const { edges, path } = validate(raw);
    const g = setup(edges, path[0]);
    let first = null,
      kept = 0;
    for (let i = 1; i < path.length; i++) {
      const result = probe(g, path[i], true);
      if (result.reason) {
        first = { index: i, ...result };
        break;
      }
      kept++;
    }
    const { good, bad } = choices(g);
    const route = path.slice(0, kept + 1);
    if (g.remaining) {
      route.push(choose(g, route.at(-2)));
      if (complete) while (g.remaining) route.push(choose(g, route.at(-2)));
    }
    return { kept, undo: path.length - 1 - kept, first, good, bad, route, total: edges.length * 2 };
  }
  function pattern(id) {
    const map = new Map();
    function line(points) {
      for (let i = 1; i < points.length; i++) {
        let [x, y] = points[i - 1];
        const [u, v] = points[i];
        const steps = Math.max(Math.abs(u - x), Math.abs(v - y));
        const dx = (u - x) / steps,
          dy = (v - y) / steps;
        for (let s = 0; s < steps; s++) {
          const a = at(x + s * dx, y + s * dy),
            b = at(x + (s + 1) * dx, y + (s + 1) * dy);
          if (!near(a, b)) throw Error("Invalid pattern");
          map.set(key(a, b), [a, b]);
        }
      }
    }
    function mirror(points) {
      line(points);
      line(points.map(([x, y]) => [20 - x, y]));
    }
    let start = at(10, 14);
    if (id === 0) {
      // Butterfly wings, veins, eyespots and antennae.
      mirror([
        [10, 7],
        [6, 3],
        [4, 3],
        [3, 2],
        [1, 2],
        [1, 5],
        [2, 6],
        [2, 7],
        [4, 9],
        [8, 9],
        [10, 7],
      ]);
      mirror([
        [1, 2],
        [5, 6],
        [7, 6],
        [9, 8],
      ]);
      mirror([
        [2, 6],
        [4, 6],
        [6, 8],
        [8, 8],
        [9, 9],
      ]);
      mirror([
        [3, 4],
        [4, 3],
        [5, 4],
        [4, 5],
        [3, 4],
      ]);
      mirror([
        [4, 9],
        [2, 11],
        [2, 13],
        [4, 15],
        [6, 15],
        [9, 12],
        [9, 9],
        [10, 8],
      ]);
      mirror([
        [2, 13],
        [4, 13],
        [7, 10],
        [8, 9],
      ]);
      mirror([
        [4, 13],
        [5, 14],
        [6, 13],
        [5, 12],
      ]);
      mirror([
        [7, 10],
        [7, 12],
        [6, 13],
      ]);
      mirror([
        [10, 4],
        [9, 5],
        [9, 11],
        [10, 12],
        [10, 14],
      ]);
      mirror([
        [10, 5],
        [8, 3],
        [8, 2],
        [7, 1],
        [6, 1],
      ]);
      line([
        [10, 4],
        [10, 12],
      ]);
      line([
        [9, 6],
        [11, 6],
      ]);
      line([
        [9, 10],
        [11, 10],
      ]);
    } else if (id === 1) {
      start = at(10, 15);
      mirror([
        [10, 6],
        [7, 3],
        [7, 1],
        [9, 1],
        [10, 2],
      ]);
      mirror([
        [10, 6],
        [7, 3],
        [5, 3],
        [5, 5],
        [8, 8],
        [10, 8],
      ]);
      mirror([
        [10, 6],
        [8, 6],
        [7, 5],
        [7, 4],
        [9, 2],
        [10, 2],
      ]);
      line([
        [10, 2],
        [10, 15],
      ]);
      mirror([
        [10, 13],
        [7, 10],
        [6, 10],
        [4, 8],
        [2, 8],
        [2, 10],
        [5, 13],
        [8, 13],
        [10, 15],
      ]);
      mirror([
        [2, 8],
        [6, 12],
        [7, 12],
        [8, 13],
      ]);
      mirror([
        [5, 13],
        [6, 12],
        [6, 10],
      ]);
      mirror([
        [10, 10],
        [13, 7],
        [16, 7],
        [19, 4],
        [19, 2],
        [17, 2],
        [15, 4],
        [15, 6],
        [16, 7],
      ]);
      mirror([
        [19, 2],
        [16, 5],
        [16, 7],
      ]);
    } else {
      start = at(10, 8);
      const rotate = ([x, y]) => [18 - y, x - 2];
      for (let path of [
        [
          [10, 1],
          [13, 4],
          [13, 5],
          [10, 8],
          [7, 5],
          [7, 4],
          [10, 1],
        ],
        [
          [10, 1],
          [10, 8],
        ],
        [
          [10, 3],
          [12, 5],
          [10, 7],
          [8, 5],
          [10, 3],
        ],
        [
          [10, 5],
          [12, 5],
          [14, 3],
          [15, 3],
          [15, 4],
          [13, 6],
          [13, 8],
        ],
        [
          [13, 5],
          [15, 5],
          [16, 4],
          [16, 2],
          [14, 2],
          [13, 3],
          [13, 5],
        ],
        [
          [10, 4],
          [11, 5],
          [10, 6],
          [9, 5],
          [10, 4],
        ],
      ]) {
        for (let j = 0; j < 4; j++) {
          line(path);
          path = path.map(rotate);
        }
      }
    }
    return validate({ edges: Array.from(map.values()), path: [start] });
  }
  // Create a plausible slipped branch, then add a few locally legal stitches.
  function slipped(id) {
    const d = pattern(id),
      { route } = analyze(d, true);
    for (let i = Math.floor(0.8 * route.length); i > 1; i--) {
      const g = setup(d.edges, d.path[0]);
      for (let j = 1; j <= i; j++) probe(g, route[j], true);
      const bad = choices(g).bad.find(
        (opt) => opt.reason === "stranded" && opt.hidden.length >= 2 && opt.hidden.length <= 14,
      );
      if (!bad) continue;
      const path = route.slice(0, i + 1);
      let v = bad.v;
      for (let j = 0; j < 6 && v !== undefined; j++) {
        const k = key(g.u, v);
        g.left.set(k, g.left.get(k) ^ g.next);
        g.u = v;
        g.next ^= 3;
        path.push(v);
        v = g.nbr.get(v).find((w) => g.left.get(key(g.u, w)) & g.next);
      }
      return { ...d, path };
    }
    return { ...d, path: route.slice(0, -4) };
  }
  return { xy, at, width, height, name, key, near, pattern, validate, analyze, slipped };
})();
if (typeof module !== "undefined") module.exports = Hem;
