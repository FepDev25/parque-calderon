import { curbRampSite, floresCrossings } from "./crossing-ramps.js";
import { iceCrossings } from "./everyday-layout.js";
import { sitePoint } from "./geography.js";
import { cathedralCenter } from "./cathedral-layout.js";
import { municipalFront, corderoFront } from "./municipal-block.js";
import {
  bolivarFront,
  gobernacionEast,
  seminarioWest,
} from "./bolivar-frontage.js";
import {
  seminaryEast,
  seminaryRamp,
  westBolivarNorth,
  westBolivarSouth,
  westBolivarStations,
} from "./bolivar-west-frontage.js";
import {
  canonigosEnd,
  corderoStations,
  corderoWalkBack,
} from "./cordero-frontage.js";
import {
  sucreWest,
  sucreEast,
  pastFlores,
  flowerTransition,
  southSucreStations,
  eastSucreStations,
  salonEast,
  southSucreBack,
  eastSucreBack,
} from "./sucre-layout.js";
import { clipToSite } from "./site-boundary.js";
import { carmenNave, padreAguirreSouth } from "./flores-layout.js";
import {
  aguirreRoad,
  aguirrePedestrian,
  aguirreStations,
  aguirreCurbEast,
  aguirreCurbWest,
  aguirreEastFront,
  aguirreWestFront,
  aguirreGarageRamp,
} from "./aguirre-layout.js";

export const roadHeight = 0.11;
export const sidewalkHeight = 0.28;

const shift = (p, d, n) => [p[0] + d[0] * n, p[1] + d[1] * n];
const normal = ([x, z]) => [-z, x];
const mix = (a, b, t) => shift(a, [b[0] - a[0], b[1] - a[1]], t);
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];

// Widths are interpreted from the dated frontage views in docs/REFERENCES.md.
const parkWalks = {
  337277951: 4.5, // Benigno Malo
  337277970: 4.7, // Simón Bolívar
  337277973: 5.25, // Mariscal Sucre
  337277981: 5.1, // Luis Cordero
};

const eastSucreNorth = (x) => eastSucreBack(x, true);
const eastSucreSouth = (x) => eastSucreBack(x, false);

function profile(id, midpoint, direction) {
  const [x, z] = shift(midpoint, normal(direction), 5);
  const park =
    id in parkWalks &&
    cross(direction, [49 - midpoint[0], 55 - midpoint[1]]) > 0;
  const cathedral =
    (id === "337277951" && x < 0 && z >= 48) ||
    (id === sucreWest && z < midpoint[1]);
  const plaza = id === sucreWest && x < flowerTransition;

  const pastFlowerMarket = id === pastFlores;
  const sucre = [sucreWest, sucreEast, pastFlores, "337277973"].includes(id);
  const municipal = id === "337277973" && !park;
  const bolivar = id === "337277970" && !park;
  const gobernacion = id === "542428845" && x < midpoint[0];
  const seminar = id === "49217102" && x > midpoint[0];
  const westBolivar = id === "337277957";
  if (id === aguirreRoad) {
    const east = x > midpoint[0];
    const station = midpoint[1];
    const plaza = station >= 97.52;
    return {
      finish: plaza ? "plaza" : "bolivar-clay",
      cathedral: east && station >= 50,
      bollards: plaza ? "stone" : null,
      backX: east ? aguirreEastFront : aguirreWestFront,
      curbX: east ? aguirreCurbEast : aguirreCurbWest,
    };
  }
  let backX = null;
  let backZ = null;
  let width = 2.75,
    finish = "clay";
  if (park) {
    width = parkWalks[id];
    finish = "park";
  } else if (plaza) {
    width = id === sucreWest && z > midpoint[1] ? 10.9 : 3.9;
    finish = "plaza";
  } else if (cathedral) {
    width = id === sucreWest ? 6.4 : 3.75;
    finish = "terracotta";
  } else if (id === sucreWest) {
    backZ = southSucreBack;
    width = Math.max(1.65, backZ(x) - midpoint[1] - 3.1);
    finish = "terracotta";
  } else if (pastFlowerMarket) {
    width = z > midpoint[1] ? 1.95 : 2.35;
    finish = "terracotta";
  } else if (municipal) {
    width = municipalFront(x) - midpoint[1] - 3.1;
    finish = "terracotta";
  } else if (id === "337277981") {
    width = Math.max(0.68, corderoWalkBack(z) - midpoint[0] - 3.1);
    finish = z >= canonigosEnd && z <= 105 ? "red-pavers" : "clay";
    backX = corderoWalkBack;
  } else if (westBolivar) {
    backZ = z > midpoint[1] ? westBolivarSouth : westBolivarNorth;
    width = Math.max(1, Math.abs(backZ(x) - midpoint[1]) - 3.1);
    finish = "bolivar-clay";
  } else if (bolivar || gobernacion || seminar) {
    width = Math.max(
      0.75,
      bolivar
        ? midpoint[1] - bolivarFront(x) - 3.1
        : gobernacion
          ? midpoint[0] - gobernacionEast(z) - 3.1
          : seminarioWest(z) - midpoint[0] - 3.1,
    );
    finish = "bolivar-clay";
    backX = gobernacion ? gobernacionEast : seminar ? seminarioWest : null;
  } else if (id === "337277951") {
    width = Math.max(0.72, midpoint[0] - seminaryEast(z) - 3.1);
    finish = "bolivar-clay";
    backX = seminaryEast;
  } else if (id === "1053072563") {
    const salon = x < midpoint[0] && z < 139;
    width = salon ? Math.max(2.4, midpoint[0] - salonEast(z) - 3.1) : 3.05;
    backX = salon ? salonEast : null;
    finish = salon ? "terracotta" : "stone";
  } else if (id === sucreEast) {
    const north = z < midpoint[1];
    backZ = north ? eastSucreNorth : eastSucreSouth;
    width = Math.max(1.55, Math.abs(backZ(x) - midpoint[1]) - 3.1);
    finish = "terracotta";
  } else if (id === "42143912") {
    const bankSide = id === "42143912" && x < midpoint[0] && z < 166;
    width = bankSide ? midpoint[0] - 3.1 - corderoFront(z) : 3.6;
    finish = "terracotta";
  }
  return {
    half: cathedral ? 2.55 : 3.1,
    width,
    finish,
    cathedral,
    municipal,
    sucre,
    backX,
    backZ: bolivar ? bolivarFront : backZ,
    bollards: plaza ? "stone" : municipal ? "iron" : null,
  };
}

// Offset arms meet at the corner of the same block. Reverse arms swap sides.
function corner(p, a, b, outer) {
  const from = streetOffset(p, a.d, a.left, 1, outer);
  const to = streetOffset(p, b.d, b.right, -1, outer);
  const det = cross(a.d, b.d);
  if (Math.abs(det) < 0.14) return mix(from, to, 0.5);
  const delta = [to[0] - from[0], to[1] - from[1]];
  const along = cross(delta, b.d) / det;
  return shift(from, a.d, Math.max(-8, Math.min(8, along)));
}

function streetOffset(p, d, side, sign, outer = false) {
  const edge = outer ? side.backX : side.curbX;
  const n = normal(d);
  const width =
    side.curbX && edge
      ? (edge(p[1]) - p[0]) / n[0]
      : sign * (side.half + (outer ? side.width : 0));
  return shift(p, n, width);
}

const seminaryRampHalf = seminaryRamp.width / 2;
// In this stretch the west curb lies 0.121 m south of the perpendicular station.
const rampStations = [-1, 1].flatMap((side) =>
  [seminaryRampHalf, seminaryRampHalf + seminaryRamp.flare].map(
    (distance) => seminaryRamp.z + side * distance - 0.121,
  ),
);

export function streetPlan(ways) {
  const nodes = new Map(),
    edges = [],
    carriageways = [],
    walks = [],
    curbs = [];
  const parkEdge = [],
    cathedralEdge = [];
  function node(p) {
    const key = p.join("/");
    if (!nodes.has(key)) nodes.set(key, { p, arms: [] });
    return nodes.get(key);
  }
  for (const way of ways.filter((w) => w.t.highway === "residential")) {
    const projected = way.p.map(sitePoint);
    // Subdivide the render profile at frontage changes without moving the road centerline.
    const profileStations =
      way.id === "337277981"
        ? corderoStations
        : way.id === "337277957"
          ? westBolivarStations
          : way.id === sucreWest
            ? southSucreStations
            : way.id === sucreEast
              ? eastSucreStations
              : way.id === "337277951"
                ? rampStations
                : way.id === aguirreRoad
                  ? aguirreStations
                  : null;
    const axis = ["337277957", sucreWest, sucreEast].includes(way.id) ? 0 : 1;
    const points = profileStations
      ? projected.flatMap((p, i) => {
          if (!i) return [p];
          const previous = projected[i - 1];
          const stations = profileStations
            .map((pos) => (pos - previous[axis]) / (p[axis] - previous[axis]))
            .filter((t) => t > 0.002 && t < 0.998)
            .sort((a, b) => a - b);
          return [...stations.map((t) => mix(previous, p, t)), p];
        })
      : projected;
    for (let i = 1; i < points.length; i++) {
      const a = node(points[i - 1]),
        b = node(points[i]);
      const dx = b.p[0] - a.p[0],
        dz = b.p[1] - a.p[1];
      const length = Math.hypot(dx, dz);
      if (length < 0.05) continue;
      const d = [dx / length, dz / length],
        reverse = [-d[0], -d[1]];
      const middle = mix(a.p, b.p, 0.5);
      const left = profile(way.id, middle, d),
        right = profile(way.id, middle, reverse);
      left.wayId = right.wayId = way.id;
      const from = { d, left, right, length, wayId: way.id },
        to = { d: reverse, left: right, right: left, length, wayId: way.id };
      a.arms.push(from);
      b.arms.push(to);
      const finish =
        way.id === sucreWest && middle[0] < flowerTransition
          ? "plaza"
          : way.id === "337277957"
            ? "bolivar-setts"
            : way.id === aguirreRoad
              ? "aguirre-setts"
              : left.sucre
                ? "sucre-setts"
                : "setts";
      edges.push([from, to, finish, way.id]);
    }
  }

  function face(collection, points, finish, level, wayId) {
    const clipped = clipToSite(points);
    if (clipped.length >= 3)
      collection.push({ points: clipped, finish, level, wayId });
  }
  function walk(
    points,
    curb,
    backs,
    { finish, cathedral, bollards, municipal, sucre, backX, wayId },
  ) {
    const count = walks.length;
    const ramp =
      backX === seminaryEast
        ? seminaryRamp
        : backX === aguirreEastFront
          ? aguirreGarageRamp
          : null;
    const rampHalf = ramp?.width / 2;
    const onRamp =
      ramp &&
      curb.length === 2 &&
      Math.abs((curb[0][1] + curb[1][1]) / 2 - ramp.z) < rampHalf + ramp.flare;
    let curbLevel;
    if (onRamp) {
      const inset = curb.map((p, i) => {
        const q = backs[i];
        return mix(
          p,
          q,
          Math.min(1, ramp.depth / Math.hypot(q[0] - p[0], q[1] - p[1])),
        );
      });
      const [a, b] = curb;
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        length2 = dx * dx + dz * dz;
      curbLevel = ([, z]) => {
        const flare = Math.max(
          0,
          Math.min(1, (Math.abs(z - ramp.z) - rampHalf) / ramp.flare),
        );
        return (
          roadHeight + 0.014 + (sidewalkHeight - roadHeight - 0.014) * flare
        );
      };
      const level = (p) => {
        const delta = [p[0] - a[0], p[1] - a[1]];
        const t = (delta[0] * dx + delta[1] * dz) / length2;
        const depth = Math.abs(cross([dx, dz], delta)) / Math.sqrt(length2);
        const atCurb = curbLevel([0, a[1] + t * dz]);
        return (
          atCurb + (sidewalkHeight - atCurb) * Math.min(1, depth / ramp.depth)
        );
      };
      face(walks, [a, b, inset[1], inset[0]], finish, level, wayId);
      face(
        walks,
        [inset[0], inset[1], backs[1], backs[0]],
        finish,
        undefined,
        wayId,
      );
    } else {
      face(walks, points, finish, undefined, wayId);
    }
    if (walks.length === count) return;
    const lip = curb.map((p, i) => {
      const back = backs[i];
      const length = Math.hypot(back[0] - p[0], back[1] - p[1]);
      return mix(p, back, Math.min(1, 0.15 / length));
    });
    curbs.push({
      edge: curb,
      lip,
      backs,
      finish,
      bollards,
      municipal,
      sucre,
      level: curbLevel,
    });
    if (finish === "park") parkEdge.push(...curb);
    if (cathedral) cathedralEdge.push(...curb);
  }
  for (const { p, arms } of nodes.values()) {
    if (arms.length === 1) {
      const [a] = arms;
      a.l = {
        curb: streetOffset(p, a.d, a.left, 1),
        back: streetOffset(p, a.d, a.left, 1, true),
      };
      a.r = {
        curb: streetOffset(p, a.d, a.right, -1),
        back: streetOffset(p, a.d, a.right, -1, true),
      };
      continue;
    }
    arms.sort(
      (a, b) => Math.atan2(a.d[1], a.d[0]) - Math.atan2(b.d[1], b.d[0]),
    );
    const junction = [];
    arms.forEach((a, i) => {
      const b = arms[(i + 1) % arms.length];
      const tip = corner(p, a, b, false),
        back = corner(p, a, b, true);
      if (a.left.curbX && a.left.curbX === b.right.curbX)
        tip[0] = a.left.curbX(tip[1]);
      if (a.left.backX && a.left.backX === b.right.backX)
        back[0] = a.left.backX(back[1]);
      if (a.left.backZ && a.left.backZ === b.right.backZ)
        back[1] = a.left.backZ(back[0]);
      const radius =
        arms.length > 2 && cross(a.d, b.d) > 0.35
          ? Math.min(2.15, a.length * 0.24, b.length * 0.24)
          : 0;
      const start = shift(tip, a.d, radius),
        end = shift(tip, b.d, radius);
      a.l = { curb: start, back };
      b.r = { curb: end, back };
      if (!radius) {
        junction.push(tip);
        return;
      }
      const curve = Array.from({ length: 9 }, (_, j) => {
        const t = j / 8;
        return mix(mix(start, tip, t), mix(tip, end, t), t);
      });
      junction.push(...curve);
      const surface =
        [a.left, b.right].find(({ finish }) => finish === "plaza") ??
        [a.left, b.right].find(({ finish }) => finish === "bolivar-clay") ??
        [a.left, b.right].find(({ finish }) => finish === "terracotta") ??
        a.left;
      walk(
        [...curve, back],
        curve,
        curve.map(() => back),
        surface,
      );
    });
    const flowerCrossing = p[0] < -102 && p[1] > 100 && p[1] < 106;
    const wayId = arms.every((arm) => arm.wayId === arms[0].wayId)
      ? arms[0].wayId
      : undefined;
    face(
      carriageways,
      junction,
      flowerCrossing ? "plaza" : "setts",
      undefined,
      wayId,
    );
  }
  for (const [a, b, finish, wayId] of edges) {
    face(
      carriageways,
      [a.l.curb, b.r.curb, b.l.curb, a.r.curb],
      finish,
      undefined,
      wayId,
    );
    for (const [start, end, surface] of [
      [a.l, b.r, a.left],
      [a.r, b.l, a.right],
    ]) {
      walk(
        [start.curb, end.curb, end.back, start.back],
        [start.curb, end.curb],
        [start.back, end.back],
        surface,
      );
    }
  }
  const sharedStreet = ways.find(({ id }) => id === aguirrePedestrian);
  if (sharedStreet) {
    const axis = sharedStreet.p.map(sitePoint).reverse();
    const continuation = ways.find(({ id }) => id === padreAguirreSouth);
    const end = continuation ? Math.max(...continuation.p.map((p) => sitePoint(p)[1])) : axis.at(-1)[1];
    const [nw, , , sw] = carmenNave(ways);
    const naveWall = (z) => nw[0] + (z - nw[1]) / (sw[1] - nw[1]) * (sw[0] - nw[0]);
    const west = [[-112.62, axis[0][1]], [-112.65, 106], [-111.97, 123.7],
      [-111.8, 132], [-110.0, 163.5], [-109.86, end]];
    const east = [
      ...axis.slice(0, 2).map(([x, z]) => [x + 3.14, z]),
      [-104.02, 126.75],
      [-101.02, 128.42],
      [nw ? naveWall(130.7) - 0.02 : -99.6, 130.7],
      [sw ? sw[0] + 0.19 : -98.6, axis.at(-1)[1]],
      ...(continuation ? [[-101.11, 168.48], [-100.4, end]] : []),
    ];
    face(
      walks,
      [...west, ...east.reverse()],
      "aguirre-pedestrian",
      // The shared paving takes precedence over the western Sucre corner walk.
      (p) => sidewalkLevel(p) + 0.005,
      sharedStreet.id,
    );
  }
  function blockBoundary(points, x, z) {
    const unique = [...new Map(points.map((p) => [p.join("/"), p])).values()];
    const heading = (p) => Math.atan2(p[1] - z, p[0] - x);
    return unique.sort((a, b) => heading(a) - heading(b));
  }
  const parkBoundary = blockBoundary(parkEdge, 49, 55);
  // Close the north edge along Santa Ana, leaving the shared passage at street level.
  const cathedralBoundary = blockBoundary(
    cathedralEdge.map(([x, z]) => [x, Math.max(z, 50.2 - 0.028 * x)]),
    -52,
    cathedralCenter,
  );
  const crossings = [...floresCrossings, ...iceCrossings].map((crossing) => ({ ...crossing, ramps: curbRampSite(curbs, crossing) }));
  return { carriageways, walks, curbs, parkBoundary, cathedralBoundary, crossings };
}

// The flower market is a nearly flush shared surface. The approach rises to
// the regular curb height towards the eastern half of the cathedral block.
export function sidewalkLevel([x, z]) {
  const west = Math.max(0, Math.min(1, (-70.8 - x) / 12));
  const south = Math.max(0, Math.min(1, (z - 91) / 10));
  return sidewalkHeight - west * south * 0.12;
}

export function streetCrossings(ways) {
  const crossings = [
    ...floresCrossings,
    { center: [4.83, 117.1], across: [1, -0.07], half: 2.65 },
    { center: [102.35, 122.0], across: [1, -0.08], half: 2.65 },
    { center: [-107.96, 97.5], across: [1, 0.04], half: 2.6 },
    ...iceCrossings,
    { center: [-119.09, -0.6], across: [-0.038, 1], half: 2.64 },
    { center: [-106.65, -0.47], across: [0.014, 0.9999], half: 2.64 },
    {
      center: [-112.25, 6.25],
      across: [0.998, -0.06],
      half: 2.64,
      marking: "line",
    },
  ];
  for (const way of ways.filter((w) => w.t.footway === "crossing")) {
    const points = way.p.map(sitePoint);
    const a = points[0],
      b = points.at(-1);
    if (way.id === "1296513972" || iceCrossings.some(({ osm }) => osm === way.id)) continue;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 2 || len > 12) continue;
    const fromPark = (p) => Math.hypot(p[0] - 49, p[1] - 55);
    const from = fromPark(a) > fromPark(b) ? a : b;
    const to = from === a ? b : a;
    crossings.push({
      center: from,
      across: [(to[0] - from[0]) / len, (to[1] - from[1]) / len],
      half: 2.65,
      park: true,
    });
  }
  return crossings;
}
