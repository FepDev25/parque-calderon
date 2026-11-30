import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import {
  coneHandoff,
  espumillaMarket,
  trayCapacity,
} from "../src/espumillas.js";
import {
  movePose,
  pedestrianGraph,
  population,
  previousPose,
  strideLength,
  walkingPose,
} from "../src/simulation.js";
import {
  footPose,
  hipHeight,
  limbSolver,
  reachingArm,
  shin,
  streetHands,
  thigh,
  walkingArm,
} from "../src/pedestrian-pose.js";
import { pedestrianGeometry } from "../src/pedestrian-geometry.js";
import { streetPlan } from "../src/streets.js";
import { cathedralSucreTrees } from "../src/sucre-layout.js";

const dt = 1 / 24;

test("hair leaves the face clear from the front and at typical orbit angles", () => {
  const geometry = pedestrianGeometry();
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const head = new Mesh(geometry.head, material);
  const landmarks = [
    [0, 1.512],
    [-0.039, 1.556],
    [0.039, 1.556],
    [-0.037, 1.573],
    [0.037, 1.573],
    [0, 1.478],
  ];
  try {
    for (const cut of ["short", "long", "braid", "bun"]) {
      const hair = new Mesh(geometry[cut], material);
      for (const side of [-0.58, -0.31, 0, 0.31, 0.58]) {
        for (const elevation of [0, 0.28, 0.55, 0.8]) {
          const ray = new Raycaster(
            new Vector3(),
            new Vector3(-side, -elevation, -1).normalize(),
          );
          for (const [x, y] of landmarks) {
            ray.ray.origin.set(x + side, y + elevation, 1.091);
            const skin = ray.intersectObject(head)[0];
            const strand = ray.intersectObject(hair)[0];
            assert.ok(skin, "the ray must reach the face");
            assert.ok(
              !strand || strand.distance >= skin.distance,
              `${cut} covers the face at ${x}, ${y} from ${side}, ${elevation}`,
            );
          }
        }
      }
      const crown = new Raycaster(
        new Vector3(0, 1.655, 1),
        new Vector3(0, 0, -1),
      );
      assert.ok(
        crown.intersectObject(hair)[0]?.distance <
          crown.intersectObject(head)[0]?.distance,
      );
    }
  } finally {
    for (const mesh of Object.values(geometry)) mesh.dispose();
    material.dispose();
  }
});

test("walking keeps elbows forward, knees aligned and a low swing foot", () => {
  const shoulder = new Vector3(0.176, 1.25, 0.014);
  const elbow = new Vector3(),
    hand = new Vector3(),
    hip = new Vector3();
  const knee = new Vector3(),
    pole = new Vector3(),
    forward = new Vector3(0, 0, 1);
  const [left, right] = [new Vector3(), new Vector3()];
  const solve = limbSolver();
  const sagittalFlexion = (a, joint, b) =>
    (joint.z - a.z) * (b.y - joint.y) - (joint.y - a.y) * (b.z - joint.z);
  for (let i = 0; i < 120; i++) {
    const phase = i / 120,
      step = Math.PI * 2 * phase;
    for (const bag of [true, false]) {
      walkingArm(shoulder, elbow, hand, -Math.cos(step), 1, bag);
      assert.ok(sagittalFlexion(shoulder, elbow, hand) > 0);
      assert.ok(Math.abs(hand.z - shoulder.z) < 0.13);
    }
    const tilt = footPose(step, 1, -1, left);
    footPose(step + Math.PI, 1, 1, right);
    assert.ok(left.y <= 0.124 && Math.abs(tilt) <= 0.11);
    if (phase < 0.62) {
      assert.equal(left.y, 0.071);
      assert.ok(
        Math.abs(left.z + phase * strideLength - 0.31 * strideLength) < 1e-9,
      );
    }
    hip.set(-0.103, hipHeight(left, right), -0.024);
    solve(hip, left, thigh, shin, forward, knee);
    assert.ok(Math.abs(hip.distanceTo(knee) - thigh) < 1e-9);
    assert.ok(Math.abs(left.distanceTo(knee) - shin) < 1e-9);
    assert.ok(sagittalFlexion(hip, knee, left) < 0);
  }
  for (const target of [
    [0.19, 1.12, 0.445],
    [0.15, 1.19, 0.34],
    [0.22, 0.79, 0.08],
  ]) {
    hand.set(...target);
    reachingArm(solve, shoulder, elbow, hand, 1, pole);
    assert.ok(sagittalFlexion(shoulder, elbow, hand) > 0);
    assert.ok(Math.abs(shoulder.distanceTo(elbow) - 0.248) < 1e-9);
    assert.ok(Math.abs(hand.distanceTo(elbow) - 0.235) < 1e-9);
    assert.ok(hand.distanceTo(new Vector3(...target)) < 1e-8);
  }
});

test("photo, phone and greeting poses keep both elbows flexing forward throughout the gesture", () => {
  const solve = limbSolver();
  const elbow = new Vector3(),
    hand = new Vector3(),
    target = new Vector3(),
    pole = new Vector3();
  for (const [action, prop] of [
    ["photo", "camera"],
    ["photo", "phone"],
    ["check", "phone"],
    ["greet", undefined],
    ["talk", undefined],
  ]) {
    const seated = action === "greet" || action === "talk";
    const bob = seated ? -0.411 : 0;
    const seatBack = seated ? -0.366 : 0;
    for (const side of [-1, 1]) {
      const shoulder = new Vector3(side * 0.176, 1.25 + bob, 0.014 + seatBack);
      for (let tick = 0; tick <= 96; tick++) {
        const person = {
          action,
          prop,
          actionTime: tick / 24,
          actionDuration: 4,
        };
        walkingArm(shoulder, elbow, hand, 0, side, false);
        if (streetHands(person, side, hand, target, bob, seatBack))
          reachingArm(solve, shoulder, elbow, hand, side, pole);
        const flexion =
          (elbow.z - shoulder.z) * (hand.y - elbow.y) -
          (elbow.y - shoulder.y) * (hand.z - elbow.z);
        assert.ok(flexion > 0.005, `${action}, arm ${side}, frame ${tick}`);
        assert.ok(elbow.y < shoulder.y - 0.04);
      }
    }
  }
});

test("each seated pollera covers both knees from above and from the front", () => {
  const geometry = pedestrianGeometry();
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const solve = limbSolver();
  const ray = new Raycaster();
  const forward = new Vector3(0, 0, 1),
    down = new Vector3(0, -1, 0),
    back = new Vector3(0, 0, -1);
  const hip = new Vector3(),
    knee = new Vector3(),
    foot = new Vector3(),
    origin = new Vector3();
  for (const skirt of ["wine", "plum", "marigold", "teal"]) {
    const lap = new Mesh(geometry[skirt], material);
    lap.morphTargetInfluences[0] = 1;
    for (const height of [0.88, 1, 1.08]) {
      const hips = 0.445 / height;
      lap.position.set(0, hips - 0.856, -0.366);
      lap.updateMatrixWorld(true);
      for (const side of [-1, 1]) {
        hip.set(side * 0.103, hips, -0.39);
        footPose(0, 0, side, foot);
        solve(hip, foot, thigh, shin, forward, knee);
        for (const dx of [-0.035, 0, 0.035]) {
          ray.set(origin.copy(knee).add(new Vector3(dx, 0.4, 0.02)), down);
          assert.ok(
            ray.intersectObject(lap)[0]?.point.y > knee.y + 0.05,
            skirt,
          );
          ray.set(origin.copy(knee).add(new Vector3(dx, 0.02, 0.45)), back);
          assert.ok(
            ray.intersectObject(lap)[0]?.point.z > knee.z + 0.03,
            skirt,
          );
        }
      }
    }
  }
});

test("56 walkers keep circulating without a queue at the park junctions for ten minutes", () => {
  const { ways } = JSON.parse(
    readFileSync(new URL("../public/data/site.json", import.meta.url)),
  );
  const scene = population(pedestrianGraph(ways), 56);
  const slow = new Uint16Array(scene.people.length);
  for (let tick = 0; tick < 24 * 600; tick++) {
    scene.step(dt);
    if (tick % 8) continue;
    scene.people.forEach((a, index) => {
      if (a.wait > 0) assert.equal(a.b.links.length, 1);
      slow[index] = a.pace < 0.18 && a.wait <= 0 ? slow[index] + 1 : 0;
      assert.ok(
        slow[index] < 28,
        "one person held up for more than nine seconds",
      );
      let neighbours = 0;
      for (const b of scene.people) {
        if (a === b) continue;
        const separation = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1]);
        assert.ok(separation >= 0.419, "pedestrian footprints overlap");
        if (separation < 5) neighbours++;
      }
      assert.ok(neighbours < 11, "pedestrians bunch at a junction");
    });
  }
  assert.ok(scene.arrivals > 240, "the crowd keeps reaching its destinations");
});

test("a gait advances by distance and turns across the angle seam", () => {
  const walker = walkingPose([0, 0], Math.PI - 0.01);
  previousPose(walker);
  movePose(walker, dt, 0.125, -Math.PI + 0.03);
  assert.ok(Math.abs(walker.yaw - walker.prevYaw - 0.04) < 1e-8);
  assert.ok(walker.gait > 0);
  assert.ok(walker.stride > walker.prevStride);
  const stride = walker.stride;
  for (let i = 0; i < 24; i++) movePose(walker, dt, 0, walker.yaw);
  assert.equal(walker.walking, false);
  assert.ok(walker.gait < 0.001);
  assert.equal(walker.stride, stride);
});

test("the buyers share a FIFO and each handoff consumes exactly one cone", () => {
  const scene = espumillaMarket();
  const replay = espumillaMarket();
  const [vendor, ...buyers] = scene.people;
  const transactions = [];
  let waited = false;
  for (let i = 0; i < 24 * 210; i++) {
    const held = buyers.map((buyer) => buyer.cone);
    const sold = scene.served;
    const stock = vendor.stock;
    scene.step(dt);
    replay.step(dt);
    const occupied = buyers.filter(({ stage }) =>
      ["advance", "ordering", "serving"].includes(stage),
    );
    assert.ok(occupied.length <= 1);
    waited ||= buyers.some((buyer) => buyer.stage === "waiting");
    assert.ok(vendor.stock >= 0 && vendor.stock <= trayCapacity);
    const transferred = buyers.filter(
      (buyer, index) => !held[index] && buyer.cone,
    );
    assert.equal(scene.served - sold, transferred.length);
    if (transferred.length) {
      const [buyer] = transferred;
      assert.ok(buyer.serving >= coneHandoff);
      assert.equal(stock - vendor.stock, 1);
      transactions.push(buyer.profile);
    }
    if (i % 24 === 0) assert.deepEqual(scene.people, replay.people);
  }
  assert.ok(waited);
  assert.deepEqual(transactions.slice(0, 4), [
    "shopper",
    "student",
    "cholaDiaria",
    "olderShopper",
  ]);
  assert.ok(scene.served > trayCapacity);
});

test("the espumilla queue and its approaches fit the cathedral sidewalk", () => {
  const data = JSON.parse(
    readFileSync(new URL("../public/data/site.json", import.meta.url)),
  );
  const { walks, carriageways } = streetPlan(data.ways);
  function contains([x, z], polygon) {
    let inside = false;
    for (let i = 0; i < polygon.length; i++) {
      const [ax, az] = polygon[i];
      const [bx, bz] = polygon[(i + 1) % polygon.length];
      if (az > z !== bz > z && x < ax + ((bx - ax) * (z - az)) / (bz - az))
        inside = !inside;
    }
    return inside;
  }
  const scene = espumillaMarket();
  for (let i = 0; i < 24 * 110; i++) {
    scene.step(dt);
    if (i % 4) continue;
    const active = scene.people.filter((p) => p.active);
    for (const person of active) {
      const [x, z] = person.pos;
      for (const position of [
        [x, z],
        [x + 0.22, z],
        [x - 0.22, z],
        [x, z + 0.22],
        [x, z - 0.22],
      ]) {
        assert.ok(walks.some(({ points }) => contains(position, points)));
        assert.ok(
          !carriageways.some(({ points }) => contains(position, points)),
        );
      }
      assert.ok(
        !cathedralSucreTrees.some(
          (tree) =>
            Math.abs(tree.x - x) < tree.width / 2 + 0.22 &&
            Math.abs(tree.z - z) < tree.depth / 2 + 0.22,
        ),
      );
    }
    active.forEach((a, i) => {
      for (const b of active.slice(i + 1))
        assert.ok(Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1]) > 0.78);
    });
  }
});
