import { seeded, sitePoint } from "./geography.js";
import { clipSegment } from "./site-boundary.js";
import { distance, shortestPath } from "./routes.js";

export const managedStreet = "337277951"; // Benigno Malo, Bolívar → Sucre
export const capacity = 32;
const gap = 5.5;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function track(points) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++)
    lengths.push(lengths[i - 1] + distance(points[i - 1], points[i]));
  return { points, lengths, length: lengths.at(-1) };
}
function sample(line, s) {
  let i = 1;
  while (i < line.lengths.length - 1 && line.lengths[i] < s) i++;
  const a = line.points[i - 1],
    b = line.points[i];
  const t = Math.max(
    0,
    Math.min(
      1,
      (s - line.lengths[i - 1]) / (line.lengths[i] - line.lengths[i - 1]),
    ),
  );
  return { p: mix(a, b, t), yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
}
export function roadGraph(ways) {
  const nodes = new Map(),
    lanes = [];
  function node(p) {
    const key = p.map((x) => x.toFixed(2)).join("/");
    if (!nodes.has(key))
      nodes.set(key, { p, input: [], out: [], turns: new Map() });
    return nodes.get(key);
  }
  for (const w of ways) {
    if (
      w.t.highway !== "residential" ||
      w.t.oneway !== "yes" ||
      [w.t.access, w.t.motor_vehicle].some((a) => ["no", "private"].includes(a))
    )
      continue;
    const coords = w.p.map(sitePoint),
      points = [];
    for (let i = 1; i < coords.length; i++) {
      const segment = clipSegment(coords[i - 1], coords[i], 2.5);
      if (!segment || distance(...segment) < 0.01) continue;
      if (!points.length) points.push(segment[0]);
      points.push(segment[1]);
    }
    if (points.length < 2) continue;
    const line = track(points),
      a = node(points[0]),
      b = node(points.at(-1));
    const lane = { id: w.id, name: w.t.name, a, b, line };
    lanes.push(lane);
    a.out.push(lane);
    b.input.push(lane);
  }
  for (const lane of lanes) {
    const inset = Math.min(3.5, lane.line.length * 0.25);
    lane.start = lane.a.input.length ? inset : 0;
    lane.end = lane.line.length - (lane.b.out.length ? inset : 0);
  }
  for (const lane of lanes) {
    const n = lane.b,
      turns = new Map();
    n.turns.set(lane, turns);
    for (const out of n.out) {
      const a = sample(lane.line, lane.end).p,
        b = sample(out.line, out.start).p;
      turns.set(
        out,
        track(
          Array.from({ length: 9 }, (_, i) => {
            const t = i / 8;
            return mix(mix(a, n.p, t), mix(n.p, b, t), t);
          }),
        ),
      );
    }
  }
  return {
    lanes,
    entries: lanes.filter((l) => !l.a.input.length),
    exits: [...nodes.values()].filter((n) => !n.out.length),
  };
}

export function traffic(graph) {
  const random = seeded(1984),
    cars = [],
    history = [],
    reservations = new Map();
  let elapsed = 0,
    nextSpawn = 0,
    serial = 0,
    completed = 0,
    closed = false,
    demand = "normal";
  const allowed = (l) => !closed || l.id !== managedStreet;
  function route(start, goal) {
    const nodes = shortestPath(start, goal, (n) =>
      n.out.filter(allowed).map((l) => [l.b, l.line.length]),
    );
    if (!nodes) return null;
    return nodes.map((n, i) =>
      (i ? nodes[i - 1] : start).out.find((l) => l.b === n && allowed(l)),
    );
  }
  function itinerary(start, goal) {
    const goals = goal
      ? [goal, ...graph.exits.filter((n) => n !== goal)]
      : [...graph.exits];
    if (!goal) {
      const idx = Math.floor(random() * goals.length);
      goals.push(...goals.splice(0, idx));
    }
    for (const dest of goals) {
      const path = route(start, dest);
      if (path) return { dest, path };
    }
    return null;
  }
  function clearance(lane, s, except) {
    let room = Infinity;
    for (const c of cars) {
      if (c === except || c.lane !== lane) continue;
      const front = c.turn ? lane.end + c.s : c.s;
      if (front >= s) room = Math.min(room, front - s - gap);
    }
    return Math.max(0, room);
  }
  function spawn() {
    if (cars.length >= capacity) return;
    const entries = graph.entries.filter(
      (l) => allowed(l) && clearance(l, l.start) > 0,
    );
    if (!entries.length) return;
    const lane = entries[Math.floor(random() * entries.length)],
      trip = itinerary(lane.b);
    if (!trip) return;
    const pose = sample(lane.line, lane.start);
    cars.push({
      id: serial++,
      lane,
      ...trip,
      s: lane.start,
      speed: 2,
      cruise: 4 + random() * 2.5,
      taxi: random() < 0.34,
      pose,
      prev: pose,
      turn: null,
      waitingSince: null,
    });
  }
  function repath() {
    for (const car of cars) {
      // A turn already in progress has committed to its receiving lane.
      const lane = car.turn?.out ?? car.lane;
      const trip = itinerary(lane.b, car.dest);
      if (trip) Object.assign(car, trip);
    }
  }
  function apply(settings) {
    closed = settings.closed;
    demand = settings.demand;
    repath();
  }
  function change(settings) {
    const next = { closed, demand, ...settings };
    if (next.closed === closed && next.demand === demand) return;
    history.push({ closed, demand });
    apply(next);
  }
  function step(dt, wet = 0) {
    elapsed += dt;
    nextSpawn -= dt;
    if (nextSpawn <= 0) {
      spawn();
      nextSpawn =
        { baja: 7, normal: 3.6, alta: 1.7 }[demand] * (0.8 + random() * 0.4);
    }
    for (const [node, car] of reservations) {
      if (!car.turn && (car.s - car.lane.start >= 2.4 || !cars.includes(car)))
        reservations.delete(node);
    }
    for (const c of [...cars]) {
      c.prev = c.pose;
      if (c.turn) {
        c.s = Math.min(c.turn.line.length, c.s + dt * 3.6);
        c.pose = sample(c.turn.line, c.s);
        if (c.s === c.turn.line.length) {
          c.lane = c.turn.out;
          c.s = c.lane.start;
          c.turn = null;
          c.speed = 3.6;
        }
        continue;
      }
      const room = clearance(c.lane, c.s, c);
      const remaining = c.lane.end - c.s;
      if (remaining < 0.001) {
        if (!c.path.length) {
          cars.splice(cars.indexOf(c), 1);
          completed++;
          continue;
        }
        c.speed = 0;
        c.waitingSince ??= elapsed;
        const n = c.lane.b,
          out = c.path[0];
        if (
          reservations.has(n) ||
          clearance(out, out.start) < 1 ||
          elapsed - c.waitingSince < 0.55
        )
          continue;
        const earlier = cars.some(
          (other) =>
            other !== c &&
            other.lane.b === n &&
            other.waitingSince !== null &&
            other.waitingSince < c.waitingSince &&
            other.path.length &&
            clearance(other.path[0], other.path[0].start) >= 1,
        );
        if (earlier) continue;
        reservations.set(n, c);
        c.turn = { out, line: n.turns.get(c.lane).get(out) };
        c.path.shift();
        c.s = 0;
        c.waitingSince = null;
        continue;
      }
      const target = Math.min(
        c.cruise * (1 - 0.22 * wet),
        Math.sqrt(5 * room),
        Math.sqrt(5 * remaining) + 0.25,
      );
      c.speed = Math.min(target, c.speed + 2.2 * dt);
      c.s += Math.min(c.speed * dt, remaining, room);
      c.pose = sample(c.lane.line, c.s);
    }
  }
  return {
    cars,
    step,
    change,
    undo() {
      if (history.length) apply(history.pop());
    },
    reset() {
      history.length = 0;
      apply({ closed: false, demand: "normal" });
    },
    get settings() {
      return { closed, demand, canUndo: !!history.length };
    },
    get draining() {
      return cars.some(
        (c) => c.lane.id === managedStreet || c.turn?.out.id === managedStreet,
      );
    },
    get completed() {
      return completed;
    },
  };
}
