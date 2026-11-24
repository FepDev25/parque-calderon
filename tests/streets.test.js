import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Raycaster, Vector3 } from "three";
import { buildSite } from "../src/model.js";
import {
  roadHeight,
  sidewalkLevel,
  streetCrossings,
  streetPlan,
} from "../src/streets.js";
import {
  padreSeminaryBack,
  seminaryCorner,
  seminaryCourts,
  seminaryEast,
  seminaryEnd,
  seminaryRamp,
} from "../src/bolivar-west-frontage.js";
import { roadGraph } from "../src/traffic.js";
import {
  corderoArcade,
  corderoWalkBack,
  sagrarioAccess,
  sagrarioTreeBed,
  sagrarioTrees,
} from "../src/cordero-frontage.js";
import { pedestrianGraph } from "../src/simulation.js";
import {
  bolivarFront,
  bolivarGalleryLevel,
  bolivarParcels,
  gobernacionEast,
  gobernacionEntrance,
} from "../src/bolivar-frontage.js";
import {
  municipalFootprints,
  municipalFront,
  municipalTrees,
} from "../src/municipal-block.js";

const data = JSON.parse(
  readFileSync(new URL("../public/data/site.json", import.meta.url)),
);
const streets = streetPlan(data.ways);

function contains([x, z], polygon) {
  let inside = false;
  polygon.forEach(([ax, az], i) => {
    const [bx, bz] = polygon[(i + 1) % polygon.length];
    if (az > z !== bz > z && x < ax + ((bx - ax) * (z - az)) / (bz - az))
      inside = !inside;
  });
  return inside;
}

test("the cathedral terrace wraps Benigno Malo and Sucre outside the carriageway", () => {
  for (const point of [
    [-1, 75],
    [-35, 101],
    [-3, 100.5],
    [-104, 82],
  ]) {
    assert.ok(contains(point, streets.cathedralBoundary));
    assert.ok(
      !streets.carriageways.some(({ points }) => contains(point, points)),
    );
  }
  assert.ok(
    streets.curbs.some(
      ({ edge }) =>
        edge.length > 2 && edge.every(([x, z]) => x < 3 && z > 102 && z < 107),
    ),
  );
});

test("each studied frontage has its own sidewalk finish and the flower market sits close to grade", () => {
  const frontages = [
    [[50, -3.8], "bolivar-clay"],
    [[50, 6], "park"], // Bolívar
    [[-1.6, 75], "terracotta"],
    [[7.2, 75], "park"], // Benigno Malo
    [[34, 115.9], "terracotta"],
    [[34, 103.5], "park"], // Sucre
    [[103.1, 56], "red-pavers"],
    [[95.1, 56], "park"], // Luis Cordero
    [[-107.1, 14], "clay"],
    [[-90, 111], "plaza"], // Padre Aguirre and Flores
  ];
  for (const [point, finish] of frontages) {
    assert.ok(
      streets.walks.some(
        (walk) => walk.finish === finish && contains(point, walk.points),
      ),
    );
    assert.ok(
      !streets.carriageways.some((road) => contains(point, road.points)),
    );
  }
  assert.ok(
    streets.carriageways.some(
      (road) => road.finish === "plaza" && contains([-90, 104.55], road.points),
    ),
  );
  assert.ok(sidewalkLevel([-90, 111]) - roadHeight < 0.07);
  assert.ok(sidewalkLevel([50, 6]) - roadHeight > 0.15);
  for (const { center } of streetCrossings(data.ways))
    assert.ok(
      streets.carriageways.some((road) => contains(center, road.points)),
    );
});

test("Sucre tree pits stay on the public sidewalk and clear the municipal block and bank", () => {
  const trees = municipalTrees(streets.curbs);
  assert.equal(trees.length, 10);
  for (const { x, z, curb, spread } of trees) {
    assert.ok(z - 0.775 > curb + 0.8);
    assert.ok(z + spread * 1.29 < municipalFront(x));
    for (const offsetX of [-1.35, 1.35]) {
      for (const offsetZ of [-0.775, 0.775]) {
        const point = [x + offsetX, z + offsetZ];
        assert.ok(streets.walks.some(({ points }) => contains(point, points)));
        assert.ok(
          !municipalFootprints.some((outline) => contains(point, outline)),
        );
      }
    }
  }
});

test("the municipal portico and civic courtyard remain open below their roofs", () => {
  const model = buildSite(data, streets);
  model.updateMatrixWorld(true);
  const municipal = model.children.filter(
    (mesh) => mesh.userData.id === "municipio",
  );
  function hits(origin, direction, meshes) {
    return new Raycaster(
      model.localToWorld(new Vector3(...origin)),
      new Vector3(...direction).transformDirection(model.matrixWorld),
    ).intersectObjects(meshes, false);
  }
  const [upper] = hits([14, 7, 116], [0, 0, 1], municipal);
  const [under] = hits([14, 2, 116], [0, 0, 1], municipal);
  assert.ok(
    model.worldToLocal(under.point).z - model.worldToLocal(upper.point).z > 3,
  );
  const court = hits([34, 35, 144], [0, -1, 0], municipal);
  assert.equal(court[0].object.material.userData.kind, "canopy");
  assert.ok(model.worldToLocal(court[1].point).y < 0.4);
  for (const { x, z } of municipalTrees(streets.curbs)) {
    const [canopy] = hits([x, 20, z], [0, -1, 0], model.children);
    assert.equal(canopy.object.material.userData.kind, "leaf");
  }
});

test("the Bolívar sidewalk meets the raised galleries and the two corner returns", () => {
  const { stairs, ramp } = gobernacionEntrance;
  for (const p of [
    ...bolivarParcels.map(({ west, east }) => {
      const x = (west + east) / 2;
      return [x, bolivarFront(x) + 1.19];
    }),
    [4.12, -12],
    [gobernacionEast(-20) + 0.93, -20],
  ]) {
    assert.ok(
      streets.walks.some(
        ({ points, finish }) =>
          finish === "bolivar-clay" && contains(p, points),
      ),
    );
    assert.ok(!streets.carriageways.some(({ points }) => contains(p, points)));
  }

  const model = buildSite(data, streets);
  model.updateMatrixWorld(true);
  const gov = model.children.filter(
    ({ userData }) => userData.id === "gobernacion",
  );
  function trace(origin, direction, objects = gov) {
    const ray = new Raycaster(
      model.localToWorld(new Vector3(...origin)),
      new Vector3(...direction).transformDirection(model.matrixWorld),
    );
    return ray
      .intersectObjects(objects, false)
      .map(({ point }) => model.worldToLocal(point));
  }
  const v = (stairs.inner + stairs.outer) / 2;
  const stairZ = (x) => bolivarFront(x) + v;
  const sidewalk = sidewalkLevel([stairs.foot, stairZ(stairs.foot)]);
  let last = sidewalk;
  for (const offset of [0.91, 0.75, 0.58, 0.42, 0.25, 0.08]) {
    const x = stairs.landing + (stairs.foot - stairs.landing) * offset;
    const [step] = trace([x, 1.48, stairZ(x)], [0, -1, 0]);
    assert.ok(step.y > last + 0.025);
    last = step.y;
  }
  assert.ok(Math.abs(last - bolivarGalleryLevel(stairs.landing)) < 0.03);
  const [landing] = trace(
    [stairs.landing - 0.22, 1.48, stairZ(stairs.landing)],
    [0, -1, 0],
  );
  assert.ok(Math.abs(landing.y - last) < 0.03);
  const [walk] = trace(
    [stairs.foot + 0.18, 1.48, stairZ(stairs.foot)],
    [0, -1, 0],
    model.children,
  );
  assert.ok(Math.abs(walk.y - sidewalk) < 0.03);

  const corner = bolivarParcels.at(-1).east;
  const rampZ = (x) => bolivarFront(x) + (ramp.inner + ramp.outer) / 2;
  const rampHeights = [
    corner + 0.11,
    ramp.foot + 0.26,
    91.3,
    89.6,
    87.7,
    85.3,
  ].map((x) => trace([x, 1.56, rampZ(x)], [0, -1, 0], model.children)[0].y);
  assert.ok(
    rampHeights.slice(0, 2).every((y) => Math.abs(y - sidewalk) < 0.022),
  );
  assert.ok(rampHeights.slice(2).every((y, i) => y > rampHeights[i + 1]));
  assert.ok(rampHeights.at(-1) > 1.17);
  assert.ok(trace([corner + 0.7, 0.74, rampZ(corner)], [-1, 0, 0])[0].x < 89.5);
  const mata = bolivarParcels[3];
  const access = trace(
    [(mata.west + mata.east) / 2, 2.44, -2.1],
    [0, 0, -1],
    model.children,
  );
  assert.ok(access[0].z < -12);
});

test("western Bolívar has unobstructed sidewalks on both sides through Padre Aguirre", () => {
  const model = buildSite(data, streets);
  model.updateMatrixWorld(true);
  for (const x of [-8, -24, -44, -64, -84, -101, -122]) {
    for (const z of [-4.7, 4.45]) {
      assert.ok(
        streets.walks.some(
          ({ points, finish }) =>
            finish === "bolivar-clay" && contains([x, z], points),
        ),
      );
      assert.ok(
        !streets.carriageways.some(({ points }) => contains([x, z], points)),
      );
      const ray = new Raycaster(
        model.localToWorld(new Vector3(x, 3, z)),
        new Vector3(0, -1, 0),
      );
      const [hit] = ray.intersectObjects(model.children, false);
      assert.ok(Math.abs(hit.point.y - sidewalkLevel([x, z])) < 0.025);
    }
  }
  for (const point of [
    [-112.6, -0.5],
    [-121, -0.75],
  ]) {
    assert.ok(
      streets.carriageways.some(({ points }) => contains(point, points)),
    );
  }
});

test("San Luis has continuous terracotta under the arches and outside the piers", () => {
  const model = buildSite(data, streets);
  model.updateMatrixWorld(true);
  function surface(x, z, height = 1.3) {
    const ray = new Raycaster(
      model.localToWorld(new Vector3(x, height, z)),
      new Vector3(0, -1, 0),
    );
    const [hit] = ray.intersectObjects(model.children, false);
    assert.ok(hit);
    return hit;
  }
  for (const z of [6.7, 12, 18.25, 26.14, 34.25, 42.25, 45.65]) {
    const x = seminaryEast(z);
    const publicWalk = surface(x + 0.95, z);
    assert.ok(
      !streets.carriageways.some(({ points }) =>
        contains([x + 0.95, z], points),
      ),
    );
    assert.equal(publicWalk.object.material.userData.kind, "bolivar-clay");
    assert.ok(Math.abs(publicWalk.point.y - sidewalkLevel([x, z])) < 0.006);
    const underArch = surface(x - 1.35, z);
    assert.equal(underArch.object.userData.id, "seminario");
    assert.equal(underArch.object.material.userData.kind, "bolivar-clay");
    assert.ok(Math.abs(publicWalk.point.y - underArch.point.y) < 0.006);
  }
  const curbApproach = [-2.75, -2.94, -3.15, -3.7].map(
    (x) => surface(x, seminaryRamp.z).point.y,
  );
  assert.ok(curbApproach[0] - roadHeight < 0.03);
  assert.ok(curbApproach.slice(1).every((y, i) => y > curbApproach[i]));
  assert.ok(
    Math.abs(curbApproach.at(-1) - sidewalkLevel([-3.7, seminaryRamp.z])) <
      0.007,
  );
  assert.equal(
    surface(padreSeminaryBack(35) - 0.55, 35).object.material.userData.kind,
    "bolivar-clay",
  );
  assert.ok(Math.abs(surface(-61, 48.6).point.y - roadHeight) < 0.006);
});

test("San Luis has two open courtyards and the three street entrances connect through the wings", () => {
  const model = buildSite(data, streets);
  model.updateMatrixWorld(true);
  const seminary = model.children.filter(
    (mesh) => mesh.userData.id === "seminario",
  );
  function trace(origin, direction) {
    const ray = new Raycaster(
      model.localToWorld(new Vector3(...origin)),
      new Vector3(...direction).transformDirection(model.matrixWorld),
    );
    const [hit] = ray.intersectObjects(seminary, false);
    assert.ok(hit);
    return {
      point: model.worldToLocal(hit.point),
      kind: hit.object.material.userData.kind,
    };
  }
  const [paved, garden] = seminaryCourts;
  const center = (court) => (court.west + court.east) / 2;
  assert.equal(trace([center(paved), 30, 24], [0, -1, 0]).kind, "paving");
  assert.equal(
    trace([center(garden) - 4.5, 30, 29.6], [0, -1, 0]).kind,
    "lawn",
  );
  assert.equal(trace([-45.2, 30, 24], [0, -1, 0]).kind, "roof");
  assert.ok(
    trace([1.2, 1.62, (seminaryCorner.z + seminaryEnd) / 2], [-1, 0, 0]).point
      .x <
      paved.west + 3,
  );
  assert.ok(trace([-26.23, 1.65, 48.5], [0, 0, -1]).point.z < paved.north + 3);
  assert.ok(trace([-55.85, 1.65, 4.5], [0, 0, 1]).point.z > garden.south - 3);
  assert.ok(
    trace([-108.16, 1.65, 31.23], [1, 0, 0]).point.x > garden.west - 14,
  );
});

test("the Cordero galleries and the fenced atrium meet the public sidewalk", () => {
  for (const [point, material] of [
    [[102.1, 20], "clay"],
    [[103.1, 56], "red-pavers"],
    [[105.43, 82.3], "red-pavers"],
    [[106.25, 98.6], "red-pavers"],
  ]) {
    assert.ok(
      streets.walks.some(
        ({ points, finish }) => finish === material && contains(point, points),
      ),
    );
    assert.ok(point[0] < corderoWalkBack(point[1]));
  }
  const model = buildSite(data, streets);
  model.updateMatrixWorld(true);
  function firstHit(origin, direction, id) {
    const ray = new Raycaster(
      model.localToWorld(new Vector3(...origin)),
      new Vector3(...direction).transformDirection(model.matrixWorld),
    );
    const [hit] = ray.intersectObjects(
      model.children.filter((mesh) => mesh.userData.id === id),
      false,
    );
    assert.ok(hit);
    return model.worldToLocal(hit.point);
  }
  for (const [id, z] of [
    ["casa", 21.84],
    ["vieja", 46.05],
  ]) {
    assert.ok(firstHit([99, 2, z], [1, 0, 0], id).x > corderoArcade(z) + 2.0);
  }
  assert.ok(
    Math.abs(
      firstHit([102, 0.43, 95], [1, 0, 0], "vieja").x - corderoWalkBack(95),
    ) < 0.25,
  );
  assert.ok(
    Math.abs(firstHit([120, 0.43, 109], [0, 0, -1], "vieja").z - 107.43) < 0.25,
  );
  const { z, portal, halfGate } = sagrarioAccess;
  for (const dz of [-0.88, 0, 0.88]) {
    for (const y of [0.63, 1.58]) {
      const door = firstHit([102, y, z + dz], [1, 0, 0], "vieja");
      assert.ok(door.x > portal + 0.12 && door.x < portal + 0.5);
    }
  }
  for (const side of [-1, 1]) {
    const fenceZ = z + side * (halfGate + 0.25);
    assert.ok(
      Math.abs(
        firstHit([102, 1.58, fenceZ], [1, 0, 0], "vieja").x -
          corderoWalkBack(fenceZ),
      ) < 0.15,
    );
  }
});

test("the Sagrario tree beds leave the public walk and portal approach clear", () => {
  const { width, depth } = sagrarioTreeBed;
  const { z: gate, halfGate } = sagrarioAccess;
  for (const [x, z] of sagrarioTrees) {
    assert.ok(Math.abs(z - gate) > depth / 2 + halfGate);
    for (const end of [-1, 1]) {
      const t = z + (end * depth) / 2;
      assert.ok(corderoWalkBack(t) - (x + width / 2) > 1.18);
      for (const side of [-1, 1]) {
        const corner = [x + (side * width) / 2, t];
        assert.ok(
          streets.walks.some(
            ({ points, finish }) =>
              finish === "red-pavers" && contains(corner, points),
          ),
        );
        assert.ok(
          !streets.carriageways.some(({ points }) => contains(corner, points)),
        );
      }
    }
  }
});

test("vehicle tracks and turns clear the curbs, and park walkers stop inside them", () => {
  const { lanes } = roadGraph(data.ways);
  for (const lane of lanes) {
    for (const { points } of [lane.line, ...lane.b.turns.get(lane).values()]) {
      for (let i = 1; i < points.length; i++) {
        const [[ax, az], [bx, bz]] = points.slice(i - 1, i + 1);
        const dx = bx - ax,
          dz = bz - az;
        const length = Math.hypot(dx, dz);
        for (const t of [0.05, 0.5, 0.95]) {
          for (const side of [-0.9, 0.9]) {
            const point = [
              ax + dx * t - (dz * side) / length,
              az + dz * t + (dx * side) / length,
            ];
            assert.ok(
              streets.carriageways.some(({ points }) =>
                contains(point, points),
              ),
              `${lane.name} at ${point.join(", ")}`,
            );
          }
        }
      }
    }
  }
  for (const { p } of pedestrianGraph(data.ways, streets.parkBoundary)) {
    assert.ok(contains(p, streets.parkBoundary));
    assert.ok(!streets.carriageways.some(({ points }) => contains(p, points)));
  }
});

test("the front portals have real recesses and the Sucre arch opens into the south bay", () => {
  const model = buildSite(data, streets);
  model.updateMatrixWorld(true);
  const cathedral = model.children.filter(
    (mesh) => mesh.userData.id === "nueva",
  );
  function firstHit(origin, direction) {
    const ray = new Raycaster(
      model.localToWorld(new Vector3(...origin)),
      new Vector3(...direction).transformDirection(model.matrixWorld),
    );
    const [hit] = ray.intersectObjects(cathedral, false);
    assert.ok(hit);
    return model.worldToLocal(hit.point);
  }
  for (const z of [58.8, 75, 91.6])
    assert.ok(firstHit([6, 3, z], [-1, 0, 0]).x < -9);
  assert.ok(firstHit([6, 3, 81.8], [-1, 0, 0]).x > -3);
  assert.ok(firstHit([-6.95, 2, 103], [0, 0, -1]).z < 92);
});
