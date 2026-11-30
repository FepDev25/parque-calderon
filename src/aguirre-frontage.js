import {
  aguirreWestLots,
  aguirreLotOutline,
  sanAgustin,
} from "./aguirre-layout.js";

const plaster = "#e9e0d2";
const dark = "#514c47";
const stone = "#b7a18f";
const iron = "#51483e";
const wood = "#704b3c";
const glass = "#454d4f";
const terra = "#a76d52";
const walk = 0.28;
const length = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const center = (a, b, t = 0.5) =>
  a.map((value, i) => value + (b[i] - value) * t);

export function buildAguirreFrontage({ facade, poly, tris, box, beam }) {
  const wall = (a, b) =>
    facade(...center(a, b), Math.atan2(a[1] - b[1], b[0] - a[0]));

  function shell(outline, h, color, material = "limewash") {
    poly(outline, h, color, material);
    outline.forEach((a, i) => {
      const b = outline[(i + 1) % outline.length];
      wall(b, a).block(0, h / 2, -0.08, length(a, b), h, 0.18, color, material);
    });
  }

  function gable(outline, y, rise, color, hips = 0.16) {
    const [a, b, c, d] = outline;
    const e = center(a, d);
    const f = center(b, c);
    const L = center(e, f, hips);
    const R = center(e, f, 1 - hips);
    const at = ([x, z], high = false) => [x, y + (high ? rise : 0), z];
    const A = at(a),
      B = at(b),
      C = at(c),
      D = at(d);
    const top = at(L, true),
      end = at(R, true);
    tris(
      [A, B, end, A, end, top, B, C, end, C, D, top, C, top, end, D, A, top],
      color,
      "roof",
    );
    if (hips > 0) beam(top, end, 0.19, "#b67e63");
  }

  function balcony(f, u, y, w, col = iron, depth = 0.61) {
    f.block(u, y, depth / 2, w, 0.18, depth + 0.08, stone);
    for (const d of [-0.32, 0.32]) {
      f.block(u + d * w, y - 0.17, depth * 0.33, 0.18, 0.2, depth * 0.7, wood);
      f.block(u + d * w, y - 0.3, depth * 0.17, 0.14, 0.15, depth * 0.44, wood);
    }
    for (const dy of [0.2, 0.87])
      f.block(u, y + dy, depth, w, 0.044, 0.047, col);
    for (let v = -w / 2 + 0.06; v < w / 2; v += 0.19) {
      f.block(u + v, y + 0.51, depth, 0.028, 0.68, 0.034, col);
      if (Math.round(v / 0.19) % 2 === 0)
        f.circle(u + v + 0.07, y + 0.51, depth + 0.026, 0.075, col, 0.018);
    }
    for (const s of [-1, 1]) {
      for (const v of [depth * 0.3, depth * 0.7])
        f.block(u + s * (w / 2 - 0.04), y + 0.47, v, 0.033, 0.73, 0.033, col);
      f.block(
        u + s * (w / 2 - 0.04),
        y + 0.87,
        depth / 2,
        0.05,
        0.047,
        depth,
        col,
      );
    }
  }

  function glazing(f, u, y, w, h, trim, fill = glass, v = 0.12) {
    f.block(u, y, v - 0.055, w + 0.14, h + 0.16, 0.13, trim);
    for (const s of [-1, 1]) {
      f.block(u + s * (w * 0.25), y, v + 0.022, w / 2 - 0.045, h, 0.075, fill);
      f.block(
        u + s * (w * 0.25),
        y + h * 0.25,
        v + 0.067,
        w / 2,
        0.043,
        0.036,
        trim,
      );
    }
  }

  function shop(f, u, w, kind, trim = stone, y = walk) {
    if (kind === "arch") {
      f.arch(u, y, 0.044, w, 3.35, trim, wood, 0.141);
      f.block(u, y + 1.11, 0.261, w * 0.66, 2.05, 0.07, wood);
      for (const v of [-0.23, 0, 0.23])
        f.block(u + v * w, y + 1.1, 0.313, 0.043, 2.02, 0.045, "#8f6250");
      return;
    }
    f.block(u, y + 1.48, 0.042, w + 0.25, 2.96, 0.19, trim);
    if (kind === "shutter") {
      f.block(u, y + 1.48, 0.157, w, 2.72, 0.083, "#8e8981");
      for (let j = 0.17; j < 2.68; j += 0.134)
        f.block(u, y + j, 0.205, w, 0.019, 0.026, "#afaaa1");
    } else if (kind === "door") {
      for (const d of [-1, 1]) {
        f.block(u + d * 0.24 * w, y + 1.42, 0.16, w * 0.47, 2.67, 0.108, wood);
        for (const offset of [0.62, 1.87])
          f.block(
            u + d * 0.24 * w,
            y + offset,
            0.224,
            w * 0.32,
            0.93,
            0.05,
            "#886453",
          );
      }
    } else {
      glazing(f, u, y + 1.48, w - 0.14, 2.63, dark, glass, 0.18);
      f.block(u, y + 0.29, 0.25, w, 0.36, 0.08, "#686159");
    }
    f.block(u, y + 3.07, 0.062, w * 0.94, 0.23, 0.13, trim);
  }

  function cornerShop(outline, front, w, h) {
    const color = "#eddfc5";
    shell(outline, h, color);
    gable(
      [outline[0], outline[1], outline[2], outline[3]],
      h + 0.14,
      1.51,
      terra,
    );
    for (const [f, span] of [
      [front, w],
      [wall(outline[4], outline[3]), length(outline[3], outline[4])],
      [wall(outline[0], outline[4]), length(outline[0], outline[4])],
    ]) {
      const n = Math.max(1, Math.round(span / 3.5));
      const bay = span / n;
      f.block(0, h + 0.06, 0.24, span, 0.17, 0.59, "#b19b81");
      for (let i = 0; i < n; i++)
        shop(
          f,
          bay * (i + 0.5) - span / 2,
          bay - 0.58,
          i === n - 2 ? "shutter" : "glass",
          color,
        );
    }
    wall(outline[0], outline[4]).block(
      0,
      1.68,
      0.19,
      0.13,
      2.68,
      0.14,
      "#b99949",
    );
  }

  function modern(outline, f, w, h, id) {
    const graphite = id === "graphite";
    const tower = id === "tower";
    const color = graphite ? "#aaa79f" : "#eee6d8";
    const structural = graphite ? "#66655e" : tower ? "#c6b488" : "#e2d9c7";
    shell(outline, h, color);
    const count = tower ? 4 : 3;
    const bay = w / count;
    const rows = tower ? [5.3, 7.56, 9.86, 12.16, 14.46] : [5.1, 8.36];
    const offset = graphite ? 0.22 : 0.44;
    for (let i = 0; i < count; i++) {
      const u = -w / 2 + bay * (i + 0.5);
      shop(
        f,
        u,
        bay * 0.8,
        i === count - 1 && !tower ? "shutter" : "glass",
        structural,
      );
      if (graphite || tower)
        f.block(
          u - bay / 2 + 0.1,
          (h + 3.5) / 2,
          0.089,
          0.28,
          h - 3.5,
          0.24,
          structural,
        );
      for (const [j, y] of rows.entries()) {
        glazing(
          f,
          u,
          y,
          bay * (tower ? 0.81 : 0.79),
          tower ? 1.33 : 1.87,
          structural,
          i === 1 ? "#5b6364" : glass,
          offset,
        );
        if (tower)
          f.block(
            u,
            y - 0.95,
            offset + 0.092,
            bay * 0.79,
            0.47,
            0.13,
            "#bc9b71",
            "brick",
          );
        if (graphite && j === 0) {
          for (let k = -4; k <= 4; k++)
            f.block(
              u + k * bay * 0.073,
              y,
              offset + 0.13,
              0.045,
              1.83,
              0.049,
              dark,
            );
        }
      }
    }
    for (const y of [3.64, ...rows.map((y) => y + 1.28), h])
      f.block(0, y, offset * 0.42, w, 0.24, offset + 0.44, color);
    const terrace = outline.map((p, i) =>
      center(p, center(outline[0], outline[2]), i % 2 ? 0.16 : 0.12),
    );
    if (id === "white") {
      // Exposed party wall and small screened roof room above the projecting white facade.
      const a = wall(outline[2], outline[1]);
      a.block(
        0,
        h * 0.64,
        0.017,
        length(outline[2], outline[1]),
        h * 0.7,
        0.13,
        "#ae795f",
        "brick",
      );
      shell(terrace, h + 1.24, "#a58675", "brick");
      f.block(0.57, h + 0.71, -0.51, w - 1.81, 0.78, 0.13, "#7d7c71");
      for (let u = -w / 2 + 1.33; u < w / 2 - 0.8; u += 0.58)
        f.block(u, h + 0.68, -0.38, 0.036, 0.91, 0.045, "#a7a098");
    } else {
      for (const [i, a] of outline.entries()) {
        const b = outline[(i + 1) % outline.length];
        wall(b, a).block(
          0,
          h + 0.26,
          -0.13,
          length(a, b),
          0.57,
          0.29,
          structural,
        );
      }
      if (tower) {
        const room = terrace.map((p) =>
          center(p, center(outline[2], outline[3]), 0.34),
        );
        shell(room, h + 1.08, "#c9c1ac");
        poly(room, h + 1.11, "#ada99d", "paving");
      }
    }
  }

  function oldHouse(outline, f, w, h, id) {
    const brick = id === "brick";
    const green = id === "green";
    const body = brick ? "#b38a76" : green ? "#e1dece" : "#c88974";
    const trim = brick ? "#d0ab8b" : green ? "#698176" : plaster;
    const floor = brick ? 3.97 : 3.72;
    const count = brick ? 5 : 3;
    shell(outline, h, body, brick ? "brick" : "limewash");
    gable(outline, h + 0.13, brick ? 1.56 : 1.23, terra);
    f.block(
      0,
      0.54,
      0.04,
      w,
      0.51,
      0.16,
      green ? "#81756a" : "#9b8070",
      "ashlar",
    );
    for (const [y, d] of [
      [floor, 0.31],
      [h - 0.38, 0.47],
      [h - 0.14, 0.62],
    ])
      f.block(0, y, d / 3, w, 0.18, d, trim);
    const bay = w / count;
    for (let i = 0; i < count; i++) {
      const u = bay * (i + 0.5) - w / 2;
      const bw = bay * (green ? 0.61 : 0.67);
      shop(
        f,
        u,
        bw * 1.07,
        brick ? (i % 2 ? "shutter" : "arch") : i ? "shutter" : "door",
        trim,
      );
      for (const y of brick ? [5.95, 9.48] : [floor + 1.78]) {
        if (brick) {
          f.arch(u, y - 1.16, 0.05, bw, 2.78, trim, glass, 0.15);
          f.block(u, y - 0.33, 0.24, 0.047, 1.71, 0.07, wood);
        } else {
          glazing(f, u, y, bw * 0.82, 2.48, trim);
          f.block(u, y - 1.35, 0.19, bw, 0.16, 0.31, trim);
        }
        if (i > 0 && (!brick || i % 2 === 0 || y < 7))
          balcony(f, u, y - 1.33, bw * 1.12, green ? trim : iron);
      }
      if (!brick)
        f.block(u - bay / 2 + 0.07, 2.08, 0.087, 0.22, 3.72, 0.19, trim);
    }
    for (let u = -w / 2 + 0.3; u < w / 2; u += 0.44)
      f.block(u, h - 0.54, 0.24, 0.14, 0.23, 0.39, trim);
  }

  function glassHouse(outline, f, w, h) {
    const teal = "#5f8991";
    shell(outline, h, "#c3c7bf");
    for (const u of [-w / 3, 0, w / 3])
      shop(f, u, w / 3 - 0.28, "glass", "#9ca8a2");
    for (const y of [5.46, 8.45]) {
      f.block(0, y, 0.255, w - 0.6, 2.57, 0.61, "#4b6972");
      for (const k of [-2, -1, 0, 1, 2]) {
        const u = (k * (w - 0.68)) / 5;
        f.block(
          u,
          y + 0.1,
          0.589,
          (w - 0.68) / 5 - 0.043,
          2.06,
          0.06,
          k % 2 ? "#566c70" : "#738587",
        );
        f.block(
          u,
          y - 0.45,
          0.627,
          (w - 0.68) / 5 - 0.06,
          0.12,
          0.028,
          "#a6aaa6",
        );
      }
      f.block(0, y - 1.14, 0.355, w - 0.35, 0.62, 0.74, teal);
    }
    f.block(0, h - 0.56, 0.37, w, 0.66, 0.79, teal);
    const [a, b, c, d] = outline;
    const terrace = [
      center(a, d, 0.12),
      center(b, c, 0.12),
      center(b, c, 0.57),
      center(a, d, 0.57),
    ];
    poly(terrace, h + 0.018, "#8c9270", "paving");
    for (let i = 0; i < terrace.length; i++) {
      const a = terrace[i],
        b = terrace[(i + 1) % terrace.length];
      const edge = wall(b, a);
      edge.block(0, h + 0.11, 0, length(a, b), 0.22, 0.2, "#a59d8b");
      edge.rail(
        -length(a, b) / 2,
        length(a, b) / 2,
        h + 0.14,
        0.02,
        "#5b6058",
        0.83,
      );
    }
  }

  function hotel() {
    const brick = "#a37664";
    const mortar = "#d9c6ac";
    const h = 16.9;
    shell(sanAgustin, h, brick, "brick");
    const terrace = sanAgustin.map((p) => center(p, [-125, 92], 0.13));
    shell(terrace, h + 0.86, "#9f8c76");
    poly(terrace, h + 0.89, "#928377", "paving");
    for (const [i, a] of sanAgustin.entries()) {
      const b = sanAgustin[(i + 1) % sanAgustin.length];
      const f = wall(b, a),
        w = length(a, b);
      f.block(0, 0.71, 0.09, w, 0.99, 0.22, "#9f8875", "ashlar");
      for (const [y, d] of [
        [4.25, 0.27],
        [5.24, 0.43],
        [9.65, 0.25],
        [13.39, 0.33],
        [16.61, 0.57],
        [16.91, 0.76],
      ])
        f.block(0, y, d / 3, w + 0.13, y > 16 ? 0.28 : 0.16, d, mortar);
      if (i < 2 || i > 5) continue;
      const chamfer = i === 3;
      const count = chamfer ? 1 : Math.max(1, Math.round(w / 3.3));
      const step = w / count;
      for (let j = 0; j < count; j++) {
        const u = (j + 0.5) * step - w / 2;
        const width = Math.min(chamfer ? 2.79 : 2.42, step - 0.47);
        f.arch(
          u,
          walk,
          0.065,
          width,
          chamfer ? 4.29 : 3.52,
          mortar,
          glass,
          0.18,
        );
        if (chamfer) f.block(u, 2.62, 0.281, 2.2, 0.57, 0.074, "#6c8f99");
        for (const y of [6.47, 10.21, 13.86]) {
          f.arch(u, y, 0.084, width * 0.68, 2.42, mortar, glass, 0.21);
          f.block(u, y + 1.02, 0.335, 0.052, 1.81, 0.062, wood);
          f.block(
            u + step / 2 - 0.1,
            y + 1.12,
            0.065,
            0.29,
            2.82,
            0.29,
            mortar,
          );
          if (!chamfer && (i === 4 || j % 2 === 0))
            balcony(f, u, y - 0.04, width * 0.79);
        }
        for (const sign of [-1, 1]) {
          const inner = u + sign * (width / 2 + 0.14);
          const outer = u + sign * (step / 2 - 0.072);
          if (Math.abs(outer - u) <= Math.abs(inner - u)) continue;
          const strip = Math.abs(inner - outer);
          const at = (inner + outer) / 2;
          for (const from of [1.25, 3.6, 6.02, 9.77, 13.5]) {
            const top = from < 5 ? 0.39 : 0.56;
            for (let y = from; y < from + (from < 5 ? 1.34 : 2.77); y += top) {
              f.block(at, y, 0.11, strip, 0.045, 0.123, mortar);
              f.block(inner, y + top / 2, 0.11, 0.051, top, 0.123, mortar);
              f.block(outer, y + top / 2, 0.11, 0.051, top, 0.123, mortar);
            }
          }
        }
      }
      if (i >= 2 && i <= 4) {
        const depth = chamfer ? 1.02 : 0.77;
        f.block(0, 5.62, depth / 2, w + 0.21, 0.22, depth + 0.11, mortar);
        f.block(0, 6.46, depth, w + 0.21, 0.14, 0.18, mortar);
        for (let u = -w / 2 + 0.11; u < w / 2; u += 0.24)
          f.block(u, 6.06, depth, 0.081, 0.69, 0.089, mortar);
      }
    }
    // Bridge the angled returns so the stone balcony reads as one wraparound.
    for (const i of [3, 4]) {
      const p = sanAgustin[i - 1],
        q = sanAgustin[i],
        r = sanAgustin[i + 1];
      const left = wall(q, p),
        right = wall(r, q);
      const a = (y, d) => left.point(-length(p, q) / 2, y, d);
      const b = (y, d) => right.point(length(q, r) / 2, y, d);
      const d1 = i === 3 ? 0.77 : 1.02;
      const d2 = i === 3 ? 1.02 : 0.77;
      tris([a(5.75, 0), a(5.75, d1), b(5.75, d2)], mortar);
      beam(a(5.62, d1), b(5.62, d2), 0.22, mortar);
      beam(a(6.46, d1), b(6.46, d2), 0.14, mortar);
      beam(a(5.79, d1), a(6.41, d1), 0.096, mortar);
      beam(b(5.79, d2), b(6.41, d2), 0.096, mortar);
    }
    for (const [x, z] of [
      [-114.17, 96.3],
      [-118.5, 101.02],
    ]) {
      box(x, 8.32, z, 0.07, 5.41, 0.07, "#564a3d");
      box(x, 9.25, z + 0.21, 0.05, 1.02, 0.49, "#d4a64e");
      box(x, 8.98, z + 0.21, 0.054, 0.21, 0.49, "#536e95");
      box(x, 8.8, z + 0.21, 0.057, 0.16, 0.49, "#9d5146");
    }
  }

  function frontages() {
    for (const lot of aguirreWestLots) {
      const outline = aguirreLotOutline(lot);
      const f = wall(outline[1], outline[0]);
      const w = length(outline[0], outline[1]);
      const h = lot.height;
      if (lot.id === "corner") cornerShop(outline, f, w, h);
      else if (["white", "graphite", "tower"].includes(lot.id))
        modern(outline, f, w, h, lot.id);
      else if (lot.id === "glass") glassHouse(outline, f, w, h);
      else oldHouse(outline, f, w, h, lot.id);

      const [a, b, c, d] = outline;
      const rear = wall(d, c);
      if (lot.id === "brick" || lot.id === "salmon") {
        const span = length(c, d);
        for (const row of lot.id === "brick" ? [6.19, 9.98] : [5.92]) {
          for (const u of [-span * 0.28, span * 0.12, span * 0.32])
            glazing(rear, u, row, 1.17, 1.48, "#a78e7c", "#656762");
        }
        const e = center(a, d, 0.76),
          g = center(b, c, 0.75);
        const volume = [e, g, [c[0] - 3.1, c[1]], [d[0] - 3.1, d[1]]];
        shell(volume, h * 0.54, "#c0a891");
        gable(volume, h * 0.54, 1.02, "#a27a62");
      } else if (lot.id === "graphite" || lot.id === "white") {
        const width = length(c, d);
        for (const y of [4.32, 7.62])
          for (const u of [-width * 0.27, 0, width * 0.26])
            glazing(rear, u, y, 1.33, 1.12, "#99958a", "#646662");
      }
    }
  }
  return { frontages, hotel };
}
