import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { benignoStalls, craftStands, shineStands } from "./benigno-layout.js";
import { sculpture } from "./sculpture.js";
import { sidewalkHeight } from "./streets.js";

export function buildBenignoFurniture({ box, cylinder, beam, tris }) {
  const { point: [x, z], height: floor } = benignoStalls.espumillas;
  const rim = Array.from({ length: 8 }, (_, i) => {
    const angle = i * Math.PI / 4;
    return [x + Math.cos(angle) * 1.31, floor + 2.02, z + Math.sin(angle) * 1.23];
  });
  const peak = [x, floor + 2.4, z];
  const panels = ["#e6e3d7", "#dcded8", "#66829f", "#426a8b"];
  const folds = panels.map(() => []);
  const hems = panels.map(() => []);
  const lip = ([u, y, v]) => [u, y - 0.105, v];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    const panel = i < 4 ? i % 2 : 2 + i % 2;
    folds[panel].push(peak, a, b);
    hems[panel].push(a, lip(a), b, lip(a), lip(b), b);
    beam([x, floor + 2.1, z], [a[0], a[1] - 0.026, a[2]], 0.012, "#86847a");
  }
  for (let i = 0; i < panels.length; i++) {
    tris(folds[i], panels[i]);
    tris(hems[i], panels[i]);
  }
  cylinder(x, floor + 1.18, z, 0.021, 2.36, "#8f9087", 10);
  cylinder(x, floor + 0.043, z, 0.18, 0.086, "#726e63", 12);
  for (const [dx, dz, w, h, pigment] of [
    [0.16, -0.29, 0.45, 0.27, "#b39370"],
    [0.63, -0.32, 0.38, 0.25, "#cfcbc0"],
    [0.15, -0.33, 0.35, 0.18, "#a68561"],
  ]) {
    const stack = h < 0.2 ? 0.27 : 0;
    box(x + dx, floor + stack + h / 2, z + dz, w, h, 0.37, pigment, -0.08, "plain", true);
    box(x + dx, floor + stack + h * 0.63, z + dz + 0.183, w * 0.68, 0.049, 0.01,
      stack ? "#7d6554" : "#8b4e46");
  }

}

const chairColors = {
  red: ["#a34739", "#bd5b47", "#302d30"],
  wood: ["#8a6044", "#b98b65", "#66574a"],
  green: ["#4d665a", "#769085", "#423d37"],
};

function shineChair({ seat, footrest, style }) {
  const stand = sculpture();
  const { add, box, rod } = stand;
  const [paint, rail, padding] = chairColors[style];
  box(0.56, 0.132, 0.95, 0, 0.124, -0.13, paint);
  box(0.54, 0.024, 0.91, 0, 0.198, -0.14, rail);
  for (const side of [-1, 1]) {
    const x = side * 0.25;
    for (const z of [-0.51, 0.265]) {
      if (style === "wood") box(0.08, 0.115, 0.08, x, 0.055, z, "#514039");
      else {
        add(new T.CylinderGeometry(0.056, 0.056, 0.045, 14).rotateZ(Math.PI / 2), "#2f2c2b", x, 0.057, z);
        add(new T.CylinderGeometry(0.024, 0.024, 0.048, 10).rotateZ(Math.PI / 2), "#93877d", x, 0.057, z);
      }
    }
    box(0.064, seat - 0.19, 0.48, x, (seat + 0.158) / 2, -0.346, paint);
    box(0.06, 0.67, 0.057, x, seat + 0.225, -0.554, paint);
    box(0.054, 0.272, 0.056, x, seat + 0.128, -0.147, paint);
    box(0.074, 0.045, 0.465, x, seat + 0.247, -0.335, rail);
    box(0.016, 0.049, 0.43, side * 0.284, 0.144, -0.346, rail);
  }
  box(0.476, seat - 0.29, 0.415, 0, (seat + 0.11) / 2, -0.337, paint);
  box(0.405, 0.113, 0.02, 0, seat - 0.126, -0.116, rail);
  box(0.08, 0.026, 0.023, 0, seat - 0.124, -0.099, "#8b7662");
  add(new RoundedBoxGeometry(0.47, 0.078, 0.426, 2, 0.026), padding, 0, seat - 0.03, -0.346);
  add(new RoundedBoxGeometry(0.46, 0.366, 0.083, 2, 0.024), padding, 0, seat + 0.318, -0.537);
  for (const x of [-0.112, 0.112])
    box(0.171, 0.029, 0.289, x, footrest - 0.015, 0.162, "#3e3934");
  for (let j = 0; j < 5; j++)
    box(0.41, 0.004, 0.012, 0, footrest, 0.065 + j * 0.049, "#645c52");

  // A low stool fixes the betunero’s working height at the footplates.
  for (const x of [-0.14, 0.14]) {
    for (const z of [0.69, 0.89]) box(0.036, 0.329, 0.045, x, 0.163, z, "#5c4436");
    box(0.032, 0.043, 0.227, x, 0.14, 0.79, "#6b513e");
  }
  box(0.364, 0.031, 0.283, 0, 0.338, 0.79, rail);
  add(new RoundedBoxGeometry(0.352, 0.029, 0.257, 2, 0.012), "#b59b7b", 0, 0.363, 0.79);
  box(0.216, 0.138, 0.172, 0.155, 0.071, 0.468, "#8f6745");
  for (const [x, z, tint] of [[0.095, 0.453, "#34383b"], [0.178, 0.459, "#956048"], [0.137, 0.5, "#53534b"]])
    rod(0.027, 0.023, x, 0.153, z, tint);
  box(0.089, 0.02, 0.045, 0.22, 0.149, 0.43, "#d0b385");
  return stand;
}

const brass = "#d1ab62";
const silver = "#c8c6b4";
const stones = ["#3b9c8d", "#c86b52", "#586b91", "#cf9a4d", "#a6b3ad"];

function jewelryDisplay({ cloth, display, top }) {
  const stand = sculpture();
  const { add, box, ball } = stand;
  const width = 0.52;
  const length = 1.16;
  const wood = "#765640";
  if (display === "table") {
    for (const side of [-1, 1]) {
      for (const z of [-0.43, 0.43]) {
        box(0.035, 0.493, 0.042, side * 0.23, 0.245, z, wood);
        box(0.074, 0.399, 0.032, side * 0.17, 0.187, z, "#533e35");
      }
      box(0.044, 0.05, 0.914, side * 0.197, 0.17, 0, wood);
    }
    box(width - 0.014, 0.037, length, 0, top - 0.029, 0, wood);
    box(0.053, 0.144, length - 0.08, 0.23, top - 0.072, 0, cloth);
  } else if (display === "case") {
    box(0.388, 0.25, 0.718, 0, 0.125, 0, "#654e42");
    box(0.438, 0.042, 0.75, 0, 0.266, 0, wood);
    box(width, 0.128, length, 0, top - 0.072, 0, "#493d3a");
    box(0.031, 0.102, length - 0.08, 0.248, top - 0.011, 0, wood);
    for (const z of [-0.46, 0.467])
      box(0.015, 0.033, 0.054, 0.267, top - 0.03, z, brass);
  } else {
    box(0.348, 0.043, 0.88, 0, 0.022, 0, "#635447");
    for (const z of [-0.41, 0.39]) box(width, 0.009, 0.029, 0, top + 0.002, z, "#b27c65");
  }
  box(width, display === "mat" ? 0.014 : 0.022, length, 0, top - 0.012, 0, cloth);
  for (const z of [-0.51, 0.51]) box(width - 0.025, 0.006, 0.016, 0, top, z, "#bb9b76");
  for (const x of [-0.236, 0.236]) box(0.009, 0.006, 1.035, x, top, 0, "#c4a487");

  function loop(x, z, radius, aspect, color, height = top + 0.009) {
    add(new T.TorusGeometry(radius, 0.004, 4, 16).rotateX(Math.PI / 2).scale(1, 1, aspect), color, x, height, z);
  }
  for (const [i, z] of [-0.351, -0.21, -0.07, 0.075, 0.215, 0.36].entries()) {
    const stone = stones[i % stones.length];
    loop(0.105, z, 0.043 - (i % 3) * 0.004, 0.97, i % 2 ? brass : silver);
    for (let j = 0; j < 8; j++) {
      const angle = (j * Math.PI) / 4;
      ball(0.008, 0.0048, 0.008, 0.105 + 0.04 * Math.cos(angle), top + 0.009, z + 0.04 * Math.sin(angle), stone);
    }
    loop(-0.184, z + 0.022, 0.012, 1.05, brass);
    ball(0.011, 0.008, 0.012, -0.181, top + 0.015, z + 0.029, stone);
  }
  for (const [i, z] of [-0.36, -0.04, 0.28].entries()) {
    loop(-0.07, z, 0.061, 1.75, i % 2 ? brass : silver);
    ball(0.016, 0.009, 0.025, -0.071, top + 0.012, z + 0.117, stones[(i + 2) % stones.length]);
  }
  return stand;
}

export function benignoCommerceModels(site) {
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 });
  function build(station, sculpt, name, direction = 1) {
    const [x, z] = station.point;
    const mesh = sculpt(station).mesh(material);
    mesh.position.set(x, sidewalkHeight, z);
    mesh.rotation.y = direction < 0 ? Math.PI : 0;
    mesh.castShadow = true;
    mesh.name = name;
    site.add(mesh);
    return mesh;
  }
  const shoes = shineStands.map((stand) => build(stand, shineChair, "Sillón de betunero", stand.direction));
  const crafts = craftStands.map((stand) => build(stand, jewelryDisplay, "Exhibidor de bisutería"));
  return (shift) => {
    for (const mesh of shoes) mesh.visible = shift === "shoes";
    for (const mesh of crafts) mesh.visible = shift === "crafts";
  };
}
