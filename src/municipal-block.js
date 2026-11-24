// The north elevations follow Sucre. The mapped bank outline is drawn out
// over the public sidewalk, so the street-facing lines are interpreted from
// the rectified photograph and the 2023 and 2026 aerial views.
export const municipalWayIds = new Set([
  "567060344",
  "692006720",
  "1237912904",
  "467059627",
  "1339860783",
  "1159074383",
]);

const palaceSlope = 0.042;
const bankSlope = 0.032;
const corderoSlope = 0.057;
export const palaceFront = (x) => 117.75 + palaceSlope * (x - 9);
export const bankFront = (x) => 119.2 + bankSlope * (x - 65);
export const corderoFront = (z) => 96.85 + corderoSlope * (z - 120);

const marbleLimits = [9.05, 30.6];
const councilLimits = [30.6, 49.15];
const towerLimits = [49.15, 61.7];
const bankLimits = [65.65, 95.2];
const bankSide = [121.2, 134.01];
const wingLimits = [
  [12.5, 21.85, 135.65, 161.95, 16.85, true],
  [49.02, 63.62, 133.42, 161.95, 16.96, false],
];
const corderoLots = [
  [134.01, 148.4, 89.45, 11.9, true],
  [148.4, 164.32, 65.1, 12.6, false],
];
const corderoLotOutline = (z0, z1, west) => [
  [west, z0],
  [corderoFront(z0), z0],
  [corderoFront(z1), z1],
  [west, z1],
];
const bankOutline = [
  [bankLimits[0], bankFront(bankLimits[0])],
  [bankLimits[1], bankFront(bankLimits[1])],
  [corderoFront(bankSide[0]), bankSide[0]],
  [corderoFront(bankSide[1]), bankSide[1]],
  [89.3, bankSide[1]],
  [89.8, 147.8],
  [bankLimits[0], 147.8],
];
function palaceOutline([left, right], front, back) {
  const theta = Math.atan(palaceSlope);
  const point = (x, depth) => [
    x - Math.sin(theta) * depth,
    palaceFront(x) + Math.cos(theta) * depth,
  ];
  return [
    point(left, front),
    point(right, front),
    point(right, back),
    point(left, back),
  ];
}
export const municipalFootprints = [
  palaceOutline(marbleLimits, 0, 15.88),
  palaceOutline(councilLimits, 0.37, 12.85),
  palaceOutline(towerLimits, 0.51, 13.91),
  palaceOutline([61.7, 65.14], 0.375, 11.63),
  ...wingLimits.map(([x0, x1, z0, z1]) => [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ]),
  bankOutline,
  ...corderoLots.map(([z0, z1, west]) => corderoLotOutline(z0, z1, west)),
];

export function municipalFront(x) {
  return x < 65.4 ? palaceFront(x) : bankFront(x);
}

export function municipalTrees(curbs) {
  const segments = curbs.filter(
    ({ municipal, edge }) => municipal && edge.length === 2,
  );
  return [16.2, 24.3, 32.2, 40.6, 48.7, 57.2, 66.5, 75.1, 83.8, 91.4].flatMap(
    (x) => {
      const segment = segments.find(
        ({ edge: [a, b] }) =>
          x >= Math.min(a[0], b[0]) && x <= Math.max(a[0], b[0]),
      );
      if (!segment) return [];
      const [a, b] = segment.edge;
      const curb = a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
      const width = municipalFront(x) - curb;
      const z = curb + Math.min(1.94, width * 0.41);
      const spread = Math.min(2.38, (municipalFront(x) - z - 0.55) / 1.32);
      return [{ x, z, curb, spread }];
    },
  );
}

export function buildMunicipalBlock({ facade, box, cylinder, poly, tris }) {
  const plaster = "#dad5c4";
  const frame = "#c5bda8";
  const steel = "#839193";
  const glass = "#53615d";
  const door = "#694331";
  const marble = "#bb8e77";
  const lowerStone = "#a49982";
  const pinkConcrete = "#9d6552";

  function north(left, right, at = palaceFront, slope = palaceSlope) {
    const x = (left + right) / 2;
    return facade(x, at(x), Math.PI - Math.atan(slope));
  }
  function width(left, right, slope = palaceSlope) {
    return (right - left) * Math.hypot(1, slope);
  }
  function glassGrid(f, center, y, v, w, h, cols, rows, mullion = steel) {
    f.block(center, y, v, w, h, 0.11, glass);
    for (let i = 0; i <= cols; i++)
      f.block(
        center + w * (i / cols - 0.5),
        y,
        v + 0.085,
        0.075,
        h + 0.095,
        0.12,
        mullion,
      );
    for (let j = 0; j <= rows; j++)
      f.block(
        center,
        y + h * (j / rows - 0.5),
        v + 0.085,
        w,
        0.075,
        0.12,
        mullion,
      );
  }
  function doors(f, center, v, w, y = 2.2) {
    f.block(center, y, v, w + 0.26, 3.35, 0.18, "#a4957c");
    f.block(center, y, v + 0.09, w, 3.11, 0.18, door);
    for (const side of [-1, 1]) {
      for (const offset of [-0.87, 0, 0.87]) {
        f.block(
          center + side * w * 0.25,
          y + offset,
          v + 0.19,
          w * 0.39,
          0.63,
          0.07,
          "#957055",
        );
        f.block(
          center + side * w * 0.25,
          y + offset,
          v + 0.235,
          w * 0.32,
          0.48,
          0.035,
          "#734b35",
        );
      }
      f.block(
        center + side * 0.13,
        y - 0.01,
        v + 0.22,
        0.056,
        0.3,
        0.055,
        "#b1986b",
      );
    }
  }

  function palace() {
    // D: travertine-clad cantilever and six dark round supports around the L-shaped portal.
    const d = north(...marbleLimits),
      w = width(...marbleLimits);
    d.block(0, 8.49, -7.94, w, 8.26, 15.88, marble, "municipal-marble");
    d.block(0, 12.68, -7.94, w + 0.24, 0.24, 16.12, "#d4c7b0");
    d.block(0, 12.84, -7.94, w - 0.45, 0.11, 15.66, "#e1dbcc");
    for (const u of [-7.7, -2.5, 2.7, 7.85]) {
      d.block(u, 13.07, -4.12, 1.09, 0.43, 0.98, "#b6b2a3");
      d.block(u, 13.29, -4.12, 1.18, 0.09, 1.08, "#8c8c80");
    }
    d.block(0, 4.34, -7.92, w, 0.24, 15.84, "#e4dbcb");
    d.block(0, 0.14, -2.1, w - 0.12, 0.281, 4.2, "#b0a89a", "sidewalk");
    d.block(
      w / 2 - 1.74,
      0.14,
      -9.86,
      3.36,
      0.281,
      11.31,
      "#b0a89a",
      "sidewalk",
    );
    d.block(-0.4, 2.13, -9.17, w - 4.0, 3.82, 10.3, lowerStone, "portal-stone");
    const [westX, , westZ] = d.point(w / 2, 0, -7.94);
    const westYaw = (3 * Math.PI) / 2 - Math.atan(palaceSlope);
    const west = facade(westX, westZ, westYaw);
    glassGrid(west, 0.25, 11.18, 0.3, 11.4, 1.12, 9, 2);
    west.block(0.25, 10.5, 0.3, 11.6, 0.19, 0.35, frame);
    for (const [x, z] of [
      [9.78, 119.05],
      [15.42, 119.02],
      [21.15, 119.25],
      [26.63, 119.54],
      [9.75, 124.5],
      [9.75, 131.4],
    ]) {
      cylinder(x, 2.35, z, 0.52, 4.15, "#77796f", 16);
      cylinder(x, 0.32, z, 0.55, 0.22, "#72766b", 16);
    }
    d.block(w / 2 - 4.2, 10.7, 0.2, 4.15, 2.65, 0.39, "#35342e");
    d.block(w / 2 - 4.2, 10.7, 0.43, 3.92, 2.42, 0.095, "#292c2c");
    for (const u of [-6.9, -1.8, 4.2])
      glassGrid(d, u, 2.23, -3.96, 3.76, 2.38, 3, 2);
    glassGrid(west, 1.7, 2.15, -2.62, 6.1, 2.35, 4, 2);

    // C: glazed council level above a recessed, stepped row of timber doors.
    const c = north(...councilLimits),
      cw = width(...councilLimits);
    c.block(0, 8.44, -6.61, cw, 8.41, 12.48, plaster);
    c.block(0, 12.86, -6.2, cw + 0.46, 0.34, 13.42, frame);
    c.block(0, 13.04, -6.2, cw - 0.32, 0.09, 12.96, "#dadbcf");
    c.block(0, 13.2, 0.46, cw + 0.43, 0.25, 0.2, "#aaa08f");
    for (const u of [-5.9, 0.35, 6.2]) {
      c.block(u, 13.1, -8.02, 1.07, 0.46, 1.94, "#bdb9a9");
      c.block(u, 13.35, -8.02, 1.16, 0.1, 2.02, "#8e9183");
    }
    c.block(0, 10.84, -0.3, cw, 0.62, 0.38, "#a87660", "municipal-marble");
    c.block(0, 5.26, -0.25, cw, 0.66, 0.85, "#ac785f", "municipal-marble");
    glassGrid(c, 0, 8.02, -0.2, cw - 0.5, 5.18, 15, 6, "#b5b4a1");
    c.block(0, 2.6, -7.1, cw - 0.34, 4.02, 6.65, lowerStone, "portal-stone");
    for (const u of [-6.45, -2.1, 2.08, 6.1]) {
      c.block(u, 2.7, -0.85, 0.43, 4.45, 0.5, "#767a70", "portal-stone");
      doors(c, u + 0.85, -3.62, 2.35, 2.3);
      c.block(u + 1.19, 4.44, -1.33, 0.25, 0.28, 0.25, "#8d815d");
    }
    for (const [top, start, depth] of [
      [0.45, 0.92, 3.45],
      [0.6, 1.2, 3.19],
      [0.75, 1.48, 2.91],
    ]) {
      c.block(
        0,
        (0.28 + top) / 2,
        -start - depth / 2,
        cw - 0.52,
        top - 0.28,
        depth,
        "#a8a498",
        "ashlar",
      );
    }
    // B: set the glazing behind the projecting vertical sunshades on three faces.
    const b = north(...towerLimits),
      bw = width(...towerLimits);
    b.block(0, 15.0, -7.21, bw, 29.7, 13.4, frame);
    b.block(0, 29.88, -7.2, bw + 0.26, 0.27, 13.55, "#bcaf99");
    b.block(0, 30.01, -7.21, bw - 0.27, 0.08, 13.23, "#b0937d");
    for (const side of [-1, 1]) {
      b.block(side * (bw / 2 - 0.06), 30.23, -7.21, 0.21, 0.37, 13.48, frame);
      b.block(0, 30.23, -7.21 + side * 6.65, bw, 0.37, 0.21, frame);
    }
    function sunshades(f, w, v, top, first = 4.3) {
      const count = 6;
      for (let row = 0; row < 7; row++) {
        const y = first + 3.59 * row;
        const h = Math.min(2.75, top - y - 0.22);
        if (h < 1) continue;
        for (let k = 0; k < count; k++) {
          const u = w * ((k + 0.5) / count - 0.5);
          glassGrid(f, u, y + h / 2, v, w / count - 0.33, h, 2, 2, "#9b9b8f");
          f.block(
            u,
            y + 0.27,
            v + 0.08,
            w / count - 0.39,
            0.53,
            0.26,
            row % 2 ? "#b0866e" : "#a1745e",
            "portal-stone",
          );
        }
        f.block(0, y - 0.12, v + 0.31, w, 0.23, 0.62, frame);
      }
      for (let k = 0; k <= count; k++)
        f.block(
          w * (k / count - 0.5),
          (3.0 + top) / 2,
          v + 0.48,
          0.26,
          top - 2.52,
          1.19,
          "#c1b69f",
        );
    }
    sunshades(b, bw - 0.54, -0.5, 29.7);
    for (const sign of [-1, 1]) {
      const [x, , z] = b.point((sign * bw) / 2, 0, -7.21);
      const side = facade(
        x,
        z,
        Math.PI - Math.atan(palaceSlope) + (sign * Math.PI) / 2,
      );
      sunshades(side, 10.85, 0.035, 29.7, sign < 0 ? 12.95 : 12.8);
    }
    const rear = facade(
      55.45,
      palaceFront(55.45) + 13.85,
      -Math.atan(palaceSlope),
    );
    for (const y of [16.66, 20.25, 23.85, 27.45])
      glassGrid(rear, 0, y, 0.08, 11.54, 1.98, 6, 2);
    for (const u of [-3.9, -1.3, 1.3, 3.9])
      glassGrid(b, u, 2.21, -0.45, 1.66, 3.55, 2, 2);

    const link = north(61.7, 65.14);
    link.block(0, 6.55, -6.0, 3.45, 12.4, 11.25, "#c1b4a1");
    glassGrid(link, 0, 7.65, -0.35, 2.68, 6.9, 2, 7);
    glassGrid(link, 0, 2.25, -0.35, 2.48, 3.28, 2, 2);

    // A and E close the sides of the civic courtyard while leaving its center free.
    function wing(x0, x1, z0, z1, h, westSide) {
      const x = (x0 + x1) / 2,
        z = (z0 + z1) / 2,
        d = z1 - z0;
      box(x, (0.3 + h) / 2, z, x1 - x0, h - 0.3, d, plaster);
      box(x, h + 0.1, z, x1 - x0 + 0.29, 0.2, d + 0.39, "#9e9786");
      for (const side of [-1, 1]) {
        const f = facade(side > 0 ? x1 : x0, z, (side * Math.PI) / 2);
        for (let row = 0; row < 4; row++) {
          const y = 4.1 + 3.25 * row;
          f.block(
            0,
            y - 0.93,
            0.04,
            d - 0.25,
            0.34,
            0.32,
            westSide && side < 0 && row === 1 ? "#ad654a" : pinkConcrete,
          );
          for (let i = 0; i < 6; i++)
            glassGrid(
              f,
              d * ((i + 0.5) / 6 - 0.5),
              y,
              0.07,
              d / 6 - 0.52,
              1.32,
              3,
              2,
              "#aeafa3",
            );
        }
        for (let i = 0; i < 6; i++)
          glassGrid(
            f,
            d * ((i + 0.5) / 6 - 0.5),
            1.79,
            0.08,
            d / 6 - 0.66,
            2.57,
            3,
            2,
          );
      }
      const rear = facade(x, z1, 0);
      for (const y of [4.1, 7.35, 10.6, 13.85])
        glassGrid(rear, 0, y, 0.08, x1 - x0 - 1.15, 1.38, 6, 2);
    }
    for (const limits of wingLimits) wing(...limits);
    box(17.8, 17.2, 153.08, 8.57, 0.42, 13.45, "#887d6a", 0, "roof");
    box(56.1, 17.3, 149.45, 13.62, 0.54, 23.14, "#897d69", 0, "roof");
    box(58.6, 18.53, 155.7, 5.44, 2.06, 7.71, "#beaf96");
    box(58.6, 19.65, 155.7, 5.83, 0.26, 8.13, "#9a8f7c");

    // Civic hall with the shallow roof over tiers recorded in the 2023 survey.
    poly(
      [
        [21.85, 130],
        [49.02, 131.2],
        [49.02, 164.0],
        [21.85, 164.0],
      ],
      0.28,
      "#a89d8b",
      "paving",
    );
    for (let row = 0; row < 9; row++) {
      const h = 0.34 + row * 0.29;
      box(35.22, 0.28 + h / 2, 151.3 + row * 0.93, 21.4, h, 1.01, "#8c694e");
    }
    box(35.22, 3.05, 160.45, 21.4, 0.39, 2.33, "#876347");
    box(35.22, 4.23, 161.61, 20.26, 2.33, 0.38, "#937053");
    for (let i = 0; i <= 10; i++)
      box(35.42, 12.31, 138.2 + i * 2.42, 27.17, 0.125, 0.15, "#686e64");
    box(35.41, 12.45, 150.35, 26.77, 0.083, 24.32, "#b8c7be", 0, "canopy");

    // Independently roofed side walkway on Benigno Malo and the passage to the bank.
    for (const z of [136.5, 141.3, 146.1, 150.9, 155.7]) {
      cylinder(9.1, 1.95, z, 0.32, 3.34, "#aaaa9d", 12);
      box(10.93, 3.72, z, 4.05, 0.15, 0.155, "#4e5d59");
    }
    box(10.94, 3.82, 146.13, 4.11, 0.18, 20.64, "#6f7774");
    box(9.0, 0.43, 147.44, 0.48, 0.3, 19.62, "#a87f69");
    box(11.62, 0.54, 139.6, 1.48, 0.5, 3.44, "#9d6e55");
    box(11.62, 0.82, 139.6, 1.23, 0.14, 3.19, "#697451", 0, "leaf");
    box(64.65, 3.98, 140.2, 2.06, 0.12, 16.55, "#c7c8b9", 0, "canopy");
  }

  function bank() {
    const [left, right] = bankLimits;
    const front = north(left, right, bankFront, bankSlope);
    const w = width(left, right, bankSlope);
    const [east0, east1] = bankSide;
    const outline = bankOutline;
    const shell = "#e3dfd1";
    // This face is stone at street level and plaster with grouped steel windows above.
    function streetFace(f, w, count, sign) {
      f.block(0, 2.33, -1.24, w, 4.29, 2.56, "#b1987d", "portal-stone");
      f.block(0, 0.63, 0.08, w, 0.69, 0.21, "#96836e", "ashlar");
      f.block(0, 7.59, -1.26, w, 6.18, 2.55, shell);
      for (let i = 0; i < count; i++) {
        const bay = w / count;
        const u = w * ((i + 0.5) / count - 0.5);
        f.block(
          u,
          2.48,
          0.057,
          bay - 0.37,
          3.23,
          0.25,
          "#c5b197",
          "portal-stone",
        );
        glassGrid(f, u, 2.39, 0.207, bay - 0.72, 2.77, 2, 3, "#aeb3ad");
        f.block(u, 2.09, 0.283, bay - 0.77, 1.4, 0.035, "#778285");
        for (const y of [6.3, 8.91]) {
          f.block(u, y, 0.17, bay - 0.45, 2.31, 0.24, "#c2c3b6");
          glassGrid(f, u, y, 0.32, bay - 0.89, 1.9, 3, 3, "#d1d0c4");
        }
      }
      for (const y of [4.78, 7.6, 10.33])
        f.block(0, y, 0.16, w + 0.09, 0.22, 0.51, "#cdc9ba");
      if (sign) {
        f.block(1.1, 4.19, 0.289, 5.05, 0.64, 0.13, "#465851");
        f.block(2.88, 4.2, 0.374, 0.49, 0.43, 0.048, "#78a285");
      }
    }
    streetFace(front, w, 8, true);
    const east = facade(
      corderoFront((east0 + east1) / 2),
      (east0 + east1) / 2,
      Math.PI / 2 + Math.atan(corderoSlope),
    );
    streetFace(east, (east1 - east0) * Math.hypot(1, corderoSlope), 4, false);
    poly(outline, 10.7, "#a4a599");
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i],
        b = outline[(i + 1) % outline.length];
      const dx = b[0] - a[0],
        dz = b[1] - a[1];
      const length = Math.hypot(dx, dz),
        yaw = -Math.atan2(dz, dx);
      box(
        (a[0] + b[0]) / 2,
        10.91,
        (a[1] + b[1]) / 2,
        length,
        0.43,
        0.25,
        shell,
        yaw,
      );
      if (i === 0 || i === 2) continue;
      box(
        (a[0] + b[0]) / 2,
        5.45,
        (a[1] + b[1]) / 2,
        length,
        10.85,
        0.31,
        i === 1 ? "#bda58c" : "#c8c3b3",
        yaw,
      );
    }
    box(82.75, 11.11, 131.75, 9.7, 0.6, 6.92, "#b0b5ac");
    box(74.83, 11.62, 138.4, 4.43, 1.8, 4.9, "#c1bcad");
  }

  function corderoNeighbors() {
    // These two constructions are distinct from the bank. The nearer one
    // has a smooth, flat frame around a broad dark ribbon window.
    for (const [z0, z1, west, h, modern] of corderoLots) {
      const z = (z0 + z1) / 2,
        d = z1 - z0;
      const east = corderoFront(z);
      const f = facade(east, z, Math.PI / 2 + Math.atan(corderoSlope));
      const shell = modern ? "#e0ded4" : "#d4c7b0";
      const outline = corderoLotOutline(z0, z1, west);
      box((west + east) / 2 - 0.45, h / 2, z, east - west - 0.9, h, d, shell);
      poly(outline, h + 0.16, modern ? "#9e9d90" : "#a39582");
      f.block(0, h / 2, -0.2, d, h, 0.39, shell);
      f.block(0, 0.51, 0.14, d, 0.99, 0.28, "#a6937d", "portal-stone");
      if (modern) {
        glassGrid(f, 0, 8.19, 0.155, d - 2.1, 4.44, 7, 2, "#424c4b");
        f.block(0, 5.57, 0.36, d - 0.22, 0.88, 0.75, "#ebe5d8");
        glassGrid(f, 0, 4.56, 0.128, d - 1.17, 0.7, 7, 1);
      } else {
        for (const y of [5.5, 9.2])
          for (const u of [-5.4, -2.72, 0, 2.72, 5.4])
            f.window(u, y, 0.06, 1.67, 2.24, "#dfd6c2");
        f.block(0, 10.93, 0.17, d, 0.36, 0.61, "#cdbd9f");
      }
      for (const u of [-4.9, 0, 4.9])
        glassGrid(f, u, 2.18, 0.13, 3.41, 3.17, 2, 2, "#a08e77");
      f.block(0, h, 0.05, d, 0.39, 0.38, shell);
    }
  }
  return { palace, bank, corderoNeighbors };
}
