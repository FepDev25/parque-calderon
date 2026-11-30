import { BufferGeometry, CapsuleGeometry, Float32BufferAttribute, Quaternion, Vector3 } from "three";
import { seeded } from "./geography.js";
import {
  northCathedralFace, passageWall, santaAnaGallery as gallery, santaAnaRelief, terraceEntry,
} from "./santa-ana-layout.js";
import { lettering } from "./sculpture.js";
import { sidewalkHeight } from "./streets.js";

const plaster = "#e7dfcf";
const stone = "#baaa94";
const oak = "#684638";
const boards = "#835d45";
const iron = "#403c36";
const leaf = ["#495e34", "#586c39", "#657c44"];
const petals = ["#b6434f", "#cc5668", "#9e3749", "#da746e", "#e2c3b0"];

function flowerBox({ box, ball }, random, x, y, z, width, depth) {
  box(x, y, z, width, 0.13, depth, boards, 0, "wood", true);
  box(x, y + 0.067, z, width + 0.031, 0.028, depth + 0.04, oak, 0, "wood", true);
  for (let i = 0; i < Math.ceil(width / 0.073); i++) {
    const dx = (random() - 0.5) * width * 0.98;
    const dy = random() * 0.18;
    const dz = (random() - 0.35) * depth;
    ball(x + dx, y + dy + 0.105, z + dz, 0.082, 0.066, 0.079, leaf[i % leaf.length], "leaf", 1);
    ball(x + dx, y + dy + 0.16, z + dz + 0.046, 0.056, 0.037, 0.052, petals[i % petals.length]);
  }
}

export function buildSantaAnaGallery(api) {
  const { facade, box, poly, beam, cylinder, ball, tris } = api;
  const { west, east, back, face, deck, eave } = gallery;
  const floor = sidewalkHeight;
  const length = east - west;
  const center = (west + east) / 2;
  const half = length / 2;
  const bays = 9;
  const spacing = length / bays;
  const depth = face - back;
  const random = seeded(1557);
  const f = facade(center, face, 0);
  const deckOutline = [[west, back], [east, back], [east, face], [west, face]];
  poly(deckOutline, floor + 0.003, "#928879", "andesite");
  poly(deckOutline, deck, "#825c45", "wood");
  f.block(0, deck - 0.085, -depth / 2, length, 0.16, depth, boards, "wood");
  f.block(0, deck - 0.05, 0.035, length, 0.24, 0.20, oak, "wood", true);
  f.block(0, deck - 0.2, 0.105, length, 0.045, 0.09, stone);
  f.block(0, deck + 0.16, 0.02, length, 0.095, 0.09, boards, "wood", true);
  f.block(0, deck + 0.94, 0.02, length, 0.082, 0.13, oak, "wood", true);
  for (let u = -half + 0.18; u < half; u += 0.14)
    f.block(u, deck + 0.53, 0.02, 0.035, 0.75, 0.041, "#b6a38b", "wood", true);

  const a = f.point(-half - 0.27, eave + 0.57, -depth - 0.14);
  const b = f.point(half + 0.27, eave + 0.57, -depth - 0.14);
  const c = f.point(half + 0.27, eave, 0.32);
  const d = f.point(-half - 0.27, eave, 0.32);
  tris([a, d, b, d, c, b], "#9b674d", "roof");
  tris([a, b, d, d, b, c].map(([x, y, z]) => [x, y - 0.058, z]), boards, "wood");
  f.block(0, eave - 0.05, 0.32, length + 0.54, 0.125, 0.13, boards, "wood", true);
  for (let u = -half + 0.13; u < half; u += 0.39)
    f.line(u, eave + 0.51, -depth, u, eave - 0.06, 0.31, 0.093, oak);

  for (let i = 0; i <= bays; i++) {
    const u = -half + i * spacing;
    f.block(u, floor + 0.16, -0.07, 0.38, 0.32, 0.35, stone, "ashlar", true);
    f.block(u, (floor + 0.30 + deck) / 2, -0.07, 0.228, deck - floor - 0.30, 0.222, oak, "wood", true);
    f.block(u, (deck + eave) / 2, -0.07, 0.189, eave - deck, 0.18, boards, "wood", true);
    f.block(u, deck - 0.21, -depth / 2, 0.15, 0.15, depth + 0.08, oak, "wood");
    if (i < bays) f.line(u, deck - 0.68, -0.07, u + 0.31, deck - 0.18, -0.07, 0.084, oak);
    if (i === bays) break;
    const mid = u + spacing / 2;
    // The openings sit on the inner wall, behind the public gallery.
    const color = i % 3 === 1 ? "#454d43" : "#584135";
    const bottom = floor + 0.058;
    f.block(mid, bottom + 1.11, -depth + 0.071, 1.35, 2.22, 0.14, oak, "wood");
    f.block(mid, bottom + 1.11, -depth + 0.157, 1.18, 2.04, 0.034, color, "wood");
    f.block(mid, bottom + 0.002, -depth + 0.12, 1.51, 0.114, 0.47, stone, "ashlar");
    for (const side of [-1, 1]) {
      f.block(mid + side * 0.032, bottom + 1.05, -depth + 0.19, 0.039, 2.0, 0.03, boards, "wood");
      f.block(mid + side * 0.31, bottom + 0.55, -depth + 0.19, 0.41, 0.52, 0.034, boards, "wood");
    }
    f.block(mid, bottom + 1.64, -depth + 0.19, 1.17, 0.059, 0.039, boards, "wood");
    f.window(mid, deck + 1.44, -depth + 0.035, 0.93, 1.52, plaster);
    const [x, , z] = f.point(mid + 0.13, 0, -0.015);
    flowerBox(api, random, x, deck + 0.75, z, 0.76 + random() * 0.21, 0.27);
    if (i % 4 === 2) continue;
    const basketZ = face - 0.32;
    const basketY = deck - 1.03 + (i % 3) * 0.10;
    for (const side of [-1, 1])
      beam([x, deck - 0.17, basketZ], [x + side * 0.22, basketY + 0.08, basketZ], 0.011, iron);
    flowerBox(api, random, x, basketY, basketZ, 0.52, 0.24);
    // Warm bulbs and their sockets follow the underside of the timber gallery.
    f.block(mid - 0.72, deck - 0.20, -0.72, 0.12, 0.087, 0.12, iron);
    ball(center + mid - 0.72, deck - 0.3, face - 0.72, 0.055, 0.075, 0.055, "#fcf0cb");
    if (i % 2 !== 0) continue;
    const px = center + u + 0.45;
    const pz = face - 0.31;
    cylinder(px, floor + 0.185, pz, 0.218, 0.37, "#ac6950", 10, 1.22);
    cylinder(px, floor + 0.355, pz, 0.271, 0.058, "#b87b5a", 11);
    ball(px, floor + 0.48, pz, 0.3, 0.19, 0.263, leaf[i % 3], "leaf", 1);
    for (let j = 0; j < 7; j++) {
      const angle = j * Math.PI * 2 / 7;
      ball(px + Math.cos(angle) * 0.19, floor + 0.56 + random() * 0.07, pz + Math.sin(angle) * 0.15,
        0.055, 0.039, 0.052, petals[(i + j) % petals.length]);
    }
    if (i === 4 || i === 8) {
      const seat = u;
      for (const side of [-1, 1])
        f.block(seat + side * 0.54, floor + 0.20, -depth + 0.42, 0.086, 0.39, 0.31, oak);
      f.block(seat, floor + 0.415, -depth + 0.46, 1.25, 0.071, 0.43, boards, "wood");
      f.block(seat, floor + 0.68, -depth + 0.29, 1.25, 0.26, 0.062, oak, "wood");
    }
  }
  for (let x = west + 1.0; x < east; x += 3.8) {
    cylinder(x, floor + 0.011, face + 0.22, 0.068, 0.016, iron, 12);
    cylinder(x, floor + 0.021, face + 0.22, 0.041, 0.009, "#fcf0cb", 12);
  }
}

function drapery(rings, folds) {
  const geometry = new BufferGeometry();
  const steps = 28;
  const vertices = [];
  const index = [];
  for (const [row, [x, y, z, width, depth]] of rings.entries()) {
    for (let j = 0; j < steps; j++) {
      const a = j * Math.PI * 2 / steps;
      const ripple = 1 + folds * (Math.sin(a * 7 + row * 0.42) + 0.42 * Math.sin(a * 12 - row * 0.19));
      vertices.push(x + Math.cos(a) * width * ripple, y, z + Math.sin(a) * depth * ripple);
      if (!row) continue;
      const bottom = (row - 1) * steps + j;
      const next = (row - 1) * steps + (j + 1) % steps;
      index.push(bottom, bottom + steps, next, next, bottom + steps, next + steps);
    }
  }
  geometry.setIndex(index);
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function buildSantaAnaRelief(f, u, { add, ball }) {
  const { base } = santaAnaRelief;
  const limestone = "#d3caba";
  const pale = "#ded6c8";
  const shadow = "#bcb2a2";
  const place = (x, y, z) => f.point(u - x, base + y, z);
  const form = (rings, strength, color) =>
    add(drapery(rings.map(([x, ...section]) => [-x, ...section]), strength),
      color, place(0, 0, 0.16), [1, 1, 1], f.yaw);
  const detail = (x, y, z, a, b, c, color = pale) =>
    ball(...place(x, y, z), a, b, c, color);
  function sleeve(from, to, radius) {
    const start = new Vector3(...place(...from));
    const end = new Vector3(...place(...to));
    const axis = end.clone().sub(start);
    const geometry = new CapsuleGeometry(radius, Math.max(0.025, axis.length() - radius), 5, 10);
    const rotation = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis.normalize());
    add(geometry, limestone, start.lerp(end, 0.5).toArray(), [1, 1, 1], 0, "plain", rotation);
  }
  f.block(u, base - 0.11, 0.23, 1.19, 0.15, 0.57, shadow, "ashlar");
  f.block(u, base + 0.004, 0.27, 1.36, 0.095, 0.61, limestone, "ashlar");
  f.block(u, base - 0.212, 0.15, 1.02, 0.073, 0.43, "#aa9b87", "ashlar");
  form([
    [-0.11, 0.052, 0.12, 0.33, 0.20], [-0.12, 0.24, 0.13, 0.33, 0.215],
    [-0.09, 0.56, 0.145, 0.29, 0.204], [-0.035, 0.82, 0.14, 0.235, 0.169],
    [-0.025, 1.09, 0.127, 0.242, 0.162], [0.005, 1.36, 0.12, 0.267, 0.15],
    [0.043, 1.5, 0.12, 0.147, 0.12], [0.043, 1.56, 0.12, 0.09, 0.08],
  ], 0.125, limestone);
  form([
    [0.014, 1.04, 0.089, 0.283, 0.116], [0.028, 1.29, 0.10, 0.271, 0.142],
    [0.049, 1.53, 0.11, 0.163, 0.115], [0.042, 1.64, 0.105, 0.136, 0.106],
    [0.033, 1.79, 0.105, 0.105, 0.09], [0.033, 1.835, 0.101, 0.033, 0.042],
  ], 0.05, shadow);
  form([
    [0.355, 0.055, 0.247, 0.192, 0.123], [0.367, 0.28, 0.248, 0.16, 0.127],
    [0.329, 0.57, 0.26, 0.117, 0.105], [0.34, 0.85, 0.245, 0.159, 0.128],
    [0.33, 0.99, 0.213, 0.085, 0.079],
  ], 0.11, limestone);
  detail(0.039, 1.685, 0.352, 0.091, 0.12, 0.074);
  detail(0.024, 1.671, 0.425, 0.023, 0.035, 0.029);
  detail(0.333, 1.066, 0.459, 0.082, 0.11, 0.078);
  detail(0.32, 1.051, 0.529, 0.021, 0.027, 0.024);
  for (const side of [-1, 1]) {
    detail(0.333 + side * 0.065, 1.105, 0.433, 0.035, 0.075, 0.061, shadow);
    detail(0.335 + side * 0.08, 0.065, 0.43, 0.056, 0.034, 0.085);
  }
  sleeve([-0.17, 1.385, 0.34], [-0.135, 1.13, 0.423], 0.077);
  sleeve([-0.135, 1.13, 0.423], [0.108, 1.17, 0.483], 0.063);
  detail(0.146, 1.18, 0.49, 0.069, 0.036, 0.039);
  sleeve([0.22, 1.385, 0.32], [0.38, 1.155, 0.41], 0.069);
  detail(0.415, 1.146, 0.443, 0.05, 0.039, 0.041);
  sleeve([0.43, 0.922, 0.46], [0.30, 0.77, 0.53], 0.043);
  sleeve([0.221, 0.88, 0.457], [0.31, 0.785, 0.538], 0.039);
  detail(0.305, 0.775, 0.558, 0.046, 0.034, 0.035);
}

export function buildTerraceEntry(f, opening, ring) {
  const { radius, sill, spring } = terraceEntry;
  const masonry = "#ad977e";
  const gate = "#43534c";
  ring(f, opening.u, spring, radius, radius, 0.14, masonry, 0.16);
  for (const side of [-1, 1]) {
    f.block(opening.u + side * (radius + 0.081), (spring + sill) / 2, 0.075,
      0.164, spring - sill, 0.33, masonry, "ashlar");
    f.block(opening.u + side * radius, 1.69, -0.46, 0.16, 2.57, 0.93, "#a7927c", "ashlar");
  }
  const floor = sidewalkHeight + 0.006;
  f.block(opening.u, (sill + floor) / 2, 0.23, 1.56, sill - floor, 0.65, masonry, "ashlar");
  f.block(opening.u, floor + 0.069, 0.53, 1.64, 0.138, 0.33, "#a89580", "ashlar", true);
  for (let i = 0; i < 6; i++) {
    const top = sill + (i + 1) * 0.149;
    f.block(opening.u + i * 0.047, (top + sill) / 2, -0.36 - i * 0.24,
      1.26 - i * 0.05, top - sill, 0.26, "#907a66", "ashlar", true);
  }
  f.block(opening.u, 1.7, -1.84, 1.37, 2.39, 0.14, "#493d34");
  for (const h of [0.72, 1.21, 2.3])
    f.block(opening.u, h, -0.22, radius * 1.94, 0.04, 0.035, gate, "plain", true);
  for (let i = -5; i <= 5; i++) {
    const dx = i * 0.118;
    const top = spring + Math.sqrt(radius ** 2 - dx ** 2) - 0.075;
    f.block(opening.u + dx, (top + sill) / 2, -0.22, 0.027, top - sill, 0.027, gate, "plain", true);
  }
}

export function addSantaAnaPlaques(site) {
  for (const sign of [
    { x: santaAnaRelief.x, y: santaAnaRelief.base - 0.93, w: 0.78, h: 0.37,
      lines: ["CALLE", "SANTA ANA"], background: "#c3b39e", ink: "#473d35" },
    { x: terraceEntry.x + 1.21, y: 2.22, w: 0.72, h: 0.4,
      lines: ["TERRAZA", "SANTA ANA  ↗"], background: "#4e463c", ink: "#f2ddad" },
  ]) {
    const mesh = lettering(sign.w, sign.h, sign.lines, sign.background, sign.ink);
    mesh.position.set(sign.x, sign.y, passageWall(sign.x) - 0.057);
    mesh.rotation.y = northCathedralFace;
    mesh.userData.id = "santa-ana";
    site.add(mesh);
  }
}

export function buildSantaAnaPlanters({ cylinder, ball }) {
  const random = seeded(1947);
  const foliage = ["#435c35", "#50683d", "#597340", "#66754a"];
  for (const [i, [x, z]] of [
    [-96, 51.54], [-86.5, 51.54], [-76.8, 51.32], [-64.5, 51],
    [-51.5, 50.73], [-39.5, 50.49], [-28.5, 50.28],
  ].entries()) {
    const size = 0.83 + random() * 0.24;
    cylinder(x, 0.64, z, 0.292, 0.71, i % 2 ? "#a76a4c" : "#9a6045", 14, 1.27);
    cylinder(x, 0.99, z, 0.385, 0.067, "#b27754", 14);
    cylinder(x, 1.023, z, 0.34, 0.028, "#69513f", 12);
    cylinder(x, 1.48, z, 0.04, 0.92, "#6f5742", 8, 0.51);
    for (let row = 0; row < 12; row++) {
      const taper = 1 - row / 13;
      const length = (0.09 + taper * 0.25) * size;
      const y = 1.14 + row * 0.143 * size;
      for (let j = 0; j < 4; j++) {
        const angle = j * Math.PI / 2 + row * 1.07 + random() * 0.39;
        const spread = length * (0.66 + random() * 0.36);
        ball(x + Math.cos(angle) * spread, y + random() * 0.08, z + Math.sin(angle) * spread,
          length * 0.65, length * 0.56, length * 0.69, foliage[(row + i + j) % foliage.length], "leaf", 1);
      }
    }
  }
}
