import { curbRampLevel } from "./crossing-ramps.js";
import { benignoStalls, galleryPoint } from "./benigno-layout.js";
import {
  benchSeat,
  breadBuyer,
  breadStop,
  candleStand,
  iceBench,
  iceDoor,
  morningBench,
  pitimaDoor,
} from "./everyday-layout.js";
import {
  movePose,
  previousPose,
  strideLength,
  walkingPose,
  walkTo,
} from "./simulation.js";
import { roadHeight, sidewalkLevel } from "./streets.js";

const east = Math.PI / 2;
const west = -east;
const heading = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const offset = ([x, z], dx, dz) => [x + dx, z + dz];
const flat = (height) => () => height;
const curve = (x) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

function actor(profile, position, yaw, options = {}) {
  return {
    ...walkingPose(position, yaw),
    profile,
    height: sidewalkLevel(position),
    sit: 0,
    active: true,
    action: "idle",
    ...options,
  };
}

function pose(
  person,
  dt,
  yaw = person.yaw,
  action = "idle",
  time = 0,
  duration = 0,
  sit = 0,
) {
  movePose(person, dt, 0, yaw);
  person.action = action;
  person.actionTime = time;
  person.actionDuration = duration;
  person.sit += Math.max(-dt * 1.52, Math.min(dt * 1.52, sit - person.sit));
}

function pause(label, duration, tick = () => {}) {
  return {
    label,
    step: (dt, elapsed) => {
      const done = elapsed + 1e-6 >= duration;
      tick(dt, done ? duration : elapsed, duration);
      return done;
    },
  };
}

function followPath(
  person,
  positions,
  { pace = 0.98, ground = sidewalkLevel, obstacles = [] } = {},
) {
  let index = 0;
  return (dt, wet) => {
    if (index === positions.length) return true;
    const position = positions[index];
    person.action = "walk";
    person.sit = 0;
    const before = person.stride;
    const reached = walkTo(
      person,
      position,
      dt,
      pace * (1 - wet * 0.11),
      obstacles,
    );
    if (person.prop === "breadCart")
      person.cartDistance +=
        ((person.stride - before) * strideLength) / (2 * Math.PI);
    person.height = ground(person.pos);
    if (reached) index++;
    return index === positions.length;
  };
}

function walk(label, person, points, options) {
  let path = followPath(person, points, options);
  return {
    label,
    idle: (dt) => pose(person, dt),
    step(dt, _elapsed, wet) {
      if (!path(dt, wet)) return false;
      path = followPath(person, points, options);
      return true;
    },
  };
}

function together(label, ...parts) {
  let done = parts.map(() => false);
  return {
    label,
    step(dt, elapsed, wet) {
      for (const [i, part] of parts.entries()) {
        if (done[i]) part.idle?.(dt);
        else done[i] = part.step(dt, elapsed, wet);
      }
      if (!done.every(Boolean)) return false;
      done.fill(false);
      return true;
    },
  };
}

function resetActor(person, point, yaw = person.yaw) {
  Object.assign(person, walkingPose(point, yaw), {
    action: "idle",
    handItem: null,
    exchange: null,
    sit: 0,
    previousSit: 0,
  });
}

function routine(people, stages) {
  let index = 0;
  let elapsed = 0;
  return {
    people,
    get status() {
      return stages[index].label;
    },
    step(dt, wet) {
      for (const person of people) {
        previousPose(person);
        person.prevHeight = person.height;
        person.previousSit = person.sit;
        if (person.exchange) person.exchange.previous = person.exchange.amount;
      }
      elapsed += dt;
      if (stages[index].step(dt, elapsed, wet)) {
        index = (index + 1) % stages.length;
        elapsed = 0;
      }
    },
  };
}

function extend(person, hand, target, amount) {
  person.exchange ??= { previous: 0 };
  Object.assign(person.exchange, { hand, target, amount });
}

// One product changes hands at the point where both wrists meet.
function exchange(
  label,
  seller,
  buyer,
  target,
  item,
  finished,
  { duration = 5, pickup, onPickup } = {},
) {
  let handed = false;
  let picked = false;
  const productPath = pickup ? [...pickup] : target;
  return pause(label, duration, (dt, elapsed) => {
    const t = elapsed / duration;
    const lift = curve((t - 0.22) / 0.37) * (1 - curve((t - 0.67) / 0.33));
    pose(
      seller,
      dt,
      seller.serviceYaw ?? heading(seller.pos, buyer.pos),
      "offer",
      elapsed,
      duration,
    );
    pose(
      buyer,
      dt,
      heading(buyer.pos, seller.pos),
      "receive",
      elapsed,
      duration,
    );
    if (pickup) {
      const delivered = curve((t - 0.36) / 0.28);
      for (let axis = 0; axis < 3; axis++)
        productPath[axis] =
          pickup[axis] + (target[axis] - pickup[axis]) * delivered;
    }
    const sellerLift = pickup
      ? curve((t - 0.09) / 0.24) * (1 - curve((t - 0.67) / 0.33))
      : lift;
    extend(seller, -1, productPath, sellerLift);
    extend(buyer, 1, target, lift);
    if (t >= 0.39 && !picked) {
      seller.handItem = item;
      seller.itemHand = -1;
      picked = true;
      onPickup?.();
    }
    if (t >= 0.65 && !handed) {
      seller.handItem = null;
      buyer.handItem = item;
      handed = true;
      finished();
    }
    if (t === 1) {
      seller.exchange = buyer.exchange = null;
      handed = false;
      picked = false;
    }
  });
}

function breadRoutine(obstacles) {
  const start = [39.2, 5.66];
  const customerStart = [47.5, 7.08];
  const vendor = actor("breadVendor", start, east, {
    prop: "breadCart",
    serviceYaw: east,
    cartDistance: 0,
    breadStock: 8,
  });
  const buyer = actor("breadCustomer", customerStart, east);
  const stats = { sales: 0 };
  const exit = [62.7, 5.02];
  const target = [breadStop[0] + 0.24, 1.43, breadStop[1] + 0.415];
  return Object.assign(
    routine(
      [vendor, buyer],
      [
        together(
          "Pan de canasta · Llega el carrito",
          walk("", vendor, [[45.89, 5.7], breadStop], {
            pace: 0.83,
            obstacles,
          }),
          walk("", buyer, [[48.72, 6.77], breadBuyer], {
            pace: 0.73,
            obstacles,
          }),
        ),
        pause("Pan de canasta · El cliente hace su pedido", 2.1, (dt, t, d) => {
          pose(vendor, dt, east, "talk", t, d);
          pose(buyer, dt, heading(buyer.pos, vendor.pos), "point", t, d);
        }),
        exchange(
          "Pan de canasta · Entrega del pan",
          vendor,
          buyer,
          target,
          "breadBag",
          () => stats.sales++,
          {
            pickup: [breadStop[0] + 0.56, 1.29, breadStop[1] + 0.1],
            onPickup: () => vendor.breadStock--,
          },
        ),
        together(
          "Pan de canasta · El carrito sigue su recorrido",
          walk("", vendor, [[54.7, 5.56], [60.73, 5.04], exit], {
            pace: 0.89,
            obstacles,
          }),
          walk(
            "",
            buyer,
            [
              [48.9, 6.73],
              [46.4, 7.14],
              [44.85, 7.26],
            ],
            { obstacles },
          ),
        ),
        pause(
          "Pan de canasta · La vendedora continúa por el centro",
          5.5,
          (_dt, t, d) => {
            vendor.active = buyer.active = false;
            if (t === d) {
              resetActor(vendor, start, east);
              resetActor(buyer, customerStart, east);
              vendor.active = buyer.active = true;
              if (vendor.breadStock === 0) vendor.breadStock = 8;
            }
          },
        ),
      ],
    ),
    { vendor, buyer, stats },
  );
}

function portalBreadRoutine(obstacles) {
  const { vendor: stand, buyer: counter } = benignoStalls.bread;
  const entrance = galleryPoint(37.85, 2.88);
  const vendor = actor("breadVendor", stand, 0, {
    prop: "breadCart",
    serviceYaw: 0,
    cartDistance: 0,
    breadStock: 8,
  });
  const buyer = actor("breadCustomer", entrance, Math.PI);
  const stats = { sales: 0 };
  const label = "Pan de canasta en San Luis";
  const target = [stand[0] + 0.09, 1.4, stand[1] + 0.68];
  return Object.assign(
    routine([vendor, buyer], [
      walk(label + " · Llega una clienta", buyer,
        [counter], { obstacles }),
      pause(label + " · Hace su pedido", 2.7, (dt, t, d) => {
        pose(vendor, dt, 0, "talk", t, d);
        pose(buyer, dt, heading(buyer.pos, vendor.pos), "point", t, d);
      }),
      exchange(label + " · Entrega del pan", vendor, buyer, target, "breadBag",
        () => stats.sales++, {
          pickup: [stand[0] + 0.1, 1.28, stand[1] + 0.65],
          onPickup: () => vendor.breadStock--,
        }),
      walk(label + " · Sigue bajo los portales", buyer,
        [entrance], { obstacles }),
      pause(label + " · El puesto espera", 5.5, (dt, t, d) => {
        pose(buyer, dt, Math.PI, "idle", t, d);
        if (t !== d) return;
        buyer.handItem = null;
        if (!vendor.breadStock) vendor.breadStock = 8;
      }),
    ]), { vendor, buyer, stats },
  );
}

function morningRoutine(obstacles) {
  const seats = [0.69, 0, -0.69].map((slot) => benchSeat(morningBench, slot));
  const from = [
    [74.45, 6.03],
    [81.8, 6.15],
    [82.75, 5.36],
  ];
  const group = seats.map(({ point, yaw }, i) =>
    actor(
      ["morningFriend", "morningReader", "morningNeighbor"][i],
      from[i],
      heading(from[i], point),
    ),
  );
  const arrivals = group.map((person, i) =>
    walk(
      "",
      person,
      [[seats[i].point[0], i === 2 ? 5.54 : 5.9], seats[i].point],
      { pace: [0.83, 0.79, 0.84][i], obstacles },
    ),
  );
  const stay = (i, dt, t, d, action, sit) => {
    const person = group[i];
    pose(person, dt, seats[i].yaw, action, t, d, sit);
  };
  const seated = (i, dt, t, d, action = "talk") => stay(i, dt, t, d, action, 1);
  const meet = routine(group, [
    together(
      "Amigos en el parque · Van llegando",
      arrivals[0],
      walk(
        "",
        group[1],
        [
          [80.6, 6.05],
          [seats[1].point[0], 5.96],
        ],
        { pace: 0.67, obstacles },
      ),
    ),
    together(
      "Amigos en el parque · Se saludan",
      pause("", 2.8, (dt, t, d) => {
        seated(0, dt, t, d, "greet");
        stay(1, dt, t, d, "greet", 0);
      }),
      arrivals[2],
    ),
    together(
      "Amigos en el parque · Se acomodan en la banca",
      walk("", group[1], [seats[1].point], { pace: 0.67, obstacles }),
      pause("", 1.8, (dt, t, d) => seated(2, dt, t, d, "greet")),
    ),
    pause("Amigos en el parque · Conversación de la mañana", 18, (dt, t, d) => {
      const speaker = Math.floor(t / 3.4) % 3;
      group.forEach((person, i) => {
        person.look =
          i === 0 ? 0.23 : i === 2 ? -0.24 : speaker === 0 ? -0.32 : 0.28;
        seated(i, dt, t, d, i === speaker ? "talk" : "idle");
      });
    }),
    pause("Amigos en el parque · Se despiden", 2.6, (dt, t, d) => {
      group.forEach((person, i) => {
        person.look = 0;
        stay(i, dt, t, d, "greet", 0);
      });
    }),
    together(
      "Amigos en el parque · Cada quien sigue su camino",
      ...group.map((person, i) =>
        walk(
          "",
          person,
          [[seats[i].point[0], [5.98, 5.75, 5.18][i]], from[i]],
          { pace: 0.85, obstacles },
        ),
      ),
    ),
    pause("Amigos en el parque · La banca queda libre", 4, (_dt, t, d) => {
      group.forEach((person) => {
        person.active = t === d;
      });
    }),
  ]);
  return meet;
}

function pitimaRoutine(obstacles) {
  const start = [-82.6, 109.38];
  const door = pitimaDoor.point;
  const customer = offset(door, -0.63, -0.04);
  const buyer = actor("pitimaCustomer", start, east);
  const route = [[-78.1, 109.43], [-75.65, 109.63], customer];
  const service = { turn: 0, cup: false, sales: 0 };
  const handoff = [door[0] - 0.17, 1.27, door[1]];
  const scene = routine(
    [buyer],
    [
      walk("Agua de pítimas · Hacia el torno del Carmen", buyer, route, {
        obstacles,
      }),
      pause("Agua de pítimas · Hace su pedido", 2.9, (dt, t, d) =>
        pose(buyer, dt, east, "talk", t, d),
      ),
      pause("Agua de pítimas · Gira el torno", 3.6, (dt, t, d) => {
        pose(buyer, dt, east, "receive", t, d);
        service.cup = true;
        service.turn = curve(t / d) * Math.PI;
      }),
      pause("Agua de pítimas · Recibe el vaso", 2.1, (dt, t, d) => {
        pose(buyer, dt, east, "receive", t, d);
        extend(
          buyer,
          1,
          handoff,
          curve(t / 0.95) * (1 - curve((t - 1.22) / 0.88)),
        );
        if (t >= 1.03 && service.cup) {
          service.cup = false;
          service.sales++;
          buyer.handItem = "pitimaCup";
        }
        if (t === d) buyer.exchange = null;
      }),
      together(
        "Agua de pítimas · Vuelve al atrio",
        walk("", buyer, [[-75.8, 109.54], ...route.slice(0, 1), start], {
          obstacles,
        }),
        pause("", 2.4, (_dt, t, d) => {
          service.turn = (1 - curve(t / d)) * Math.PI;
        }),
      ),
      pause("Agua de pítimas · Lo toma junto a las flores", 6.2, (dt, t, d) => {
        pose(buyer, dt, 0.73, "sip", t, d);
        if (t === d) buyer.handItem = null;
      }),
    ],
  );
  return Object.assign(scene, { service, buyer });
}

function candlesRoutine(obstacles) {
  const {
    point: [x, z],
    ground,
  } = candleStand;
  const base = [-1.26, 75.3];
  const guest = [x + 0.57, z + 0.09];
  const vendor = actor("candleVendor", [x - 0.48, z], east, { height: ground });
  const buyer = actor("candleCustomer", base, west);
  const floor = (p) => (p[0] < -2.15 ? ground : sidewalkLevel(p));
  const interiorPath = { ground: floor, obstacles };
  const stats = { sales: 0 };
  const approaches = [[-3.69, 74.96], [-4.94, 72.03], guest];
  return Object.assign(
    routine(
      [vendor, buyer],
      [
        walk(
          "Velas de la catedral · Se acerca al puesto",
          buyer,
          approaches,
          interiorPath,
        ),
        pause("Velas de la catedral · Escoge una vela", 2.6, (dt, t, d) =>
          pose(buyer, dt, west, "point", t, d),
        ),
        exchange(
          "Velas de la catedral · Entrega de la vela",
          vendor,
          buyer,
          [x + 0.033, ground + 1.17, z + 0.12],
          "candleBundle",
          () => stats.sales++,
        ),
        walk(
          "Velas de la catedral · Va hacia el pórtico",
          buyer,
          [
            [-5.57, 73.82],
            [-6.37, 74.98],
          ],
          interiorPath,
        ),
        pause(
          "Velas de la catedral · Una pausa en el pórtico",
          5.8,
          (dt, t, d) => pose(buyer, dt, west, "idle", t, d),
        ),
        walk(
          "Velas de la catedral · Sale hacia Benigno Malo",
          buyer,
          [[-6.41, 75.18], [-3.35, 75.8], base],
          interiorPath,
        ),
        pause("Velas de la catedral · El puesto espera", 4.5, (dt, t, d) => {
          pose(buyer, dt, west, "idle", t, d);
          if (t === d) buyer.handItem = null;
        }),
      ],
    ),
    { vendor, buyer, stats },
  );
}

const iceOffsets = [0.37, -0.37];
function crossGeometry(crossing, across) {
  const horizontal = crossing.id === "benigno-norte";
  const [first, last] = crossing.ramps;
  const start = horizontal ? offset(first.top, 0.52, 0) : first.top;
  const shift = (p) =>
    horizontal ? offset(p, 0, across) : offset(p, across, 0);
  const points = [
    start,
    first.point,
    crossing.center,
    last.point,
    last.top,
  ].map(shift);
  const axis = horizontal ? 0 : 1;
  const surface = (p) =>
    p[axis] > points[1][axis] && p[axis] < points[3][axis]
      ? roadHeight + 0.012
      : curbRampLevel(p, sidewalkLevel(p), crossing.ramps);
  return { points, surface };
}

export function iceWalk(streets) {
  const cross = streets.crossings.filter(
    ({ id }) => id === "bolivar-oeste" || id === "benigno-norte",
  );
  return cross.map((crossing) => ({
    ...crossing,
    tracks: iceOffsets.map((side) => crossGeometry(crossing, side)),
  }));
}

function crossTogether(people, traffic, crossing, label) {
  const tracks = crossing.tracks;
  const walks = people.map((person, i) =>
    walk("", person, tracks[i].points.slice(1), {
      ground: tracks[i].surface,
      pace: 1.26,
    }),
  );
  const group = together("", ...walks);
  let reserved = false;
  return {
    get label() {
      return reserved ? label : "Paletas · Esperan junto a la cebra";
    },
    step(dt, elapsed, wet) {
      if (!reserved) {
        reserved = traffic.tryCrossing(crossing.lane, people[0]);
        if (!reserved) {
          people.forEach((person, i) =>
            pose(person, dt, heading(person.pos, tracks[i].points[1])),
          );
          return false;
        }
      }
      if (!group.step(dt, elapsed, wet)) return false;
      traffic.finishCrossing(crossing.lane, people[0]);
      reserved = false;
      return true;
    },
  };
}

function iceRoutine(streets, traffic, obstacles) {
  const entrance = [iceDoor.x, iceDoor.z];
  const start = [iceDoor.x - 0.19, iceDoor.z + 0.33];
  const counter = [iceDoor.x - 0.24, iceDoor.z - 0.61];
  const seller = actor("iceClerk", [counter[0], counter[1] - 1.02], 0);
  const head = actor("iceVisitor", start, Math.PI);
  const partner = actor("iceCompanion", offset(start, 0.57, 0.29), Math.PI);
  const visitors = [head, partner];
  const [bolivar, benigno] = iceWalk(streets);
  const ramps = [...bolivar.ramps, ...benigno.ramps];
  const curbLevel = (p) => curbRampLevel(p, sidewalkLevel(p), ramps);
  const seats = [-0.64, 0.56].map((slot) => benchSeat(iceBench, slot));
  const aisle = [iceDoor.x + 0.48, iceDoor.z - 0.57];
  const waiting = [iceDoor.x + 0.55, iceDoor.z + 0.62];
  const across = [[], []];
  for (const i of [0, 1]) {
    const target = benigno.tracks[i].points[0];
    across[i] = [
      [-5.32 - i * 0.59, 5.29 + i * 0.41],
      [-4.3 - i * 0.19, 5.7 + i * 0.31],
      target,
    ];
  }
  const seatsPath = seats.map(({ point }, i) => [
    [5.15 - i * 0.54, 11.55],
    [5.58 - i * 0.5, 20.7],
    [5.79 - i * 0.32, point[1]],
    point,
  ]);
  const toPark = visitors.map((person, i) =>
    walk(
      "",
      person,
      [
        [iceDoor.x + i * 0.78, iceDoor.z + 0.81],
        [-12.3, -4.76 - i * 0.9],
        bolivar.tracks[i].points[0],
      ],
      { obstacles, ground: curbLevel },
    ),
  );
  const towardBench = visitors.map((person, i) =>
    walk("", person, seatsPath[i], { obstacles }),
  );
  const { point: pointA } = seats[0];
  const { point: pointB } = seats[1];
  const mid = [counter[0] + 0.07, 1.47, counter[1] - 0.51];
  const stats = { sales: 0, trips: 0 };
  const turnover = () => {
    stats.sales++;
  };
  const order = (person, label = "") =>
    walk(label, person, [counter], { pace: 0.74 });
  return Object.assign(
    routine(
      [seller, ...visitors],
      [
        together(
          "Heladería · Entran a pedir dos paletas",
          order(head),
          walk("", partner, [waiting], { pace: 0.72 }),
        ),
        exchange(
          "Heladería · Paleta de mora",
          seller,
          head,
          mid,
          "berryPaleta",
          turnover,
          { duration: 3.8 },
        ),
        walk(
          "Heladería · Deja libre el mostrador",
          head,
          [aisle, offset(start, 0.03, 0.75)],
          { pace: 0.83 },
        ),
        order(partner, "Heladería · Pide la segunda paleta"),
        exchange(
          "Heladería · Paleta de maracuyá",
          seller,
          partner,
          mid,
          "fruitPaleta",
          turnover,
          { duration: 3.8 },
        ),
        together("Paletas · Salen por Simón Bolívar", ...toPark),
        crossTogether(
          visitors,
          traffic,
          bolivar,
          "Paletas · Cruzan Simón Bolívar",
        ),
        together(
          "Paletas · Bordean el Seminario San Luis",
          ...visitors.map((person, i) =>
            walk("", person, across[i], {
              obstacles,
              ground: curbLevel,
            }),
          ),
        ),
        crossTogether(
          visitors,
          traffic,
          benigno,
          "Paletas · Cruzan Benigno Malo",
        ),
        together("Paletas · Caminan a una banca", ...towardBench),
        pause("Paletas · Una pausa en el parque", 13, (dt, t, d) =>
          visitors.forEach((person, i) => {
            pose(
              person,
              dt,
              seats[i].yaw,
              Math.floor(t / 2.6 + i) % 2 ? "sip" : "talk",
              t,
              d,
              1,
            );
          }),
        ),
        pause("Paletas · Se levantan de la banca", 2, (dt, t, d) => {
          pose(head, dt, west, "idle", t, d);
          pose(partner, dt, west, "idle", t, d);
          if (t === d) {
            visitors.forEach((person) => {
              person.handItem = null;
            });
            stats.trips++;
          }
        }),
        together(
          "Paletas · Siguen por el sendero",
          walk(
            "",
            head,
            [
              [5.29, pointA[1]],
              [5.08, 32],
              [5.58, 39],
            ],
            { obstacles },
          ),
          walk(
            "",
            partner,
            [
              [5.85, pointB[1]],
              [5.9, 33.2],
              [6.15, 40],
            ],
            { obstacles },
          ),
        ),
        pause(
          "Heladería · Otro pedido en el siguiente turno",
          4.8,
          (_dt, t, d) => {
            head.active = partner.active = t === d;
            if (t === d) {
              resetActor(head, start, Math.PI);
              resetActor(partner, offset(start, 0.57, 0.29), Math.PI);
            }
          },
        ),
      ],
    ),
    { visitors, seller, stats },
  );
}

export function everydayLife(streets, traffic, obstacles = [], minute = 630) {
  const bread = breadRoutine(obstacles);
  const benignoBread = portalBreadRoutine(obstacles);
  const pitimas = pitimaRoutine(obstacles);
  const candles = candlesRoutine(obstacles);
  const ice = iceRoutine(streets, traffic, obstacles);
  const baseScenes = { bread, benignoBread, pitimas, candles, ice };
  const morning = morningRoutine(obstacles);
  const morningActors = morning.people;
  let open = true;
  const dayScenes = Object.values(baseScenes);
  function clock(value) {
    const next = value >= 7 * 60 && value < 12 * 60 + 15;
    if (open === next) return false;
    open = next;
    for (const person of morningActors) person.active = open;
    return true;
  }
  clock(minute);
  return {
    ...baseScenes,
    people: [...dayScenes.flatMap((scene) => scene.people), ...morningActors],
    morning: morningActors,
    clock,
    status(id) {
      return id === "morning"
        ? open
          ? morning.status
          : "Amigos en el parque · Encuentro de mañana"
        : baseScenes[id]?.status;
    },
    step(dt, wet, time) {
      clock(time);
      for (const scene of dayScenes) scene.step(dt, wet);
      if (open) morning.step(dt, wet);
    },
  };
}
