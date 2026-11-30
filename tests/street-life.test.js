import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Raycaster, Vector3 } from "three";
import { espumillaMarket } from "../src/espumillas.js";
import { worldPoint } from "../src/geography.js";
import { buildSite } from "../src/model.js";
import { parkBenches } from "../src/park-layout.js";
import { cast, profiles } from "../src/pedestrian-cast.js";
import { pedestrianGraph, population } from "../src/simulation.js";
import { streetLife } from "../src/street-life.js";
import { streetPlan } from "../src/streets.js";

const data = JSON.parse(
  readFileSync(new URL("../public/data/site.json", import.meta.url)),
);
const dt = 1 / 24;
const gap = (a, b) => Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1]);

test("the cast has 32 distinct profiles and the street routines keep their space and repeat", () => {
  assert.equal(new Set(cast).size, 32);
  for (const id of cast)
    assert.ok(
      profiles[id]?.shape.every((n) => n > 0),
      id,
    );
  const routine = streetLife();
  const streets = streetPlan(data.ways);
  const graph = pedestrianGraph(data.ways, streets.parkBoundary);
  const park = population(graph, 46);
  const visible = new Set();
  const actions = new Set();
  let saleMoments = 0,
    pairedSeats = false;
  for (let tick = 0; tick < 24 * 180; tick++) {
    const sales = routine.sold;
    routine.step(dt, tick >= 24 * 100 ? 1 : 0);
    park.step(dt);
    if (routine.sold > sales) {
      const vendor = routine.people.find((p) => p.action === "sell");
      const customer = routine.people.find((p) => p.snack);
      assert.ok(vendor && customer && gap(vendor, customer) < 1);
      assert.ok(vendor.offer >= 0.68);
      saleMoments++;
    }
    if (tick % 8) continue;
    for (const p of routine.people) {
      visible.add(p.profile);
      actions.add([p.profile, p.action, p.prop].join("/"));
      assert.ok(p.sit >= 0 && p.sit <= 1);
      for (const other of [...routine.people, ...park.people])
        if (p !== other)
          assert.ok(gap(p, other) >= 0.415, `${p.profile} at ${tick / 24}s`);
    }
    const friends = routine.people.filter((p) =>
      ["cholaFriend", "friend"].includes(p.profile),
    );
    pairedSeats ||= friends.every((person) => person.sit > 0.96);
  }
  assert.ok(park.arrivals > 50);
  assert.ok(saleMoments > 2);
  assert.ok(pairedSeats);
  assert.deepEqual(
    cast.filter((id) => !visible.has(id)),
    [
      "cholaFlores",
      "student",
      "parent",
      "wheelchair",
      "vendor",
      "florist",
      "floristWest",
      "flowerHelper",
      "passenger",
    ],
  );
  for (const activity of [
    "reader/read/newspaper",
    "shopper/rest/",
    "shutter/photo/camera",
    "courier/deliver/parcel",
    "artisan/show/basket",
    "shopkeeper/sweep/broom",
    "gardener/water/watering",
    "shoeshine/shine/brush",
    "trolley/walk/groceryCart",
  ])
    assert.ok(actions.has(activity), activity);
});

test("feet and wheels of the street cast rest on the rendered pavement", () => {
  const life = streetLife();
  const site = buildSite(data, streetPlan(data.ways));
  site.updateMatrixWorld(true);
  const ray = new Raycaster();
  const up = new Vector3();
  const down = new Vector3(0, -1, 0);
  for (let tick = 0; tick < 24 * 65; tick++) {
    life.step(dt);
    if (tick % 66) continue;
    for (const person of life.people) {
      const [x, z] = worldPoint(person.pos);
      ray.set(up.set(x, person.height + 0.9, z), down);
      const floor = ray.intersectObject(site, true)[0]?.point.y;
      assert.ok(
        Math.abs(floor - person.height) < 0.07,
        `${person.profile} at ${person.pos.join(",")}`,
      );
    }
  }
});

test("the low-quality geometry retains the seats occupied by the cast", () => {
  const site = buildSite(data, streetPlan(data.ways));
  for (const item of site.children)
    if (item.userData.lowCount !== undefined)
      item.count = item.userData.lowCount;
  site.updateMatrixWorld(true);
  const ray = new Raycaster();
  const down = new Vector3(0, -1, 0);
  for (const i of [0, 23, 24, 25]) {
    const [x, z, heading] = parkBenches[i];
    const yaw = (heading * Math.PI) / 180;
    const [wx, wz] = worldPoint([
      x + 0.1 * Math.sin(yaw),
      z + 0.1 * Math.cos(yaw),
    ]);
    ray.set(new Vector3(wx, 0.9, wz), down);
    const seat = ray.intersectObject(site, true)[0]?.point.y;
    assert.ok(seat > 0.72 && seat < 0.78, `bench ${i}`);
  }
});

test("a child stays with the adult through an espumilla purchase", () => {
  const market = espumillaMarket();
  let sawApproach = false,
    sawHandoff = false,
    sawDeparture = false;
  for (let tick = 0; tick < 24 * 180; tick++) {
    market.step(dt);
    const parent = market.people.find(
      (p) => p.active && p.profile === "parent",
    );
    assert.equal(market.companion.active, Boolean(parent));
    if (!parent) continue;
    assert.ok(gap(parent, market.companion) > 0.42);
    assert.ok(gap(parent, market.companion) < 1.3);
    sawApproach ||= parent.stage === "approach";
    sawHandoff ||= parent.stage === "serving" && parent.cone;
    sawDeparture ||= parent.stage === "leave" && parent.cone;
  }
  assert.ok(sawApproach && sawHandoff && sawDeparture);
});
