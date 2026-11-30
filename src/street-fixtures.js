// Approximate placements interpreted from the August 2022 circuit in REFERENCES.md.
// Coordinates are anchors on the modeled curb. Each face takes the heading of
// its incoming lane, so the lenses are visible to approaching drivers.
// Offsets coordinate the paired approaches around the modelled loop.
export const signalTiming = { green: 18, amber: 2, clearance: 1.5 };
const halfCycle = signalTiming.green + signalTiming.amber + signalTiming.clearance;

export const signals = [
  {
    offset: 0,
    poles: [
      { curb: [3.55, 3.5], faces: ["49217102"] },
      { curb: [-3.4, 3.5], faces: ["337277970"], cabinet: true },
    ],
  },
  {
    offset: 0,
    poles: [{ curb: [1, 105.06], faces: ["337277951", "567060342"] }],
  },
  {
    offset: halfCycle,
    poles: [
      { curb: [100.9, -1.61], faces: ["40668087"], cameras: 2, oneWay: true },
      { curb: [101.07, 5.44], faces: ["337277981"] },
    ],
  },
  {
    offset: 0,
    poles: [
      { curb: [98.07, 109.3], faces: ["42143912"] },
      { curb: [98.34, 116.27], faces: ["337277973"], cameras: 1 },
    ],
  },
  {
    offset: 3,
    poles: [{ curb: [-104.87, 101.04], faces: ["553352498"], oneWay: true }],
  },
  {
    offset: 5,
    poles: [
      { curb: [-115.91, 2.95], faces: ["337277957"], destination: true },
      {
        curb: [-108.99, 3.02],
        faces: ["567060339"],
        cameras: 1,
        display: true,
      },
    ],
  },
];
const controlledLanes = new Set(signals.flatMap(({ poles }) => poles.flatMap(({ faces }) => faces)));

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const length = ([x, z]) => Math.hypot(x, z);
const delta = (a, b) => a.map((v, i) => v - b[i]);
const distance = (a, b) => length(delta(a, b));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];

export function curbAnchor(curbs, target, inset) {
  let best;
  for (const { edge, backs } of curbs) {
    for (let i = 1; i < edge.length; i++) {
      const a = edge[i - 1],
        b = edge[i];
      const direction = delta(b, a);
      const t = Math.min(
        1,
        Math.max(
          0,
          dot(delta(target, a), direction) / dot(direction, direction),
        ),
      );
      const onCurb = mix(a, b, t);
      const error = distance(onCurb, target);
      if (best && error >= best.error) continue;
      const back = mix(backs[i - 1], backs[i], t);
      const inward = delta(back, onCurb);
      best = {
        point: mix(onCurb, back, inset / length(inward)),
        tangent: direction.map((v) => v / length(direction)),
        error,
      };
    }
  }
  return best;
}

// Preserve pitch across adjacent profile pieces, including the curved corners.
export function bollardSites(curbs, crossings, obstacles) {
  const sites = [];
  for (const [type, pitch] of [
    ["park", 2.35],
    ["iron", 2.12],
    ["stone", 3.05],
  ]) {
    const remaining = curbs.filter((c) =>
      type === "park" ? c.finish === "park" : c.bollards === type,
    );
    const same = (a, b) => distance(a, b) < 0.01;
    while (remaining.length) {
      const chain = [remaining.shift()];
      for (const end of ["front", "back"]) {
        for (;;) {
          const prepend = end === "front";
          const tip = prepend ? chain[0].edge[0] : chain.at(-1).edge.at(-1);
          const i = remaining.findIndex(
            ({ edge }) => same(tip, edge[0]) || same(tip, edge.at(-1)),
          );
          if (i < 0) break;
          const [next] = remaining.splice(i, 1);
          const reverse = same(tip, next.edge[0]) === prepend;
          const oriented = reverse
            ? { edge: next.edge.toReversed(), lip: next.lip.toReversed() }
            : next;
          if (prepend) chain.unshift(oriented);
          else chain.push(oriented);
        }
      }
      let untilNext = pitch / 2;
      for (const { edge, lip } of chain) {
        for (let i = 1; i < edge.length; i++) {
          const len = distance(edge[i - 1], edge[i]);
          for (; untilNext < len; untilNext += pitch) {
            const t = untilNext / len;
            const point = mix(
              mix(edge[i - 1], edge[i], t),
              mix(lip[i - 1], lip[i], t),
              2.6,
            );
            const atCrossing = crossings.some(({ center, across, half }) => {
              const d = delta(point, center);
              return (
                Math.abs(dot(d, across)) < half + 1.55 &&
                Math.abs(dot(d, [-across[1], across[0]])) < 1.67
              );
            });
            if (atCrossing || obstacles.some((p) => distance(p, point) < 0.85))
              continue;
            if (sites.some((s) => distance(s.point, point) < pitch * 0.6))
              continue;
            const d = delta(edge[i], edge[i - 1]);
            sites.push({ type, point, yaw: -Math.atan2(d[1], d[0]) });
          }
          untilNext -= len;
        }
      }
    }
  }
  return sites;
}

export function signalStop(lane, crossings) {
  if (!controlledLanes.has(lane.key)) return null;
  const b = lane.b.p;
  const a = lane.line.points.at(-2);
  const incoming = delta(a, b);
  const unit = incoming.map((v) => v / length(incoming));
  let setback = 5.8;
  for (const { center, across } of crossings) {
    const d = delta(center, b);
    const along = dot(d, unit);
    if (
      along > 2 &&
      along < 12 &&
      Math.abs(dot(d, [-unit[1], unit[0]])) < 1.3 &&
      Math.abs(dot(across, unit)) < 0.3
    ) {
      setback = Math.max(setback, along + 3.55);
    }
  }
  return Math.max(lane.start, lane.line.length - setback);
}
