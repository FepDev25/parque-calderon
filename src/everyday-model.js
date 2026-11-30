import * as T from "three";
import { candleStand, iceDoor, pitimaDoor } from "./everyday-layout.js";
import { seeded } from "./geography.js";
import { lettering, sculpture } from "./sculpture.js";

const tau = Math.PI * 2;
const wood = "#805438";
const timber = "#5d4233";
const brass = "#b89860";
const wax = ["#e8b542", "#a44e4a", "#dcd0ad", "#647a9b", "#6a8c62", "#daa84e"];

function basket(builder, x, y, z, width, depth, height) {
  const rim = (radiusX, radiusZ, thickness, offset, color) =>
    builder.add(
      new T.TorusGeometry(1, thickness, 4, 26)
        .rotateX(Math.PI / 2)
        .scale(radiusX, 0.42, radiusZ),
      color,
      x,
      y + offset,
      z,
    );
  builder.ball(
    width * 0.46,
    height * 0.51,
    depth * 0.46,
    x,
    y + height * 0.48,
    z,
    "#936c41",
  );
  for (let j = 0; j < 11; j++) {
    const s = 0.72 + j * 0.027;
    rim(
      (width / 2) * s,
      (depth / 2) * s,
      0.029,
      (height * j) / 10,
      j % 3 === 1 ? "#b58c54" : "#d3ad72",
    );
  }
  for (let j = 0; j < 24; j++) {
    const angle = (j * tau) / 24;
    builder.ball(
      0.011,
      height * 0.39,
      0.012,
      x + Math.cos(angle) * width * 0.433,
      y + height * 0.58,
      z + Math.sin(angle) * depth * 0.435,
      "#a47849",
    );
  }
  rim(width / 2, depth / 2, 0.06, height + 0.004, "#d4b17b");
}

function breadCart(material, dynamic) {
  const cart = new T.Group();
  const wheels = [];
  const frame = sculpture();
  const metal = "#9a9c8d";
  for (const end of [-1, 1]) {
    for (const z of [0.41, 1.057])
      frame.box(0.036, 0.88, 0.038, end * 0.337, 0.5, z, metal);
    for (const y of [0.31, 0.9])
      frame.box(0.035, 0.04, 0.69, end * 0.338, y, 0.735, "#a9ab9a");
  }
  for (const z of [0.41, 1.055])
    for (const y of [0.31, 0.9])
      frame.box(0.67, 0.042, 0.036, 0, y, z, "#b7b7a7");
  frame.box(0.73, 0.042, 0.045, 0, 0.95, 0.325, "#8c8375");
  frame.box(0.67, 0.04, 0.67, 0, 0.3, 0.735, "#706b59");
  frame.box(0.67, 0.018, 0.67, 0, 0.71, 0.735, "#9b8c78");
  basket(frame, 0, 0.727, 0.747, 0.645, 0.566, 0.197);
  basket(frame, -0.142, 0.325, 0.686, 0.318, 0.445, 0.142);
  basket(frame, 0.154, 0.332, 0.748, 0.278, 0.39, 0.12);
  for (let i = 0; i < 6; i++) {
    frame.add(
      new T.TorusGeometry(0.061, 0.024, 7, 14)
        .rotateX(Math.PI / 2)
        .rotateZ((i % 2) * 0.36),
      i % 2 ? "#bb834c" : "#d9b588",
      -0.16 + (i % 2) * 0.078,
      0.498 + Math.floor(i / 2) * 0.025,
      0.527 + 0.087 * Math.floor(i / 2),
    );
    frame.ball(
      0.052,
      0.026,
      0.062,
      0.16 + (i % 2 ? 0.033 : -0.043),
      0.483 + 0.03 * Math.floor(i / 2),
      0.665 + 0.078 * Math.floor(i / 2),
      "#c59a63",
    );
  }
  frame.ball(0.101, 0.194, 0.099, 0.408, 0.692, 0.813, "#aa3f32");
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    frame.ball(
      0.025,
      0.163,
      0.022,
      0.408 + Math.cos(a) * 0.086,
      0.689,
      0.813 + Math.sin(a) * 0.086,
      i % 2 ? "#b54937" : "#dba44d",
    );
  }
  frame.rod(0.023, 0.068, 0.403, 0.862, 0.814, "#bd6138");
  cart.add(frame.mesh(material));
  const loaves = [];
  const rnd = seeded(96);
  for (let i = 0; i < 8; i++) {
    const bread = sculpture();
    const x = ((i % 4) - 1.5) * 0.134;
    const z = 0.637 + Math.floor(i / 4) * 0.175;
    const y = 0.943 + rnd() * 0.027;
    bread.ball(
      0.071,
      0.078 + rnd() * 0.016,
      0.088,
      x,
      y,
      z,
      i % 3 === 0 ? "#a4693b" : "#bc854a",
    );
    for (const side of [-1, 1])
      bread.ball(
        0.006,
        0.027,
        0.044,
        x + side * 0.023,
        y + 0.052,
        z,
        "#e3bd80",
      );
    const loaf = bread.mesh(material);
    loaves.push(loaf);
    cart.add(loaf);
  }
  for (const side of [-1, 1])
    for (const z of [0.425, 1.036]) {
      const build = sculpture();
      const radius = z < 0.5 ? 0.112 : 0.09;
      build.add(
        new T.CylinderGeometry(radius, radius, 0.049, 18).rotateZ(Math.PI / 2),
        "#484846",
        0,
        0,
        0,
      );
      build.add(
        new T.CylinderGeometry(radius * 0.63, radius * 0.63, 0.053, 16).rotateZ(
          Math.PI / 2,
        ),
        "#b2a895",
        0,
        0,
        0,
      );
      build.add(
        new T.CylinderGeometry(radius * 0.16, radius * 0.16, 0.062, 12).rotateZ(
          Math.PI / 2,
        ),
        "#777669",
        0,
        0,
        0,
      );
      for (let i = 0; i < 5; i++) {
        const vector = new T.BoxGeometry(0.005, radius * 0.66, 0.009);
        vector.translate(0.028, radius * 0.31, 0).rotateX((i * tau) / 5);
        build.add(vector, "#777469", 0, 0, 0);
      }
      const wheel = build.mesh(material);
      wheel.position.set(side * 0.336, radius, z);
      wheels.push({ wheel, radius });
      cart.add(wheel);
    }
  cart.traverse((mesh) => mesh.layers.set(1));
  dynamic.add(cart);
  return { cart, wheels, loaves };
}

function animateBreadCart(material, layer, vendor) {
  const { cart, wheels, loaves } = breadCart(material, layer);
  const lerp = T.MathUtils.lerp;
  let previousDistance = 0, distance = 0, lastStep = -1;
  return (alpha, step) => {
    if (lastStep !== step) {
      previousDistance = distance;
      distance = vendor.cartDistance;
      lastStep = step;
    }
    cart.visible = vendor.active;
    if (!cart.visible) return;
    cart.position.set(
      lerp(vendor.prev[0], vendor.pos[0], alpha),
      vendor.height,
      lerp(vendor.prev[1], vendor.pos[1], alpha),
    );
    cart.rotation.y = lerp(vendor.prevYaw, vendor.yaw, alpha);
    for (const { wheel, radius } of wheels)
      wheel.rotation.x = lerp(previousDistance, distance, alpha) / radius;
    loaves.forEach((loaf, index) => {
      loaf.visible = index < vendor.breadStock;
    });
  };
}

function candles(site, material) {
  const desk = sculpture();
  const { point, yaw, ground } = candleStand;
  desk.box(1.55, 0.075, 0.52, 0, 0.85, 0, "#89705a");
  for (const x of [-0.65, 0.65]) {
    for (const z of [-0.18, 0.18])
      desk.box(0.038, 0.8, 0.04, x, 0.43, z, "#67523e");
    desk.box(0.039, 0.053, 0.42, x, 0.23, 0, "#725a44");
  }
  desk.box(1.42, 0.15, 0.018, 0, 0.753, 0.265, "#967966");
  for (let c = 0; c < 6; c++) {
    const x = -0.63 + c * 0.243;
    const y = 0.898 + (c % 3) * 0.034;
    desk.box(0.224, 0.048 + (c % 3) * 0.041, 0.235, x, y, -0.128, wax[c]);
    for (let i = 0; i < 7; i++)
      desk.rod(
        0.014,
        0.236,
        x - 0.089 + i * 0.028,
        y + 0.037 + (c % 3) * 0.018,
        -0.126,
        wax[c],
        10,
        Math.PI / 2,
      );
    desk.box(
      0.229,
      0.009,
      0.024,
      x,
      y + 0.048 + (c % 3) * 0.018,
      -0.1,
      "#eee2b9",
    );
    const front = -0.62 + c * 0.23;
    if (c < 4) {
      desk.rod(
        0.046,
        0.118 + c * 0.019,
        front,
        0.93 + c * 0.009,
        0.132,
        wax[(c + 2) % 6],
      );
      desk.rod(0.048, 0.009, front, 0.992 + c * 0.019, 0.132, "#e9d6a8");
      desk.rod(0.004, 0.019, front, 1.001 + c * 0.019, 0.132, "#665341", 6);
      desk.box(0.062, 0.059, 0.007, front, 0.931, 0.177, "#e3bf87");
    } else {
      desk.box(0.149, 0.025, 0.137, front, 0.902, 0.134, "#765b47");
      desk.box(0.13, 0.012, 0.117, front, 0.924, 0.134, "#e9d7b3");
      desk.box(0.02, 0.01, 0.07, front, 0.936, 0.131, "#ae7953");
      desk.box(0.048, 0.009, 0.017, front, 0.936, 0.121, "#ae7953");
    }
  }
  desk.box(0.22, 0.28, 0.21, -0.45, 0.152, -0.08, "#96745d");
  const mesh = desk.mesh(material);
  mesh.position.set(point[0], ground, point[1]);
  mesh.rotation.y = yaw;
  mesh.castShadow = true;
  mesh.userData.id = "nueva";
  site.add(mesh);
}

function convent(site, dynamicMaterial, buildingMaterial) {
  const { point, ground, width, yaw } = pitimaDoor;
  const group = new T.Group();
  group.position.set(point[0], ground, point[1]);
  group.rotation.y = yaw;
  const frame = sculpture();
  frame.box(width + 0.06, 2.66, 0.11, 0, 1.33, -0.34, "#3c322a");
  frame.box(width, 0.082, 0.51, 0, 0.073, -0.113, "#a39987");
  for (const x of [-0.681, 0.681]) {
    frame.box(0.132, 2.65, 0.205, x, 1.33, -0.021, wood);
    frame.box(0.042, 2.62, 0.059, x * 0.92, 1.33, 0.102, "#ae8354");
  }
  frame.box(1.479, 0.148, 0.203, 0, 2.63, -0.025, wood);
  frame.box(1.308, 1.02, 0.108, 0, 0.561, -0.024, timber);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.169;
    frame.box(
      0.158,
      0.822,
      0.045,
      x,
      0.58,
      0.046,
      i % 2 ? "#78523a" : "#886043",
    );
    frame.box(0.014, 0.858, 0.031, x + 0.074, 0.58, 0.085, "#644332");
  }
  frame.box(1.417, 0.088, 0.37, 0, 1.069, -0.006, "#947355");
  frame.box(0.577, 0.032, 0.32, 0.342, 1.129, -0.02, "#a6a59b");
  frame.box(0.333, 0.564, 0.256, 0.386, 1.462, -0.092, "#733343");
  frame.box(0.351, 0.075, 0.274, 0.386, 1.741, -0.093, "#d6c5a1");
  frame.box(0.356, 0.145, 0.286, 0.386, 1.168, -0.093, "#818078");
  frame.rod(0.019, 0.1, 0.381, 1.289, 0.073, "#b7b8aa", 8, Math.PI / 2);
  for (const h of [1.93, 2.17]) {
    frame.box(1.14, 0.038, 0.174, 0, h, -0.232, "#947352");
    for (let i = 0; i < 6; i++) {
      const x = -0.468 + i * 0.176;
      frame.rod(
        0.047,
        0.124,
        x,
        h + 0.083,
        -0.222,
        i % 2 ? "#a0925c" : "#8f5d49",
        9,
      );
      frame.rod(0.032, 0.03, x, h + 0.159, -0.222, "#c4b491", 9);
    }
  }
  frame.box(1.645, 0.55, 0.115, 0, 2.864, -0.004, wood);
  frame.box(0.365, 0.506, 0.044, -0.941, 1.921, -0.03, wood);
  group.add(frame.mesh(buildingMaterial));
  const plaque = lettering(
    1.566,
    0.48,
    ["AGUA DE PÍTIMAS", "MADRES CARMELITAS"],
    "#825537",
    "#f2e3c5",
  );
  plaque.position.set(0, 2.866, 0.059);
  group.add(plaque);
  const menu = lettering(0.33, 0.47, ["PÍTIMAS", "VASO"], "#ede0c2", "#72563e");
  menu.position.set(-0.941, 1.922, -0.006);
  group.add(menu);
  const lathe = sculpture();
  const radius = 0.303;
  lathe.rod(radius, 0.05, 0, 0.012, 0, "#b18457", 26);
  lathe.rod(radius, 0.046, 0, 0.708, 0, "#97704d", 24);
  lathe.box(0.603, 0.678, 0.049, 0, 0.356, 0.048, wood);
  for (let i = 0; i < 7; i++)
    lathe.box(0.018, 0.624, 0.024, (i - 3) * 0.078, 0.35, -0.003, "#aa7c50");
  lathe.box(0.026, 0.47, 0.023, 0.031, 0.369, 0.085, "#614332");
  lathe.rod(0.027, 0.13, 0, 0.77, 0, brass, 9);
  const turntable = new T.Group();
  turntable.position.set(-0.116, 1.077, -0.089);
  turntable.add(lathe.mesh(dynamicMaterial));
  const drink = sculpture();
  drink.add(
    new T.CylinderGeometry(0.047, 0.031, 0.112, 15),
    "#aa3d59",
    0,
    0.084,
    -0.228,
  );
  drink.add(
    new T.TorusGeometry(0.046, 0.004, 7, 16).rotateX(Math.PI / 2),
    "#e9a9b1",
    0,
    0.14,
    -0.228,
  );
  const cup = drink.mesh(dynamicMaterial);
  turntable.add(cup);
  turntable.traverse((mesh) => mesh.layers.set(1));
  group.add(turntable);
  site.add(group);
  return { turntable, cup };
}

function iceShop(site, material) {
  const model = sculpture();
  const { x, z } = iceDoor;
  const y = 0.28;
  for (let row = 0; row < 14; row++)
    for (let col = 0; col < 10; col++) {
      const ix = (col - 4.5) * 0.262,
        iz = -0.178 - row * 0.26;
      model.box(
        0.256,
        0.009,
        0.256,
        ix,
        y + 0.003,
        iz,
        (row + col) % 2 ? "#d9c9a8" : "#e1cfae",
      );
      if (col > 1 && col < 8)
        model.add(
          new T.BoxGeometry(0.119, 0.011, 0.119).rotateY(Math.PI / 4),
          (row + col) % 2 ? "#7e9a9d" : "#6c7b85",
          ix,
          y + 0.01,
          iz,
        );
    }
  for (const s of [-1, 1]) {
    model.box(0.12, 2.89, 3.7, s * 1.335, 1.72, -1.86, "#bd9c73");
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 4; j++)
        model.add(
          new T.BoxGeometry(0.018, 0.32, 0.32).rotateX(Math.PI / 4),
          j % 2 ? "#c6ab80" : "#cdb28a",
          s * 1.264,
          0.65 + j * 0.59,
          -0.27 - 0.34 * i - (j % 2) * 0.11,
        );
  }
  model.box(2.64, 2.89, 0.13, 0, 1.72, -3.75, "#605b50");
  model.box(2.63, 0.15, 3.73, 0, 3.14, -1.877, "#837463");
  const woodSlats = "#bc9b6f";
  model.box(1.38, 0.76, 0.49, -0.441, y + 0.38, -1.17, "#59493c");
  for (let i = 0; i < 9; i++)
    model.box(
      0.146,
      0.543,
      0.035,
      -1.034 + i * 0.149,
      0.566,
      -0.909,
      i % 3 ? woodSlats : "#a88863",
    );
  model.box(1.45, 0.076, 0.562, -0.442, 1.034, -1.17, "#d9c7a6");
  model.box(0.794, 0.281, 0.38, -0.759, 1.202, -1.16, "#839899");
  model.box(0.804, 0.033, 0.4, -0.762, 1.346, -1.16, "#c0c9c0");
  model.box(0.804, 0.05, 0.4, -0.762, 1.063, -1.16, "#4c5b62");
  for (let c = 0; c < 5; c++) {
    const bx = -1.047 + c * 0.145;
    model.box(0.109, 0.021, 0.106, bx, 1.251, -0.969, "#c6cec3");
    model.ball(
      0.046,
      0.025,
      0.054,
      bx,
      1.278,
      -0.964,
      ["#b66079", "#d99e57", "#e0d1aa", "#a87860", "#c3a87a"][c],
    );
  }
  model.box(1.4, 0.67, 0.13, -0.03, 2.251, -3.51, "#4e4139");
  model.box(1.32, 0.072, 0.148, 0.002, 2.628, -0.315, "#594b3d");
  for (const u of [-0.73, 0.73]) {
    model.box(0.066, 1.899, 0.097, u, 1.277, -0.16, "#4e4037");
    model.rod(0.078, 0.042, u, 2.519, -1.74, "#e5d2a5", 12);
  }
  const room = model.mesh(material);
  room.position.set(x, 0, z);
  const board = lettering(
    1.26,
    0.53,
    ["LA TIENDA", "HELADOS"],
    "#514136",
    "#f4debc",
  );
  board.position.set(x - 0.027, 2.254, z - 3.426);
  const lintel = lettering(
    1.38,
    0.281,
    ["HELADOS LA TIENDA"],
    "#5c4a3e",
    "#efdbc3",
  );
  lintel.position.set(x, 2.604, z + 0.073);
  room.userData.id = board.userData.id = lintel.userData.id = "montesinos";
  site.add(room, board, lintel);
  const light = new T.PointLight("#ffd8a6", 3.35, 4.6, 1.6);
  light.position.set(x, 2.63, z - 0.85);
  light.layers.enableAll();
  site.add(light);
}

export function everydayModels(site, life) {
  const staticMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
  });
  const movingMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
  });
  const layer = new T.Group();
  site.add(layer);
  candles(site, staticMaterial);
  iceShop(site, staticMaterial);
  const carts = [life.bread, life.benignoBread].map(({ vendor }) =>
    animateBreadCart(movingMaterial, layer, vendor),
  );
  const { turntable, cup } = convent(site, movingMaterial, staticMaterial);
  const lerp = T.MathUtils.lerp;
  let oldTurn = 0,
    newTurn = 0;
  let lastStep = -1;
  return (alpha, step) => {
    if (lastStep !== step) {
      oldTurn = newTurn;
      newTurn = life.pitimas.service.turn;
      lastStep = step;
    }
    turntable.rotation.y = lerp(oldTurn, newTurn, alpha);
    cup.visible = life.pitimas.service.cup;
    for (const paint of carts) paint(alpha, step);
  };
}
