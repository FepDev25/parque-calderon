import { CircleGeometry, TorusGeometry } from "three";

const disk = new CircleGeometry(1, 64);
const ring = new TorusGeometry(1, 0.023, 8, 64);
const finer = new TorusGeometry(1, 0.039, 6, 24);
const stone = "#d5bda0";
const light = "#e4d3b7";
const glass = "#41474d";

export function cathedralRose({ add, beam }, x, y, z, yaw, radius) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const point = (u, v, d) => [x + c * u + s * d, y + v, z - s * u + c * d];
  add(disk, "#62564b", point(0, 0, 0.01), [radius, radius, 1], yaw);
  add(disk, glass, point(0, 0, 0.032), [radius * 0.89, radius * 0.89, 1], yaw);
  for (const [r, d, color] of [
    [0.988, 0.04, stone],
    [0.922, 0.085, light],
    [0.486, 0.076, stone],
    [0.221, 0.08, light],
  ])
    add(ring, color, point(0, 0, d), [r * radius, r * radius, radius], yaw);

  const tau = 2 * Math.PI;
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12,
      c = Math.cos(a),
      s = Math.sin(a);
    const at = (u, v) =>
      point((u * c - v * s) * radius, (u * s + v * c) * radius, 0.09);
    const petals = [
      [0.47, 0],
      [0.57, -0.1],
      [0.73, -0.12],
      [0.83, -0.071],
      [0.873, 0],
      [0.83, 0.071],
      [0.73, 0.12],
      [0.57, 0.1],
      [0.47, 0],
    ];
    for (let j = 1; j < petals.length; j++)
      beam(at(...petals[j - 1]), at(...petals[j]), radius * 0.027, light);
    beam(at(0.21, 0), at(0.49, 0), radius * 0.025, stone);
    const hole = ((i + 0.5) * tau) / 12;
    const size = radius * 0.049;
    add(
      finer,
      light,
      point(
        0.81 * radius * Math.cos(hole),
        0.81 * radius * Math.sin(hole),
        0.093,
      ),
      [size, size, radius],
      yaw,
    );
  }
  add(
    finer,
    stone,
    point(0, 0, 0.09),
    [radius * 0.086, radius * 0.086, radius],
    yaw,
  );
}
