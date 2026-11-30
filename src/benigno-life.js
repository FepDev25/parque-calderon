import { benignoWalks } from "./benigno-layout.js";
import {
  cathedralLanding,
  cathedralNorthPortal,
  cathedralSouthPortal,
} from "./cathedral-layout.js";
import { movePose, previousPose, walkingPose, walkTo } from "./simulation.js";
import { segmentClipper } from "./site-boundary.js";
import { sidewalkHeight } from "./streets.js";

const cast = [
  "young", "cholaDiaria", "olderWalker", "worker", "student", "visitor",
  "shopper", "familyVisitor", "courier", "guide", "reader", "offShift",
];
const clipJunction = segmentClipper([
  [-10.25, 47.1], [-4.86, 47.1], [-4.86, 49.85], [-10.25, 49.85],
]);

export function benignoWalkLevel([x, z]) {
  const north = cathedralNorthPortal;
  const south = cathedralSouthPortal;
  if (x > -9 && x < -6.8 && z >= north.z && z <= south.z) {
    const t = Math.min(1, (z - north.z) / north.depth, (south.z - z) / south.depth);
    return sidewalkHeight + (cathedralLanding - sidewalkHeight) * t;
  }
  return z > 46.42 && z < 52.3 && x < -1.25 ? sidewalkHeight + 0.006 : sidewalkHeight;
}

export function benignoWalkers(obstacles = []) {
  const walkers = benignoWalks.flatMap(({ points, count, pace }, route) => {
    let total = 0;
    const segments = [];
    function segment(start, end, shared) {
      const dx = end[0] - start[0], dz = end[1] - start[1];
      const length = Math.hypot(dx, dz);
      if (length < 1e-6) return;
      total += length;
      segments.push({ start, target: end, dx, dz, length, end: total, shared });
    }
    points.forEach((start, i) => {
      const end = points[(i + 1) % points.length];
      const shared = clipJunction(start, end);
      if (!shared) {
        segment(start, end, false);
        return;
      }
      segment(start, shared[0], false);
      segment(shared[0], shared[1], true);
      segment(shared[1], end, false);
    });
    return Array.from({ length: count }, (_, i) => {
      const offset = (i + 0.23 + (i % 3) * 0.12) * total / count;
      const index = segments.findIndex(({ end }) => end > offset);
      const { start, dx, dz, length, end } = segments[index];
      const t = 1 - (end - offset) / length;
      const point = [start[0] + dx * t, start[1] + dz * t];
      const person = {
        ...walkingPose(point, Math.atan2(dx, dz), i * 0.78, 1),
        height: benignoWalkLevel(point),
        profile: cast[(i * 5 + route * 3) % cast.length],
      };
      return { person, segments, index, route, pace, crossing: segments[index].shared, waiting: 0 };
    });
  });
  const people = walkers.map(({ person }) => person);
  for (const walker of walkers)
    walker.neighbors = [...people.filter((person) => person !== walker.person), ...obstacles];
  return {
    people,
    step(dt, wet) {
      const occupied = walkers.find(({ crossing }) => crossing);
      let firstInLine = null;
      for (const walker of walkers) {
        if (!walker.segments[walker.index].shared || walker.crossing) continue;
        walker.waiting += dt;
        if (!firstInLine || walker.waiting > firstInLine.waiting)
          firstInLine = walker;
      }
      // Give the perpendicular stream a turn once the current group clears.
      const allowed = occupied
        ? !firstInLine || occupied.route === firstInLine.route ? occupied.route : null
        : firstInLine?.route;
      for (const walker of walkers) {
        const { person, route, segments, pace, neighbors } = walker;
        const { shared, target } = segments[walker.index];
        previousPose(person);
        person.prevHeight = person.height;
        if (shared && !walker.crossing && allowed !== route) {
          movePose(person, dt, 0, person.yaw);
          continue;
        }
        if (shared && !walker.crossing) {
          walker.crossing = true;
          walker.waiting = 0;
        }
        if (walkTo(person, target, dt, pace * (1 - wet * 0.13), neighbors)) {
          walker.index = (walker.index + 1) % segments.length;
          walker.crossing &&= segments[walker.index].shared;
        }
        person.height = benignoWalkLevel(person.pos);
      }
    },
  };
}
