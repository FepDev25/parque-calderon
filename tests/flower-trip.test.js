import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { Raycaster, Vector3 } from "three";
import { curbRampDepth, curbRampLevel } from "../src/crossing-ramps.js";
import { espumillaMarket } from "../src/espumillas.js";
import {
  flowerFollowDirection,
  flowerTrip,
  flowerWalk,
} from "../src/flower-trip.js";
import {
  floresAtrium,
  flowerPlanters,
  flowerTree,
} from "../src/flores-layout.js";
import { worldPoint } from "../src/geography.js";
import { buildSite } from "../src/model.js";
import { gardenBeds } from "../src/park-layout.js";
import { pedestrianGraph, population } from "../src/simulation.js";
import { roadGraph, traffic } from "../src/traffic.js";
import { roadHeight, sidewalkLevel, streetPlan } from "../src/streets.js";
import { salonTrees } from "../src/sucre-layout.js";

const data = JSON.parse(
  readFileSync(new URL("../public/data/site.json", import.meta.url)),
);
const streets = streetPlan(data.ways);
const dt = 1 / 24;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const contains = ([x, z], polygon) =>
  polygon.reduce((inside, [ax, az], i) => {
    const [bx, bz] = polygon[(i + 1) % polygon.length];
    const crossed =
      az > z !== bz > z && x < ax + ((bx - ax) * (z - az)) / (bz - az);
    return crossed ? !inside : inside;
  }, false);

test("the flower route follows its two zebras and keeps clearance on the sidewalks", () => {
  const walk = flowerWalk(streets);
  assert.deepEqual(
    walk.filter((leg) => leg.lane).map((leg) => leg.lane),
    ["337277951", "567060342"],
  );
  const paving = [
    streets.parkBoundary,
    streets.cathedralBoundary,
    floresAtrium,
    ...streets.walks.map((walk) => walk.points),
  ];
  const margin = [
    [0, 0],
    [0.2, 0],
    [-0.2, 0],
    [0, 0.2],
    [0, -0.2],
  ];
  for (const leg of walk) {
    for (let i = 1; i < leg.points.length; i++) {
      const a = leg.points[i - 1].point;
      const b = leg.points[i].point;
      const steps = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.15);
      for (let j = 0; j <= steps; j++) {
        const point = mix(a, b, j / steps);
        for (const [dx, dz] of margin) {
          const p = [point[0] + dx, point[1] + dz];
          if (!leg.lane) {
            assert.ok(
              paving.some((polygon) => contains(p, polygon)),
              p.join(","),
            );
            assert.ok(
              !streets.carriageways.some(({ points }) => contains(p, points)),
              p.join(","),
            );
          }
          assert.ok(!gardenBeds.some(({ points }) => contains(p, points)));
          assert.ok(
            Math.hypot(p[0] - flowerTree[0], p[1] - flowerTree[1]) > 2.98,
          );
          assert.ok(
            !flowerPlanters.some(
              ([x, z, w, d]) =>
                Math.abs(p[0] - x) < w / 2 && Math.abs(p[1] - z) < d / 2,
            ),
          );
          assert.ok(
            !salonTrees.some(
              ({ x, z, width, depth }) =>
                Math.abs(p[0] - x) < width / 2 &&
                Math.abs(p[1] - z) < depth / 2,
            ),
          );
        }
      }
    }
  }
});

test("the four curb cuts lower the rendered paving to the grade used by the trip", () => {
  const site = buildSite(data, streets);
  site.updateMatrixWorld(true);
  for (const { ramps } of streets.crossings.slice(0, 2)) {
    assert.equal(ramps.length, 2);
    for (const ramp of ramps) {
      const ground = sidewalkLevel(ramp.top);
      const toe = curbRampLevel(ramp.point, ground, ramps);
      assert.ok((ground - toe) / curbRampDepth <= 0.084);
      assert.ok(Math.abs(toe - roadHeight) < 0.012);
      for (const t of [0, 0.1, 0.33, 0.67, 1]) {
        const p = mix(ramp.point, ramp.top, t);
        const [x, z] = worldPoint(p);
        const ray = new Raycaster(
          new Vector3(x, 1.2, z),
          new Vector3(0, -1, 0),
        );
        const surface = ray.intersectObjects(site.children, false)[0]?.point.y;
        assert.ok(
          Math.abs(surface - curbRampLevel(p, ground, ramps)) < 0.018,
          `${p} is at ${surface}`,
        );
      }
    }
  }
});

test("the follow camera can see the buyer past the cathedral and the portico", () => {
  const site = buildSite(data, streets);
  site.updateMatrixWorld(true);
  for (const leg of flowerWalk(streets)) {
    for (let i = 1; i < leg.points.length; i++) {
      const a = leg.points[i - 1],
        b = leg.points[i];
      const samples = Math.ceil(
        Math.hypot(b.point[0] - a.point[0], b.point[1] - a.point[1]) / 1.1,
      );
      for (let j = 0; j <= samples; j++) {
        const t = j / samples;
        const point = mix(a.point, b.point, t);
        const [x, z] = worldPoint(point);
        const chest = new Vector3(
          x,
          a.height + (b.height - a.height) * t + 1.1,
          z,
        );
        const direction = new Vector3(
          ...flowerFollowDirection(point),
        ).normalize();
        const ray = new Raycaster(
          chest.clone().addScaledVector(direction, 175),
          direction.negate(),
          0,
          174.83,
        );
        assert.equal(
          ray.intersectObjects(site.children, false).length,
          0,
          point.join(", "),
        );
      }
    }
  }
});

test("buyers return with the bouquet while the traffic yields and resumes", () => {
  for (const closed of [false, true]) {
    const cars = traffic(roadGraph(data.ways));
    cars.change({ demand: "alta", closed });
    for (let t = 0; t < 24 * 60; t++) cars.step(dt);
    const trip = flowerTrip(streets, cars, []);
    let last = null;
    const crossings = [];
    let delivered = 0;
    let previousBouquet = false;
    for (let t = 0; t < 24 * 490; t++) {
      trip.step(dt, 0.5);
      cars.step(dt, 0.5);
      if (trip.buyer.bouquet && !previousBouquet) delivered++;
      previousBouquet = trip.buyer.bouquet;
      if (trip.crossing && last !== trip.crossing)
        crossings.push(trip.crossing);
      last = trip.crossing;
      if (trip.crossing) {
        assert.equal(cars.signalAspect(trip.crossing), "red");
        const perpendicular = trip.crossing === "337277951" ? "567060342" : "337277951";
        assert.equal(cars.signalAspect(perpendicular), "green");
        for (const car of cars.cars)
          assert.ok(
            Math.hypot(
              car.pose.p[0] - trip.buyer.pos[0],
              car.pose.p[1] - trip.buyer.pos[1],
            ) > 2.5,
          );
      }
      if (trip.stage === "return" || trip.stage === "rest")
        assert.equal(trip.buyer.bouquet, true);
    }
    assert.deepEqual(crossings.slice(0, 4), [
      "337277951",
      "567060342",
      "567060342",
      "337277951",
    ]);
    assert.ok(trip.completed >= 2);
    assert.ok(delivered >= 2);
    assert.ok(cars.completed > 25);
  }
});

test("the flower trip and the espumilla customers share the cathedral corner without overlap", () => {
  const park = population(pedestrianGraph(data.ways, streets.parkBoundary), 56);
  const cars = traffic(roadGraph(data.ways));
  const espumillas = espumillaMarket();
  const marketWalkers = [...espumillas.people, espumillas.companion];
  const flowers = flowerTrip(streets, cars, park.people, marketWalkers);
  const crossingCounts = new Map();
  const returningWithFlowers = new Set();
  let crossing = null;
  for (let t = 0; t < 24 * 720; t++) {
    park.step(dt);
    espumillas.step(dt, flowers.buyer);
    flowers.step(dt);
    cars.step(dt);
    const profile = flowers.buyer.profile;
    if (flowers.crossing && flowers.crossing !== crossing)
      crossingCounts.set(profile, (crossingCounts.get(profile) ?? 0) + 1);
    crossing = flowers.crossing;
    if (flowers.stage === "return" && flowers.buyer.bouquet)
      returningWithFlowers.add(profile);
    if (t % 4) continue;
    for (const person of [...park.people, ...marketWalkers]) {
      if (person.active === false || flowers.buyer.active === false) continue;
      const x = person.pos[0] - flowers.buyer.pos[0],
        z = person.pos[1] - flowers.buyer.pos[1];
      assert.ok(Math.hypot(x, z) >= 0.419, `${person.profile} at ${t / 24}s`);
    }
  }
  assert.ok(flowers.completed >= 3);
  assert.ok(crossingCounts.get("wheelchair") >= 4);
  assert.deepEqual(
    [...returningWithFlowers],
    ["flowerBuyer", "cholaFlores", "wheelchair"],
  );
  assert.ok(espumillas.served >= 14);
});
