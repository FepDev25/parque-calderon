import { CircleGeometry, ExtrudeGeometry, Path, Shape, Vector2 } from "three";
import {
  cathedralBay,
  cathedralBays,
  cathedralCenter,
  cathedralNorthSlope,
  cathedralSouthSlope,
  cathedralWall,
  transept,
} from "./cathedral-layout.js";
import { cathedralRose } from "./cathedral-rose.js";
import { buildSantaAnaRelief, buildTerraceEntry } from "./santa-ana.js";
import { northCathedralFace, santaAnaRelief, terraceEntry } from "./santa-ana-layout.js";

const brick = "#b18169";
const stone = "#bf9d84";
const trim = "#cbaa91";
const dark = "#9e755f";
const plinth = "#9a8471";
const glass = "#414549";
const cornice = 15.27;
const eyeWindow = new CircleGeometry(1, 28);

const arc = (u, y, r, h = r, steps = 18) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = Math.PI * (1 - i / steps);
    return [u + r * Math.cos(a), y + h * Math.sin(a)];
  });

const window = (u, y, w, h) => ({ u, y, w, h });

export function buildCathedralSides({
  facade,
  add,
  cylinder,
  tris,
  beam,
  ball,
}) {
  function plate(
    f,
    outer,
    holes,
    color,
    material = "brick",
    v = 0,
    thickness = 0.67,
  ) {
    const points = (a) => a.map(([x, y]) => new Vector2(x, y));
    const shape = new Shape(points(outer));
    shape.holes = holes.map((hole) => new Path(points(hole)));
    const mesh = new ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: false,
    });
    add(mesh, color, f.point(0, 0, v - thickness), [1, 1, 1], f.yaw, material);
  }

  function windowOutline({ u, y, w, h }) {
    const r = w / 2;
    return [[u - r, y], ...arc(u, y + h - r, r, r, 12), [u + r, y]];
  }

  function masonryRing(f, u, spring, r, rise, v, color, thickness) {
    const inside = arc(u, spring, r, rise, 24);
    const outside = arc(
      u,
      spring,
      r + thickness,
      rise + thickness,
      24,
    ).reverse();
    plate(f, [...inside, ...outside], [], color, "portal-stone", v, 0.14);
  }

  function joinery(f, { u, y, w, h }, casement = false) {
    const r = w / 2;
    const spring = y + h - r;
    const interior = windowOutline({ u, y, w: w * 0.94, h: h - 0.025 });
    plate(f, interior, [], glass, "plain", -0.34, 0.07);
    masonryRing(f, u, spring, r - 0.012, r, 0.1, dark, 0.125);
    masonryRing(f, u, spring, r + 0.12, r + 0.12, 0.05, trim, 0.105);
    f.block(u, y - 0.028, 0.12, w + 0.3, 0.14, 0.53, stone);
    for (const side of [-1, 1]) {
      f.block(
        u + side * (r + 0.06),
        (y + spring) / 2,
        0.037,
        0.14,
        spring - y,
        0.13,
        stone,
      );
      f.block(
        u + side * w * 0.29,
        (y + spring) / 2,
        -0.28,
        0.036,
        spring - y,
        0.055,
        "#695449",
      );
    }
    const divisions = casement ? 5 : 3;
    for (let i = 1; i <= divisions; i++)
      f.block(
        u,
        y + ((spring - y) * i) / (divisions + 1),
        -0.27,
        w * 0.88,
        0.053,
        0.064,
        "#806756",
      );
    f.block(u, y + (h - 0.12) / 2, -0.26, 0.068, h - 0.12, 0.09, "#5c5248");
  }

  function circle(f, u, y, r) {
    f.circle(u, y, 0.118, r * 1.06, stone, 0.08);
    add(eyeWindow, glass, f.point(u, y, 0.021), [r, r, 1], f.yaw);
    f.line(u - r * 0.72, y, 0.034, u + r * 0.72, y, 0.034, 0.036, "#67574e");
    f.line(u, y - r * 0.72, 0.034, u, y + r * 0.72, 0.034, 0.036, "#67574e");
  }

  function pilaster(f, u, top, heavy) {
    const w = heavy ? 1.42 : 1.08;
    f.block(u, top / 2, 0.09, w, top, 0.75, brick, "brick");
    f.block(u, 0.61, 0.29, w + 0.22, 1.21, 0.56, stone, "ashlar");
    for (const [y, height, outset] of [
      [5.35, 0.25, 0.34],
      [top - 0.42, 0.35, 0.43],
      [top - 0.16, 0.21, 0.53],
    ]) {
      f.block(u, y, outset, w + 0.24, height, 0.5, trim, "portal-stone");
    }
    for (const y of [3.07, 5.94, 8.76, 11.58].filter((y) => y < top - 1.4)) {
      f.circle(u, y, 0.489, w * 0.32, stone, 0.051);
      for (let i = 0; i < 6; i++)
        f.block(
          u + Math.sin((i * Math.PI) / 3) * 0.09,
          y + Math.cos((i * Math.PI) / 3) * 0.09,
          0.5,
          0.1,
          0.1,
          0.065,
          dark,
        );
    }
  }

  function pinnacle(f, u, y, v = 0) {
    const [x, , z] = f.point(u, y, v);
    f.block(u, y + 0.22, v, 1.45, 0.4, 1.35, stone);
    cylinder(x, y + 1.31, z, 0.61, 1.86, brick, 8);
    cylinder(x, y + 2.2, z, 0.71, 0.24, trim, 8);
    cylinder(x, y + 3.05, z, 0.68, 1.55, "#a6805e", 8, 0.06);
    ball(x, y + 3.9, z, 0.135, 0.154, 0.135, "#ab926a", "plain", 0);
  }

  function barrel(f, u, y, w, rise, depth, withWindows, central = false) {
    const r = w / 2;
    const curve = arc(u, y, r, rise, 24);
    const openings = withWindows
      ? [-1.36, 0, 1.36].map((offset) =>
          window(
            u + offset,
            y + 0.12,
            0.91,
            offset ? rise * 0.56 : rise * 0.77,
          ),
        )
      : [];
    plate(
      f,
      [[u - r, y - 0.26], ...curve, [u + r, y - 0.26]],
      openings.map(windowOutline),
      brick,
    );
    openings.forEach((entry) => joinery(f, entry));
    const roof = [];
    for (let i = 1; i < curve.length; i++) {
      const [ha, hb] = [curve[i - 1], curve[i]];
      const A = f.point(...ha, -0.675),
        B = f.point(...hb, -0.675);
      const C = f.point(...hb, -depth),
        D = f.point(...ha, -depth);
      roof.push(A, B, C, A, C, D);
    }
    tris(roof, central ? "#a79278" : "#ae9a81", "vault-brick");
    masonryRing(f, u, y, r - 0.19, rise - 0.19, 0.26, stone, 0.2);
    masonryRing(f, u, y, r + 0.015, rise + 0.015, 0.365, trim, 0.24);
    masonryRing(f, u, y, r + 0.26, rise + 0.26, 0.16, dark, 0.115);
  }

  function door(f, u) {
    const spring = 5.04,
      r = 2.07;
    for (const [d, w, v, color] of [
      [0.01, 0.19, 0.37, "#c3aa89"],
      [0.24, 0.24, 0.34, "#aa8066"],
      [0.5, 0.26, 0.28, "#bb9678"],
      [0.78, 0.24, 0.2, stone],
    ]) {
      masonryRing(f, u, spring, r + d, r + d, v, color, w);
      for (const sign of [-1, 1]) {
        const v = u + sign * (r + d + w / 2);
        cylinder(...f.point(v, 2.91, 0.18), w * 0.47, 4.31, color, 12);
        f.block(v, spring - 0.08, 0.21, w + 0.17, 0.3, 0.38, trim);
      }
    }
    const y = 0.91,
      doorTop = 4.94;
    for (const sign of [-1, 1]) {
      const x = u + sign * 0.96;
      f.block(x, (y + doorTop) / 2, -0.3, 1.91, doorTop - y, 0.11, "#375854");
      f.block(x, 1.98, -0.21, 1.37, 1.82, 0.08, "#41615b");
      f.block(x, 2.43, -0.156, 0.13, 0.24, 0.065, "#a78d61");
      for (let h = 1.08; h < doorTop; h += 0.5)
        for (const du of [-0.71, -0.24, 0.24, 0.71])
          ball(
            ...f.point(x + du, h, -0.15),
            0.036,
            0.037,
            0.022,
            "#9c8256",
            "plain",
            0,
          );
      f.block(u + sign * 0.049, 2.85, -0.17, 0.08, 3.9, 0.061, "#79614a");
    }
    const lunette = [
      [u - 2.01, doorTop],
      ...arc(u, spring, 2.0),
      [u + 2.01, doorTop],
    ];
    plate(f, lunette, [], "#ab957a", "portal-stone", -0.31, 0.11);
    for (let i = 0; i < 7; i++) {
      const x = u + (i - 3) * 0.53;
      masonryRing(f, x, doorTop + 0.04, 0.245, 0.31, -0.23, trim, 0.05);
      f.line(
        x,
        doorTop + 0.39,
        -0.23,
        u + (x - u) * 0.71,
        6.36,
        -0.24,
        0.035,
        "#8e795f",
      );
    }
    for (let i = 0; i < 4; i++)
      f.block(
        u,
        0.82 - i * 0.132,
        0.04 + i * 0.19,
        4.68 + i * 0.24,
        0.18,
        0.57,
        "#ad9078",
        "ashlar",
      );
  }

  function crossing(f, south) {
    const w = cathedralBay,
      r = w / 2 - 0.03;
    const y = 22.32;
    const curve = arc(0, y, r, 6.17, 22);
    const aperture = window(0, 0.6, 4.22, 6.55);
    const pair = [-1.67, 1.67].map((u) => window(u, 12.19, 2.84, 5.92));
    plate(
      f,
      [[-r, 0], [r, 0], ...curve.reverse()],
      [...pair, ...(south ? [aperture] : [])].map(windowOutline),
      brick,
      south ? "brick" : "santa-ana-brick",
    );
    pair.forEach((entry) => joinery(f, entry, true));
    for (const [d, rise, thickness, color] of [
      [0, 5.88, 0.24, stone],
      [0.28, 6.16, 0.27, trim],
      [0.55, 6.46, 0.14, dark],
    ]) {
      const width = r - 0.52 + d;
      masonryRing(f, 0, y, width, rise, 0.32, color, thickness);
    }
    const [x, , z] = f.point(0, 0, 0.12);
    cathedralRose({ add, beam }, x, 20.82, z, f.yaw, 2.58);
    for (const [h, depth, height] of [
      [1.15, 0.49, 1.45],
      [10.88, 0.56, 0.3],
      [11.26, 0.63, 0.28],
      [11.63, 0.4, 0.18],
    ]) {
      const halves = h < 3 ? [-1, 1] : [0];
      for (const side of halves)
        f.block(
          side * 4.39,
          h,
          0.09,
          side ? 4.28 : w,
          height,
          depth,
          stone,
          "ashlar",
        );
    }
    if (south) door(f, 0);
    else {
      masonryRing(f, 0, 7.2, 3.59, 3.32, 0.103, dark, 0.19);
      for (const side of [-1, 1])
        f.block(side * 3.68, 4.22, 0.043, 0.18, 5.97, 0.18, brick, "brick");
    }
    const arch = arc(0, y, r, 6.17, 24);
    const top = [];
    for (let i = 1; i < arch.length; i++) {
      const a = arch[i - 1],
        b = arch[i];
      const A = f.point(...a, -0.675),
        B = f.point(...b, -0.675);
      const C = f.point(...b, -9.18),
        D = f.point(...a, -9.18);
      top.push(A, B, C, A, C, D);
    }
    tris(top, "#ad9a81", "vault-brick");
  }

  function side(sign) {
    const south = sign > 0;
    const angle = Math.atan2(-(south ? cathedralSouthSlope : cathedralNorthSlope), 1);
    const face = (x, z) => facade(x, z, south ? angle : northCathedralFace);
    for (let i = 0; i < cathedralBays.length; i++) {
      const x = cathedralBays[i];
      const f = face(x, cathedralWall(x, sign));
      const w = cathedralBay / Math.cos(angle);
      if (x === transept) {
        crossing(f, south);
      } else {
        const groups = i === 0 && !south ? [] : [-2.84, 2.84];
        const low = groups.flatMap((u) =>
          [-0.7, 0.7].map((d) => window(u + d, 7.22, 1.05, 4.0)),
        );
        const entrance = !south && i === cathedralBays.length - 1
          ? window((x - terraceEntry.x) / Math.cos(angle), terraceEntry.sill,
              terraceEntry.radius * 2, terraceEntry.spring - terraceEntry.sill + terraceEntry.radius)
          : null;
        const holes = low.map(windowOutline);
        if (entrance) holes.push(windowOutline(entrance));
        if (i === 0 && !south) {
          // At the western entry the tall scar is blind, with a shallow relief below.
          masonryRing(f, 0, 8.52, 3.38, 2.86, 0.15, stone, 0.19);
          for (const s of [-1, 1])
            f.block(s * 3.46, 5.2, 0.026, 0.17, 6.65, 0.18, brick, "brick");
          buildSantaAnaRelief(f, (x - santaAnaRelief.x) / Math.cos(angle), { add, ball });
        }
        plate(
          f,
          [
            [-w / 2, 0],
            [w / 2, 0],
            [w / 2, cornice],
            [-w / 2, cornice],
          ],
          holes,
          brick,
          south ? "brick" : "santa-ana-brick",
        );
        low.forEach((a) => joinery(f, a));
        for (const u of groups) circle(f, u, 12.38, 0.54);
        for (const [y, h, d] of [
          [0.88, 1.35, 0.34],
          [1.67, 0.2, 0.42],
          [13.92, 0.19, 0.47],
          [14.35, 0.25, 0.57],
          [14.73, 0.19, 0.5],
          [15.16, 0.21, 0.41],
        ]) {
          const runs = entrance && y < 2
            ? [[-w / 2, entrance.u - terraceEntry.radius], [entrance.u + terraceEntry.radius, w / 2]]
            : [[-w / 2, w / 2]];
          for (const [a, b] of runs)
            f.block((a + b) / 2, y, -0.034, b - a + 0.007, h, d, y < 2 ? plinth : stone, "ashlar");
        }
        if (entrance) buildTerraceEntry(f, entrance, masonryRing);
        for (let u = -w / 2 + 0.24; u < w / 2; u += 0.43)
          f.block(u, 14.15, 0.28, 0.14, 0.21, 0.19, dark);
        barrel(f, 0, cornice, w - 0.6, 5.34, 9.03, true);
      }

      const nearTransept = Math.abs(i - 2) <= 1;
      const edge = south ? -w / 2 : w / 2;
      pilaster(f, edge, i === 2 || i === 3 ? 22.62 : 16.08, nearTransept);
      pinnacle(f, edge, i === 2 || i === 3 ? 22.51 : 16.05, 0.08);

      const upper = facade(
        x,
        cathedralCenter + sign * 14.15,
        south ? 0 : Math.PI,
      );
      const bottom = 16.08,
        spring = 22.76;
      plate(
        upper,
        [
          [-cathedralBay / 2, bottom],
          [cathedralBay / 2, bottom],
          [cathedralBay / 2, spring],
          [-cathedralBay / 2, spring],
        ],
        [],
        brick,
        "brick",
      );
      barrel(upper, 0, spring, cathedralBay - 0.58, 4.95, 10.4, true, true);
      for (const [h, d] of [
        [20.46, 0.22],
        [22.66, 0.43],
      ])
        upper.block(0, h, 0.08, cathedralBay - 0.28, 0.28, d, stone);
      const u = cathedralBay / (south ? -2 : 2);
      pinnacle(upper, u, 23.35);
    }
  }

  return () => {
    side(1);
    side(-1);
  };
}
