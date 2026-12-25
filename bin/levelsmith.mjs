#!/usr/bin/env node
import fs from "node:fs";
import { parseArgs } from "node:util";
import { games, generate, grade, pack } from "../src/index.mjs";

const HELP = `levelsmith: generate, solve and grade puzzle levels

  levelsmith generate <game> [--seed 1] [--tier 1..n] [--json]
  levelsmith pack <game> [--count 20] [--seed 1] [--from 10] [--to 75] [--breather 5] [--out pack.json]
  levelsmith solve <level.json> [--json]      Solve and grade a level or a whole pack

Games: ${Object.keys(games).join(", ")}
`;
const fail = (msg) => { console.error(`Error: ${msg}`); process.exit(1); };
const bar = (n) => "█".repeat(Math.round(n / 5)).padEnd(20, "░");

try {
  const { values: o, positionals: [command, target] } = parseArgs({
    allowPositionals: true,
    options: {
      seed: { type: "string", default: "1" }, tier: { type: "string" }, count: { type: "string", default: "20" },
      from: { type: "string", default: "10" }, to: { type: "string", default: "75" }, breather: { type: "string", default: "5" },
      out: { type: "string" }, json: { type: "boolean" }, help: { type: "boolean", short: "h" }, version: { type: "boolean", short: "v" },
    },
  });
  const num = (name) => { const n = Number(o[name]); if (!Number.isInteger(n) || n < 0) fail(`--${name} must be a whole number`); return n; };
  if (o.version) console.log(JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url))).version);
  else if (o.help || !command) console.log(HELP);
  else if (command === "solve") {
    if (!target) fail("give a level file");
    const data = JSON.parse(fs.readFileSync(target, "utf8"));
    const game = games[data.game] ?? fail(`unknown game "${data.game}"`);
    const results = (data.levels ?? [data]).map(({ state }) => grade(game, state));
    if (o.json) console.log(JSON.stringify(results, null, 2));
    else results.forEach((r, i) => console.log(`${String(i + 1).padStart(3)}  ${r.status}  score ${r.score ?? "-"}  ${r.moves.length} moves${r.optimal ? "" : " (not proven shortest)"}  ${r.moves.map(game.describe).join(" ")}`));
    if (results.some((r) => r.status !== "solved")) process.exitCode = 1;
  } else if (command === "generate" || command === "pack") {
    const game = games[target] ?? fail(`choose a game: ${Object.keys(games).join(", ")}`);
    if (command === "generate") {
      const tier = o.tier ? game.tiers[num("tier") - 1] ?? fail(`--tier goes from 1 to ${game.tiers.length}`) : game.tiers[2];
      const level = generate(game, { seed: num("seed"), ...tier });
      if (o.json) console.log(JSON.stringify(level, null, 2));
      else console.log(`${game.render(level.state)}\n\nDifficulty  ${bar(level.score)} ${level.score}/100\nSolution    ${level.moves.length} moves${level.optimal ? " (shortest)" : ""}: ${level.moves.map(game.describe).join(" ")}`);
    } else {
      const levels = pack(game, { count: num("count"), seed: num("seed"), from: num("from"), to: num("to"), breather: num("breather") });
      const text = JSON.stringify({ game: game.id, seed: num("seed"), levels }, null, 2);
      if (o.out) fs.writeFileSync(o.out, text);
      if (!o.out && o.json) console.log(text);
      else {
        console.log("Level  Difficulty                 Moves");
        for (const l of levels) console.log(`${String(l.level).padStart(5)}  ${bar(l.score)} ${String(l.score).padStart(3)}   ${l.moves.length}`);
        if (o.out) console.log(`\nSaved ${levels.length} solved levels to ${o.out}`);
      }
    }
  } else fail(`unknown command "${command}". Run levelsmith --help`);
} catch (err) { fail(err.message); }
