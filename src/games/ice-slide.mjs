// State: { size, rocks: Set-like string of 0/1, pos, goal }. You slide until something stops you; stop on the goal. Move: "U"|"D"|"L"|"R".
const STEP = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };
const slide = ({ size, rocks, pos }, dir) => {
  const [dr, dc] = STEP[dir];
  let r = Math.floor(pos / size), c = pos % size;
  while (r + dr >= 0 && r + dr < size && c + dc >= 0 && c + dc < size && rocks[(r + dr) * size + c + dc] === "0") { r += dr; c += dc; }
  return r * size + c;
};

export const iceSlide = {
  id: "ice-slide",
  title: "Ice slide",
  scale: 14,
  tiers: [{ size: 6, density: 0.16 }, { size: 8, density: 0.16 }, { size: 10, density: 0.15 }, { size: 12, density: 0.14 }, { size: 14, density: 0.13 }, { size: 16, density: 0.12 }],
  create(rng, { size = 10, density = 0.15 } = {}) {
    const cells = Array.from({ length: size * size }, () => (rng.next() < density ? "1" : "0"));
    const pos = rng.int(0, size * size - 1);
    cells[pos] = "0";
    const base = { size, rocks: cells.join(""), pos, goal: -1 };
    // Put the goal at the stopping point that takes the most slides to reach, so levels are always solvable.
    const depth = new Map([[pos, 0]]), queue = [pos];
    for (const p of queue) for (const d of "UDLR") {
      const q = slide({ ...base, pos: p }, d);
      if (!depth.has(q)) { depth.set(q, depth.get(p) + 1); queue.push(q); }
    }
    return { ...base, goal: queue.at(-1) };
  },
  moves: (s) => [..."UDLR"].filter((d) => slide(s, d) !== s.pos),
  apply: (s, d) => ({ ...s, pos: slide(s, d) }),
  isSolved: (s) => s.pos === s.goal,
  key: (s) => String(s.pos),
  heuristic: (s) => (s.pos === s.goal ? 0 : 1),
  render: ({ size, rocks, pos, goal }) => Array.from({ length: size }, (_, r) => Array.from({ length: size }, (_, c) => {
    const i = r * size + c; return i === pos ? "@" : i === goal ? "*" : rocks[i] === "1" ? "#" : ".";
  }).join(" ")).join("\n"),
  describe: (d) => d,
};
