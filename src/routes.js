export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function track(points, headings) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++)
    lengths.push(lengths[i - 1] + distance(points[i - 1], points[i]));
  return { points, lengths, length: lengths.at(-1), headings };
}

export function sample(line, s) {
  let i = 1;
  while (i < line.lengths.length - 1 && line.lengths[i] < s) i++;
  const a = line.points[i - 1];
  const b = line.points[i];
  const t = Math.max(
    0,
    Math.min(
      1,
      (s - line.lengths[i - 1]) / (line.lengths[i] - line.lengths[i - 1]),
    ),
  );
  const yaw = line.headings
    ? angleBetween(line.headings[i - 1], line.headings[i], t)
    : Math.atan2(b[0] - a[0], b[1] - a[1]);
  return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], yaw };
}

export function angleBetween(a, b, t) {
  const difference = b - a;
  return a + Math.atan2(Math.sin(difference), Math.cos(difference)) * t;
}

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
