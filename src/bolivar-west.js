import * as T from "three";
import { clipToSite, isSection } from "./site-boundary.js";
import { sitePoint } from "./geography.js";
import {
  westBolivarHouses,
  westBolivarNorth,
  westBolivarSouth,
} from "./bolivar-west-frontage.js";

const ivory = "#eee8dc";
const mould = "#ded4c3";
const wood = "#6f4c3d";
const glass = "#485052";
const iron = "#443e37";
const terra = "#93604c";
const stone = "#998877";

export function buildWestBolivar({
  facade,
  box,
  add,
  ball,
  cylinder,
  roof,
  poly,
}) {
  const curl = new T.TorusGeometry(1, 0.105, 4, 12);
  const glazedCap = new T.CircleGeometry(0.625, 20);
  function between(a, b) {
    return facade(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      -Math.atan2(b[1] - a[1], b[0] - a[0]),
    );
  }
  function shell(outline, height, wall, roofColor = terra) {
    const cut = clipToSite(outline);
    for (let i = 0; i < cut.length; i++) {
      const a = cut[i],
        b = cut[(i + 1) % cut.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.06) continue;
      const f = between(a, b);
      f.block(0, height / 2, -0.078, len + 0.012, height, 0.156, wall);
      if (!isSection(a, b))
        f.block(0, height - 0.065, 0.06, len + 0.04, 0.16, 0.3, mould);
    }
    poly(cut, height, roofColor, "roof");
  }
  function eaves(f, length, y) {
    f.block(0, y + 0.04, 0.29, length + 0.32, 0.18, 0.88, ivory);
    for (let u = -length / 2 + 0.17; u < length / 2; u += 0.49)
      f.block(u, y - 0.105, 0.31, 0.105, 0.17, 0.81, wood);
  }
  function shutter(f, u, w, fill) {
    f.block(u, 1.69, 0.22, w, 2.74, 0.1, fill);
    for (let y = 0.43; y < 3.05; y += 0.13)
      f.block(u, y, 0.28, w, 0.031, 0.026, fill);
  }
  function doorway(f, u, w, kind, trim = mould) {
    const fill = kind === "closed" ? "#455c61" : kind === "door" ? wood : glass;
    f.arch(u, 0.27, 0.025, w + 0.17, 3.87, trim, fill, 0.15);
    f.block(u, 2.92, 0.265, w * 0.76, 0.09, 0.095, trim);
    if (kind === "closed") shutter(f, u, w * 0.76, fill);
    else
      for (const n of [-0.24, 0.24])
        f.block(u + n * w, 1.62, 0.248, 0.064, 2.57, 0.069, wood);
    for (const n of [-0.25, 0, 0.25])
      f.block(u + n * w, 3.24, 0.248, 0.042, 0.7, 0.046, trim);
    f.block(u, 0.28, 0.27, w + 0.05, 0.14, 0.32, stone);
  }
  function balcony(f, u, y, w, color = iron, apron = ivory) {
    f.block(u, y, 0.31, w + 0.14, 0.23, 0.82, apron);
    f.rail(u - w / 2, u + w / 2, y + 0.09, 0.7, color, 0.26);
    const origin = f.point(0, 0, 0),
      n = f.point(0, 0, 1);
    const yaw = Math.atan2(n[0] - origin[0], n[2] - origin[2]);
    for (let v = u - w / 2 + 0.2; v < u + w / 2 - 0.09; v += 0.38) {
      add(curl, color, f.point(v, y + 0.57, 0.72), [0.12, 0.2, 0.12], yaw);
      f.block(v, y - 0.17, 0.26, 0.15, 0.19, 0.43, apron);
    }
    for (const sign of [-1, 1])
      for (const h of [0.26, 0.97])
        f.block(u + (sign * w) / 2, y + h, 0.38, 0.037, 0.057, 0.66, color);
  }
  function tallArch(f, u, y, w, h, trim, fill = glass) {
    f.arch(u, y, 0.035, w + 0.16, h + 0.11, trim, fill, 0.12);
    f.block(u, y + h * 0.65, 0.245, w * 0.76, 0.084, 0.1, trim);
    for (const sign of [-1, 0, 1])
      f.block(
        u + sign * w * 0.2,
        y + h * 0.34,
        0.239,
        0.043,
        h * 0.62,
        0.06,
        trim,
      );
    f.block(u, y + 0.035, 0.21, w + 0.26, 0.121, 0.32, trim);
  }

  function montesinos(h, z) {
    const radius = 3.18;
    const [cx, cz] = [h.east, z - radius];
    const round = (a, r = radius) => [
      cx + Math.sin(a) * r,
      cz + Math.cos(a) * r,
    ];
    const angles = Array.from({ length: 21 }, (_, j) => (j * Math.PI) / 40);
    const curve = angles.map((a) => round(a));
    const east = cx + radius;
    shell(
      [
        [h.west, z],
        ...curve,
        [east, -35.6],
        [-19.29, -36.5],
        [-19.59, -23.26],
        [-25.18, -22.99],
      ],
      h.top,
      ivory,
    );
    const f = facade((h.west + cx) / 2, z, 0);
    const side = facade(east, -22.6, Math.PI / 2);
    const teal = "#447077";
    function elevation(g, w, bays) {
      g.block(0, 0.66, 0.017, w, 1.24, 0.19, teal);
      for (const y of [4.49, 8.82, 12.99]) {
        g.block(0, y, 0.13, w, 0.25, 0.44, mould);
        g.block(0, y + 0.23, 0.094, w, 0.14, 0.36, ivory);
      }
      for (let i = 0; i < bays; i++) {
        const u = ((i + 0.5) * w) / bays - w / 2;
        const bay = w / bays;
        doorway(
          g,
          u,
          Math.min(2.28, bay * 0.74),
          i === bays - 1 ? "door" : "closed",
          ivory,
        );
        for (const y of [4.94, 9.16])
          tallArch(g, u, y, Math.min(1.87, bay * 0.66), 2.88, ivory);
        if (i < bays - 1) {
          const pier = u + bay / 2;
          for (const y of [2.22, 6.48, 10.83]) {
            g.block(pier, y, 0.18, 0.26, 2.81, 0.28, ivory);
            g.block(pier, y + 1.35, 0.21, 0.41, 0.17, 0.36, mould);
            g.block(pier, y - 1.35, 0.22, 0.37, 0.18, 0.38, mould);
          }
        }
      }
    }
    elevation(f, cx - h.west, 5);
    elevation(side, 26, 7);
    roof(-17.7, -12.1, 12.7, 10.5, 13.12, 1.67, terra);
    roof(-11.2, -23.6, 6.7, 23, 13.08, 1.42, terra);
    function curvedCourse(r, y, hgt, col, depth) {
      for (let i = 1; i < angles.length; i++) {
        const a = angles[i - 1],
          b = angles[i];
        const A = round(a, r),
          B = round(b, r);
        const g = between(A, B);
        g.block(
          0,
          y,
          0,
          Math.hypot(B[0] - A[0], B[1] - A[1]) + 0.014,
          hgt,
          depth,
          col,
        );
      }
    }
    curvedCourse(radius + 0.05, 0.65, 1.25, teal, 0.19);
    for (const hgt of [4.5, 8.84]) {
      curvedCourse(radius + 0.41, hgt, 0.24, ivory, 0.82);
      poly(
        [
          ...angles.map((a) => round(a, radius + 0.82)),
          ...angles.toReversed().map((a) => round(a, radius - 0.07)),
        ],
        hgt + 0.122,
        ivory,
      );
      for (const off of [0.24, 1.0])
        curvedCourse(radius + 0.79, hgt + off, 0.074, iron, 0.08);
      for (const a of angles) {
        const [x, zz] = round(a, radius + 0.78);
        box(x, hgt + 0.61, zz, 0.045, 0.79, 0.048, iron);
        add(curl, iron, [x, hgt + 0.64, zz], [0.105, 0.16, 0.105], a);
      }
      for (const g of [f, side]) {
        const w = g === f ? cx - h.west : 26;
        balcony(g, 0, hgt, w, iron, ivory);
      }
    }
    const at = (a, r = radius) => {
      const [x, zz] = round(a, r);
      return facade(x, zz, a);
    };
    for (const a of [0.36, 1.14]) {
      const g = at(a, radius - 0.035);
      doorway(g, 0, 1.42, "door", ivory);
      for (const y of [4.93, 9.1]) tallArch(g, 0, y, 1.23, 2.68, ivory);
    }
    for (const a of [0.04, 0.75, 1.52]) {
      const g = at(a, radius - 0.01);
      for (const y of [2.7, 7.02, 11.35]) {
        g.block(0, y, 0.105, 0.22, 2.61, 0.21, ivory);
        g.block(0, y + 1.18, 0.15, 0.37, 0.15, 0.28, mould);
      }
    }
    curvedCourse(radius + 0.1, 12.95, 0.41, mould, 0.32);
    const drumR = radius - 0.18;
    const drum = [
      ...angles.map((a) => round(a, drumR)),
      [east - 0.18, cz - 3.72],
      [cx - 3.0, cz - 3.72],
      [cx - 3.0, z - 0.18],
    ];
    shell(drum, 16.41, ivory, mould);
    for (const a of [0.22, 0.94]) {
      const g = at(a, drumR + 0.018);
      tallArch(g, 0, 13.63, 1.02, 2.2, ivory);
    }
    curvedCourse(drumR + 0.08, 16.32, 0.27, mould, 0.31);
    curvedCourse(drumR + 0.13, 17.15, 0.14, ivory, 0.23);
    for (const a of angles) {
      const [x, zz] = round(a, drumR + 0.13);
      cylinder(x, 16.81, zz, 0.058, 0.58, ivory, 8, 0.86);
    }
    box(cx - 1.43, 16.81, z - 0.1, 2.86, 0.62, 0.24, ivory);
  }

  const ogee = new T.Shape();
  ogee.moveTo(-0.5, 0);
  ogee.lineTo(0.5, 0);
  ogee.lineTo(0.5, 0.64);
  ogee.bezierCurveTo(0.5, 0.83, 0.18, 0.81, 0, 1);
  ogee.bezierCurveTo(-0.18, 0.81, -0.5, 0.83, -0.5, 0.64);
  ogee.closePath();
  const ogeePanel = new T.ExtrudeGeometry(ogee, {
    depth: 1,
    bevelEnabled: false,
    curveSegments: 12,
  });
  function loza(f, length, count, top) {
    const green = "#627153",
      glazed = "#cfb570",
      seam = "#66724d";
    f.block(0, top / 2, 0.018, length, top, 0.08, glazed, "majolica");
    f.block(0, 2.23, 0.094, length, 3.78, 0.13, green, "majolica");
    f.block(0, 0.56, 0.14, length, 1.06, 0.23, "#856d5f", "portal-blocks");
    for (const y of [4.42, 8.45, 12.06]) {
      f.block(0, y, 0.155, length, 0.22, 0.26, seam, "majolica");
      f.block(0, y + 0.24, 0.113, length, 0.19, 0.14, "#b28156", "majolica");
    }
    for (let i = 0; i < count; i++) {
      const u = ((i + 0.5) * length) / count - length / 2;
      doorway(f, u, 1.9, i === 1 ? "closed" : "glass", "#b8aa77");
      for (const y of [4.85, 8.74]) {
        add(ogeePanel, seam, f.point(u, y, 0.122), [1.91, 3.19, 0.11]);
        add(
          ogeePanel,
          "#464443",
          f.point(u, y + 0.08, 0.239),
          [1.64, 2.96, 0.05],
        );
        f.block(u, y + 1.74, 0.312, 1.59, 0.075, 0.105, wood);
        for (const p of [-0.44, -0.21, 0.21, 0.44])
          f.block(u + p, y + 1.86, 0.329, 0.045, 0.38, 0.063, wood);
        f.block(u, y + 0.94, 0.327, 0.079, 1.81, 0.068, wood);
        if (i % 2 === 0 || y > 8)
          balcony(f, u, y - 0.021, 1.63, "#534d43", "#be9e74");
      }
    }
    f.rail(
      -length / 2 + 0.13,
      length / 2 - 0.13,
      top - 0.03,
      0.11,
      "#7c7457",
      0.26,
    );
  }
  function glazedFront(f, length, top) {
    f.block(0, 4.12, 0.39, length, 0.35, 1.13, "#d3c7bb");
    f.block(0, 5.48, 0.09, length, 2.1, 0.3, ivory);
    for (let j = 0; j < 7; j++) {
      const u = ((j - 3) * length) / 7;
      f.block(u, 5.54, 0.268, 1.25, 1.17, 0.079, "#535252");
      for (const y of [4.95, 6.13])
        add(glazedCap, "#535252", f.point(u, y, 0.315), [1, 1, 1]);
      f.block(u, 5.55, 0.355, 1.49, 0.055, 0.055, "#746760");
    }
    const width = length - 0.54;
    const cols = 8,
      rows = 4,
      high = top - 0.42,
      low = 6.51,
      h = (high - low) / rows,
      w = width / cols;
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const u = (i + 0.5) * w - width / 2,
          y = low + (j + 0.5) * h;
        const panes = ["#676970", "#615d5b", "#77757a", "#555655"];
        f.block(
          u,
          y,
          0.118,
          w - 0.051,
          h - 0.055,
          0.083,
          panes[(i * 13 + j * 7 + i * j) % panes.length],
        );
      }
    for (let i = 0; i <= cols; i++)
      f.block(
        i * w - width / 2,
        (low + high) / 2,
        0.224,
        0.074,
        high - low,
        0.112,
        "#5d5551",
      );
    for (let j = 0; j <= rows; j++)
      f.block(0, low + j * h, 0.226, width, 0.077, 0.114, "#5d5551");
    for (let i = 0; i < 5; i++) {
      const u = ((i - 2) * length) / 5;
      f.block(u, 1.94, 0.031, 2.38, 3.34, 0.3, "#63605b");
      f.block(u, 1.98, 0.2, 2.1, 3.12, 0.11, glass);
      f.block(u, 1.98, 0.28, 0.105, 3.12, 0.094, wood);
    }
  }
  function timberFacade(f, length, top, count, wall, hasCorner = false) {
    f.block(0, (top + 0.03) / 2, 0.016, length, top, 0.1, wall);
    f.block(0, 0.64, 0.08, length, 1.22, 0.2, stone, "portal-blocks");
    for (let j = 0; j < count; j++) {
      const u = ((j + 0.5) * length) / count - length / 2;
      if (j % 2 || hasCorner)
        doorway(
          f,
          u,
          Math.min(2.33, (length / count) * 0.76),
          "glass",
          "#aa8d77",
        );
      else {
        f.block(u, 1.96, 0.14, 2.36, 3.18, 0.22, "#876957");
        f.block(u, 1.96, 0.27, 2.07, 2.88, 0.11, "#57554f");
        f.block(u, 1.89, 0.338, 0.088, 2.75, 0.1, wood);
      }
      f.window(u, top - 2.63, 0.025, 1.62 + (j % 2) * 0.13, 2.7, "#c1a48a");
      f.block(u, top - 3.2, 0.24, 1.52, 0.055, 0.052, wood);
      if (j % 2 === 0 || hasCorner)
        balcony(f, u, top - 4.08, 1.8, "#66524a", "#b79a80");
    }
    eaves(f, length, top);
  }

  function northHouse(h) {
    const { west, east, depth, top, bays, type, wall = ivory } = h;
    const length = east - west,
      x = (west + east) / 2,
      z = westBolivarNorth(x);
    if (type === "montesinos") {
      montesinos(h, z);
      return;
    }
    const outline = [
      [west, z],
      [east, z],
      [east + 0.29, z - depth],
      [west + 0.28, z - depth],
    ];
    const base = type === "sojos" ? "#a18073" : wall;
    shell(outline, top, base);
    const f = facade(x, z, 0);
    if (type === "loza") loza(f, length, bays, top);
    else if (type === "glass") glazedFront(f, length, top);
    else if (type === "sojos") {
      const trim = "#a89b92";
      f.block(0, 0.56, 0.075, length, 1.04, 0.22, "#82756d", "portal-blocks");
      for (const y of [4.42, 8.64, 12.97]) {
        f.block(0, y, 0.12, length, 0.19, 0.43, trim);
        f.block(0, y + 0.22, 0.17, length, 0.2, 0.49, "#928780");
      }
      for (let j = 0; j < bays; j++) {
        const u = ((j + 0.5) * length) / bays - length / 2;
        doorway(f, u, 2.52, j === bays - 2 ? "closed" : "glass", "#8d827a");
        for (const y of [4.78, 8.96]) {
          tallArch(f, u, y, 1.82, 2.96, trim);
          balcony(f, u, y - 0.03, 2.16, "#6b5f59", "#997f71");
          for (const n of [-1, 1]) {
            cylinder(
              ...f.point(u + n * 1.1, y + 1.36, 0.095),
              0.112,
              2.59,
              trim,
              10,
              0.9,
            );
            f.block(u + n * 1.1, y + 2.52, 0.126, 0.29, 0.18, 0.29, trim);
          }
        }
      }
      for (let u = -length / 2 + 0.24; u < length / 2; u += 0.4)
        f.block(u, 13.1, 0.272, 0.11, 0.2, 0.29, trim);
    } else {
      timberFacade(f, length, top, bays, wall, type === "corner");
      if (type === "corner")
        timberFacade(
          facade(west, z - depth / 2, -Math.PI / 2),
          depth,
          top,
          7,
          wall,
        );
    }
    if (type !== "glass") {
      roof(x, z - 5.9, length - 0.27, 11.1, top, 1.31, terra);
      if (depth > 14) {
        const w =
          type === "corner" ? length - 1.1 : Math.min(length * 0.7, 9.8);
        roof(
          x + 0.18,
          z - depth * 0.62,
          w,
          depth * 0.76,
          top - 0.03,
          0.89,
          terra,
        );
      }
    }
  }

  function annex() {
    const a = -107.47,
      b = -88.55,
      x = (a + b) / 2,
      length = b - a;
    const z = westBolivarSouth(x);
    const f = facade(x, z, Math.PI);
    const side = facade(a, 15.95, -Math.PI / 2);
    const body = "#b3a092",
      cap = "#ddd3c4";
    box(x, 2.07, z + 3.75, length, 4.14, 6.25, "#999082");
    for (let j = 0; j < 5; j++) {
      const u = ((j - 2) * length) / 5;
      f.block(u, 6.43, 0.33, length / 5 - 0.08, 2.81, 1.16, body);
      f.block(u, 6.54, 0.95, length / 5 - 0.52, 1.85, 0.11, cap);
      f.block(u, 6.54, 1.026, length / 5 - 0.84, 1.63, 0.08, glass);
      f.block(u, 6.54, 1.091, 0.073, 1.63, 0.09, wood);
      f.block(u, 2.25, -0.63, length / 5 - 0.55, 2.71, 0.14, glass);
      for (const n of [-1, 0, 1])
        f.block(u + n * 0.77, 2.25, -0.535, 0.064, 2.71, 0.08, wood);
      f.block(u + length / 10, 2.48, -0.36, 0.32, 4.48, 0.32, "#81634e");
    }
    f.block(0, 4.95, 0.43, length, 0.24, 1.25, body);
    f.block(0, 0.62, -0.54, length, 0.74, 0.77, "#9b8271", "portal-blocks");
    box(x, 4.11, 15.15, length - 0.16, 8.22, 15.9, body);
    for (let j = 0; j < 5; j++) {
      const u = (j - 2) * 3.1;
      side.window(u, 6.56, 0.08, 2.27, 1.85, cap);
      if (j % 2 === 0) doorway(side, u, 1.54, "glass", cap);
    }
    roof(x, 14.45, length, 15.16, 8.33, 1.24, "#9b6c5a");
    for (const u of [-6.7, -3.2, 3.3, 6.8]) {
      const [px, , pz] = f.point(u, 0, 0.54);
      f.block(u, 0.68, 0.54, 1.14, 0.75, 0.73, "#8d6350", "portal-stone");
      f.block(u, 1.06, 0.54, 1.22, 0.112, 0.79, "#72503f");
      for (let i = 0; i < 4; i++)
        ball(
          px + (i - 1.5) * 0.18,
          1.37 + (i % 2) * 0.12,
          pz + 0.04,
          0.24,
          0.31,
          0.21,
          "#5f7146",
          "leaf",
          1,
        );
    }
  }

  function beyond(ways) {
    for (const [id, top, wall, bays] of [
      ["1168417907", 8.9, "#dfc7a5", 5],
      ["1168417914", 4.02, "#ce935b", 2],
      ["1168417922", 8.1, "#d9b198", 3],
    ]) {
      const mapped = ways.find((w) => w.id === id);
      if (!mapped) continue;
      const outline = mapped.p.slice(0, -1).map(sitePoint);
      for (const p of outline) {
        if (id === "1168417907" && p[0] > -120) p[0] -= 0.38;
        if (id !== "1168417907" && p[1] < 4.1) p[1] += 3.58;
      }
      shell(outline, top, wall);
      const minX = Math.min(...outline.map((p) => p[0])),
        maxX = Math.max(...outline.map((p) => p[0]));
      const w = maxX - minX,
        x = (minX + maxX) / 2;
      const north = id === "1168417907";
      const z = north
        ? Math.max(...outline.map((p) => p[1]))
        : Math.min(...outline.map((p) => p[1]));
      const f = facade(x, z, north ? 0 : Math.PI);
      if (north || top > 5) timberFacade(f, w, top, bays, wall);
      else
        for (const u of [-1.53, 1.34]) doorway(f, u, 1.61, "glass", "#d6ac7b");
      const minZ = Math.min(...outline.map((p) => p[1]));
      const maxZ = Math.max(...outline.map((p) => p[1]));
      if (north) {
        timberFacade(
          facade(maxX + 0.08, (minZ + maxZ) / 2, Math.PI / 2),
          maxZ - minZ,
          top,
          4,
          wall,
        );
      } else if (top < 5) {
        const east = facade(maxX - 0.16, 10.65, Math.PI / 2 - 0.04);
        for (const u of [-2.24, 0.67]) {
          doorway(east, u, 1.71, "glass", "#e1b177");
          east.block(u - 1.13, 1.86, 0.053, 0.24, 3.17, 0.18, "#d9a367");
        }
      }
      roof(
        x,
        (minZ + maxZ) / 2,
        w - 0.46,
        maxZ - minZ - 0.45,
        top + 0.07,
        1.22,
        terra,
      );
    }
  }
  function signal(x, z, yaw) {
    const facing = facade(x, z, yaw);
    const enamel = "#434b44";
    cylinder(x, 1.86, z, 0.059, 3.17, enamel, 9, 0.86);
    cylinder(x, 0.36, z, 0.108, 0.16, enamel, 10, 0.76);
    facing.block(0.16, 3.08, 0.05, 0.19, 0.68, 0.15, enamel);
    for (const [i, col] of ["#6b4137", "#836a48", "#4d5c4c"].entries())
      ball(
        ...facing.point(0.16, 3.29 - i * 0.2, 0.13),
        0.061,
        0.067,
        0.042,
        col,
      );
  }
  return {
    frontages: (ways) => {
      westBolivarHouses.forEach(northHouse);
      annex();
      beyond(ways);
      signal(-4.14, 4.56, Math.PI);
      signal(-118.02, 5.9, Math.PI / 2);
    },
  };
}
