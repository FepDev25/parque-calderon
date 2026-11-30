import { benignoStalls } from "./benigno-layout.js";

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
