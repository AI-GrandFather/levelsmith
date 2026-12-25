# levelsmith

Generate puzzle levels that are always solvable, with the solution and a difficulty score for each one.

[![CI](https://github.com/AI-GrandFather/levelsmith/actions/workflows/ci.yml/badge.svg)](https://github.com/AI-GrandFather/levelsmith/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**[Play with it in your browser](https://ai-grandfather.github.io/levelsmith/)**

[![An unblock level in the levelsmith playground](docs/playground.png)](https://ai-grandfather.github.io/levelsmith/)

## Make a level pack

```bash
npx github:AI-GrandFather/levelsmith pack water-sort --count 50 --out pack.json
```

You get 50 different levels that get harder as they go, with an easier "breather" every fifth level. Each level in the JSON has its starting position, a solution and a score. The same `--seed` always gives the same pack.

| Command | What it does |
|---|---|
| `levelsmith generate <game> --tier 3 --seed 8` | Print one level and its solution |
| `levelsmith pack <game> --count 50 --from 10 --to 75` | Build a pack along a difficulty curve |
| `levelsmith solve pack.json` | Solve and grade levels you already have |

Games: `water-sort`, `unblock` (sliding blocks) and `ice-slide`.

## Use it in code

It runs in Node.js and in the browser, and has no dependencies.

```js
import { games, generate, solve } from "levelsmith";

const game = games["water-sort"];
const level = generate(game, { seed: 42, colors: 6, empty: 2 });
level.score;   // 0 to 100
level.moves;   // [[from, to], ...]

solve(game, currentState).moves[0]; // a hint for a level in progress
```

In Unity, Godot or Flutter, build packs ahead of time and load the JSON.

## How difficulty is scored

For each step of the solution, levelsmith counts the legal moves and adds up `log2(count)`. That is roughly how much a player has to work out. The score is then lowered if random moves often solve the level.

This is an estimate, not a measurement of real players. Use it to order levels, then adjust with your own completion data.

## How solutions are checked

The solver is A* search. The tests compare it with a plain breadth-first search on 40 boards per game and replay every move. If a level is too large to prove the shortest solution, the result says `optimal: false`.

## Add your own puzzle

A game is one object with `create`, `moves`, `apply`, `isSolved`, `key` and `heuristic`. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
