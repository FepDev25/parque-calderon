import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sitePoint, worldPoint, seeded } from "../src/geography.js";
import { clipToSite, isSection } from "../src/site-boundary.js";
import { advance, pedestrianGraph, population } from "../src/simulation.js";
const data = JSON.parse(
  readFileSync(new URL("../public/data/site.json", import.meta.url)),
);
test("site and east/south metric coordinates round trip", () => {
  for (const p of [
    [0, 0],
    [50, 25],
    [-102, 100],
  ])
    worldPoint(sitePoint(p)).forEach((v, i) =>
      assert.ok(Math.abs(v - p[i]) < 1e-9),
    );
});
test("cathedral occupies the block west of the mapped park", () => {
  const w = data.ways.find((v) => v.id === "1081353723");
  assert.ok(w.p.every((p) => sitePoint(p)[0] < 0));
});
test("clock wraps at midnight and supports pause and speed", () => {
  assert.equal(advance(1439, 2, 1), 0);
  assert.equal(advance(600, 10, 0), 600);
  assert.equal(advance(600, 10, 2), 610);
});
test("seeded stream repeats", () => {
  const a = seeded(12),
    b = seeded(12);
  for (let i = 0; i < 40; i++) assert.equal(a(), b());
});
test("walkers stay on graph edges and evolve deterministically", () => {
  const graph = pedestrianGraph(data.ways),
    a = population(graph, 56),
    b = population(graph, 56);
  assert.ok(graph.length > 30);
  for (let i = 0; i < 2400; i++) {
    a.step(1 / 24);
    b.step(1 / 24);
  }
  a.people.forEach((p, i) => {
    assert.ok(p.a.links.includes(p.b));
    assert.ok(p.t >= 0 && p.t <= 1);
    assert.equal(p.t, b.people[i].t);
    assert.equal(p.b, b.people[i].b);
  });
});

test("the exhibition cut preserves the full courthouse footprint", () => {
  const footprint = data.ways
    .find((w) => w.id === "1081357982")
    .p.slice(0, -1)
    .map(sitePoint);
  assert.deepEqual(clipToSite(footprint), footprint);
  const parcel = [
      [-142, -40],
      [-98, -40],
      [-98, -20],
      [-142, -20],
    ],
    cut = clipToSite(parcel);
  assert.equal(cut.length, 4);
  assert.equal(
    cut.filter((p, i) => isSection(p, cut[(i + 1) % cut.length])).length,
    2,
  );
});
