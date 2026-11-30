import { buildSucreFrontage } from "./sucre-frontage.js";
import { buildCarmenScene } from "./carmen-scene.js";
import * as T from "three";
import { buildMunicipalBlock } from "./municipal-block.js";
import { buildBolivarBlock } from "./bolivar-block.js";
import { buildWestBolivar } from "./bolivar-west.js";
import { buildSanLuis } from "./san-luis.js";
import { buildAguirreFrontage } from "./aguirre-frontage.js";
import { buildCathedralRear } from "./cathedral-rear.js";
import { buildCathedralSides } from "./cathedral-sides.js";
import {
  buildCorderoFrontage,
  canonigosEnd,
  sagrarioAccess,
  sagrarioWing,
  sagrarioWingEnd,
} from "./cordero-frontage.js";
import { isSection } from "./site-boundary.js";

// Facade coordinates are measured along the frontage (u) and out towards the street (v).
export function heritageBuilders({
  box,
  add,
  beam,
  ball,
  roof,
  opening,
  cylinder,
  poly,
  tris,
}) {
  const lime = "#eee9d9",
    edge = "#ded9c9",
    timber = "#624a38",
    glass = "#535651",
    iron = "#484d48",
    tile = "#ad6847",
    pink = "#b98f79",
    sand = "#cfac96";
  const tau = Math.PI * 2;
  const spandrels = new Map(),
    rings = new Map();
  function facade(x, z, yaw) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const point = (u, y, v) => [x + c * u + s * v, y, z - s * u + c * v];
    function block(u, y, v, w, h, d, col, kind, essential = false) {
      box(...point(u, y, v), w, h, d, col, yaw, kind, essential);
    }
    function arch(u, y, v, w, h, col, fill, depth = 0.25) {
      opening(...point(u, y, v), w, h, yaw, col, fill, depth);
    }
    function bay(u, y, v, w, h, depth, col) {
      // Material above a semicircular void. Piers and the back wall sit at distinct depths.
      const r = w * 0.43,
        top = r + 0.42,
        key = w.toFixed(3);
      if (!spandrels.has(key)) {
        const shape = new T.Shape();
        shape.moveTo(-w / 2, 0);
        shape.lineTo(-r, 0);
        shape.absarc(0, 0, r, Math.PI, 0, true);
        shape.lineTo(w / 2, 0);
        shape.lineTo(w / 2, top);
        shape.lineTo(-w / 2, top);
        shape.closePath();
        spandrels.set(
          key,
          new T.ExtrudeGeometry(shape, {
            depth: 1,
            bevelEnabled: false,
            curveSegments: 12,
          }),
        );
      }
      add(
        spandrels.get(key),
        col,
        point(u, y + h - top, v - depth),
        [1, 1, depth],
        yaw,
      );
      for (const sign of [-1, 1]) {
        const pier = w / 2 - r,
          center = u + sign * (w / 2 - pier / 2);
        block(
          center,
          y + (h - top) / 2,
          v - depth / 2,
          pier,
          h - top,
          depth,
          col,
        );
        block(
          center,
          y + h - top - 0.08,
          v - depth / 2,
          pier + 0.15,
          0.19,
          depth + 0.13,
          edge,
        );
      }
    }
    function window(u, y, v, w, h, trim = lime) {
      block(u, y, v, w + 0.26, h + 0.28, 0.14, trim);
      block(u, y, v + 0.1, w, h, 0.11, glass);
      block(u, y, v + 0.19, 0.1, h, 0.08, timber);
      block(u, y + h * 0.2, v + 0.19, w, 0.1, 0.08, timber);
      block(u, y - h / 2 - 0.09, v + 0.14, w + 0.48, 0.18, 0.44, trim);
    }
    function circle(u, y, v, r, col, width) {
      const key = width / r;
      if (!rings.has(key)) rings.set(key, new T.TorusGeometry(1, key, 6, 40));
      add(rings.get(key), col, point(u, y, v), [r, r, r], yaw);
    }
    function line(u, y, v, U, Y, V, thickness, col) {
      beam(point(u, y, v), point(U, Y, V), thickness, col);
    }
    function rail(start, end, y, v, col, spacing = 0.55) {
      const length = end - start,
        n = Math.ceil(length / spacing);
      block((start + end) / 2, y + 0.92, v, length, 0.15, 0.15, col);
      block((start + end) / 2, y + 0.14, v, length, 0.12, 0.12, col);
      for (let j = 0; j <= n; j++)
        block(start + (j * length) / n, y + 0.51, v, 0.095, 0.79, 0.1, col);
    }
    return { point, block, arch, bay, window, circle, line, rail, yaw };
  }
  function finial(x, y, z, size = 0.48) {
    cylinder(x, y + 0.12, z, size * 0.86, 0.24, edge, 12);
    ball(x, y + size, z, size, size * 1.15, size, edge);
  }
  function dome(x, y, z, r, h, color) {
    const pts = Array.from({ length: 17 }, (_, i) => {
      const a = (i * Math.PI) / 32;
      return new T.Vector2(r * Math.cos(a), h * Math.sin(a));
    });
    add(new T.LatheGeometry(pts, 48), color, [x, y, z]);
  }
  function oldChurch() {
    const east = 121.55,
      front = 103.4,
      body = facade(east, front, 0);
    // Three naves, with the central roof rising above the two side terraces.
    box(126, 4.55, 81.3, 19.2, 9.1, 44.2, lime);
    box(112.85, 3.91, 81.3, 6.7, 7.82, 44.2, lime);
    box(east, 10.65, 81.3, 11.7, 5.7, 44.1, lime);
    roof(east, 80.9, 12.55, 43.4, 13.52, 3.25, "#915f4e");
    box(137, 4.35, 76, 9.3, 8.7, 20, edge);
    roof(137, 76, 9.5, 20.4, 8.75, 2, tile);
    for (const side of [-1, 1]) {
      const x = side < 0 ? 112.24 : east + 10.15;
      box(
        x,
        side < 0 ? 7.65 : 9.25,
        81.3,
        side < 0 ? 7.15 : 8.15,
        0.52,
        44.2,
        "#d4c7ad",
      );
      const cler = facade(east + side * 5.88, 81.3, (side * Math.PI) / 2);
      for (let u = -18.5; u < 22; u += 6.1)
        cler.arch(u, 9.9, 0.03, 2, 2.64, edge, glass);
      if (side < 0) cler.block(0, 12.84, 0.11, 43.9, 0.63, 0.44, "#a8b9aa");
    }
    body.block(0.5, 5.3, -0.35, 27.5, 10.6, 0.82, lime);
    for (const u of [-10.4, 10.4])
      body.arch(u, 3.3, 0.03, 3.15, 4.5, edge, lime);
    body.arch(0, 0.22, 0.17, 6.2, 6.8, edge, timber, 0.44);
    for (const side of [-1, 1]) {
      body.block(side * 3.34, 3.7, 0.49, 0.59, 7.3, 1.05, edge);
      for (const y of [0.56, 6.85, 7.22])
        body.block(side * 3.34, y, 0.49, 0.91, 0.28, 1.28, lime);
      body.arch(side * 1.06, 9.12, 0.54, 1.78, 3.05, edge, glass, 0.28);
    }
    for (const sign of [-1, 1]) {
      for (const u of [0.92, 2.08])
        for (const y of [1.63, 3.35]) {
          body.block(sign * u, y, 0.735, 0.91, 1.4, 0.14, "#7a573b");
          body.block(sign * u, y, 0.83, 0.63, 1.12, 0.06, "#5f4432");
        }
      body.block(sign * 7.15, 11.29, 0.14, 0.85, 1.93, 0.95, lime);
      body.block(sign * 13.61, 11.29, 0.14, 0.85, 1.93, 0.95, lime);
      body.rail(
        sign < 0 ? -13.2 : 7.56,
        sign < 0 ? -7.56 : 13.2,
        10.61,
        0.12,
        iron,
        0.42,
      );
      for (const u of [7.15, 13.61])
        finial(...body.point(sign * u, 12.29, 0.14), 0.35);
      for (const dx of [2.97, 3.4, 3.87]) {
        cylinder(...body.point(sign * dx, 3.76, 0.74), 0.16, 6.12, edge, 12);
      }
    }
    for (const sign of [-1, 1]) {
      for (const y of [1.58, 3.23, 4.88]) {
        const u = sign * 1.28,
          r = 0.89;
        body.line(u, y - 0.53, 0.87, u - r, y, 0.87, 0.11, "#835a42");
        body.line(u - r, y, 0.87, u, y + 0.53, 0.87, 0.11, "#835a42");
        body.line(u, y + 0.53, 0.87, u + r, y, 0.87, 0.11, "#835a42");
        body.line(u + r, y, 0.87, u, y - 0.53, 0.87, 0.11, "#835a42");
      }
    }
    body.block(0, 0.47, 1.1, 6.91, 0.2, 1.28, "#ac9681", "ashlar");
    body.block(0, 0.59, 0.9, 6.7, 0.18, 1.04, "#b19b88", "ashlar");
    body.block(0, 10.32, 0.31, 28.8, 0.41, 0.94, edge);
    for (let u = -13.5; u < 14; u += 0.72)
      body.block(u, 9.97, 0.27, 0.27, 0.36, 0.56, edge);
    body.block(0, 8.02, 0.35, 8.5, 0.67, 1.32, edge);
    body.block(0, 13, -0.12, 12.4, 5.55, 0.85, lime);
    tris(
      [
        [east - 6.28, 15.15, front + 0.32],
        [east + 6.28, 15.15, front + 0.32],
        [east, 19.4, front + 0.32],
      ],
      lime,
    );
    for (const side of [-1, 1]) {
      body.line(0, 19.4, 0.36, side * 6.6, 15.12, 0.36, 0.49, edge);
      body.block(side * 5.91, 12.78, 0.44, 0.73, 5.65, 0.78, edge);
      for (let j = 0; j < 6; j++)
        body.block(
          side * (j + 0.45),
          18.8 - j * 0.67,
          0.48,
          0.34,
          0.49,
          0.57,
          edge,
        );
    }
    const disk = new T.CircleGeometry(1, 40);
    add(disk, glass, body.point(0, 14.53, 0.49), [1.49, 1.49, 1]);
    body.circle(0, 14.53, 0.58, 1.61, edge, 0.21);
    body.circle(0, 14.53, 0.61, 0.74, lime, 0.082);
    for (let j = 0; j < 12; j++) {
      const a = (tau * j) / 12;
      body.line(
        0,
        14.53,
        0.64,
        1.42 * Math.cos(a),
        14.53 + 1.42 * Math.sin(a),
        0.64,
        0.1,
        edge,
      );
    }
    {
      const f = facade(east + 14.15, 81.3, Math.PI / 2);
      for (let j = -18; j <= 20; j += 7) {
        f.arch(j, 3.3, 0.06, 2.55, 4.45, edge, glass);
        f.block(j + 2.68, 4.7, 0.15, 0.61, 9.4, 0.45, edge);
      }
      for (const y of [1.05, 8.77, 9.28])
        f.block(0, y, 0.18, 44.5, 0.33, 0.75, edge);
      f.rail(-21.5, 21.5, 9.49, 0.04, iron, 0.48);
      for (let j = -21; j <= 22; j += 7) {
        f.block(j, 10.21, 0.12, 0.83, 1.55, 0.81, lime);
        finial(...f.point(j, 11, 0.12), 0.27);
      }
    }
    sagrarioWest();
  }

  function sagrarioWest() {
    const { portal, z, terrace } = sagrarioAccess;
    const yaw = -Math.PI / 2;
    const entry = facade(portal, z, yaw);
    const westLime = "#f0ece1";
    const moulding = "#e5dfd2";
    const pane = "#364040";
    const frame = "#8e9b99";
    const door = "#562b2a";
    const top = 7.5;
    const spindle = new T.LatheGeometry(
      [
        [0.94, 0],
        [0.94, 0.15],
        [0.63, 0.2],
        [1, 0.37],
        [0.92, 0.53],
        [0.48, 0.77],
        [0.65, 0.89],
        [0.85, 0.92],
        [0.85, 1],
      ].map(([r, h]) => new T.Vector2(r, h)),
      8,
    );
    function balustrade(f, start, end, y, v) {
      const width = end - start;
      const n = Math.ceil(width / 0.34);
      for (const [h, depth] of [
        [0.08, 0.4],
        [0.81, 0.43],
      ])
        f.block((start + end) / 2, y + h, v, width, 0.16, depth, moulding);
      for (let j = 0; j < n; j++)
        add(
          spindle,
          "#bbb2a3",
          f.point(start + ((j + 0.5) * width) / n, y + 0.15, v),
          [0.109, 0.59, 0.109],
        );
    }
    function cornice(f, u, width, y) {
      for (const [h, thickness, depth] of [
        [0, 0.18, 0.33],
        [0.17, 0.18, 0.46],
        [0.47, 0.16, 0.61],
        [0.63, 0.17, 0.73],
      ])
        f.block(u, y + h, 0.05, width + 0.06, thickness, depth, moulding);
      for (let i = -width / 2 + 0.26; i < width / 2 - 0.1; i += 0.42)
        f.block(u + i, y + 0.32, 0.26, 0.15, 0.2, 0.21, westLime);
    }
    function wallBase(f, u, width, base) {
      for (const [h, thickness, depth] of [
        [0.16, 0.29, 0.2],
        [1.11, 0.12, 0.19],
        [1.26, 0.1, 0.28],
      ])
        f.block(u, base + h, 0, width, thickness, depth, moulding);
    }
    function leadedWindow(f, u, w = 1.62) {
      const bottom = 2.01;
      f.arch(u, bottom - 0.17, 0.012, w + 0.33, 3.52, moulding, westLime, 0.12);
      f.arch(u, bottom, 0.157, w, 3.24, frame, pane, 0.041);
      f.block(u, bottom - 0.085, 0.18, w + 0.38, 0.16, 0.36, moulding);
      f.block(u, bottom + 2.34, 0.27, w - 0.14, 0.15, 0.091, frame);
      f.block(u, bottom + 1.21, 0.249, 0.079, 2.26, 0.068, frame);
      for (const h of [0.52, 1.04, 1.56, 2.08])
        f.block(u, bottom + h, 0.247, w * 0.76, 0.036, 0.072, frame);
      for (const side of [-1, 1])
        f.block(
          u + side * (w / 2 + 0.16),
          bottom + 2.4,
          0.16,
          0.26,
          0.15,
          0.25,
          moulding,
        );
    }

    // The north return meets the shorter gallery at a recessed wall with five windows.
    const wingEnd = sagrarioWingEnd;
    const wingCenter = (canonigosEnd + wingEnd) / 2;
    const wingLength = wingEnd - canonigosEnd;
    const wingYaw =
      yaw +
      Math.atan2(
        sagrarioWing(wingEnd) - sagrarioWing(canonigosEnd),
        wingLength,
      );
    const wing = facade(sagrarioWing(wingCenter), wingCenter, wingYaw);
    wing.block(0, 4.17, -5.35, wingLength, 8.34, 10.7, westLime);
    roof(111, wingCenter, 10.9, wingLength, 8.27, 1.7, "#956354");
    cornice(wing, 0, wingLength, 7.62);
    wallBase(wing, 0, wingLength, 0.28);
    for (const s of [55.9, 59.65, 63.4, 67.15, 70.9]) {
      leadedWindow(wing, s - wingCenter);
      wing.block(s - wingCenter, 0.91, 0.085, 3.45, 0.78, 0.09, moulding);
      wing.block(s - wingCenter, 0.91, 0.132, 3.21, 0.55, 0.04, westLime);
    }
    leadedWindow(facade(107.33, wingEnd, 0), 0, 1.12);

    // West nave with a recessed portal between two wide sloping buttresses.
    for (const [start, end, windows] of [
      [wingEnd, z - 2.34, [76.5]],
      [z + 2.34, 103.4, [88, 93.85, 99.2]],
    ]) {
      const u = (start + end) / 2 - z;
      const width = end - start;
      entry.block(u, top / 2, -0.49, width, top, 0.98, westLime);
      cornice(entry, u, width, 6.72);
      wallBase(entry, u, width, terrace);
      balustrade(entry, start + 0.18 - z, end - 0.13 - z, top, 0.08);
      for (const s of windows) leadedWindow(entry, s - z);
    }
    for (const [s, col] of [
      [91, "#918074"],
      [96.5, "#6d6056"],
      [101.8, "#9f8777"],
    ])
      entry.block(s - z, 3.72, 0.065, 0.65, 0.35, 0.13, col, "portal-stone");

    function segmentalShape(w, height, rise) {
      const s = new T.Shape();
      s.moveTo(-w / 2, 0);
      s.lineTo(w / 2, 0);
      s.lineTo(w / 2, height - rise);
      s.quadraticCurveTo(0, height + rise, -w / 2, height - rise);
      s.closePath();
      return s;
    }
    function elevation(shape, y, v, depth, col) {
      add(
        new T.ExtrudeGeometry(shape, {
          depth,
          bevelEnabled: false,
          curveSegments: 16,
        }),
        col,
        entry.point(0, y, v),
        [1, 1, 1],
        yaw,
      );
    }
    const threshold = terrace + 0.1;
    const openingWidth = 2.61;
    const openingHeight = 3.72;
    const archOutline = segmentalShape(
      openingWidth + 0.3,
      openingHeight + 0.17,
      0.22,
    );
    const reveal = segmentalShape(openingWidth, openingHeight, 0.19);
    archOutline.holes.push(reveal);
    elevation(archOutline, threshold, -0.12, 0.31, moulding);
    elevation(reveal, threshold, -0.38, 0.06, door);
    const head = new T.Shape();
    const sideOfOpening = (openingWidth + 0.3) / 2 - 0.012;
    const spring = threshold + openingHeight - 0.04;
    head.moveTo(-2.34, spring);
    head.lineTo(-sideOfOpening, spring);
    head.quadraticCurveTo(0, spring + 0.38, sideOfOpening, spring);
    head.lineTo(2.34, spring);
    head.lineTo(2.34, 7.35);
    head.lineTo(-2.34, 7.35);
    head.closePath();
    elevation(head, 0, -0.89, 0.94, westLime);
    entry.block(
      0,
      terrace + 0.06,
      -0.02,
      openingWidth + 0.46,
      0.13,
      0.79,
      "#a38b7b",
      "ashlar",
    );
    entry.block(0, 2.36, -0.301, 0.037, 3.59, 0.022, "#332424");
    for (const sign of [-1, 1]) {
      for (const y of [1.31, 2.43, 3.51])
        entry.block(sign * 0.66, y, -0.299, 0.98, 0.91, 0.054, "#603430");
      entry.block(sign * 0.145, 1.88, -0.239, 0.062, 0.16, 0.098, "#a48764");
      entry.block(sign * 1.9, spring / 2, -0.4, 0.9, spring, 0.91, westLime);
      entry.block(
        sign * 1.43,
        threshold + 1.77,
        -0.24,
        0.24,
        3.54,
        0.33,
        moulding,
      );
      for (const u of [1.92, 2.45]) {
        cylinder(
          ...entry.point(sign * u, 3.05, 0.24),
          0.2,
          4.44,
          westLime,
          16,
          0.84,
        );
        for (const y of [0.64, 0.81, 5.29, 5.55])
          entry.block(sign * u, y, 0.25, 0.56, 0.17, 0.51, moulding);
        for (const s of [-1, 1])
          entry.circle(sign * u + s * 0.18, 5.32, 0.52, 0.098, moulding, 0.026);
      }
      const wedge = new T.Shape();
      wedge.moveTo(sign * 2.47, terrace);
      wedge.lineTo(sign * 5.94, terrace);
      wedge.lineTo(sign * 5.94, terrace + 0.92);
      wedge.lineTo(sign * 2.47, 5.67);
      wedge.closePath();
      elevation(wedge, 0, -0.25, 0.51, westLime);
      entry.line(
        sign * 5.94,
        terrace + 0.92,
        0.152,
        sign * 2.47,
        5.67,
        0.152,
        0.2,
        moulding,
      );
      entry.block(
        sign * 5.86,
        terrace + 0.15,
        0.15,
        0.78,
        0.29,
        0.69,
        moulding,
      );
    }
    cornice(entry, 0, 5.57, 6.9);
    balustrade(entry, -2.59, 2.59, 7.63, 0.26);
    for (const sign of [-1, 1])
      entry.block(sign * 2.77, 8.01, 0.09, 0.69, 0.96, 0.87, moulding);
    box(portal + 2.8, 7.52, z, 5.6, 0.47, 5.3, moulding);

    const x = portal + 3.06;
    const bell = new T.LatheGeometry(
      [
        [0, 0],
        [0.63, 0],
        [0.67, 0.09],
        [0.51, 0.16],
        [0.39, 0.55],
        [0.32, 0.76],
        [0.24, 0.81],
        [0.14, 0.83],
        [0.12, 0.96],
        [0, 0.96],
      ].map(([r, h]) => new T.Vector2(r, h)),
      24,
    );
    for (const [base, w, h] of [
      [7.76, 4.33, 5.25],
      [13.38, 3.52, 4.46],
    ]) {
      for (let j = 0; j < 4; j++) {
        const a = (j * Math.PI) / 2,
          f = facade(x + (Math.sin(a) * w) / 2, z + (Math.cos(a) * w) / 2, a);
        f.bay(0, base + 0.63, 0, w * 0.42, h - 1.68, 0.62, westLime);
        f.block(0, base + 0.32, -0.26, w, 0.64, 0.55, westLime);
        f.block(0, base + h - 0.91, -0.31, w, 1.54, 0.63, westLime);
        f.block(0, base + h - 0.39, -0.14, w, 0.86, 0.94, lime);
        if (base > 10) {
          add(
            new T.CircleGeometry(0.27, 18),
            "#827d70",
            f.point(0, base + h - 0.84, 0.33),
            [1, 1, 1],
            a,
          );
          f.circle(0, base + h - 0.84, 0.38, 0.31, moulding, 0.07);
          f.rail(-w * 0.39, w * 0.39, base - 0.13, 0.22, iron, 0.24);
        }
        for (const sign of [-1, 1]) {
          f.block(
            sign * w * 0.38,
            base + h * 0.49,
            0.11,
            0.32,
            h * 0.82,
            0.36,
            lime,
          );
          for (const y of [0.24, h - 0.96])
            f.block(sign * w * 0.38, base + y, 0.13, 0.64, 0.32, 0.56, edge);
        }
        for (const side of [-1, 1])
          f.block(
            side * w * 0.354,
            base + h * 0.49,
            -0.34,
            w * 0.292,
            h,
            0.8,
            edge,
          );
      }
      for (const [y, width, height] of [
        [-0.21, 0.51, 0.26],
        [0.04, 0.83, 0.31],
        [0.26, 0.45, 0.15],
      ])
        box(x, base + h + y, z, w + width, height, w + width, moulding);
      const scale = w / 4.33;
      add(bell, "#5d513d", [x, base + 1.47, z], [scale, scale, scale]);
      box(x, base + 2.48, z, 2.55 * scale, 0.19, 0.31, "#756553");
    }
    for (const dx of [-1, 1])
      for (const dz of [-1, 1])
        finial(x + dx * 1.78, 18.14, z + dz * 1.78, 0.22);
    dome(x, 18.17, z, 1.66, 1.69, "#889488");
    finial(x, 19.85, z, 0.32);
    beam([x, 20.16, z], [x, 21.04, z], 0.073, iron);
    beam([x, 20.74, z - 0.3], [x, 20.74, z + 0.3], 0.073, iron);
  }
  const cordero = buildCorderoFrontage({
    facade,
    box,
    poly,
    roof,
    isSection,
  });
  const municipal = buildMunicipalBlock({ facade, box, cylinder, poly, tris });
  function court(points) {
    const marble = "#bb978b",
      trim = "#dcc4aa",
      joint = "#a8867b",
      h = 16.4;
    const winding = Math.sign(
      points.reduce((sum, a, i) => {
        const b = points[(i + 1) % points.length];
        return sum + a[0] * b[1] - b[0] * a[1];
      }, 0),
    );
    poly(points, h, "#b9ada3");
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        len = Math.hypot(dx, dz);
      if (len < 0.2) continue;
      const x = (a[0] + b[0]) / 2,
        z = (a[1] + b[1]) / 2,
        f = facade(x, z, Math.atan2(dz * winding, -dx * winding));
      const chamfer = x < 120 && z < 128,
        front = z < 128 || x < 116;
      f.block(0, h / 2, -0.3, len + 0.15, h, 0.72, marble, "ashlar");
      for (const [y, w, d] of [
        [0.58, 1.05, 0.94],
        [5.15, 0.42, 1.05],
        [10.45, 0.27, 0.9],
        [15.91, 0.48, 1.03],
        [16.47, 0.43, 1.27],
      ])
        f.block(0, y, 0, len + 0.23, w, d, trim);
      for (let y = 1.45; y < 15.8; y += 0.94)
        f.block(0, y, 0.073, len, 0.055, 0.025, joint);
      const n = chamfer ? 1 : Math.max(1, Math.round(len / 4.05));
      for (let j = 0; j < n; j++) {
        const u = ((j + 0.5) / n - 0.5) * len,
          w = chamfer ? 3.15 : 2.05;
        if (chamfer) {
          f.block(u, 2.4, 0.19, 3.46, 4.78, 0.41, trim);
          f.block(u, 2.2, 0.43, 2.8, 4.35, 0.22, timber);
          for (let k = -3; k <= 3; k++)
            f.block(u + k * 0.37, 2.39, 0.56, 0.066, 3.84, 0.08, iron);
        } else f.window(u, 2.7, 0.13, w, 3.45, trim);
        f.window(u, 7.79, 0.13, w, 3.1, trim);
        f.arch(u, 11.28, 0.12, w + 0.36, 3.6, trim, glass);
        if (front) {
          const U = u - (len / n) * 0.5 + 0.45;
          f.block(U, 8.3, 0.27, 0.65, 15.6, 0.63, trim);
          if (chamfer || j % 2 === 0) {
            for (const du of [-0.24, 0.24])
              cylinder(
                ...f.point(U + du, 10.45, 0.62),
                0.22,
                9.8,
                sand,
                12,
                0.91,
              );
            for (const y of [5.59, 14.97])
              f.block(U, y, 0.55, 1.14, 0.35, 1.07, trim);
          }
          for (const y of [4.93, 11.03, 15.32])
            f.block(U, y, 0.34, 0.92, 0.41, 0.91, sand);
        }
      }
      if (front)
        for (let u = -len / 2 + 0.36; u < len / 2; u += 0.75)
          f.block(u, 15.52, 0.36, 0.26, 0.35, 0.64, trim);
      if (chamfer) {
        f.block(0, 17.15, -0.15, len + 0.1, 1.37, 0.83, marble);
        f.circle(0, 17.83, 0.45, 0.84, trim, 0.22);
        for (const sign of [-1, 1])
          f.line(
            sign * len * 0.49,
            17.32,
            0.18,
            sign * len * 0.21,
            18.95,
            0.18,
            0.44,
            trim,
          );
      }
    }
    // Low metal dome set behind the diagonal entrance; the remainder has a flat roof.
    const roofCenter = [134.1, 142.2];
    const terrace = points.map(([x, z]) => [
      x * 0.76 + roofCenter[0] * 0.24,
      z * 0.76 + roofCenter[1] * 0.24,
    ]);
    poly(terrace, 17.1, "#bcbab1");
    for (let i = 0; i < terrace.length; i++) {
      const a = terrace[i],
        b = terrace[(i + 1) % terrace.length];
      beam([a[0], 17, a[1]], [b[0], 17, b[1]], 0.48, "#a49d90");
    }
    cylinder(roofCenter[0], 17.33, roofCenter[1], 6.35, 0.58, "#adaeaa", 32);
    dome(roofCenter[0], 17.6, roofCenter[1], 5.9, 1.15, "#a3aaaa");
    const x = 121.15,
      z = 127.8,
      r = 5.6,
      y = 16.7;
    cylinder(x, y, z, r, 1.05, "#9e988b", 40);
    dome(x, y + 0.45, z, r, 3.45, "#67757c");
    for (let j = 0; j < 24; j++) {
      const a = (tau * j) / 24;
      for (let k = 0; k < 8; k++) {
        const pt = (n) => [
          x + (r + 0.05) * Math.cos((n * Math.PI) / 16) * Math.sin(a),
          y + 0.52 + 3.45 * Math.sin((n * Math.PI) / 16),
          z + (r + 0.05) * Math.cos((n * Math.PI) / 16) * Math.cos(a),
        ];
        beam(pt(k), pt(k + 1), 0.12, "#787e7c");
      }
    }
  }
  const seminary = buildSanLuis({
    facade,
    box,
    add,
    beam,
    cylinder,
    ball,
    roof,
    poly,
    tris,
  });
  const westBolivar = buildWestBolivar({
    facade,
    box,
    add,
    ball,
    cylinder,
    roof,
    poly,
  });
  const bolivar = buildBolivarBlock({
    facade,
    box,
    add,
    beam,
    ball,
    roof,
    cylinder,
    poly,
    tris,
  });
  const sucre = buildSucreFrontage({
    facade,
    box,
    cylinder,
    roof,
    poly,
    tris,
    beam,
  });
  return {
    carmen: buildCarmenScene({ facade, add, box, cylinder, tris, beam, ball }),
    aguirre: buildAguirreFrontage({ facade, poly, tris, box, beam }),
    cathedralRear: buildCathedralRear({ facade, poly, tris, beam }),
    cathedralSides: buildCathedralSides({ facade, add, cylinder, tris, beam, ball }),
    sucre,
    seminary,
    oldChurch,
    municipal,
    court,
    bolivar,
    westBolivar,
    cordero,
  };
}
