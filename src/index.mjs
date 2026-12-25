import { createRng } from "./rng.mjs";
import { solve } from "./search.mjs";
import { waterSort } from "./games/water-sort.mjs";
import { unblock } from "./games/unblock.mjs";
import { iceSlide } from "./games/ice-slide.mjs";

export { createRng, solve, waterSort, unblock, iceSlide };
export const games = { [waterSort.id]: waterSort, [unblock.id]: unblock, [iceSlide.id]: iceSlide };

/** Share of random playthroughs that reach a solution: high means luck is enough. */
function luck(game, start, limit, rng, plays = 60) {
  let wins = 0;
  for (let p = 0; p < plays; p++) {
    let state = start;
    for (let i = 0; i < limit; i++) {
      const moves = game.moves(state);
      if (!moves.length) break;
      state = game.apply(state, rng.pick(moves));
      if (game.isSolved(state)) { wins++; break; }
    }
  }
  return wins / plays;
}

/**
 * Grade a level from 0 (trivial) to 100.
 * `bits` adds up log2(legal moves) over the solution: how much a player must work out.
 * The score discounts levels that random tapping often solves.
 */
export function grade(game, state, options = {}) {
  const solution = solve(game, state, options);
  if (solution.status !== "solved") return { ...solution, score: null };
  let bits = 0, s = state;
  for (const move of solution.moves) { bits += Math.log2(game.moves(s).length); s = game.apply(s, move); }
  const lucky = luck(game, state, solution.moves.length * 2 + 4, createRng(7));
  const score = Math.round(100 * (1 - Math.exp(-bits / game.scale)) * (1 - lucky / 2));
  return { ...solution, bits: Number(bits.toFixed(1)), luck: Number(lucky.toFixed(2)), score };
}

/** Generate one solvable level. */
export function generate(game, { seed = 1, maxNodes, tries = 200, ...settings } = {}) {
  const rng = createRng(seed);
  for (let i = 0; i < tries; i++) {
    const state = game.create(rng, settings);
    if (game.isSolved(state)) continue;
    const graded = grade(game, state, { maxNodes });
    if (graded.status === "solved") return { game: game.id, seed, state, ...graded };
  }
  throw new Error(`No solvable ${game.id} level found in ${tries} tries. Try easier settings.`);
}

/** Target scores for a pack: a steady climb, with an easier "breather" every `breather` levels. */
export function curve({ count, from = 10, to = 75, breather = 5 }) {
  return Array.from({ length: count }, (_, i) => {
    const target = from + ((to - from) * i) / Math.max(1, count - 1);
    return Math.round(breather > 0 && i > 0 && i < count - 1 && (i + 1) % breather === 0 ? Math.max(from, target - 15) : target);
  });
}

/** Generate a level pack whose difficulty follows a curve. No two levels are the same. */
export function pack(game, { count = 20, seed = 1, from, to, breather, oversample = 6, maxNodes = 40_000 } = {}) {
  const rng = createRng(seed), seen = new Set(), pool = [];
  for (let i = 0; pool.length < count * oversample && i < count * oversample * 20; i++) {
    const state = game.create(rng, game.tiers[i % game.tiers.length]);
    const id = JSON.stringify(state);
    if (seen.has(id) || game.isSolved(state)) continue;
    seen.add(id);
    const graded = grade(game, state, { maxNodes });
    if (graded.status === "solved") pool.push({ state, ...graded });
  }
  if (pool.length < count) throw new Error(`Only ${pool.length} of ${count} levels could be generated.`);
  return curve({ count, from, to, breather }).map((target, i) => {
    let best = 0;
    for (let k = 1; k < pool.length; k++) if (Math.abs(pool[k].score - target) < Math.abs(pool[best].score - target)) best = k;
    const [level] = pool.splice(best, 1);
    return { level: i + 1, target, ...level };
  });
}
