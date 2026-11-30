import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { followingGap, roadGraph, traffic, managedStreet } from "../src/traffic.js";
import { fleet } from "../src/fleet.js";
import { sample } from "../src/routes.js";
import { signalTiming } from "../src/street-fixtures.js";
import { population, pedestrianGraph } from "../src/simulation.js";
const { ways } = JSON.parse(
  readFileSync(new URL("../public/data/site.json", import.meta.url)),
);
const graph = roadGraph(ways);
const run = (flow, s) => {
  for (let i = 0; i < 24 * s; i++) flow.step(1 / 24);
};
test("mapped approaches enter and leave the board in their recorded direction", () => {
  assert.ok(graph.entries.length >= 3);
  assert.ok(graph.exits.length >= 3);
  for (const l of graph.lanes) {
    assert.equal(ways.find((w) => w.id === l.id).t.oneway, "yes");
    assert.ok(l.end > l.start);
    assert.ok(!["Santa Ana", "Calle Santa Ana"].includes(l.name));
    assert.equal(ways.find((w) => w.id === l.id).t.highway, "residential");
  }
  const street = graph.lanes.find((l) => l.id === managedStreet);
  assert.ok(street.b.p[1] - street.a.p[1] > 100);
});
test("peak demand keeps following distance and only connects adjacent directed lanes", () => {
  const flow = traffic(graph);
  flow.change({ demand: "alta" });
  const warmup = 120, observation = 480;
  let completedAtWarmup = 0;
  let shared = false, observations = 0;
  const models = new Set();
  for (let i = 0; i < 24 * (warmup + observation); i++) {
    flow.step(1 / 24);
    if (i + 1 === 24 * warmup) completedAtWarmup = flow.completed;
    const junctions = new Map();
    if (i >= 24 * warmup) observations += flow.cars.length;
    for (const c of flow.cars) {
      models.add(c.model);
      if (c.turn) {
        assert.equal(c.turn.out.a, c.lane.b);
        const leader = junctions.get(c.lane.b);
        if (leader) {
          assert.equal(c.lane, leader.lane);
          assert.ok(Math.abs(c.s - leader.s) >= followingGap(c, leader) - 0.0001);
          shared = true;
        }
        junctions.set(c.lane.b, c);
      } else
        for (const o of flow.cars)
          if (o.id < c.id && !o.turn && o.lane === c.lane)
            assert.ok(Math.abs(o.s - c.s) >= followingGap(c, o) - 0.0001);
    }
  }
  assert.ok((flow.completed - completedAtWarmup) / (observation / 60) > 21);
  assert.ok(observations / (24 * observation) > 32);
  assert.deepEqual(models, new Set(Object.keys(fleet)));
  assert.ok(shared);
});
test("closure drains committed vehicles, redirects future trips and is reversible", () => {
  const flow = traffic(graph);
  for (let seconds = 0; seconds < 240 && !flow.draining; seconds++)
    run(flow, 1);
  assert.ok(flow.draining);
  flow.change({ demand: "alta" });
  flow.change({ closed: true });
  assert.ok(
    flow.cars.every((c) => c.path.every((l) => l.id !== managedStreet)),
  );
  run(flow, 120);
  assert.equal(flow.draining, false);
  const before = flow.completed;
  run(flow, 45);
  assert.ok(flow.completed > before);
  flow.undo();
  assert.deepEqual(flow.settings, {
    closed: false,
    demand: "alta",
    canUndo: true,
  });
  let used = false;
  for (let i = 0; i < 100; i++) {
    run(flow, 1);
    used ||= flow.draining;
  }
  assert.ok(used);
  flow.reset();
  assert.deepEqual(flow.settings, {
    closed: false,
    demand: "normal",
    canUndo: false,
  });
});
test("vehicle streams reproduce and respond to entry demand", () => {
  const streams = ["alta", "alta", "baja"].map((d) => {
    const f = traffic(graph);
    f.change({ demand: d });
    run(f, 200);
    return f;
  });
  assert.deepEqual(
    streams[0].cars.map((c) => [c.id, c.pose]),
    streams[1].cars.map((c) => [c.id, c.pose]),
  );
  assert.ok(streams[0].completed > streams[2].completed);
});
test("walkers reach destinations, dwell and resume on the park network", () => {
  const walkers = population(pedestrianGraph(ways), 56);
  let rested = false;
  for (let i = 0; i < 24 * 120; i++) {
    walkers.step(1 / 24);
    rested ||= walkers.people.some((p) => p.wait > 0);
  }
  assert.ok(rested);
  assert.ok(walkers.arrivals > 10);
});

test("photographed signal heads use opposing phases and traffic waits for green", () => {
  const flow = traffic(graph);
  flow.change({ demand: "alta" });
  const signalled = graph.lanes.filter((l) => flow.signalAspect(l.key));
  assert.equal(signalled.length, 11);
  const padre = graph.lanes.find((l) => l.key === "567060339");
  assert.ok(padre.b.out.some((l) => l.key === "567060339/2"));
  const waiting = new Set(),
    released = new Set();
  for (let i = 0; i < 24 * 240; i++) {
    const turning = new Set(flow.cars.filter((c) => c.turn));
    flow.step(1 / 24);
    for (const lane of signalled) {
      const permissive = lane.b.input.filter((l) =>
        ["green", "amber"].includes(flow.signalAspect(l.key)),
      );
      assert.ok(permissive.length <= 1);
    }
    for (const car of flow.cars) {
      const aspect = flow.signalAspect(car.lane.key);
      if (!aspect) continue;
      if (car.turn && !turning.has(car)) {
        assert.equal(aspect, "green");
        if (waiting.has(car.id)) released.add(car.id);
      }
      if (
        !car.turn &&
        aspect === "red" &&
        car.speed === 0 &&
        Math.abs(car.s - (car.lane.end + (4.2 - car.length) / 2)) < 0.002
      )
        waiting.add(car.id);
    }
  }
  assert.ok(waiting.size > 10);
  assert.ok(released.size > 10);
});

test("a free green lets a car cross Bolívar at speed and a reserved zebra still stops it", () => {
  const lane = graph.lanes.find(({ key }) => key === "337277970");
  const out = lane.b.out.find(({ name }) => name === lane.name);
  function approach(flow) {
    const s = lane.end - 6.3;
    const pose = sample(lane.line, s);
    const car = {
      id: -1, ...fleet.sedan, model: "sedan", lane, s, pose, prev: pose,
      speed: 6.2, cruise: 6.2, path: [out], distance: 0,
    };
    flow.cars.length = 0;
    flow.cars.push(car);
    return car;
  }
  const clear = traffic(graph);
  while (clear.signalAspect(lane.key) !== "green") clear.step(1 / 24);
  const moving = approach(clear);
  for (let tick = 0; tick < 24 * 4 && moving.lane === lane; tick++) {
    clear.step(1 / 24);
    assert.ok(moving.speed > 5.9);
  }
  assert.equal(moving.lane, out);
  const occupied = traffic(graph);
  const token = {};
  let reserved = false;
  for (let tick = 0; tick < 24 * 50 && !reserved; tick++) {
    reserved = occupied.tryCrossing(lane.key, token);
    if (!reserved) occupied.step(1 / 24);
  }
  assert.ok(reserved);
  const waiting = approach(occupied);
  run(occupied, 5);
  assert.equal(waiting.speed, 0);
  assert.equal(waiting.turn, undefined);
  occupied.finishCrossing(lane.key, token);
  run(occupied, 45);
  assert.ok(!occupied.cars.includes(waiting) || waiting.lane === out);
});

test("mixed queues discharge on both greens at Benigno and Sucre, including during an incoming zebra crossing", () => {
  const approaches = ["337277951", "567060342"].map((key) =>
    graph.lanes.find((lane) => lane.key === key),
  );
  const [benigno, sucre] = approaches;
  const flow = traffic(graph);
  run(flow, 2);
  flow.cars.length = 0;
  const queues = approaches.map((lane, side) => Array.from({ length: 7 }, (_, i) => {
    const shape = i % 3 === 1 ? fleet.pickup : fleet.sedan;
    const s = lane.end + (4.2 - shape.length) / 2 - 6.22 * i;
    const pose = sample(lane.line, s);
    const car = {
      ...shape, lane, s, pose, prev: pose, speed: 0, cruise: 6.35, distance: 0,
      id: -(side * 7 + i + 1), path: [lane.b.out[i % 2]],
    };
    flow.cars.push(car);
    return car;
  }));
  const commits = [[], []];
  const token = {};
  let crossed = false;
  let walkingFor = 0;
  let allRed = 0;
  for (let tick = 0; tick < 24 * 37; tick++) {
    if (!crossed && flow.signalAspect(sucre.key) === "green")
      crossed = flow.tryCrossing(benigno.key, token);
    const underWay = crossed && walkingFor < 12;
    if (underWay) {
      assert.equal(flow.signalAspect(benigno.key), "red");
      assert.equal(flow.signalAspect(sucre.key), "green");
    }
    flow.step(1 / 24);
    if (underWay && (walkingFor += 1 / 24) >= 12)
      flow.finishCrossing(benigno.key, token);
    if (approaches.every((lane) => flow.signalAspect(lane.key) === "red"))
      allRed += 1 / 24;
    queues.forEach((queue, side) => {
      for (const car of queue) {
        if (!car.turn || commits[side].some(({ id }) => id === car.id)) continue;
        assert.equal(flow.signalAspect(approaches[side].key), "green");
        commits[side].push({ id: car.id, at: tick / 24, speed: car.speed });
      }
    });
  }
  assert.ok(crossed);
  assert.ok(allRed < signalTiming.clearance + 0.3, `${allRed}s with no green`);
  for (const queue of commits) {
    assert.equal(queue.length, 7);
    for (const [i, car] of queue.entries()) {
      if (!i) continue;
      assert.ok(car.at - queue[i - 1].at < 3.2);
      assert.ok(car.speed > 2.5);
    }
  }
});
