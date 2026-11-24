export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function shortestPath(start, goal, neighbors) {
  const open = new Set([start]),
    cost = new Map([[start, 0]]),
    previous = new Map();
  while (open.size) {
    let current,
      score = Infinity;
    for (const node of open) {
      const estimate = cost.get(node) + distance(node.p, goal.p);
      if (estimate < score) {
        current = node;
        score = estimate;
      }
    }
    if (current === goal) {
      const path = [];
      while (current !== start) {
        path.push(current);
        current = previous.get(current);
      }
      return path.reverse();
    }
    open.delete(current);
    for (const [next, weight] of neighbors(current)) {
      const candidate = cost.get(current) + weight;
      if (candidate >= (cost.get(next) ?? Infinity)) continue;
      cost.set(next, candidate);
      previous.set(next, current);
      open.add(next);
    }
  }
  return null;
}
