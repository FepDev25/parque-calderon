import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { capacity, managedStreet } from "./traffic.js";

function shell(rings) {
  const points = [],
    idx = [];
  for (const [y, x, back, front] of rings)
    points.push(-x, y, back, x, y, back, x, y, front, -x, y, front);
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < 4; j++) {
      const a = 4 * i + j,
        b = 4 * i + ((j + 1) % 4);
      idx.push(a, a + 4, b, b, a + 4, b + 4);
    }
  const i = 4 * (rings.length - 1);
  idx.push(i, i + 2, i + 1, i, i + 3, i + 2);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setIndex(idx);
  // Flat normals keep the folds of the hood visible at miniature scale.
  const faces = g.toNonIndexed();
  faces.computeVertexNormals();
  return faces;
}
function details(parts) {
  const geoms = parts.map(([geom, color, x, y, z]) => {
    const g = geom.index ? geom.toNonIndexed() : geom;
    g.deleteAttribute("uv");
    g.translate(x, y, z);
    const c = new T.Color(color),
      arr = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
    g.setAttribute("color", new T.BufferAttribute(arr, 3));
    return g;
  });
  return mergeGeometries(geoms);
}
export function vehicleModels(site, graph) {
  const group = new T.Group();
  site.add(group);
  function batch(geo, vertexColors = false) {
    const mesh = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial({ vertexColors, roughness: 0.58 }),
      capacity,
    );
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.layers.set(1);
    group.add(mesh);
    return mesh;
  }
  const body = batch(
    shell([
      [0.36, 0.74, -1.9, 1.95],
      [0.55, 0.9, -2.04, 2.09],
      [0.95, 0.86, -1.97, 1.97],
      [1.02, 0.79, -1.52, 1.45],
    ]),
  );
  const roof = batch(
    new T.BoxGeometry(1.37, 0.11, 1.32).translate(0, 1.57, -0.1),
  );
  const box = (...s) => new T.BoxGeometry(...s);
  const parts = [
    [
      shell([
        [1.01, 0.81, -1.39, 1.16],
        [1.52, 0.68, -0.76, 0.56],
      ]),
      "#40555a",
      0,
      0,
      0,
    ],
  ];
  for (const sign of [-1, 1]) {
    for (const z of [-1.25, 1.25]) {
      parts.push([
        new T.CylinderGeometry(0.34, 0.34, 0.19, 12).rotateZ(Math.PI / 2),
        "#343733",
        sign * 0.85,
        0.38,
        z,
      ]);
      parts.push([
        new T.CylinderGeometry(0.17, 0.17, 0.02, 10).rotateZ(Math.PI / 2),
        "#b3b4a9",
        sign * 0.95,
        0.38,
        z,
      ]);
    }
    parts.push(
      [box(0.38, 0.14, 0.09), "#f5e5b3", sign * 0.59, 0.78, 2.04],
      [box(0.37, 0.15, 0.09), "#9f4234", sign * 0.59, 0.76, -2],
      [box(0.07, 0.45, 0.09), "#47504b", sign * 0.748, 1.26, -0.12],
    );
  }
  const trim = batch(details(parts), true);
  const sign = batch(box(0.7, 0.23, 0.37).translate(0, 1.75, -0.09));
  sign.material.color.set("#ffe6a5");
  const palette = [
      "#d9d6c9",
      "#647b80",
      "#965c4c",
      "#495b64",
      "#b3b7ac",
      "#6a7560",
    ].map((c) => new T.Color(c)),
    yellow = new T.Color("#efb933");
  const dummy = new T.Object3D(),
    lane = graph.lanes.find((l) => l.id === managedStreet);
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
    const rail = details([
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
    const mesh = new T.Mesh(
      rail,
      new T.MeshStandardMaterial({ vertexColors: true }),
    );
    mesh.layers.set(1);
    gate.add(mesh);
    barriers.add(gate);
  }
  return function paint(flow, alpha) {
    const n = flow.cars.length;
    body.count = trim.count = roof.count = n;
    sign.count = 0;
    flow.cars.forEach((car, i) => {
      const { pose, prev } = car;
      dummy.position.set(
        T.MathUtils.lerp(prev.p[0], pose.p[0], alpha),
        0.13,
        T.MathUtils.lerp(prev.p[1], pose.p[1], alpha),
      );
      const diff = pose.yaw - prev.yaw;
      dummy.rotation.y =
        prev.yaw + Math.atan2(Math.sin(diff), Math.cos(diff)) * alpha;
      dummy.updateMatrix();
      for (const mesh of [body, trim, roof]) mesh.setMatrixAt(i, dummy.matrix);
      const color = car.taxi ? yellow : palette[car.id % palette.length];
      body.setColorAt(i, color);
      roof.setColorAt(i, color);
      if (car.taxi) sign.setMatrixAt(sign.count++, dummy.matrix);
    });
    for (const mesh of [body, trim, roof, sign])
      mesh.instanceMatrix.needsUpdate = true;
    if (n) {
      body.instanceColor.needsUpdate = true;
      roof.instanceColor.needsUpdate = true;
    }
    barriers.visible = flow.settings.closed && !flow.draining;
  };
}
