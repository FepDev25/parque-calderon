import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Raycaster, Vector3 } from "three";
import { everydayLife, iceWalk } from "../src/everyday-life.js";
import { espumillaMarket } from "../src/espumillas.js";
import { flowerTrip } from "../src/flower-trip.js";
import { worldPoint } from "../src/geography.js";
import { buildSite } from "../src/model.js";
import { gardenBeds } from "../src/park-layout.js";
import { pedestrianGraph, population } from "../src/simulation.js";
import { streetLife } from "../src/street-life.js";
import { roadGraph, traffic } from "../src/traffic.js";
import { roadHeight, streetPlan } from "../src/streets.js";
import { tourRoute } from "../src/tour-route.js";
import { touristPassengers } from "../src/tour-passengers.js";

const data = JSON.parse(
  readFileSync(new URL("../public/data/site.json", import.meta.url)),
);
const streets = streetPlan(data.ways);
const roads = roadGraph(data.ways);
const dt = 1 / 24;
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const contains = ([x, z], polygon) =>
  polygon.reduce((inside, [ax, az], index) => {
    const [bx, bz] = polygon[(index + 1) % polygon.length];
    const crosses =
      az > z !== bz > z && x < ax + ((bx - ax) * (z - az)) / (bz - az);
    return crosses ? !inside : inside;
  }, false);

function scene() {
  const flow = traffic(roads, tourRoute(roads));
  const tour = touristPassengers(flow);
  const park = population(pedestrianGraph(data.ways, streets.parkBoundary), 46);
  const market = espumillaMarket();
  const neighbors = [...market.people, market.companion];
  const flowers = flowerTrip(streets, flow, park.people, neighbors);
  const street = streetLife();
  const background = [
    ...park.people,
    ...neighbors,
    ...flowers.people,
    ...street.people,
  ];
  const life = everydayLife(streets, flow, background);
  neighbors.push(life.pitimas.buyer);
  for (let i = 0; i < 24 * 60; i++) flow.step(dt);
  return {
    life,
    background,
    flow,
    step(wet) {
      park.step(dt);
      market.step(dt, flowers.buyer);
      flowers.step(dt, wet);
      street.step(dt, wet);
      life.step(dt, wet, 630);
      flow.step(dt, wet);
      tour.step(dt);
    },
  };
}

test("daily encounters repeat with distinct objects, a turning hatch, and three occupied seats", () => {
  const { life, step } = scene();
  const observed = {
    bread: false,
    cup: false,
    candles: false,
    paletas: false,
    meeting: 0,
  };
  let seated = false;
  let heardGreeting = false;
  let breadReturns = 0;
  let cartWasAway = false;
  let secondOrder = false;
  for (let tick = 0; tick < 24 * 260; tick++) {
    step(tick > 24 * 145 ? 1 : 0);
    const { bread, pitimas, candles, ice, morning } = life;
    cartWasAway ||= !bread.vendor.active;
    if (cartWasAway && bread.vendor.active) {
      breadReturns++;
      cartWasAway = false;
    }
    observed.bread ||=
      bread.buyer.active && bread.buyer.handItem === "breadBag";
    observed.candles ||= candles.buyer.handItem === "candleBundle";
    if (pitimas.buyer.handItem === "pitimaCup") {
      assert.equal(pitimas.service.cup, false);
      observed.cup = true;
    }
    assert.ok(pitimas.service.turn >= 0 && pitimas.service.turn <= Math.PI);
    observed.paletas ||=
      ice.visitors[0].handItem === "berryPaleta" &&
      ice.visitors[1].handItem === "fruitPaleta";
    secondOrder ||=
      ice.stats.sales >= 4 && ice.visitors.every((person) => person.active);
    const allSeated = morning.every(
      (person) => person.active && person.sit > 0.99,
    );
    if (allSeated && !seated) observed.meeting++;
    seated = allSeated;
    heardGreeting ||= morning.some(({ action }) => action === "greet");
  }
  assert.deepEqual(
    [observed.bread, observed.cup, observed.candles, observed.paletas],
    [true, true, true, true],
  );
  assert.ok(breadReturns >= 3 && life.bread.stats.sales >= 3);
  assert.ok(life.pitimas.service.sales >= 3 && life.candles.stats.sales >= 3);
  assert.ok(life.ice.stats.trips >= 1 && secondOrder);
  assert.ok(observed.meeting >= 3 && heardGreeting);
  assert.equal(life.clock(870), true);
  assert.ok(life.morning.every(({ active }) => !active));
  assert.match(life.status("morning"), /Encuentro de mañana/);
  assert.equal(life.clock(630), true);
  assert.ok(life.morning.every(({ active }) => active));
});

test("the paleta route uses two protected crossings and daily paths avoid planted beds", () => {
  const { life, flow, step, background } = scene();
  const crossings = iceWalk(streets);
  const passes = new Set();
  assert.deepEqual(
    crossings.map(({ id }) => id),
    ["bolivar-oeste", "benigno-norte"],
  );
  for (let tick = 0; tick < 24 * 245; tick++) {
    const wet = tick > 24 * 125 ? 1 : 0;
    step(wet);
    const active = life.people.filter((person) => person.active);
    for (const [index, person] of active.entries()) {
      const { pos } = person;
      const collision = [...active.slice(index + 1), ...background].find(
        (other) => other.active !== false && gap(pos, other.pos) < 0.385,
      );
      assert.ok(
        !collision,
        `${person.profile} se superpone a ${collision?.profile ?? "paseante"} en ${tick / 24} s (${pos})`,
      );
      assert.ok(
        !gardenBeds.some(({ points }) => contains(pos, points)),
        `${person.profile} entra en un cantero (${pos})`,
      );
      if (!streets.carriageways.some(({ points }) => contains(pos, points)))
        continue;
      assert.ok(life.ice.visitors.includes(person), person.profile);
      const crossing = crossings.find(({ center }) => gap(center, pos) < 3.6);
      assert.ok(crossing);
      assert.match(life.ice.status, /Cruzan/);
      passes.add(crossing.id);
      for (const vehicle of flow.cars) {
        const [px, pz] = vehicle.pose.p;
        const sine = Math.sin(vehicle.pose.yaw);
        const cosine = Math.cos(vehicle.pose.yaw);
        const x = pos[0] - px,
          z = pos[1] - pz;
        const across = Math.abs(cosine * x - sine * z);
        const ahead = Math.abs(sine * x + cosine * z);
        assert.ok(
          across > (vehicle.tour ? 1.48 : 1.14) ||
            ahead > (vehicle.tour ? 5.5 : 2.6),
          `Cruce ${crossing.id}, peatón ${pos}, vehículo ${vehicle.pose.p}`,
        );
      }
    }
  }
  assert.deepEqual([...passes], ["bolivar-oeste", "benigno-norte"]);
});

test("the two zebra approaches use the grade rendered by the site", () => {
  const site = buildSite(data, streets);
  site.updateMatrixWorld(true);
  const down = new Vector3(0, -1, 0);
  for (const { tracks, ramps } of iceWalk(streets)) {
    assert.equal(ramps.length, 2);
    for (const { points, surface } of tracks) {
      for (const point of points) {
        const [x, z] = worldPoint(point);
        const ray = new Raycaster(new Vector3(x, 0.7, z), down);
        const result = ray.intersectObjects(site.children, false)[0]?.point.y;
        assert.ok(
          Math.abs(result - surface(point)) < 0.041,
          `Pavimento en ${point}: ${result}, paso ${surface(point)}`,
        );
      }
      assert.ok(Math.abs(surface(points[2]) - roadHeight) < 0.018);
    }
  }
});
