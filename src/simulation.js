import { sitePoint, seeded } from "./geography.js";
import { distance, shortestPath } from "./routes.js";
import { segmentClipper } from "./site-boundary.js";
import { streetPlan } from "./streets.js";
import {
  flagstaffs,
  fountainCenter,
  parkBenches,
  parkBins,
  parkLamps,
  southSeat,
} from "./park-layout.js";
export const advance = (minutes, dt, speed) =>
  (minutes + dt * speed * 0.5) % 1440;
export const strideLength = 0.83;
const stridePerMeter = (2 * Math.PI) / strideLength;

export function walkingPose(pos, yaw, stride = 0, gait = 0) {
  return {
    pos: [...pos],
    prev: [...pos],
    yaw,
    prevYaw: yaw,
    stride,
    prevStride: stride,
    gait,
    prevGait: gait,
    walking: gait > 0,
  };
}

export function previousPose(person) {
  person.prev[0] = person.pos[0];
  person.prev[1] = person.pos[1];
  person.prevYaw = person.yaw;
  person.prevStride = person.stride;
  person.prevGait = person.gait;
}

export function movePose(person, dt, distance, heading) {
  const change = heading - person.yaw;
  const angle = Math.atan2(Math.sin(change), Math.cos(change));
  const limit = dt * 6;
  person.yaw += Math.max(-limit, Math.min(limit, angle));
  person.stride += distance * stridePerMeter;
  person.walking = distance > 0.00001;
  const cadence = Math.min(1, distance / (dt * 0.83));
  person.gait += (cadence - person.gait) * Math.min(1, dt * 9);
}
export function walkTo(person, target, dt, pace = person.pace, obstacles = []) {
  const dx = target[0] - person.pos[0];
  const dz = target[1] - person.pos[1];
  const remaining = Math.hypot(dx, dz);
  let travel = Math.min(remaining, pace * dt);
  if (remaining <= 1e-6) {
    movePose(person, dt, 0, person.yaw);
    return true;
  }
  if (travel > 0 && obstacles.length) {
    const x = (dx * travel) / remaining,
      z = (dz * travel) / remaining;
    let clear = 1;
    for (const other of obstacles) {
      if (other.active === false) continue;
      const sx = other.pos[0] - person.pos[0],
        sz = other.pos[1] - person.pos[1];
      if (Math.abs(sx) > 0.65 || Math.abs(sz) > 0.65) continue;
      clear = Math.min(
        clear,
        discEntry(x, z, travel ** 2, sx, sz, bodyClearance),
      );
    }
    travel *= clear;
  }
  person.pos[0] += (dx * travel) / remaining;
  person.pos[1] += (dz * travel) / remaining;
  movePose(person, dt, travel, Math.atan2(dx, dz));
  return travel === remaining;
}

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
      const segment = clipPark(points[i - 1], points[i], 1.42);
      if (!segment) continue;
      const [a, b] = segment.map(node);
      if (a === b || a.links.includes(b)) continue;
      a.links.push(b);
      b.links.push(a);
    }
  }
  return [...nodes.values()];
}
const lateralLimit = 1.08;
const bodyClearance = 0.42;
const blend = (a, b, t) => a + (b - a) * t;
const benches = parkBenches.map(([x, z, angle]) => {
  const yaw = (angle * Math.PI) / 180;
  return { x, z, c: Math.cos(yaw), s: Math.sin(yaw) };
});
const fixtures = [
  ...[...flagstaffs, ...parkLamps, ...parkBins].map(([x, z]) => [x, z, 0.37]),
  [...southSeat, 2.32],
  [...fountainCenter, 4.98],
];

function updatePosition(p, nx, nz, dt) {
  // Blend the normal through a turn. The same forward movement should never
  // jump the pedestrian sideways at the seam between two mapped segments.
  const x = nx * p.lateral - p.sideX;
  const z = nz * p.lateral - p.sideZ;
  const smoothing = Math.min(
    1,
    dt * 6,
    (dt * 0.93) / Math.max(0.001, Math.hypot(x, z)),
  );
  p.sideX += x * smoothing;
  p.sideZ += z * smoothing;
  p.pos[0] = blend(p.a.p[0], p.b.p[0], p.t) + p.sideX;
  p.pos[1] = blend(p.a.p[1], p.b.p[1], p.t) + p.sideZ;
}

function discEntry(dx, dz, lengthSquared, sx, sz, radius) {
  const along = sx * dx + sz * dz;
  if (along <= 0) return 1;
  const gap = sx * sx + sz * sz - radius ** 2;
  const hit = along ** 2 - lengthSquared * gap;
  return hit >= 0 ? Math.max(0, (along - Math.sqrt(hit)) / lengthSquared) : 1;
}

function benchEntry(bench, x, z, dx, dz) {
  const sx = x - bench.x,
    sz = z - bench.z;
  if (Math.abs(sx) > 1.5 + Math.abs(dx) || Math.abs(sz) > 1.5 + Math.abs(dz))
    return 1;
  const { c, s } = bench;
  const u = sx * c - sz * s,
    v = sx * s + sz * c;
  const du = dx * c - dz * s,
    dv = dx * s + dz * c;
  let entry = 0,
    exit = 1;
  for (const [at, travel, bound] of [
    [u, du, 1.26],
    [v, dv, 0.52],
  ]) {
    if (Math.abs(travel) < 1e-8) {
      if (Math.abs(at) >= bound) return 1;
      continue;
    }
    const a = (-bound - at) / travel,
      b = (bound - at) / travel;
    entry = Math.max(entry, Math.min(a, b));
    exit = Math.min(exit, Math.max(a, b));
  }
  return exit - entry > 1e-8 ? entry : 1;
}

function clearStep(person, people, index) {
  const dx = person.pos[0] - person.prev[0];
  const dz = person.pos[1] - person.prev[1];
  const lengthSquared = dx * dx + dz * dz;
  if (lengthSquared < 1e-12) return 1;
  let fraction = 1;
  const [px, pz] = person.prev;
  for (const bench of benches)
    fraction = Math.min(fraction, benchEntry(bench, px, pz, dx, dz));
  for (const [x, z, radius] of fixtures) {
    const sx = x - px,
      sz = z - pz;
    if (Math.abs(sx) > radius + 0.1 || Math.abs(sz) > radius + 0.1) continue;
    fraction = Math.min(
      fraction,
      discEntry(dx, dz, lengthSquared, sx, sz, radius),
    );
  }
  // Sweep between the last and proposed footprints. Earlier walkers have
  // already moved and later ones are still at the start of the same tick.
  for (let i = 0; i < people.length; i++) {
    if (i === index) continue;
    const [x, z] = people[i].pos;
    const sx = x - px,
      sz = z - pz;
    if (Math.abs(sx) > 0.6 || Math.abs(sz) > 0.6) continue;
    fraction = Math.min(
      fraction,
      discEntry(dx, dz, lengthSquared, sx, sz, bodyClearance),
    );
  }
  return fraction;
}

export function population(graph, count) {
  const rand = seeded(1920);
  const people = [];
  const gates = graph.filter((n) => n.links.length === 1);
  const goals = gates.length > 1 ? gates : graph.filter((n) => n.links.length);
  const reserved = new Map(goals.map((gate) => [gate, 0]));
  const edges = [];
  let total = 0;
  for (const a of graph) {
    for (const b of a.links) {
      total += distance(a.p, b.p);
      edges.push({ a, b, end: total });
    }
  }

  function plan(person, start) {
    if (person.goal) reserved.set(person.goal, reserved.get(person.goal) - 1);
    person.goal = null;
    const choices = goals
      .filter((gate) => gate !== start)
      .map((gate) => ({
        gate,
        score:
          reserved.get(gate) +
          rand() * 2 +
          (distance(start.p, gate.p) < 17 ? 1.35 : 0),
      }))
      .sort((a, b) => a.score - b.score);
    for (const { gate } of choices) {
      const route = shortestPath(start, gate, (node) =>
        node.links.map((next) => {
          const length = distance(node.p, next.p);
          const traffic = people.filter(
            (p) => p.a === node && p.b === next,
          ).length;
          return [next, length + Math.min(traffic, 3) * Math.min(length, 3)];
        }),
      );
      if (!route?.length) continue;
      person.goal = gate;
      reserved.set(gate, reserved.get(gate) + 1);
      return route;
    }
    return [];
  }

  for (let i = 0; i < count && edges.length; i++) {
    // One initial walker per interval of network length prevents dense
    // stacks at startup while allowing the rest of the schedule to vary.
    const sample = ((i + rand()) * total) / count;
    const { a, b, end } = edges.find((edge) => edge.end >= sample);
    const dx = b.p[0] - a.p[0],
      dz = b.p[1] - a.p[1];
    const length = Math.hypot(dx, dz);
    const offset = 0.46 + rand() * 0.54;
    const t = 1 - (end - sample) / length;
    const sideX = (-dz / length) * offset;
    const sideZ = (dx / length) * offset;
    const person = {
      a,
      b,
      t,
      offset,
      lateral: offset,
      sideX,
      sideZ,
      rate: 0.86 + rand() * 0.51,
      pace: 0,
      wait: 0,
      goal: null,
      ...walkingPose(
        [blend(a.p[0], b.p[0], t) + sideX, blend(a.p[1], b.p[1], t) + sideZ],
        Math.atan2(dx, dz),
        rand() * Math.PI * 2,
        1,
      ),
    };
    person.pace = person.rate;
    person.route = plan(person, b);
    people.push(person);
  }

  const nearby = people.map(() => ({ x: 0, z: 0, pace: 0, yaw: 0 }));
  const probes = [0.36, 0.7, lateralLimit];
  const evasions = [
    [0, -0.78],
    [0, 0.78],
    [-0.64, -0.52],
    [-0.64, 0.52],
    [-0.7, 0],
  ];
  return {
    people,
    arrivals: 0,
    step(dt) {
      people.forEach((person, i) => {
        previousPose(person);
        const sample = nearby[i];
        sample.x = person.pos[0];
        sample.z = person.pos[1];
        sample.pace = person.pace;
        sample.yaw = person.yaw;
      });

      for (const [i, p] of people.entries()) {
        if (p.wait > 0) {
          p.wait = Math.max(0, p.wait - dt);
          movePose(p, dt, 0, p.yaw);
          continue;
        }
        if (p.t >= 1) {
          if (!p.route.length) p.route = plan(p, p.b);
          if (!p.route.length) {
            movePose(p, dt, 0, p.yaw);
            continue;
          }
          p.a = p.b;
          p.b = p.route.shift();
          p.t = 0;
        }

        const dx = p.b.p[0] - p.a.p[0],
          dz = p.b.p[1] - p.a.p[1];
        const length = Math.hypot(dx, dz);
        const fx = dx / length,
          fz = dz / length;
        const nx = -fz,
          nz = fx;
        const ahead = [];
        for (let j = 0; j < nearby.length; j++) {
          if (j === i) continue;
          const other = nearby[j];
          const x = other.x - p.prev[0],
            z = other.z - p.prev[1];
          if (Math.abs(x) > 2.6 || Math.abs(z) > 2.6) continue;
          const along = x * fx + z * fz;
          if (along < -0.18 || along > 2.55) continue;
          const alignment = Math.sin(other.yaw) * fx + Math.cos(other.yaw) * fz;
          ahead.push({
            along,
            side: x * nx + z * nz + p.sideX * nx + p.sideZ * nz,
            pace: Math.max(0, other.pace * alignment),
            alignment,
            priority: j < i,
          });
        }

        // Select a side of the current corridor when catching up to a
        // slower walker. A small continuity penalty keeps both people from
        // oscillating between sides as they come abreast.
        let target = p.offset;
        let best = Infinity;
        const side = p.sideX * nx + p.sideZ * nz;
        const nearBenches = benches.filter(
          ({ x, z }) =>
            Math.abs(x - p.prev[0]) < 3.2 && Math.abs(z - p.prev[1]) < 3.2,
        );
        for (const lane of [p.offset, p.lateral, ...probes]) {
          let cost =
            0.09 * Math.abs(lane - p.offset) +
            0.14 * Math.abs(lane - p.lateral);
          for (const bench of nearBenches) {
            const x = p.prev[0] + nx * (lane - side);
            const z = p.prev[1] + nz * (lane - side);
            cost += (1 - benchEntry(bench, x, z, fx * 1.9, fz * 1.9)) * 2;
          }
          for (const other of ahead) {
            if (other.pace >= p.rate - 0.045 && other.along > 0.81) continue;
            const lateralGap = Math.abs(lane - other.side);
            cost += Math.max(0, 0.73 - lateralGap) * (2.65 - other.along);
          }
          if (cost < best) {
            best = cost;
            target = lane;
          }
        }
        p.lateral += Math.max(
          -dt * 0.92,
          Math.min(dt * 0.92, target - p.lateral),
        );
        let pace = p.rate;
        for (const other of ahead) {
          const gap = Math.abs(other.side - side);
          if (other.along <= 0.09 || gap >= 0.52) continue;
          // The two directions have distinct sides. Where routes overlap at
          // a turn, yield in a deterministic order so both can keep moving.
          if (other.alignment < 0.55 && !other.priority) continue;
          const room = Math.max(
            0,
            other.along - Math.sqrt(0.52 ** 2 - gap ** 2),
          );
          const minimum = other.along > 0.7 ? 0 : p.rate * 0.14;
          pace = Math.min(pace, Math.max(minimum, other.pace + room * 1.65));
        }
        const travel = Math.min((1 - p.t) * length, pace * dt);
        const lastT = p.t,
          lastX = p.sideX,
          lastZ = p.sideZ;
        p.t += travel / length;
        updatePosition(p, nx, nz, dt);
        let fraction = clearStep(p, people, i);
        if (fraction < 0.35) {
          // At a turn, turning towards the next edge may put the desired
          // side behind another person. First find room beside them.
          const lateral = lastX * nx + lastZ * nz;
          const nextX = p.pos[0],
            nextZ = p.pos[1];
          let backtrack = 0;
          let escape = 0;
          let room = 0;
          for (const [back, sideways] of evasions) {
            const move = sideways * dt;
            const retreat = back * dt;
            if (Math.abs(lateral + move) > lateralLimit) continue;
            if (lastT * length + retreat < 0) continue;
            p.pos[0] = p.prev[0] + nx * move + fx * retreat;
            p.pos[1] = p.prev[1] + nz * move + fz * retreat;
            const available = clearStep(p, people, i);
            if (available > room) {
              room = available;
              escape = move;
              backtrack = retreat;
            }
          }
          if (room > 0.45) {
            p.t = lastT + backtrack / length;
            p.pos[0] = p.prev[0] + nx * escape + fx * backtrack;
            p.pos[1] = p.prev[1] + nz * escape + fz * backtrack;
            p.sideX = lastX + nx * escape;
            p.sideZ = lastZ + nz * escape;
            p.lateral = lateral + escape;
            fraction = room;
          } else {
            p.pos[0] = nextX;
            p.pos[1] = nextZ;
          }
        }
        const speedLimit =
          (p.rate * 1.17 * dt) /
          Math.max(
            0.001,
            Math.hypot(p.pos[0] - p.prev[0], p.pos[1] - p.prev[1]),
          );
        fraction = Math.min(fraction, speedLimit);
        p.pace = Math.max(0, ((p.t - lastT) * length * fraction) / dt);
        p.t = blend(lastT, p.t, fraction);
        p.sideX = blend(lastX, p.sideX, fraction);
        p.sideZ = blend(lastZ, p.sideZ, fraction);
        p.pos[0] = blend(p.prev[0], p.pos[0], fraction);
        p.pos[1] = blend(p.prev[1], p.pos[1], fraction);
        const movedX = p.pos[0] - p.prev[0],
          movedZ = p.pos[1] - p.prev[1];
        const toward = Math.atan2(fx, fz);
        const slide = movedX * nx + movedZ * nz;
        const angle = Math.atan2(-slide, Math.max(0.045, travel * fraction));
        movePose(
          p,
          dt,
          Math.hypot(movedX, movedZ),
          toward + Math.max(-0.33, Math.min(0.33, angle)),
        );
        if (p.t >= 1 - 1e-9 && !p.route.length) {
          p.t = 1;
          p.pace = 0;
          p.wait = 0.8 + rand() * 1.85;
          this.arrivals++;
        }
        if (p.t >= 1 - 1e-9) p.t = 1;
      }
    },
  };
}
