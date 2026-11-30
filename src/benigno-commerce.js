import { craftStands, shineStands } from "./benigno-layout.js";
import { movePose, previousPose, walkingPose, walkTo } from "./simulation.js";
import { sidewalkHeight } from "./streets.js";

const dayStart = 8 * 60;
const eveningStart = 18 * 60;
const south = 0;
const north = Math.PI;

function actor(profile, point, yaw) {
  return {
    ...walkingPose(point, yaw), profile, height: sidewalkHeight, pace: 0.72,
    action: "idle", actionTime: 0, active: false,
  };
}

function shoeShift() {
  const workers = ["shoeshine", "morningFriend", "morningReader"];
  const stands = shineStands.map(({ point, direction, seat, footrest }, index) => {
    const [x, z] = point;
    const customerYaw = direction < 0 ? north : south;
    const worker = actor(workers[index], [x, z + direction * 0.75], Math.PI - customerYaw);
    worker.crouch = worker.previousCrouch = 1;
    worker.crouchedLean = [0.63, 0.22, 0.41][index];
    const customer = index === 1 ? null : actor(index === 0 ? "olderPhoto" : "reader", point, customerYaw);
    if (customer) {
      customer.sit = customer.previousSit = 1;
      customer.seatHeight = seat;
      customer.footrest = footrest;
    }
    return { worker, customer, point, direction, footrest };
  });

  const reach = { hand: 1, target: [0, 0, 0], previous: 0, amount: 0 };
  const stages = [
    { seconds: 3, action: "kit" },
    { seconds: 9, action: "shine", prop: "brush", shoe: -1 },
    { seconds: 9, action: "shine", prop: "brush", shoe: 1 },
    { seconds: 4, action: "shine", prop: "polishCloth", shoe: -1 },
    { seconds: 4, action: "shine", prop: "polishCloth", shoe: 1 },
    { seconds: 4, action: "talk" },
  ];
  const duration = stages.reduce((total, { seconds }) => total + seconds, 0);
  const lead = stands[0];
  lead.worker.exchange = reach;
  function pose(time, dt = 0) {
    let t = (time + 4.9) % duration;
    let stage = stages[0];
    for (const candidate of stages) {
      stage = candidate;
      if (t < stage.seconds) break;
      t -= stage.seconds;
    }
    const { worker, customer, point: [x, z], direction, footrest } = lead;
    const prep = stage.action === "kit";
    const polishing = stage.shoe !== undefined;
    Object.assign(worker, { action: stage.action, prop: stage.prop, actionTime: t, actionDuration: stage.seconds });
    customer.action = polishing || prep ? "rest" : "talk";
    customer.actionTime = t;
    reach.previous = reach.amount;
    reach.amount = prep || polishing ? Math.min(1, t * 3, (stage.seconds - t) * 3) : 0;
    // Keep the target through the end of a reach, then start the next stroke.
    if (reach.amount > 0) {
      reach.target[0] = x + direction * (polishing ? stage.shoe * 0.104 : 0.155);
      reach.target[1] = sidewalkHeight + (polishing ? footrest + 0.13 : 0.19);
      reach.target[2] = z + direction * (polishing ? 0.185 + Math.sin(t * 13) * 0.064 : 0.46);
    }

    const waiting = stands[1].worker;
    waiting.actionTime = time % 22;
    waiting.action = waiting.actionTime < 6 ? "look" : "idle";
    waiting.look = Math.sin(time * 0.31) * 0.27;

    const pair = stands[2];
    const reading = time % 28 < 20;
    pair.worker.action = reading ? "idle" : "talk";
    pair.worker.actionTime = time % 28;
    pair.customer.action = reading ? "read" : "talk";
    pair.customer.actionTime = reading ? time % 28 : time % 28 - 20;
    pair.customer.prop = reading ? "newspaper" : undefined;
    if (!dt) reach.previous = reach.amount;
  }
  return { people: stands.flatMap(({ worker, customer }) => customer ? [worker, customer] : [worker]), pose };
}

function craftShift() {
  const shops = craftStands.map(({ point: [x, z] }, index) => {
    const seller = actor(["artisan", "shopkeeper", "offShift"][index], [x, z - 0.93], south);
    const counter = [x, z + 0.9];
    const start = [x + 0.03, z + 1.99];
    const shopper = actor(["pitimaCustomer", "iceVisitor", "university"][index], counter, north);
    return { seller, shopper, counter, start, index, stage: "browse", time: 0 };
  });

  function pose(shop, dt) {
    const { seller, shopper, stage, time, index } = shop;
    const fitting = stage === "fit";
    shopper.actionTime = time;
    shopper.actionDuration = fitting ? 5.8 : undefined;
    shopper.action = fitting ? "fitBracelet" : stage === "browse" ? "look" : "walk";
    shopper.look = stage === "browse" ? -0.13 + Math.sin(time * 1.6) * 0.19 : 0;
    shopper.prop = fitting && time > 0.75 ? "bracelet" : undefined;
    shopper.previousCrouch = shopper.crouch ?? 0;
    const crouch = index === 0 && stage === "browse" ? 0.68 : 0;
    shopper.crouch = shopper.previousCrouch + Math.max(-1.7 * dt, Math.min(1.7 * dt, crouch - shopper.previousCrouch));
    if (stage === "browse" || fitting) movePose(shopper, dt, 0, north);
    seller.actionTime = time;
    seller.actionDuration = fitting ? 5.8 : undefined;
    seller.action = fitting ? "talk" : stage === "browse" ? "show" : "idle";
  }

  return {
    people: shops.flatMap(({ seller, shopper }) => [seller, shopper]),
    get status() {
      return shops.some(({ stage }) => stage === "fit")
        ? "Bisutería bajo San Luis · Probando una pulsera"
        : "Bisutería bajo San Luis · Artesanos al atardecer";
    },
    reset() {
      for (const shop of shops) {
        const { shopper, counter, index } = shop;
        Object.assign(shopper, walkingPose(counter, north));
        shop.stage = index === 1 ? "fit" : "browse";
        shop.time = [0.6, 2.1, 2.9][index];
        shopper.crouch = index === 0 ? 0.68 : 0;
        pose(shop, 1 / 24);
      }
    },
    step(dt, wet) {
      for (const shop of shops) {
        const { shopper, start, counter, index } = shop;
        previousPose(shopper);
        shop.time += dt;
        pose(shop, dt);
        const pace = shopper.pace * (1 - wet * 0.15);
        const next = shop.stage === "browse" && shop.time >= 6.5 + index ? "fit"
          : shop.stage === "fit" && shop.time >= 5.8 ? "leave"
          : shop.stage === "leave" && walkTo(shopper, start, dt, pace) ? "return"
          : shop.stage === "return" && walkTo(shopper, counter, dt, pace) ? "browse" : null;
        if (next) {
          shop.stage = next;
          shop.time = 0;
        }
      }
    },
  };
}

export function benignoCommerce(minute = 630) {
  const shoes = shoeShift();
  const crafts = craftShift();
  let shift = null;
  let elapsed = 0;
  function clock(value) {
    const next = value < dayStart ? "closed" : value < eveningStart ? "shoes" : "crafts";
    if (shift === next) return false;
    shift = next;
    elapsed = 0;
    for (const person of shoes.people) person.active = shift === "shoes";
    for (const person of crafts.people) person.active = shift === "crafts";
    if (shift === "shoes") shoes.pose(0);
    if (shift === "crafts") crafts.reset();
    return true;
  }
  clock(minute);
  return {
    people: [...shoes.people, ...crafts.people],
    get shift() { return shift; },
    clock,
    status(id) {
      if (id === "portal-shoes")
        return shift === "shoes" ? "Lustrabotas del soportal · Jornada de día" : "Lustrabotas del soportal · De 08:00 a 18:00";
      if (id === "portal-crafts")
        return shift === "crafts" ? crafts.status : "Artesanos bajo San Luis · Desde las 18:00";
      return undefined;
    },
    step(dt, wet) {
      if (shift === "shoes") {
        elapsed += dt;
        shoes.pose(elapsed, dt);
      } else if (shift === "crafts") crafts.step(dt, wet);
    },
  };
}
