import { movePose, previousPose, walkingPose, walkTo } from "./simulation.js";
import { busSize } from "./tour-route.js";
import { sidewalkHeight } from "./streets.js";

export const deckHeight = 2.47;
export const stairs = {
  x: -0.72,
  bottom: 2.96,
  top: -0.66,
  base: 0.46,
  steps: 11,
};
export const door = { x: -1.17, z: 2.97, half: 0.47 };
export const benchRows = [
  { x: 0.73, z: [2.29, 1.37, 0.45, -0.47, -1.39, -2.31, -3.23] },
  { x: -0.73, z: [-1.39, -2.31, -3.23] },
];
export const dwell = 60; // advance() maps two fixed-step seconds to one clock minute.
const firstDeparture = 22;
const group = [
  "passenger",
  "shutter",
  "olderPhoto",
  "familyVisitor",
  "young",
  "cholaDiaria",
];
const seats = [
  [0.73, 2.29],
  [-0.73, -3.23],
  [0.73, 0.45],
  [-0.73, -2.31],
  [0.73, -1.39],
  [0.73, -3.23],
];
const wait = (index) => [104.39 + 0.08 * Math.sin(index), 83.22 + 0.69 * index];
// Unloading leaves along the curb before the group enters from the back of the queue.
const landing = [103.48, 81.99, sidewalkHeight];
const exit = [103.59, 78.65, sidewalkHeight];
const arrival = [
  [105.65, 89.3, sidewalkHeight],
  [105.57, 86.9, sidewalkHeight],
  [104.72, 86.45, sidewalkHeight],
];

function localPoint(pose, x, z) {
  const sin = Math.sin(pose.yaw),
    cos = Math.cos(pose.yaw);
  return [pose.p[0] + cos * x + sin * z, pose.p[1] - sin * x + cos * z];
}

export function touristPassengers(flow) {
  const bus = flow.bus;
  const dock = bus.pose;
  const onBus = (x, z, height) => [
    ...localPoint(dock, x, z),
    busSize.ground + height,
  ];
  const entry = [
    landing,
    onBus(door.x, door.z, 0.19),
    onBus(stairs.x, stairs.bottom, stairs.base),
    onBus(stairs.x, stairs.top, deckHeight),
    onBus(stairs.x, -0.92, deckHeight),
    onBus(0, -0.92, deckHeight),
  ];
  const paths = seats.map(([x, z]) => [
    ...entry,
    onBus(0, z + 0.4, deckHeight),
    onBus(x, z + 0.4, deckHeight),
  ]);
  const people = group.map((profile, i) => ({
    ...walkingPose(wait(i), Math.PI),
    profile,
    height: sidewalkHeight,
    active: true,
    stage: "queue",
    progress: 0,
    sit: 0,
    previousSit: 0,
    riding: false,
    index: i,
  }));
  let elapsed = 0,
    aboardTime = 0,
    handledLoops = 0,
    next = 0,
    transferDelay = 0.95;
  let phase = "boarding";
  const target = [0, 0];

  function move(person, point, dt, pace) {
    target[0] = point[0];
    target[1] = point[1];
    const remaining = Math.hypot(
      point[0] - person.pos[0],
      point[1] - person.pos[1],
    );
    const reached = walkTo(person, target, dt, pace);
    person.height +=
      (point[2] - person.height) *
      (reached ? 1 : Math.min(1, (pace * dt) / remaining));
    return reached;
  }

  function ride(person, dt) {
    const [x, z] = seats[person.index];
    const [px, pz] = localPoint(bus.pose, x, z + 0.4);
    person.pos[0] = px;
    person.pos[1] = pz;
    movePose(person, dt, 0, bus.pose.yaw);
    person.height = busSize.ground + deckHeight;
    person.sit = Math.min(1, person.sit + dt * 1.8);
  }

  function resetQueue() {
    phase = "boarding";
    next = 0;
    transferDelay = 1.2;
    for (const person of people) {
      Object.assign(person, walkingPose(arrival[0].slice(0, 2), Math.PI), {
        height: sidewalkHeight,
        prevHeight: sidewalkHeight,
        stage: "arriving",
        active: false,
        riding: false,
        progress: 1,
        arrivalIn: 0.4 + 1.42 * person.index,
      });
    }
  }

  function turn() {
    if (phase === "boarding") {
      const person = people[next];
      if (
        person?.stage !== "queue" ||
        Math.hypot(person.pos[0] - wait(0)[0], person.pos[1] - wait(0)[1]) >
          0.06
      )
        return;
      person.stage = "ascending";
      person.progress = 0;
      next++;
      transferDelay = 1.6;
    } else {
      const order = [3, 4, 2, 0, 1, 5]; // Open the aisle from the landing outward.
      const person = people[order[next]];
      // A single staircase carries one direction at a time.
      if (
        !person ||
        people.some((p) => p.stage === "descending" && p.progress > 2)
      )
        return;
      person.stage = "descending";
      person.riding = false;
      person.progress = paths[person.index].length - 2;
      next++;
      transferDelay = 1.5;
    }
  }

  return {
    people,
    get doorOpen() {
      return (
        bus.parked &&
        (phase === "unloading" || people.some((person) => !person.riding))
      );
    },
    get status() {
      const aboard = people.filter((person) => person.riding).length;
      if (!bus.parked) return `Bus turístico · ${aboard} a bordo`;
      if (phase === "unloading") return "Bus turístico · desembarque";
      if (aboard < people.length)
        return `Embarcando · ${aboard} de ${people.length}`;
      if (flow.settings.closed)
        return "Bus en espera · Benigno Malo restringida";
      const until = Math.ceil(
        ((bus.loops ? dwell : firstDeparture) - elapsed) / 2,
      );
      return until > 0
        ? `Bus turístico · salida en ${until} min`
        : "Bus turístico · listo para salir";
    },
    step(dt) {
      if (bus.parked && bus.loops !== handledLoops) {
        handledLoops = bus.loops;
        phase = "unloading";
        elapsed = next = aboardTime = 0;
        transferDelay = 0.55;
      }
      if (bus.parked) {
        elapsed += dt;
        if ((transferDelay -= dt) <= 0 && next < people.length) turn();
      } else aboardTime += dt;
      for (const person of people) {
        if (person.stage === "arriving" && !person.active)
          person.active = (person.arrivalIn -= dt) <= 0;
        if (!person.active) continue;
        previousPose(person);
        person.prevHeight = person.height;
        person.previousSit = person.sit;
        const photoTime = (aboardTime % 19) - 6.4;
        const takingPhoto =
          person.index === 1 &&
          person.riding &&
          photoTime > 0 &&
          photoTime < 3.3;
        person.action = takingPhoto ? "photo" : undefined;
        person.prop = takingPhoto ? "camera" : undefined;
        person.actionTime = photoTime;
        person.actionDuration = 3.3;
        const path = paths[person.index];
        switch (person.stage) {
          case "arriving":
            if (
              move(person, arrival[person.progress], dt, 1.1) &&
              ++person.progress === arrival.length
            )
              person.stage = "queue";
            break;
          case "queue": {
            const point = wait(person.index - next);
            if (
              Math.hypot(person.pos[0] - point[0], person.pos[1] - point[1]) >
              0.015
            )
              walkTo(person, point, dt, 0.88);
            else movePose(person, dt, 0, Math.PI);
            break;
          }
          case "ascending":
            if (
              move(person, path[person.progress], dt, 1.13) &&
              ++person.progress === path.length
            ) {
              person.stage = "riding";
              person.riding = true;
            }
            break;
          case "riding":
            ride(person, dt);
            break;
          case "descending":
            if (person.sit > 0) {
              person.sit = Math.max(0, person.sit - dt * 2.4);
              movePose(person, dt, 0, person.yaw);
            } else if (
              move(person, path[person.progress], dt, 1.29) &&
              --person.progress < 0
            )
              person.stage = "leaving";
            break;
          case "leaving":
            if (move(person, exit, dt, 1.27)) person.active = false;
            break;
        }
      }
      if (!bus.parked) return;
      if (phase === "unloading" && people.every((person) => !person.active))
        resetQueue();
      if (
        phase === "boarding" &&
        people.every((person) => person.riding && person.sit === 1)
      )
        bus.ready = elapsed >= (bus.loops ? dwell : firstDeparture);
    },
  };
}
