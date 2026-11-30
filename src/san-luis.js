import * as T from "three";
import { aguirreGarageRamp, santaAnaEntrance } from "./aguirre-layout.js";
import { buildSantaAnaGallery } from "./santa-ana.js";
import { santaAnaGallery } from "./santa-ana-layout.js";
import {
  padreSeminaryBack,
  seminaryCorner,
  seminaryCourts,
  seminaryEast,
  seminaryEnd,
} from "./bolivar-west-frontage.js";

const lime = "#f0ede3";
const edge = "#e3ddd1";
const timber = "#6a4939";
const mullion = "#a67d55";
const tile = "#a56b50";
const iron = "#49443c";
const stone = "#b9a898";
const floor = "#a18372";
const porchTile = "#9f7667";
const walk = 0.28;
const frontZ = (seminaryCorner.z + seminaryEnd) / 2;
const width = Math.hypot(
  seminaryEnd - seminaryCorner.z,
  seminaryEast(seminaryEnd) - seminaryCorner.x,
);
const yaw = Math.PI / 2 + Math.atan(0.039);
const southPortal = -26.23;

export function buildSanLuis({
  facade,
  box,
  add,
  beam,
  cylinder,
  ball,
  roof,
  poly,
  tris,
}) {
  const archSoffits = new Map();
  const urn = new T.LatheGeometry(
    [
      [0, 0],
      [0.62, 0],
      [0.66, 0.11],
      [0.39, 0.25],
      [0.41, 0.34],
      [0.68, 0.43],
      [0.88, 0.68],
      [0.86, 0.8],
      [0.65, 0.89],
      [0.85, 0.97],
      [0.86, 1],
      [0, 1],
    ].map(([x, y]) => new T.Vector2(x, y)),
    16,
  );
  const baluster = new T.LatheGeometry(
    [
      [0.93, 0],
      [0.85, 0.16],
      [0.54, 0.24],
      [0.88, 0.38],
      [0.83, 0.61],
      [0.46, 0.76],
      [0.64, 0.88],
      [0.9, 0.96],
      [0.9, 1],
    ].map(([x, y]) => new T.Vector2(x, y)),
    8,
  );
  const east = facade(seminaryEast(frontZ), frontZ, yaw);

  function surface(f, a, b, near, far, y, col, kind) {
    const outline = [
      [a, near],
      [b, near],
      [b, far],
      [a, far],
    ].map(([u, v]) => {
      const [x, , z] = f.point(u, 0, v);
      return [x, z];
    });
    poly(outline, y, col, kind);
  }
  function soffit(radius) {
    const key = radius.toFixed(4);
    if (!archSoffits.has(key)) {
      const vertices = [],
        normals = [];
      const segments = 24;
      const section = Array.from({ length: segments + 1 }, (_, i) => [
        Math.cos((i * Math.PI) / segments),
        Math.sin((i * Math.PI) / segments),
      ]);
      function vertex(index, z) {
        const [x, y] = section[index];
        vertices.push(x * radius, y * radius, z);
        normals.push(-x, -y, 0);
      }
      for (let i = 0; i < segments; i++) {
        vertex(i, 0);
        vertex(i + 1, 0);
        vertex(i + 1, -1);
        vertex(i, 0);
        vertex(i + 1, -1);
        vertex(i, -1);
      }
      const mesh = new T.BufferGeometry();
      mesh.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
      mesh.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
      archSoffits.set(key, mesh);
    }
    return archSoffits.get(key);
  }
  function scrollBalustrade(f, start, end, y, v, col = edge) {
    f.block((start + end) / 2, y + 0.062, v, end - start, 0.13, 0.36, col);
    f.block((start + end) / 2, y + 0.71, v, end - start, 0.15, 0.38, col);
    const count = Math.ceil((end - start) / 0.32);
    for (let i = 0; i < count; i++) {
      const u = start + ((end - start) * (i + 0.5)) / count;
      add(baluster, col, f.point(u, y + 0.13, v), [0.095, 0.51, 0.095]);
    }
  }
  function window(f, u, y, v, w, h, trim = edge) {
    f.window(u, y, v, w, h, trim);
    f.block(u, y, v + 0.204, 0.075, h - 0.055, 0.066, mullion);
    for (const j of [-1, 0])
      f.block(
        u,
        y + j * h * 0.245,
        v + 0.232,
        w - 0.067,
        0.063,
        0.052,
        mullion,
      );
  }
  function lantern(f, u, v, y) {
    f.line(u, y + 0.14, v, u, y + 0.53, v, 0.027, iron);
    cylinder(...f.point(u, y, v), 0.12, 0.28, "#8d7661", 6, 1.31);
    cylinder(...f.point(u, y + 0.19, v), 0.179, 0.13, iron, 6, 0.34);
    cylinder(...f.point(u, y - 0.15, v), 0.125, 0.05, iron, 6, 0.91);
  }
  function shutterLeaves(f, u, y, v, color, span) {
    for (const side of [-1, 1]) {
      const a = u + side * (span / 2 + 0.115);
      f.block(a, y + 1.21, v, 0.45, 2.42, 0.11, color);
      for (const h of [0.58, 1.48, 2.08]) {
        f.block(
          a,
          y + h,
          v + 0.064,
          0.32,
          h === 2.08 ? 0.38 : 0.62,
          0.038,
          "#ab896e",
        );
        f.block(
          a,
          y + h,
          v + 0.091,
          0.259,
          h === 2.08 ? 0.316 : 0.546,
          0.026,
          color,
        );
      }
      const top = y + 2.08;
      for (const s of [-1, 1]) {
        f.line(
          a - 0.113,
          top,
          v + 0.114,
          a,
          top + s * 0.113,
          v + 0.114,
          0.024,
          "#bd9f83",
        );
        f.line(
          a,
          top + s * 0.113,
          v + 0.114,
          a + 0.113,
          top,
          v + 0.114,
          0.024,
          "#bd9f83",
        );
      }
      for (const h of [0.26, 1.08, 1.83])
        f.block(a - side * 0.106, y + h, v + 0.121, 0.219, 0.061, 0.039, iron);
    }
  }

  function front() {
    const moduleWidths = [
      2.85, 2.55, 2.55, 2.55, 2.55, 2.55, 2.55, 3.35, 2.55, 2.55, 2.55, 2.55,
      2.55, 2.55, 2.85,
    ];
    const scale = width / moduleWidths.reduce((sum, w) => sum + w, 0);
    const deck = 5.3,
      top = 10.8;
    const sill = -3.31;
    const spring = 3.27;
    const pierFoot = 0.64;
    let edgeU = -width / 2;
    surface(
      east,
      -width / 2 - 0.035,
      width / 2 + 0.035,
      0.035,
      sill - 0.3,
      walk,
      porchTile,
      "bolivar-clay",
    );
    for (const [i, w] of moduleWidths.entries()) {
      const bay = w * scale,
        u = edgeU + bay / 2;
      const radius = bay * 0.43;
      east.bay(u, walk, 0.03, bay, spring + radius + 0.44 - walk, 1.06, lime);
      const [sx, sy, sz] = east.point(u, spring, -1.025);
      add(soffit(radius), "#ddd3c2", [sx, sy, sz], [1, 1, 2.32], yaw);
      east.block(
        u,
        (deck + spring + radius + 0.41) / 2,
        -0.46,
        bay + 0.018,
        deck - (spring + radius + 0.41),
        0.98,
        lime,
      );
      east.block(
        edgeU,
        walk + 0.29,
        -0.45,
        pierFoot,
        0.58,
        0.98,
        stone,
        "ashlar",
      );
      for (const [y, w0, h, d] of [
        [3.02, 0.68, 0.15, 1.08],
        [3.16, 0.74, 0.124, 1.18],
        [3.24, 0.65, 0.067, 1.08],
      ])
        east.block(edgeU, y, -0.45, w0, h, d, edge);
      const main = i === 7;
      const trim = i < 5 ? "#786052" : "#8b6148";
      if (main) {
        east.bay(u, walk, sill, bay - 0.25, 4.5, 3.36, edge);
        shutterLeaves(east, u, walk, sill + 0.17, timber, 2.19);
        east.block(u, 4.71, -5.47, bay - 0.125, 0.53, 4.09, lime);
        surface(
          east,
          u - 1.47,
          u + 1.47,
          sill - 0.05,
          -7.7,
          walk,
          "#a08975",
          "paving",
        );
        for (const v of [-4.07, -5.61]) lantern(east, u, v, 3.45);
      } else {
        east.block(u, deck / 2, -5.48, bay + 0.008, deck, 4.32, "#c4b6a6");
        const w0 = Math.min(1.82, bay * 0.67);
        east.arch(
          u,
          walk + 0.016,
          sill - 0.021,
          w0 + 0.22,
          3.81,
          edge,
          "#4d423a",
          0.113,
        );
        east.block(
          u,
          1.63,
          sill + 0.14,
          w0 * 0.83,
          2.59,
          0.105,
          i % 3 ? "#4e5350" : "#634638",
        );
        east.block(u, 2.96, sill + 0.217, w0, 0.12, 0.12, trim);
        for (const d of [-0.37, -0.2, 0, 0.21, 0.4])
          east.block(u + w0 * d, 3.21, sill + 0.225, 0.034, 0.49, 0.064, trim);
        east.block(u, 1.65, sill + 0.224, 0.078, 2.52, 0.102, trim);
        shutterLeaves(east, u, walk + 0.02, sill + 0.225, trim, w0);
        if (i % 3 === 1) {
          east.block(u, 1.38, sill + 0.218, w0 * 0.8, 0.092, 0.085, "#ad8d6e");
          east.block(u + 0.17, 1.26, sill + 0.27, 0.32, 0.25, 0.07, "#a28b73");
        }
        if (i % 3 !== 2) lantern(east, u, -2.05, 3.78);
      }
      window(east, u, 7.33, 0.05, i === 7 ? 1.54 : 1.19, 2.57);
      east.block(u, 5.74, 0.064, 1.76, 0.63, 0.15, edge);
      east.block(u, 5.74, 0.15, 1.55, 0.41, 0.05, lime);
      edgeU += bay;
    }
    east.block(width / 2, walk + 0.29, -0.46, 0.65, 0.58, 1.0, stone, "ashlar");
    east.block(
      0,
      (deck + top) / 2,
      -0.49,
      width + 0.14,
      top - deck,
      1.05,
      lime,
    );
    east.block(0, 8.02, -3.0, width + 0.02, 5.7, 4.65, lime);
    east.block(0, 7.08, -6.32, width + 0.02, 3.84, 2.08, lime);
    for (const [y, h, d] of [
      [4.94, 0.16, 1.15],
      [5.14, 0.13, 1.28],
      [5.29, 0.13, 1.04],
      [10.48, 0.18, 1.12],
      [10.84, 0.21, 1.29],
      [11.02, 0.15, 1.42],
    ])
      east.block(0, y, -0.3, width + 0.28, h, d, edge);
    for (let u = -width / 2 + 0.2; u < width / 2; u += 0.39)
      east.block(u, 10.69, 0.267, 0.17, 0.2, 0.235, lime);
    surface(
      east,
      -width / 2,
      width / 2,
      0.2,
      -5.54,
      10.91,
      "#b4a18b",
      "sidewalk",
    );
    const outerA = east.point(-width / 2 + 0.51, 10.9, -5.46);
    const outerB = east.point(width / 2 - 0.51, 10.9, -5.46);
    const innerA = east.point(-width / 2 + 0.51, 9.01, -10.16);
    const innerB = east.point(width / 2 - 0.51, 9.01, -10.16);
    tris([outerA, outerB, innerA, innerA, outerB, innerB], tile, "roof");
    east.block(0, 9.035, -10.1, width - 1, 0.16, 0.13, timber);

    const centers = [-width / 2 + 1.94, 0, width / 2 - 1.94];
    for (let j = 0; j < centers.length; j++) {
      const u = centers[j],
        central = j === 1;
      const h = central ? 3.36 : 2.68;
      east.block(u, 11.0 + h / 2, -2.06, 3.78, h, 3.88, lime);
      east.block(u, 11 + h, -2.03, 4.09, 0.31, 4.27, edge);
      window(
        east,
        u,
        11.06 + h * 0.49,
        0.08,
        central ? 1.22 : 1.06,
        central ? 1.62 : 1.26,
      );
      for (const side of [-1, 1]) {
        east.block(
          u + side * 1.64,
          11 + h * 0.48,
          0.091,
          0.27,
          h * 0.79,
          0.26,
          edge,
        );
        east.block(
          u + side * 1.66,
          11 + h * 0.83,
          0.135,
          0.44,
          0.26,
          0.36,
          lime,
        );
      }
      const [x, , z] = east.point(u, 0, -2.04);
      cylinder(x, 11 + h + 0.69, z, 1.76, 1.12, "#a4a18a", 4, 0.28);
      add(
        urn,
        edge,
        [x, 11 + h + 1.24, z],
        [0.24, central ? 0.64 : 0.47, 0.24],
      );
      if (central) {
        beam([x, 16.12, z], [x, 16.72, z], 0.046, iron);
        beam([x, 16.51, z - 0.17], [x, 16.51, z + 0.17], 0.044, iron);
      }
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          add(
            urn,
            edge,
            east.point(u + a * 1.68, 11 + h + 0.11, -2.04 + b * 1.64),
            [0.15, 0.32, 0.15],
          );
    }
    scrollBalustrade(east, centers[0] + 1.96, -1.9, 11.01, 0.13);
    scrollBalustrade(east, 1.9, centers[2] - 1.96, 11.01, 0.13);
  }

  function bolivar() {
    const start = seminaryCorner.x;
    const z = seminaryCorner.z;
    const length = start + 52.95;
    const dressed = facade(start - length / 2, z - 0.025, Math.PI);
    const plain = facade(-73.72, z - 0.019, Math.PI);
    function bolivarEaves(f, width, top) {
      f.block(0, top, 0.35, width + 0.15, 0.21, 1.05, lime);
      for (let u = -width / 2 + 0.23; u < width / 2; u += 0.5)
        f.block(u, top - 0.16, 0.35, 0.12, 0.17, 0.84, timber);
    }
    dressed.block(0, 4.32, 0.026, length, 8.64, 0.15, "#efeadd");
    dressed.block(0, 0.47, 0.1, length, 0.74, 0.15, "#ae9783", "portal-blocks");
    for (const y of [4.63, 4.86, 8.85, 9.08])
      dressed.block(0, y, 0.13, length + 0.03, 0.16, 0.31, edge);
    for (let j = 0; j < 16; j++) {
      const u = ((j - 7.5) * length) / 16;
      const col = j % 3 === 0 ? "#695048" : "#54524a";
      dressed.arch(u, 0.265, 0.129, 1.76, 3.65, lime, col, 0.107);
      dressed.block(u, 2.91, 0.307, 1.32, 0.09, 0.087, edge);
      dressed.block(u, 1.68, 0.295, 0.068, 2.55, 0.085, "#815a47");
      for (const q of [-0.28, 0, 0.28])
        dressed.block(u + q, 3.19, 0.293, 0.041, 0.49, 0.056, "#b0a38b");
      if (j % 3 === 1) dressed.block(u, 0.53, 0.272, 1.33, 0.44, 0.088, lime);
      if (j % 3 !== 0) {
        dressed.block(u, 1.68, 0.293, 1.22, 1.81, 0.045, "#4e5955");
        dressed.block(u, 0.83, 0.323, 1.24, 0.092, 0.084, "#8b6851");
        dressed.block(u, 1.99, 0.323, 1.22, 0.047, 0.062, "#8b6851");
        for (const vx of [-0.42, 0.24])
          dressed.block(
            u + vx,
            1.39,
            0.321,
            0.21,
            0.43,
            0.027,
            j % 4 === 1 ? "#a58b6d" : "#695346",
          );
      }
      if (j % 4 === 1) {
        dressed.line(u + 0.35, 3.99, 0.04, u + 0.35, 4.1, 0.34, 0.035, iron);
        dressed.line(u + 0.35, 4.1, 0.34, u + 0.35, 4.04, 0.56, 0.034, iron);
        box(
          ...dressed.point(u + 0.35, 4.013, 0.57),
          0.165,
          0.081,
          0.15,
          "#a38f70",
        );
      }
      dressed.window(u, 6.96, 0.061, 1.38, 2.46, edge);
      for (const y of [6.57, 7.36])
        dressed.block(u, y, 0.261, 1.32, 0.055, 0.071, "#8d5d47");
      dressed.block(u, 5.53, 0.075, 1.68, 0.53, 0.191, edge);
      dressed.block(u, 5.53, 0.188, 1.46, 0.35, 0.039, lime);
    }
    bolivarEaves(dressed, length, 9.21);

    const raised = facade(-55.85, z - 0.12, Math.PI);
    raised.block(0, 7.39, -0.67, 6.05, 6.1, 1.42, lime);
    for (const u of [-1.96, 1.96])
      raised.block(u, 2.17, -0.67, 2.13, 4.34, 1.42, lime);
    raised.bay(0, walk, 0.083, 2.3, 4.18, 1.49, lime);
    for (const u of [-1.92, 0, 1.92]) {
      if (u) raised.arch(u, 0.27, 0.093, 1.55, 3.75, edge, "#684c3a", 0.151);
      raised.arch(u, 5.26, 0.1, 1.42, 3.92, edge, "#4f4740", 0.161);
      raised.block(u, 6.64, 0.325, 0.068, 2.61, 0.072, timber);
      raised.block(u, 7.45, 0.325, 1.17, 0.069, 0.072, timber);
    }
    for (const y of [4.78, 9.61, 10.24])
      raised.block(0, y, 0.17, 6.15, 0.2, 0.37, edge);
    roof(-55.85, 8.67, 6.14, 5.12, 10.51, 1.37, tile);
    bolivarEaves(raised, 6.18, 10.49);

    const width = 29.5;
    plain.block(0, 4.43, 0.095, width, 8.86, 0.19, "#e6dfd0");
    plain.block(0, 0.46, 0.14, width, 0.59, 0.15, "#a79381", "portal-blocks");
    for (const y of [4.69, 8.54])
      plain.block(0, y, 0.149, width, 0.155, 0.24, edge);
    for (let i = 0; i < 9; i++) {
      const u = ((i - 4) * width) / 9;
      plain.window(u, 6.79, 0.173, 1.31, 2.22, edge);
      plain.block(
        u,
        1.67,
        0.2,
        1.47,
        2.79,
        0.08,
        i % 3 === 0 ? "#584a41" : "#726054",
      );
      plain.block(u, 3.145, 0.232, 1.72, 0.141, 0.24, edge);
      if (i % 2) plain.block(u, 1.65, 0.248, 0.063, 2.6, 0.056, timber);
    }
    bolivarEaves(plain, width, 9.13);
  }

  const north = seminaryCorner.z;
  const south = seminaryEnd;
  const west = -88.42;
  const crossAisle = 24.9;
  const [main, garden] = seminaryCourts;
  const yardHeight = walk - 0.004;

  function yardFloor(
    west,
    east,
    north,
    south,
    color = floor,
    texture = "paving",
  ) {
    poly(
      [
        [west, north],
        [east, north],
        [east, south],
        [west, south],
      ],
      yardHeight,
      color,
      texture,
    );
  }

  function mass(x1, x2, z1, z2, base, top, col = lime) {
    box(
      (x1 + x2) / 2,
      (base + top) / 2,
      (z1 + z2) / 2,
      x2 - x1,
      top - base,
      z2 - z1,
      col,
    );
  }

  function northSouthWing(x1, x2, z1, z2, passage, eave) {
    const half = 1.06;
    if (passage == null) {
      mass(x1, x2, z1, z2, 0, eave);
      return;
    }
    mass(x1, x2, z1, z2, 4.16, eave);
    mass(x1, passage - half, z1, z2, 0, 4.16);
    mass(passage + half, x2, z1, z2, 0, 4.16);
    yardFloor(passage - half, passage + half, z1, z2);
  }

  function wings() {
    northSouthWing(west, garden.east, north + 0.22, garden.north, -55.85, 9.02);
    northSouthWing(garden.east, -10.5, north + 0.22, main.north, null, 9.02);
    for (const [x1, x2, end] of [
      [west, santaAnaGallery.west, south - 0.12],
      [santaAnaGallery.west, santaAnaGallery.east, santaAnaGallery.back],
      [santaAnaGallery.east, main.west, south - 0.12],
    ]) mass(x1, x2, garden.south, end, 0, 8.92);
    northSouthWing(
      main.west,
      -9.88,
      main.south,
      south - 0.12,
      southPortal,
      8.92,
    );
    mass(west, garden.west, garden.north, garden.south, 0, 8.97);
    mass(garden.east, main.west, main.north, main.south, 3.9, 9.15);
    mass(garden.east, main.west, main.north, crossAisle - 1.03, 0, 3.9);
    mass(garden.east, main.west, crossAisle + 1.03, main.south, 0, 3.9);
    yardFloor(garden.east, main.west, crossAisle - 1.04, crossAisle + 1.04);

    roof(-49.83, 10.12, 78.12, 7.5, 9.24, 2.38, tile);
    roof(-49.24, 41.18, 78.45, 9.62, 9.11, 2.58, tile);
    roof(-81.09, 25.83, 14.63, 31.78, 9.09, 3.07, "#a46d50");
    roof(-46.68, 25.44, 14.28, 32.94, 9.37, 3.13, "#a96f54");
  }

  function gallery(f, length, bays, plants) {
    const pitch = length / bays;
    const floorY = 4.41;
    surface(
      f,
      -length / 2,
      length / 2,
      0.02,
      2.64,
      floorY,
      "#8c6d55",
      "planks",
    );
    f.block(0, floorY - 0.105, 1.29, length, 0.19, 2.67, timber);
    f.block(0, 8.07, 1.24, length, 0.14, 2.52, edge);
    f.rail(
      -length / 2 + 0.03,
      length / 2 - 0.03,
      floorY,
      2.54,
      "#664332",
      0.21,
    );
    for (let i = 0; i <= bays; i++) {
      const u = i * pitch - length / 2;
      f.block(u, walk + 0.22, 2.46, 0.42, 0.44, 0.41, stone);
      f.block(u, 2.34, 2.46, 0.23, 3.75, 0.22, timber);
      f.block(u, 6.12, 2.46, 0.19, 3.27, 0.2, timber);
      f.block(u, 4.24, 2.46, 0.43, 0.16, 0.43, timber);
      f.block(u, 7.82, 2.46, 0.39, 0.2, 0.4, timber);
      f.block(u, 8.055, 1.53, 0.21, 0.15, 2.26, timber);
      for (const sign of i === 0 ? [1] : i === bays ? [-1] : [-1, 1]) {
        f.line(u, 3.64, 2.46, u + sign * 0.47, 4.24, 2.46, 0.098, timber);
        f.line(u, 7.2, 2.46, u + sign * 0.47, 7.82, 2.46, 0.092, timber);
      }
    }
    for (let i = 0; i < bays; i++) {
      const u = (i + 0.5) * pitch - length / 2;
      const [x, , z] = f.point(u, 0, 0);
      f.arch(u, 4.51, 0.079, 1.12, 2.83, edge, "#6c4d3d", 0.12);
      const passage =
        (Math.abs(x - main.east) < 0.1 && Math.abs(z - frontZ) < 2.2) ||
        (Math.abs(z - main.south) < 0.1 && Math.abs(x - southPortal) < 1.76) ||
        (Math.abs(z - garden.north) < 0.1 && Math.abs(x + 55.85) < 2.15) ||
        ([main.west, garden.east].some((a) => Math.abs(x - a) < 0.1) &&
          Math.abs(z - crossAisle) < 1.65);
      if (!passage) {
        f.arch(
          u,
          walk,
          0.079,
          1.43,
          3.31,
          edge,
          i % 3 ? "#594f45" : "#815d48",
          0.12,
        );
        f.block(u, walk + 1.37, 0.259, 0.052, 2.7, 0.052, timber);
      }
      if (plants || i % 2 === 0) {
        const [px, , pz] = f.point(u, 0, 2.49);
        box(px, 5.28, pz, 0.55, 0.18, 0.55, "#81583f");
        ball(px, 5.47, pz, 0.34, 0.195, 0.28, "#657147", "leaf", 0);
        ball(
          px + 0.11,
          5.56,
          pz - 0.1,
          0.11,
          0.09,
          0.11,
          i % 2 ? "#b85f63" : "#cb7771",
          "plain",
          0,
        );
      }
    }
  }

  function courts() {
    for (const court of seminaryCourts) {
      const { west, east, north, south, garden } = court;
      const w = east - west,
        d = south - north,
        cx = (west + east) / 2,
        cz = (north + south) / 2;
      yardFloor(
        west - 0.02,
        east + 0.02,
        north - 0.02,
        south + 0.02,
        garden ? "#a3937c" : "#a7a08e",
      );
      gallery(facade(cx, north, 0), w, Math.round(w / 2.9), true);
      gallery(facade(cx, south, Math.PI), w, Math.round(w / 2.9), true);
      gallery(facade(west, cz, Math.PI / 2), d, Math.round(d / 2.9), true);
      gallery(facade(east, cz, -Math.PI / 2), d, Math.round(d / 2.9), !garden);
      if (!garden) continue;
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const x = cx + sx * 4.49,
            z = cz + sz * 4.51,
            hw = 3.33,
            hd = 3.1;
          box(x, 0.327, z, hw * 2 + 0.16, 0.13, hd * 2 + 0.16, "#ae9e83");
          poly(
            [
              [x - hw, z - hd],
              [x + hw, z - hd],
              [x + hw, z + hd],
              [x - hw, z + hd],
            ],
            0.403,
            "#81884b",
            "lawn",
          );
          for (const d0 of [-2.25, 0, 2.25])
            ball(
              x + d0,
              0.64,
              z + sz * 2.38,
              0.38,
              0.27,
              0.34,
              "#626f42",
              "leaf",
              0,
            );
        }
      cylinder(cx, 0.38, cz, 1.75, 0.22, "#a5947d", 12);
      cylinder(cx, 0.53, cz, 1.49, 0.13, "#b2a18a", 12);
      cylinder(cx, 0.602, cz, 1.33, 0.022, "#66918e", 12);
      cylinder(cx, 0.73, cz, 0.24, 0.29, "#ae9c85", 10, 0.74);
      cylinder(cx, 0.91, cz, 0.45, 0.1, "#b5a58c", 12, 1.11);
    }
    // Contemporary lift behind the timber gallery of the main cloister.
    const x = -38.12,
      z = 14.63;
    box(x, 3.22, z, 1.8, 5.86, 1.72, "#6f8584", 0, "glass");
    for (const dx of [-0.91, 0.91])
      for (const dz of [-0.87, 0.87])
        beam([x + dx, 0.28, z + dz], [x + dx, 6.24, z + dz], 0.1, "#6c736c");
    for (const y of [0.38, 4.38, 6.18]) {
      box(x, y, z, 1.94, 0.087, 1.87, "#606a63");
    }
  }

  function santaAna() {
    const center = (west - 9.85) / 2,
      f = facade(center, south, 0),
      length = -9.85 - west,
      portal = southPortal - center;
    const half = 1.2;
    const galleryStart = santaAnaGallery.west - center;
    const galleryEnd = santaAnaGallery.east - center;
    for (const [a, b] of [
      [-length / 2, galleryStart],
      [galleryEnd, portal - half],
      [portal + half, length / 2],
    ]) {
      f.block((a + b) / 2, 2.08, -0.2, b - a, 4.16, 0.4, "#e7dcca");
      f.block((a + b) / 2, 0.41, 0.04, b - a, 0.54, 0.13, "#ab9380", "ashlar");
    }
    for (const [a, b] of [[-length / 2, galleryStart], [galleryEnd, length / 2]])
      f.block((a + b) / 2, 6.59, -0.2, b - a, 4.86, 0.4, "#e7dcca");
    f.bay(portal, walk, 0.09, 2.73, 4.09, 0.67, edge);
    f.block(portal, 4.47, 0.03, 3.24, 0.18, 0.26, edge);
    surface(
      f,
      portal - 1.06,
      portal + 1.06,
      0.74,
      0,
      walk - 0.012,
      "#b1a28d",
      "paving",
    );
    for (const [a, b] of [[-length / 2, galleryStart], [galleryEnd, length / 2]])
      for (let u = a + 0.34; u < b; u += 0.56)
        f.block(u, 8.84, 0.06, 0.101, 0.16, 0.73, timber);
    for (const u of [-37.1, -4.8, 8.1, 15.2, 25.6, 31.4]) {
      window(f, u, 6.48, 0.038, 0.92, 1.57);
      if (u < 20) f.arch(u, 0.28, 0.093, 1.19, 2.86, edge, "#795d49", 0.125);
    }
    for (const u of [11.7, 29.8]) {
      const [x, , z] = f.point(u, 0, 0.27);
      f.line(u, 3.4, 0.03, u, 3.4, 0.29, 0.028, iron);
      f.line(u, 3.4, 0.29, u, 3.13, 0.29, 0.027, iron);
      cylinder(x, 3.025, z, 0.119, 0.17, "#ab6e51", 8, 1.45);
      ball(x, 3.17, z, 0.21, 0.18, 0.18, "#66764a", "leaf", 0);
    }
    buildSantaAnaGallery({ facade, box, poly, beam, cylinder, ball, tris });
  }

  function westCourt() {
    const rear = facade(west, 28.5, -Math.PI / 2);
    for (const u of [-14, -10.4, -6.8, -3.2, 0.4, 4, 7.6, 11.2, 14.8]) {
      rear.arch(u, 0.28, 0.04, 1.16, 2.95, edge, "#6e594b", 0.12);
      rear.arch(u, 5.62, 0.04, 1.24, 2.25, edge, "#77766c", 0.14);
      rear.block(u, 5.6, 0.16, 1.47, 0.1, 0.25, edge);
      rear.block(u, 6.48, 0.23, 0.061, 1.69, 0.066, timber);
      rear.block(u, 6.9, 0.23, 1.13, 0.063, 0.063, timber);
    }
    for (const y of [0.57, 4.38, 8.73])
      rear.block(0, y, 0.044, 34.7, 0.15, 0.23, edge);
    for (let u = -16.8; u < 17.2; u += 0.6)
      rear.block(u, 8.99, 0.06, 0.116, 0.18, 0.83, timber);
    poly(
      [
        [padreSeminaryBack(22.85), 22.85],
        [west, 22.85],
        [west, 40.35],
        [padreSeminaryBack(40.35), 40.35],
      ],
      yardHeight,
      "#93897d",
      "setts",
    );
    const adobeWest = -106.79;
    const adobeWidth = west - adobeWest;
    const adobeCenter = (west + adobeWest) / 2;
    const adobeEnd = santaAnaEntrance.north - 0.13;
    const adobeStart = 40.32;
    const adobeMid = (adobeStart + adobeEnd) / 2;
    mass(adobeWest, west, adobeStart, adobeEnd, 0, 3.88, "#e6dfd0");
    roof(
      adobeCenter,
      adobeMid,
      adobeWidth,
      adobeEnd - adobeStart - 0.34,
      3.89,
      1.63,
      "#a4775d",
    );
    const short = facade(adobeCenter, adobeEnd, 0);
    short.block(0, 0.48, 0.039, adobeWidth, 0.6, 0.1, "#aa927b", "ashlar");
    for (const u of [-7.3, -2.1, 4.25])
      short.arch(u, 0.27, 0.071, 1.4, 2.65, "#c4b29a", "#795c47", 0.102);
    const streetWing = facade(adobeWest, adobeMid, -Math.PI / 2);
    const wingSpan = adobeEnd - adobeStart;
    streetWing.block(
      0,
      0.47,
      0.072,
      wingSpan,
      0.37,
      0.122,
      "#c2ae9e",
      "ashlar",
    );
    streetWing.block(0.56, 1.71, 0.061, 1.45, 2.79, 0.139, "#827466");
    for (const u of [0.23, 0.9]) {
      streetWing.block(u, 1.69, 0.153, 0.65, 2.64, 0.094, "#6e5549");
      for (const y of [0.99, 2.28])
        streetWing.block(u, y, 0.214, 0.51, 0.94, 0.038, "#785e50");
    }
    for (let u = -wingSpan / 2 + 0.26; u < wingSpan / 2; u += 0.42)
      streetWing.block(u, 3.82, 0.191, 0.091, 0.17, 0.61, timber);
    const gate = facade(
      adobeWest + 0.22,
      (santaAnaEntrance.north + santaAnaEntrance.south) / 2,
      -Math.PI / 2,
    );
    for (const u of [-1.37, 1.28]) {
      gate.block(u, 1.65, 0.09, 0.31, 2.78, 0.42, "#9f8371", "ashlar");
      gate.block(u, 2.99, 0.09, 0.41, 0.18, 0.52, stone);
      // Leaves folded back on either wall preserve a clear passage.
      for (let v = -0.26; v >= -1.42; v -= 0.15)
        gate.block(u + Math.sign(-u) * 0.18, 1.46, v, 0.041, 2.32, 0.045, iron);
      for (const y of [0.46, 2.51])
        gate.block(
          u + Math.sign(-u) * 0.18,
          y,
          -0.84,
          0.055,
          0.055,
          1.33,
          iron,
        );
    }
    const garage = aguirreGarageRamp.z;
    const fence = facade(
      padreSeminaryBack(garage),
      garage,
      -Math.PI / 2 - Math.atan(0.053),
    );
    for (const [a, b] of [
      [-8.42, -3.01],
      [2.84, 8.99],
    ]) {
      for (const y of [0.47, 2.0, 2.23])
        fence.block((a + b) / 2, y, 0.023, b - a, 0.075, 0.065, iron);
      for (let u = a; u <= b; u += 0.198)
        fence.block(u, 1.41, 0.023, 0.049, 1.92, 0.055, iron);
    }
    for (const u of [-8.42, -3.01, 2.84, 8.99]) {
      fence.block(u, 1.27, 0.02, 0.28, 2.21, 0.32, "#8e8272");
      fence.block(u, 2.38, 0.02, 0.36, 0.2, 0.37, stone);
    }
    // The swing leaves are parked behind the piers, leaving the service apron open.
    for (const u of [-2.99, 2.82]) {
      for (let v = -0.19; v > -2.49; v -= 0.21)
        fence.block(u, 1.34, v, 0.055, 1.83, 0.052, iron);
      for (const y of [0.47, 1.98, 2.23])
        fence.block(u, y, -1.33, 0.065, 0.07, 2.45, iron);
    }
  }

  function umbrella(x, z, y, r, colors, phase) {
    cylinder(x, y + 0.92, z, 0.028, 1.84, "#6a6259", 8);
    const rim = (a) => [x + r * Math.cos(a), y + 1.71, z + r * Math.sin(a)];
    const peak = [x, y + 2.02, z];
    for (let j = 0; j < 8; j++) {
      const a = phase + (j * Math.PI) / 4;
      tris([peak, rim(a + Math.PI / 4), rim(a)], colors[j % colors.length]);
    }
  }

  function streetFurniture() {
    for (const [x, z] of [
      [-36.1, 32.68],
      [-33.2, 33.18],
      [-30.28, 33.45],
      [-37.19, 27.68],
    ]) {
      umbrella(x, z, walk, 1.16, ["#d3c1ac", "#d8c8b7"], Math.PI / 8);
      cylinder(x, 0.94, z, 0.43, 0.07, "#996e50", 12);
      for (const side of [-1, 1]) {
        box(x + side * 0.68, 0.68, z, 0.36, 0.08, 0.38, "#86705b");
        box(x + side * 0.851, 0.88, z, 0.07, 0.39, 0.38, "#86705b");
      }
    }
  }

  return function seminary() {
    yardFloor(
      seminaryEast(frontZ) - 7.96,
      main.east + 0.015,
      frontZ - 1.52,
      frontZ + 1.52,
    );
    front();
    bolivar();
    wings();
    courts();
    santaAna();
    westCourt();
    streetFurniture();
  };
}
