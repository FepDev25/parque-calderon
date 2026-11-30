import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { angleBetween } from "./routes.js";
import { busSize } from "./tour-route.js";
import { benchRows, deckHeight, door, stairs } from "./tour-passengers.js";

const red = 0xb32430,
  redLight = 0xc93943,
  redDark = 0x852331;
const glass = 0x354651,
  trim = 0x282e33,
  metal = 0xa9aeb0,
  floor = 0x65686a;

function lettering(label, detail) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fbead7";
  ctx.textAlign = "center";
  ctx.font = "bold 65px sans-serif";
  ctx.fillText(label, 256, 65);
  ctx.font = "bold 26px sans-serif";
  ctx.fillText(detail, 256, 110);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function touristBusModel(site) {
  const bus = new T.Group();
  site.add(bus);
  const wheelModels = [];
  const doors = [];
  const paint = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.62,
  });
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 64;
  const ctx = shadowCanvas.getContext("2d");
  const shade = ctx.createRadialGradient(32, 32, 11, 32, 32, 32);
  shade.addColorStop(0, "rgba(38,27,28,0.42)");
  shade.addColorStop(0.7, "rgba(38,27,28,0.25)");
  shade.addColorStop(1, "rgba(38,27,28,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 64, 64);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(3.24, 10.15).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shadowCanvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  bus.add(shadow);

  const parts = [];
  function add(geometry, color, x = 0, y = 0, z = 0) {
    geometry.translate(x, y, z);
    const expanded = geometry.index ? geometry.toNonIndexed() : geometry;
    expanded.deleteAttribute("uv");
    const tint = new T.Color(color);
    const colors = new Float32Array(expanded.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    expanded.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(expanded);
  }
  const box = (w, h, d, x, y, z, color) =>
    add(new T.BoxGeometry(w, h, d), color, x, y, z);
  const axle = (radius, width, x, y, z, color) =>
    add(
      new T.CylinderGeometry(radius, radius, width, 24).rotateZ(Math.PI / 2),
      color,
      x,
      y,
      z,
    );
  function mesh(group) {
    const body = new T.Mesh(mergeGeometries(parts.splice(0)), paint);
    group.add(body);
    return body;
  }
  function shell(width, length, y, height, color) {
    const half = width / 2,
      end = length / 2,
      r = 0.23;
    const path = new T.Shape();
    path.moveTo(-half + r, -end);
    path.lineTo(half - r, -end);
    path.quadraticCurveTo(half, -end, half, -end + r);
    path.lineTo(half, end - r);
    path.quadraticCurveTo(half, end, half - r, end);
    path.lineTo(-half + r, end);
    path.quadraticCurveTo(-half, end, -half, end - r);
    path.lineTo(-half, -end + r);
    path.quadraticCurveTo(-half, -end, -half + r, -end);
    add(
      new T.ExtrudeGeometry(path, {
        depth: height,
        bevelEnabled: false,
        curveSegments: 4,
      }).rotateX(-Math.PI / 2),
      color,
      0,
      y,
      0,
    );
  }

  shell(1.61, 9.26, 0.41, 0.08, trim);
  // The boarding well and the stairs share their dimensions with the agents.
  box(0.22, 0.6, 9.34, 1.06, 0.74, 0, red);
  box(0.2, 0.6, 6.91, -1.07, 0.74, -1.14, red);
  box(0.2, 0.6, 1.19, -1.07, 0.74, 4.03, red);
  box(0.36, 0.14, 0.94, -0.99, 0.12, door.z, metal);
  box(0.4, 0.19, 0.94, -0.86, 0.35, door.z, floor);
  for (const x of [-1.1, 1.1]) box(0.15, 0.13, 9.36, x, 2.31, 0, redDark);
  // Split floor follows the stair opening on the right.
  box(1.39, 0.13, 9.27, 0.45, deckHeight - 0.065, 0, floor);
  box(0.93, 0.13, 3.97, -0.71, deckHeight - 0.065, -2.65, floor);
  box(0.93, 0.13, 1.6, -0.71, deckHeight - 0.065, 3.83, floor);
  for (let i = 0; i < stairs.steps; i++) {
    const depth = (stairs.bottom - stairs.top) / stairs.steps;
    const step =
      stairs.base + ((i + 1) * (deckHeight - stairs.base)) / stairs.steps;
    const z = stairs.bottom - (i + 0.5) * depth;
    box(
      0.75,
      (deckHeight - stairs.base) / stairs.steps,
      depth + 0.008,
      stairs.x,
      step - (deckHeight - stairs.base) / (2 * stairs.steps),
      z,
      floor,
    );
    box(0.72, 0.016, 0.038, stairs.x, step, z + depth / 2 - 0.025, metal);
  }
  // Window band, narrow body pillars and tall glass at the nose.
  for (const side of [-1, 1]) {
    const x = side * 1.147;
    const spans =
      side < 0
        ? [
            [-4.48, 2.43],
            [3.47, 4.48],
          ]
        : [[-4.48, 4.48]];
    for (const [start, end] of spans) {
      box(0.058, 0.88, end - start, x, 1.81, (start + end) / 2, glass);
      box(0.071, 0.36, end - start, x, 1.2, (start + end) / 2, redLight);
      box(0.078, 0.034, end - start, x, 1.34, (start + end) / 2, 0xe2a889);
      box(0.066, 0.067, end - start, x, 2.2, (start + end) / 2, trim);
      for (let z = start + 0.7; z < end - 0.24; z += 1.3) {
        box(0.072, 0.84, 0.064, x, 1.79, z, trim);
        box(0.024, 0.017, 0.37, x + side * 0.04, 1.87, z + 0.23, 0x586875);
      }
    }
    for (const z of [-4.53, 4.49]) {
      box(0.2, 1.38, 0.31, x - side * 0.08, 1.66, z, redDark);
      box(0.24, 0.89, 0.289, x - side * 0.11, 2.86, z, redLight);
    }

    // The top deck stays visibly open along its length.
    box(0.09, 0.36, 8.96, x, 2.63, 0, red);
    box(0.1, 0.056, 9.12, x, 3.16, 0, redLight);
    box(0.035, 0.04, 8.96, x, 2.95, 0, trim);
    for (let z = -4.4; z <= 4.5; z += 1.07)
      box(0.057, 0.5, 0.053, x, 2.95, z, redDark);

    for (const z of [-2.8, 1.79]) {
      axle(0.54, 0.085, side * 1.131, 0.49, z, trim);
      const spindle = new T.Group();
      spindle.position.set(side * 1.045, 0.464, z);
      const wheelStart = parts.length;
      axle(0.457, 0.23, 0, 0, 0, 0x27292b);
      axle(0.297, 0.023, side * 0.127, 0, 0, 0x8e9293);
      axle(0.168, 0.033, side * 0.15, 0, 0, 0x53595e);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        axle(
          0.022,
          0.019,
          side * 0.149,
          0.23 * Math.cos(a),
          0.23 * Math.sin(a),
          metal,
        );
      }
      // Wheels are merged separately to keep a single animated mesh per hub.
      wheelModels.push({ spindle, geometries: parts.splice(wheelStart) });
      bus.add(spindle);
    }
    box(0.21, 0.18, 0.14, side * 1.24, 1.95, 4.1, trim);
  }

  for (const end of [-1, 1]) {
    const z = end * 4.56;
    box(2.11, 0.73, 0.27, 0, 0.83, z - end * 0.004, red);
    box(1.88, 0.19, 0.16, 0, 0.49, z + end * 0.04, trim);
    box(1.86, 0.95, 0.13, 0, 1.69, z, glass);
    box(2.04, 0.2, 0.16, 0, 2.24, z, redLight);
    box(1.88, 0.58, 0.13, 0, 2.94, z + end * 0.011, glass);
    box(2.18, 0.13, 0.15, 0, 3.27, z + end * 0.011, red);
    box(1.98, 0.12, 0.12, 0, 2.62, z + end * 0.011, redLight);
    for (const x of [-0.86, 0.86]) {
      box(
        0.28,
        0.12,
        0.068,
        x,
        0.9,
        z + end * 0.09,
        end > 0 ? 0xffebcd : 0xf25142,
      );
      box(0.2, 0.052, 0.076, x, 0.81, z + end * 0.09, 0xdba14d);
    }
    box(0.33, 0.12, 0.075, 0, 0.6, z + end * 0.04, 0xe7dbbf);
  }
  for (let n = 0; n < 8; n++)
    box(0.44, 0.031, 0.024, 0.65, 0.55 + n * 0.052, -4.7, redDark);
  for (const { x, z } of benchRows)
    for (const row of z) {
      box(0.6, 0.23, 0.3, x, deckHeight + 0.23, row, trim);
      box(0.65, 0.087, 0.5, x, deckHeight + 0.398, row, 0x71636a);
      box(0.64, 0.45, 0.097, x, deckHeight + 0.645, row - 0.22, 0xa35b54);
      box(0.34, 0.086, 0.099, x, deckHeight + 0.839, row - 0.22, 0xc38979);
    }
  for (const z of [-0.75, 2.95])
    box(0.045, 0.76, 0.048, -0.28, deckHeight + 0.3, z, metal);
  box(0.05, 0.049, 3.73, -0.28, deckHeight + 0.65, 1.07, metal);
  mesh(bus);
  for (const { spindle, geometries } of wheelModels)
    spindle.add(new T.Mesh(mergeGeometries(geometries), paint));

  for (const side of [-1, 1]) {
    const leaf = new T.Group();
    leaf.position.set(door.x, 0.18, door.z + side * door.half);
    box(0.056, 0.7, 0.44, 0, 0.35, -side * 0.23, redDark);
    box(0.052, 1.29, 0.44, 0, 1.32, -side * 0.23, glass);
    box(0.071, 1.98, 0.034, 0, 0.99, -side * 0.44, red);
    mesh(leaf);
    doors.push({ leaf, side });
    bus.add(leaf);
  }
  for (const side of [-1, 1]) {
    const sign = new T.Mesh(
      new T.PlaneGeometry(3.5, 0.68),
      new T.MeshStandardMaterial({
        map: lettering("CUENCA", "BUS PANORÁMICO"),
        transparent: true,
        depthWrite: false,
      }),
    );
    sign.rotation.y = (side * Math.PI) / 2;
    sign.position.set(side * 1.188, 0.91, -0.89);
    bus.add(sign);
  }
  const rear = new T.Mesh(
    new T.PlaneGeometry(1.65, 0.42),
    new T.MeshStandardMaterial({
      map: lettering("CUENCA", "RECORRIDO PANORÁMICO"),
      transparent: true,
      depthWrite: false,
    }),
  );
  rear.rotation.y = Math.PI;
  rear.position.set(0, 1.69, -4.644);
  bus.add(rear);
  bus.traverse((object) => {
    if (object.isMesh) object.layers.set(1);
  });
  let opening = 1;
  return (vehicle, doorOpen, alpha, dt) => {
    const { pose, prev } = vehicle;
    bus.position.set(
      T.MathUtils.lerp(prev.p[0], pose.p[0], alpha),
      busSize.ground,
      T.MathUtils.lerp(prev.p[1], pose.p[1], alpha),
    );
    bus.rotation.y = angleBetween(prev.yaw, pose.yaw, alpha);
    for (const { spindle } of wheelModels)
      spindle.rotation.x = vehicle.distance / 0.457;
    opening += T.MathUtils.clamp(
      Number(doorOpen) - opening,
      -2.8 * dt,
      2.8 * dt,
    );
    for (const { leaf, side } of doors) leaf.rotation.y = side * 1.28 * opening;
  };
}
