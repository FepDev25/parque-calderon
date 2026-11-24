// Ground lines for the west-facing arcades and the separate church atrium.
// Dimensions are interpreted in the local metric grid from the street views.
const arcadeSlope = 0.026;
export const corderoArcade = (z) => 102.32 + arcadeSlope * (z - 5.2);
export const canonigosEnd = 53.6;
export const sagrarioWingEnd = 73.4;
export const sagrarioAccess = {
  z: 82.3,
  halfGate: 1.28,
  portal: 108.48,
  terrace: 0.47,
};
const wingStart = 105.58;
export const sagrarioWing = (z) => wingStart + 0.03 * (z - canonigosEnd);
const fence = [
  [106.16, sagrarioWingEnd],
  [107.25, 101.72],
  [108, 104.92],
  [110.02, 107.43],
  [136.66, 107.43],
];
export const corderoStations = [
  38.5,
  canonigosEnd - 0.55,
  canonigosEnd + 0.55,
  ...fence.slice(0, -1).map(([, z]) => z),
];
export function corderoWalkBack(z) {
  const reveal = Math.max(0, Math.min(1, (z - canonigosEnd + 0.55) / 1.1));
  if (z < fence[0][1])
    return corderoArcade(z) + reveal * (sagrarioWing(z) - corderoArcade(z));
  for (let i = 1; i < fence.length - 1; i++) {
    const [ax, az] = fence[i - 1],
      [bx, bz] = fence[i];
    if (z <= bz) return ax + ((bx - ax) * (z - az)) / (bz - az);
  }
  return fence.at(-2)[0];
}

export const sagrarioTrees = [
  [103.45, 56.6, 6.85, 2.55],
  [103.76, 64.6, 7.55, 2.9],
  [104.19, 74.2, 8.2, 3.3],
  [104.69, 89.1, 8.15, 3.2],
  [104.96, 95.3, 7.3, 2.65],
  [105.15, 100.5, 7.65, 2.75],
];
export const sagrarioTreeBed = { width: 1.47, depth: 3.1 };
export const sagrarioPlanters = [74.7, 77, 87.9, 91, 94.3, 98.1];

export function buildCorderoFrontage({ facade, box, poly, roof, isSection }) {
  const iron = "#4a4740",
    lime = "#e8e6d7",
    edge = "#d6d0bc";
  const stone = "#a29581",
    timber = "#6a4734",
    pane = "#535651";
  function arcadeFacade(z) {
    return facade(
      corderoArcade(z),
      z,
      (3 * Math.PI) / 2 + Math.atan(arcadeSlope),
    );
  }
  function balcony(f, u, y, w, finish, depth = 0.74) {
    f.block(u, y, depth * 0.4, w + 0.22, 0.24, depth + 0.25, finish);
    f.block(u, y - 0.17, depth * 0.31, w - 0.18, 0.14, depth * 0.86, finish);
    f.rail(u - w / 2, u + w / 2, y + 0.08, depth, iron, 0.26);
    for (let dx = -w / 2 + 0.12; dx < w / 2 - 0.37; dx += 0.44) {
      f.line(
        u + dx,
        y + 0.38,
        depth,
        u + dx + 0.31,
        y + 0.67,
        depth,
        0.042,
        iron,
      );
      f.line(
        u + dx,
        y + 0.67,
        depth,
        u + dx + 0.31,
        y + 0.38,
        depth,
        0.042,
        iron,
      );
    }
    for (const side of [-1, 1]) {
      f.line(
        u + (side * w) / 2,
        y + 0.99,
        depth,
        u + (side * w) / 2,
        y + 0.99,
        0.03,
        0.084,
        iron,
      );
      f.block(
        u + side * w * 0.31,
        y - 0.3,
        depth * 0.24,
        0.16,
        0.42,
        depth * 0.64,
        finish,
      );
    }
  }

  function casa() {
    const ochre = "#caa05e",
      buff = "#e4c18a",
      shade = "#aa8052";
    box(117.44, 4.83, 23.32, 24.0, 9.66, 30.5, ochre);
    box(129.02, 4.62, 34.74, 13.4, 9.24, 8.33, "#c1a376");
    roof(116.04, 22.4, 24.95, 31.4, 10.98, 2.25, "#99634b");
    roof(129.17, 34.59, 12.8, 8.55, 9.52, 1.67, "#a06c52");

    for (const [f, length, count, arched, recess] of [
      [arcadeFacade(21.84), 33.3, 11, [0, 4, 5, 6, 10], 2.8],
      [facade(115.84, 5.23, Math.PI), 26.75, 9, [0, 3, 4, 5, 8], 0.31],
    ]) {
      const w = length / count;
      f.block(
        0,
        0.13,
        -recess / 2,
        length,
        0.278,
        recess,
        "#a58272",
        "terracotta",
      );
      f.block(0, 2.38, -recess - 0.23, length, 4.47, 0.44, "#b0956e");
      f.block(0, 7.89, -0.7, length, 5.66, 1.43, ochre);
      for (let i = 0; i < count; i++) {
        const u = ((i + 0.5) / count - 0.5) * length;
        f.bay(u, 0.28, 0.0, w, 4.66, Math.min(recess, 0.89), ochre);
        f.block(
          u - w / 2 + 0.05,
          0.57,
          -0.37,
          0.37,
          0.59,
          1.06,
          "#9e8b6e",
          "portal-stone",
        );
        f.block(u - w / 2 + 0.045, 3.45, -0.32, 0.44, 0.16, 0.99, buff);
        f.arch(
          u,
          0.43,
          -recess,
          w * 0.65,
          3.7,
          shade,
          i % 3 === 0 ? pane : timber,
          0.11,
        );
        if (arched.includes(i)) {
          f.arch(u, 5.47, 0.05, w * 0.73, 3.73, buff, pane, 0.17);
          f.block(u, 6.77, 0.26, 0.071, 2.2, 0.072, "#887358");
        } else {
          f.window(u, 7.02, 0.02, w * 0.52, 3.02, buff);
          f.block(u, 8.77, 0.1, w * 0.66, 0.15, 0.36, shade);
        }
        if (i === 4) balcony(f, u + w * 0.95, 5.23, w * 2.59, buff);
        else if (i < 4 || i > 6)
          balcony(f, u, 5.23, w * 0.71, buff, i === 0 ? 0.84 : 0.58);
        if (i === 0 || i === 4 || i === 7 || i === count - 1) {
          const offset = u - w / 2 + 0.12;
          f.block(offset, 7.74, 0.12, 0.35, 4.71, 0.37, buff);
          f.block(offset, 9.87, 0.26, 0.52, 0.28, 0.53, "#d6ac6f");
        }
      }
      for (const [y, h, d] of [
        [4.94, 0.23, 0.48],
        [5.19, 0.24, 0.65],
        [9.93, 0.23, 0.53],
        [10.37, 0.26, 0.7],
        [10.66, 0.23, 0.9],
        [10.94, 0.15, 1.12],
      ])
        f.block(0, y, 0.07, length + 0.2, h, d, buff);
      for (let u = -length / 2 + 0.25; u < length / 2; u += 0.53)
        f.block(u, 10.47, 0.42, 0.16, 0.23, 0.32, shade);
      f.rail(-length / 2 + 0.2, length / 2 - 0.2, 10.95, 0.26, buff, 0.34);
      for (const u of [-length / 2 + 0.45, 0, length / 2 - 0.45])
        f.block(u, 11.43, 0.25, 0.64, 0.98, 0.7, ochre);
    }
  }

  function canonigos() {
    const start = 38.5,
      center = (start + canonigosEnd) / 2,
      f = arcadeFacade(center),
      length = canonigosEnd - start,
      count = 5,
      w = length / count;
    // A gallery with clear openings between the square, stone-footed piers.
    f.block(0, 0.13, -1.43, length, 0.278, 2.9, "#9c8580", "terracotta");
    f.block(0, 2.57, -3.05, length, 4.64, 0.53, "#d3cdbd");
    f.block(0, 7.57, -1.1, length, 5.12, 2.19, lime);
    box(117.53, 4.97, center, 22.26, 9.94, length - 0.1, lime);
    roof(116.54, center, 27.25, length + 0.18, 10.23, 1.86, "#985f4c");
    box(128.8, 4.74, 46.5, 17.3, 9.48, 12.42, "#ded9ca");
    roof(129.0, 46.54, 17.6, 12.62, 9.54, 1.8, "#9d624e");
    for (let i = 0; i < count; i++) {
      const u = ((i + 0.5) / count - 0.5) * length;
      f.bay(u, 0.28, 0.05, w, 4.66, 0.95, lime);
      f.block(
        u - w / 2 + 0.084,
        0.62,
        -0.32,
        0.54,
        0.68,
        1.09,
        stone,
        "portal-stone",
      );
      f.block(u - w / 2 + 0.084, 3.27, -0.32, 0.58, 0.17, 1.11, edge);
      f.arch(
        u,
        i % 3 === 2 ? 1.3 : 0.4,
        -2.73,
        1.93,
        i % 3 === 2 ? 2.45 : 3.48,
        edge,
        i % 3 === 2 ? pane : timber,
        0.11,
      );
      if (i === count - 1) {
        f.arch(u, 5.42, 0.11, 1.99, 3.79, edge, pane, 0.2);
        balcony(f, u, 5.19, 2.17, "#a58b72", 0.72);
      } else {
        f.block(u, 7.46, -0.03, 1.88, 2.97, 0.18, edge);
        f.block(u, 7.46, 0.07, 1.59, 2.61, 0.11, "#647d81");
        for (const y of [6.76, 7.4, 8.08])
          f.block(u, y, 0.15, 1.64, 0.08, 0.073, "#a6b4af");
        f.block(u, 7.46, 0.16, 0.085, 2.61, 0.09, "#a6b4af");
        f.block(u, 5.91, 0.09, 2.05, 0.25, 0.39, lime);
      }
    }
    for (const [y, h, d] of [
      [4.99, 0.19, 0.52],
      [5.26, 0.2, 0.67],
      [9.72, 0.16, 0.42],
      [10.12, 0.27, 0.8],
      [10.43, 0.19, 0.89],
    ])
      f.block(0, y, 0.1, length + 0.18, h, d, edge);
  }

  function atrium() {
    const { z, halfGate, terrace } = sagrarioAccess;
    const gate = [z - halfGate, z + halfGate].map((s) => [
      corderoWalkBack(s),
      s,
    ]);
    const court = [...fence, [136.66, 101.7], [113, 101.7], [113, fence[0][1]]];
    poly(court, terrace, "#a68a7e", "paving");
    const runs = [
      [[sagrarioWing(fence[0][1]) + 0.12, fence[0][1]], fence[0], gate[0]],
      [gate[1], ...fence.slice(1)],
    ];
    for (const run of runs)
      for (let i = 1; i < run.length; i++) railing(run[i - 1], run[i]);
    const ramp = gate.flatMap(([x, s], i) => {
      const end = [x, s];
      const start = [x - 0.29, s];
      return i ? [end, start] : [start, end];
    });
    poly(
      ramp,
      ([x, s]) =>
        0.282 +
        (terrace - 0.282) *
          Math.max(0, Math.min(1, (x - corderoWalkBack(s) + 0.29) / 0.29)),
      "#a48776",
      "ashlar",
    );

    function railing(a, b) {
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        len = Math.hypot(dx, dz);
      const f = facade(
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
        -Math.atan2(dz, dx),
      );
      const rail = "#36352d";
      f.block(0, 0.37, 0, len, 0.24, 0.23, "#86635a", "portal-stone");
      for (const y of [0.56, 0.76, 1.57, 1.79])
        f.block(0, y, 0, len, 0.033, 0.053, rail);
      const count = Math.max(1, Math.ceil(len / 0.29));
      for (let j = 0; j <= count; j++) {
        const u = (j / count - 0.5) * len;
        const major = j % 8 === 0 || j === count;
        const h = major ? 1.54 : 1.36;
        const w = major ? 0.09 : 0.028;
        f.block(u, 0.49 + h / 2, 0, w, h, w, rail);
        const tip = 0.49 + h;
        f.line(u - 0.045, tip - 0.11, 0, u, tip, 0, 0.023, rail);
        f.line(u + 0.045, tip - 0.11, 0, u, tip, 0, 0.023, rail);
        if (j < count) {
          const next = u + len / count;
          for (const y of [0.56, 1.57]) {
            f.line(u, y, 0, next, y + 0.21, 0, 0.026, rail);
            f.line(u, y + 0.21, 0, next, y, 0, 0.026, rail);
          }
        }
      }
    }
  }

  function vinueza(outline) {
    const wall = "#af8c7d",
      base = "#9c7e73",
      trim = "#dfcaba",
      top = 13.53;
    const winding = Math.sign(
      outline.reduce((area, [x, z], i) => {
        const [nx, nz] = outline[(i + 1) % outline.length];
        return area + x * nz - nx * z;
      }, 0),
    );
    poly(outline, top, "#a79989");
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i],
        b = outline[(i + 1) % outline.length];
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        len = Math.hypot(dx, dz);
      if (len < 0.1) continue;
      const f = facade(
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
        Math.atan2(dz * winding, -dx * winding),
      );
      f.block(0, top / 2, -0.11, len, top, 0.45, wall);
      if (isSection(a, b)) continue;
      f.block(0, 0.99, 0.06, len, 1.81, 0.27, base, "portal-stone");
      for (const [y, h, d] of [
        [4.1, 0.24, 0.62],
        [10.58, 0.23, 0.6],
        [13.25, 0.36, 0.74],
      ])
        f.block(0, y, 0.12, len + 0.08, h, d, trim);
      const count = Math.max(1, Math.floor(len / 3.0));
      for (let j = 0; j < count; j++) {
        const u = ((j + 0.5) / count - 0.5) * len;
        f.block(u, 2.07, 0.14, Math.min(2.18, len * 0.62), 3.43, 0.15, trim);
        f.block(
          u,
          2.07,
          0.26,
          Math.min(1.92, len * 0.51),
          3.19,
          0.12,
          j % 3 === 1 ? timber : pane,
        );
        for (const y of [6.22, 9.15, 11.97])
          f.window(
            u,
            y,
            0.13,
            Math.min(1.42, len * 0.42),
            y > 11 ? 1.62 : 2.34,
            trim,
          );
        if (a[1] > 100 && b[1] > 100 && j % 3 === 0)
          for (const y of [4.85, 10.32]) {
            f.block(u, y, 0.52, Math.min(2.26, len * 0.83), 0.36, 1.14, trim);
            f.block(
              u,
              y + 0.43,
              0.98,
              Math.min(2.24, len * 0.79),
              0.61,
              0.13,
              wall,
            );
            f.block(u, y + 0.45, 1.05, 0.79, 0.25, 0.05, trim);
          }
      }
    }
  }
  return { casa, canonigos, atrium, vinueza };
}
