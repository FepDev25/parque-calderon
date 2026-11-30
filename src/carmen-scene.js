import { ExtrudeGeometry, Path, Shape, Vector2 } from "three";
import {
  carmenFront,
  carmenNave,
  flowerPlanters,
  flowerPlanterTrees,
  flowerStalls,
  flowerTree,
} from "./flores-layout.js";
import { seeded } from "./geography.js";
import { sidewalkLevel } from "./streets.js";

const plaster = "#eee9dd";
const trim = "#d4cebd";
const base = "#a69c87";
const stone = "#c7a17b";
const carved = "#d0ae8a";
const shadow = "#9d765a";
const iron = "#4b5047";
const timber = "#79513a";
const tile = "#a87a60";
const tau = 2 * Math.PI;

const arc = (center, spring, radius, steps = 20) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const angle = Math.PI * (1 - i / steps);
    return [
      center + radius * Math.cos(angle),
      spring + radius * Math.sin(angle),
    ];
  });

export function buildCarmenScene({
  facade,
  add,
  box,
  cylinder,
  tris,
  beam,
  ball,
}) {
  function panel(f, outline, holes, depth, face, color, finish) {
    const points = (line) => line.map(([x, y]) => new Vector2(x, y));
    const shape = new Shape(points(outline));
    shape.holes = holes.map((line) => new Path(points(line)));
    const mesh = new ExtrudeGeometry(shape, { bevelEnabled: false, depth });
    add(mesh, color, f.point(0, 0, face - depth), [1, 1, 1], f.yaw, finish);
  }

  function solomonic(f, u, y, v, height, radius) {
    for (const [h, w, d] of [
      [0.12, 0.7, 0.24],
      [0.28, 0.58, 0.13],
      [height - 0.15, 0.59, 0.23],
    ]) {
      f.block(u, y + h, v, (w * radius) / 0.24, d, (w * radius) / 0.24, stone);
    }
    cylinder(
      ...f.point(u, y + height / 2, v),
      radius * 0.82,
      height - 0.48,
      carved,
      14,
    );
    const ribs = [];
    const at = (i, j) => {
      const t = i / 36;
      const angle = (j * tau) / 6;
      const ring = radius * 0.29;
      const coil =
        radius * (0.76 + 0.06 * Math.sin(t * Math.PI)) + ring * Math.cos(angle);
      const spin = t * tau * 3.4;
      return f.point(
        u + coil * Math.cos(spin),
        y + 0.3 + (height - 0.57) * t + ring * 0.65 * Math.sin(angle),
        v + coil * Math.sin(spin),
      );
    };
    for (let i = 0; i < 36; i++)
      for (let j = 0; j < 6; j++) {
        const a = at(i, j),
          b = at(i + 1, j),
          c = at(i + 1, j + 1),
          d = at(i, j + 1);
        ribs.push(a, b, c, a, c, d);
      }
    tris(ribs, carved, "portal-stone");
  }

  function doorway(f, floor) {
    const spring = floor + 2.45;
    const sill = floor + 0.14;
    const masonry = [];
    for (const [r, depth, color] of [
      [1.69, 0.46, shadow],
      [1.61, 0.49, stone],
      [1.5, 0.535, carved],
      [1.42, 0.41, stone],
    ]) {
      const inside = r - 0.075;
      panel(
        f,
        [
          [-r, sill],
          ...arc(0, spring, r),
          [r, sill],
          [inside, sill],
          ...arc(0, spring, inside).reverse(),
          [-inside, sill],
        ],
        [],
        0.31,
        depth,
        color,
        "portal-stone",
      );
    }
    for (let i = 0; i < 15; i++) {
      const angle = (Math.PI * i) / 14;
      const start = [1.43 * Math.cos(angle), spring + 1.43 * Math.sin(angle)];
      const end = [1.7 * Math.cos(angle), spring + 1.7 * Math.sin(angle)];
      masonry.push(f.point(...start, 0.54), f.point(...end, 0.54));
    }
    for (let i = 0; i < masonry.length; i += 2)
      beam(masonry[i], masonry[i + 1], 0.012, shadow);
    panel(
      f,
      [[-1.4, sill], ...arc(0, spring, 1.4), [1.4, sill]],
      [],
      0.12,
      -0.21,
      "#53392e",
      "wood",
    );
    for (const side of [-1, 1]) {
      f.block(
        side * 0.7,
        floor + 1.36,
        -0.135,
        1.36,
        2.45,
        0.1,
        timber,
        "wood",
      );
      for (const u of [0.36, 1.025])
        for (const [y, height] of [
          [0.58, 0.58],
          [1.34, 0.72],
          [2.14, 0.69],
        ]) {
          f.block(side * u, floor + y, -0.04, 0.58, height, 0.1, "#c6a389");
          panel(
            f,
            [
              [side * u - 0.205, floor + y - height * 0.36],
              [side * u + 0.205, floor + y - height * 0.36],
              [side * u + 0.235, floor + y - height * 0.23],
              [side * u + 0.235, floor + y + height * 0.23],
              [side * u + 0.15, floor + y + height * 0.36],
              [side * u - 0.15, floor + y + height * 0.36],
              [side * u - 0.235, floor + y + height * 0.23],
              [side * u - 0.235, floor + y - height * 0.23],
            ],
            [],
            0.065,
            0.05,
            "#8b583e",
            "wood",
          );
        }
      f.circle(side * 0.18, floor + 1.1, 0.09, 0.072, "#655340", 0.014);
    }
    f.block(0, spring + 0.68, -0.07, 0.11, 1.36, 0.09, timber);
    f.block(0, spring + 0.04, -0.07, 2.78, 0.11, 0.1, timber);
    f.block(0, floor + 1.45, 0.01, 0.095, 2.69, 0.12, shadow);
    f.block(0, floor - 0.09, 0.47, 3.82, 0.18, 1.45, base, "ashlar");
    f.block(0, floor - 0.22, 0.68, 4.17, 0.12, 1.62, "#928674", "ashlar");
  }

  function portal(f, floor) {
    doorway(f, floor);
    for (const sign of [-1, 1]) {
      f.block(
        sign * 2.02,
        floor + 1.9,
        0.14,
        0.49,
        3.79,
        0.49,
        shadow,
        "portal-stone",
      );
      solomonic(f, sign * 2.02, floor + 0.19, 0.51, 3.7, 0.235);
    }
    for (const [y, w, h, d, color] of [
      [4.01, 4.84, 0.17, 0.83, carved],
      [4.21, 5.01, 0.24, 0.85, shadow],
      [4.39, 5.11, 0.13, 1.02, stone],
      [4.55, 5.23, 0.19, 1.17, carved],
      [6.13, 1.83, 0.16, 0.62, shadow],
      [6.29, 2.04, 0.14, 0.77, carved],
    ])
      f.block(0, floor + y, 0.38, w, h, d, color, "portal-stone");
    for (let i = -11; i <= 11; i++)
      f.block(i * 0.193, floor + 4.235, 0.844, 0.073, 0.09, 0.08, stone);

    const niche = [
      [-0.58, floor + 4.69],
      ...arc(0, floor + 5.44, 0.58),
      [0.58, floor + 4.69],
    ];
    panel(f, niche, [], 0.23, 0.34, shadow, "portal-stone");
    cylinder(...f.point(0, floor + 5.07, 0.4), 0.22, 0.64, carved, 10, 0.51);
    ball(
      ...f.point(0, floor + 5.49, 0.41),
      0.13,
      0.16,
      0.12,
      carved,
      "plain",
      1,
    );
    for (const sign of [-1, 1]) {
      solomonic(f, sign * 0.76, floor + 4.64, 0.56, 1.51, 0.125);
      const scroll = [
        [0.84, 4.68],
        [1.96, 4.68],
        [1.53, 5.06],
        [1.31, 5.17],
        [1.2, 5.47],
        [1.06, 5.78],
        [0.83, 5.88],
      ];
      panel(
        f,
        scroll.map(([x, y]) => [x * sign, y + floor]),
        [],
        0.31,
        0.45,
        carved,
        "portal-stone",
      );
      for (const [x, y, r] of [
        [1.24, 5.23, 0.15],
        [1.46, 4.96, 0.13],
        [1.69, 4.8, 0.09],
      ])
        f.circle(sign * x, floor + y, 0.494, r, shadow, 0.024);
      f.block(sign * 2.05, floor + 4.73, 0.54, 0.35, 0.33, 0.48, stone);
      ball(
        ...f.point(sign * 2.05, floor + 4.99, 0.54),
        0.135,
        0.15,
        0.125,
        carved,
      );
    }
    panel(
      f,
      [
        [-0.96, floor + 6.37],
        [0.96, floor + 6.37],
        [0, floor + 7.15],
      ],
      [],
      0.65,
      0.64,
      stone,
      "portal-stone",
    );
    for (const sign of [-1, 1])
      f.line(
        sign * 0.96,
        floor + 6.42,
        0.68,
        0,
        floor + 7.2,
        0.68,
        0.12,
        carved,
      );
    f.line(0, floor + 7.19, 0.53, 0, floor + 7.68, 0.53, 0.078, iron);
    f.line(-0.16, floor + 7.52, 0.53, 0.16, floor + 7.52, 0.53, 0.074, iron);
  }

  function window(f, u, y, v, w, h) {
    f.block(u, y, v, w, h, 0.1, "#454640");
    for (const side of [-1, 1]) {
      f.block(u + side * w * 0.47, y, v + 0.075, 0.075, h, 0.09, timber);
      f.block(u, y + side * h * 0.47, v + 0.075, w, 0.065, 0.09, timber);
    }
    for (let i = -2; i <= 2; i++)
      f.block(u + i * w * 0.155, y, v + 0.11, 0.025, h, 0.035, iron);
    f.block(u, y, v + 0.115, w, 0.045, 0.035, iron);
  }

  function tower(f, u, height) {
    const [x, , z] = f.point(u, 0, -0.84);
    const half = 1.31;
    const floor = height - 2.49;
    for (let i = 0; i < 4; i++) {
      const side = facade(x, z, f.yaw + (i * tau) / 4);
      panel(
        side,
        [
          [-half, floor - 0.03],
          [-0.63, floor - 0.03],
          ...arc(0, floor + 1.29, 0.63),
          [0.63, floor - 0.03],
          [half, floor - 0.03],
          [half, height],
          [-half, height],
        ],
        [],
        0.33,
        half,
        plaster,
        "carmen-plaster",
      );
      panel(
        side,
        [
          [-0.74, floor],
          ...arc(0, floor + 1.29, 0.74),
          [0.74, floor],
          [0.63, floor],
          ...arc(0, floor + 1.29, 0.63).reverse(),
          [-0.63, floor],
        ],
        [],
        0.12,
        half + 0.065,
        trim,
        "ashlar",
      );
      for (const [y, width, h] of [
        [floor - 0.16, 2.83, 0.16],
        [height, 2.81, 0.17],
        [height + 0.17, 2.99, 0.19],
        [height + 0.34, 3.18, 0.16],
      ])
        side.block(0, y, half + (width - 2 * half) / 4, width, h, 0.29, trim);
    }
    const core = facade(x, z, f.yaw);
    core.block(0, floor - 0.36, 0, 2.71, 0.7, 2.71, plaster);
    core.block(0, floor - 0.008, 0, 2.05, 0.055, 2.05, "#777160");
    core.block(0, height + 0.29, 0, 2.96, 0.26, 2.96, trim);
    cylinder(x, floor + 1.49, z, 0.41, 0.58, "#78634e", 16, 0.52);
    cylinder(x, floor + 1.16, z, 0.43, 0.1, "#675641", 16);
    beam([x, floor + 1.77, z], [x, height - 0.06, z], 0.09, timber);
    const corners = [
      [-1.49, -1.49],
      [1.49, -1.49],
      [1.49, 1.49],
      [-1.49, 1.49],
    ];
    const cap = corners.map(([a, b], i) => [
      core.point(a, height + 0.39, b),
      core.point(
        corners[(i + 1) % 4][0],
        height + 0.39,
        corners[(i + 1) % 4][1],
      ),
      [x, height + 2.29, z],
    ]);
    tris(cap.flat(), "#b1a58c", "rubble");
    for (const [a, b] of corners) {
      cylinder(
        ...core.point(a * 0.86, height + 0.57, b * 0.86),
        0.155,
        0.41,
        trim,
        6,
        0.34,
      );
      ball(
        ...core.point(a * 0.86, height + 0.82, b * 0.86),
        0.077,
        0.092,
        0.077,
        trim,
      );
    }
    beam([x, height + 2.24, z], [x, height + 3.08, z], 0.055, iron);
    beam([x - 0.26, height + 2.8, z], [x + 0.26, height + 2.8, z], 0.052, iron);
  }

  function church(ways) {
    const hull = carmenNave(ways);
    if (hull.length !== 4) return;
    const { x, z, yaw, width } = carmenFront;
    const f = facade(x, z, yaw);
    const ledge = 10.69;
    const floor = sidewalkLevel([x, z]) + 0.3;
    const w = width / 2;
    const silhouette = [
      [-w, 0],
      [w, 0],
      [w, ledge],
      [4.78, ledge],
      [2.12, 12.05],
      [-2.12, 12.05],
      [-4.78, ledge],
      [-w, ledge],
    ];
    const top = silhouette.slice(2);
    const windowU = 3.14;
    const openingY = 7.77;
    const windows = [-windowU, windowU].map((u) => [
      [u - 0.62, openingY - 0.68],
      [u + 0.62, openingY - 0.68],
      [u + 0.62, openingY + 0.68],
      [u - 0.62, openingY + 0.68],
    ]);
    const door = [
      [-1.53, floor - 0.06],
      ...arc(0, floor + 2.45, 1.53),
      [1.53, floor - 0.06],
    ];
    panel(
      f,
      silhouette,
      [...windows, door],
      0.83,
      0,
      plaster,
      "carmen-plaster",
    );
    for (const side of [-1, 1]) {
      const u = side * windowU;
      window(f, u, openingY, -0.48, 1.25, 1.38);
      f.block(u, openingY - 0.711, -0.2, 1.34, 0.08, 0.48, trim);
      f.block(side * 4.63, 0.59, -0.07, 6.0, 0.94, 0.31, base, "ashlar");
      const towerU = side * 6.12;
      f.block(
        towerU,
        5.49,
        -0.81,
        2.73,
        10.99,
        2.17,
        plaster,
        "carmen-plaster",
      );
      tower(f, towerU, 13.69 + side * 0.05);
      const lampU = side * 3.62;
      f.line(lampU, floor + 3.37, 0, lampU, floor + 3.47, 0.34, 0.055, iron);
      cylinder(
        ...f.point(lampU, floor + 3.73, 0.35),
        0.105,
        0.39,
        "#fcf0cb",
        6,
        0.81,
      );
      cylinder(
        ...f.point(lampU, floor + 3.97, 0.35),
        0.15,
        0.16,
        iron,
        6,
        0.18,
      );
      cylinder(...f.point(lampU, floor + 3.5, 0.35), 0.12, 0.08, iron, 6);
    }
    for (const [offset, height, protrusion, color] of [
      [-0.13, 0.16, 0.22, trim],
      [0.04, 0.13, 0.3, plaster],
      [0.16, 0.13, 0.37, trim],
    ]) {
      const band = top.map(([u, y]) => [u, y + offset]);
      panel(
        f,
        [...band, ...band.map(([u, y]) => [u, y + height]).reverse()],
        [],
        protrusion,
        protrusion,
        color,
        "limewash",
      );
    }
    f.block(0, 12.42, -0.01, 0.8, 0.25, 0.58, trim);
    f.block(0, 12.81, -0.01, 0.19, 0.75, 0.17, trim);
    f.block(0, 12.88, -0.01, 0.55, 0.16, 0.17, trim);
    portal(f, floor);

    const [nw, ne, se, sw] = hull;
    const eave = 9.1;
    const ridge = 11.87;
    const center = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const front = center(nw, ne);
    const rear = center(sw, se);
    const vertex = ([a, b], y) => [a, y, b];
    for (const [a, b, west] of [
      [nw, sw, true],
      [se, ne, false],
      [sw, se, false],
    ]) {
      const [ax, az] = a;
      const [bx, bz] = b;
      const side = facade(
        (ax + bx) / 2,
        (az + bz) / 2,
        Math.atan2(az - bz, bx - ax),
      );
      const len = Math.hypot(ax - bx, az - bz);
      side.block(
        0,
        eave / 2,
        -0.12,
        len,
        eave,
        0.26,
        plaster,
        "carmen-plaster",
      );
      side.block(0, 0.59, 0.025, len, 0.91, 0.26, base, "ashlar");
      if (west) {
        for (const u of [-15.2, -8, -1.0, 7.1, 14.2]) {
          side.block(u, 3.98, 0.21, 0.74, 7.9, 0.63, plaster, "carmen-plaster");
          side.block(u, 7.98, 0.23, 0.91, 0.22, 0.73, trim);
        }
        for (const [u, y] of [
          [-11.3, 6.2],
          [-4.56, 4.3],
          [3.14, 6.2],
          [10.43, 6.2],
        ]) {
          side.block(u, y, 0.055, 0.77, 1.28, 0.11, trim);
          window(side, u, y, 0.123, 0.54, 1.03);
        }
        side.block(-11.35, eave - 0.76, 0.25, 3.34, 0.23, 0.7, trim);
        side.rail(-12.91, -9.79, eave - 0.75, 0.49, "#788475", 0.31);
      }
    }
    tris(
      [vertex(sw, eave), vertex(se, eave), vertex(rear, ridge)],
      plaster,
      "carmen-plaster",
    );
    // The nave retains the slight skew of the mapped footprint.
    const overhang = ([x, z], sign) => [x + sign * 0.26, z];
    const a = vertex(overhang(nw, -1), eave);
    const b = vertex(overhang(ne, 1), eave);
    const c = vertex(overhang(se, 1), eave);
    const d = vertex(overhang(sw, -1), eave);
    const p = vertex(front, ridge);
    const q = vertex(rear, ridge);
    tris([a, p, q, a, q, d, p, b, c, p, c, q], tile, "roof");
    beam(p, q, 0.19, "#b38768");
    beam(a, d, 0.15, "#80634f");
    beam(b, c, 0.15, "#80634f");
  }

  function stall({ x, z, w, d, yaw, cloth }, rnd) {
    const y = sidewalkLevel([x, z]);
    const f = facade(x, z, yaw);
    const canvas = 2.03 + rnd() * 0.19;
    const apex = canvas + 0.49 + rnd() * 0.19;
    const aw = w * 0.5,
      ad = d * 0.5;
    const at = (u, h, v) => f.point(u, y + h, v);
    const corners = [
      [-aw, -ad],
      [aw, -ad],
      [aw, ad],
      [-aw, ad],
    ];
    for (let i = 0; i < 4; i++) {
      const [u, v] = corners[i];
      const [nu, nv] = corners[(i + 1) % 4];
      const a = at(u, canvas - 0.1, v);
      const b = at(nu, canvas - 0.1, nv);
      const mid = at((u + nu) / 2, canvas + 0.035, (v + nv) / 2);
      tris([a, mid, at(0, apex, 0), mid, b, at(0, apex, 0)], cloth);
      beam(a, mid, 0.044, cloth);
      beam(mid, b, 0.044, cloth);
      beam(at(0, apex, 0), a, 0.023, "#736057");
    }
    cylinder(...at(0, (apex - 0.04) / 2, 0), 0.035, apex - 0.04, iron, 8);
    cylinder(...at(0, apex + 0.025, 0), 0.061, 0.07, cloth, 8);

    const table = w * 0.8,
      front = d * 0.23;
    const tableDepth = d * 0.36;
    f.block(0, y + 0.8, front, table, 0.095, tableDepth, "#957359", "wood");
    f.block(0, y + 0.24, front, table, 0.09, tableDepth - 0.04, timber, "wood");
    for (const side of [-1, 1]) {
      for (const row of [-1, 1])
        f.block(
          side * table * 0.423,
          y + 0.4,
          front + row * tableDepth * 0.4,
          0.09,
          0.8,
          0.1,
          timber,
          "wood",
        );
      f.block(
        side * table * 0.34,
        y + 0.26,
        -d * 0.24,
        0.67,
        0.49,
        0.54,
        "#8a7360",
        "wood",
      );
    }
    const petals = [
      "#bb493e",
      "#cf6967",
      "#dca95a",
      "#e3c264",
      "#e5d6ba",
      "#9d6c93",
      "#944452",
    ];
    const foliage = ["#637744", "#52673c", "#72824c"];
    const pots = ["#6e5141", "#546c72", "#8b6555", "#5c5950"];
    for (let i = 0; i < 5; i++) {
      const u = w * (i / 5 - 0.3);
      const v = d * (0.47 + rnd() * 0.08);
      cylinder(...at(u, 0.15, v), 0.125, 0.25, pots[i % pots.length], 8, 1.21);
      ball(
        ...at(u, 0.31, v),
        0.165,
        0.16,
        0.157,
        foliage[i % foliage.length],
        "leaf",
        1,
      );
      for (let j = -1; j <= 1; j++)
        ball(
          ...at(u + j * 0.077, 0.45 - Math.abs(j) * 0.045, v),
          0.06,
          0.052,
          0.067,
          petals[(i + j + 1) % petals.length],
          "leaf",
          0,
        );
    }
    const columns = Math.floor(w / 0.31);
    for (let i = 0; i < columns * 2; i++) {
      const row = Math.floor(i / columns);
      const u =
        (((i % columns) + 0.5) / columns - 0.5) * table + (rnd() - 0.5) * 0.14;
      const v = front + (row - 0.5) * tableDepth * 0.53 + (rnd() - 0.5) * 0.16;
      const r = 0.083 + rnd() * 0.074;
      const h = 0.15 + rnd() * 0.12;
      const canopy = 1.05 + row * 0.17 + rnd() * 0.26;
      const color = petals[Math.floor(rnd() * petals.length)];
      cylinder(...at(u, 0.84 + h / 2, v), r, h, pots[i % pots.length], 8, 1.18);
      ball(
        ...at(u, canopy - 0.12, v),
        r * 1.25,
        0.15,
        r * 1.27,
        foliage[i % foliage.length],
        "leaf",
        0,
      );
      for (let j = 0; j < 5; j++) {
        const a = j * 2.4 + i;
        ball(
          ...at(
            u + Math.cos(a) * r * 0.95,
            canopy + rnd() * 0.1,
            v + Math.sin(a) * r * 0.88,
          ),
          0.062,
          0.052,
          0.065,
          color,
          "leaf",
          0,
        );
      }
    }
    for (const side of [-1, 1]) {
      cylinder(
        ...at(side * table * 0.47, 0.23, -d * 0.26),
        0.17,
        0.38,
        pots[1],
        10,
        1.27,
      );
      ball(
        ...at(side * table * 0.47, 0.58, -d * 0.26),
        0.24,
        0.29,
        0.22,
        foliage[side + 1],
        "leaf",
        1,
      );
    }
  }

  function circularPlanter(point, radius, main) {
    const [x, z] = point;
    const y = sidewalkLevel(point);
    const seat = main ? 0.44 : 0.28;
    const soil = radius - (main ? 0.48 : 0.26);
    cylinder(x, y + seat / 2, z, radius - 0.03, seat, "#9b8178", 40, 1.02);
    cylinder(x, y + seat + 0.022, z, radius, 0.072, "#b09a8e", 40);
    cylinder(x, y + seat + 0.105, z, soil + 0.08, 0.17, "#a08476", 40);
    cylinder(x, y + seat + 0.2, z, soil - 0.02, 0.045, "#6e654a", 36);
    if (main) {
      const n = 56,
        r = soil - 0.04;
      const at = (i, h) => [
        x + Math.cos((i * tau) / n) * r,
        y + seat + h,
        z + Math.sin((i * tau) / n) * r,
      ];
      for (let i = 0; i < n; i++) {
        beam(at(i, 0.51), at(i + 1, 0.51), 0.024, iron);
        beam(at(i, 0.21), at(i + 1, 0.51), 0.022, iron);
        beam(at(i, 0.51), at(i + 1, 0.21), 0.022, iron);
        if (i % 8 === 0) beam(at(i, 0.16), at(i, 0.55), 0.049, iron);
      }
    }
    for (let i = 0; i < (main ? 30 : 14); i++) {
      const a = i * 2.4;
      const r = soil * (0.4 + (i % 5) * 0.107);
      ball(
        x + Math.cos(a) * r,
        y + seat + 0.23,
        z + Math.sin(a) * r,
        0.3,
        0.12,
        0.24,
        i % 3 ? "#788052" : "#69774c",
        "leaf",
        1,
      );
    }
  }

  function plaza() {
    const rnd = seeded(3917);
    for (const entry of flowerStalls) stall(entry, rnd);
    circularPlanter(flowerTree, 2.98, true);
    for (const { point, radius } of flowerPlanterTrees)
      circularPlanter(point, radius, false);
    for (const [x, z, w, d] of flowerPlanters) {
      const y = sidewalkLevel([x, z]);
      box(x, y + 0.21, z, w, 0.4, d, "#82695a", 0.034, "wood");
      box(x, y + 0.403, z, w - 0.09, 0.023, d - 0.09, "#635840", 0.034);
      for (const sign of [-1, 1])
        for (const h of [0.11, 0.24, 0.37]) {
          box(
            x,
            y + h,
            z + sign * d * 0.507,
            w,
            0.109,
            0.057,
            "#a08a78",
            0.034,
            "wood",
          );
          box(
            x + sign * w * 0.492,
            y + h,
            z,
            0.055,
            0.108,
            d,
            "#8f7867",
            0.034,
            "wood",
          );
        }
      for (let i = 0; i < 9; i++)
        ball(
          x + (rnd() - 0.5) * w * 0.85,
          y + 0.425 + rnd() * 0.08,
          z + (rnd() - 0.5) * d * 0.87,
          0.16,
          0.084,
          0.13,
          "#78844f",
          "leaf",
          0,
        );
    }
    const [x, z] = [-90.8, 108.3];
    const y = sidewalkLevel([x, z]);
    cylinder(x, y + 0.016, z, 0.344, 0.035, "#948d83", 20);
    box(x + 0.77, y + 0.012, z, 0.39, 0.022, 0.52, iron, 0.033);
    for (let i = -4; i <= 4; i++)
      box(
        x + 0.77 + i * 0.038,
        y + 0.024,
        z,
        0.015,
        0.021,
        0.48,
        "#8f8a77",
        0.033,
      );
  }

  return { church, plaza };
}
