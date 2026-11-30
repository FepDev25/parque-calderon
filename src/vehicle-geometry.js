import * as T from "three";
import {
  mergeGeometries,
  mergeVertices,
} from "three/addons/utils/BufferGeometryUtils.js";
import { fleet } from "./fleet.js";

// Each deck station stores longitudinal position, height and half-width.
// The cabin stations are the foot and head of the rear and front glass.
const styles = {
  hatch: {
    deck: [
      [-1, 0.63, 0.76],
      [-0.93, 0.84, 0.94],
      [-0.64, 0.87, 0.99],
      [0.37, 0.86, 0.98],
      [0.8, 0.77, 0.96],
      [0.96, 0.71, 0.86],
      [1, 0.65, 0.75],
    ],
    cabin: [-0.91, -0.7, 0.05, 0.49],
    lights: [0.27, 0.15, 0.12],
    rear: "upright",
  },
  sedan: {
    deck: [
      [-1, 0.66, 0.83],
      [-0.96, 0.83, 0.94],
      [-0.76, 0.9, 0.98],
      [-0.38, 0.92, 0.99],
      [0.45, 0.9, 0.98],
      [0.81, 0.82, 0.94],
      [0.97, 0.76, 0.87],
      [1, 0.67, 0.76],
    ],
    cabin: [-0.57, -0.25, 0.19, 0.57],
    lights: [0.32, 0.09, 0.15],
    rear: "narrow",
  },
  crossover: {
    deck: [
      [-1, 0.7, 0.83],
      [-0.95, 0.93, 0.95],
      [-0.62, 0.99, 1],
      [0.35, 0.98, 1],
      [0.72, 0.93, 0.98],
      [0.96, 0.84, 0.91],
      [1, 0.74, 0.82],
    ],
    cabin: [-0.89, -0.66, 0.16, 0.55],
    lights: [0.34, 0.055, 0.187],
    rear: "split",
    cladding: true,
    rails: true,
  },
  suv: {
    deck: [
      [-1, 0.76, 0.84],
      [-0.95, 1, 0.96],
      [-0.63, 1.04, 1],
      [0.32, 1.04, 1],
      [0.76, 1.01, 0.98],
      [0.97, 0.9, 0.93],
      [1, 0.81, 0.84],
    ],
    cabin: [-0.92, -0.73, 0.18, 0.52],
    lights: [0.37, 0.072, 0.225],
    rear: "bar",
    cladding: true,
    rails: true,
  },
  pickup: {
    deck: [
      [-1, 0.74, 0.9],
      [-0.96, 0.84, 0.96],
      [-0.7, 0.85, 1],
      [-0.22, 0.86, 0.99],
      [-0.18, 1.05, 0.98],
      [0.35, 1.11, 1],
      [0.81, 1.08, 0.97],
      [0.96, 0.99, 0.94],
      [1, 0.87, 0.85],
    ],
    cabin: [-0.215, -0.16, 0.19, 0.51],
    lights: [0.315, 0.127, 0.23],
    rear: "upright",
    cladding: true,
    bed: true,
  },
  van: {
    deck: [
      [-1, 0.73, 0.91],
      [-0.95, 0.95, 0.98],
      [-0.64, 0.98, 1],
      [0.48, 0.99, 1],
      [0.73, 0.96, 0.98],
      [0.95, 0.87, 0.92],
      [1, 0.76, 0.83],
    ],
    cabin: [-0.96, -0.88, 0.35, 0.77],
    lights: [0.29, 0.12, 0.165],
    rear: "upright",
    cargo: true,
  },
};

function shape(points) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(points.flat(), 3),
  );
  geometry.computeVertexNormals();
  return geometry;
}

function smoothShape(points) {
  const flat = shape(points);
  flat.deleteAttribute("normal");
  const smooth = mergeVertices(flat, 0.000005);
  flat.dispose();
  smooth.computeVertexNormals();
  return smooth;
}

export function coloredParts(parts) {
  const pieces = parts.map(([original, pigment, x = 0, y = 0, z = 0]) => {
    const geometry = original.index ? original.toNonIndexed() : original;
    if (geometry !== original) original.dispose();
    geometry.deleteAttribute("uv");
    geometry.translate(x, y, z);
    const color = new T.Color(pigment);
    const values = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < values.length; i += 3) color.toArray(values, i);
    geometry.setAttribute("color", new T.BufferAttribute(values, 3));
    return geometry;
  });
  return joined(pieces);
}

function joined(pieces) {
  for (const geometry of pieces) geometry.deleteAttribute("uv");
  const mesh = mergeGeometries(pieces);
  for (const geometry of pieces) geometry.dispose();
  return mesh;
}

function quad(points, a, b, c, d, reverse = false) {
  points.push(...(reverse ? [a, c, b, a, d, c] : [a, b, c, a, c, d]));
}

const blend = (a, b, t) => a.map((v, i) => T.MathUtils.lerp(v, b[i], t));
const box = (w, h, d) => new T.BoxGeometry(w, h, d);
const tube = (r, h, sides) =>
  new T.CylinderGeometry(r, r, h, sides).rotateZ(Math.PI / 2);
const ball = (x, y, z) => new T.SphereGeometry(1, 10, 7).scale(x, y, z);

function wheelCut(z, centers, radius, sill) {
  let floor = sill;
  for (const center of centers) {
    const delta = Math.abs(z - center);
    if (delta < radius + 0.045)
      floor = Math.max(
        floor,
        radius + Math.sqrt((radius + 0.045) ** 2 - delta ** 2),
      );
  }
  return floor;
}

export function vehicleGeometry(model) {
  const style = styles[model];
  const { width, length, height, tire, wheelbase } = fleet[model];
  const half = width / 2,
    end = length / 2;
  const centers = [-wheelbase / 2, wheelbase / 2];
  const sill = style.cladding ? 0.31 : 0.235;
  const paint = [],
    trim = [],
    brake = [];
  function deck(z) {
    const p = z / end;
    const i = Math.max(
      1,
      style.deck.findIndex(([at]) => at >= p),
    );
    const [a, h, w] = style.deck[i - 1],
      [b, j, v] = style.deck[i];
    const t = T.MathUtils.clamp((p - a) / (b - a), 0, 1);
    return [T.MathUtils.lerp(h, j, t), half * T.MathUtils.lerp(w, v, t)];
  }

  const stations = [
    ...new Set([
      ...Array.from({ length: 45 }, (_, i) => end * (i / 22 - 1)),
      ...style.deck.map(([p]) => p * end),
      ...centers.flatMap((z) =>
        Array.from(
          { length: 13 },
          (_, i) => z + (tire + 0.045) * Math.cos((Math.PI * i) / 12),
        ),
      ),
    ]),
  ].sort((a, b) => a - b);
  const outline = stations.map((z) => {
    const [top, w] = deck(z);
    const floor = wheelCut(z, centers, tire, sill);
    const mid = Math.max(floor + 0.023, top - 0.11);
    return [
      [-w * 0.955, floor, z],
      [-w, mid, z],
      [-w * 0.967, top - 0.037, z],
      [-w * 0.78, top, z],
      [0, top + 0.025, z],
      [w * 0.78, top, z],
      [w * 0.967, top - 0.037, z],
      [w, mid, z],
      [w * 0.955, floor, z],
    ];
  });
  const body = [],
    liners = [];
  for (let i = 1; i < outline.length; i++) {
    const a = outline[i - 1],
      b = outline[i];
    for (let c = 1; c < a.length; c++)
      quad(body, a[c - 1], b[c - 1], b[c], a[c]);
    for (const c of [0, 8]) {
      const inset = ([x, y, z]) => [
        x * 0.68,
        Math.min(y - 0.045, sill - 0.02),
        z,
      ];
      quad(liners, a[c], inset(a[c]), inset(b[c]), b[c], c === 8);
    }
  }
  for (const [ring, sign] of [
    [outline[0], -1],
    [outline.at(-1), 1],
  ]) {
    const center = [0, (ring[0][1] + ring[4][1]) / 2, ring[0][2]];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        b = ring[(i + 1) % ring.length];
      body.push(center, sign > 0 ? b : a, sign > 0 ? a : b);
    }
  }
  const smooth = smoothShape(body);
  paint.push(smooth.toNonIndexed());
  smooth.dispose();
  trim.push([shape(liners), "#242625"]);

  const [back, rearRoof, frontRoof, front] = style.cabin.map((p) => end * p);
  const roofHalf = half * (style.cargo ? 0.87 : 0.77);
  const bottom = (z) => [deck(z)[1] * 0.951, deck(z)[0] - 0.054, z];
  const roof = (z) => [roofHalf, height - 0.055, z];
  const sideTop = (z) =>
    z < rearRoof
      ? blend(bottom(back), roof(rearRoof), (z - back) / (rearRoof - back))
      : z > frontRoof
        ? blend(
            roof(frontRoof),
            bottom(front),
            (z - frontRoof) / (front - frontRoof),
          )
        : roof(z);
  const side = (z, t, s) => {
    const point = blend(bottom(z), sideTop(z), t);
    point[0] *= s;
    return point;
  };
  const panels = [],
    panes = [];
  function strip(a, b, low, high, points) {
    for (const s of [-1, 1]) {
      const ends = [a, rearRoof, frontRoof, b]
        .filter((z) => z >= a && z <= b)
        .sort((x, y) => x - y);
      for (let i = 1; i < ends.length; i++) {
        const left = ends[i - 1],
          right = ends[i];
        if (right === left) continue;
        quad(
          points,
          side(left, low, s),
          side(left, high, s),
          side(right, high, s),
          side(right, low, s),
          s < 0,
        );
      }
    }
  }
  const pillar = T.MathUtils.lerp(back, front, style.bed ? 0.47 : 0.57);
  const tailPillar = style.cargo
    ? front - 0.99
    : T.MathUtils.lerp(back, front, 0.26);
  const black = [];
  strip(back, front, 0, 0.16, panels);
  strip(back, front, 0.91, 1, panels);
  for (const [a, b, tinted] of [
    [back, back + 0.09, false],
    [back + 0.09, tailPillar - 0.043, !style.cargo],
    [tailPillar - 0.043, tailPillar + 0.043, false],
    [
      tailPillar + 0.043,
      pillar - 0.039,
      !style.cargo || pillar > tailPillar + 0.1,
    ],
    [pillar - 0.039, pillar + 0.039, false],
    [pillar + 0.039, front - 0.105, true],
    [front - 0.105, front, false],
  ].filter(([a, b]) => b > a)) {
    if (tinted) {
      strip(a, b, 0.16, 0.91, panes);
    } else
      strip(
        a,
        b,
        0.16,
        0.91,
        a < back + 0.01 || b === front || style.cargo ? panels : black,
      );
  }
  const crown = [];
  const roofRise = (u) => 0.055 * (1 - u * u);
  const cap = (u, z) => [u * roofHalf, height - 0.055 + roofRise(u), z];
  for (let i = 0; i < 10; i++) {
    const left = i / 5 - 1,
      right = (i + 1) / 5 - 1;
    quad(
      crown,
      cap(left, rearRoof),
      cap(left, frontRoof),
      cap(right, frontRoof),
      cap(right, rearRoof),
    );
  }

  function screen(baseZ, topZ, isFront) {
    const lo = bottom(baseZ),
      hi = roof(topZ);
    function point(u, t) {
      const [w, y, z] = blend(lo, hi, t);
      const curve = Math.sin(t * Math.PI) * (1 - u * u);
      return [
        w * u,
        y + roofRise(u) * t,
        z + (isFront ? 0.045 : -0.03) * curve,
      ];
    }
    function panel(l, r, b, t, to) {
      const cuts = Math.max(1, Math.ceil((r - l) * 5));
      for (let i = 0; i < cuts; i++) {
        const a = T.MathUtils.lerp(l, r, i / cuts);
        const d = T.MathUtils.lerp(l, r, (i + 1) / cuts);
        quad(to, point(a, b), point(d, b), point(d, t), point(a, t), !isFront);
      }
    }
    if (style.cargo && !isFront) {
      panel(-1, 1, 0, 1, panels);
      const split = [];
      panel(-0.009, 0.009, 0.06, 0.94, split);
      trim.push([shape(split), "#666e65", 0, 0, -0.022]);
      return;
    }
    panel(-1, 1, 0, 0.12, panels);
    panel(-1, 1, 0.91, 1, panels);
    panel(-1, -0.89, 0.12, 0.91, panels);
    panel(0.89, 1, 0.12, 0.91, panels);
    for (const [lower, upper] of [
      [0.12, 0.38],
      [0.38, 0.64],
      [0.64, 0.91],
    ])
      panel(-0.89, 0.89, lower, upper, panes);
    if (isFront) {
      const wiper = [];
      for (const u of [-0.79, -0.12])
        quad(
          wiper,
          point(u, 0.146),
          point(u + 0.63, 0.156),
          point(u + 0.63, 0.182),
          point(u, 0.17),
        );
      const wiperShape = shape(wiper);
      wiperShape.translate(0, 0.005, 0.008);
      trim.push([wiperShape, "#24292a"]);
    }
  }
  screen(front, frontRoof, true);
  screen(back, rearRoof, false);
  paint.push(shape(panels), shape(crown));
  trim.push([shape(black), "#303634"]);
  const glass = smoothShape(panes);
  const positions = glass.attributes.position;
  const tint = new T.Color(),
    darkGlass = new T.Color("#3b5058"),
    skyGlass = new T.Color("#697f87");
  const colors = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    const reflection = T.MathUtils.smoothstep(
      positions.getY(i) / height,
      0.64,
      1,
    );
    tint
      .copy(darkGlass)
      .lerp(skyGlass, reflection)
      .toArray(colors, i * 3);
  }
  glass.setAttribute("color", new T.BufferAttribute(colors, 3));

  for (const s of [-1, 1]) {
    const details = [],
      seams = [];
    // Painted mirror pod, with a stalk and a silver rear-facing glass.
    const mirrorZ = front - 0.245;
    const mirrorY = deck(mirrorZ)[0] + 0.065;
    trim.push([
      box(0.16, 0.04, 0.054),
      "#333735",
      s * (half + 0.015),
      mirrorY,
      mirrorZ,
    ]);
    paint.push(
      ball(0.104, 0.052, 0.076)
        .toNonIndexed()
        .translate(s * (half + 0.087), mirrorY + 0.034, mirrorZ),
    );
    trim.push([
      ball(0.074, 0.03, 0.016),
      "#93a6a8",
      s * (half + 0.096),
      mirrorY + 0.034,
      mirrorZ - 0.06,
    ]);
    function sideLine(z, low, high, width = 0.012) {
      const x = s * (deck(z)[1] * 0.985 + 0.004);
      quad(
        seams,
        [x, low, z - width / 2],
        [x, high, z - width / 2],
        [x, high, z + width / 2],
        [x, low, z + width / 2],
        s < 0,
      );
    }
    const doors = style.cargo
      ? [0, front - 0.15]
      : [back + 0.21, pillar, front - 0.115];
    for (const z of doors) {
      const top = deck(z)[0];
      sideLine(
        z,
        Math.max(sill + 0.1, wheelCut(z, centers, tire, sill) + 0.055),
        top - 0.069,
        0.011,
      );
    }
    const handles = style.cargo
      ? [pillar + 0.07, front - 0.48]
      : [pillar - 0.18, back + 0.26];
    for (const z of handles) {
      const [top, w] = deck(z);
      trim.push(
        [box(0.031, 0.035, 0.127), "#323735", s * w * 1.003, top - 0.147, z],
        [box(0.038, 0.017, 0.111), "#bbbdb4", s * w * 1.007, top - 0.141, z],
      );
    }
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1],
        b = stations[i];
      const arch = (z, outset, lift) => {
        const [top, w] = deck(z);
        return [
          s * (w * outset + 0.007),
          Math.min(top - 0.125, wheelCut(z, centers, tire, sill) + lift),
          z,
        ];
      };
      const inArch = centers.some(
        (center) => Math.abs(center - (a + b) / 2) < tire + 0.061,
      );
      if (style.cladding || inArch)
        quad(
          details,
          arch(a, 0.957, -0.004),
          arch(a, 0.978, style.cladding ? 0.055 : 0.023),
          arch(b, 0.978, style.cladding ? 0.055 : 0.023),
          arch(b, 0.957, -0.004),
          s < 0,
        );
    }
    if (style.rails) {
      trim.push([
        box(0.044, 0.055, frontRoof - rearRoof - 0.08),
        "#343a39",
        s * roofHalf * 0.88,
        height + 0.005,
        (frontRoof + rearRoof) / 2,
      ]);
      for (const z of [rearRoof + 0.12, frontRoof - 0.12])
        trim.push([
          box(0.064, 0.063, 0.15),
          "#434a47",
          s * roofHalf * 0.88,
          height - 0.018,
          z,
        ]);
    }
    if (style.bed) {
      const railLength = back + end - 0.19;
      const railZ = (back - end) / 2;
      paint.push(
        box(0.151, 0.19, railLength)
          .toNonIndexed()
          .translate(s * half * 0.855, 0.934, railZ),
      );
      trim.push(
        [
          box(0.154, 0.027, railLength + 0.009),
          "#383b38",
          s * half * 0.855,
          1.04,
          railZ,
        ],
        [box(0.17, 0.045, 1.68), "#3b403c", s * half * 0.978, 0.36, 0.04],
      );
    }
    trim.push(
      [shape(seams), "#454943"],
      [shape(details), style.cladding ? "#393d38" : "#484b47"],
    );
  }

  if (style.bed) {
    const bedZ = (back - end) / 2;
    paint.push(
      box(width * 0.93, 0.174, 0.106)
        .toNonIndexed()
        .translate(0, 0.932, -end + 0.095),
    );
    trim.push([
      box(width * 0.72, 0.022, back + end - 0.255),
      "#343735",
      0,
      0.88,
      bedZ,
    ]);
    for (let i = -6; i <= 6; i++) {
      trim.push([
        box(0.027, 0.014, back + end - 0.29),
        "#414541",
        i * 0.096,
        0.897,
        bedZ,
      ]);
    }
  }

  const [lampWidth, lampHeight, grilleHeight] = style.lights;
  const [frontY, fw] = deck(end);
  const [backY, bw] = deck(-end);
  function lens(x, y, z, w, h, depth, pigment) {
    const corners = [
      [x - w * 0.5, y - h * 0.36, z],
      [x + w * 0.49, y - h * 0.48, z],
      [x + w * 0.48, y + h * 0.34, z - depth],
      [x - w * 0.5, y + h * 0.49, z - depth],
    ];
    const points = [];
    quad(points, ...corners, z < 0);
    return [shape(points), pigment];
  }
  trim.push(
    [
      box(fw * 1.48, grilleHeight, 0.042),
      "#252b2a",
      0,
      frontY - 0.218,
      end + 0.006,
    ],
    [box(fw * 1.03, 0.076, 0.039), "#353b38", 0, frontY - 0.343, end - 0.025],
    [box(bw * 1.49, 0.068, 0.033), "#4c504a", 0, backY - 0.326, -end - 0.008],
    [box(0.304, 0.091, 0.024), "#dbdbd0", 0, frontY - 0.319, end + 0.03],
    [box(0.304, 0.091, 0.024), "#dadad2", 0, backY - 0.237, -end - 0.032],
  );
  for (let j = 0; j < (style.bed ? 4 : 3); j++)
    trim.push([
      box(fw * (1.3 - j * 0.055), 0.009, 0.014),
      j === 0 ? "#a3ada8" : "#535c57",
      0,
      frontY - 0.21 + grilleHeight * (0.32 - j * 0.24),
      end + 0.033,
    ]);
  for (const s of [-1, 1]) {
    trim.push(
      lens(
        s * fw * 0.744,
        frontY - 0.104,
        end + 0.014,
        lampWidth * 1.1,
        lampHeight * 1.19,
        0.017,
        "#465451",
      ),
    );
    trim.push(
      lens(
        s * fw * 0.744,
        frontY - 0.104,
        end + 0.017,
        lampWidth,
        lampHeight,
        0.014,
        "#dedfd1",
      ),
    );
    trim.push(
      lens(
        s * fw * 0.744,
        frontY - 0.082,
        end + 0.021,
        lampWidth * 0.78,
        0.018,
        0.012,
        "#fff7d6",
      ),
    );
    const fogHeight = model === "hatch" ? 0.11 : 0.047;
    trim.push(
      [
        box(model === "hatch" ? 0.055 : 0.096, fogHeight, 0.026),
        "#37423e",
        s * fw * 0.864,
        frontY - 0.266,
        end + 0.008,
      ],
      [
        box(0.05, 0.018, 0.015),
        "#c2a271",
        s * fw * 0.865,
        frontY - 0.267,
        end + 0.023,
      ],
    );
    const w = style.rear === "upright" ? 0.113 : 0.25;
    const h = style.rear === "upright" ? 0.19 : 0.088;
    trim.push(
      lens(
        s * (bw * 0.83),
        backY - 0.089,
        -end - 0.016,
        w,
        h,
        -0.012,
        "#652b30",
      ),
    );
    brake.push(
      lens(
        s * (bw * 0.83),
        backY - 0.063,
        -end - 0.024,
        w * 0.8,
        h * 0.32,
        -0.01,
        "#ffffff",
      ),
    );
    trim.push([
      box(w * 0.66, 0.021, 0.017),
      "#d5c4ac",
      s * bw * 0.83,
      backY - 0.121,
      -end - 0.02,
    ]);
  }
  if (style.rear === "bar")
    brake.push([
      box(bw * 1.52, 0.021, 0.016),
      "#ffffff",
      0,
      backY - 0.073,
      -end - 0.017,
    ]);
  if (style.rear === "split") {
    trim.push([
      box(bw * 1.47, 0.094, 0.033),
      "#333936",
      0,
      backY - 0.323,
      -end - 0.019,
    ]);
    for (const side of [-1, 1])
      trim.push([
        box(0.111, 0.043, 0.021),
        "#9e4140",
        side * bw * 0.86,
        backY - 0.274,
        -end - 0.023,
      ]);
  }
  if (style.cargo)
    trim.push(
      [box(0.013, 0.31, 0.012), "#343a36", 0, backY - 0.195, -end - 0.017],
      [box(0.088, 0.024, 0.024), "#777e74", 0.084, backY - 0.184, -end - 0.027],
    );

  return {
    body: joined(paint),
    trim: coloredParts(trim),
    glass,
    brake: coloredParts(brake),
  };
}

export function vehicleWheel() {
  const tire = new T.LatheGeometry(
    [
      [0.54, -0.248],
      [0.76, -0.282],
      [0.94, -0.242],
      [0.998, -0.15],
      [1, 0.14],
      [0.966, 0.213],
      [0.865, 0.264],
      [0.6, 0.277],
      [0.54, 0.249],
    ].map(([x, y]) => new T.Vector2(x, y)),
    20,
  ).rotateZ(-Math.PI / 2);
  const parts = [
    [tire, "#2e302e"],
    [tube(0.628, 0.52, 18), "#777f78"],
    [tube(0.452, 0.54, 18), "#383c3a"],
  ];
  for (const side of [-1, 1]) {
    parts.push([tube(0.16, 0.022, 12), "#abad9f", side * 0.28, 0, 0]);
    for (let i = 0; i < 8; i++) {
      const spoke = box(0.028, 0.393, 0.085).translate(side * 0.271, 0.342, 0);
      spoke.rotateX((i * Math.PI) / 4);
      parts.push([spoke, "#c2c2b5"]);
    }
  }
  return coloredParts(parts);
}
