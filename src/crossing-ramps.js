// Curb cuts join the authored zebra centerlines to the existing walk polygons.
const dot = ([x, z], [a, b]) => x * a + z * b;
const cross = ([x, z], [a, b]) => x * b - z * a;
const delta = ([x, z], [a, b]) => [x - a, z - b];
const unit = ([x, z]) => {
  const length = Math.hypot(x, z);
  return [x / length, z / length];
};
export const curbRampDepth = 2;
const halfWidth = 0.68;
const shoulder = 0.32;
const width = halfWidth + shoulder;
const rampToe = 0.114;

export const floresCrossings = [
  {
    id: "benigno",
    lane: "337277951",
    center: [3.85, 100.2],
    across: [1, -0.04],
    half: 2.45,
    park: true,
  },
  {
    id: "sucre",
    lane: "567060342",
    center: [-5.5, 107.6],
    across: [0.06, -1],
    half: 2.45,
  },
];

export function curbRampSite(curbs, crossing) {
  const { center } = crossing;
  const axis = unit(crossing.across);
  const sides = [null, null];
  for (const { edge, backs } of curbs) {
    for (let i = 1; i < edge.length; i++) {
      const a = edge[i - 1],
        b = edge[i];
      const segment = delta(b, a);
      const divider = cross(axis, segment);
      if (Math.abs(divider) < 1e-5) continue;
      const relative = delta(a, center);
      const t = cross(relative, segment) / divider;
      const along = cross(relative, axis) / divider;
      if (along < 0 || along > 1 || Math.abs(t) > 4.3 || Math.abs(t) < 0.6)
        continue;
      const side = t < 0 ? 0 : 1;
      if (sides[side] && Math.abs(sides[side].t) <= Math.abs(t)) continue;
      const point = center.map((v, j) => v + axis[j] * t);
      const tangent = unit(segment);
      let inward = [-tangent[1], tangent[0]];
      const back = backs[i - 1].map((v, j) => v + (backs[i][j] - v) * along);
      if (dot(delta(back, point), inward) < 0) inward = inward.map((v) => -v);
      sides[side] = { point, tangent, inward, t };
    }
  }
  if (sides.some((side) => !side)) return [];
  return sides.map(({ point, tangent, inward }) => {
    const top = point.map((v, i) => v + inward[i] * curbRampDepth);
    return { point, tangent, inward, top };
  });
}

export function curbRampLevel(point, base, ramps) {
  let height = base;
  for (const ramp of ramps) {
    const d = delta(point, ramp.point);
    const u = Math.abs(dot(d, ramp.tangent));
    const v = dot(d, ramp.inward);
    if (u > width + 1e-5 || v < -0.055 || v > curbRampDepth) continue;
    const blend = Math.max(0, v / curbRampDepth, (u - halfWidth) / shoulder);
    height = Math.min(height, rampToe + (base - rampToe) * blend);
  }
  return height;
}

function splitFace(points, origin, axis, station) {
  const low = [],
    high = [];
  for (const [i, a] of points.entries()) {
    const b = points[(i + 1) % points.length];
    const da = dot(delta(a, origin), axis) - station;
    const db = dot(delta(b, origin), axis) - station;
    (da < 0 ? low : high).push(a);
    if (da < 0 === db < 0) continue;
    const t = da / (da - db);
    const p = a.map((v, j) => v + (b[j] - v) * t);
    if (da !== 0) (da < 0 ? low : high).push(p);
    if (db !== 0) (db < 0 ? low : high).push(p);
  }
  return [low, high].filter((piece) => piece.length >= 3);
}

// Place mesh vertices at the toe, crest and flares so the grade used by
// the walkers is also present in the actual pavement.
export function curbRampFaces(points, ramps) {
  let pieces = [points];
  for (const { point, tangent, inward } of ramps) {
    const local = points.map((p) => {
      const d = delta(p, point);
      return [dot(d, tangent), dot(d, inward)];
    });
    if (
      local.every(([u]) => u < -width) ||
      local.every(([u]) => u > width) ||
      local.every(([, v]) => v < -0.06) ||
      local.every(([, v]) => v > curbRampDepth)
    )
      continue;
    for (const [axis, cuts] of [
      [tangent, [-width, -halfWidth, halfWidth, width]],
      [inward, [-0.055, 0, curbRampDepth]],
    ]) {
      for (const station of cuts)
        pieces = pieces.flatMap((piece) =>
          splitFace(piece, point, axis, station),
        );
    }
  }
  return pieces;
}

export function curbRampStations(a, b, ramps) {
  const stations = [0, 1];
  for (const { point, tangent, inward } of ramps) {
    if (
      Math.max(
        Math.abs(dot(delta(a, point), inward)),
        Math.abs(dot(delta(b, point), inward)),
      ) > 0.75
    )
      continue;
    const start = dot(delta(a, point), tangent);
    const end = dot(delta(b, point), tangent);
    for (const u of [-width, -halfWidth, halfWidth, width]) {
      const t = (u - start) / (end - start);
      if (t > 0 && t < 1) stations.push(t);
    }
  }
  return stations.sort((a, b) => a - b);
}
