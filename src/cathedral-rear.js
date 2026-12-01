import { cathedralRearLine } from "./aguirre-layout.js";
import { cathedralBay, cathedralBays, cathedralWall } from "./cathedral-layout.js";

const brick = "#ad795e";
const stone = "#bf9c80";
const cornice = "#b79275";
const joint = "#95725d";
const wood = "#735040";
const iron = "#504c46";
const glass = "#565858";
const low = 0.26;
const terrace = 15.96;

export function buildCathedralRear({ facade, poly, tris, beam }) {
  const end = 94.4;
  const join = cathedralBays[0] - cathedralBay / 2;
  const tip = [-101.01, cathedralWall(-101.01, 1)];
  const front = [
    [cathedralRearLine(52.15), 52.15],
    [cathedralRearLine(end), end],
    tip,
    [join, cathedralWall(join, 1)],
  ];
  const fromTo = (a, b) =>
    facade(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      Math.atan2(a[1] - b[1], b[0] - a[0]),
    );
  const span = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  function braid(f, u, length, y, v) {
    const count = Math.ceil(length / 0.74);
    const step = length / count;
    for (let i = 0; i < count; i++) {
      const a = u - length / 2 + i * step;
      f.line(a, y + 0.19, v, a + step, y + 0.79, v, 0.095, stone);
      f.line(a, y + 0.79, v, a + step, y + 0.19, v, 0.095, stone);
    }
    for (const dy of [0.135, 0.845])
      f.block(u, y + dy, v, length, 0.12, 0.22, stone);
  }

  function surround(f, u, y, gap, rise) {
    const r = gap / 2;
    const leg = rise - r;
    for (const s of [-1, 1]) {
      for (const [d, width, v] of [
        [0.024, 0.064, 0.12],
        [0.139, 0.105, 0.076],
      ]) {
        f.block(u + s * (r + d), y + leg / 2, v, width, leg, 0.139, cornice);
      }
    }
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * i) / 16;
      const b = (Math.PI * (i + 1)) / 16;
      for (const [d, width, v] of [
        [0.024, 0.075, 0.147],
        [0.142, 0.096, 0.078],
      ]) {
        const R = r + d;
        f.line(
          u + Math.cos(a) * R,
          y + leg + Math.sin(a) * R,
          v,
          u + Math.cos(b) * R,
          y + leg + Math.sin(b) * R,
          v,
          width,
          i % 4 === 0 ? stone : cornice,
        );
      }
    }
  }

  function register(f, width, bays, corner = false, blank = false) {
    const main = 6.52;
    const pilaster = corner ? 0.6 : 0.94;
    const step = width / bays;
    // The round heads open through the street plane. The door leaves and grills
    // sit back in the reveal, with the old bulk of the nave behind the recess.
    for (let j = 0; j < bays; j++) {
      const u = (j + 0.5) * step - width / 2;
      const stagger = Math.min(0.19, j % 2 === 0 ? 0.15 : 0);
      const opening = Math.min(corner ? 2.17 : 2.48, step * 0.72);
      const head = 4.05 + stagger;
      const raised = j % 3 === 1 ? 0.53 : 0;
      if (blank) {
        f.block(u, main / 2, -0.22, step + 0.014, main, 0.46, brick, "brick");
      } else {
        const bayWidth = opening / 0.86;
        f.bay(u, low + raised, 0.027, bayWidth, head, 0.57, brick);
        for (const sign of [-1, 1])
          f.block(
            u + (sign * (bayWidth + step)) / 4,
            (head + low + raised) / 2,
            -0.228,
            (step - bayWidth) / 2 + 0.014,
            head + low + raised,
            0.464,
            brick,
            "brick",
          );
        const top = low + raised + head;
        f.block(
          u,
          (top + main) / 2,
          -0.225,
          step + 0.016,
          main - top,
          0.45,
          brick,
          "brick",
        );
        if (raised > 0)
          f.block(
            u,
            (low + raised) / 2,
            -0.09,
            opening + 0.11,
            low + raised,
            0.38,
            stone,
            "ashlar",
          );
        f.arch(
          u,
          low + raised,
          -0.51,
          opening + 0.11,
          head - 0.01,
          joint,
          j % 3 === 2 ? "#4c504d" : wood,
          0.077,
        );
        if (j % 3 === 2) {
          for (let v = -opening * 0.29; v < opening * 0.3; v += 0.18)
            f.block(
              u + v,
              low + raised + 1.52,
              -0.362,
              0.038,
              2.73,
              0.036,
              iron,
            );
          for (let dy = 0.16; dy < 3; dy += 0.38)
            f.block(
              u,
              low + raised + dy,
              -0.348,
              opening * 0.77,
              0.036,
              0.034,
              iron,
            );
        } else {
          for (const off of [-1, 1])
            f.block(
              u + off * 0.195 * opening,
              low + raised + 1.42,
              -0.359,
              opening * 0.36,
              2.42,
              0.078,
              wood,
            );
          f.block(
            u,
            low + raised + 2.69,
            -0.34,
            opening * 0.8,
            0.14,
            0.08,
            "#936b51",
          );
          for (let v = -opening * 0.28; v <= opening * 0.3; v += 0.166)
            f.block(
              u + v,
              low + raised + 2.94,
              -0.338,
              0.063,
              0.43,
              0.065,
              iron,
            );
        }
        surround(f, u, low + raised, opening, head);
      }
      f.block(
        u,
        (main + terrace) / 2,
        -0.23,
        step + 0.016,
        terrace - main,
        0.48,
        brick,
        "brick",
      );
      if (!blank) {
        const glassWidth = Math.min(1.58, step * 0.52);
        // The upper casements at Aguirre have low segmental heads and masonry sills.
        f.block(u, 10.04, 0.044, glassWidth + 0.25, 3.80, 0.12, cornice);
        f.block(u, 10.04, 0.126, glassWidth, 3.57, 0.09, glass);
        for (let k = 0; k < 12; k++) {
          const at = (i) => {
            const t = i / 6 - 1;
            return [u + t * (glassWidth / 2 + 0.13), 11.91 + 0.16 * (1 - t * t), 0.17];
          };
          f.line(...at(k), ...at(k + 1), 0.115, (j + k) % 4 ? cornice : stone);
        }
        for (const dy of [8.88, 9.57, 10.26, 10.95, 11.62])
          f.block(u, dy, 0.252, glassWidth * 0.75, 0.067, 0.064, wood);
        f.block(u, 10.14, 0.25, 0.073, 3.51, 0.076, wood);
        f.block(u, 8.08, 0.17, glassWidth + 0.38, 0.166, 0.42, stone);
        f.block(u, 7.47, 0.1, glassWidth + 0.35, 0.51, 0.19, cornice);
        f.block(u, 7.47, 0.212, glassWidth + 0.12, 0.33, 0.051, joint);
      }
      const pier = u - step / 2;
      if (j % 2 === 0 || corner) {
        for (const [a, b] of [
          [0.58, 6.12],
          [7.05, 14.37],
        ]) {
          f.block(
            pier,
            (a + b) / 2,
            0.037,
            pilaster,
            b - a,
            0.199,
            stone,
            "ashlar",
          );
          f.block(pier, b, 0.087, pilaster + 0.21, 0.2, 0.32, cornice);
          f.block(pier, a, 0.082, pilaster + 0.22, 0.21, 0.33, cornice);
        }
      }
    }
    for (const [y, h, d] of [
      [0.49, 0.29, 0.17],
      [5.64, 0.1, 0.18],
      [6.13, 0.22, 0.28],
      [6.44, 0.21, 0.39],
      [6.72, 0.25, 0.59],
      [7.03, 0.09, 0.37],
      [13.06, 0.15, 0.21],
      [14.11, 0.16, 0.45],
      [14.85, 0.16, 0.4],
      [15.19, 0.29, 0.66],
      [15.54, 0.25, 0.87],
      [15.84, 0.18, 1.0],
    ]) {
      // The plinth stops at the door recesses.
      if (y < 1 && !blank) continue;
      f.block(0, y, d * 0.18, width + 0.06, h, d, cornice, "ashlar");
    }
    for (let u = -width / 2 + 0.22; u < width / 2; u += 0.43)
      f.block(u, 14.53, 0.172, 0.17, 0.29, 0.51, joint);
    if (!corner) braid(f, 0, width, terrace, 0.18);
  }

  function streetWall() {
    const [a, b, c, d] = front;
    const butt = [-101.5, 51.53];
    const north = [join, cathedralWall(join, -1)];
    poly(
      [a, b, c, d, [join + 0.04, cathedralWall(join, 1) - 1.2], north, butt],
      terrace,
      "#9d8873",
      "paving",
    );
    register(fromTo(a, b), span(a, b), 11);
    register(fromTo(b, c), span(b, c), 1, true, true);
    register(fromTo(c, d), span(c, d), 3, true);
    register(fromTo(butt, a), span(butt, a), 1, true, true);
    register(fromTo(north, butt), span(north, butt), 3, true, true);
  }

  function apse(x, z, r) {
    const radial = (a, y, radius = r) => [
      x - Math.cos(a) * radius,
      y,
      z + Math.sin(a) * radius,
    ];
    const windows = [-1.125, -0.675, -0.225, 0.225, 0.675, 1.125];
    const aperture = 0.076;
    const segments = 80;
    const angles = Array.from(
      { length: segments + 1 },
      (_, i) => Math.PI * (i / segments - 0.5),
    );
    for (const center of windows)
      angles.push(center - aperture, center + aperture);
    angles.sort((a, b) => a - b);
    const pair = (points, a, b, bottom, top, radius = r) => {
      const A = radial(a, bottom(a), radius),
        B = radial(b, bottom(b), radius);
      const C = radial(b, top(b), radius),
        D = radial(a, top(a), radius);
      points.push(A, B, C, A, C, D);
    };
    const flat = (y) => () => y;
    const bottom = flat(18.43);
    const top = flat(28.31);
    const panels = [],
      windowsMesh = [];
    for (let i = 1; i < angles.length; i++) {
      const a = angles[i - 1],
        b = angles[i];
      const c = windows.find(
        (center) => Math.abs(center - (a + b) / 2) < aperture,
      );
      if (c === undefined) pair(panels, a, b, flat(15.94), top);
      else {
        const head = (theta) =>
          25.75 + r * Math.sqrt(Math.max(0, aperture ** 2 - (theta - c) ** 2));
        pair(panels, a, b, flat(15.94), bottom);
        pair(panels, a, b, head, top);
        pair(windowsMesh, a, b, bottom, head, r - 0.43);
        for (const y of [19.7, 21.31, 22.92, 24.53])
          beam(radial(a, y, r - 0.36), radial(b, y, r - 0.36), 0.056, iron);
        beam(
          radial(a, head(a), r + 0.03),
          radial(b, head(b), r + 0.03),
          0.125,
          stone,
        );
      }
    }
    for (const c of windows) {
      for (const sign of [-1, 1]) {
        const a = c + sign * aperture;
        const A = radial(a, 18.43),
          B = radial(a, 25.75);
        const C = radial(a, 25.75, r - 0.43),
          D = radial(a, 18.43, r - 0.43);
        panels.push(A, B, C, A, C, D);
        beam(A, B, 0.14, stone);
      }
      beam(radial(c, 18.47, r - 0.37), radial(c, 25.74, r - 0.37), 0.075, iron);
    }
    tris(panels, brick, "brick");
    tris(windowsMesh, glass);
    for (const [height, width, outset] of [
      [17.16, 0.21, 0.13],
      [18.18, 0.16, 0.19],
      [27.02, 0.22, 0.17],
      [27.62, 0.27, 0.35],
      [28.14, 0.27, 0.51],
      [28.52, 0.24, 0.64],
    ]) {
      const ring = [];
      const y = height + width / 2;
      for (let i = 1; i < angles.length; i++) {
        const a = angles[i - 1],
          b = angles[i];
        pair(ring, a, b, flat(height - width / 2), flat(y), r + outset);
        const p = radial(a, y, r + outset),
          q = radial(b, y, r + outset);
        ring.push(p, q, radial(b, y, r), p, radial(b, y, r), radial(a, y, r));
      }
      tris(ring, cornice, "ashlar");
    }
    // Shallow roof and open diamond parapet behind the masonry coping.
    const roof = [];
    const roofPoint = (a, j) => {
      const pitch = j * Math.PI / 20;
      return radial(a, 28.54 + 2.39 * Math.sin(pitch), r * Math.cos(pitch));
    };
    for (let i = 1; i < angles.length; i++)
      for (let j = 0; j < 10; j++) {
        const A = roofPoint(angles[i - 1], j), B = roofPoint(angles[i], j);
        const C = roofPoint(angles[i], j + 1), D = roofPoint(angles[i - 1], j + 1);
        roof.push(A, B, C, A, C, D);
      }
    tris(roof, "#a38770", "vault-brick");
    const n = 48;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (i / n - 0.5);
      const b = a + Math.PI / n;
      const at = (theta, y) => radial(theta, y, r + 0.42);
      for (const y of [28.76, 29.51]) beam(at(a, y), at(b, y), 0.135, stone);
      beam(at(a, 28.8), at(b, 29.45), 0.106, stone);
      beam(at(a, 29.45), at(b, 28.8), 0.106, stone);
      if (i % 8 === 0 || i === n - 1) {
        const t = i === n - 1 ? b : a;
        const [px, , pz] = at(t, 0);
        const f = facade(px, pz, Math.atan2(-Math.cos(t), Math.sin(t)));
        f.block(0, 25.64, -0.15, 0.87, 5.94, 0.52, stone, "ashlar");
        f.block(0, 29.43, -0.08, 1.16, 0.43, 0.83, cornice);
        f.block(0, 30.51, -0.08, 0.72, 1.86, 0.67, brick, "brick");
        const apex = f.point(0, 32.15, -0.08);
        const [A, B, C, D] = [
          [-0.43, 0.34],
          [0.43, 0.34],
          [0.43, -0.5],
          [-0.43, -0.5],
        ].map(([u, v]) => f.point(u, 31.24, v));
        tris([A, B, apex, B, C, apex, C, D, apex, D, A, apex], stone);
      }
    }
  }

  return { streetWall, apse };
}
