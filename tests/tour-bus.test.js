import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { flowerTrip } from "../src/flower-trip.js";
import { sample } from "../src/routes.js";
import { busSize, boardingStop, tourRoute } from "../src/tour-route.js";
import {
  deckHeight,
  dwell,
  touristPassengers,
} from "../src/tour-passengers.js";
import { managedStreet, roadGraph, traffic } from "../src/traffic.js";
import { streetPlan } from "../src/streets.js";

const { ways } = JSON.parse(
  readFileSync(new URL("../public/data/site.json", import.meta.url)),
);
const graph = roadGraph(ways);
const route = tourRoute(graph);
const streets = streetPlan(ways);
const dt = 1 / 24;
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const axis = (angle) => [
  [Math.sin(angle), Math.cos(angle)],
  [Math.cos(angle), -Math.sin(angle)],
];

function contains([x, z], points) {
  let inside = false;
  for (const [i, [ax, az]] of points.entries()) {
    const [bx, bz] = points[(i + 1) % points.length];
    if (az > z !== bz > z && x < ax + ((bx - ax) * (z - az)) / (bz - az))
      inside = !inside;
  }
  return inside;
}

function touchesCar(bus, car) {
  const [a, b] = axis(bus.pose.yaw),
    [c, d] = axis(car.pose.yaw);
  const difference = bus.pose.p.map((v, i) => v - car.pose.p[i]);
  return [a, b, c, d].every(
    (direction) =>
      Math.abs(dot(direction, difference)) <
      (Math.abs(dot(direction, a)) * busSize.length) / 2 +
        (Math.abs(dot(direction, b)) * busSize.width) / 2 +
        Math.abs(dot(direction, c)) * car.length / 2 +
        Math.abs(dot(direction, d)) * car.width / 2 -
        0.012,
  );
}

function scene(demand = "normal") {
  const flow = traffic(graph, route);
  const passengers = touristPassengers(flow);
  flow.change({ demand });
  for (let tick = 0; tick < 60 * 24; tick++) flow.step(dt);
  function step(wet = 0) {
    flow.step(dt, wet);
    passengers.step(dt);
  }
  return { flow, bus: flow.bus, passengers, step };
}

test("the four bus turns fit the road surface and follow the directed circuit", () => {
  assert.deepEqual(
    route.lanes.map(({ name }) => name),
    ["Luis Cordero", "Simón Bolívar", "Benigno Malo", "Mariscal Sucre"],
  );
  for (const [lane, turn] of route.turns) {
    assert.equal(turn.out.a, lane.b);
    for (let s = 0; s < turn.line.length; s += 0.14) {
      const { p, yaw } = sample(turn.line, s);
      const [forward, right] = axis(yaw);
      for (const d of [-4.72, -2.36, 0, 2.36, 4.72]) {
        for (const side of [-1, 1]) {
          const point = p.map(
            (v, i) =>
              v + forward[i] * d + (right[i] * side * busSize.width) / 2,
          );
          assert.ok(
            streets.carriageways.some(({ points }) => contains(point, points)),
            lane.name,
          );
        }
      }
    }
  }
});

test("the bus unloads, boards the next passengers and repeats the circuit with traffic", () => {
  for (const demand of ["normal", "alta"]) {
    const { flow, bus, passengers, step } = scene(demand);
    const parkedAt = [...bus.pose.p];
    assert.ok(distance(parkedAt, boardingStop) < 3.2);
    assert.equal(passengers.people[0].profile, "passenger");
    assert.ok(passengers.people.every((person) => person.stage === "queue"));
    let departures = 0,
      arrival = 0,
      ascending = false,
      descending = false,
      passedTheBus = false;
    for (let tick = 1; tick <= 24 * 670; tick++) {
      const wasParked = bus.parked,
        wasTurning = bus.turn;
      step(0.4);
      if (!wasTurning && bus.turn)
        assert.equal(flow.signalAspect(bus.lane.key), "green");
      if (bus.parked && !wasParked) {
        arrival = tick * dt;
        assert.deepEqual(bus.pose.p, parkedAt);
      }
      if (!bus.parked && wasParked) {
        departures++;
        assert.ok(!passengers.doorOpen);
        if (arrival) assert.ok(tick * dt - arrival >= dwell - dt);
      }
      if (!bus.parked)
        for (const p of passengers.people) {
          assert.equal(p.stage, "riding");
          assert.equal(p.sit, 1);
          assert.equal(p.height, busSize.ground + deckHeight);
          assert.ok(distance(p.pos, bus.pose.p) < busSize.length / 2);
        }
      for (const p of passengers.people) {
        ascending ||= p.stage === "ascending" && p.height > 0.65;
        descending ||= p.stage === "descending" && p.height < 1.7;
      }
      if (tick % 5) continue;
      for (const c of flow.cars) {
        if (c === bus || distance(c.pose.p, bus.pose.p) > 7.5) continue;
        assert.ok(
          !touchesCar(bus, c),
          `${demand}, ${bus.lane.name}, ${tick * dt}s`,
        );
        passedTheBus ||=
          bus.parked &&
          c.lane === bus.lane &&
          Math.abs(c.s - bus.s) < 1.5 &&
          c.speed > 1;
      }
    }
    assert.ok(bus.loops >= 3 && departures >= 3);
    assert.ok(ascending && descending && passedTheBus);
  }
});

test("closing Benigno holds departures and lets the committed circuit clear the restriction", () => {
  const { flow, bus, step } = scene();
  function until(check, seconds) {
    for (let i = 0; i < seconds * 24 && !check(); i++) step();
    assert.ok(check());
  }
  flow.change({ closed: true });
  until(() => bus.ready, 80);
  for (let i = 0; i < 24 * 30; i++) step();
  assert.ok(bus.parked);
  flow.undo();
  until(() => !bus.parked, 30);
  flow.change({ closed: true });
  assert.ok(flow.draining);
  until(() => bus.parked && bus.loops === 1, 270);
  until(() => !flow.draining && bus.ready, 120);
  assert.ok(bus.parked);
  assert.ok(flow.cars.every((vehicle) => vehicle.lane.id !== managedStreet));
});

test("the tourist bus yields to the flower shopper at the shared crossings", () => {
  const { flow, bus, step } = scene("alta");
  const flowers = flowerTrip(streets, flow, []);
  for (let tick = 0; tick < 24 * 540; tick++) {
    flowers.step(dt);
    step();
    if (!flowers.crossing) continue;
    const [forward, side] = axis(bus.pose.yaw);
    const offset = bus.pose.p.map((v, i) => flowers.buyer.pos[i] - v);
    assert.ok(
      Math.abs(dot(offset, forward)) > busSize.length / 2 + 0.24 ||
        Math.abs(dot(offset, side)) > busSize.width / 2 + 0.24,
      flowers.crossing,
    );
  }
  assert.ok(bus.loops >= 2 && flowers.completed >= 2);
});
