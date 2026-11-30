import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sidewalkHeight } from "./streets.js";

const tau = Math.PI * 2;
const mixPoint = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const separation = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const lawnLevel = 0.49;
const parkRailPanel = (() => {
  const parts = [];
  const addBar = (ax, ay, bx, by, thickness) => {
    const dx = bx - ax,
      dy = by - ay;
    const geo = new T.BoxGeometry(Math.hypot(dx, dy), thickness, 0.035);
    geo.rotateZ(Math.atan2(dy, dx));
    geo.translate((ax + bx) / 2, (ay + by) / 2, 0);
    parts.push(geo);
  };
  for (const h of [0.03, 0.23, 0.51]) addBar(-0.5, h, 0.5, h, 0.024);
  for (let i = 0; i < 4; i++) {
    const a = -0.5 + i * 0.25,
      b = a + 0.25;
    addBar(a, 0.23, b, 0.51, 0.028);
    addBar(a, 0.51, b, 0.23, 0.028);
    addBar(a, 0.03, a + 0.125, 0.23, 0.022);
    addBar(a + 0.125, 0.23, b, 0.03, 0.022);
  }
  const panels = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return panels;
})();

export function parkDetails({
  add,
  box,
  ball,
  beam,
  cylinder,
  poly,
  strip,
  tris,
  pick,
  rnd,
}) {
  const parkIron = "#334e46";
  const parkBrass = "#b69a64";
  const parkStone = "#8f8d7e";

  function roundedBed(points) {
    const shape = new T.Shape();
    shape.moveTo(...mixPoint(points.at(-1), points[0], 0.5));
    points.forEach((p, i) => {
      const previous = points[(i + points.length - 1) % points.length];
      const next = points[(i + 1) % points.length];
      shape.lineTo(...mixPoint(p, previous, 0.18));
      shape.quadraticCurveTo(...p, ...mixPoint(p, next, 0.18));
    });
    return shape.getPoints(3).map(({ x, y }) => [x, y]);
  }

  function loopStations(points, pitch) {
    const lengths = points.map((p, i) =>
      separation(p, points[(i + 1) % points.length]),
    );
    const length = lengths.reduce((sum, v) => sum + v, 0);
    const count = Math.max(3, Math.round(length / pitch));
    const stations = [];
    let edge = 0,
      walked = 0;
    for (let k = 0; k < count; k++) {
      const d = (k * length) / count;
      while (d > walked + lengths[edge]) walked += lengths[edge++];
      stations.push(
        mixPoint(
          points[edge],
          points[(edge + 1) % points.length],
          (d - walked) / lengths[edge],
        ),
      );
    }
    return stations;
  }

  function parkBorder(points, y, rail = true) {
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length];
      if (separation(a, b) < 0.035) continue;
      strip(a, b, 0.53, sidewalkHeight - 0.052, "#b79c82", "paving");
      strip(a, b, 0.23, y - 0.045, parkStone, "ashlar");
      strip(a, b, 0.2, y - 0.145, "#7b7b71");
    }
    if (!rail) return;
    const posts = loopStations(points, 1.82);
    for (let i = 0; i < posts.length; i++) {
      const [x, z] = posts[i],
        [bx, bz] = posts[(i + 1) % posts.length];
      add(
        parkRailPanel,
        parkIron,
        [(x + bx) / 2, y, (z + bz) / 2],
        [Math.hypot(bx - x, bz - z), 1, 1],
        -Math.atan2(bz - z, bx - x),
      );
      cylinder(x, y + 0.29, z, 0.052, 0.58, parkIron, 8, 0.83);
      ball(x, y + 0.615, z, 0.068, 0.067, 0.068, parkBrass, "plain", 1);
    }
  }

  function parkGarden({ id, points }) {
    const outline = roundedBed(points);
    poly(outline, lawnLevel - 0.022, "#74834b", "lawn");
    const rail = !id.startsWith("hemiciclo");
    parkBorder(outline, lawnLevel, rail);
    // Low clipped hedges frame the lawns. Gaps keep the planted interiors visible.
    const hedge = loopStations(outline, 0.78);
    const center = points.reduce(
      (p, q) => [p[0] + q[0] / points.length, p[1] + q[1] / points.length],
      [0, 0],
    );
    for (const [i, p] of hedge.entries()) {
      if ((i + id.length) % 31 >= 27) continue;
      const inward = mixPoint(
        p,
        center,
        Math.min(0.36, 0.62 / separation(p, center)),
      );
      ball(
        inward[0],
        lawnLevel + 0.23,
        inward[1],
        0.6,
        0.36,
        0.53,
        pick(["#637c31", "#748d37", "#6d8432"]),
        "leaf",
        1,
      );
    }
  }

  function parkBench(x, z, degrees) {
    const a = (degrees * Math.PI) / 180;
    const point = (u, y, d) => [
      x + u * Math.cos(a) + d * Math.sin(a),
      y,
      z - u * Math.sin(a) + d * Math.cos(a),
    ];
    const f = {
      line(u, y, d, v, yy, dd, size, color) {
        beam(point(u, y, d), point(v, yy, dd), size, color, true);
      },
      block(u, y, d, width, height, depth, color, kind) {
        box(...point(u, y, d), width, height, depth, color, a, kind, true);
      },
    };
    const timber = "#b98756";
    for (const u of [-0.83, 0.83]) {
      f.line(u, 0.29, 0.23, u, 0.66, 0.11, 0.095, parkIron);
      f.line(u, 0.29, -0.29, u, 0.72, -0.21, 0.095, parkIron);
      f.line(u, 0.7, -0.17, u, 1.14, -0.3, 0.086, parkIron);
      f.line(u, 0.84, 0.19, u, 1.0, -0.26, 0.065, parkIron);
      f.block(u, 0.31, -0.01, 0.15, 0.04, 0.64, parkIron);
    }
    for (let i = 0; i < 6; i++) {
      f.block(
        0,
        0.72 + i * 0.003,
        0.22 - i * 0.095,
        2.12,
        0.043,
        0.081,
        timber,
        "wood",
      );
      f.block(
        0,
        0.78 + i * 0.069,
        -0.22 - i * 0.019,
        2.12,
        0.056,
        0.041,
        timber,
        "wood",
      );
    }
  }

  function parkLantern(x, z, degrees, heads) {
    const a = (degrees * Math.PI) / 180;
    const ground = sidewalkHeight;
    cylinder(x, ground + 0.27, z, 0.15, 0.54, parkIron, 10, 0.83);
    cylinder(x, ground + 2.07, z, 0.069, 3.7, parkIron, 10, 0.72);
    cylinder(x, ground + 4.0, z, 0.11, 0.15, parkIron, 10);
    const arms =
      heads === 3 ? [a, a + tau / 3, a + (2 * tau) / 3] : [a, a + Math.PI];
    for (const dir of arms) {
      const dx = Math.cos(dir),
        dz = -Math.sin(dir);
      const end = [x + dx * 0.74, ground + 3.58, z + dz * 0.74];
      const middle = [x + dx * 0.47, ground + 3.39, z + dz * 0.47];
      beam([x, ground + 3.49, z], middle, 0.042, parkIron);
      beam(middle, end, 0.045, parkIron);
      cylinder(end[0], end[1] + 0.15, end[2], 0.128, 0.28, "#fcf0cb", 12, 1.74);
      cylinder(end[0], end[1] + 0.31, end[2], 0.245, 0.085, parkIron, 12, 0.67);
    }
  }

  function parkBin(x, z) {
    const y = sidewalkHeight;
    cylinder(x, y + 0.41, z, 0.245, 0.58, "#7b8580", 14, 1.01);
    cylinder(x, y + 0.721, z, 0.26, 0.062, parkIron, 14, 0.94);
    cylinder(x, y + 0.755, z, 0.198, 0.012, "#343c36", 14);
    for (const dx of [-0.265, 0.265]) {
      cylinder(x + dx, y + 0.38, z, 0.025, 0.76, parkIron, 8);
      box(x + dx, y + 0.026, z, 0.043, 0.05, 0.38, parkIron);
    }
  }

  function parkBroadTree(x, z, h, r, form) {
    const fan = form === "fan",
      bark = "#6f604c";
    const floor = lawnLevel - 0.035;
    cylinder(
      x,
      floor + h * 0.12,
      z,
      h * (fan ? 0.036 : 0.029),
      h * 0.24,
      bark,
      10,
      0.66,
    );
    const stemCount = fan ? 11 : 6;
    const tint = pick(["#4a6137", "#557241", "#526e38", "#5b7343"]);
    for (let i = 0; i < stemCount; i++) {
      const a = i * 2.39996,
        dx = Math.cos(a),
        dz = Math.sin(a);
      const dist = r * (0.38 + 0.41 * rnd());
      const top = h * (0.68 + rnd() * 0.16);
      const bend = [
        x + dx * dist * 0.42,
        floor + h * 0.49,
        z + dz * dist * 0.42,
      ];
      const tip = [x + dx * dist, floor + top, z + dz * dist];
      beam(
        [x + dx * 0.09, floor + h * 0.18, z + dz * 0.09],
        bend,
        h * (fan ? 0.019 : 0.024),
        bark,
      );
      beam(bend, tip, h * 0.015, bark);
      const crown = r * (0.29 + rnd() * 0.16);
      ball(...tip, crown, h * 0.16, crown, tint, "leaf", 2);
      for (let k = 0; k < 9; k++) {
        const b = i + k * 2.39996,
          reach = crown * (0.55 + rnd() * 0.36);
        const small = crown * (0.23 + rnd() * 0.25);
        const cluster = [
          tip[0] + Math.cos(b) * reach,
          tip[1] + (rnd() - 0.38) * h * 0.23,
          tip[2] + Math.sin(b) * reach,
        ];
        ball(
          ...cluster,
          small,
          small * 0.83,
          small,
          pick([tint, tint, "#637c48", "#4a6339"]),
          "leaf",
          1,
        );
        if (form === "bloom" && k % 2 === 0)
          ball(
            cluster[0],
            cluster[1] - small * 0.72,
            cluster[2],
            small * 0.34,
            small * 0.28,
            small * 0.37,
            "#c7a843",
            "leaf",
            0,
          );
      }
    }
  }

  function parkPlant(x, z, r, type, y = lawnLevel) {
    if (type === "rosette") {
      const blades = [];
      for (let i = 0; i < 13; i++) {
        const a = i * 2.39996,
          dx = Math.cos(a),
          dz = Math.sin(a);
        const reach = r * (0.43 + 0.56 * rnd());
        const mid = [x + dx * reach * 0.4, y + r * 0.57, z + dz * reach * 0.4];
        const tip = [
          x + dx * reach,
          y + r * (0.29 + rnd() * 0.73),
          z + dz * reach,
        ];
        for (const side of [-1, 1]) {
          const edge = [
            mid[0] + dz * r * side * 0.096,
            mid[1] - 0.092,
            mid[2] - dx * r * side * 0.096,
          ];
          blades.push([x, y, z], edge, mid, mid, edge, tip);
        }
      }
      tris(blades, "#779054", "leaf");
      return;
    }
    const gray = type === "silver";
    const colors = gray
      ? ["#7d905f", "#758672", "#8d9b7b"]
      : ["#5f792e", "#81953b", "#667d36"];
    for (let i = 0; i < 13; i++) {
      const a = i * 2.39996,
        d = r * Math.sqrt(i / 15);
      const px = x + Math.cos(a) * d,
        pz = z + Math.sin(a) * d;
      ball(
        px,
        y + 0.19 + rnd() * r * 0.18,
        pz,
        r * 0.29,
        r * 0.34,
        r * 0.29,
        pick(colors),
        "leaf",
        1,
      );
      if (type === "flowers" && i % 2 === 0)
        ball(
          px,
          y + r * 0.43,
          pz,
          0.12,
          0.105,
          0.115,
          pick(["#c69b36", "#bf703e", "#a45d73"]),
          "plain",
          0,
        );
    }
  }

  function parkGazebo(x, z) {
    const radius = 4.17,
      step = tau / 8;
    const rim = (a, r, h) => [x + Math.sin(a) * r, h, z + Math.cos(a) * r];
    cylinder(x, 0.57, z, 4.43, 0.6, "#a27667", 8);
    cylinder(x, 0.88, z, 4.28, 0.12, "#cfab91", 8);
    cylinder(x, 0.955, z, 4.13, 0.065, "#a9a299", 8);
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * step,
        b = a + step;
      const [px, , pz] = rim(a, radius * 0.945, 0);
      const [qx, , qz] = rim(b, radius * 0.945, 0);
      cylinder(px, 2.55, pz, 0.078, 3.29, parkIron, 10);
      for (const [h, w] of [
        [1.06, 0.14],
        [1.38, 0.11],
        [3.93, 0.11],
      ])
        cylinder(px, h, pz, w, 0.14, parkIron, 10, 0.81);
      const picket = (t, h) => [px + (qx - px) * t, h, pz + (qz - pz) * t];
      if (i !== 1 && i !== 5) {
        const half = Math.hypot(px - qx, pz - qz);
        add(
          parkRailPanel,
          parkIron,
          picket(0.5, 1.02),
          [half, 1.24, 1],
          -Math.atan2(qz - pz, qx - px),
        );
      } else {
        const direction = a + step / 2;
        for (let j = 0; j < 3; j++) {
          const [sx, sy, sz] = rim(direction, 4.15 + j * 0.22, 0.8 - j * 0.17);
          box(sx, sy, sz, 1.62, 0.2, 0.33, "#c99e83", direction);
        }
      }
      for (const u of [0, 1]) {
        let last = picket(u, 3.21);
        for (let k = 1; k <= 6; k++) {
          const t = k / 6;
          const p = picket(
            u + (0.5 - u) * t,
            3.21 + 0.91 * Math.sin((t * Math.PI) / 2),
          );
          beam(last, p, 0.06, parkIron);
          last = p;
        }
      }
    }
    cylinder(x, 4.23, z, 4.75, 0.1, "#273c37", 8);
    cylinder(x, 4.45, z, 4.75, 0.38, "#526a5d", 8, 1);
    cylinder(x, 4.68, z, 4.78, 0.09, "#819082", 8);
    for (const [y, r, h, taper, col] of [
      [4.92, 4.53, 0.39, 0.73, "#426056"],
      [5.18, 3.45, 0.14, 0.98, "#799085"],
      [5.42, 3.37, 0.36, 0.62, "#426056"],
      [5.64, 2.18, 0.1, 0.99, "#6d8276"],
      [5.87, 2.13, 0.37, 0.29, "#426056"],
    ])
      cylinder(x, y, z, r, h, col, 8, taper);
    cylinder(x, 6.11, z, 0.19, 0.23, parkIron, 10);
  }

  function parkFountain(x, z) {
    const outline = (r, h) =>
      Array.from({ length: 8 }, (_, i) => {
        const a = ((i + 0.5) * tau) / 8;
        return [x + Math.sin(a) * r, h, z + Math.cos(a) * r];
      });
    const border = outline(4.65, 0).map(([px, , pz]) => [px, pz]);
    poly(border, 0.43, "#666f43", "lawn");
    parkBorder(border, 0.46, false);
    // The octagonal basin has separate coping, wall faces and water.
    const rings = [
      outline(3.15, 0.46),
      outline(3.29, 0.89),
      outline(2.9, 0.89),
      outline(2.76, 0.52),
    ];
    for (let k = 0; k < rings.length - 1; k++)
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8,
          a = rings[k],
          b = rings[k + 1];
        tris(
          [a[i], a[j], b[j], a[i], b[j], b[i]],
          k === 2 ? "#527d83" : "#979184",
          k === 2 ? "majolica" : "ashlar",
        );
      }
    poly(
      outline(2.87, 0).map(([px, , pz]) => [px, pz]),
      0.68,
      "#548e97",
      "water",
    );
    cylinder(x, 0.91, z, 0.47, 0.48, "#797d77", 12, 0.64);
    cylinder(x, 1.22, z, 0.3, 0.17, "#949083", 12);
    cylinder(x, 1.34, z, 0.64, 0.1, "#7a827a", 16, 1.12);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      const jet = (t) => [
        x + Math.sin(a) * (1.98 - t * 0.44),
        0.69 + Math.sin(t * Math.PI) * 0.48,
        z + Math.cos(a) * (1.98 - t * 0.44),
      ];
      for (let j = 0; j < 7; j++)
        beam(jet(j / 7), jet((j + 1) / 7), 0.025, "#c5d8d1");
    }
    for (let i = 0; i < 11; i++) {
      const a = (i * tau) / 11;
      parkPlant(
        x + Math.sin(a) * 3.9,
        z + Math.cos(a) * 3.9,
        0.51,
        "rosette",
        0.43,
      );
    }
  }

  function parkSouthSeating([x, z], flagstaffs) {
    // Seating around the tree on the curved walk in the southwest garden.
    cylinder(x, 0.36, z, 1.23, 0.18, parkStone, 6);
    cylinder(x, 0.455, z, 1.12, 0.055, "#77874d", 6);
    parkBroadTree(x, z, 10.7, 2.6);
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      const px = x + Math.sin(a) * 1.17,
        pz = z + Math.cos(a) * 1.17;
      for (let j = 0; j < 4; j++)
        box(
          px + Math.sin(a) * j * 0.094,
          0.67,
          pz + Math.cos(a) * j * 0.094,
          1.16 + j * 0.085,
          0.065,
          0.08,
          "#9d764f",
          a,
          "wood",
        );
      for (const d of [-1, 1]) {
        const bx = px + d * 0.43 * Math.cos(a),
          bz = pz - d * 0.43 * Math.sin(a);
        box(bx, 0.47, bz, 0.076, 0.35, 0.44, parkIron, a);
        beam(
          [bx, 0.67, bz],
          [bx - Math.sin(a) * 0.24, 1.08, bz - Math.cos(a) * 0.24],
          0.063,
          parkIron,
        );
      }
      for (let k = 0; k < 4; k++)
        box(
          px - Math.sin(a) * (0.18 + k * 0.022),
          0.81 + k * 0.075,
          pz - Math.cos(a) * (0.18 + k * 0.022),
          1.14,
          0.057,
          0.043,
          "#9d764f",
          a,
          "wood",
        );
    }
    // Line of bare flagstaffs at the west side of the southern hemicycle.
    for (const [x, z] of flagstaffs) {
      cylinder(x, 0.38, z, 0.125, 0.2, parkIron, 8);
      cylinder(x, 2.95, z, 0.035, 5.3, parkIron, 8, 0.65);
    }
  }
  return {
    parkBorder,
    parkGarden,
    parkBench,
    parkLantern,
    parkBin,
    parkBroadTree,
    parkPlant,
    parkGazebo,
    parkFountain,
    parkSouthSeating,
  };
}
