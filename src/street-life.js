import { bolivarGalleryLevel } from "./bolivar-frontage.js";
import { parkBenches } from "./park-layout.js";
import { movePose, previousPose, walkingPose, walkTo } from "./simulation.js";
import { sidewalkLevel } from "./streets.js";

const east = Math.PI / 2;
const west = -east;
const north = Math.PI;
const walk = (point, prop) => ({ point, prop });
const rest = (seconds, yaw, action = "idle", prop, seat = 0) => ({
  seconds,
  yaw,
  action,
  prop,
  seat,
});
const sit = (seconds, yaw, action, prop) => rest(seconds, yaw, action, prop, 1);
const gallery = (point) => bolivarGalleryLevel(point[0]);
const northPark = [21, 5.8];
const snackStop = [26.1, 5.6];
const snackGuest = [27.01, 5.6];
export const snackHandoff = [26.555, 1.4, 5.77];

function bench(index, position = 0) {
  const [x, z, heading] = parkBenches[index];
  const yaw = (heading * Math.PI) / 180;
  return {
    yaw,
    point: [
      x + Math.cos(yaw) * position + 0.43 * Math.sin(yaw),
      z - Math.sin(yaw) * position + 0.43 * Math.cos(yaw),
    ],
  };
}

export function streetLife() {
  const routines = [];
  function add(profile, point, steps, options = {}) {
    const ground = options.ground ?? sidewalkLevel;
    const first = steps[0];
    const crouch = first.action === "shine" ? 1 : 0;
    const person = {
      ...walkingPose(point, first.yaw ?? 0),
      profile,
      height: ground(point),
      action: first.action ?? "walk",
      actionTime: 0,
      actionDuration: first.seconds,
      prop: first.prop,
      sit: first.seat ?? 0,
      previousSit: first.seat ?? 0,
      crouch,
      previousCrouch: crouch,
      pace: options.pace ?? 0.86,
    };
    routines.push({ person, ground, steps, index: 0, time: 0 });
    return person;
  }

  const paper = bench(24, -0.39);
  const purchase = bench(23, 0.08);
  const neighbours = bench(25, -0.44);
  const visit = bench(25, 0.43);
  const shine = bench(0, -0.38);
  add("reader", paper.point, [
    sit(20, paper.yaw, "read", "newspaper"),
    rest(3, paper.yaw, "fold", "newspaper"),
    walk([31.6, 104.22]),
    rest(4, west),
    walk(paper.point),
  ]);
  add("shopper", purchase.point, [
    sit(16, purchase.yaw, "rest"),
    rest(1.6, purchase.yaw, "gather"),
    walk([21.0, 104.44]),
    rest(4, north, "idle"),
    walk(purchase.point),
  ]);
  add("cholaFriend", neighbours.point, [
    sit(17, neighbours.yaw, "talk", "shawlFold"),
    sit(3.3, neighbours.yaw, "greet", "shawlFold"),
  ]);
  add(
    "friend",
    [73.78, 104.69],
    [
      walk(visit.point),
      rest(2.9, visit.yaw, "greet"),
      sit(18, visit.yaw, "talk"),
      rest(1.3, visit.yaw),
      walk([73.78, 104.69]),
      rest(6, west, "idle"),
    ],
  );

  add(
    "cholaMayor",
    [76.7, 25.16],
    [
      walk([78.2, 25.16]),
      rest(7, west, "point"),
      walk([76.7, 25.16]),
      rest(12, west, "talk"),
    ],
    { pace: 0.64 },
  );
  add(
    "child",
    [76.63, 26.04],
    [
      walk([78.14, 26.04]),
      rest(7, west, "point"),
      walk([76.63, 26.04]),
      rest(12, west, "greet"),
    ],
    { pace: 0.64 },
  );
  add(
    "cholaFiesta",
    [62.6, 101.01],
    [
      walk([57.26, 100.85]),
      rest(19, north, "greet"),
      walk([62.6, 101.01]),
      rest(9, west),
    ],
  );
  add(
    "familyVisitor",
    [63.0, 102.04],
    [
      walk([58.04, 101.88]),
      rest(17, north, "photo", "phone"),
      walk([63.0, 102.04]),
      rest(11, west, "talk"),
    ],
  );

  add(
    "university",
    [66.29, 5.77],
    [
      walk([65.2, 5.66], "phone"),
      rest(6, east, "check", "phone"),
      rest(15, east, "talk"),
      walk([66.29, 5.77]),
      rest(7, west, "check", "phone"),
    ],
  );
  add(
    "young",
    [64.22, 5.53],
    [
      rest(4, east, "greet"),
      rest(18, east, "talk"),
      walk([63.29, 5.19]),
      rest(6, east, "idle"),
      walk([64.22, 5.53]),
    ],
  );
  add(
    "worker",
    [38.12, 6.45],
    [
      walk([42.88, 6.45], "lunch"),
      rest(5, north, "idle", "lunch"),
      walk([38.12, 6.45], "lunch"),
      rest(6, west, "idle", "lunch"),
    ],
    { pace: 1.15 },
  );
  add(
    "olderWalker",
    [6.3, 19.8],
    [walk([6.5, 21.8]), rest(7, west), walk([6.3, 19.8]), rest(9, east)],
    { pace: 0.61 },
  );

  add(
    "shutter",
    [7.85, 73.3],
    [
      rest(5, west, "photo", "camera"),
      rest(5, Math.PI / 4, "check", "camera"),
      rest(7, west, "photo", "camera"),
      rest(7, east, "idle", "camera"),
    ],
  );
  add(
    "olderPhoto",
    [8.1, 75.23],
    [
      rest(4, west, "check", "phone"),
      rest(6, west, "photo", "phone"),
      rest(8, north, "check", "phone"),
      rest(8, north, "talk", "phone"),
    ],
  );
  add(
    "gardener",
    [36.92, 101.28],
    [
      rest(12, north, "water", "watering"),
      walk([38.85, 102.28], "watering"),
      rest(8, north, "idle", "watering"),
      walk([36.92, 101.28], "watering"),
    ],
  );
  add(
    "guide",
    [9.52, 85.37],
    [
      rest(9, west, "point"),
      walk([10.46, 86.41]),
      rest(11, west, "talk"),
      walk([9.52, 85.37]),
    ],
  );
  add(
    "visitor",
    [8.51, 84.72],
    [
      rest(10, east, "idle"),
      walk([8.56, 86.31]),
      rest(12, west, "check", "phone"),
      walk([8.51, 84.72]),
    ],
  );
  add(
    "familyVisitor",
    [14.27, 101.85],
    [
      rest(7, 0.82, "photo", "camera"),
      rest(8, 0.82, "talk"),
      walk([15.18, 102.42]),
      rest(5, east),
      walk([14.27, 101.85]),
    ],
  );
  add(
    "child",
    [15.52, 103.01],
    [
      rest(11, -2.4, "greet"),
      walk([16.25, 102.81]),
      rest(7, west),
      walk([15.52, 103.01]),
    ],
  );

  add(
    "cholaDiaria",
    [8.68, -6.37],
    [
      walk([13.92, -6.37]),
      rest(8, east, "talk"),
      walk([8.68, -6.37]),
      rest(13, north),
    ],
    { ground: gallery },
  );
  add(
    "courier",
    [15.5, -6.28],
    [
      walk([18.0, -7.15], "parcel"),
      walk([20.2, -7.0], "parcel"),
      rest(3.4, north, "deliver", "parcel"),
      walk([18.0, -7.15]),
      walk([15.5, -6.28]),
      rest(11, north),
    ],
    { ground: gallery, pace: 1.22 },
  );
  add(
    "shopkeeper",
    [23.07, -6.17],
    [
      rest(15, 0.4, "sweep", "broom"),
      walk([23.12, -6.62], "broom"),
      rest(10, north),
      walk([23.07, -6.17], "broom"),
    ],
    { ground: gallery },
  );
  add(
    "offShift",
    [27.24, -6.12],
    [
      walk([32.3, -6.5]),
      rest(7, east, "greet"),
      walk([27.24, -6.12]),
      rest(11, east, "check", "phone"),
    ],
    { ground: gallery },
  );

  const vendor = add(
    "snacks",
    northPark,
    [
      walk(snackStop, "snackTray"),
      rest(12, east, "sell", "snackTray"),
      walk(northPark, "snackTray"),
      rest(9, east, "idle", "snackTray"),
    ],
    { pace: 0.77 },
  );
  const snackBuyer = add(
    "young",
    [27.41, 4.86],
    [
      walk(snackGuest),
      rest(18, west, "order"),
      walk([27.41, 4.86]),
      rest(12, west),
    ],
    { pace: 0.77 },
  );
  add(
    "artisan",
    [6.7, 13.4],
    [
      rest(8, 0.86, "show", "basket"),
      rest(9, 0.86, "talk", "basket"),
      walk([7, 16.2], "basket"),
      rest(7, east, "show", "basket"),
      walk([6.7, 13.4], "basket"),
    ],
    { pace: 0.68 },
  );
  add(
    "shoeshine",
    [17.68, 6.02],
    [rest(18, 0, "shine", "brush"), rest(5, 0, "kit"), rest(4, east, "talk")],
  );
  add("visitor", shine.point, [
    sit(22, shine.yaw, "shoeUp"),
    rest(2, shine.yaw),
    walk([19, 5.38]),
    rest(8, east),
    walk(shine.point),
  ]);
  add(
    "trolley",
    [104.99, 62.3],
    [
      walk([104.99, 68.3], "groceryCart"),
      rest(8, 0.7, "wait", "groceryCart"),
      walk([104.99, 62.3], "groceryCart"),
      rest(13, east, "wait", "groceryCart"),
    ],
    { pace: 0.68 },
  );
  const people = routines.map(({ person }) => person);
  const feet = [0, 0];
  let transferred = false;
  let supplies = 0;
  return {
    people,
    get sold() {
      return supplies;
    },
    step(dt, wet = 0) {
      for (const routine of routines) {
        const { person, ground, steps } = routine;
        const current = steps[routine.index];
        previousPose(person);
        person.prevHeight = person.height;
        person.previousSit = person.sit;
        person.previousCrouch = person.crouch;
        routine.time += dt;
        person.action = current.action ?? "walk";
        person.actionTime = routine.time;
        person.actionDuration = current.seconds;
        person.prop = current.prop;
        const target = current.seat ?? 0;
        person.sit += Math.max(
          -dt * 1.25,
          Math.min(dt * 1.25, target - person.sit),
        );
        const crouch =
          current.action === "shine" || current.action === "kit" ? 1 : 0;
        person.crouch += Math.max(
          -dt * 1.7,
          Math.min(dt * 1.7, crouch - person.crouch),
        );

        let done;
        if (current.point && person.sit < 0.02) {
          feet[0] = current.point[0];
          feet[1] = current.point[1];
          done = walkTo(person, feet, dt, person.pace * (1 - wet * 0.16));
          person.height = ground(person.pos);
        } else {
          movePose(person, dt, 0, current.yaw ?? person.yaw);
          done = !current.point && routine.time >= current.seconds;
        }
        if (done) {
          routine.index = (routine.index + 1) % steps.length;
          routine.time = 0;
        }
      }

      if (snackBuyer.action !== "order" && snackBuyer.action !== "walk")
        snackBuyer.snack = false;
      if (
        vendor.action === "sell" &&
        Math.hypot(
          vendor.pos[0] - snackBuyer.pos[0],
          vendor.pos[1] - snackBuyer.pos[1],
        ) < 1 &&
        snackBuyer.action === "order"
      ) {
        const progress = Math.min(1, vendor.actionTime / 5.5);
        vendor.offer = snackBuyer.offer = progress;
        if (progress >= 0.68 && !transferred) {
          transferred = snackBuyer.snack = true;
          supplies++;
        }
      } else {
        vendor.offer = snackBuyer.offer = 0;
        if (vendor.action !== "sell") transferred = false;
      }
    },
  };
}
