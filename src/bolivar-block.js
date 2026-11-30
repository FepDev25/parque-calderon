import * as T from "three";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import fontData from "./assets/gobernacion-lettering.json" with { type: "json" };
import {
  bolivarFootprints,
  bolivarFront,
  bolivarGalleryLevel,
  bolivarParcels,
  gobernacionEast,
  gobernacionEntrance,
  seminarioWest,
} from "./bolivar-frontage.js";
import { clipToSite, isSection } from "./site-boundary.js";

const walkLevel = 0.28;
const plaster = "#ede8db";
const shadowPlaster = "#d5c9b7";
const offWhite = "#e5ddcc";
const wood = "#694f45";
const iron = "#45403a";
const darkBase = "#62534b";
const panel = "#474343";
const pane = "#414846";
const stone = "#d1a28b";
const roofTile = "#9d6752";
const stoneKind = "portal-blocks";
const sign = new TextGeometry("GOBERNACION DEL AZUAY", {
  font: new FontLoader().parse(fontData),
  size: 1,
  depth: 0.036,
  curveSegments: 3,
});
sign.center();
const yawOf = (f) => {
  const v = f.point(0, 0, 1),
    origin = f.point(0, 0, 0);
  return Math.atan2(v[0] - origin[0], v[2] - origin[2]);
};

export function buildBolivarBlock({
  facade,
  box,
  add,
  beam,
  ball,
  roof,
  cylinder,
  poly,
  tris,
}) {
  const arches = new Map();
  const scroll = new T.TorusGeometry(1, 0.105, 5, 12);
  const eaveDepth = 0.89;

  function frontage([ax, az], [bx, bz]) {
    return facade((ax + bx) / 2, (az + bz) / 2, -Math.atan2(bz - az, bx - ax));
  }
  const front = (piece) =>
    frontage(
      [piece.west, bolivarFront(piece.west)],
      [piece.east, bolivarFront(piece.east)],
    );
  function arc(f, u, spring, w, top, rim, wall, depth, joints = false) {
    const r = w * 0.5;
    const key = [w.toFixed(4), top.toFixed(3), depth, joints].join("/");
    if (!arches.has(key)) {
      const spandrel = new T.Shape();
      spandrel.moveTo(-r, 0);
      spandrel.absarc(0, 0, r, Math.PI, 0, true);
      spandrel.lineTo(r, top + 0.004);
      spandrel.lineTo(-r, top + 0.004);
      spandrel.closePath();
      const moulds = [];
      const count = joints ? 13 : 1;
      for (let i = 0; i < count; i++) {
        const a = (i * Math.PI) / count + (joints ? 0.018 : 0);
        const b = ((i + 1) * Math.PI) / count - (joints ? 0.018 : 0);
        const thickness = 0.15;
        const s = new T.Shape();
        s.absarc(0, 0, r + thickness, a, b, false);
        s.absarc(0, 0, r, b, a, true);
        s.closePath();
        moulds.push(s);
      }
      arches.set(key, {
        cap: new T.ExtrudeGeometry(spandrel, {
          depth,
          bevelEnabled: false,
          curveSegments: 16,
        }),
        trim: new T.ExtrudeGeometry(moulds, {
          depth: 0.11,
          bevelEnabled: false,
          curveSegments: joints ? 2 : 14,
        }),
      });
    }
    const yaw = yawOf(f);
    const { cap, trim } = arches.get(key);
    add(cap, wall, f.point(u, spring, -depth), [1, 1, 1], yaw);
    add(
      trim,
      rim,
      f.point(u, spring, 0.014),
      [1, 1, 1],
      yaw,
      joints ? "plain" : stoneKind,
    );
  }
  function portico(
    f,
    length,
    count,
    level,
    {
      wall = plaster,
      rim = offWhite,
      shaft = wall,
      foot = stone,
      spring = 3.78,
      top = 5.34,
      depth = 1.02,
      pier = 0.57,
      joints = false,
      round = false,
    } = {},
  ) {
    const w = length / count;
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) * w - length / 2;
      arc(f, u, spring, w - pier, top - spring, rim, wall, depth, joints);
    }
    for (let i = 0; i <= count; i++) {
      const u = i * w - length / 2;
      const y = level(u);
      f.block(
        u,
        (top + spring) / 2,
        -depth / 2,
        pier + 0.011,
        top - spring + 0.008,
        depth,
        wall,
      );
      f.block(
        u,
        y + 0.24,
        -depth / 2,
        pier + 0.13,
        0.48,
        depth + 0.11,
        foot,
        stoneKind,
      );
      if (round) {
        f.block(
          u,
          (spring + y + 0.5) / 2,
          -depth + 0.18,
          pier,
          spring - y - 0.5,
          0.39,
          wall,
          stoneKind,
        );
        cylinder(
          ...f.point(u, (spring + y + 0.49) / 2, -0.18),
          pier * 0.45,
          spring - y - 0.49,
          shaft,
          14,
          0.82,
        );
      } else {
        f.block(
          u,
          (spring + y + 0.48) / 2,
          -depth / 2,
          pier,
          spring - y - 0.48,
          depth,
          shaft,
        );
      }
      for (const [dy, width, d] of [
        [-0.07, 0.14, 0.13],
        [0.045, 0.23, 0.22],
      ])
        f.block(u, spring + dy, -depth / 2, pier + width, 0.12, depth + d, rim);
      if (joints) {
        for (const side of [-1, 1])
          f.block(
            u + side * (pier / 2 - 0.044),
            (spring + y + 0.52) / 2,
            0.024,
            0.075,
            spring - y - 0.5,
            0.058,
            rim,
          );
      }
    }
  }

  function stoneFace(f, a, b, inner, outer) {
    const ground = (u, y) => f.point(u, y, outer);
    const A = ground(a, walkLevel - 0.025),
      B = ground(b, walkLevel - 0.025);
    const C = ground(b, inner(b)),
      D = ground(a, inner(a));
    tris([A, B, C, A, C, D], darkBase, stoneKind);
  }
  function galleryFloor(f, a, b, depth, level, material, outer = 0.09) {
    const points = [
      [a, outer],
      [b, outer],
      [b, -depth],
      [a, -depth],
    ].map(([u, v]) => {
      const [x, , z] = f.point(u, 0, v);
      return [x, z];
    });
    poly(points, ([x]) => level(x - f.point(0, 0, 0)[0]), material, "sidewalk");
  }
  function stairs(f, start, end, level, depth) {
    const x = f.point(0, 0, 0)[0];
    const u = (start + end) / 2 - x;
    const rise = level(u) - walkLevel;
    const n = Math.max(1, Math.round(rise / 0.16));
    for (let j = 1; j <= n; j++) {
      const h = (rise * j) / n;
      f.block(
        u,
        walkLevel + h / 2,
        depth * (1 - (j - 0.5) / n),
        end - start,
        h,
        depth / n + 0.006,
        "#776e65",
        stoneKind,
      );
    }
  }
  function woodEaves(f, start, end, height) {
    f.block(
      (start + end) / 2,
      height,
      -eaveDepth / 8,
      end - start + 0.58,
      0.18,
      2 * eaveDepth,
      offWhite,
    );
    for (let u = start + 0.17; u < end; u += 0.51)
      f.block(u, height - 0.18, 0.18, 0.113, 0.17, 1.43, wood);
  }
  function balcony(f, u, width, y, color, floor = stone) {
    f.block(u, y, 0.3, width + 0.14, 0.2, 0.89, floor);
    const n = Math.ceil(width / 0.42);
    const yaw = yawOf(f);
    f.rail(u - width / 2, u + width / 2, y + 0.06, 0.74, color, 0.27);
    for (let j = 0; j < n; j++) {
      const t = u + width * ((j + 0.5) / n - 0.5);
      f.block(t, y - 0.16, 0.3, 0.2, 0.25, 0.52, floor);
      add(
        scroll,
        color,
        f.point(t, y + 0.51, 0.77),
        [0.119, 0.179, 0.119],
        yaw,
      );
    }
    for (const side of [-1, 1]) {
      f.block(
        u + (side * width) / 2,
        y + 0.32,
        0.43,
        0.049,
        0.049,
        0.66,
        color,
      );
      f.block(
        u + (side * width) / 2,
        y + 0.93,
        0.43,
        0.049,
        0.049,
        0.66,
        color,
      );
    }
  }
  function door(f, u, y, v, w, h, border, glazing = false) {
    f.block(u, y + h / 2, v, w + 0.24, h + 0.17, 0.16, border);
    f.block(u, y + h / 2, v + 0.1, w, h, 0.105, glazing ? pane : wood);
    if (glazing) {
      f.block(u, y + h * 0.79, v + 0.16, w, 0.071, 0.055, wood);
      f.block(u, y + h / 2, v + 0.16, 0.065, h, 0.055, wood);
    }
  }
  function lantern(f, u, y, v) {
    const p = f.point(u, y, v);
    f.line(u, y + 0.19, v, u, y + 0.81, v, 0.025, iron);
    cylinder(...p, 0.108, 0.26, "#b9a17c", 6, 1.31);
    cylinder(...f.point(u, y + 0.165, v), 0.172, 0.12, iron, 6, 0.41);
    cylinder(...f.point(u, y - 0.143, v), 0.117, 0.056, iron, 6, 1.15);
  }

  function historical(p, index) {
    const f = front(p);
    const length = p.east - p.west;
    const level = (u) => bolivarGalleryLevel(f.point(u, 0, 0)[0]);
    const count = [13, 6, 5, 3][index];
    const span = length / count;
    const walls = ["#ece7dc", "#b1927e", "#dcd2c2", "#b7907a"];
    const wall = walls[index];
    const depth = [3.05, 3.0, 2.85, 3.2][index];
    const top = [9.78, 16.45, 9.96, 15.04][index];
    const spring = [3.52, 3.85, 3.73, 4.53][index];
    const deck = [4.69, 4.98, 4.97, 6.02][index];
    const rim = index === 3 ? "#d6b098" : offWhite;
    portico(f, length, count, level, {
      wall,
      shaft:
        index === 0
          ? plaster
          : index === 1
            ? "#9e7a66"
            : index === 3
              ? "#bf967f"
              : plaster,
      rim: index === 2 ? "#5e5652" : rim,
      foot: index === 2 ? "#5c504a" : index === 3 ? "#a57b68" : "#ad8976",
      spring,
      top: deck,
      pier: index === 3 ? 0.84 : 0.53,
      joints: index === 2,
      round: index === 3,
    });
    galleryFloor(f, -length / 2, length / 2, depth, level, "#9e8070");
    if (index === 0) {
      stoneFace(f, -length / 2, length / 2, level, 0.11);
    } else {
      const stepAt = -length / 2 + span * 1.5;
      const x = f.point(stepAt, 0, 0)[0];
      stoneFace(f, -length / 2, stepAt - 0.66, level, 0.11);
      stoneFace(f, stepAt + 0.66, length / 2, level, 0.11);
      stairs(f, x - 0.66, x + 0.66, level, 0.47);
    }
    f.block(0, (deck + top) / 2, -0.51, length, top - deck, 1.02, wall);
    if (index === 3) {
      for (const side of [-1, 1])
        f.block(side * span, 2.52, -depth, span, 5.04, 0.37, shadowPlaster);
      f.block(0, 4.91, -depth, span, 1.81, 0.43, shadowPlaster);
      f.arch(0, 0.96, -10.5, 2.34, 4.17, stone, wood, 0.33);
      for (const side of [-1, 1])
        f.block(side * 1.56, 2.69, -7.23, 0.25, 3.52, 8.4, shadowPlaster);
      galleryFloor(f, -1.44, 1.44, 11.2, level, "#a78c7c");
    } else {
      f.block(0, 2.5, -depth, length, 5, 0.37, shadowPlaster);
    }
    for (let j = 0; j < count; j++) {
      const u = (j + 0.5) * span - length / 2;
      const y = level(u) + 0.03;
      if (index !== 3 || j !== 1)
        door(
          f,
          u,
          y,
          -depth + 0.24,
          Math.min(1.94, span * 0.77),
          2.71,
          index === 3 ? stone : rim,
          index !== 3 || j === 1,
        );
      if (j % 2 === 0) lantern(f, u, spring + 0.2, -1.57);
    }
    const bays = [10, 5, 5, 3][index];
    const centers = Array.from(
      { length: bays },
      (_, i) => ((i + 0.5) * length) / bays - length / 2,
    );
    for (const [floor, y] of [
      [0, deck + 2.09],
      [1, deck + 5.44],
      [2, deck + 8.77],
    ].slice(0, index === 1 || index === 3 ? 3 : 1)) {
      for (const [i, u] of centers.entries()) {
        const w = index === 3 ? 1.64 : 1.52;
        const h = index === 3 && floor > 0 ? 2.35 : 2.79;
        const finish = index === 2 ? "#c5c3b8" : rim;
        if (index === 1 || index === 3) {
          f.arch(u, y - h / 2, 0.054, w + 0.28, h + 0.15, rim, pane, 0.12);
          f.block(u, y - 0.08, 0.234, w * 0.74, 0.086, 0.071, rim);
          f.block(u, y - 0.23, 0.236, 0.058, h * 0.65, 0.072, rim);
          for (const side of [-1, 1]) {
            f.block(
              u + side * (w / 2 + 0.22),
              y,
              0.1,
              0.23,
              h,
              0.24,
              rim,
              index === 3 ? stoneKind : "plain",
            );
            f.block(
              u + side * (w / 2 + 0.21),
              y + h / 2 - 0.21,
              0.18,
              0.36,
              0.19,
              0.28,
              rim,
            );
          }
          if (floor)
            balcony(
              f,
              u,
              1.64,
              y - h / 2,
              index === 3 ? "#654c46" : "#d3c7b6",
              rim,
            );
        } else {
          f.window(u, y, 0.02, w, h, finish);
          if (index === 2) {
            f.block(u, y + 0.39, 0.23, w, 1.7, 0.062, "#d3d0bf");
            for (let k = -5; k <= 5; k++)
              f.block(
                u + k * 0.117,
                y + 0.4,
                0.27,
                0.033,
                1.69,
                0.035,
                "#bcb9ad",
              );
            balcony(f, u, 1.64, y - h / 2, "#d4cfc3", offWhite);
          }
          if (index === 0 && i % 3 === 0)
            f.block(u - span * 0.64, y, 0.071, 0.18, h + 0.35, 0.22, rim);
        }
      }
    }
    if (index === 0)
      for (const [u, w, col] of [
        [-10.75, 8.3, iron],
        [0.12, 9.4, "#c6c1b6"],
        [11.1, 6.7, iron],
      ])
        balcony(f, u, w, deck + 0.56, col, "#d6baa6");
    if (index === 1 || index === 3)
      balcony(
        f,
        0,
        length - 0.46,
        deck + 0.57,
        index === 1 ? "#d3c7b6" : "#654c46",
        rim,
      );
    for (const y of [deck + 0.08, top - 0.63, top - 0.26])
      f.block(
        0,
        y,
        0.095,
        length + 0.12,
        0.21,
        0.39,
        index === 2 && y > 8 ? "#685d56" : rim,
      );
    if (index === 0) woodEaves(f, -length / 2, length / 2, top);
    else
      for (let u = -length / 2 + 0.14; u < length / 2; u += 0.35)
        f.block(u, top - 0.48, 0.25, 0.13, 0.19, 0.24, rim);
    if (index === 3) {
      f.rail(
        -length / 2 + 0.22,
        length / 2 - 0.22,
        top + 0.03,
        0.06,
        "#8b6c61",
        0.26,
      );
      for (const u of [-length / 2 + 0.27, 0, length / 2 - 0.27])
        f.block(u, top + 0.51, 0.08, 0.47, 0.96, 0.56, rim);
    }

    const outline = clipToSite(bolivarFootprints[index]);
    poly(
      outline.map(([x, z]) => [x, Math.min(z, -8)]),
      walkLevel + 0.012,
      "#9b9182",
      "sidewalk",
    );
    for (let i = 1; i < outline.length; i++) {
      const a = outline[i],
        b = outline[(i + 1) % outline.length];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      // Visible end walls follow the parcel, leaving the lower front as a real arcade.
      if (d < 0.15 || (a[1] > -5 && b[1] > -5)) continue;
      const side = frontage(a, b);
      const isWesternReturn = index === 0 && i === outline.length - 1;
      const backHeight = index === 1 || index === 3 ? top - 2.1 : top - 0.13;
      side.block(
        0,
        isWesternReturn ? (5 + top) / 2 : backHeight / 2,
        -0.04,
        d,
        isWesternReturn ? top - 5 : backHeight,
        0.32,
        wall,
      );
      if (isWesternReturn) {
        const n = Math.round(d / 2.82);
        portico(side, d, n, () => walkLevel, {
          spring: 3.53,
          top: 5,
          foot: "#aa8575",
          rim: offWhite,
          depth: 0.79,
        });
        for (let j = 0; j < n; j++) {
          const u = ((j + 0.5) * d) / n - d / 2;
          side.window(u, 7.34, 0.02, 1.44, 2.56, offWhite);
          door(side, u, walkLevel, -2.9, 1.64, 2.8, offWhite, true);
        }
        side.block(0, 2.56, -3.09, d, 5.12, 0.36, shadowPlaster);
        woodEaves(side, -d / 2, d / 2, top);
      } else if (!isSection(a, b) && index === 1 && a[0] < 40 && b[0] < 40) {
        for (let u = -d / 2 + 1.5; u < d / 2; u += 3)
          for (const y of [7.1, 10.45, 13.78])
            side.window(u, y, 0.04, 1.56, 2.53, rim);
      }
    }
    const x = (p.west + p.east) / 2,
      z = bolivarFront(x);
    f.block(0, (top + deck) / 2, -7.4, length - 0.3, top - deck, 6.9, wall);
    roof(
      x,
      z - 5.75,
      length - 0.73,
      11.3,
      top + 0.025,
      index === 1 ? 1.32 : 1.87,
      roofTile,
    );
    // Roof wings frame recessed courts within the cut, as in the overhead reference.
    const wings = [
      [
        [6.08, -25.2, 5.88, 21.5, 9.65],
        [20.33, -25.2, 5.86, 21.6, 8.61],
        [13.4, -34.1, 16.6, 3.61, 8.18],
      ],
      [
        [41.15, -24.8, 5.8, 22, 13.94],
        [49.88, -24.8, 4.05, 22, 12.21],
        [45.47, -33.8, 11.65, 4.33, 12.04],
      ],
      [
        [54.48, -25.3, 4.02, 20.9, 8.99],
        [61.0, -25.3, 4.25, 20.9, 8.86],
        [57.7, -33.95, 9.8, 3.96, 8.83],
      ],
      [
        [66.11, -25.4, 3.46, 21, 10.44],
        [72.12, -25.4, 3.93, 21, 10.83],
        [69.12, -33.82, 9.65, 4.43, 10.24],
      ],
    ][index];
    for (const [x, z, w, d, height] of wings) {
      box(x, height / 2, z, w, height, d, wall);
      roof(x, z, w, d, height, 1.05, roofTile);
    }
  }

  function gobernacion() {
    const p = bolivarParcels.at(-1);
    const f = front(p);
    const length = p.east - p.west;
    const center = (p.west + p.east) / 2;
    const level = (u) => bolivarGalleryLevel(center + u);
    const edge = length / 2;
    const { stairs: steps, ramp } = gobernacionEntrance;
    const upper = steps.landing - center;
    const foot = steps.foot - center;
    const openBay = 90.32 - center;
    const north = -36.5;
    const cream = "#f1ede3";
    const trim = "#b9917d";
    const gray = "#82817a";
    const deck = 5.86;
    const eave = 9.96;

    portico(f, length, 7, level, {
      wall: cream,
      rim: trim,
      shaft: plaster,
      foot: darkBase,
      spring: 4.04,
      top: deck,
      depth: 0.82,
      pier: 0.64,
    });
    const landingLevel = level(upper);
    galleryFloor(f, -edge, upper, 6.45, level, gray, steps.outer);
    stoneFace(f, -edge, upper, level, steps.outer);
    f.block(
      edge,
      (landingLevel + walkLevel) / 2,
      -0.39,
      0.78,
      landingLevel - walkLevel,
      0.91,
      darkBase,
      stoneKind,
    );

    // The treads run across the depth of the portico. The flight climbs west.
    const stairWidth = steps.outer - steps.inner;
    const tread = (foot - upper) / 6;
    for (let j = 0; j < 6; j++) {
      const y = ((landingLevel - walkLevel) * (6 - j)) / 6;
      f.block(
        upper + (j + 0.5) * tread,
        walkLevel + y / 2,
        (steps.inner + steps.outer) / 2,
        tread + 0.004,
        y,
        stairWidth,
        "#776e65",
        stoneKind,
      );
    }

    const rampLevel = (u) => {
      const x = center + u;
      const t = Math.max(0, (ramp.foot - x) / (ramp.foot - ramp.landing));
      return walkLevel + t * (landingLevel - walkLevel);
    };
    const rampFoot = ramp.foot - center;
    galleryFloor(
      f,
      upper,
      rampFoot,
      -ramp.inner,
      rampLevel,
      "#82766e",
      ramp.outer,
    );
    galleryFloor(
      f,
      rampFoot,
      edge + 0.05,
      -ramp.inner,
      () => walkLevel,
      "#82766e",
      ramp.outer,
    );
    galleryFloor(
      f,
      upper,
      edge + 0.03,
      6.45,
      () => landingLevel,
      gray,
      ramp.inner,
    );

    // The two openings share a low vestibule around the isolated corner pier.
    galleryFloor(f, openBay, rampFoot, -ramp.outer, rampLevel, "#8e776a");
    galleryFloor(f, rampFoot, edge, -ramp.outer, () => walkLevel, "#8e776a");
    const [frontWall, rearWall] = [steps.inner - 0.065, ramp.inner - 0.082];
    stoneFace(f, upper, openBay, () => landingLevel, frontWall);
    galleryFloor(
      f,
      upper,
      openBay,
      -ramp.outer,
      () => landingLevel,
      gray,
      frontWall,
    );
    stoneFace(f, upper, edge, () => 1.64, rearWall);
    const railingStart = edge - 3.38;
    for (const y of [1.66, 2.57])
      f.block(
        (railingStart + edge) / 2,
        y,
        rearWall,
        edge - railingStart,
        0.049,
        0.056,
        iron,
      );
    for (let j = 0; j < 15; j++) {
      const u = railingStart + j * 0.216;
      f.line(u, 1.66, rearWall, u + 0.31, 2.57, rearWall, 0.021, iron);
      f.line(u, 2.57, rearWall, u + 0.31, 1.66, rearWall, 0.021, iron);
    }

    f.block(0, 3.46, -6.52, length, 4.48, 0.31, "#b1a295");
    for (let j = 0; j < 7; j++) {
      const u = ((j - 3) * length) / 7;
      if (j === 0 || j === 4) door(f, u, level(u), -6.35, 1.45, 2.77, wood);
      else
        for (let i = -1; i <= 1; i++)
          f.block(
            u + i * 0.62,
            level(u) + 1.64,
            -6.28,
            0.43,
            1.81,
            0.09,
            "#494443",
          );
      lantern(f, u, 4.13, -2.12);
    }

    const blank = 6.4;
    f.block(
      -edge + blank / 2,
      (deck + eave) / 2,
      -0.42,
      blank,
      eave - deck,
      0.84,
      cream,
    );
    const balconyWidth = length - blank + 0.15;
    const balconyU = blank / 2 + 0.04;
    f.block(
      balconyU + 0.55,
      deck + 0.38,
      0.55,
      balconyWidth + 1.1,
      0.97,
      1.31,
      cream,
    );
    for (let u = -edge + blank + 0.17; u < edge; u += 0.46)
      f.block(u, deck - 0.255, 0.42, 0.11, 0.18, 1.48, wood);
    add(
      sign,
      "#665b54",
      f.point(balconyU, deck + 0.41, 1.227),
      [0.62, 0.62, 0.62],
      yawOf(f),
    );

    function loggia(g, u, width, count) {
      const span = width / count;
      for (let j = 0; j < count; j++) {
        const q = u - width / 2 + (j + 0.5) * span;
        arc(g, q, 7.85, span - 0.16, 2.02, trim, cream, 0.67);
        g.block(q, 7.43, -1.23, span - 0.17, 2.44, 0.16, pane);
        g.block(q, 8.0, -1.08, span - 0.2, 0.058, 0.05, wood);
      }
      for (let j = 0; j <= count; j++) {
        const q = u - width / 2 + j * span;
        g.block(q, 8.1, -0.32, 0.17, 3.51, 0.66, cream);
      }
      g.block(u, 9.88, -1.32, width, 0.25, 1.65, cream);
    }
    loggia(f, balconyU - 0.06, balconyWidth - 0.26, 9);
    woodEaves(f, -edge, edge, eave);
    const shield = new T.Shape([
      new T.Vector2(-0.44, 0.48),
      new T.Vector2(0.44, 0.48),
      new T.Vector2(0.3, -0.28),
      new T.Vector2(0, -0.5),
      new T.Vector2(-0.3, -0.28),
    ]);
    add(
      new T.ExtrudeGeometry(shield, { depth: 0.08, bevelEnabled: false }),
      "#b39055",
      f.point(-edge + 2.83, 7.91, 0.074),
      [1, 1, 1],
      yawOf(f),
    );
    for (const side of [-1, 1]) {
      f.line(
        -edge + 2.83,
        7.68,
        0.17,
        -edge + 2.83 + side * 0.59,
        8.12,
        0.17,
        0.12,
        "#a88751",
      );
      f.block(
        -edge + 2.83 + side * 0.4,
        7.95,
        0.159,
        0.15,
        0.24,
        0.094,
        "#b99b60",
      );
    }
    for (const [j, u] of [0.1, 4.1, 8.25].entries()) {
      f.line(u, deck + 0.84, 1.1, u - 0.19, 10.78, 1.84, 0.045, iron);
      const cloth =
        j === 1 ? ["#caaa4a", "#3c628b", "#9a443c"] : ["#a04840", "#c5a84b"];
      const bands = j === 1 ? [0, 0.5, 0.75, 1] : [0, 0.53, 1];
      const flag = (s, t) =>
        f.point(
          u - 0.17 + 0.43 * s + 0.29 * t,
          10.66 - 2.04 * t - 0.07 * s,
          1.81 + 0.42 * s + 0.11 * Math.sin(Math.PI * t),
        );
      for (let k = 0; k < cloth.length; k++) {
        const a = bands[k],
          b = bands[k + 1];
        tris(
          [
            flag(0, a),
            flag(1, a),
            flag(0, b),
            flag(1, a),
            flag(1, b),
            flag(0, b),
          ],
          cloth[k],
        );
      }
    }

    const sideZ = bolivarFront(p.east);
    const side = frontage(
      [gobernacionEast(sideZ), sideZ],
      [gobernacionEast(north), north],
    );
    const sideLength = sideZ - north;
    const sideStart = -sideLength / 2;
    const sideEnd = sideLength / 2;
    const turn = sideStart + 12.26;
    const cornerWidth = turn - sideStart;
    portico(side, sideLength, 12, () => 1.29, {
      wall: cream,
      rim: trim,
      shaft: plaster,
      foot: darkBase,
      spring: 4.04,
      top: deck,
      depth: 0.8,
      pier: 0.56,
    });
    galleryFloor(
      side,
      sideStart + 2.54,
      sideEnd,
      3.16,
      () => landingLevel,
      gray,
    );
    for (let i = 0; i < 12; i++) {
      const u = sideStart + ((i + 0.5) * sideLength) / 12;
      door(side, u, 1.25, -3.1, 1.36, 2.42, wood);
      if (i % 2 === 0) lantern(side, u, 4.12, -1.48);
    }
    for (const [a, b] of [
      [sideStart, sideStart + 0.48],
      [sideStart + 2.42, turn + 2.45],
    ]) {
      side.block(
        (a + b) / 2,
        0.77,
        -0.23,
        b - a,
        1.05,
        0.78,
        darkBase,
        stoneKind,
      );
    }
    side.block(
      (turn + 2.45 + sideEnd) / 2,
      1.26,
      -0.17,
      sideEnd - turn - 2.45,
      0.45,
      0.9,
      darkBase,
      stoneKind,
    );
    for (let i = 0; i < 5; i++) {
      const u = turn + 4.13 + i * 3.18;
      side.block(u, 0.66, -0.62, 1.45, 0.84, 0.32, "#493c34");
      side.block(u - 0.9, 0.64, -0.28, 0.26, 0.83, 0.94, shadowPlaster);
    }
    const sideBalcony = sideStart + cornerWidth / 2;
    side.block(sideBalcony, deck + 0.379, 0.55, cornerWidth, 0.97, 1.31, cream);
    for (let u = sideStart + 0.11; u < turn; u += 0.49)
      side.block(u, deck - 0.24, 0.37, 0.12, 0.2, 1.43, wood);
    loggia(side, sideBalcony, cornerWidth - 0.22, 7);
    screen(side, turn, sideEnd, 6.09, 8.83);
    woodEaves(side, sideStart, turn, eave);
    woodEaves(side, turn, sideEnd, 8.98);

    // Set back the backing walls so the arcades remain hollow.
    box(82.68, 4.53, -20.31, 14.89, 9.06, 25.73, cream);
    box(80.64, 4.36, -33.71, 11.08, 8.72, 5.56, cream);
    roof(83.17, -9.54, 20.21, 12.4, eave + 0.05, 2.04, roofTile);
    roof(84.0, -25.43, 17.31, 20.8, 9.13, 1.37, roofTile);
    box(87.43, 10.43, -23.35, 4.8, 4.15, 5.67, "#b4a89a");
    const tower = facade(89.89, -23.35, Math.PI / 2);
    screen(tower, -2.88, 2.88, 10.26, 12.68);
    screen(facade(87.43, -20.51, 0), -2.31, 2.31, 10.26, 12.68);
    box(87.43, 12.78, -23.35, 5.01, 0.26, 5.84, offWhite);
    beam([87.43, 12.83, -23.35], [87.43, 18.24, -23.35], 0.058, iron);
    for (const y of [15.55, 16.34, 17.55])
      beam([87.12, y, -23.52], [87.73, y, -23.17], 0.045, iron);
    const frontSideWalk = side.point(sideStart + 0.38, 0, 0.49);
    signal(frontSideWalk[0], frontSideWalk[2]);
  }
  function screen(f, a, b, low, high) {
    const width = b - a;
    const n = Math.ceil(width / 0.38);
    const rows = Math.round((high - low) / 0.33);
    f.block(
      (a + b) / 2,
      (low + high) / 2,
      -0.77,
      width,
      high - low,
      0.22,
      "#8f8575",
    );
    for (let i = 0; i <= n; i++)
      f.block(
        a + (i * width) / n,
        (low + high) / 2,
        0.098,
        0.085,
        high - low,
        0.38,
        plaster,
      );
    for (let i = 0; i <= rows; i++)
      f.block(
        (a + b) / 2,
        low + (i * (high - low)) / rows,
        0.1,
        width + 0.08,
        0.1,
        0.42,
        offWhite,
      );
  }
  function signal(x, z) {
    const dark = "#414840";
    cylinder(x, 1.76, z, 0.065, 2.94, dark, 9, 0.86);
    cylinder(x, 0.37, z, 0.12, 0.18, dark, 10, 0.74);
    box(x + 0.24, 2.96, z, 0.21, 0.67, 0.19, dark);
    for (const [i, color] of ["#744337", "#88744e", "#475643"].entries())
      ball(x + 0.24, 3.17 - i * 0.2, z + 0.095, 0.073, 0.076, 0.039, color);
    box(x, 2.49, z + 0.03, 0.61, 0.13, 0.055, "#ddd6c8");
    box(x, 2.49, z + 0.062, 0.55, 0.089, 0.018, dark);
    beam([x, 3.26, z], [x, 4.19, z], 0.058, dark);
    beam([x, 4.19, z], [x - 0.15, 4.63, z], 0.058, dark);
    beam([x - 0.15, 4.63, z], [x - 0.52, 4.92, z], 0.058, dark);
    box(x - 0.55, 4.9, z, 0.24, 0.065, 0.15, dark);
  }

  return {
    gobernacion,
    neighbors: (identify) => {
      const names = ["", "jerves", "", "hortensia"];
      bolivarParcels
        .slice(0, 4)
        .forEach((parcel, i) =>
          identify(names[i], () => historical(parcel, i)),
        );
    },
  };
}
