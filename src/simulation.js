import { sitePoint, seeded } from "./geography.js";
import { distance, shortestPath } from "./routes.js";
import { segmentClipper } from "./site-boundary.js";
import { streetPlan } from "./streets.js";
export const advance = (minutes, dt, speed) =>
  (minutes + dt * speed * 0.5) % 1440;
export function pedestrianGraph(
  ways,
  boundary = streetPlan(ways).parkBoundary,
) {
  const nodes = new Map();
  const clipPark = segmentClipper(boundary);
  function node(p) {
    const id = p.map((v) => v.toFixed(4)).join("/");
    if (!nodes.has(id)) nodes.set(id, { p, links: [] });
    return nodes.get(id);
  }
  // End at the park gates. The remaining short crossing ways lead into the carriageway.
  for (const w of ways.filter(
    (w) =>
      w.t.highway === "footway" &&
      w.t.footway !== "crossing" &&
      (w.id.startsWith("12965139") || w.id === "1081353722"),
  )) {
    const points = w.p.map(sitePoint);
    for (let i = 1; i < points.length; i++) {
      const segment = clipPark(points[i - 1], points[i], 0.8);
      if (!segment) continue;
      const [a, b] = segment.map(node);
      if (a === b || a.links.includes(b)) continue;
      a.links.push(b);
      b.links.push(a);
    }
  }
  return [...nodes.values()];
}
function position(p, travel = Infinity) {
  const dx = p.b.p[0] - p.a.p[0],
    dz = p.b.p[1] - p.a.p[1],
    len = Math.hypot(dx, dz);
  const targetX = (-dz / len) * p.offset,
    targetZ = (dx / len) * p.offset;
  const blend = Math.min(1, travel * 1.8);
  p.sideX = (p.sideX ?? targetX) * (1 - blend) + targetX * blend;
  p.sideZ = (p.sideZ ?? targetZ) * (1 - blend) + targetZ * blend;
  return [p.a.p[0] + dx * p.t + p.sideX, p.a.p[1] + dz * p.t + p.sideZ];
}
export function population(graph, count) {
  const rand = seeded(1920),
    people = [],
    goals = graph.filter((n) => n.links.length !== 2),
    routes = new Map();
  function plan(start) {
    let choices = goals.filter((g) => distance(start.p, g.p) > 18);
    if (!choices.length) choices = goals.filter((g) => g !== start);
    const goal = choices[Math.floor(rand() * choices.length)];
    if (!routes.has(start)) routes.set(start, new Map());
    const cache = routes.get(start);
    if (!cache.has(goal))
      cache.set(
        goal,
        shortestPath(start, goal, (n) =>
          n.links.map((b) => [b, distance(n.p, b.p)]),
        ),
      );
    return [...(cache.get(goal) ?? [])];
  }
  let total = 0;
  const edges = graph.flatMap((a) =>
    a.links.map((b) => {
      total += distance(a.p, b.p);
      return { a, b, end: total };
    }),
  );
  for (let i = 0; i < count; i++) {
    const sample = rand() * total,
      { a, b } = edges.find((e) => e.end >= sample);
    const p = {
      a,
      b,
      t: rand(),
      rate: 0.88 + rand() * 0.56,
      offset: 0.27 + rand() * 0.25,
      wait: 0,
      route: plan(b),
      stride: rand() * 6,
      walking: true,
    };
    p.pos = position(p);
    p.prev = [...p.pos];
    people.push(p);
  }
  return {
    people,
    arrivals: 0,
    step(dt) {
      const cells = new Map(),
        key = (x, z) => Math.floor(x / 1.5) + "/" + Math.floor(z / 1.5);
      const cell = (p) => {
        const k = key(...p.pos);
        if (!cells.has(k)) cells.set(k, []);
        return cells.get(k);
      };
      for (const p of people) cell(p).push(p);
      for (const p of people) {
        p.prev = p.pos;
        p.walking = false;
        if (p.wait > 0) {
          p.wait = Math.max(0, p.wait - dt);
          continue;
        }
        if (p.t >= 1) {
          if (!p.route.length) p.route = plan(p.b);
          if (!p.route.length) continue;
          p.a = p.b;
          p.b = p.route.shift();
          p.t = 0;
        }
        const dx = p.b.p[0] - p.a.p[0],
          dz = p.b.p[1] - p.a.p[1],
          len = Math.hypot(dx, dz);
        let pace = p.rate;
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++)
            for (const other of cells.get(
              key(p.pos[0] + i * 1.5, p.pos[1] + j * 1.5),
            ) ?? []) {
              if (other === p) continue;
              const heading =
                (other.b.p[0] - other.a.p[0]) * dx +
                (other.b.p[1] - other.a.p[1]) * dz;
              if (heading <= 0) continue;
              const x = other.pos[0] - p.pos[0],
                z = other.pos[1] - p.pos[1],
                ahead = (dx * x + dz * z) / len;
              if (
                ahead <= 0 ||
                ahead > 1.35 ||
                Math.abs(dx * z - dz * x) / len > 0.45
              )
                continue;
              pace = Math.min(
                pace,
                p.rate * Math.max(0, (ahead - 0.42) / 0.93),
              );
            }
        const travel = Math.min(1 - p.t, (pace * dt) / len);
        p.t += travel;
        p.walking = travel > 0.00001;
        p.stride += travel * len * 6.5;
        p.pos = position(p, travel * len);
        if (p.t >= 1 && !p.route.length) {
          p.wait = 2 + rand() * 6;
          this.arrivals++;
        }
      }
    },
  };
}
