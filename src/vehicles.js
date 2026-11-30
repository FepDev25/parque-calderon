import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { fleet } from "./fleet.js";
import { angleBetween } from "./routes.js";
import { capacity, managedStreet } from "./traffic.js";
import { roadHeight } from "./streets.js";
import {
  coloredParts,
  vehicleGeometry,
  vehicleWheel,
} from "./vehicle-geometry.js";

const box = (w, h, d) => new T.BoxGeometry(w, h, d);
const forward = new T.Vector3(0, 1, 0);
const axle = new T.Vector3(1, 0, 0);

const palette = [
  "#dcddd8",
  "#e4dfd3",
  "#d9dddf",
  "#bdc4c6",
  "#8b9296",
  "#a2a8aa",
  "#3e454b",
  "#232d34",
  "#4b545b",
  "#555b55",
  "#40596a",
  "#2c537c",
  "#356568",
  "#7c443e",
  "#a8433b",
  "#687255",
  "#a4967e",
  "#96755b",
].map((color) => new T.Color(color));
const taxiPaint = [
  new T.Color("#edb620"),
  new T.Color("#f7c327"),
  new T.Color("#eeb126"),
];
const brakeLit = new T.Color("#f85836"),
  brakeIdle = new T.Color("#8d3037");

function contactShadow() {
  const size = 32,
    rgba = new Uint8Array(size ** 2 * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = Math.abs(((x + 0.5) * 2) / size - 1);
      const v = Math.abs(((y + 0.5) * 2) / size - 1);
      const distance = (u ** 4 + v ** 4) ** 0.25;
      rgba[(y * size + x) * 4 + 3] = Math.round(
        255 * (1 - T.MathUtils.smoothstep(distance, 0.47, 0.98)),
      );
    }
  }
  const map = new T.DataTexture(rgba, size, size);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return new T.MeshBasicMaterial({
    map,
    transparent: true,
    opacity: 0.37,
    depthWrite: false,
  });
}

function taxiFaces() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f8d56d";
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = "#f6dea4";
  ctx.fillRect(0, 128, 256, 128);
  ctx.fillStyle = "#222e2a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 84px sans-serif";
  ctx.fillText("TAXI", 128, 67, 225);
  ctx.font = "bold 45px sans-serif";
  ctx.fillText("CUENCA", 128, 167, 227);
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("SERVICIO PÚBLICO", 128, 213);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return new T.MeshStandardMaterial({
    map: texture,
    roughness: 0.6,
    side: T.DoubleSide,
  });
}

function taxiGeometry(model) {
  const { height, length, width } = fleet[model];
  const hatch = model === "hatch";
  const roofZ = hatch ? -0.46 : -0.06;
  const roof = [
    [box(0.55, 0.035, 0.248), "#504639", 0, height + 0.016, roofZ],
    [box(0.486, 0.103, 0.183), "#efcf78", 0, height + 0.082, roofZ],
    [box(0.43, 0.018, 0.132), "#faf0be", 0, height + 0.141, roofZ],
  ];
  const plateY = hatch ? [0.333, 0.393] : [0.351, 0.423];
  for (const [i, face] of [-1, 1].entries()) {
    const z = length * 0.5 * face + 0.044 * face;
    roof.push(
      [box(0.287, 0.085, 0.014), "#dc7f36", 0, plateY[1 - i], z],
      [
        box(0.128, 0.023, 0.008),
        "#694735",
        0,
        plateY[1 - i] - 0.012,
        z + 0.009 * face,
      ],
    );
  }
  function label(w, h, at, heading, door) {
    const second = door ? 0.018 : 0.518;
    const mesh = new T.PlaneGeometry(w, h).rotateY(heading).translate(...at);
    const uv = mesh.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, second + uv.getY(i) * 0.464);
    return mesh;
  }
  const labels = [];
  for (const s of [-1, 1]) {
    labels.push(
      label(
        0.458,
        0.093,
        [0, height + 0.085, roofZ + s * 0.094],
        s < 0 ? Math.PI : 0,
        false,
      ),
      label(
        0.315,
        0.174,
        [s * width * 0.49, 0.665, hatch ? 0.012 : 0.14],
        (s * Math.PI) / 2,
        true,
      ),
    );
  }
  const decals = mergeGeometries(labels);
  labels.forEach((mesh) => mesh.dispose());
  return { fixture: coloredParts(roof), decals };
}

export function vehicleModels(site, graph) {
  const group = new T.Group();
  site.add(group);
  function batch(geometry, material, size = capacity) {
    const mesh = new T.InstancedMesh(geometry, material, size);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.layers.set(1);
    group.add(mesh);
    return mesh;
  }
  const paint = new T.MeshStandardMaterial({
    roughness: 0.34,
    metalness: 0.13,
  });
  const plastic = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.68,
  });
  const glazing = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.26,
    metalness: 0.12,
    side: T.DoubleSide,
  });
  const red = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const lettering = taxiFaces();
  const batches = Object.fromEntries(
    Object.keys(fleet).map((model) => {
      const geo = vehicleGeometry(model);
      const parts = {
        body: batch(geo.body, paint),
        trim: batch(geo.trim, plastic),
        glass: batch(geo.glass, glazing),
        brake: batch(geo.brake, red),
      };
      if (model === "sedan" || model === "hatch") {
        const taxi = taxiGeometry(model);
        parts.sign = batch(taxi.fixture, plastic);
        parts.labels = batch(taxi.decals, lettering);
      }
      return [model, parts];
    }),
  );
  const wheels = batch(vehicleWheel(), plastic, capacity * 4);
  const shadows = batch(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    contactShadow(),
  );
  const all = [
    ...Object.values(batches).flatMap(Object.values),
    wheels,
    shadows,
  ];
  const carFrame = new T.Object3D(),
    wheel = new T.Object3D(),
    shadow = new T.Object3D();
  const tireRotation = new T.Quaternion();
  const matrix = new T.Matrix4();

  const lane = graph.lanes.find((l) => l.id === managedStreet);
  const barriers = new T.Group();
  group.add(barriers);
  for (const end of [false, true]) {
    const pts = lane.line.points,
      a = end ? pts.at(-1) : pts[0],
      b = end ? pts.at(-2) : pts[1];
    const theta = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const gate = new T.Group();
    gate.rotation.y = theta;
    gate.position.set(
      a[0] + Math.sin(theta) * 5,
      0.13,
      a[1] + Math.cos(theta) * 5,
    );
    const rail = coloredParts([
      [box(4, 0.32, 0.19), "#bd6c3a", 0, 0.92, 0],
      ...[-1.45, -0.5, 0.5, 1.45].map((x) => [
        box(0.48, 0.33, 0.21),
        "#f6ecce",
        x,
        0.92,
        0,
      ]),
      ...[-1.45, 1.45].map((x) => [box(0.14, 1, 0.32), "#53594e", x, 0.5, 0]),
    ]);
    const mesh = new T.Mesh(rail, plastic);
    mesh.layers.set(1);
    gate.add(mesh);
    barriers.add(gate);
  }
  return function paintVehicles(flow, alpha) {
    for (const mesh of all) mesh.count = 0;
    for (const car of flow.cars) {
      if (car.tour) continue;
      const { pose, prev, tire, wheelbase, width } = car;
      carFrame.position.set(
        T.MathUtils.lerp(prev.p[0], pose.p[0], alpha),
        roadHeight + 0.012,
        T.MathUtils.lerp(prev.p[1], pose.p[1], alpha),
      );
      const yaw = angleBetween(prev.yaw, pose.yaw, 1);
      carFrame.rotation.y = T.MathUtils.lerp(prev.yaw, yaw, alpha);
      carFrame.updateMatrix();
      shadow.position.copy(carFrame.position);
      shadow.position.y = roadHeight + 0.006;
      shadow.rotation.y = carFrame.rotation.y;
      shadow.scale.set(width + 0.28, 1, car.length + 0.44);
      shadow.updateMatrix();
      shadows.setMatrixAt(shadows.count++, shadow.matrix);
      const { body, trim, glass, brake, sign, labels } = batches[car.model];
      body.setColorAt(
        body.count,
        car.taxi
          ? taxiPaint[car.paint % taxiPaint.length]
          : palette[car.paint % palette.length],
      );
      brake.setColorAt(brake.count, car.braking ? brakeLit : brakeIdle);
      for (const mesh of [body, trim, glass, brake])
        mesh.setMatrixAt(mesh.count++, carFrame.matrix);
      if (car.taxi) {
        sign.setMatrixAt(sign.count++, carFrame.matrix);
        labels.setMatrixAt(labels.count++, carFrame.matrix);
      }
      const moved = car.distance - car.prevDistance;
      const spin =
        T.MathUtils.lerp(car.prevDistance, car.distance, alpha) / tire;
      const steer = T.MathUtils.clamp(
        ((yaw - prev.yaw) * wheelbase) / Math.max(0.065, moved),
        -0.41,
        0.41,
      );
      for (const side of [-1, 1]) {
        for (const front of [-1, 1]) {
          wheel.position.set(
            side * (width / 2 - tire * 0.31),
            tire,
            (front * wheelbase) / 2,
          );
          wheel.scale.set(tire, tire, tire);
          wheel.quaternion.setFromAxisAngle(forward, front > 0 ? steer : 0);
          wheel.quaternion.multiply(tireRotation.setFromAxisAngle(axle, spin));
          wheel.updateMatrix();
          matrix.multiplyMatrices(carFrame.matrix, wheel.matrix);
          wheels.setMatrixAt(wheels.count++, matrix);
        }
      }
    }
    for (const mesh of all) {
      if (!mesh.count) continue;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    barriers.visible = flow.settings.closed && !flow.draining;
  };
}
