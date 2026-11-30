import { sample, track } from "./routes.js";

export const busSize = { length: 9.44, width: 2.34, ground: 0.13 };
export const boardingStop = [104.68, 85.05];

const loopIds = ["337277981", "337277970", "337277951", "337277973"];
const berthOffset = 1.19;
const passingOffset = -1.15;
const parallel = 10.5;
const taper = 9.5;
const busExtra = busSize.length / 2 - 2.1;

function busTurn(lane, out) {
  const radius = 7;
  const entry = lane.end - busExtra;
  const begin = lane.line.length - radius;
  const a = sample(lane.line, begin);
  const b = sample(out.line, radius);
  const arm = radius * 0.55;
  const control = (pose, sign) => [
    pose.p[0] + sign * arm * Math.sin(pose.yaw),
    pose.p[1] + sign * arm * Math.cos(pose.yaw),
  ];
  const p = control(a, 1),
    q = control(b, -1);
  const leading = lane.line.lengths.filter((s) => s > entry && s < begin);
  const points = [entry, ...leading].map((s) => sample(lane.line, s).p);
  const headings = [entry, ...leading].map((s) => sample(lane.line, s).yaw);
  for (let i = 0; i <= 32; i++) {
    const t = i / 32,
      u = 1 - t;
    points.push(
      a.p.map(
        (n, j) =>
          n * u ** 3 +
          3 * p[j] * u * u * t +
          3 * q[j] * u * t * t +
          b.p[j] * t ** 3,
      ),
    );
    const tangent = a.p.map(
      (n, j) =>
        (p[j] - n) * u * u +
        2 * (q[j] - p[j]) * u * t +
        (b.p[j] - q[j]) * t * t,
    );
    headings.push(Math.atan2(tangent[0], tangent[1]));
  }
  return { out, entry, exit: radius, line: track(points, headings) };
}

export function tourRoute(graph) {
  const lanes = loopIds.map((id) =>
    graph.lanes.find((lane) => lane.key === id),
  );
  const lane = lanes[0];
  // Dock beside the previously modeled passenger waiting point at El Sagrario.
  const fraction =
    (lane.a.p[1] - boardingStop[1]) / (lane.a.p[1] - lane.b.p[1]);
  const station = lane.line.length * fraction;
  const turns = new Map(
    lanes.map((l, i) => [l, busTurn(l, lanes[(i + 1) % lanes.length])]),
  );
  return { lanes, lane, station, turns };
}

export function inBerth(route, lane, s) {
  return (
    route && lane === route.lane && Math.abs(s - route.station) <= parallel
  );
}

export function tourLanePose(route, lane, s, bus) {
  const pose = sample(lane.line, s);
  if (!route || lane !== route.lane) return pose;
  const offset = bus ? berthOffset : passingOffset;
  const distance = Math.abs(s - route.station) - parallel;
  const t = 1 - Math.max(0, Math.min(1, distance / taper));
  const side = t * t * (3 - 2 * t) * offset;
  // Right-hand bay for the bus and a through track on its left.
  pose.p[0] -= Math.cos(pose.yaw) * side;
  pose.p[1] += Math.sin(pose.yaw) * side;
  return pose;
}
