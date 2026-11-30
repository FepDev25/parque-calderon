import { sitePoint } from "./geography.js";
import { clipToSite, isSection } from "./site-boundary.js";
import {
  salonFront,
  salonEast,
  salonWest,
  salonOuterCorner,
  carmenWall,
  carmenReturn,
} from "./sucre-layout.js";
import { sidewalkHeight } from "./streets.js";
import { marketEastWall } from "./flores-layout.js";
import { pitimaDoor } from "./everyday-layout.js";

const lime = "#e4ddc9";
const clay = "#987064";
const wood = "#644333";
const glass = "#434a44";
const iron = "#494b40";
const rubble = "#8d8271";
const terra = "#a6745b";

export function buildSucreFrontage({
  facade,
  box,
  cylinder,
  roof,
  poly,
  tris,
  beam,
}) {
  const along = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  function wall(a, b) {
    return facade(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      Math.atan2(a[1] - b[1], b[0] - a[0]),
    );
  }
  const north = (a, b, line) => wall([b, line(b)], [a, line(a)]);

  function rafters(f, width, y, front = 0.52) {
    for (let u = -width / 2 + 0.32; u < width / 2; u += 0.64)
      f.line(u, y - 0.18, -0.22, u, y - 0.07, front, 0.096, wood);
  }

  // A roof over an irregular wing follows its street axis and stops at the exhibition cut.
  function wing(
    x1,
    x2,
    front,
    depth,
    eaves,
    pitch,
    color = terra,
    overhang = 0.48,
  ) {
    const edge = [
      [x1, front(x1)],
      [x2, front(x2)],
    ];
    const [a, b] = edge;
    const f = north(x1, x2, front),
      w = along(a, b);
    const footprint = clipToSite([
      a,
      b,
      [x2, front(x2) + depth],
      [x1, front(x1) + depth],
    ]);
    for (let i = 0; i < footprint.length; i++) {
      const a = footprint[i],
        b = footprint[(i + 1) % footprint.length];
      wall(b, a).block(
        0,
        eaves / 2,
        -0.067,
        along(a, b),
        eaves,
        0.21,
        lime,
        "limewash",
      );
    }
    const ridge = (x) => front(x) + depth * 0.49;
    for (const side of [-1, 1]) {
      // Ends at the ridge by clipping the half-roof before triangulation.
      const half = clipToSite(
        side < 0
          ? [
              [x1 - overhang, front(x1) - overhang],
              [x2 + overhang, front(x2) - overhang],
              [x2 + overhang, ridge(x2 + overhang)],
              [x1 - overhang, ridge(x1 - overhang)],
            ]
          : [
              [x1 - overhang, ridge(x1 - overhang)],
              [x2 + overhang, ridge(x2 + overhang)],
              [x2 + overhang, front(x2) + depth + overhang],
              [x1 - overhang, front(x1) + depth + overhang],
            ],
      );
      if (half.length >= 3)
        poly(
          half,
          ([x, z]) =>
            eaves +
            pitch *
              Math.max(
                0,
                1 - Math.abs(z - ridge(x)) / (depth * 0.51 + overhang),
              ),
          color,
          "roof",
        );
    }
    for (let i = 0; i < footprint.length; i++) {
      const a = footprint[i],
        b = footprint[(i + 1) % footprint.length];
      if (Math.abs(a[0] - b[0]) < 0.05 || isSection(a, b)) {
        const y = ([x, z]) =>
          eaves +
          pitch *
            Math.max(0, 1 - Math.abs(z - ridge(x)) / (depth * 0.51 + overhang));
        const crosses = (a[1] - ridge(a[0])) * (b[1] - ridge(b[0])) < 0;
        const stops = [a];
        if (crosses) {
          const t =
            (ridge(a[0]) - a[1]) / (b[1] - ridge(b[0]) - (a[1] - ridge(a[0])));
          stops.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
        stops.push(b);
        for (let n = 1; n < stops.length; n++) {
          const p = stops[n - 1],
            q = stops[n];
          tris(
            [
              [p[0], eaves, p[1]],
              [q[0], eaves, q[1]],
              [q[0], y(q), q[1]],
              [p[0], eaves, p[1]],
              [q[0], y(q), q[1]],
              [p[0], y(p), p[1]],
            ],
            lime,
            "limewash",
          );
        }
      }
    }
    rafters(f, w, eaves);
  }

  function mirador(f, u, count, width) {
    const bay = width / count;
    f.block(u, 4.38, 0.46, width + 0.16, 0.29, 1.04, wood);
    f.block(u, 4.87, 0.94, width, 0.82, 0.12, "#986349", "wood");
    for (let v = -width / 2 + 0.05; v < width / 2; v += 0.14)
      f.block(u + v, 4.9, 1.015, 0.024, 0.65, 0.027, "#754b35");
    for (let j = 0; j < count; j++) {
      const v = u + (j - (count - 1) / 2) * bay;
      f.arch(v, 5.26, 0.96, bay * 0.93, 1.63, wood, glass, 0.12);
      for (const k of [-2, -1, 0, 1, 2]) {
        f.line(
          v - bay * 0.32,
          5.47 + k * 0.13,
          1.095,
          v + bay * 0.32,
          6.32 + k * 0.13,
          1.095,
          0.021,
          iron,
        );
        f.line(
          v - bay * 0.32,
          6.32 + k * 0.13,
          1.1,
          v + bay * 0.32,
          5.47 + k * 0.13,
          1.1,
          0.021,
          iron,
        );
      }
      f.block(v, 4.21, 0.48, 0.13, 0.155, 1.14, "#71503c");
    }
    for (const s of [-1, 1])
      f.block(u + (s * width) / 2, 5.65, 0.44, 0.11, 2.68, 0.96, wood, "wood");
    f.block(u, 7.08, 0.52, width + 0.35, 0.36, 1.19, wood);
  }

  function cafeLamp(f, u, y) {
    const [x, yy, z] = f.point(u, y, 0.39);
    f.line(u, y + 0.29, 0, u, y + 0.39, 0.42, 0.04, iron);
    cylinder(x, yy, z, 0.115, 0.23, "#e0c597", 6, 1.36);
    cylinder(x, yy + 0.15, z, 0.18, 0.095, iron, 6, 0.2);
    cylinder(x, yy - 0.13, z, 0.12, 0.06, iron, 6, 0.75);
  }

  function salon() {
    const a = salonWest,
      b = salonOuterCorner;
    const f = north(a, b, salonFront);
    const width = along([a, salonFront(a)], [b, salonFront(b)]);
    const n = 7,
      w = width / n;
    const back = (x) => salonFront(x) + 2.7;
    // Behind the actual arcade is a second facade and the gallery volume.
    wing(a, b, back, 10.25, 7.57, 2.2, terra);
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * width;
      f.bay(u, sidewalkHeight, 0, w, 3.87, 0.79, lime);
      f.block(
        u - w / 2 + 0.13,
        0.55,
        0.002,
        0.83,
        0.52,
        0.9,
        clay,
        "portal-stone",
      );
      if ([0, 1, 4, 6].includes(i)) {
        f.arch(
          u,
          0.33,
          -2.66,
          w * 0.69,
          2.96,
          lime,
          i === 6 ? wood : glass,
          0.19,
        );
      } else {
        f.block(u, 2.04, -2.64, w * 0.61, 1.74, 0.12, wood);
        f.block(u, 2.11, -2.55, w * 0.54, 1.49, 0.09, glass);
        for (let k = -2; k <= 2; k++)
          f.line(
            u + k * 0.21,
            1.39,
            -2.48,
            u + k * 0.21,
            2.8,
            -2.48,
            0.031,
            iron,
          );
      }
      if (i % 2 === 0) cafeLamp(f, u - w * 0.44, 3.42);
    }
    f.block(0, 5.91, -1.13, width, 3.79, 2.26, lime, "limewash");
    f.block(0, 4.19, 0.02, width + 0.05, 0.135, 0.21, lime);
    f.block(0, 0.127, -1.35, width, 0.252, 2.7, "#a48171", "terracotta");
    for (const i of [0.5, 2.4, 4.3])
      mirador(f, (i / n - 0.5) * width, 4, w * 1.03);
    for (const i of [1.55, 2.95, 5.38, 5.83, 6.44]) {
      const u = (i / n - 0.5) * width;
      f.block(u, 5.75, 0.01, 0.62, 1.47, 0.131, "#c3b49a");
      f.block(u, 5.76, 0.087, 0.43, 1.3, 0.05, glass);
    }
    for (let u = -width / 2 + 0.24; u < width / 2; u += 0.72)
      f.block(u, 4.29, 0.11, 0.16, 0.15, 0.23, wood);
    for (let i = 0; i < 12; i++) {
      const x = a + ((b - a) * i) / 12,
        next = a + ((b - a) * (i + 1)) / 12;
      poly(
        [
          [x, salonFront(x) - 0.88],
          [next, salonFront(next) - 0.88],
          [next, back(next) + 0.24],
          [x, back(x) + 0.24],
        ],
        ([px, z]) => 7.61 + (z - salonFront(px)) * 0.35,
        terra,
        "roof",
      );
    }
    rafters(f, width, 7.5, 0.91);

    const cornerX = (z) => salonEast(z) - 0.3;
    const r1 = [cornerX(salonFront(b) + 0.75), salonFront(b) + 0.75];
    const r2 = [cornerX(131.6), 131.6];
    const side = wall(r2, r1),
      len = along(r1, r2);
    // The entrance around the corner continues under the two eastern bays.
    const sideBay = len / 4;
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) * sideBay;
      side.bay(u, sidewalkHeight, 0, sideBay, 3.78, 0.58, lime);
      side.arch(
        u,
        0.31,
        -1.64,
        sideBay * 0.68,
        2.82,
        lime,
        i === 2 ? glass : wood,
      );
      side.block(
        u - sideBay / 2 + 0.16,
        0.51,
        0,
        0.79,
        0.46,
        0.83,
        clay,
        "portal-stone",
      );
    }
    side.block(0, 5.89, -0.85, len, 3.62, 1.72, lime, "limewash");
    mirador(side, len * 0.21, 4, 3.54);
    side.window(-len * 0.17, 5.72, 0.04, 0.86, 1.63, lime);
    rafters(side, len, 7.64);
    const returned = clipToSite([
      r1,
      r2,
      [r2[0] - 4.4, r2[1]],
      [r1[0] - 4.4, r1[1]],
    ]);
    poly(returned, ([x]) => 7.7 + 0.29 * (r1[0] - x), terra, "roof");

    // Internal courtyard and the footprint of the back rooms.
    const yard = [
      [-31.1, 128.4],
      [-7.7, 129.05],
      [-8.7, 146.1],
      [-31.9, 145.6],
    ];
    poly(clipToSite(yard), 0.26, "#9d9181", "paving");
    wing(-32.6, -8.7, (x) => 145.6 + 0.025 * (x + 32.6), 8.4, 6.78, 1.65);
    const sideYard = wall([-31.9, 145.6], [-31.1, 128.4]);
    sideYard.block(0, 3.25, -1.8, 17.1, 6.5, 3.6, lime, "limewash");
    roof(-33.2, 137.2, 3.95, 17.2, 6.45, 1.23, terra);
  }

  function barredWindow(f, u, y, w, h) {
    f.block(u, y, 0.013, w + 0.19, h + 0.19, 0.078, "#c4b69a");
    f.block(u, y, 0.065, w, h, 0.092, wood);
    for (let i = 0; i < 6; i++)
      f.block(u + (i / 5 - 0.5) * w, y, 0.131, 0.034, h + 0.14, 0.035, iron);
    for (let i = 0; i < 4; i++)
      f.block(u, y + (i / 3 - 0.5) * h, 0.139, w + 0.12, 0.031, 0.036, iron);
  }

  function monastery(ways) {
    // The return at the plaza is lower than the arcade and mostly solid whitewashed masonry.
    const corner = marketEastWall(111.5);
    wing(corner, carmenReturn, carmenWall, 12.7, 6.33, 2.02, "#9b6d55");
    const f = north(corner, carmenReturn, carmenWall);
    f.block(0, 0.64, 0.055, carmenReturn - corner, 0.86, 0.12, "#a49b88", "rubble");
    for (const [u, y, w, h] of [
      [-13, 2, 0.83, 1],
      [-13, 4.65, 1.03, 1.12],
      [-3.5, 4.8, 0.84, 1.01],
      [9.7, 2.01, 0.86, 0.99],
      [9.7, 4.52, 0.96, 1.14],
      [16.6, 4.68, 0.84, 0.92],
    ])
      barredWindow(f, u, y, w, h);
    const projection = wall(
      [carmenReturn, 118.7],
      [carmenReturn, carmenWall(carmenReturn)],
    );
    projection.block(0, 3.38, 0.02, 7.1, 6.76, 0.42, lime, "limewash");
    projection.block(2.92, 1.43, 0.035, 0.62, 2.74, 0.61, rubble, "ashlar");
    cafeLamp(projection, 2.55, 3.88);

    // Two low tiled returns enclose the east and south edges of the market.
    wing(-87.38, -72.84, (x) => 129.24 + (x + 79) * 0.017, 11.5, 6.18, 1.84);
    const annex = north(-87.38, -72.84, (x) => 129.24 + (x + 79) * 0.017);
    annex.block(0, 0.53, 0.06, 14.48, 0.58, 0.19, "#998b77", "rubble");
    barredWindow(annex, 3.9, 2.67, 0.72, 1.06);
    annex.block(-4.2, 1.56, 0.14, 1.28, 2.61, 0.17, wood, "wood");
    const west = wall([marketEastWall(109.1), 109.1], [marketEastWall(130.2), 130.2]);
    const opening = (pitimaDoor.point[1] - (109.1 + 130.2) / 2) / Math.cos(Math.atan(0.031));
    for (const [a, b] of [[-10.575, opening - pitimaDoor.width / 2], [opening + pitimaDoor.width / 2, 10.575]]) {
      west.block((a + b) / 2, 3.2, -0.035, b - a, 6.4, 0.19, lime, "limewash");
      west.block((a + b) / 2, 0.52, 0.06, b - a, 0.59, 0.21, "#a09584", "rubble");
    }
    west.block(opening, 4.65, -0.035, pitimaDoor.width + 0.016, 3.5, 0.19, lime, "limewash");
    west.block(-7.1, 1.61, 0.12, 1.48, 2.7, 0.16, wood, "wood");
    barredWindow(west, -6.95, 4.55, 0.84, 0.91);
    west.arch(0.1, 3.75, 0.11, 1.23, 1.51, "#c5b296", wood, 0.12);
    west.block(0.1, 3.46, 0.17, 1.48, 0.19, 0.44, "#bba98e");
    barredWindow(west, 4.5, 3.14, 0.64, 0.73);
    west.block(7.55, 1.66, 0.13, 1.24, 2.57, 0.19, wood, "wood");
    cafeLamp(west, 6.54, 2.93);
    rafters(west, 21.15, 6.28);
    roof(-69.07, 119.74, 6.78, 21.2, 6.36, 1.88, "#9c6d55");

    // The overhead view distinguishes the narrow western lightwell and the large cloister court.
    wing(-87.0, -74.0, () => 140.35, 5.98, 6.5, 1.4);
    roof(-85.05, 155.58, 3.78, 21.0, 6.75, 0.94, "#996957");
    box(-85.05, 3.38, 155.58, 3.78, 6.75, 21.0, lime, 0, "limewash");
    poly([[-83.04, 146.35], [-74.0, 146.35], [-74.0, 165.3], [-83.04, 165.3]],
      0.25, "#969278", "paving");
    wing(-87.0, -59.45, () => 165.55, 7.6, 6.46, 1.64);
    box(-67.0, 3.67, 147.32, 14.6, 7.33, 36.8, lime, 0, "limewash");
    roof(-67.0, 147.32, 14.6, 36.8, 7.33, 2.23, terra);
    wing(-59.8, -36.8, () => 124.1, 13.32, 6.7, 2.15);
    wing(-59.6, -36.1, () => 157.8, 10.1, 6.68, 2.06);
    box(-35.5, 3.37, 147.5, 5.95, 6.74, 21.13, lime, 0, "limewash");
    roof(-35.5, 147.5, 5.95, 21.13, 6.74, 1.86, terra);

    const mappedOutline = (id) => ways.find((way) => way.id === id)?.p.slice(0, -1).map(sitePoint);
    const court = mappedOutline("1081353737");
    const fountain = mappedOutline("1081353738");
    if (!court || !fountain) return;
    poly(court, 0.25, "#ab9b83", "paving");
    const [cx, cz] = fountain[0].map((v, i) => (v + fountain[Math.floor(fountain.length / 2)][i]) / 2);
    for (const dx of [-1, 1])
      for (const dz of [-1, 1]) {
        const corner = [cx + dx * 8.05, cz + dz * 8.03];
        poly([[cx + dx * 1.6, cz + dz * 3.3], [cx + dx * 1.6, corner[1]],
          corner, [corner[0], cz + dz * 1.43], [cx + dx * 3.0, cz + dz * 1.43]],
        0.267, "#718154", "lawn");
      }
    cylinder(cx, 0.505, cz, 1.37, 0.51, "#988873", 28);
    cylinder(cx, 0.763, cz, 1.4, 0.10, "#b3a188", 28);
    poly(fountain, 0.824, "#697769", "water");
  }

  function beyondFlores(ways) {
    // The exhibition cut retains the start of the low volume behind the nave.
    if (ways.some(({ id }) => id === "1188758470"))
      wing(-101.18, -86.55, (x) => 168.42 + 0.012 * (x + 98), 9.7, 6.35, 1.74);
    for (const [id, h, bg, ornate] of [
      ["552625882", 7.22, "#d9cbbd", false],
      ["1175781482", 7.0, "#ddd6c3", false],
      ["1175781484", 7.5, "#c0b099", false],
      ["1151353335", 10.75, "#c4b6a2", true],
    ]) {
      const way = ways.find((w) => w.id === id);
      if (!way) continue;
      const outline = clipToSite(way.p.slice(0, -1).map(sitePoint));
      if (outline.length < 3) continue;
      const corner = id === "552625882";
      const next = id === "1175781482";
      if (corner) {
        poly(outline, h - 0.05, "#a6755a", "roof");
        roof(-116.72, 114.77, 8.1, 17.22, h, 1.72, "#9f705a");
        roof(-129.22, 110.5, 16.7, 8.53, h, 1.86, "#a7775f");
        roof(-130.37, 120.05, 13.75, 6.78, h - 0.08, 1.42, "#956c55");
      } else if (next) {
        poly(outline, h - 0.05, "#a6755a", "roof");
        roof(-120.95, 127.73, 17.73, 7.97, h, 1.45, "#a3755c");
      } else poly(outline, h, ornate ? "#a79787" : "#b58669", "roof");
      const winding = Math.sign(
        outline.reduce((sum, p, i) => {
          const q = outline[(i + 1) % outline.length];
          return sum + p[0] * q[1] - q[0] * p[1];
        }, 0),
      );
      for (let i = 0; i < outline.length; i++) {
        const a = outline[i],
          b = outline[(i + 1) % outline.length],
          len = along(a, b);
        if (len < 0.1) continue;
        const f = winding > 0 ? wall(b, a) : wall(a, b);
        f.block(
          0,
          h / 2,
          -0.07,
          len,
          h,
          0.23,
          bg,
          ornate ? "brick" : "limewash",
        );
        if (isSection(a, b)) continue;
        const active =
          (Math.min(a[1], b[1]) > 97 && Math.max(a[1], b[1]) < 111) ||
          (Math.max(a[0], b[0]) > -118 && Math.min(a[0], b[0]) > -119);
        if (!active) continue;
        f.block(0, 0.75, 0.097, len, 0.91, 0.22, rubble, "ashlar");
        f.block(0, 3.84, 0.13, len + 0.05, 0.22, 0.4, lime);
        f.block(0, h - 0.14, 0.12, len + 0.05, 0.37, 0.65, lime);
        const n = Math.max(1, Math.round(len / (ornate ? 3.05 : 3.38))),
          w = len / n;
        for (let j = 0; j < n; j++) {
          const u = ((j + 0.5) / n - 0.5) * len,
            bay = w * 0.73;
          if (ornate) f.arch(u, 0.4, 0.12, bay, 3.21, "#b9a48e", "#6d584e");
          else {
            f.block(u, 1.95, 0.1, bay + 0.11, 2.98, 0.14, "#c2ad91");
            f.block(
              u,
              1.94,
              0.217,
              bay,
              2.75,
              0.09,
              j % 3 === 1 ? glass : corner || next ? "#6e7163" : "#897160",
            );
            if (corner || next) {
              for (const divider of [-0.34, 0.07, 0.34])
                f.block(u + bay * divider, 1.94, 0.28, 0.057, 2.77, 0.07, "#686a5d");
              f.block(u, 2.63, 0.285, bay, 0.08, 0.06, "#67685d");
            }
          }
          for (let y = 5.64; y < h - 1.4; y += 3.6) {
            f.window(u, y, 0.1, bay * 0.66, 2.24, "#d8c9b4");
            if ((j + y) % 3 < 1.6 || (!ornate && j % 2 === 0)) {
              f.block(u, y - 1.1, 0.32, bay * 0.96, 0.16, 0.59, lime);
              f.rail(
                u - bay * 0.46,
                u + bay * 0.46,
                y - 1.04,
                0.55,
                ornate ? iron : "#b7aea3",
                0.23,
              );
            }
          }
          if (corner) {
            f.block(u, 4.19, 0.079, bay * 0.92, 0.094, 0.31, wood);
            f.block(u, 7.56, 0.087, bay * 0.91, 0.106, 0.3, "#c3b2a1");
          } else if (ornate)
            f.block(u + w / 2 - 0.085, h * 0.5, 0.07, 0.17, h, 0.25, "#baaa95");
        }
        if (!ornate) rafters(f, len, h - 0.13, 0.46);
      }
    }
  }

  function theatre() {
    // The theatre's Sucre front fits between the judicial building and the next bank.
    const f = facade(165, 117.27, Math.PI);
    const brick = "#b98369",
      coping = "#bb907c";
    f.block(0, 3.02, -0.32, 16.8, 5.51, 0.64, brick, "brick");
    for (const u of [-7.9, -0.8, 6.9])
      f.block(u, 2.88, 0.04, 0.44, 5.38, 0.37, coping, "brick");
    f.block(0, 5.8, 0.05, 17.08, 0.3, 0.87, coping, "brick");
    f.block(-4.1, 2.95, 0.09, 6.05, 4.58, 0.14, "#5d4e49");
    for (let y = 0.79; y < 5.14; y += 0.091)
      f.block(-4.1, y, 0.2, 6.05, 0.029, 0.04, "#796963");
    // Set back the upper tier and leave the strip in front at sidewalk level.
    box(165, 4.86, 128.1, 17.1, 9.73, 13.72, "#a89b8b", 0, "limewash");
    f.block(0, 9.85, -9.3, 17.12, 0.42, 12.25, "#c4b4a2");
    f.block(0, 6.04, -7.55, 16.85, 0.58, 9.3, "#a99887");
    f.block(-0.65, 7.71, -3.1, 14.91, 2.56, 0.31, "#4c5757");
    for (const u of [-7.55, -3.0, 1.55, 6.1]) {
      f.block(u, 7.71, -2.79, 0.37, 2.61, 0.49, "#ab9a8a");
      f.block(u, 9.45, -2.57, 1.0, 0.32, 0.94, "#b3a491");
    }
    for (const y of [6.15, 8.98, 9.67])
      f.block(-0.65, y, -2.97, 15.4, 0.26, 0.59, "#b4a38e");
  }

  function eastEnd(ways) {
    const next = ways.find((w) => w.id === "1177257291");
    if (!next) return;
    const footprint = clipToSite(next.p.slice(0, -1).map(sitePoint));
    if (footprint.length < 3) return;
    // A two-storey shop front begins immediately after the taller Vinueza corner.
    poly(footprint, 8.85, "#a38a79", "roof");
    for (let i = 0; i < footprint.length; i++) {
      const a = footprint[i],
        b = footprint[(i + 1) % footprint.length];
      const l = along(a, b),
        f = wall(b, a);
      f.block(0, 4.52, -0.14, l, 9.04, 0.44, "#996555", "limewash");
      if (isSection(a, b) || Math.min(a[1], b[1]) < 104.5 || l < 1) continue;
      const n = Math.max(1, Math.round(l / 3.15)),
        w = l / n;
      for (let j = 0; j < n; j++) {
        const u = ((j + 0.5) / n - 0.5) * l;
        f.block(u, 1.91, 0.2, w * 0.82, 3.25, 0.18, "#a88268");
        f.block(
          u,
          1.94,
          0.325,
          w * 0.62,
          2.97,
          0.12,
          j % 2 === 0 ? glass : "#736257",
        );
        f.window(u, 6.35, 0.26, w * 0.59, 2.29, "#dfcbb1");
      }
      for (const [y, h] of [
        [3.83, 0.37],
        [8.69, 0.26],
        [9.04, 0.32],
      ])
        f.block(0, y, 0.2, l + 0.05, h, 0.63, "#c9b397");
    }
  }

  return {
    salon,
    monastery,
    beyondFlores,
    eastEnd,
    theatre,
  };
}
