/** Buckets by integer priority; both push and pop are O(1) amortised. */
class BucketQueue {
  #buckets = []; #low = 0; size = 0;
  push(priority, item) {
    (this.#buckets[priority] ??= []).push(item);
    if (priority < this.#low) this.#low = priority;
    this.size++;
  }
  pop() {
    while (!this.#buckets[this.#low]?.length) this.#low++;
    this.size--;
    return this.#buckets[this.#low].pop();
  }
}

function aStar(game, start, { weight, maxNodes }) {
  const open = new BucketQueue();
  const best = new Map([[game.key(start), 0]]);
  open.push(weight * game.heuristic(start), { state: start, cost: 0, move: null, parent: null });
  let explored = 0;
  while (open.size) {
    const node = open.pop();
    if (node.cost > best.get(game.key(node.state))) continue; // a cheaper route was found later
    if (game.isSolved(node.state)) {
      const moves = [];
      for (let n = node; n.parent; n = n.parent) moves.push(n.move);
      return { status: "solved", moves: moves.reverse(), explored };
    }
    if (++explored > maxNodes) return { status: "limit", moves: [], explored };
    for (const move of game.moves(node.state)) {
      const state = game.apply(node.state, move);
      const cost = node.cost + 1;
      const key = game.key(state);
      if (cost >= (best.get(key) ?? Infinity)) continue;
      best.set(key, cost);
      open.push(cost + weight * game.heuristic(state), { state, cost, move, parent: node });
    }
  }
  return { status: "unsolvable", moves: [], explored };
}

/**
 * Solve a level. Finds a shortest solution when it can; if that needs more than `maxNodes`
 * states it falls back to a faster search and sets `optimal: false`.
 * @returns {{status: "solved"|"unsolvable"|"limit", moves: any[], optimal: boolean, explored: number}}
 */
export function solve(game, state, { maxNodes = 200_000 } = {}) {
  const exact = aStar(game, state, { weight: 1, maxNodes });
  if (exact.status !== "limit") return { ...exact, optimal: exact.status === "solved" };
  const quick = aStar(game, state, { weight: 5, maxNodes });
  return { ...quick, explored: exact.explored + quick.explored, optimal: false };
}
