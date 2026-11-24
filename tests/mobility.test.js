import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { roadGraph, traffic, managedStreet } from "../src/traffic.js";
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
  for (let i = 0; i < 24 * 300; i++) {
    flow.step(1 / 24);
    const junctions = new Set();
    for (const c of flow.cars) {
      if (c.turn) {
        assert.equal(c.turn.out.a, c.lane.b);
        assert.ok(!junctions.has(c.lane.b));
        junctions.add(c.lane.b);
      } else
        for (const o of flow.cars)
          if (o.id < c.id && !o.turn && o.lane === c.lane)
            assert.ok(Math.abs(o.s - c.s) >= 5.4999);
    }
  }
  assert.ok(flow.completed > 70);
});
test("closure drains committed vehicles, redirects future trips and is reversible", () => {
  const flow = traffic(graph);
  run(flow, 150);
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
