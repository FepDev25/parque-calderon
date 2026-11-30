import { streetProps } from "./street-props.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Coordinates are meters, with the sole on y=0 and the person facing +Z.
function ellipsoid(x, y, z, a, b, c, segments = 12) {
  return new T.SphereGeometry(1, segments, 8).scale(a, b, c).translate(x, y, z);
}
function colors(geometry, value) {
  const color = new T.Color(value);
  const count = geometry.getAttribute("position").count;
  const values = new Float32Array(count * 3);
  for (let i = 0; i < count; i++)
    values.set([color.r, color.g, color.b], i * 3);
  geometry.setAttribute("color", new T.BufferAttribute(values, 3));
  return geometry;
}
function merge(parts) {
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return geometry;
}
function rod(a, b, radius, tip = radius, sides = 8) {
  const from = new T.Vector3(...a);
  const to = new T.Vector3(...b);
  const axis = to.clone().sub(from);
  return new T.CylinderGeometry(tip, radius, axis.length(), sides)
    .applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        axis.normalize(),
      ),
    )
    .translate(...from.lerp(to, 0.5));
}

function shell(rings, sides, ripple, tint) {
  const positions = [],
    indices = [],
    color = [];
  for (let r = 0; r < rings.length; r++) {
    const [y, wide, deep, center = 0] = rings[r];
    for (let i = 0; i < sides; i++) {
      const a = (i * Math.PI * 2) / sides;
      const shape = ripple(a, r);
      positions.push(
        Math.cos(a) * wide * shape,
        y,
        center + Math.sin(a) * deep * shape,
      );
      const shade = tint(i, r, a);
      color.push(shade.r, shade.g, shade.b);
      if (r) {
        const low = (r - 1) * sides + i;
        const next = (r - 1) * sides + ((i + 1) % sides);
        indices.push(low, low + sides, next, next, low + sides, next + sides);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  geometry.computeVertexNormals();
  return geometry;
}
const plain = () => 1;
const shade = (value) => new T.Color(value);

function bodice(kind) {
  const jacket = kind === "jacket";
  const hoodie = kind === "hoodie";
  const fitted = kind === "blouse";
  const waist = fitted ? 0.147 : jacket ? 0.187 : 0.178;
  const chest = fitted ? 0.193 : hoodie ? 0.213 : 0.204;
  return shell(
    [
      [0.847, waist * 0.95, 0.104],
      [0.885, waist, 0.119],
      [0.973, waist, 0.109],
      [1.08, chest * 0.91, 0.115],
      [1.205, chest, 0.122, 0.007],
      [1.28, chest * 0.98, 0.102],
      [1.317, chest * 0.8, 0.083],
      [1.354, 0.077, 0.063],
      [1.359, 0.006, 0.009],
    ],
    24,
    (a, r) => 1 + Math.sin(a * 5) * (r === 1 || r === 3 ? 0.021 : 0.008),
    (i, r) => shade(r === 1 ? 0xe4e3df : i % 6 === 0 ? 0xf5f2ed : 0xffffff),
  );
}

function pollera(palette, long) {
  const hem = long ? 0.37 : 0.47;
  const width = long ? 0.335 : 0.308;
  const rings = [
    [hem, width, 0.236],
    [hem + 0.018, width, 0.238],
    [hem + 0.037, width * 0.993, 0.228],
    [hem + 0.057, width * 0.97, 0.221],
    [hem + 0.084, width * 0.953, 0.215],
    [hem + 0.111, width * 0.94, 0.209],
    [hem + 0.135, width * 0.92, 0.201],
    [hem + 0.165, width * 0.87, 0.195],
    [(hem + 0.85) / 2 + 0.075, width * 0.76, 0.168],
    [0.824, 0.179, 0.126],
    [0.869, 0.158, 0.109],
    [0.925, 0.149, 0.105],
  ];
  const [body, lining, stitching, leaf] = palette.map(shade);
  const standing = shell(
    rings,
    64,
    (a, r) => 1 + Math.cos(a * 16) * (r < 8 ? 0.039 : 0.012),
    (i, r) => {
      if (r <= 1) return lining;
      if (
        (r === 2 && i % 4 === 0) ||
        (r === 4 && i % 8 === 4) ||
        (r === 6 && i % 8 === 0)
      )
        return stitching;
      if (r === 5 && (i % 8 === 1 || i % 8 === 7)) return leaf;
      if (r === 10) return lining;
      return body.clone().multiplyScalar(i % 4 === 2 ? 0.76 : 1);
    },
  );
  const lap = standing.clone();
  const position = lap.attributes.position;
  const sides = 64;
  const { clamp, smoothstep } = T.MathUtils;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const z = position.getZ(i);
    const drop = clamp((0.869 - y) / (0.869 - hem), 0, 1);
    const front = smoothstep(
      Math.sin(((i % sides) / sides) * 2 * Math.PI),
      -0.35,
      0.64,
    );
    const overKnees = smoothstep(drop, 0.02, 0.6);
    const belowKnees = clamp((drop - 0.65) / 0.35, 0, 1);
    // Keep the waistband in place, bring the front over the lap and let
    // the hem hang in front of the knees. The back rests on the seat.
    position.setY(
      i,
      y + drop * (0.8 - hem) + front * (0.18 * overKnees - 0.33 * belowKnees),
    );
    position.setZ(i, z * (1 - 0.2 * drop) + drop * (0.065 + 0.295 * front));
  }
  lap.computeVertexNormals();
  standing.morphAttributes.position = [position];
  standing.morphAttributes.normal = [lap.attributes.normal];
  return standing;
}

function shawl(palette, offset) {
  const sides = 48;
  const positions = [],
    indices = [],
    color = [];
  const [base, edge, pattern] = palette.map(shade);
  const rings = [
    [0.211, 0.134, 1.16],
    [0.212, 0.14, 1.178],
    [0.216, 0.143, 1.2],
    [0.209, 0.137, 1.22],
    [0.205, 0.128, 1.245],
    [0.195, 0.117, 1.275],
    [0.171, 0.101, 1.302],
    [0.14, 0.086, 1.333],
  ];
  for (let r = 0; r < rings.length; r++) {
    const [wide, deep, y] = rings[r];
    for (let i = 0; i < sides; i++) {
      const a = (i * Math.PI * 2) / sides;
      const drape = Math.cos(a + offset) * 0.088 * (1 - r / (rings.length + 1));
      positions.push(wide * Math.cos(a), y + drape, 0.01 + deep * Math.sin(a));
      const diamond = Math.abs((i % 8) - 4) + Math.abs(r - 3) === 3;
      const tone = r <= 1 ? edge : diamond ? pattern : base;
      color.push(tone.r, tone.g, tone.b);
      if (r) {
        const j = (r - 1) * sides + i;
        const k = (r - 1) * sides + ((i + 1) % sides);
        indices.push(j, j + sides, k, k, j + sides, k + sides);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function hair(kind) {
  // The hemisphere supplies a complete open rim. Set the forehead, temples
  // and nape separately so a longer cut extends at the sides and back.
  const cap = new T.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const [forehead, temples, nape] = {
    short: [0.38, -0.1, -0.48],
    long: [0.38, -0.57, -0.92],
    braid: [0.4, -0.28, -0.75],
    bun: [0.39, -0.13, -0.51],
  }[kind];
  const p = cap.attributes.position;
  const uv = cap.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const angle = Math.PI - uv.getX(i) * Math.PI * 2;
    const front = Math.sin(angle);
    const brow = T.MathUtils.smoothstep(front, 0.06, 0.85);
    const back = T.MathUtils.smoothstep(-front, 0, 1);
    const part = Math.cos(angle) * 0.046 * brow;
    const edge =
      temples + (forehead - temples) * brow + (nape - temples) * back + part;
    const y = T.MathUtils.lerp(edge, 1, uv.getY(i));
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const wave = 1 + 0.019 * Math.sin(angle * 9);
    p.setXYZ(
      i,
      Math.cos(angle) * r * 0.107 * wave,
      1.557 + 0.142 * y,
      (kind === "short" ? 0 : 0.008 * y) + Math.sin(angle) * r * 0.108 * wave,
    );
  }
  cap.computeVertexNormals();
  if (kind === "braid") {
    const braids = [-1, 1].flatMap((side) => [
      ellipsoid(side * 0.066, 1.459, -0.073, 0.029, 0.066, 0.032),
      ellipsoid(side * 0.089, 1.383, -0.059, 0.023, 0.063, 0.028),
      ellipsoid(side * 0.101, 1.325, -0.041, 0.019, 0.036, 0.022),
    ]);
    return merge([cap, ...braids]);
  }
  if (kind === "bun")
    return merge([cap, ellipsoid(0, 1.525, -0.118, 0.068, 0.06, 0.058)]);
  return cap;
}

function head() {
  const face = ellipsoid(0, 1.541, 0, 0.099, 0.132, 0.095, 18);
  const p = face.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      z = p.getZ(i);
    const jaw = T.MathUtils.smoothstep(y, 1.405, 1.525);
    p.setX(i, p.getX(i) * (0.74 + jaw * 0.26));
    if (z > 0) p.setZ(i, z + (1 - jaw) * z * 0.08);
  }
  face.computeVertexNormals();
  return merge([
    face,
    ellipsoid(0, 1.528, 0.09, 0.019, 0.032, 0.025),
    ellipsoid(0, 1.389, 0, 0.046, 0.064, 0.043),
    ellipsoid(-0.096, 1.528, 0.003, 0.015, 0.028, 0.015),
    ellipsoid(0.096, 1.528, 0.003, 0.015, 0.028, 0.015),
  ]);
}
function features(glasses) {
  const parts = [];
  for (const sign of [-1, 1]) {
    parts.push(
      colors(
        ellipsoid(sign * 0.039, 1.556, 0.089, 0.012, 0.005, 0.004),
        0x322821,
      ),
    );
    parts.push(
      colors(
        rod([sign * 0.027, 1.574, 0.091], [sign * 0.057, 1.572, 0.082], 0.0031),
        0x4b3028,
      ),
    );
    if (glasses)
      parts.push(
        colors(
          new T.TorusGeometry(0.023, 0.0034, 5, 14)
            .scale(1.08, 0.72, 1)
            .translate(sign * 0.035, 1.554, 0.101),
          0x3d3733,
        ),
      );
  }
  if (glasses)
    parts.push(
      colors(
        rod([-0.012, 1.554, 0.102], [0.012, 1.554, 0.102], 0.0034),
        0x3d3733,
      ),
    );
  parts.push(colors(ellipsoid(0, 1.476, 0.078, 0.018, 0.004, 0.005), 0x8b5145));
  return merge(parts);
}

function strawHat() {
  const curve = [
    [1.614, 0.204],
    [1.626, 0.212],
    [1.637, 0.194],
    [1.64, 0.116],
    [1.663, 0.109],
    [1.68, 0.109],
    [1.682, 0.107],
    [1.716, 0.096],
    [1.738, 0.081],
    [1.744, 0.003],
  ];
  return shell(
    curve.map(([y, r]) => [y, r, r * 0.88, 0.002]),
    40,
    plain,
    (i, r) =>
      shade(r === 4 || r === 5 ? 0x463932 : i % 5 === 0 ? 0xcaae7d : 0xe9d6ac),
  );
}
function collar() {
  return merge([
    rod([-0.075, 1.337, 0.051], [-0.02, 1.263, 0.116], 0.015, 0.009),
    rod([0.075, 1.337, 0.051], [0.02, 1.263, 0.116], 0.015, 0.009),
    ...[1.23, 1.174, 1.118, 1.062].map((y) =>
      ellipsoid(0, y, 0.122, 0.012, 0.01, 0.007),
    ),
  ]);
}
function hood() {
  return merge([
    ellipsoid(0, 1.305, -0.093, 0.141, 0.07, 0.081),
    ellipsoid(0, 1.253, -0.142, 0.115, 0.108, 0.061),
  ]);
}
function bag(paper = true) {
  const sack = new T.BoxGeometry(0.265, 0.331, 0.144, 4, 5, 2);
  const p = sack.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const fraction = p.getY(i) / 0.331 + 0.5;
    p.setX(i, p.getX(i) * (0.87 + fraction * 0.13));
    p.setZ(
      i,
      p.getZ(i) * (0.92 + 0.09 * Math.cos(p.getX(i) * 38) + fraction * 0.09),
    );
  }
  sack.translate(0, -0.254, 0);
  sack.computeVertexNormals();
  const part = [colors(sack, paper ? 0xe3be8d : 0x8a9b88)];
  for (const z of [-0.048, 0.048]) {
    const loop = new T.CatmullRomCurve3([
      new T.Vector3(-0.085, -0.107, z),
      new T.Vector3(-0.054, -0.021, z),
      new T.Vector3(0, 0.009, z * 0.45),
      new T.Vector3(0.054, -0.021, z),
      new T.Vector3(0.085, -0.107, z),
    ]);
    part.push(
      colors(
        new T.TubeGeometry(loop, 12, 0.0085, 6, false),
        paper ? 0x9c7654 : 0x526958,
      ),
    );
  }
  return merge(part);
}
function backpack() {
  return merge([
    colors(ellipsoid(0, 1.109, -0.172, 0.155, 0.21, 0.088), 0x426375),
    colors(ellipsoid(0, 1.043, -0.231, 0.123, 0.109, 0.034), 0x537785),
    ...[-1, 1].flatMap((s) => [
      colors(
        rod([s * 0.132, 1.308, -0.137], [s * 0.15, 1.326, 0.057], 0.018),
        0x425053,
      ),
      colors(
        rod([s * 0.15, 1.326, 0.057], [s * 0.143, 1.06, 0.096], 0.014),
        0x425053,
      ),
    ]),
  ]);
}
function tray() {
  return merge([
    colors(
      new T.CylinderGeometry(1, 0.985, 0.018, 32).scale(0.297, 1, 0.22),
      0xbda276,
    ),
    colors(
      new T.TorusGeometry(1, 0.047, 6, 36)
        .rotateX(Math.PI / 2)
        .scale(0.296, 0.26, 0.219)
        .translate(0, 0.018, 0),
      0xd9af65,
    ),
    colors(
      new T.CylinderGeometry(1, 1, 0.003, 32)
        .scale(0.279, 1, 0.207)
        .translate(0, 0.011, 0),
      0xaa443c,
    ),
  ]);
}
function espumilla(pink) {
  const wafer = colors(
    new T.CylinderGeometry(0.05, 0.009, 0.148, 10, 3).translate(0, -0.006, 0),
    0xca925d,
  );
  const filling = [];
  const tones = pink
    ? [0xf294aa, 0xf3a9bb, 0xf8c3c8]
    : [0xf3dabe, 0xffeddd, 0xfff1e2];
  for (let i = 0; i < 4; i++)
    filling.push(
      colors(
        ellipsoid(
          0.008 * Math.sin(i * 1.3),
          0.064 + i * 0.027,
          0,
          0.057 - i * 0.011,
          0.029 - i * 0.003,
          0.056 - i * 0.011,
        ),
        tones[i % tones.length],
      ),
    );
  for (let i = 0; i < 10; i++) {
    const angle = i * 2.4,
      r = i % 2 ? 0.035 : 0.048;
    const x = Math.cos(angle) * r,
      z = Math.sin(angle) * r;
    filling.push(
      colors(
        rod(
          [x, 0.094 + (i % 2) * 0.027, z],
          [x + 0.008, 0.098 + (i % 2) * 0.027, z + 0.004],
          0.0038,
        ),
        [0xe15b68, 0xecae38, 0x82a879][i % 3],
      ),
    );
  }
  return merge([wafer, ...filling]);
}
function bouquet() {
  const parts = [
    colors(
      new T.CylinderGeometry(0.123, 0.025, 0.235, 9, 1, true).translate(
        0,
        0.061,
        0,
      ),
      0xcba87e,
    ),
    colors(rod([0, -0.145, 0], [0, 0.12, 0], 0.018), 0x58734f),
    colors(
      new T.TorusGeometry(0.041, 0.007, 5, 12).rotateX(Math.PI / 2),
      0x943f50,
    ),
  ];
  const hues = [0xd05d75, 0xbe4054, 0xf3d798, 0xefb2b7, 0xe9dbc7];
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.399;
    const radius = i ? 0.041 + (i % 3) * 0.035 : 0;
    const x = radius * Math.cos(angle),
      z = radius * Math.sin(angle);
    const y = 0.186 + (1 - radius / 0.12) * 0.072 + (i % 2) * 0.02;
    parts.push(colors(rod([0, -0.1, 0], [x, y, z], 0.008, 0.004), 0x5b7955));
    parts.push(
      colors(ellipsoid(x, y, z, 0.037, 0.02, 0.035, 8), hues[i % hues.length]),
    );
    parts.push(
      colors(
        ellipsoid(x, y + 0.015, z, 0.021, 0.015, 0.022, 8),
        hues[(i + 2) % hues.length],
      ),
    );
    if (i % 2)
      parts.push(
        colors(
          ellipsoid(x * 1.1, 0.151, z * 1.15, 0.055, 0.017, 0.042, 7),
          0x658257,
        ),
      );
  }
  return merge(parts);
}

function flowerPail() {
  const parts = [
    colors(
      new T.CylinderGeometry(0.145, 0.104, 0.268, 12, 1, true).translate(
        0,
        -0.245,
        0,
      ),
      0x637e79,
    ),
    colors(
      new T.TorusGeometry(0.141, 0.009, 5, 15)
        .rotateX(Math.PI / 2)
        .translate(0, -0.11, 0),
      0x859793,
    ),
    colors(
      new T.TorusGeometry(0.137, 0.008, 5, 15, Math.PI)
        .scale(1, 0.83, 1)
        .translate(0, -0.109, 0),
      0x655749,
    ),
    colors(
      new T.CylinderGeometry(0.107, 0.104, 0.011, 12).translate(0, -0.374, 0),
      0x5c7770,
    ),
  ];
  for (let i = 0; i < 5; i++) {
    const a = i * 2.399,
      x = 0.086 * Math.cos(a),
      z = 0.086 * Math.sin(a);
    const y = -0.02 + (i % 3) * 0.032;
    parts.push(
      colors(rod([x * 0.6, -0.329, z * 0.6], [x, y, z], 0.007), 0x5d7751),
    );
    parts.push(
      colors(
        ellipsoid(x, y, z, 0.031, 0.021, 0.031, 7),
        i % 2 ? 0xd7697a : 0xdfc181,
      ),
    );
  }
  return merge(parts);
}

function apron() {
  const panel = new T.BoxGeometry(0.32, 0.375, 0.018).translate(
    0,
    0.966,
    0.121,
  );
  return merge([
    panel,
    rod([-0.08, 1.14, 0.128], [-0.075, 1.321, 0.077], 0.008),
    rod([0.08, 1.14, 0.128], [0.072, 1.317, 0.077], 0.008),
    new T.BoxGeometry(0.122, 0.092, 0.015).translate(0.047, 0.971, 0.138),
  ]);
}

export function pedestrianGeometry() {
  const seam = shell(
    [
      [-0.52, 0.24, 0.24],
      [-0.47, 0.44, 0.44],
      [0.36, 0.55, 0.55],
      [0.49, 0.44, 0.44],
      [0.53, 0.23, 0.23],
    ],
    10,
    plain,
    () => shade(0xffffff),
  );
  const shoe = ellipsoid(0, 0, 0.043, 0.071, 0.046, 0.125);
  return {
    ...streetProps({ ellipsoid, rod, colors, merge }),
    bouquet: bouquet(),
    pail: flowerPail(),
    apron: apron(),
    shirt: bodice("shirt"),
    blouse: bodice("blouse"),
    jacket: bodice("jacket"),
    hoodie: bodice("hoodie"),
    wine: pollera([0xa82d4c, 0x542130, 0xffcd9c, 0xaabb89], false),
    plum: pollera([0x634568, 0x3e284b, 0xf3acbe, 0x99adab], true),
    marigold: pollera([0xbb6e27, 0x733b27, 0xf8da8b, 0x7e9c86], true),
    teal: pollera([0x267673, 0x154442, 0xf1ca8b, 0xec9e8d], false),
    indigo: shawl([0x335879, 0xe4cb9e, 0xbbbfb0], 0.28),
    ember: shawl([0x8c524b, 0xe5bd8e, 0xd5b1a2], 2.65),
    cream: shawl([0xccaf89, 0x764944, 0xa27567], 0.7),
    head: head(),
    face: features(false),
    glasses: features(true),
    short: hair("short"),
    braid: hair("braid"),
    bun: hair("bun"),
    long: hair("long"),
    hat: strawHat(),
    collar: collar(),
    hood: hood(),
    bag: bag(),
    clothBag: bag(false),
    pack: backpack(),
    arm: seam,
    leg: seam.clone(),
    shoe,
    hand: ellipsoid(0, 0, 0, 0.041, 0.049, 0.035),
    pendant: ellipsoid(0, 0, 0, 0.012, 0.018, 0.009),
    cane: merge([
      colors(rod([0, -0.79, 0], [0, 0.015, 0], 0.013, 0.017), 0x674d39),
      colors(rod([0, 0.015, 0], [0, 0.021, 0.071], 0.016), 0x503728),
      colors(rod([0, -0.8, 0], [0, -0.756, 0], 0.016), 0x3b3733),
    ]),
    tray: tray(),
    pink: espumilla(true),
    vanilla: espumilla(false),
  };
}
