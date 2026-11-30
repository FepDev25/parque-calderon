import { seeded, sitePoint } from "./geography.js";
import { clipSegment } from "./site-boundary.js";
import { angleBetween, distance, sample, shortestPath, track } from "./routes.js";
import { signalStop } from "./street-fixtures.js";
import { crossingArm, trafficSignals } from "./traffic-signals.js";
import { streetCrossings } from "./streets.js";
import { busSize, inBerth, tourLanePose } from "./tour-route.js";
import { assignVehicle } from "./fleet.js";

export const managedStreet = "337277951"; // Benigno Malo, Bolívar → Sucre
export const capacity = 44;
const bumperGap = 1.35;
const referenceLength = 4.2;
const comfortBrake = 2.65;
const headway = 0.62;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const extraLength = (car) => ((car?.length ?? referenceLength) - referenceLength) / 2;
export const followingGap = (leader, follower) =>
  (leader.length + follower.length) / 2 + bumperGap;

export function roadGraph(ways) {
  const nodes = new Map(),
    lanes = [];
  function node(p) {
    const key = p.map((x) => x.toFixed(2)).join("/");
    if (!nodes.has(key))
      nodes.set(key, { p, input: [], out: [], turns: new Map() });
    return nodes.get(key);
  }
  const drivable = ways.filter(
    (w) =>
      w.t.highway === "residential" &&
      w.t.oneway === "yes" &&
      ![w.t.access, w.t.motor_vehicle].some((a) =>
        ["no", "private"].includes(a),
      ),
  );
  const occurrences = new Map();
  for (const w of drivable)
    for (const key of new Set(w.p.map((p) => p.join("/"))))
      occurrences.set(key, (occurrences.get(key) ?? 0) + 1);
  for (const w of drivable) {
    const cuts = [0];
    w.p.slice(1, -1).forEach((p, i) => {
      if (occurrences.get(p.join("/")) > 1) cuts.push(i + 1);
    });
    cuts.push(w.p.length - 1);
    for (let part = 1; part < cuts.length; part++) {
      const coords = w.p.slice(cuts[part - 1], cuts[part] + 1).map(sitePoint),
        points = [];
      for (let i = 1; i < coords.length; i++) {
        const segment = clipSegment(coords[i - 1], coords[i], 2.5);
        if (!segment || distance(...segment) < 0.01) continue;
        if (!points.length) points.push(segment[0]);
        points.push(segment[1]);
      }
      if (points.length < 2) continue;
      const line = track(points),
        a = node(points[0]),
        b = node(points.at(-1));
      const key = part === 1 ? w.id : w.id + "/" + part;
      const lane = { id: w.id, key, name: w.t.name, a, b, line };
      lanes.push(lane);
      a.out.push(lane);
      b.input.push(lane);
    }
  }
  const crossings = streetCrossings(ways);
  for (const lane of lanes) {
    const inset = Math.min(3.5, lane.line.length * 0.25);
    lane.start = lane.a.input.length ? inset : 0;
    lane.junctionEntry = lane.line.length - (lane.b.out.length ? inset : 0);
    lane.end = signalStop(lane, crossings) ?? lane.junctionEntry;
  }
  for (const lane of lanes) {
    const n = lane.b,
      turns = new Map();
    n.turns.set(lane, turns);
    for (const out of n.out) {
      const begin = sample(lane.line, lane.junctionEntry),
        finish = sample(out.line, out.start);
      const approach = [lane.end, ...lane.line.lengths.filter(
        (s) => s > lane.end && s < lane.junctionEntry,
      )].filter((s) => s < lane.junctionEntry).map((s) => sample(lane.line, s));
      const curve = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        const a = mix(begin.p, n.p, t), b = mix(n.p, finish.p, t);
        return { p: mix(a, b, t), yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
      });
      const poses = [...approach, ...curve];
      const line = track(poses.map(({ p }) => p), poses.map(({ yaw }) => yaw));
      const bend = Math.abs(angleBetween(begin.yaw, finish.yaw, 1) - begin.yaw);
      line.curveStart = line.lengths[approach.length];
      line.cornerSpeed = bend > 0.25 ? 4.65 - 0.9 * Math.min(1, bend / (Math.PI / 2)) : Infinity;
      turns.set(out, line);
    }
  }
  return {
    lanes,
    crossings: new Map(crossings.flatMap(({ lane, center }) => {
      const incoming = lanes.find(({ key }) => key === lane);
      return incoming ? [[lane, crossingArm(incoming, center)]] : [];
    })),
    entries: lanes.filter((l) => !l.a.input.length),
    exits: [...nodes.values()].filter((n) => !n.out.length),
  };
}

export function traffic(graph, tour = null) {
  const dock = tour ? tourLanePose(tour, tour.lane, tour.station, true) : null;
  const bus = tour
    ? {
        id: "bus",
        tour: true,
        parked: true,
        ready: false,
        loops: 0,
        lane: tour.lane,
        s: tour.station,
        path: [],
        turn: null,
        length: busSize.length,
        width: busSize.width,
        speed: 0,
        cruise: 5.25,
        pose: dock,
        prev: dock,
        distance: 0,
      }
    : null;
  const random = seeded(1984),
    cars = bus ? [bus] : [],
    history = [],
    reservations = new Map();
  const signaling = trafficSignals(graph, (node) => reservations.has(node), (arm) =>
    !cars.some((car) => {
      if (arm.outgoing && car.turn?.out === arm.lane) return true;
      if (car.lane !== arm.lane || (!arm.outgoing && !car.turn)) return false;
      const station = car.turn ? car.turn.entry + car.s : car.s;
      return station - car.length / 2 < arm.station + 1.25;
    }),
  );
  let nextSpawn = 0,
    serial = 0,
    completed = 0,
    closed = false,
    demand = "normal";
  const allowed = (l) => !closed || l.id !== managedStreet;
  function route(start, goal) {
    const nodes = shortestPath(start, goal, (n) =>
      n.out.filter(allowed).map((l) => [l.b, l.line.length]),
    );
    if (!nodes) return null;
    return nodes.map((n, i) =>
      (i ? nodes[i - 1] : start).out.find((l) => l.b === n && allowed(l)),
    );
  }
  function itinerary(start, goal) {
    const goals = goal
      ? [goal, ...graph.exits.filter((n) => n !== goal)]
      : [...graph.exits];
    if (!goal) {
      const idx = Math.floor(random() * goals.length);
      goals.push(...goals.splice(0, idx));
    }
    for (const dest of goals) {
      const path = route(start, dest);
      if (path) return { dest, path };
    }
    return null;
  }
  function clearance(lane, s, except) {
    let room = Infinity, leadSpeed = Infinity;
    for (const c of cars) {
      if (c === except || c.lane !== lane) continue;
      const front = c.turn ? c.turn.entry + c.s : c.s;
      if (front < s) continue;
      const withBus = c.tour || except?.tour;
      if (withBus && inBerth(tour, lane, s) && inBerth(tour, lane, front)) {
        // Let passing cars clear the bay when the bus is ready. Vehicles
        // outside this interval yield before the bus joins the through track.
        const passing = bus.parked
          ? !bus.ready || closed || s > bus.s - followingGap(c, except) + 0.002
          : !bus.turn && bus.path.length === 0;
        if (passing) continue;
      }
      const available = front - s - followingGap(c, except);
      if (available < room) {
        room = available;
        leadSpeed = c.speed;
      }
    }
    return { room: Math.max(0, room), space: room, leadSpeed };
  }
  function spawn() {
    if (cars.length >= capacity) return;
    const shape = assignVehicle(random(), random());
    const entries = graph.entries.filter(
      (l) => allowed(l) && clearance(l, l.start, shape).room > 1.2,
    );
    if (!entries.length) return;
    const lane = entries[Math.floor(random() * entries.length)],
      trip = itinerary(lane.b);
    if (!trip) return;
    const pose = tourLanePose(tour, lane, lane.start, false);
    cars.push({
      id: serial++,
      lane,
      ...trip,
      s: lane.start,
      ...shape,
      speed: 2.45,
      cruise: 5.45 + random() * 1.95 - (shape.model === "pickup" || shape.model === "van" ? 0.32 : 0),
      paint: Math.floor(random() * 32),
      pose,
      prev: pose,
      turn: null,
      distance: 0,
      prevDistance: 0,
      braking: false,
    });
  }
  function repath() {
    for (const car of cars) {
      if (car.tour) continue;
      // A turn already in progress has committed to its receiving lane.
      const lane = car.turn?.out ?? car.lane;
      const trip = itinerary(lane.b, car.dest);
      if (trip) Object.assign(car, trip);
    }
  }
  function apply(settings) {
    closed = settings.closed;
    demand = settings.demand;
    repath();
  }
  function change(settings) {
    const next = { closed, demand, ...settings };
    if (next.closed === closed && next.demand === demand) return;
    history.push({ closed, demand });
    apply(next);
  }
  const canEnter = (id) => [null, "green"].includes(signaling.aspect(id));
  function movement(car) {
    if (!car.path.length) return null;
    if (car.tour) return tour.turns.get(car.lane);
    const out = car.path[0];
    return {
      out, line: car.lane.b.turns.get(car.lane).get(out),
      entry: car.lane.end, exit: out.start,
    };
  }

  function followingSpeed(room, leadSpeed, speed) {
    return Math.min(
      Math.sqrt(leadSpeed ** 2 + 2 * comfortBrake * room),
      leadSpeed + (room - headway * speed) * 0.93,
    );
  }

  function canJoin(car, motion) {
    if (!canEnter(car.lane.key)) return false;
    const active = reservations.get(car.lane.b);
    if (active && active.incoming !== car.lane) return false;
    const ahead = clearance(motion.out, motion.exit, car);
    return ahead.room >= (car.tour ? 4.8 : 1) || (!car.tour && ahead.leadSpeed > 2.5);
  }

  function commit(car, motion) {
    const node = car.lane.b;
    let active = reservations.get(node);
    if (!active) {
      active = { incoming: car.lane, vehicles: new Set() };
      reservations.set(node, active);
    }
    active.vehicles.add(car);
    car.turn = motion;
    car.path.shift();
    car.s -= motion.entry;
    if (car.s >= 0) car.pose = sample(motion.line, car.s);
  }

  function drive(car, target, limit, dt) {
    const before = car.speed;
    const speed = Math.max(before - comfortBrake * dt,
      Math.min(target, before + (car.tour ? 1.55 : 2.35) * dt));
    const intended = (before + speed) * 0.5 * dt;
    const travel = Math.min(limit, intended);
    car.speed = travel + 1e-7 < intended ? Math.min(speed, travel / dt) : speed;
    car.distance += travel;
    car.braking = (before - car.speed) / dt > 0.65 || (target < 0.4 && car.speed < 0.1);
    return travel;
  }

  function cross(car, dt, cruise, wet) {
    const motion = car.turn;
    const corner = car.tour ? 3.55 : motion.line.cornerSpeed;
    const slowIn = Math.max(0, (motion.line.curveStart ?? 0) - car.s);
    const safeSpeed = Math.min(cruise, Math.sqrt((corner * (1 - 0.14 * wet)) ** 2 + 2 * comfortBrake * slowIn));
    const front = clearance(car.lane, motion.entry + car.s, car);
    const exit = clearance(motion.out, motion.exit, car);
    const exitRoom = Math.max(0, motion.line.length - car.s + exit.space);
    const target = Math.max(0, Math.min(safeSpeed,
      followingSpeed(front.room, front.leadSpeed, car.speed),
      followingSpeed(exitRoom, exit.leadSpeed, car.speed)));
    // Keep residual speed when leaving the curve. With a small timestep, the
    // partial last step can advance along the receiving lane immediately.
    car.s += drive(car, target, Math.min(front.room, exitRoom), dt);
    if (car.s >= motion.line.length) {
      car.lane = motion.out;
      car.s = motion.exit + car.s - motion.line.length;
      car.turn = null;
      car.pose = tourLanePose(tour, car.lane, car.s, car.tour);
    } else {
      car.pose = car.s < 0
        ? tourLanePose(tour, car.lane, motion.entry + car.s, car.tour)
        : sample(motion.line, car.s);
    }
  }

  function step(dt, wet = 0) {
    nextSpawn -= dt;
    if (nextSpawn <= 0) {
      spawn();
      nextSpawn =
        { baja: 5.8, normal: 2.62, alta: 2.15 }[demand] * (0.8 + random() * 0.4);
    }
    for (const [node, active] of reservations) {
      for (const car of active.vehicles) {
        const rearClear = car.tour ? 7 + extraLength(car) : 1.05 + car.length / 2;
        if (!cars.includes(car) || car.lane !== active.incoming &&
          (car.turn || car.s - car.lane.start >= rearClear))
          active.vehicles.delete(car);
      }
      if (!active.vehicles.size) reservations.delete(node);
    }
    signaling.step(dt);
    for (const c of [...cars]) {
      c.prev = c.pose;
      c.prevDistance = c.distance;
      if (c.parked) {
        if (
          !c.ready ||
          closed ||
          cars.some(
            (other) =>
              other !== c &&
              other.lane === tour.lane &&
              !other.turn &&
              Math.abs(other.s - c.s) < followingGap(other, c) - 0.002,
          )
        )
          continue;
        c.parked = c.ready = false;
        c.path = [...tour.lanes.slice(1), tour.lane];
      }
      const cruise = c.cruise * (1 - 0.22 * wet);
      if (c.turn) {
        cross(c, dt, cruise, wet);
        continue;
      }
      const { room, leadSpeed } = clearance(c.lane, c.s, c);
      const returning = c.tour && !c.path.length;
      const motion = movement(c);
      const stop = returning ? tour.station : motion
        ? motion.entry - (c.tour ? 0 : extraLength(c))
        : c.lane.end;
      const open = motion && canJoin(c, motion);
      const remain = Math.max(0, stop - c.s);
      const needsStop = returning || (motion && !open);
      const corner = c.tour ? 3.55 : (motion?.line.cornerSpeed ?? Infinity);
      const boundarySpeed = needsStop
        ? Math.sqrt(2 * comfortBrake * remain)
        : Math.sqrt((corner * (1 - 0.14 * wet)) ** 2 +
          2 * comfortBrake * (remain + (motion?.line.curveStart ?? 0)));
      const target = Math.max(0, Math.min(cruise, followingSpeed(room, leadSpeed, c.speed), boundarySpeed));
      const travel = drive(c, target, motion && open ? room : Math.min(remain, room), dt);
      c.s += travel;
      c.pose = tourLanePose(tour, c.lane, c.s, c.tour);
      if (c.s + 1e-6 >= stop) {
        if (returning) {
          c.s = tour.station;
          c.pose = dock;
          c.parked = true;
          c.speed = 0;
          c.loops++;
          continue;
        }
        if (!c.path.length) {
          cars.splice(cars.indexOf(c), 1);
          completed++;
          continue;
        }
        if (!open) {
          c.speed = 0;
          c.braking = true;
          continue;
        }
        commit(c, motion);
      }
    }
  }
  return {
    cars,
    bus,
    step,
    signalAspect: signaling.aspect,
    tryCrossing: signaling.tryCrossing,
    finishCrossing: signaling.finishCrossing,
    change,
    undo() {
      if (history.length) apply(history.pop());
    },
    reset() {
      history.length = 0;
      apply({ closed: false, demand: "normal" });
    },
    get settings() {
      return { closed, demand, canUndo: !!history.length };
    },
    get draining() {
      return cars.some(
        (c) =>
          c.lane.id === managedStreet ||
          c.turn?.out.id === managedStreet ||
          (c.tour && c.path.some((lane) => lane.id === managedStreet)),
      );
    },
    get completed() {
      return completed;
    },
  };
}
