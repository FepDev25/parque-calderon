import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Raycaster, Vector3 } from "three";
import { benignoCommerce } from "../src/benigno-commerce.js";
import { benignoCommerceModels } from "../src/benigno-furniture.js";
import { benignoEspumillas, benignoWalks, galleryPoint, shineStands } from "../src/benigno-layout.js";
import { benignoWalkers, benignoWalkLevel } from "../src/benigno-life.js";
import { cathedralNorthPortal } from "../src/cathedral-layout.js";
import { espumillaMarket, trayCapacity } from "../src/espumillas.js";
import { everydayLife } from "../src/everyday-life.js";
import { buildSite } from "../src/model.js";
import { passageWall, santaAnaGallery, santaAnaRelief, terraceEntry } from "../src/santa-ana-layout.js";
import { streetLife } from "../src/street-life.js";
import { sidewalkHeight, streetPlan } from "../src/streets.js";
import { roadGraph, traffic } from "../src/traffic.js";

const data = JSON.parse(readFileSync(new URL("../public/data/site.json", import.meta.url)));
const streets = streetPlan(data.ways);

test("the two Benigno Malo walking routes clear the built openings and have continuous paving", () => {
  const site = buildSite(data, streets);
  site.updateMatrixWorld(true);
  function cast(a, b, objects = site.children) {
    const origin = site.localToWorld(new Vector3(...a));
    const delta = site.localToWorld(new Vector3(...b)).sub(origin);
    const ray = new Raycaster(origin, delta.clone().normalize(), 0, delta.length());
    return ray.intersectObjects(objects, false)[0];
  }
  const cathedral = site.children.filter(({ userData }) => userData.id === "nueva");
  const { x, z, radius, spring } = cathedralNorthPortal;
  for (const dx of [-1.25, 0, 1.25])
    assert.equal(cast([x + dx, 1.95, z - 1.4], [x + dx, 1.95, z + 3.6], cathedral), undefined);
  assert.ok(cast([x + radius + 0.55, 1.95, z - 1.4], [x + radius + 0.55, 1.95, z + 2], cathedral));
  assert.ok(cast([x, spring + radius + 0.4, z - 1.4], [x, spring + radius + 0.4, z + 2], cathedral));

  for (const { points } of benignoWalks) {
    for (const [i, a] of points.entries()) {
      const b = points[(i + 1) % points.length];
      for (const y of [0.63, 1.17, 1.73])
        assert.equal(cast([a[0], y, a[1]], [b[0], y, b[1]]), undefined, `${a} → ${b}`);
      const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.5);
      for (let j = 0; j < n; j++) {
        const point = a.map((v, k) => v + (b[k] - v) * j / n);
        const [px, pz] = point;
        const floor = cast([px, 0.83, pz], [px, 0, pz]);
        assert.ok(floor && Math.abs(floor.point.y - benignoWalkLevel(point)) < 0.04,
          `No walking surface at ${point}`);
      }
    }
  }

  const switchFurniture = benignoCommerceModels(site);
  site.updateMatrixWorld(true);
  for (const [shift, model] of [["shoes", "Sillón de betunero"], ["crafts", "Exhibidor de bisutería"], ["closed", null]]) {
    switchFurniture(shift);
    const furniture = site.children.filter((mesh) => mesh.visible && mesh.name);
    assert.deepEqual(furniture.map(({ name }) => name), model ? Array(3).fill(model) : []);
    for (const inset of [1.48, 2.08]) {
      const [ax, az] = galleryPoint(8, inset);
      const [bx, bz] = galleryPoint(29.7, inset);
      for (const y of [0.35, 0.63, 1.17, 1.73])
        for (const margin of [-0.23, 0.23])
          assert.equal(cast([ax + margin, y, az], [bx + margin, y, bz], furniture), undefined, shift);
    }
    const courtZ = 26.14;
    assert.equal(cast([-1.6, 1.2, courtZ], [-10.4, 1.2, courtZ], furniture), undefined, shift);
    if (shift === "shoes") {
      for (const { point: [sx, sz], direction, seat, footrest } of shineStands) {
        const cushion = cast([sx, 1.25, sz - direction * 0.346], [sx, 0, sz - direction * 0.346], furniture);
        const footplate = cast([sx + 0.112, 0.85, sz + direction * 0.16], [sx + 0.112, 0, sz + direction * 0.16], furniture);
        assert.ok(Math.abs(cushion.point.y - sidewalkHeight - seat) < 0.02);
        assert.ok(Math.abs(footplate.point.y - sidewalkHeight - footrest) < 0.01);
      }
    }
  }
});

test("walkers keep moving through both routes while independent stands make sales", () => {
  const flow = traffic(roadGraph(data.ways));
  const market = espumillaMarket();
  const northMarket = espumillaMarket(benignoEspumillas);
  const street = streetLife();
  const neighborhood = everydayLife(streets, flow);
  const commerce = benignoCommerce();
  const obstacles = [
    ...northMarket.people, ...street.people,
    ...neighborhood.benignoBread.people, ...neighborhood.candles.people,
    ...commerce.people,
  ];
  const { people, step } = benignoWalkers(obstacles);
  const positions = [...people, ...obstacles];
  const traversed = new Set();
  const dt = 1 / 24;
  for (let i = 0; i < 24 * 285; i++) {
    const wet = i < 24 * 90 ? 0 : 1;
    market.step(dt);
    northMarket.step(dt);
    street.step(dt, wet);
    neighborhood.step(dt, wet, 630);
    if (i === 24 * 130) commerce.clock(1080);
    commerce.step(dt, wet);
    step(dt, wet);
    if (i % 9) continue;
    if (i > 24 * 130) assert.ok(people.filter(({ walking }) => walking).length >= 16);
    for (const [index, person] of people.entries()) {
      const [x, z] = person.pos;
      if (x < -100 || (z > 55.38 && z < 96)) traversed.add(index);
      for (const other of positions) {
        if (other === person || other.active === false) continue;
        assert.ok(Math.hypot(x - other.pos[0], z - other.pos[1]) >= 0.419);
      }
    }
  }
  assert.equal(traversed.size, people.length);
  assert.notDeepEqual(northMarket.people[0].handoff, market.people[0].handoff);
  assert.ok(market.served > 3 && northMarket.served > trayCapacity);
  assert.ok(neighborhood.benignoBread.stats.sales > 8);
});

test("Santa Ana walkers keep clearing the Padre Aguirre turn after repeated laps", () => {
  const dt = 1 / 24;
  const porticoCount = benignoWalks[0].count;
  const ticks = 30 * 60 / dt;
  for (const wet of [0, 1]) {
    const { people, step } = benignoWalkers();
    const walkers = people.slice(porticoCount);
    const waiting = walkers.map(() => 0);
    const turns = walkers.map(() => 0);
    for (let tick = 0; tick < ticks; tick++) {
      step(dt, wet);
      for (const [i, { pos, prev, walking }] of walkers.entries()) {
        waiting[i] = pos[0] < -102 && !walking ? waiting[i] + dt : 0;
        assert.ok(
          waiting[i] < 2,
          `Walker ${i} stopped near Padre Aguirre at ${(tick + 1) * dt}s (wet=${wet})`,
        );
        if (prev[0] < -105 && pos[0] >= -105) turns[i]++;
      }
    }
    assert.ok(turns.every((count) => count >= 6), `Completed turns (wet=${wet}): ${turns}`);
  }
});

test("the daylight shoe routines and evening fittings repeat and switch cleanly on the clock", () => {
  const commerce = benignoCommerce(479);
  const active = () => commerce.people.filter(({ active }) => active);
  const dt = 1 / 24;
  assert.equal(commerce.shift, "closed");
  assert.equal(active().length, 0);
  assert.ok(commerce.clock(480));
  assert.equal(commerce.shift, "shoes");
  assert.equal(commerce.clock(1079), false);
  assert.equal(active().length, 5);
  const [worker] = active();
  const targets = new Set();
  const props = new Set();
  for (let tick = 0; tick < 24 * 54; tick++) {
    commerce.step(dt, 0);
    props.add(worker.prop);
    if (worker.exchange.amount === 1 && worker.prop === "brush")
      targets.add(worker.exchange.target[0]);
  }
  assert.equal(targets.size, 2);
  assert.ok(props.has("polishCloth") && props.has(undefined));
  assert.ok(commerce.clock(1080));
  assert.equal(commerce.shift, "crafts");
  assert.equal(active().length, 6);
  assert.equal(worker.active, false);
  assert.match(commerce.status("portal-crafts"), /Probando una pulsera/);
  let walking = 0;
  let fittings = 0;
  for (let tick = 0; tick < 24 * 60; tick++) {
    commerce.step(dt, 1);
    const people = active();
    walking += people.filter((p) => p.walking).length;
    fittings += people.filter((p) => p.prop === "bracelet").length;
    for (const [i, person] of people.entries()) {
      for (const other of people.slice(i + 1))
        assert.ok(Math.hypot(person.pos[0] - other.pos[0], person.pos[1] - other.pos[1]) >= 0.419);
    }
  }
  assert.ok(walking > 200 && fittings > 200);
  assert.ok(commerce.clock(0));
  assert.equal(active().length, 0);
  assert.ok(commerce.clock(630));
  assert.equal(active().length, 5);
  assert.equal(worker.prop, "brush");
});

test("Santa Ana has an open gallery, two sculpted figures and a recessed terrace entrance", () => {
  const site = buildSite(data, streets);
  site.updateMatrixWorld(true);
  const ray = new Raycaster();
  function hit(a, b, id) {
    const start = site.localToWorld(new Vector3(...a));
    const delta = site.localToWorld(new Vector3(...b)).sub(start);
    ray.set(start, delta.clone().normalize());
    ray.far = delta.length();
    const [first] = ray.intersectObjects(site.children.filter(({ userData }) => userData.id === id), false);
    return first && site.worldToLocal(first.point);
  }

  const { west, east, back, face, deck } = santaAnaGallery;
  const midBay = west + (east - west) / 18;
  const innerWall = hit([midBay, 1.37, face + 1.1], [midBay, 1.37, back - 0.25], "seminario");
  assert.ok(innerWall && innerWall.z < back + 0.27);
  const beam = hit([midBay, deck + 0.12, face - 0.9], [midBay, deck - 0.29, face - 0.9], "seminario");
  assert.ok(beam && Math.abs(beam.y - deck) < 0.02);
  const postX = west + (east - west) * 2 / 9;
  const post = hit([postX, 1.5, face + 1], [postX, 1.5, face - 0.21], "seminario");
  assert.ok(post && Math.abs(post.z - face) < 0.14);

  for (const [x, y] of [
    [santaAnaRelief.x + 0.04, santaAnaRelief.base + 1.685],
    [santaAnaRelief.x + 0.33, santaAnaRelief.base + 1.066],
  ]) {
    const wall = passageWall(x);
    const face = hit([x, y, wall - 1.9], [x, y, wall + 0.2], "nueva");
    assert.ok(face && face.z < wall - 0.30);
  }

  const { x } = terraceEntry;
  const wall = passageWall(x);
  const inside = hit([x + 0.059, 1.63, wall - 1], [x + 0.059, 1.63, wall + 2.1], "nueva");
  assert.ok(inside && inside.z > wall + 0.62, "stair visible between grille bars");
  const stair = hit([x, 2.13, wall + 1.03], [x, 0.6, wall + 1.03], "nueva");
  assert.ok(stair && stair.y > 0.93 && stair.y < 1.44);

  for (const item of site.children)
    if (item.userData.lowCount !== undefined) item.count = item.userData.lowCount;
  assert.ok(hit([postX, 1.5, face + 1], [postX, 1.5, face - 0.21], "seminario"));
  const bars = hit([x, 1.65, wall - 0.7], [x, 1.65, wall + 0.28], "nueva");
  assert.ok(bars && bars.z > wall + 0.12);
});
