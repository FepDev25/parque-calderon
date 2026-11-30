import { sidewalkHeight } from "./streets.js";
import { movePose, previousPose, walkingPose, walkTo } from "./simulation.js";

// The north walk of Sucre, just west of the cathedral's corner.
export const espumillaSite = {
  vendor: [-10.65, 102.16],
  counter: [-9.76, 102.16],
  queue: [-8.36, 102.16],
  height: sidewalkHeight,
  view: [-9.9, 102.7],
  approach: [
    [-0.6, 91.5],
    [-0.5, 100],
    [-0.64, 103.22],
    [-4.6, 103.58],
    [-6.65, 102.75],
    [-7.35, 102.16],
    [-8.36, 102.16],
  ],
  exit: [
    [-9.73, 103.58],
    [-17.3, 103.36],
    [-19.6, 101.79],
    [-25.5, 101.56],
    [-34, 101.18],
  ],
};

export const conePickup = 0.26;
export const coneHandoff = 0.72;
export const vendorFaces = Math.PI / 2;
export const customerFaces = -vendorFaces;
export const trayCapacity = 7;

// Two independently moving buyers join the same FIFO. The person in service
// keeps their place until the departure leg has cleared the counter.
export function espumillaMarket(site = espumillaSite) {
  const {
    vendor: point,
    queue,
    counter,
    approach,
    exit,
    height,
    heightAt = () => height,
    customers = ["shopper", "student", "cholaDiaria", "olderShopper", "parent"],
    initial = [
      { point: [-7.58, queue[1]], next: approach.length - 1 },
      { point: [-4.06, 103.53], next: 4 },
    ],
  } = site;
  const vendor = {
    ...walkingPose(point, vendorFaces),
    active: true,
    profile: "vendor",
    height,
    serving: 0,
    previousServing: 0,
    slot: 0,
    stock: trayCapacity,
    handoff: [(point[0] + counter[0]) / 2, height + 1.126, point[1] + 0.193],
  };
  function buyer(index, start, next) {
    return {
      ...walkingPose(start, customerFaces),
      active: true,
      profile: customers[index],
      height: heightAt(start),
      espumillaSeller: vendor,
      stage: "approach",
      next,
      pace: index ? 1.29 : 1.13,
      timer: 0,
      cone: false,
      serving: 0,
      previousServing: 0,
    };
  }
  const buyers = initial.map(({ point, next }, index) => buyer(index, point, next));
  const waiting = [];
  const companion = {
    ...walkingPose(approach[0], customerFaces),
    height,
    profile: "child",
    active: false,
  };
  let served = 0;
  let followingProfile = initial.length % customers.length;
  let current = null;
  const duration = 3.25;

  return {
    people: [vendor, ...buyers],
    companion,
    get served() {
      return served;
    },
    get status() {
      if (current?.stage === "serving")
        return current.cone ? "Entregó la espumilla" : "Sirviendo espumilla";
      if (current?.stage === "ordering") return "Tomando el pedido";
      if (waiting.length) return "Clientes en espera";
      return "Venta de espumillas";
    },
    step(dt, throughWalker) {
      vendor.previousServing = vendor.serving;
      const throughTraffic = throughWalker ? [throughWalker] : [];
      for (const p of buyers) {
        previousPose(p);
        p.prevHeight = p.height;
        p.previousServing = p.serving;
        switch (p.stage) {
          case "approach":
            if (
              p.next === 1 &&
              p.pos[1] < 98.55 &&
              throughWalker &&
              throughWalker.pos[0] > -7 &&
              throughWalker.pos[0] < 10 &&
              throughWalker.pos[1] > 97 &&
              throughWalker.pos[1] < 105.4
            ) {
              walkTo(p, [-0.53, 98.54], dt, p.pace, throughTraffic);
              break;
            }
            // The second buyer waits one body behind the queue point while
            // someone is already there, without standing in the through lane.
            if (p.next === approach.length - 1 && waiting.length > 0) {
              walkTo(p, approach.at(-2), dt, p.pace, throughTraffic);
            } else if (
              walkTo(p, approach[p.next], dt, p.pace, throughTraffic) &&
              ++p.next === approach.length
            ) {
              p.stage = "waiting";
              waiting.push(p);
            }
            break;
          case "waiting":
            movePose(p, dt, 0, customerFaces);
            break;
          case "advance":
            if (walkTo(p, counter, dt, p.pace, throughTraffic)) {
              p.stage = "ordering";
              p.timer = 0.85;
            }
            break;
          case "ordering":
            movePose(p, dt, 0, customerFaces);
            if ((p.timer -= dt) <= 0) {
              p.stage = "serving";
              p.timer = 0;
              if (!vendor.stock) vendor.stock = trayCapacity;
              vendor.slot = trayCapacity - vendor.stock;
            }
            break;
          case "serving":
            movePose(p, dt, 0, customerFaces);
            p.serving = Math.min(1, (p.timer += dt) / duration);
            vendor.serving = p.serving;
            if (!p.cone && p.serving >= coneHandoff) {
              p.cone = true;
              p.flavor = vendor.slot % 2 ? "pink" : "vanilla";
              served += 1;
              vendor.stock -= 1;
            }
            if (p.serving === 1) {
              p.stage = "leave";
              p.next = 0;
            }
            break;
          case "leave":
            p.serving = 0;
            if (!walkTo(p, exit[p.next], dt, p.pace, throughTraffic)) break;
            if (++p.next === 1) {
              current = null;
              vendor.previousServing = vendor.serving = 0;
            }
            if (p.next === exit.length) {
              p.active = false;
              p.walking = false;
              p.stage = "away";
              p.timer = p.profile === "student" ? 4.8 : 3.2;
            }
            break;
          case "away":
            if ((p.timer -= dt) > 0) break;
            Object.assign(p, buyer(followingProfile, approach[0], 1));
            followingProfile = (followingProfile + 1) % customers.length;
            break;
        }
        p.height = heightAt(p.pos);
      }
      if (!current && waiting.length) {
        current = waiting.shift();
        current.stage = "advance";
      }
      const parent = buyers.find(
        (buyer) => buyer.active && buyer.profile === "parent",
      );
      if (!parent) {
        companion.active = false;
        return;
      }
      const [x, z] = parent.pos;
      // The child waits behind the adult on the same walk, leaving the
      // counter and through lane clear while the adult handles the purchase.
      const target = x < -4 ? [x + 0.66, z - 0.42] : [x - 0.44, z - 0.58];
      if (!companion.active) {
        Object.assign(companion, walkingPose(target, parent.yaw), {
          active: true,
        });
      } else {
        previousPose(companion);
        walkTo(companion, target, dt, 1.42, throughTraffic);
      }
      companion.action = parent.cone ? "greet" : "idle";
      companion.actionTime = parent.previousServing * 3;
    },
  };
}
