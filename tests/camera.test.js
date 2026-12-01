import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Box3, OrthographicCamera, TOUCH, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { worldPoint } from "../src/geography.js";
import { places } from "../src/heritage-catalog.js";
import { buildSite } from "../src/model.js";
import { cameraOrbit } from "../src/scene-camera.js";

test("landmark flights and navigation keep the entire diorama between the clipping planes", () => {
  const data = JSON.parse(
    readFileSync(new URL("../public/data/site.json", import.meta.url)),
  );
  const site = buildSite(data);
  const bounds = new Box3().setFromObject(site);
  assert.ok([...bounds.min, ...bounds.max].every(Number.isFinite));

  const camera = new OrthographicCamera(-160, 160, 100, -100, 0.5, 1600);
  const controls = new OrbitControls(camera);
  const orbit = cameraOrbit(camera, controls, site);
  const corners = [bounds.min.x, bounds.max.x].flatMap((x) =>
    [bounds.min.y, bounds.max.y].flatMap((y) =>
      [bounds.min.z, bounds.max.z].map((z) => new Vector3(x, y, z)),
    ),
  );
  const distance = controls.minDistance;
  function assertDepth() {
    assert.ok(Math.abs(controls.getDistance() - distance) < 1e-8);
    camera.updateMatrixWorld();
    for (const corner of corners) {
      const depth = -corner.clone().applyMatrix4(camera.matrixWorldInverse).z;
      assert.ok(depth > camera.near && depth < camera.far);
    }
  }
  function frame(id, start) {
    const place = places.find((p) => p.id === id);
    const [x, z] = worldPoint(place.point);
    orbit.frame(
      new Vector3(x, place.eye, z),
      place.zoom,
      new Vector3(...place.camera),
      start,
    );
  }
  frame("flores", null);
  assertDepth();
  frame("salon", 1000);
  for (let now = 1000; now <= 1700; now += 25) {
    orbit.update(now, 1 / 60);
    assertDepth();
  }
  for (const { views, ...place } of places) {
    for (const preset of [place, ...(views ?? [])]) {
      if (!preset.camera) continue;
      const [x, z] = worldPoint(preset.point);
      orbit.frame(
        new Vector3(x, preset.eye, z),
        preset.zoom,
        new Vector3(...preset.camera),
        null,
      );
      assertDepth();
    }
  }

  frame("flores", 2000);
  orbit.update(2050, 1 / 60);
  controls.dispatchEvent({ type: "start" });
  const interrupted = controls.target.clone();
  orbit.update(3000, 1 / 60);
  assert.ok(controls.target.distanceTo(interrupted) < 1e-8);
  assertDepth();

  controls.target.set(2000, 2000, -2000);
  controls.update();
  assert.ok(bounds.clone().expandByScalar(4).containsPoint(controls.target));
  assertDepth();

  const shop = places.find(({ id }) => id === "bolivar").views
    .find(({ label }) => label === "Mostrador de paletas");
  const [x, z] = worldPoint(shop.point);
  orbit.frame(new Vector3(x, shop.eye, z), shop.zoom, new Vector3(...shop.camera), 5000, shop.streetDistance);
  orbit.update(5350, 1 / 60);
  assertDepth();
  orbit.update(5700, 1 / 60);
  assert.equal(camera.near, distance - shop.streetDistance);
  controls.dispatchEvent({ type: "start" });
  assert.equal(camera.near, 0.5);
  assertDepth();
});

test("camera orbit supports zoomToCursor, ground panning, top-down tilt, north alignment and touch modes", () => {
  const data = JSON.parse(
    readFileSync(new URL("../public/data/site.json", import.meta.url)),
  );
  const site = buildSite(data);
  const bounds = new Box3().setFromObject(site);
  const camera = new OrthographicCamera(-160, 160, 100, -100, 0.5, 1600);
  const controls = new OrbitControls(camera);
  controls.minZoom = 0.6;
  controls.maxZoom = 32;
  const orbit = cameraOrbit(camera, controls, site);

  assert.equal(controls.zoomToCursor, true);
  assert.equal(controls.screenSpacePanning, false);

  const [fx, fz] = worldPoint([-92, 106]);
  orbit.frame(new Vector3(0, 4, 0), 1, new Vector3(195, 194, 245), null);
  orbit.focus(new Vector3(fx, 1, fz), 6, null);
  assert.equal(camera.zoom, 6);
  assert.ok(Math.hypot(controls.target.x - fx, controls.target.z - fz) < 1e-6);

  assert.equal(orbit.isTopDown(), false);
  const becameTop = orbit.toggleTilt(null);
  assert.equal(becameTop, true);
  assert.equal(orbit.isTopDown(), true);
  assert.equal(orbit.toggleTilt(null), false);
  assert.equal(orbit.isTopDown(), false);

  orbit.rotateBy(0.75);
  assert.ok(Math.abs(controls.getAzimuthalAngle()) > 0.2);
  orbit.alignNorth(null);
  assert.ok(Math.abs(controls.getAzimuthalAngle()) < 1e-4);

  const yBefore = controls.target.y;
  const xBefore = controls.target.x;
  orbit.panBy(1, 0.5, 0.5);
  assert.equal(controls.target.y, yBefore);
  assert.notEqual(controls.target.x, xBefore);
  orbit.panBy(1000, 1000, 1);
  assert.ok(bounds.clone().expandByScalar(4).containsPoint(controls.target));

  assert.equal(orbit.getTouchMode(), "orbit");
  assert.equal(orbit.setTouchMode("pan"), "pan");
  assert.equal(controls.touches.ONE, TOUCH.PAN);
  assert.equal(controls.touches.TWO, TOUCH.DOLLY_ROTATE);
  assert.equal(orbit.setTouchMode("orbit"), "orbit");
  assert.equal(controls.touches.ONE, TOUCH.ROTATE);
  assert.equal(controls.touches.TWO, TOUCH.DOLLY_PAN);
});
