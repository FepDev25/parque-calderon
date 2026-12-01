import { Box3, Sphere, Spherical, TOUCH, Vector3, MathUtils } from "three";

export function cameraOrbit(camera, controls, site) {
  const bounds = new Box3().setFromObject(site);
  const targetBounds = bounds.clone().expandByScalar(4);
  const diameter = 2 * bounds.getBoundingSphere(new Sphere()).radius;
  // Orthographic framing depends on zoom. Keep the entire model between the
  // clipping planes regardless of the selected target or direction of orbit.
  const radius = diameter + 24;
  const sceneNear = camera.near;
  controls.minDistance = controls.maxDistance = radius;
  controls.zoomToCursor = true;
  controls.screenSpacePanning = false;
  camera.far = 2 * radius;
  camera.updateProjectionMatrix();
  const offset = new Vector3();
  const turn = new Spherical(radius);
  const clampedTarget = new Vector3();
  let flight = null;
  let touchMode = "orbit";

  function setTouchMode(mode) {
    touchMode = mode === "pan" ? "pan" : "orbit";
    if (!controls.touches) return touchMode;
    if (touchMode === "pan") {
      controls.touches.ONE = TOUCH.PAN;
      controls.touches.TWO = TOUCH.DOLLY_ROTATE;
    } else {
      controls.touches.ONE = TOUCH.ROTATE;
      controls.touches.TWO = TOUCH.DOLLY_PAN;
    }
    return touchMode;
  }
  const getTouchMode = () => touchMode;

  function stop() {
    flight = null;
  }
  function foreground(distance) {
    const near = distance ? Math.max(sceneNear, radius - distance) : sceneNear;
    if (camera.near === near) return;
    camera.near = near;
    camera.updateProjectionMatrix();
    controls.dispatchEvent({ type: "change" });
  }
  controls.addEventListener("start", () => {
    stop();
    foreground();
  });
  controls.addEventListener("change", () => {
    clampedTarget
      .copy(controls.target)
      .clamp(targetBounds.min, targetBounds.max);
    camera.position.add(offset.subVectors(clampedTarget, controls.target));
    controls.target.copy(clampedTarget);
    camera.updateMatrixWorld();
  });

  function frame(target, zoom, direction, start, streetDistance) {
    foreground();
    const end = new Spherical().setFromVector3(direction);
    if (start === null) {
      controls.target.copy(target);
      camera.position
        .copy(target)
        .add(offset.setFromSpherical(turn.set(radius, end.phi, end.theta)));
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      controls.update(0);
      foreground(streetDistance);
      stop();
      return;
    }
    const begin = new Spherical().setFromVector3(
      offset.subVectors(camera.position, controls.target),
    );
    const angle = end.theta - begin.theta;
    flight = {
      target,
      origin: controls.target.clone(),
      pitch: begin.phi,
      endPitch: end.phi,
      theta: begin.theta,
      sweep: Math.atan2(Math.sin(angle), Math.cos(angle)),
      zoom,
      initialZoom: camera.zoom,
      streetDistance,
      start,
    };
  }

  function update(now, dt) {
    if (flight) {
      const k = MathUtils.clamp((now - flight.start) / 700, 0, 1);
      const t = k * k * (3 - 2 * k);
      controls.target.lerpVectors(flight.origin, flight.target, t);
      turn.set(
        radius,
        MathUtils.lerp(flight.pitch, flight.endPitch, t),
        flight.theta + flight.sweep * t,
      );
      camera.position.copy(controls.target).add(offset.setFromSpherical(turn));
      camera.zoom = MathUtils.lerp(flight.initialZoom, flight.zoom, t);
      camera.updateProjectionMatrix();
      if (k === 1) {
        // An authored street-level view can start on this side of a nearby roof.
        foreground(flight.streetDistance);
        stop();
      }
    }
    controls.update(dt);
  }

  function follow(target, dt) {
    if (flight) return;
    offset
      .subVectors(target, controls.target)
      .multiplyScalar(1 - Math.exp(-dt * 9));
    controls.target.add(offset);
    camera.position.add(offset);
    controls.update(0);
  }

  function focus(point, zoom, start) {
    const dir = offset.subVectors(camera.position, controls.target).clone();
    const clampedZoom = MathUtils.clamp(
      zoom,
      controls.minZoom ?? 0.6,
      controls.maxZoom ?? 32,
    );
    frame(point, clampedZoom, dir, start);
  }

  function isTopDown() {
    const current = new Spherical().setFromVector3(
      offset.subVectors(camera.position, controls.target),
    );
    return current.phi < 0.45;
  }

  function toggleTilt(start) {
    const current = new Spherical().setFromVector3(
      offset.subVectors(camera.position, controls.target),
    );
    const wasTopDown = current.phi < 0.45;
    const targetPhi = wasTopDown ? 0.98 : 0.22;
    const dir = new Vector3().setFromSphericalCoords(
      radius,
      targetPhi,
      current.theta,
    );
    frame(controls.target.clone(), camera.zoom, dir, start);
    return !wasTopDown;
  }

  function alignNorth(start) {
    const current = new Spherical().setFromVector3(
      offset.subVectors(camera.position, controls.target),
    );
    const dir = new Vector3().setFromSphericalCoords(radius, current.phi, 0);
    frame(controls.target.clone(), camera.zoom, dir, start);
  }

  function panBy(right, forward, dt) {
    if (!right && !forward) return;
    stop();
    const theta = Math.atan2(
      camera.position.x - controls.target.x,
      camera.position.z - controls.target.z,
    );
    const step = (150 / Math.max(camera.zoom, 0.6)) * dt;
    const dx = (Math.cos(theta) * right - Math.sin(theta) * forward) * step;
    const dz = (-Math.sin(theta) * right - Math.cos(theta) * forward) * step;
    clampedTarget.set(
      controls.target.x + dx,
      controls.target.y,
      controls.target.z + dz,
    ).clamp(targetBounds.min, targetBounds.max);
    offset.subVectors(clampedTarget, controls.target);
    controls.target.copy(clampedTarget);
    camera.position.add(offset);
    controls.update(0);
  }

  function rotateBy(deltaAzimuth) {
    if (!deltaAzimuth) return;
    stop();
    const current = new Spherical().setFromVector3(
      offset.subVectors(camera.position, controls.target),
    );
    current.radius = radius;
    current.theta += deltaAzimuth;
    camera.position
      .copy(controls.target)
      .add(offset.setFromSpherical(current));
    controls.update(0);
  }

  return {
    frame,
    update,
    stop,
    follow,
    focus,
    toggleTilt,
    isTopDown,
    alignNorth,
    panBy,
    rotateBy,
    setTouchMode,
    getTouchMode,
    resetDepth: () => foreground(),
  };
}
