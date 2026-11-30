import { salonFront } from "./sucre-layout.js";
import { carmenFront } from "./flores-layout.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { curbAnchor, signals } from "./street-fixtures.js";
import { roadHeight, sidewalkLevel } from "./streets.js";
import { corderoArcade } from "./cordero-frontage.js";

const metal = "#40554d";
const shell = "#262c2d";
const off = ["#4f1d1a", "#51401d", "#1e4c35"].map((c) => new T.Color(c));
const on = ["#ff4930", "#ffc247", "#43efa0"].map((c) => new T.Color(c));
const aspects = ["red", "amber", "green"];

function signTexture(kind, text, arrow) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  const blue = ["street", "parking", "destination", "display"].includes(kind);
  ctx.fillStyle = blue ? "#233b52" : "#eee9d9";
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = blue ? "#eee9d9" : "#30332f";
  ctx.lineWidth = 7;
  ctx.strokeRect(9, 9, 494, 174);
  ctx.fillStyle = ctx.strokeStyle;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (kind === "oneWay") {
    ctx.save();
    ctx.translate(256, 96);
    ctx.scale(arrow, 1);
    ctx.beginPath();
    for (const [i, [x, y]] of [
      [-211, -49],
      [132, -49],
      [132, -78],
      [217, 0],
      [132, 78],
      [132, 49],
      [-211, 49],
    ].entries())
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#eee9d9";
    ctx.font = "bold 58px sans-serif";
    ctx.fillText("UNA VÍA", 250, 101);
  } else if (kind === "house") {
    ctx.font = "34px Georgia";
    ctx.fillText("◆", 256, 44);
    ctx.font = "bold 43px Georgia";
    ctx.fillText("CASA DEL PARQUE", 256, 112, 445);
  } else if (kind === "historic") {
    ctx.font = "bold 59px Georgia";
    ctx.fillText(text, 256, 99, 447);
  } else if (kind === "destination") {
    ctx.font = "bold 33px sans-serif";
    for (const [i, line] of [
      "• Zona Militar",
      "• Santo Domingo",
      "• Ruta artesanal",
    ].entries())
      ctx.fillText(line, 254, 49 + i * 46, 440);
  } else if (kind === "display") {
    ctx.font = "bold 47px sans-serif";
    ctx.fillText("CENTRO HISTÓRICO", 256, 55, 440);
    ctx.font = "35px sans-serif";
    ctx.fillText("PARQUE CALDERÓN", 256, 126, 440);
  } else if (kind === "noParking") {
    ctx.font = "bold 112px sans-serif";
    ctx.fillText("E", 256, 98);
    ctx.strokeStyle = "#a4453c";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(256, 96, 66, 0, Math.PI * 2);
    ctx.moveTo(209, 49);
    ctx.lineTo(303, 143);
    ctx.stroke();
  } else if (kind === "parking") {
    ctx.beginPath();
    ctx.arc(256, 72, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = "bold 74px sans-serif";
    ctx.fillText("E", 256, 76);
    ctx.font = "bold 30px sans-serif";
    ctx.fillText("ESTACIONAMIENTO", 256, 151);
  } else {
    ctx.font = "26px sans-serif";
    ctx.fillText("CUENCA", 256, 46);
    ctx.font = "bold 52px sans-serif";
    ctx.fillText(text, 256, 113, 434);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildStreetFurniture(site, streets, roads, flow) {
  const batches = new Map();
  const lamps = [];
  const signs = new T.Group();
  signs.name = "Placas y señales del centro histórico";
  site.add(signs);

  function solid(geometry, color, x, y, z, yaw = 0) {
    geometry.rotateY(yaw).translate(x, y, z);
    if (!batches.has(color)) batches.set(color, []);
    batches.get(color).push(geometry);
  }
  const box = (color, x, y, z, w, h, d, yaw) =>
    solid(new T.BoxGeometry(w, h, d), color, x, y, z, yaw);
  const post = (x, y, z, h, r, color = metal) =>
    solid(new T.CylinderGeometry(r * 0.93, r, h, 10), color, x, y + h / 2, z);
  function board(x, y, z, yaw, width, height, kind, text = "", arrow = 1) {
    box(metal, x, y, z, width + 0.025, height + 0.025, 0.034, yaw);
    const face = new T.Mesh(
      new T.PlaneGeometry(width, height),
      new T.MeshStandardMaterial({
        map: signTexture(kind, text, arrow),
        roughness: 0.84,
      }),
    );
    face.position.set(x + Math.sin(yaw) * 0.018, y, z + Math.cos(yaw) * 0.018);
    face.rotation.y = yaw;
    signs.add(face);
  }

  const lanes = new Map(roads.lanes.map((lane) => [lane.key, lane]));
  for (const { poles } of signals) {
    for (const {
      curb,
      faces,
      cameras,
      cabinet,
      oneWay,
      destination,
      display,
    } of poles) {
      const {
        point: [x, z],
        tangent,
      } = curbAnchor(streets.curbs, curb, 0.58);
      const ground = sidewalkLevel([x, z]);
      post(x, ground, z, 0.115, 0.122);
      post(x, ground, z, cameras ? 6.6 : 3.64, 0.072);
      if (cabinet) {
        const p = curbAnchor(streets.curbs, curb, 1.52).point;
        const yaw = -Math.atan2(tangent[1], tangent[0]);
        box("#70766a", p[0], ground + 0.081, p[1], 0.53, 0.162, 0.38, yaw);
        box("#515957", p[0], ground + 0.59, p[1], 0.46, 0.86, 0.31, yaw);
      }
      for (const id of faces) {
        const lane = lanes.get(id);
        if (!lane) continue;
        const p = lane.line.points.at(-2);
        const heading = Math.atan2(p[0] - lane.b.p[0], p[1] - lane.b.p[1]);
        const sx = Math.cos(heading),
          sz = -Math.sin(heading);
        const dx = Math.sin(heading),
          dz = Math.cos(heading);
        const hx = x + sx * 0.23,
          hz = z + sz * 0.23;
        const center = ground + 3.03;
        for (const y of [center - 0.42, center + 0.42])
          box(
            metal,
            x + sx * 0.12,
            y,
            z + sz * 0.12,
            0.29,
            0.052,
            0.075,
            heading,
          );
        box(shell, hx, center, hz, 0.312, 0.91, 0.22, heading);
        for (let i = 0; i < 3; i++) {
          const y = center + (1 - i) * 0.28;
          const geo = new T.CylinderGeometry(
            0.118,
            0.116,
            0.15,
            12,
            1,
            true,
            -Math.PI / 2,
            Math.PI,
          );
          geo.rotateX(-Math.PI / 2);
          solid(geo, shell, hx + dx * 0.182, y, hz + dz * 0.182, heading);
          lamps.push({
            id,
            i,
            heading,
            x: hx + dx * 0.119,
            y,
            z: hz + dz * 0.119,
          });
        }
        if (destination)
          board(
            x + sx * 0.48,
            ground + 2.45,
            z + sz * 0.48,
            heading,
            0.94,
            0.46,
            "destination",
          );
        if (display) {
          const p = curbAnchor(streets.curbs, [-108.55, 6.3], 1.55).point;
          post(p[0], ground, p[1], 0.55, 0.1, shell);
          board(p[0], ground + 1.29, p[1], heading, 0.7, 1.5, "display");
        }
        if (oneWay) {
          const outgoing = lane.b.out.find((next) => next.name !== lane.name);
          const end = outgoing?.line.points.at(-1);
          const arrow =
            end && (end[0] - lane.b.p[0]) * sx + (end[1] - lane.b.p[1]) * sz < 0
              ? -1
              : 1;
          board(
            x + dx * 0.1,
            ground + 2.31,
            z + dz * 0.1,
            heading,
            0.83,
            0.304,
            "oneWay",
            "",
            arrow,
          );
        }
        for (let i = 0; i < (cameras ?? 0); i++) {
          const y = ground + 6.5 - i * 0.57;
          const arm = lane.name === "Simón Bolívar" ? 2.25 - i * 0.54 : 1.55;
          // Reach over the lane from whichever side of the approach holds the pole.
          const side =
            (lane.b.p[0] - x) * sx + (lane.b.p[1] - z) * sz < 0 ? -1 : 1;
          box(
            metal,
            x + (sx * side * arm) / 2,
            y,
            z + (sz * side * arm) / 2,
            arm,
            0.045,
            0.052,
            heading,
          );
          box(
            "#d0cebf",
            x + sx * side * arm,
            y + 0.088,
            z + sz * side * arm,
            0.13,
            0.17,
            0.26,
            heading,
          );
          box(
            shell,
            x + sx * side * arm + dx * 0.135,
            y + 0.082,
            z + sz * side * arm + dz * 0.135,
            0.095,
            0.094,
            0.024,
            heading,
          );
        }
      }
    }
  }

  for (const [curb, yaw, height, text] of [
    [[3.55, 3.5], Math.PI, 2.49, "Benigno Malo"],
    [[98.07, 109.3], 0, 2.49, "Luis Cordero"],
    [[-104.87, 101.04], -Math.PI / 2, 1.89, "Mariscal Sucre"],
  ]) {
    const {
      point: [x, z],
    } = curbAnchor(streets.curbs, curb, 0.58);
    board(
      x + Math.sin(yaw) * 0.095,
      sidewalkLevel([x, z]) + height,
      z + Math.cos(yaw) * 0.095,
      yaw,
      0.81,
      0.3,
      "street",
      text,
    );
  }
  {
    const {
      point: [x, z],
    } = curbAnchor(streets.curbs, [34, 113], 1.1);
    const y = sidewalkLevel([x, z]);
    post(x, y, z, 2.06, 0.042);
    board(x, y + 1.93, z - 0.05, Math.PI, 0.62, 0.38, "parking");
  }
  // The side front at Flores carries a no-parking plate above the shop bays.
  board(-102.19, 2.82, 95.5, -Math.PI / 2, 0.58, 0.41, "noParking");

  board(
    corderoArcade(20.4) - 0.028,
    2.68,
    20.4,
    -Math.PI / 2 + 0.026,
    0.89,
    0.33,
    "house",
  );

  board(
    -27.2,
    4.14,
    salonFront(-27.2) - 0.143,
    Math.PI,
    1.65,
    0.3,
    "historic",
    "SALÓN DEL PUEBLO",
  );
  {
    const canvas = document.createElement("canvas");
    canvas.width = 384;
    canvas.height = 136;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#706957";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "48px 'Arial Narrow', sans-serif";
    ctx.letterSpacing = "4px";
    ctx.fillText("SANTUARIO", 192, 37, 360);
    ctx.fillText("MARIANO", 192, 102, 360);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const letters = new T.Mesh(new T.PlaneGeometry(3.46, 1.22),
      new T.MeshStandardMaterial({ map, alphaTest: 0.25, roughness: 0.88 }));
    letters.position.set(carmenFront.x, 9.67, carmenFront.z - 0.014);
    letters.rotation.y = carmenFront.yaw;
    signs.add(letters);
  }
  board(160.9, 3.47, 117.13, Math.PI, 2.82, 0.82, "historic", "TEATRO SUCRE");

  // Utility covers sit just above the setts to keep the road surface intact.
  for (const [x, z] of [
    [2.2, 109.5],
    [3.45, 108.1],
    [-112.9, 2.5],
    [102.4, 111.2],
  ]) {
    solid(
      new T.CylinderGeometry(0.31, 0.31, 0.021, 18),
      "#444641",
      x,
      roadHeight + 0.01,
      z,
    );
    const ring = new T.TorusGeometry(0.245, 0.011, 5, 20);
    ring.rotateX(-Math.PI / 2);
    solid(ring, "#73736a", x, roadHeight + 0.02, z);
  }
  // Recessed storm inlets beside the setts in the photographed corners.
  for (const target of [
    [-2, 102],
    [98.2, 105],
    [-101.5, 101.4],
    [94.5, 8.4],
  ]) {
    const {
      point: [x, z],
      tangent: [tx, tz],
    } = curbAnchor(streets.curbs, target, -0.23);
    const yaw = -Math.atan2(tz, tx);
    box("#444641", x, 0.114, z, 0.64, 0.015, 0.33, yaw);
    for (let i = -3; i <= 3; i++)
      box(
        "#73736a",
        x + tx * i * 0.075,
        0.124,
        z + tz * i * 0.075,
        0.022,
        0.012,
        0.29,
        yaw,
      );
  }

  for (const [color, shapes] of batches) {
    const mesh = new T.Mesh(
      mergeGeometries(shapes),
      new T.MeshStandardMaterial({ color, roughness: 0.8, side: T.DoubleSide }),
    );
    for (const shape of shapes) shape.dispose();
    mesh.castShadow = mesh.receiveShadow = true;
    site.add(mesh);
  }

  const lenses = new T.InstancedMesh(
    new T.CircleGeometry(0.092, 16),
    new T.MeshBasicMaterial({ toneMapped: false, fog: true }),
    lamps.length,
  );
  lenses.name = "Luces de los semáforos";
  lenses.layers.set(1);
  const dummy = new T.Object3D();
  for (const [j, { x, y, z, heading, i }] of lamps.entries()) {
    dummy.position.set(x, y, z);
    dummy.rotation.y = heading;
    dummy.updateMatrix();
    lenses.setMatrixAt(j, dummy.matrix);
    lenses.setColorAt(j, off[i]);
  }
  site.add(lenses);
  const previous = new Map();
  const ids = new Set(lamps.map(({ id }) => id));
  const changed = new Map();
  return function paintSignals() {
    changed.clear();
    for (const id of ids) {
      const aspect = flow.signalAspect(id);
      if (previous.get(id) !== aspect) {
        previous.set(id, aspect);
        changed.set(id, aspect);
      }
    }
    if (!changed.size) return;
    for (const [j, { id, i }] of lamps.entries())
      if (changed.has(id))
        lenses.setColorAt(j, changed.get(id) === aspects[i] ? on[i] : off[i]);
    lenses.instanceColor.needsUpdate = true;
  };
}
