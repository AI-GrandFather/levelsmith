// State: { size, cars: [{ r, c, len, h }] }. Car 0 is the target: get it to the right edge of its row. Move: [car, delta].
const grid = ({ size, cars }) => {
  const g = new Int8Array(size * size).fill(-1);
  cars.forEach(({ r, c, len, h }, i) => { for (let k = 0; k < len; k++) g[(h ? r : r + k) * size + (h ? c + k : c)] = i; });
  return g;
};

/**
 * Random boards are mostly easy. Explore up to `limit` positions reachable from this one, then
 * walk back from every solved position to find the one that is furthest from a solution.
 */
function hardest(start, limit) {
  const states = new Map([[unblock.key(start), start]]), edges = new Map();
  for (const [key, state] of states) {
    const next = unblock.moves(state).map((m) => unblock.apply(state, m));
    edges.set(key, next.map(unblock.key));
    for (const s of next) if (states.size < limit && !states.has(unblock.key(s))) states.set(unblock.key(s), s);
  }
  const queue = [...states].filter(([, s]) => unblock.isSolved(s)).map(([k]) => k);
  const seen = new Set(queue);
  // Moves are reversible, so the same edges serve for walking backwards.
  for (const key of queue) for (const n of edges.get(key)) if (states.has(n) && !seen.has(n)) { seen.add(n); queue.push(n); }
  return queue.length ? states.get(queue.at(-1)) : start;
}

export const unblock = {
  id: "unblock",
  title: "Unblock",
  scale: 45,
  tiers: [{ cars: 6 }, { cars: 8 }, { cars: 9, harden: 400 }, { cars: 10, harden: 1500 }, { cars: 11, harden: 3000 }, { cars: 12, harden: 3000 }],
  create(rng, { cars: count = 10, size = 6, harden = 0 } = {}) {
    const row = Math.floor((size - 1) / 2);
    const cars = [{ r: row, c: rng.int(0, 1), len: 2, h: true }];
    for (let tries = 0; cars.length < count && tries < 400; tries++) {
      const h = rng.next() < 0.45, len = rng.next() < 0.7 ? 2 : 3;
      const car = { r: rng.int(0, size - (h ? 1 : len)), c: rng.int(0, size - (h ? len : 1)), len, h };
      if (h && car.r === row) continue; // a horizontal car in the exit row could never be passed
      const g = grid({ size, cars });
      let free = true;
      for (let k = 0; k < len; k++) if (g[(h ? car.r : car.r + k) * size + (h ? car.c + k : car.c)] !== -1) free = false;
      if (free) cars.push(car);
    }
    return harden ? hardest({ size, cars }, harden) : { size, cars };
  },
  moves(state) {
    const { size, cars } = state, g = grid(state), list = [];
    cars.forEach(({ r, c, len, h }, i) => {
      const pos = h ? c : r, at = (p) => g[h ? r * size + p : p * size + c];
      for (let d = 1; pos - d >= 0 && at(pos - d) === -1; d++) list.push([i, -d]);
      for (let d = 1; pos + len - 1 + d < size && at(pos + len - 1 + d) === -1; d++) list.push([i, d]);
    });
    return list;
  },
  apply: ({ size, cars }, [i, d]) => ({ size, cars: cars.map((car, k) => k !== i ? car : car.h ? { ...car, c: car.c + d } : { ...car, r: car.r + d }) }),
  isSolved: ({ size, cars }) => cars[0].c + cars[0].len === size,
  key: ({ cars }) => cars.map((car) => (car.h ? car.c : car.r)).join(""),
  // Every car still in the way has to move once, and the target has to move once.
  heuristic(state) {
    const t = state.cars[0];
    if (t.c + t.len === state.size) return 0;
    const g = grid(state), blockers = new Set();
    for (let c = t.c + t.len; c < state.size; c++) if (g[t.r * state.size + c] !== -1) blockers.add(g[t.r * state.size + c]);
    return 1 + blockers.size;
  },
  render(state) {
    const g = grid(state), { size } = state, exit = state.cars[0].r;
    return Array.from({ length: size }, (_, r) => Array.from({ length: size }, (_, c) => {
      const v = g[r * size + c]; return v === -1 ? "." : v === 0 ? "X" : String.fromCharCode(64 + v);
    }).join(" ") + (r === exit ? "  >" : "")).join("\n");
  },
  describe: ([i, d]) => `${i === 0 ? "X" : String.fromCharCode(64 + i)}${d > 0 ? "+" : ""}${d}`,
};
