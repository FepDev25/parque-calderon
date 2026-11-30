// The southeast cut includes Teatro Sucre. The southwest extends to the rear
// wall of El Carmen and the mouth of Padre Aguirre by San Francisco.
export const perimeter = [
  [-134.0, -36.5],
  [140.5, -36.5],
  [174, 79],
  [174, 151],
  [144, 165],
  [20, 171],
  [-101.5, 174.3],
  [-148.5, 163.8],
  [-150, 133],
  [-140.0, 9],
];
function distances([p, q]) {
  const x = q[0] - p[0],
    z = q[1] - p[1],
    length = Math.hypot(x, z);
  return (v) => (x * (v[1] - p[1]) - z * (v[0] - p[0])) / length;
}
const planesFor = (boundary) =>
  boundary.map((p, i) => distances([p, boundary[(i + 1) % boundary.length]]));
const planes = planesFor(perimeter);
export function isSection(a, b) {
  return planes.some((d) => Math.abs(d(a)) < 0.015 && Math.abs(d(b)) < 0.015);
}
// Every edge of a convex boundary supplies one inward-facing clipping plane.
export function polygonClipper(boundary) {
  const edges = planesFor(boundary);
  return (polygon, inset = 0) => {
    let clipped = polygon;
    for (const distance of edges) {
      const next = [];
      for (let j = 0; j < clipped.length; j++) {
        const a = clipped[j];
        const b = clipped[(j + 1) % clipped.length];
        const da = distance(a) - inset;
        const db = distance(b) - inset;
        if (da >= 0) next.push(a);
        if (da >= 0 !== db >= 0) {
          const t = da / (da - db);
          next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
      }
      clipped = next;
    }
    return clipped;
  };
}
export const clipToSite = polygonClipper(perimeter);

// Clip a directed centerline without moving a junction or reversing the traffic.
export function segmentClipper(boundary) {
  const edges = planesFor(boundary);
  return (a, b, inset = 0) => {
    let start = 0;
    let end = 1;
    for (const distance of edges) {
      const from = distance(a) - inset;
      const to = distance(b) - inset;
      if (from < 0 && to < 0) return null;
      if (from < 0) start = Math.max(start, from / (from - to));
      if (to < 0) end = Math.min(end, from / (from - to));
    }
    if (start >= end) return null;
    const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    return [at(start), at(end)];
  };
}
export const clipSegment = segmentClipper(perimeter);
