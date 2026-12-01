import { clipToSite, perimeter } from "../src/site-boundary.js";
import { cathedralCenter, cathedralDomes, cathedralWall, transept } from "../src/cathedral-layout.js";
import { carmenFront, carmenNave, flowerStalls, flowerTree, floresAtrium } from "../src/flores-layout.js";
import { sitePoint } from "../src/geography.js";
import {
  sucreWayIds,
  sucreWest,
  salonFront,
  salonTrees,
  salonWest,
  salonOuterCorner,
  southSucreBack,
} from "../src/sucre-layout.js";
import {
  gardenBeds,
  broadTrees,
  palms,
  araucarias,
  planting,
  parkBenches,
  parkLamps,
  parkBins,
  flagstaffs,
  southSeat,
  fountainCenter,
} from "../src/park-layout.js";
import { bollardSites, curbAnchor, signals } from "../src/street-fixtures.js";
import { curbRampLevel } from "../src/crossing-ramps.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Raycaster, Vector3 } from "three";
import { buildSite, retractFromCurbs } from "../src/model.js";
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
  bolivarWayIds,
  gobernacionEast,
  gobernacionEntrance,
} from "../src/bolivar-frontage.js";
import {
  westBolivarWayIds,
} from "../src/bolivar-west-frontage.js";
import {
  municipalFootprints,
  municipalFront,
  municipalTrees,
  municipalWayIds,
} from "../src/municipal-block.js";
import {
  aguirreCurbEast,
  aguirreCurbWest,
  aguirreEastFront,
  aguirreGarageRamp,
  aguirrePedestrian,
  aguirreWestFront,
  aguirreWestLots,
  aguirreWestWayIds,
  aguirreLotOutline,
  cathedralRearLine,
} from "../src/aguirre-layout.js";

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

test("Padre Aguirre keeps both uneven walks clear and joins the pedestrian section at Sucre", () => {
  const widths = [];
  for (const z of [9, 17, 26, 36, 43, 48, 55, 64, 75, 82, 90, 96]) {
    const west = aguirreCurbWest(z),
      east = aguirreCurbEast(z);
    const center = [(west + east) / 2, z];
    widths.push(east - west);
    assert.ok(
      streets.carriageways.some(
        ({ points, finish }) =>
          finish === "aguirre-setts" && contains(center, points),
      ),
      JSON.stringify(center),
    );
    for (const x of [
      (west + aguirreWestFront(z)) / 2,
      (east + aguirreEastFront(z)) / 2,
    ]) {
      assert.ok(
        streets.walks.some(
          ({ points, finish }) =>
            finish === "bolivar-clay" && contains([x, z], points),
        ),
        JSON.stringify([x, z]),
      );
      assert.ok(
        !streets.carriageways.some(({ points }) => contains([x, z], points)),
      );
    }
  }
  assert.ok(Math.max(...widths) - Math.min(...widths) > 0.95);
  const { z } = aguirreGarageRamp;
  const ramp = streets.walks.find(
    ({ points, level }) =>
      level && contains([aguirreCurbEast(z) + 0.17, z], points),
  );
  assert.ok(ramp);
  assert.ok(ramp.level([aguirreCurbEast(z) + 0.17, z]) < roadHeight + 0.05);
  assert.ok(
    streets.walks.some(
      ({ points, finish }) =>
        finish === "aguirre-pedestrian" && contains([-107, 120], points),
    ),
  );
  assert.ok(
    !roadGraph(data.ways).lanes.some(({ id }) => id === aguirrePedestrian),
  );
  for (const lot of aguirreWestLots)
    for (const [x, z] of aguirreLotOutline(lot))
      assert.ok(x <= aguirreCurbWest(z) - 1.3);
});

test("the cathedral rear has recessed doors and Santa Ana remains open beyond its gate", () => {
  const model = buildSite(data, streets);
  model.updateMatrixWorld(true);
  function eastward(x, y, z, objects) {
    const origin = model.localToWorld(new Vector3(x, y, z));
    const next = model.localToWorld(new Vector3(x + 1, y, z));
    const [hit] = new Raycaster(
      origin,
      next.sub(origin).normalize(),
    ).intersectObjects(objects, false);
    return hit && model.worldToLocal(hit.point.clone()).x;
  }
  const cathedral = model.children.filter(
    (mesh) => mesh.userData.id === "nueva",
  );
  const door = eastward(-106, 2.35, 54.11, cathedral);
  const pier = eastward(-106, 2.35, 56.25, cathedral);
  assert.ok(door - cathedralRearLine(54.11) > 0.25);
  assert.ok(Math.abs(pier - cathedralRearLine(56.25)) < 0.05);
  assert.ok(door - pier > 0.25);
  const gate = eastward(-108.5, 1.7, 50.8, model.children);
  assert.ok(gate === undefined || gate > -97.1);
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
    [[-108.5, 14], "bolivar-clay"],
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
    const level = sidewalkLevel([x, z]);
    const ramps = streets.crossings.find(({ id }) => id === "benigno-norte").ramps;
    const publicWalk = surface(x + 0.95, z);
    assert.ok(
      !streets.carriageways.some(({ points }) =>
        contains([x + 0.95, z], points),
      ),
    );
    assert.equal(publicWalk.object.material.userData.kind, "bolivar-clay");
    assert.ok(Math.abs(publicWalk.point.y - curbRampLevel([x + 0.95, z], level, ramps)) < 0.006);
    const underArch = surface(x - 1.35, z);
    assert.equal(underArch.object.userData.id, "seminario");
    assert.equal(underArch.object.material.userData.kind, "bolivar-clay");
    assert.ok(Math.abs(level - underArch.point.y) < 0.006);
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
  assert.ok(Math.abs(surface(-61, 48.6).point.y - sidewalkLevel([-61, 48.6])) < 0.009);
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
    ["canonigos", 46.05],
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
    return hit && model.worldToLocal(hit.point);
  }
  for (const z of [58.8, 75, 91.6])
    assert.ok(firstHit([6, 3, z], [-1, 0, 0]).x < -9);
  assert.ok(firstHit([6, 3, 81.8], [-1, 0, 0]).x > -3);
  const through = firstHit([-6.95, 2, 103], [0, 0, -1]);
  assert.ok(!through || through.z < 92);
});

test("the cathedral has six alternating domes and only Sucre opens at the transept", () => {
  const model = buildSite(data, streets);
  model.updateMatrixWorld(true);
  const cathedral = model.children.filter((mesh) => mesh.userData.id === "nueva");
  function hit(origin, direction) {
    const ray = new Raycaster(model.localToWorld(new Vector3(...origin)),
      new Vector3(...direction).transformDirection(model.matrixWorld));
    const [first] = ray.intersectObjects(cathedral, false);
    return first && model.worldToLocal(first.point);
  }

  const peaks = cathedralDomes.map(({ x }) => hit([x, 60, cathedralCenter], [0, -1, 0]).y);
  assert.deepEqual(peaks.map((y) => y > 44), [true, false, true, false, true, false]);
  assert.ok(peaks[2] > peaks[0] + 3 && peaks[2] > peaks[4] + 3);

  const south = cathedralWall(transept, 1), north = cathedralWall(transept, -1);
  assert.ok(hit([transept, 3, south + 2], [0, 0, -1]).z < south - 0.15);
  assert.ok(Math.abs(hit([transept, 3, north - 2], [0, 0, 1]).z - north) < 0.05);

  const linked = hit([-7.77, 2.34, cathedralCenter], [0, 0, -1]);
  assert.ok(!linked || linked.z < 52.3);
  assert.ok(hit([-9.43, 2.34, cathedralCenter], [0, 0, -1]).z > 67);
});

test("park bollards follow all four curb lines while leaving zebra approaches and signal poles clear", () => {
  const poles = signals.flatMap(({ poles }) =>
    poles.map(({ curb }) => curbAnchor(streets.curbs, curb, 0.58).point),
  );
  const crossings = streetCrossings(data.ways);
  const points = bollardSites(streets.curbs, crossings, poles)
    .filter(({ type }) => type === "park")
    .map(({ point }) => point);
  for (const side of [
    ([x]) => x < 8,
    ([x]) => x > 93,
    ([, z]) => z < 6,
    ([, z]) => z > 104,
  ])
    assert.ok(points.filter(side).length > 28);
  for (const [x, z] of points) {
    assert.ok(contains([x, z], streets.parkBoundary));
    assert.ok(poles.every(([px, pz]) => Math.hypot(px - x, pz - z) >= 0.85));
    for (const {
      center: [cx, cz],
      across: [dx, dz],
      half,
    } of crossings) {
      const lateral = (x - cx) * dx + (z - cz) * dz;
      const depth = (z - cz) * dx - (x - cx) * dz;
      assert.ok(Math.abs(lateral) >= half + 1.55 || Math.abs(depth) >= 1.67);
    }
  }
});

test("park furniture and planted beds leave the mapped pedestrian corridors clear", () => {
  const nodes = pedestrianGraph(data.ways, streets.parkBoundary);
  const isBed = (pt) => gardenBeds.some(({ points }) => contains(pt, points));
  for (const [x, z] of [...broadTrees, ...palms, ...planting])
    assert.ok(isBed([x, z]), `planting at ${x}, ${z} needs a bed`);
  const furniture = [...parkLamps, ...parkBins, ...flagstaffs, ...parkBenches];
  for (const [x, z] of [...furniture, ...araucarias, southSeat, fountainCenter])
    assert.ok(contains([x, z], streets.parkBoundary));
  for (const [x, z, degrees] of parkBenches) {
    const a = (degrees * Math.PI) / 180;
    for (const u of [-1, 0, 1])
      for (const v of [-0.31, 0.24])
        assert.ok(
          !isBed([
            x + Math.cos(a) * u + Math.sin(a) * v,
            z - Math.sin(a) * u + Math.cos(a) * v,
          ]),
        );
  }

  for (const staff of flagstaffs) assert.ok(!isBed(staff));
  for (const [i, a] of nodes.entries()) {
    for (const b of a.links.filter((n) => nodes.indexOf(n) > i)) {
      const dx = b.p[0] - a.p[0],
        dz = b.p[1] - a.p[1];
      const len = Math.hypot(dx, dz);
      const steps = Math.max(2, Math.ceil(len / 0.35));
      for (let j = 0; j <= steps; j++) {
        const x = a.p[0] + (dx * j) / steps,
          z = a.p[1] + (dz * j) / steps;
        for (const e of [-1.425, 0, 1.425]) {
          const p = [x - (dz / len) * e, z + (dx / len) * e];
          assert.ok(!isBed(p), `garden overlaps a path at ${p.join(", ")}`);
        }
        for (const [fx, fz] of furniture)
          assert.ok(
            Math.hypot(fx - x, fz - z) > 1.16,
            `furniture on path at ${fx}, ${fz}`,
          );
        assert.ok(Math.hypot(southSeat[0] - x, southSeat[1] - z) > 2.75);
        assert.ok(
          Math.hypot(fountainCenter[0] - x, fountainCenter[1] - z) > 5.5,
        );
      }
    }
  }
});

test("Sucre connects the open Salón gallery and flower plaza to the sidewalk", () => {
  function onWalk(p, finish) {
    return streets.walks.some(
      (w) => w.finish === finish && contains(p, w.points),
    );
  }
  for (const { x, z, width, depth } of salonTrees)
    for (const dx of [-width / 2, width / 2])
      for (const dz of [-depth / 2, depth / 2])
        assert.ok(onWalk([x + dx, z + dz], "terracotta"));
  for (const x of [-32, -25, -19, -12, -6]) {
    assert.ok(onWalk([x, salonFront(x) - 0.4], "terracotta"));
    assert.ok(onWalk([x, southSucreBack(x) - 0.5], "terracotta"));
  }
  assert.ok(
    streets.carriageways.some(
      (face) =>
        face.finish === "sucre-setts" && contains([-45, 106], face.points),
    ),
  );
  assert.ok(
    streets.carriageways.some(
      (face) => face.finish === "plaza" && contains([-90, 104.4], face.points),
    ),
  );
  assert.ok(contains(flowerTree, perimeter));
  const model = buildSite(data, streets);
  model.updateMatrixWorld(true);
  const salon = model.children.filter((mesh) => mesh.userData.id === "salon");
  function galleryHit(x, y) {
    const ray = new Raycaster(
      model.localToWorld(new Vector3(x, y, 109)),
      new Vector3(0, 0, 1).transformDirection(model.matrixWorld),
    );
    const [hit] = ray.intersectObjects(salon, false);
    assert.ok(hit);
    return model.worldToLocal(hit.point).z;
  }
  for (let i = 0; i < 7; i++) {
    const x = salonWest + ((salonOuterCorner - salonWest) * (i + 0.5)) / 7;
    assert.ok(galleryHit(x, 1.65) - galleryHit(x, 5.3) > 2.1);
  }
});

test("the flower stalls frame an open atrium and Padre Aguirre stays pedestrian beside the nave", () => {
  const nave = carmenNave(data.ways);
  assert.equal(nave.length, 4);
  assert.deepEqual(clipToSite(nave), nave);
  for (const z of [111, 116, 121, 126.9]) {
    const approach = [carmenFront.x, z];
    assert.ok(contains(approach, floresAtrium));
    for (const { x, z: stallZ, yaw, w, d } of flowerStalls) {
      const dx = approach[0] - x, dz = approach[1] - stallZ;
      const u = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      const v = dx * Math.sin(yaw) + dz * Math.cos(yaw);
      assert.ok(Math.abs(u) > w / 2 || Math.abs(v) > d / 2);
    }
  }
  for (const p of [[-102.5, 129.5], [-104.3, 151.2], [-106, 169.5]]) {
    assert.ok(streets.walks.some(({ points, finish }) =>
      finish === "aguirre-pedestrian" && contains(p, points)));
    assert.ok(!streets.carriageways.some(({ points }) => contains(p, points)));
  }
});

test("Carmen has recessed joinery, open belfries and a roof at the mapped rear of the nave", () => {
  const model = buildSite(data, streets);
  model.updateMatrixWorld(true);
  const church = model.children.filter((mesh) => mesh.userData.id === "carmen");
  const { x, z, yaw } = carmenFront;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  function hit(origin, direction) {
    const ray = new Raycaster(model.localToWorld(new Vector3(...origin)),
      new Vector3(...direction).transformDirection(model.matrixWorld));
    const [first] = ray.intersectObjects(church, false);
    assert.ok(first, `no geometry from ${origin}`);
    return first;
  }
  const facing = (u, y) => hit([x + c * u + 3 * s, y, z - s * u + 3 * c], [-s, 0, -c]).distance;
  assert.ok(facing(1.08, 1.8) > facing(1.65, 1.8) + 0.3);
  assert.ok(facing(3.14, 7.77) > facing(2.16, 7.77) + 0.3);
  for (const sign of [-1, 1])
    assert.ok(facing(sign * 6.12, 12.52) > facing(sign * 7.08, 12.52) + 0.25);
  const roof = hit([-92.9, 21, 166.7], [0, -1, 0]);
  assert.ok(roof.point.y > 11.5);
});

test("cathedral Sucre walk stays wide and uniform, no site sidewalk pinches, and generic OSM buildings clear curbs", () => {
  const sucrePts = data.ways.find((w) => w.id === sucreWest).p.map(sitePoint);
  const roadZAt = (x) => {
    for (let i = 1; i < sucrePts.length; i++) {
      const [x0, z0] = sucrePts[i - 1],
        [x1, z1] = sucrePts[i];
      if ((x >= x0 && x <= x1) || (x >= x1 && x <= x0))
        return z0 + ((x - x0) / (x1 - x0)) * (z1 - z0);
    }
    return null;
  };
  const cathWidths = [-5, -25, -55, -75, -95, -101].map(
    (x) => roadZAt(x) - 2.55 - cathedralWall(x, 1),
  );
  assert.ok(Math.min(...cathWidths) >= 5.0, JSON.stringify(cathWidths));
  assert.ok(
    Math.max(...cathWidths) - Math.min(...cathWidths) < 1.0,
    JSON.stringify(cathWidths),
  );

  for (const c of streets.curbs) {
    if (!c.edge || c.edge.length !== 2 || !c.backs || c.backs.length !== 2)
      continue;
    const len = Math.hypot(
      c.edge[1][0] - c.edge[0][0],
      c.edge[1][1] - c.edge[0][1],
    );
    if (len < 2.5) continue;
    if (
      clipToSite([c.edge[0]]).length === 0 &&
      clipToSite([c.edge[1]]).length === 0
    )
      continue;
    const w0 = Math.hypot(
      c.backs[0][0] - c.edge[0][0],
      c.backs[0][1] - c.edge[0][1],
    );
    const w1 = Math.hypot(
      c.backs[1][0] - c.edge[1][0],
      c.backs[1][1] - c.edge[1][1],
    );
    assert.ok(
      Math.min(w0, w1) >= 1.6,
      `narrow walk ${c.finish}: ${w0.toFixed(2)}m -> ${w1.toFixed(2)}m`,
    );
  }

  const distToSeg = (p, a, b) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1];
    const l2 = dx * dx + dz * dz;
    if (l2 < 1e-6) return Math.hypot(p[0] - a[0], p[1] - a[1]);
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2));
    return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dz));
  };
  const customSkips = new Set([
    "1081353723",
    "252683990",
    "1271376411",
    "1081357982",
    "1081353732",
    "1431213862",
    "1177257292",
  ]);
  const curbEdges = streets.curbs
    .filter((c) => c.edge?.length === 2)
    .map((c) => c.edge);
  for (const way of data.ways.filter((v) => v.t.building)) {
    if (
      sucreWayIds.has(way.id) ||
      municipalWayIds.has(way.id) ||
      bolivarWayIds.has(way.id) ||
      aguirreWestWayIds.has(way.id) ||
      westBolivarWayIds.has(way.id) ||
      customSkips.has(way.id)
    )
      continue;
    const pts = way.p.slice(0, -1).map(sitePoint);
    if (pts.length < 3) continue;
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length,
      cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    if (cx < 0 && cx > -100 && cz > 0 && cz < 48) continue;
    const clipped = retractFromCurbs(clipToSite(pts), streets.curbs);
    if (clipped.length < 3) continue;
    for (const p of clipped) {
      for (const [a, b] of curbEdges) {
        const d = distToSeg(p, a, b);
        assert.ok(
          d >= 1.65,
          `way ${way.id} vertex (${p[0].toFixed(1)}, ${p[1].toFixed(1)}) within ${d.toFixed(2)}m of curb`,
        );
      }
    }
  }
});
