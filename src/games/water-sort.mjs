// State: { capacity, tubes: number[][] }, each tube listed bottom to top. Move: [from, to].
const topRun = (tube) => {
  let n = 0;
  while (n < tube.length && tube[tube.length - 1 - n] === tube.at(-1)) n++;
  return n;
};
const runs = (tube) => tube.reduce((n, c, i) => n + (i === 0 || c !== tube[i - 1] ? 1 : 0), 0);

export const waterSort = {
  id: "water-sort",
  title: "Water sort",
  scale: 38,
  /** Settings from easiest to hardest. */
  tiers: [
    { colors: 3, empty: 2 }, { colors: 4, empty: 2 }, { colors: 5, empty: 2 }, { colors: 6, empty: 2 },
    { colors: 7, empty: 2 }, { colors: 8, empty: 2 }, { colors: 9, empty: 2 },
  ],
  create(rng, { colors = 5, empty = 2, capacity = 4 } = {}) {
    const units = rng.shuffle(Array.from({ length: colors * capacity }, (_, i) => i % colors));
    const tubes = Array.from({ length: colors }, (_, i) => units.slice(i * capacity, (i + 1) * capacity));
    for (let i = 0; i < empty; i++) tubes.push([]);
    return { capacity, tubes };
  },
  moves({ capacity, tubes }) {
    const list = [];
    for (let from = 0; from < tubes.length; from++) {
      const a = tubes[from];
      if (!a.length) continue;
      const run = topRun(a);
      if (run === capacity) continue; // already finished
      let triedEmpty = false;
      for (let to = 0; to < tubes.length; to++) {
        const b = tubes[to];
        if (to === from || b.length === capacity) continue;
        if (!b.length) {
          // Empty tubes are interchangeable, and moving a single-colour tube into one changes nothing.
          if (triedEmpty || run === a.length) continue;
          triedEmpty = true;
        } else if (b.at(-1) !== a.at(-1)) continue;
        list.push([from, to]);
      }
    }
    return list;
  },
  apply({ capacity, tubes }, [from, to]) {
    const next = tubes.slice();
    const n = Math.min(topRun(tubes[from]), capacity - tubes[to].length);
    next[from] = tubes[from].slice(0, -n);
    next[to] = tubes[to].concat(tubes[from].slice(-n));
    return { capacity, tubes: next };
  },
  isSolved: ({ capacity, tubes }) => tubes.every((t) => !t.length || (t.length === capacity && runs(t) === 1)),
  // Tube order does not matter, so mirrored positions share a key.
  key: ({ tubes }) => tubes.map((t) => t.join(",")).sort().join("|"),
  // One pour can merge at most one pair of colour runs, so this never overestimates.
  heuristic({ tubes }) {
    const seen = new Set(tubes.flat());
    return tubes.reduce((n, t) => n + runs(t), 0) - seen.size;
  },
  render: ({ capacity, tubes }) => Array.from({ length: capacity }, (_, r) =>
    tubes.map((t) => `|${t[capacity - 1 - r] === undefined ? " " : String.fromCharCode(65 + t[capacity - 1 - r])}|`).join(" ")).join("\n"),
  describe: ([from, to]) => `${from + 1}>${to + 1}`,
};
