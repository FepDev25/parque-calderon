import { CircleGeometry, LatheGeometry, TorusGeometry, Vector2 } from "three";
import {
  cathedralBay,
  cathedralCenter,
  cathedralDomes,
} from "./cathedral-layout.js";

const tau = Math.PI * 2;
const cream = "#ede4d3";
const trim = "#d6c6ae";
const brick = "#ad8066";
const clay = "#a58b70";
const ceramic = "#bad3e5";
const rib = "#5486b9";
const glazing = "#484d51";

export function buildCathedralRoofs({ add, cylinder, tris, opening, beam }) {
  const disk = new CircleGeometry(1, 24);
  const rim = new TorusGeometry(1, 0.085, 6, 24);

  function turning(x, y, r, h, color, kind) {
    const profile = Array.from({ length: 25 }, (_, i) => {
      const a = (i * Math.PI) / 48;
      return new Vector2(r * Math.cos(a), h * Math.sin(a));
    });
    add(
      new LatheGeometry(profile, 72),
      color,
      [x, y, cathedralCenter],
      [1, 1, 1],
      0,
      kind,
    );
  }

  function meridians(x, y, r, h, n, width) {
    const at = (a, b) => [
      x + (r + 0.023) * Math.sin(a) * Math.cos(b),
      y + (h + 0.028) * Math.sin(b),
      cathedralCenter + (r + 0.023) * Math.cos(a) * Math.cos(b),
    ];
    const points = [];
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n;
      for (let k = 0; k < 24; k++) {
        const b = (k * Math.PI) / 48,
          e = ((k + 1) * Math.PI) / 48;
        const A = at(a - width, b),
          B = at(a + width, b);
        const C = at(a + width, e),
          D = at(a - width, e);
        points.push(A, B, C, A, C, D);
      }
    }
    tris(points, rib, "majolica");
  }

  function light(x, y, radius) {
    const z = cathedralCenter;
    cylinder(x, y + 0.15, z, radius * 1.24, 0.33, trim, 24);
    cylinder(x, y + 0.56, z, radius * 1.07, 0.51, cream, 24, 0.9);
    cylinder(x, y + 1.93, z, radius * 0.87, 2.36, "#b9b0a1", 24);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      const b = a + Math.PI / 8;
      cylinder(
        x + radius * 0.9 * Math.sin(b),
        y + 1.99,
        z + radius * 0.9 * Math.cos(b),
        0.105,
        2.24,
        cream,
        10,
      );
      opening(
        x + radius * 0.82 * Math.sin(a),
        y + 0.91,
        z + radius * 0.82 * Math.cos(a),
        radius * 0.59,
        2.21,
        a,
        cream,
        glazing,
        0.14,
      );
    }
    for (const [height, scale, h, color] of [
      [3.1, 0.99, 0.28, cream],
      [3.32, 1.14, 0.18, trim],
      [3.48, 1.05, 0.16, brick],
    ])
      cylinder(x, y + height, z, radius * scale, h, color, 24);
    turning(x, y + 3.55, radius, 0.97, ceramic, "majolica");
    meridians(x, y + 3.55, radius, 0.97, 8, 0.075);
    cylinder(x, y + 4.57, z, 0.22, 0.25, cream, 12);
    cylinder(x, y + 4.87, z, 0.14, 0.57, cream, 12, 0.72);
    beam([x, y + 5.08, z], [x, y + 5.76, z], 0.049, "#977b50");
    beam([x, y + 5.56, z - 0.19], [x, y + 5.56, z + 0.19], 0.049, "#977b50");
  }

  function drum(x, base, r, height, central) {
    const z = cathedralCenter;
    const shell = r + 0.06;
    const count = central ? 14 : 6;
    const interval = tau / count;
    const gap = central ? 0.145 : 0.18;
    const winCenter = base + height * 0.54;
    const sill = central ? base + 1.36 : winCenter - 0.78;
    const spring = central ? base + height - 2.36 : winCenter;
    const radius = central ? 0.81 : 0.78;
    const angle = central ? 0 : interval * 0.25;
    const at = (a, y, s = shell) => [
      x + s * Math.sin(a),
      y,
      z + s * Math.cos(a),
    ];
    const surface = [],
      reveal = [],
      panes = [];
    function strip(dst, a, b, lo, hi, s) {
      const A = at(a, lo(a), s),
        B = at(b, lo(b), s);
      const C = at(b, hi(b), s),
        D = at(a, hi(a), s);
      dst.push(A, B, C, A, C, D);
    }
    const flat = (y) => () => y;
    for (let i = 0; i < count; i++) {
      const a = angle + i * interval;
      const half = gap / 2;
      const top = (t) =>
        spring + radius * Math.sqrt(Math.max(0, 1 - ((t - a) / half) ** 2));
      const bottom = (t) => (central ? sill : 2 * winCenter - top(t));
      for (let k = 0; k < 8; k++) {
        const t = a + half + (k / 8) * (interval - gap);
        const u = t + (interval - gap) / 8;
        strip(surface, t, u, flat(base), flat(base + height));
      }
      for (let k = 0; k < 14; k++) {
        const t = a - half + (k * gap) / 14;
        const u = a - half + ((k + 1) * gap) / 14;
        strip(surface, t, u, flat(base), bottom);
        strip(surface, t, u, top, flat(base + height));
        const inner = shell - 0.27;
        strip(panes, t, u, bottom, top, inner);
        for (const edge of [top, bottom]) {
          const A = at(t, edge(t)),
            B = at(u, edge(u));
          const C = at(u, edge(u), inner),
            D = at(t, edge(t), inner);
          reveal.push(A, B, C, A, C, D);
        }
      }
      for (const t of [a - half, a + half]) {
        const A = at(t, bottom(t)),
          B = at(t, top(t));
        const C = at(t, top(t), shell - 0.27),
          D = at(t, bottom(t), shell - 0.27);
        reveal.push(A, B, C, A, C, D);
      }
      const framing = central ? 0.11 : 0.095;
      if (central) {
        const ux = Math.sin(a),
          uz = Math.cos(a);
        opening(
          x + (shell - 0.37) * ux,
          sill - 0.18,
          z + (shell - 0.37) * uz,
          1.67,
          spring - sill + radius + 0.35,
          a,
          "#a9886a",
          glazing,
          0.072,
        );
        beam(
          at(a, sill, shell - 0.15),
          at(a, spring + radius * 0.9, shell - 0.15),
          0.075,
          trim,
        );
        for (let k = 0; k < 12; k++) {
          const t = a - half + (k * gap) / 12,
            u = t + gap / 12;
          beam(
            at(t, top(t), shell + 0.028),
            at(u, top(u), shell + 0.028),
            framing,
            trim,
          );
        }
      } else {
        add(
          rim,
          "#c29873",
          at(a, winCenter, shell + 0.011),
          [shell * half, radius, radius],
          a,
        );
        add(
          disk,
          glazing,
          at(a, winCenter, shell - 0.24),
          [shell * half * 0.88, radius * 0.9, 1],
          a,
        );
      }
      const b = a + interval / 2;
      const [px, , pz] = at(b, base);
      cylinder(
        px,
        base + height * 0.49,
        pz,
        central ? 0.13 : 0.16,
        height * 0.86,
        cream,
        8,
      );
    }
    tris(surface, cream, "limewash");
    tris(reveal, trim);
    tris(panes, glazing);
    for (const [y, dr, w, color] of [
      [base - 0.29, 0.16, 0.39, brick],
      [base + 0.18, 0.26, 0.31, trim],
      [base + 0.49, 0.16, 0.2, cream],
      [base + height - 0.54, 0.22, 0.22, brick],
      [base + height - 0.26, 0.37, 0.25, cream],
      [base + height, 0.5, 0.28, trim],
      [base + height + 0.24, 0.36, 0.23, cream],
    ])
      cylinder(x, y, z, r + dr, w, color, 64);
  }

  function high({ x, largest }) {
    const z = cathedralCenter;
    const r = largest ? 7.5 : 6.65;
    const floor = largest ? 29.76 : 27.92;
    const height = largest ? 7.8 : 5.7;
    const foot = r * 1.11;
    cylinder(x, (floor + 21.9) / 2, z, foot, floor - 21.9, brick, 40);
    cylinder(x, floor - 1.1, z, foot + 0.18, 0.46, trim, 48);
    cylinder(x, floor - 0.34, z, foot + 0.28, 0.36, brick, 48);
    drum(x, floor, r, height, largest);
    const y = floor + height + 0.3;
    const rise = largest ? 9.55 : 9.3;
    turning(x, y, r, rise, ceramic, "majolica");
    meridians(x, y, r, rise, largest ? 12 : 8, largest ? 0.034 : 0.043);
    for (let i = 0; i < (largest ? 12 : 8); i++) {
      const a = (i * tau) / (largest ? 12 : 8);
      cylinder(
        x + (r + 0.23) * Math.sin(a),
        y + 0.19,
        z + (r + 0.23) * Math.cos(a),
        0.15,
        0.52,
        cream,
        8,
        0.15,
      );
    }
    light(x, y + rise - 0.08, largest ? 1.25 : 1.1);
  }

  function low({ x, glazed }) {
    const base = 23.35;
    const height = glazed ? 6.6 : 6.25;
    const half = cathedralBay / 2;
    const sections = 32,
      layers = 14;
    const patch = [];
    function at(i, j) {
      const a = (i * tau) / sections;
      const b = (j * Math.PI) / (2 * layers);
      const square =
        half / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      const r = Math.cos(b) * (half + (square - half) * Math.cos(b) ** 5);
      return [
        x + r * Math.sin(a),
        base + height * Math.sin(b),
        cathedralCenter + r * Math.cos(a),
      ];
    }
    for (let i = 0; i < sections; i++)
      for (let j = 0; j < layers; j++) {
        const A = at(i, j),
          B = at(i + 1, j),
          C = at(i + 1, j + 1),
          D = at(i, j + 1);
        patch.push(A, B, C, A, C, D);
      }
    tris(patch, glazed ? "#bccfda" : clay, glazed ? "majolica" : "vault-brick");
    light(x, base + height - 0.05, 0.98);
  }

  return () => {
    for (const dome of cathedralDomes) {
      if (dome.high) high(dome);
      else low(dome);
    }
  };
}
