import { sample } from "./routes.js";
import { signals, signalTiming } from "./street-fixtures.js";

const { green, amber, clearance } = signalTiming;
const slot = green + amber + clearance;
const split = (clock) => (clock < slot ? 0 : 1);
const projection = ([x, z], [a, b], yaw) =>
  (x - a) * Math.sin(yaw) + (z - b) * Math.cos(yaw);

export function crossingArm(lane, center) {
  const incoming = sample(lane.line, lane.line.length).yaw;
  const shift = projection(center, lane.b.p, incoming);
  if (shift <= 0) return { lane, station: lane.line.length + shift };
  // A zebra beyond the junction belongs to the receiving arm. Cars from
  // either approach can reach it by going straight or turning.
  for (const out of lane.b.out) {
    const yaw = sample(out.line, out.start).yaw;
    const station = projection(center, lane.b.p, yaw);
    const across = projection(center, lane.b.p, yaw + Math.PI / 2);
    if (station > 0 && Math.abs(across) < 1.4)
      return { lane: out, station, outgoing: true };
  }
  return null;
}

export function trafficSignals(graph, isOccupied, zebraIsClear) {
  const byLane = new Map();
  const byKey = new Map(graph.lanes.map((lane) => [lane.key, lane]));
  const controllers = signals
    .map(({ offset, poles }) => {
      const lanes = poles
        .flatMap(({ faces }) => faces.map((key) => byKey.get(key)))
        .filter(Boolean);
      if (!lanes.length) return null;
      const controller = {
        node: lanes[0].b,
        clock: offset,
        crossing: null,
        request: null,
        extended: false,
      };
      for (const [phase, lane] of lanes.entries())
        byLane.set(lane.key, { controller, phase });
      return controller;
    })
    .filter(Boolean);
  let time = 0;

  const allRed = (controller) => controller.clock % slot >= green + amber;
  function aspect(id) {
    const head = byLane.get(id);
    if (!head) return null;
    const { controller, phase } = head;
    if (split(controller.clock) !== phase) return "red";
    const age = controller.clock % slot;
    return age < green ? "green" : age < green + amber ? "amber" : "red";
  }
  function step(dt) {
    time += dt;
    for (const controller of controllers) {
      if (controller.request?.expires <= time) controller.request = null;
      const { clock, crossing, request } = controller;
      const next = clock + dt;
      const age = clock % slot;
      if (
        crossing &&
        !crossing.arm.outgoing &&
        age < green &&
        age + dt >= green
      ) {
        controller.extended = true;
        continue;
      }
      if (
        age + dt >= slot &&
        (crossing || request || isOccupied(controller.node))
      )
        continue;
      controller.clock = next % (2 * slot);
      if (split(clock) !== split(controller.clock)) controller.extended = false;
    }
  }
  function tryCrossing(id, pedestrian) {
    const head = byLane.get(id);
    const arm = graph.crossings.get(id);
    if (!head || !arm) return false;
    const { controller, phase } = head;
    if (controller.crossing) return false;
    if (arm.outgoing) {
      // An outgoing zebra has a protected pedestrian interval. A request
      // holds the next clearance until the cars ahead of it have left.
      if (controller.request && controller.request.pedestrian !== pedestrian)
        return false;
      controller.request = { pedestrian, expires: time + 0.25 };
      if (
        !allRed(controller) ||
        isOccupied(controller.node) ||
        !zebraIsClear(arm)
      )
        return false;
      controller.request = null;
    } else {
      const age = controller.clock % slot;
      // Perpendicular vehicles cannot reach this incoming arm. Leave their
      // light green while people finish crossing, even if they walk slowly.
      if (
        split(controller.clock) === phase ||
        age >= green ||
        controller.extended ||
        !zebraIsClear(arm)
      )
        return false;
    }
    controller.crossing = { id, arm, pedestrian };
    return true;
  }
  function finishCrossing(id, pedestrian) {
    const controller = byLane.get(id)?.controller;
    if (
      controller?.crossing?.id === id &&
      controller.crossing.pedestrian === pedestrian
    )
      controller.crossing = null;
  }
  return { aspect, step, tryCrossing, finishCrossing };
}
