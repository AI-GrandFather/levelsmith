import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { curve, games, generate, grade, solve } from "../src/index.mjs";

test("water sort keeps every unit of colour through a solution", () => {
  const game = games["water-sort"];
  const level = generate(game, { seed: 4, colors: 6 });
  const count = (s) => s.tubes.flat().sort().join("");
  let s = level.state;
  for (const m of level.moves) { const n = game.apply(s, m); assert.equal(count(n), count(s)); assert.ok(n.tubes.every((t) => t.length <= n.capacity)); s = n; }
});

test("an unsolvable level is reported, not guessed", () => {
  const stuck = { capacity: 2, tubes: [[0, 1], [1, 0]] };
  assert.equal(solve(games["water-sort"], stuck).status, "unsolvable");
  assert.equal(grade(games["water-sort"], stuck).score, null);
});

test("the difficulty curve climbs and dips at breathers", () => {
  const c = curve({ count: 10, from: 10, to: 100, breather: 5 });
  assert.equal(c[0], 10);
  assert.ok(c[4] < c[3] && c[5] > c[4]);
});

test("the command line generates a level and rejects bad input", () => {
  const cli = new URL("../bin/levelsmith.mjs", import.meta.url).pathname;
  const out = JSON.parse(execFileSync(process.execPath, [cli, "generate", "unblock", "--seed", "2", "--json"], { encoding: "utf8" }));
  assert.equal(out.game, "unblock");
  assert.throws(() => execFileSync(process.execPath, [cli, "generate", "chess"], { stdio: "pipe" }));
  assert.throws(() => execFileSync(process.execPath, [cli, "pack", "unblock", "--count", "-3"], { stdio: "pipe" }));
});
