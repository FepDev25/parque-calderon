import * as T from "three";
import { seeded } from "./geography.js";
import { sidewalkHeight } from "./streets.js";
import { snackHandoff } from "./street-life.js";
import { strideLength } from "./simulation.js";
import { coneHandoff, conePickup } from "./espumillas.js";
import {
  bouquetHandoff,
  chairFlowerHandoff,
  flowerHandoff,
} from "./flower-trip.js";
import { pedestrianGeometry } from "./pedestrian-geometry.js";
import { profiles, parkWardrobe } from "./pedestrian-cast.js";
import {
  footPose,
  hipHeight,
  limbSolver,
  reachingArm,
  streetHands,
  gestureAmount,
  shin,
  thigh,
  walkingArm,
} from "./pedestrian-pose.js";

const complexions = [
  0xc69070, 0xa9694c, 0xd39c79, 0x9d624a, 0xb57b58, 0xdab095,
];
const hairColors = [0x302a29, 0x42312a, 0x231f1d, 0x532e23, 0x332c27];
const traySlots = [
  [-0.174, 0.288],
  [-0.06, 0.285],
  [0.055, 0.277],
  [0.172, 0.3],
  [0.062, 0.404],
  [-0.065, 0.42],
  [-0.175, 0.418],
];
const trayY = 1.102;
const coneY = trayY + 0.089;
const lerp = T.MathUtils.lerp;
const ease = T.MathUtils.smoothstep;

function shadowTexture() {
  const size = 32;
  const rgba = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2);
      const i = (y * size + x) * 4;
      rgba.set([34, 30, 26, Math.round(79 * (1 - ease(r, 0.12, 1)))], i);
    }
  }
  const texture = new T.DataTexture(rgba, size, size);
  texture.colorSpace = T.SRGBColorSpace;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function pedestrianModels(site, people, flowers) {
  const random = seeded(3021);
  const appearances = people.map((person, index) => ({
    base: person.profile ?? parkWardrobe[index % parkWardrobe.length],
    skin: complexions[Math.floor(random() * complexions.length)],
    hair: hairColors[Math.floor(random() * hairColors.length)],
    width: lerp(0.94, 1.065, random()),
    height: lerp(0.965, 1.037, random()),
    dye: lerp(0.87, 1.09, random()),
  }));
  const renderGroup = new T.Group();
  site.add(renderGroup);
  const model = pedestrianGeometry();
  model.shadow = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const regular = new T.MeshStandardMaterial({
    roughness: 0.91,
    vertexColors: true,
    side: T.DoubleSide,
  });
  const plain = new T.MeshStandardMaterial({ roughness: 0.91 });
  const regularLow = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const plainLow = new T.MeshLambertMaterial();
  const shadowMaterial = new T.MeshBasicMaterial({
    map: shadowTexture(),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const counts = new Map();
  const skirtPose = { morphTargetInfluences: [0] };
  const batches = {};
  for (const [part, geometry] of Object.entries(model)) {
    const material =
      part === "shadow"
        ? shadowMaterial
        : geometry.attributes.color
          ? regular
          : plain;
    const capacity =
      part === "arm" || part === "leg" ? 4 * people.length : 2 * people.length;
    const mesh = new T.InstancedMesh(geometry, material, capacity);
    if (geometry.morphAttributes.position) mesh.setMorphAt(0, skirtPose);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.count = 0;
    mesh.layers.set(1);
    mesh.frustumCulled = false;
    renderGroup.add(mesh);
    batches[part] = mesh;
  }
  const bodyMatrix = new T.Matrix4(),
    bodyShift = new T.Matrix4(),
    torsoBend = new T.Matrix4();
  const root = new T.Matrix4(),
    joint = new T.Matrix4(),
    combined = new T.Matrix4();
  const center = new T.Vector3(),
    scale = new T.Vector3(),
    axis = new T.Vector3();
  const up = new T.Vector3(0, 1, 0),
    origin = new T.Vector3();
  const world = new T.Vector3(),
    projected = new T.Vector3();
  const orient = new T.Quaternion(),
    rotation = new T.Quaternion();
  const skirtPivot = new T.Vector3(0, 0.87, 0);
  const sway = new T.Matrix4(),
    pivotInverse = new T.Matrix4().makeTranslation(0, -0.87, 0);
  const limbStart = new T.Vector3(),
    limbEnd = new T.Vector3(),
    bend = new T.Vector3();
  const forward = new T.Vector3(0, 0, 1),
    armPole = new T.Vector3();
  const feet = [new T.Vector3(), new T.Vector3()];
  const solve = limbSolver();
  const goal = new T.Vector3(),
    pickup = new T.Vector3(),
    grip = new T.Vector3(),
    leftGrip = new T.Vector3();
  const dye = new T.Color();
  const oldMatrix = new T.Matrix4();
  let low = false,
    oldCamera,
    oldZoom,
    oldHeight,
    oldStep;

  function write(part, matrix, color = 0xffffff) {
    const mesh = batches[part];
    const index = counts.get(part) ?? 0;
    mesh.setMatrixAt(index, matrix);
    mesh.setColorAt(index, dye.set(color));
    counts.set(part, index + 1);
  }
  function piece(
    part,
    x = 0,
    y = 0,
    z = 0,
    color = 0xffffff,
    sx = 1,
    sy = 1,
    sz = 1,
    pitch = 0,
  ) {
    center.set(x, y, z);
    scale.set(sx, sy, sz);
    rotation.setFromAxisAngle(axis.set(1, 0, 0), pitch);
    joint.compose(center, rotation, scale);
    write(part, combined.multiplyMatrices(root, joint), color);
  }
  function segment(part, a, b, radius, color) {
    axis.subVectors(b, a);
    const distance = axis.length();
    if (distance < 0.001) return;
    rotation.setFromUnitVectors(up, axis.multiplyScalar(1 / distance));
    center.addVectors(a, b).multiplyScalar(0.5);
    scale.set(radius, distance + 0.022, radius);
    joint.compose(center, rotation, scale);
    write(part, combined.multiplyMatrices(root, joint), color);
  }
  function atHandoff(
    x,
    z,
    y,
    yaw,
    width,
    height,
    handoff,
  ) {
    const dx = handoff[0] - x,
      dz = handoff[2] - z;
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    return goal.set(
      (dx * c - dz * s) / width,
      (handoff[1] - y) / height,
      dx * s + dz * c,
    );
  }

  function paint(alpha, camera, viewportHeight, playing, step) {
    const subjectHeight = camera.isPerspectiveCamera
      ? 14 * Math.tan(T.MathUtils.degToRad(camera.fov / 2))
      : camera.top - camera.bottom;
    const pixelsPerMeter = (viewportHeight * camera.zoom) / subjectHeight;
    const articulated = pixelsPerMeter > 9;
    const cull = pixelsPerMeter > 8;
    // A whole step moves roughly half a pixel in the wide view. Only
    // interpolate the appendages every frame once they are large enough to see.
    if (
      ((!playing || !articulated) && oldStep === step) &&
      oldCamera === camera &&
      oldZoom === camera.zoom &&
      oldHeight === viewportHeight &&
      (!cull || oldMatrix.equals(camera.matrixWorld))
    )
      return;
    oldCamera = camera;
    oldZoom = camera.zoom;
    oldHeight = viewportHeight;
    oldStep = step;
    oldMatrix.copy(camera.matrixWorld);
    const details = pixelsPerMeter > (low ? 22 : 15);
    counts.clear();
    const flowerExchange =
      flowers.buyer.profile === "wheelchair"
        ? chairFlowerHandoff
        : flowerHandoff;

    people.forEach((p, index) => {
      if (p.active === false) return;
      const appearance = appearances[index];
      const style = profiles[p.profile ?? appearance.base];
      const vendor = style.tray ? p : p.espumillaSeller;
      const service = vendor ? lerp(vendor.previousServing, vendor.serving, alpha) : 0;
      const x = lerp(p.prev[0], p.pos[0], alpha);
      const z = lerp(p.prev[1], p.pos[1], alpha);
      const y = lerp(
        p.prevHeight ?? p.height ?? sidewalkHeight,
        p.height ?? sidewalkHeight,
        alpha,
      );
      if (cull) {
        projected
          .copy(world.set(x, y + 0.85, z).applyMatrix4(site.matrixWorld))
          .project(camera);
        if (Math.abs(projected.x) > 1.25 || Math.abs(projected.y) > 1.29 ||
          projected.z < -1 || projected.z > 1)
          return;
      }
      const yaw = lerp(p.prevYaw, p.yaw, alpha);
      const stride = lerp(p.prevStride, p.stride, alpha);
      const gait = lerp(p.prevGait, p.gait, alpha);
      const width = style.shape[0] * appearance.width;
      const height = style.shape[1] * appearance.height;
      const rolling = style.wheelchair === true;
      const secondBag = p.profile === "shopper" && p.action;
      const leftPitch = footPose(stride, gait, -1, feet[0]);
      const rightPitch = footPose(stride + Math.PI, gait, 1, feet[1]);
      const seat = rolling
        ? 1
        : ease(lerp(p.previousSit ?? 0, p.sit ?? 0, alpha), 0, 1);
      const crouch = ease(
        lerp(p.previousCrouch ?? 0, p.crouch ?? 0, alpha),
        0,
        1,
      );
      const seatBack = (rolling ? -0.018 : -0.366) * seat;
      const seatHeight = rolling ? 0.512 : (p.seatHeight ?? 0.43) + 0.015;
      const hips =
        lerp(hipHeight(...feet), seatHeight / height, seat) -
        0.47 * crouch;
      const bob = hips - 0.856;
      const lean = (p.crouchedLean ?? 0.68) * crouch;
      const leanCos = Math.cos(lean);
      const leanSin = Math.sin(lean);
      if (rolling) {
        feet[0].set(-0.093, 0.174 / height, 0.475);
        feet[1].set(0.093, 0.174 / height, 0.475);
      } else if (p.footrest !== undefined) {
        for (const foot of feet)
          foot.set(foot.x, (p.footrest + 0.073) / height, 0.145);
      } else if (p.action === "shoeUp") {
        feet[0].y += 0.143 * seat;
        feet[0].z += 0.145 * seat;
      }
      const coat = dye.set(style.coat).multiplyScalar(appearance.dye).getHex();
      const skin = appearance.skin;
      origin.set(x, y, z);
      orient.setFromAxisAngle(up, yaw);
      root.compose(origin, orient, scale.set(width, height, 1));
      piece(
        "shadow",
        0,
        0.008,
        0.005,
        0xffffff,
        rolling ? 0.93 : 0.78,
        1,
        rolling ? 0.95 : 0.61,
      );
      if (rolling) {
        piece("wheelchair", 0, 0, 0, 0xffffff, 1 / width, 1 / height, 1);
        const spin = (stride * strideLength) / (2 * Math.PI * 0.324);
        for (const side of [-1, 1])
          piece(
            "chairWheel",
            (side * 0.317) / width,
            0.324 / height,
            0,
            0xffffff,
            1 / width,
            1 / height,
            1,
            spin,
          );
      }
      bodyMatrix.copy(root);
      root.multiply(bodyShift.makeTranslation(0, 0, seatBack));
      if (crouch > 0)
        root.multiply(
          torsoBend
            .makeRotationX(lean)
            .setPosition(0, hips * (1 - leanCos), -hips * leanSin),
        );
      piece(style.top, 0, bob, 0, coat, 1, 1, 1, style.lean ?? 0);
      if (style.apron) piece("apron", 0, bob, 0, style.apron);
      const look = p.look ?? 0;
      if (look) root.multiply(bodyShift.makeRotationY(look));
      piece("head", 0, bob, 0.04 * (style.lean ? 1 : 0), skin);
      piece(
        style.hair,
        0,
        bob,
        0.04 * (style.lean ? 1 : 0),
        style.gray ? 0x8d8582 : appearance.hair,
      );
      if (details)
        piece(
          style.glasses ? "glasses" : "face",
          0,
          bob,
          0.04 * (style.lean ? 1 : 0),
        );
      if (style.hat) piece("hat", 0, bob, 0);
      if (style.cap) piece("cap", 0, bob, 0);
      if (look) root.multiply(bodyShift.makeRotationY(-look));
      if (p.profile === "shutter" && articulated) piece("satchel", 0, bob, 0);
      if (style.collar && details) piece("collar", 0, bob, 0, 0xebe0cd);
      if (style.top === "hoodie") piece("hood", 0, bob, 0, coat);
      if (style.pack) piece("pack", 0, bob, 0);
      if (style.earrings && details) {
        piece("pendant", -0.101, 1.484 + bob, 0.019, 0xc49c5b);
        piece("pendant", 0.101, 1.484 + bob, 0.019, 0xc49c5b);
      }
      if (style.skirt) {
        rotation.setFromAxisAngle(
          axis.set(0, 0, 1),
          Math.sin(stride) * gait * 0.037,
        );
        center.copy(skirtPivot).add(axis.set(0, bob, 0));
        joint.compose(center, rotation, scale.set(1, 1, 1));
        sway.multiplyMatrices(joint, pivotInverse);
        skirtPose.morphTargetInfluences[0] = seat;
        batches[style.skirt].setMorphAt(
          counts.get(style.skirt) ?? 0,
          skirtPose,
        );
        write(style.skirt, combined.multiplyMatrices(root, sway));
        piece(style.shawl, 0, bob, 0);
      }

      root.copy(bodyMatrix);
      if (articulated && p.profile === "shoeshine" && p.crouchedLean === undefined)
        piece("shineKit", 0.04, 0.022, 0.41);
      for (const side of [-1, 1]) {
        const step = stride + (side === 1 ? Math.PI : 0);
        limbStart.set(side * 0.103, hips, -0.024 + seatBack);
        limbEnd.copy(feet[side === -1 ? 0 : 1]);
        const pants = style.pants ?? 0x57483f;
        if (articulated || seat > 0.08 || crouch > 0.08) {
          solve(limbStart, limbEnd, thigh, shin, forward, bend);
          if (!style.skirt || seat < 0.6)
            segment("leg", limbStart, bend, 0.155, pants);
          if (style.skirt) bend.lerp(limbEnd, 0.53 * seat);
          segment(
            "leg",
            bend,
            limbEnd,
            style.skirt ? 0.104 : 0.132,
            style.skirt ? skin : pants,
          );
        } else {
          segment("leg", limbStart, limbEnd, 0.14, style.skirt ? skin : pants);
        }
        piece(
          "shoe",
          limbEnd.x,
          limbEnd.y - 0.026,
          limbEnd.z,
          style.sneakers ? 0xd7cdb7 : 0x38302c,
          1,
          1,
          1,
          (side === -1 ? leftPitch : rightPitch) * (1 - seat),
        );

        const swing = -Math.cos(step - 0.22) * gait * (1 - seat);
        const carryingBag =
          style.bag && side === (p === flowers.buyer || style.cane ? 1 : -1);
        const carryingCloth = secondBag && side === 1;
        limbStart.set(
          side * 0.176,
          hips + 0.394 * leanCos - 0.014 * leanSin,
          seatBack + 0.394 * leanSin + 0.014 * leanCos,
        );
        walkingArm(
          limbStart,
          bend,
          grip,
          swing,
          side,
          carryingBag || carryingCloth,
        );
        let reach = style.tray;
        let bunch = false;
        if (articulated && p.action)
          reach = streetHands(p, side, grip, pickup, bob, seatBack) || reach;
        if (rolling) {
          const push = Math.sin(stride);
          grip.set(
            (side * 0.311) / width,
            (0.614 + Math.cos(stride) * 0.034 * gait) / height,
            -0.004 + push * 0.145 * gait,
          );
          reach = true;
        }
        if (p.prop === "snackTray" || p.offer || p.snack) {
          const offer = p.offer ?? 0;
          const handing = ease(offer, 0.32, 0.68) * (1 - ease(offer, 0.68, 1));
          const seller = p.prop === "snackTray";
          if (seller && side === 1) {
            grip.set(0.182, 1.052 + bob, 0.326);
            reach = true;
          }
          if (seller ? side === -1 : side === 1) {
            if (seller)
              grip.lerp(
                pickup.set(-0.11, 1.177 + bob, 0.33),
                ease(offer, 0, 0.31) * (1 - ease(offer, 0.68, 1)),
              );
            else if (p.snack) grip.set(0.12, 1.01 + bob, 0.245);
            if (handing)
              grip.lerp(
                atHandoff(x, z, y, yaw, width, height, snackHandoff),
                handing,
              );
            reach = offer > 0 || p.snack;
          }
        }
        if (p.profile === "florist") {
          const progress = lerp(p.previousServing, p.serving, alpha);
          const gather = ease(progress, 0, 0.17);
          const wrapping =
            Math.sin(progress * Math.PI * 11) *
            (1 - ease(progress, 0.58, 0.7)) *
            gather;
          if (side === 1) {
            pickup.set(0.158, 1.066 + wrapping * 0.025, 0.275);
            atHandoff(x, z, y, yaw, width, height, flowerExchange);
            grip.lerp(pickup, gather * (1 - ease(progress, bouquetHandoff, 1)));
            grip.lerp(
              goal,
              ease(progress, 0.58, bouquetHandoff) *
                (1 - ease(progress, bouquetHandoff, 1)),
            );
            bunch = progress >= 0.16 && progress < bouquetHandoff;
          } else {
            grip.lerp(
              pickup.set(
                -0.026,
                1.068 + wrapping * 0.04,
                0.32 + wrapping * 0.04,
              ),
              gather * (1 - ease(progress, 0.55, 0.69)),
            );
          }
          reach = progress > 0;
        }
        if (p === flowers.buyer && side === -1) {
          const progress = lerp(p.previousServing, p.serving, alpha);
          if (p.bouquet && (!rolling || progress > 0))
            grip.set(-0.197, 1.026 + bob, 0.228);
          if (progress > 0) {
            atHandoff(x, z, y, yaw, width, height, flowerExchange);
            grip.lerp(
              goal,
              ease(progress, 0.57, bouquetHandoff) *
                (1 - ease(progress, bouquetHandoff, 1)),
            );
          }
          bunch =
            p.bouquet &&
            (p.serving === 0 || progress >= bouquetHandoff) &&
            (!rolling || p.serving > 0);
          reach = rolling || progress > 0 || bunch;
        }
        if (p.profile === "floristWest" && side === 1) {
          grip.set(0.195, 1.05, 0.25);
          reach = bunch = true;
        }
        if (side === -1 && style.cane) {
          grip.set(-0.232, 0.794 + bob, 0.1 + swing * 0.081);
          reach = true;
        }
        if (style.tray) {
          if (side === 1) grip.set(0.205, trayY - 0.016, 0.343);
          else {
            const [sx, sz] = traySlots[vendor.slot];
            pickup.set(sx, coneY, sz);
            atHandoff(x, z, y, yaw, width, height, vendor.handoff);
            if (service < conePickup)
              grip.lerp(pickup, ease(service, 0, conePickup));
            else if (service < coneHandoff)
              grip
                .copy(pickup)
                .lerp(goal, ease(service, conePickup, coneHandoff));
            else grip.lerp(goal, 1 - ease(service, coneHandoff, 1));
          }
        } else if (p.espumillaSeller && side === 1) {
          const progress = lerp(p.previousServing, p.serving, alpha);
          if (p.cone) {
            grip.set(0.211, 1.011 + bob, 0.245);
            reach = true;
          }
          if (p.stage === "serving") {
            reach = true;
            atHandoff(x, z, y, yaw, width, height, vendor.handoff);
            const reaching =
              progress <= coneHandoff
                ? ease(progress, 0.29, coneHandoff)
                : 1 - ease(progress, coneHandoff, 1);
            grip.lerp(goal, reaching);
          }
        }
        if (p.prop === "breadCart") {
          grip.set(side * 0.165 / width, 0.95 / height, 0.326);
          reach = true;
        }
        const exchange = p.exchange;
        const holdsItem = p.handItem && side === (p.itemHand ?? 1);
        if (holdsItem && p.prop !== "breadCart") {
          const drink = p.action === "sip" ? gestureAmount(p) : 0;
          grip.set(side * (0.17 - 0.065 * drink), 0.99 + bob + 0.37 * drink,
            0.24 + seatBack + 0.058 * drink);
          reach = true;
        }
        if (exchange?.hand === side) {
          grip.lerp(atHandoff(x, z, y, yaw, width, height, exchange.target),
            lerp(exchange.previous, exchange.amount, alpha));
          reach = true;
        }
        if (reach) reachingArm(solve, limbStart, bend, grip, side, armPole);
        if (articulated || reach) {
          segment("arm", limbStart, bend, 0.127, coat);
          const sleeve = style.top === "shirt" ? skin : coat;
          segment(
            "arm",
            bend,
            limbEnd.copy(bend).lerp(grip, 0.89),
            0.107,
            sleeve,
          );
          piece("hand", grip.x, grip.y, grip.z, style.gloves ? 0x5b6355 : skin);
        } else {
          segment("arm", limbStart, grip, 0.106, coat);
        }
        if (carryingBag && !bunch && p.action !== "rest")
          piece(
            "bag",
            grip.x,
            grip.y,
            grip.z,
            0xffffff,
            1,
            1,
            1,
            swing * 0.055,
          );
        if (holdsItem) piece(p.handItem, grip.x, grip.y, grip.z);
        if (carryingCloth && p.action !== "rest")
          piece("clothBag", grip.x, grip.y, grip.z, 0xffffff, 0.85, 0.88, 1);
        if (
          articulated &&
          side === -1 &&
          ["lunch", "basket", "watering"].includes(p.prop)
        )
          piece(
            p.prop,
            grip.x,
            grip.y,
            grip.z,
            0xffffff,
            1,
            1,
            1,
            p.action === "water"
              ? 0.45 + 0.12 * Math.sin(p.actionTime * 3.1)
              : swing * 0.06,
          );
        if (articulated && (p.prop === "camera" || p.prop === "phone")) {
          const twoHands = p.action === "photo" || p.action === "check";
          if (side === -1) leftGrip.copy(grip);
          else {
            const lift = twoHands ? gestureAmount(p) : 0;
            pickup.copy(grip).lerp(leftGrip, 0.5 * lift);
            piece(
              p.prop,
              pickup.x,
              pickup.y + 0.024 * lift,
              pickup.z,
              0xffffff,
              1,
              1,
              1,
              p.action === "check" ? -0.32 * lift : 0,
            );
          }
        }
        if (articulated && side === 1 && (p.prop === "brush" || p.prop === "polishCloth"))
          piece(p.prop, grip.x, grip.y, grip.z);
        if (articulated && side === -1 && p.prop === "bracelet")
          piece("bracelet", grip.x, grip.y - 0.015, grip.z - 0.029);
        if (articulated && p.action === "show" && side === 1)
          piece("trinket", grip.x, grip.y, grip.z);
        if (articulated && p.prop === "broom" && side === 1)
          piece(
            "broom",
            grip.x,
            grip.y,
            grip.z,
            0xffffff,
            1,
            grip.y / 0.969,
            1,
            p.action === "sweep" ? 0.13 : 0.06,
          );
        if (articulated && p.prop === "shawlFold" && side === -1)
          piece("shawlFold", grip.x, grip.y, grip.z);
        if (
          articulated &&
          ((p.prop === "snackTray" &&
            side === -1 &&
            p.offer > 0.29 &&
            p.offer < 0.68) ||
            (p.snack && side === 1))
        )
          piece("snack", grip.x, grip.y, grip.z);
        if (side === -1 && style.cane)
          piece("cane", grip.x, grip.y, grip.z, 0xffffff, 1, grip.y / 0.8, 1);
        if (bunch)
          piece("bouquet", grip.x, grip.y, grip.z, 0xffffff, 1, 1, 1, 0.18);
        if (p.bucket && side === -1)
          piece(
            "pail",
            grip.x,
            grip.y,
            grip.z,
            0xffffff,
            1,
            1,
            1,
            swing * 0.08,
          );
        if (
          style.tray &&
          side === -1 &&
          service >= conePickup &&
          service < coneHandoff
        )
          piece(vendor.slot % 2 ? "pink" : "vanilla", grip.x, grip.y, grip.z);
        if (
          side === 1 &&
          p.cone &&
          (p.stage !== "serving" || service >= coneHandoff)
        )
          piece(p.flavor, grip.x, grip.y, grip.z);
      }
      if (rolling && p.bouquet && !p.serving)
        piece("bouquet", -0.03, 0.715 / height, 0.306, 0xffffff, 1, 1, 1, 0.63);
      if (p.action === "rest" && style.bag) {
        piece("bag", 0.36, 0.422, -0.026, 0xffffff, 0.92, 1, 0.91);
        if (secondBag)
          piece("clothBag", 0.61, 0.37, -0.02, 0xffffff, 0.85, 0.88, 1);
      }
      if (articulated && p.prop === "groceryCart")
        piece("groceryCart", 0, 0, 0.42, 0xffffff, 1 / width, 1 / height, 1);
      if (articulated && p.prop === "parcel")
        piece(
          "parcel",
          0,
          (p.action === "deliver" ? 1.12 : 1.005) + bob,
          p.action === "deliver" ? 0.411 : 0.27,
        );
      if (articulated && p.prop === "newspaper")
        piece(
          "newspaper",
          0,
          1.13 +
            bob -
            (p.action === "fold" ? Math.min(0.13, p.actionTime * 0.05) : 0),
          0.304 + seatBack,
          0xffffff,
          1,
          1,
          1,
          -0.17,
        );
      if (p.prop === "snackTray") piece("snackTray", 0, 1.065 + bob, 0.344);
      if (style.tray) {
        piece("tray", 0, trayY, 0.365);
        traySlots.forEach(([tx, tz], slot) => {
          const pickedUp = slot === vendor.slot && service >= conePickup;
          if (!pickedUp && slot >= traySlots.length - vendor.stock)
            piece(slot % 2 ? "pink" : "vanilla", tx, coneY, tz);
        });
      }
    });
    for (const [part, mesh] of Object.entries(batches)) {
      mesh.count = counts.get(part) ?? 0;
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      if (mesh.morphTexture) mesh.morphTexture.needsUpdate = true;
    }
  }

  return {
    paint,
    quality(basic) {
      low = basic;
      oldZoom = undefined;
      for (const mesh of Object.values(batches)) {
        if (mesh.material === shadowMaterial) continue;
        mesh.material = mesh.geometry.attributes.color
          ? low
            ? regularLow
            : regular
          : low
            ? plainLow
            : plain;
      }
    },
  };
}
