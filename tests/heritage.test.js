import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Raycaster, Vector3 } from "three";
import { worldPoint } from "../src/geography.js";
import { buildSite } from "../src/model.js";
import { streetPlan } from "../src/streets.js";
import {
  closestView,
  filterPlaces,
  places,
  placesById,
  streetPicker,
} from "../src/heritage-catalog.js";

const data = JSON.parse(
  readFileSync(new URL("../public/data/site.json", import.meta.url)),
);
const streets = streetPlan(data.ways);
const pick = streetPicker(data.ways, streets);

test("the heritage index resolves aliases, accents and accessible neighbourhood links", () => {
  assert.equal(placesById.size, places.length);
  assert.equal(filterPlaces("", "calles").length, 6);
  assert.deepEqual(
    filterPlaces("  CANONIGOS ").map(({ id }) => id),
    ["canonigos"],
  );
  assert.deepEqual(
    filterPlaces("ordonez jerves").map(({ id }) => id),
    ["hortensia"],
  );
  assert.deepEqual(
    filterPlaces("calle mariscal sucre").map(({ id }) => id),
    ["sucre"],
  );
  assert.equal(filterPlaces("el sagrario")[0].id, "vieja");
  assert.deepEqual(
    filterPlaces("sucre", "edificios").map(({ id }) => id),
    ["teatro"],
  );
  assert.equal(filterPlaces("canónigos", "calles").length, 0);
  for (const { id, related } of places)
    for (const ref of related ?? [])
      assert.ok(ref !== id && placesById.has(ref));
});

test("street selection follows rendered streets and the nearest authored approach", () => {
  for (const [point, id] of [
    [[-58, -0.3], "bolivar"],
    [[43, 0.8], "bolivar"],
    [[1.5, 42], "benigno"],
    [[99, 53], "cordero"],
    [[40, 110], "sucre"],
    [[-111, 45], "aguirre"],
    [[-107, 122], "aguirre"],
  ])
    assert.equal(pick(point), id);
  assert.equal(pick([48, 53]), undefined);
  assert.equal(closestView(placesById.get("bolivar"), [-60, 0]), 1);
  assert.equal(closestView(placesById.get("santa-ana"), [-98, 49]), 2);
});

test("every default heritage framing centres on selectable geometry of its place", () => {
  const site = buildSite(data, streets);
  site.updateMatrixWorld(true);
  const target = new Vector3();
  const direction = new Vector3();
  const ray = new Raycaster();
  for (const place of places) {
    const [x, z] = worldPoint(place.point);
    target.set(x, place.eye ?? (place.id === "nueva" ? 18 : 4), z);
    direction.set(...(place.camera ?? [195, 194, 245])).normalize();
    ray.set(
      target.clone().addScaledVector(direction, 500),
      direction.clone().negate(),
    );
    const [hit] = ray.intersectObjects(site.children, false);
    assert.ok(hit, place.name);
    const local = site.worldToLocal(hit.point);
    assert.equal(
      hit.object.userData.id || pick([local.x, local.z]),
      place.id,
      place.name,
    );
  }
});
