import { Box3, Sphere, Spherical, Vector3, MathUtils } from "three";

export function cameraOrbit(camera, controls, site) {
  const bounds = new Box3().setFromObject(site);
  const targetBounds = bounds.clone().expandByScalar(4);
  const diameter = 2 * bounds.getBoundingSphere(new Sphere()).radius;
  // Orthographic framing depends on zoom. Keep the entire model between the
  // clipping planes regardless of the selected target or direction of orbit.
  const radius = diameter + 24;
  const sceneNear = camera.near;
  controls.minDistance = controls.maxDistance = radius;
  camera.far = 2 * radius;
  camera.updateProjectionMatrix();
  const offset = new Vector3();
  const turn = new Spherical(radius);
  const clampedTarget = new Vector3();
  let flight = null;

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

  return { frame, update, stop, follow, resetDepth: () => foreground() };
}
