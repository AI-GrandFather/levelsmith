import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng, pack, solve } from "../src/index.mjs";

/** Independent check: plain breadth-first search with no heuristic. */
function bfsLength(game, start) {
  const seen = new Set([game.key(start)]);
  let layer = [start];
  for (let depth = 0; layer.length; depth++) {
    const next = [];
    for (const s of layer) {
      if (game.isSolved(s)) return depth;
      for (const m of game.moves(s)) { const n = game.apply(s, m), k = game.key(n); if (!seen.has(k)) { seen.add(k); next.push(n); } }
    }
    layer = next;
  }
  return -1;
}

/** Checks every puzzle type must pass. One file per game lets them run in parallel. */
export function checkGame(game) {
  test(`${game.id}: solutions are legal, reach the goal and are as short as plain BFS finds`, () => {
    const rng = createRng(99);
    for (let i = 0; i < 40; i++) {
      const state = game.create(rng, game.tiers[i % 3]);
      const result = solve(game, state);
      const expected = bfsLength(game, state);
      if (expected === -1) { assert.equal(result.status, "unsolvable"); continue; }
      assert.equal(result.status, "solved");
      assert.equal(result.moves.length, expected);
      let s = state;
      for (const move of result.moves) {
        assert.ok(game.moves(s).some((m) => JSON.stringify(m) === JSON.stringify(move)), "illegal move");
        s = game.apply(s, move);
      }
      assert.ok(game.isSolved(s));
    }
  });

  test(`${game.id}: packs are reproducible, unique and get harder`, () => {
    const make = () => pack(game, { count: 10, seed: 5, breather: 0, oversample: 4 });
    const levels = make();
    assert.deepEqual(levels, make());
    assert.equal(new Set(levels.map((l) => JSON.stringify(l.state))).size, 10);
    const avg = (list) => list.reduce((n, l) => n + l.score, 0) / list.length;
    assert.ok(avg(levels.slice(5)) > avg(levels.slice(0, 5)) + 10);
  });
}
