import { curbRampLevel } from "./crossing-ramps.js";
import { roadHeight, sidewalkHeight, sidewalkLevel } from "./streets.js";
import { movePose, previousPose, walkingPose, walkTo } from "./simulation.js";
import { flowerStalls } from "./flores-layout.js";

const stop = flowerStalls[4];
const secondStall = flowerStalls[1];
export const flowerShop = {
  vendor: [stop.x - 2.67, stop.z + 1.16],
  counter: [stop.x - 3.56, stop.z + 1.16],
  secondVendor: [secondStall.x + 2.02, secondStall.z + 0.38],
};
const start = [13.4, 98.3];
const serviceTime = 6.5;
const shoppers = ["flowerBuyer", "cholaFlores", "wheelchair"];
const streetView = [1.7, 3.85, -0.82];
const marketView = [0.6, 2.65, -1.23];
export function flowerFollowDirection([x, z]) {
  return x < -78 && z > 110.55 ? marketView : streetView;
}
export const bouquetHandoff = 0.79;
export const flowerHandoff = [
  (flowerShop.vendor[0] + flowerShop.counter[0]) / 2,
  sidewalkLevel(flowerShop.vendor) + 1.12,
  flowerShop.vendor[1] + 0.17,
];
export const chairFlowerHandoff = [
  flowerHandoff[0],
  flowerHandoff[1] - 0.058,
  flowerHandoff[2],
];

export function flowerWalk(streets) {
  const [benigno, sucre] = streets.crossings;
  function curbLeg(crossing) {
    const ramps = [...crossing.ramps].reverse();
    const [from, to] = ramps;
    return {
      lane: crossing.lane,
      points: [
        { point: from.top, height: sidewalkLevel(from.top) },
        {
          point: from.point,
          height: curbRampLevel(from.point, sidewalkHeight, ramps),
        },
        { point: crossing.center, height: roadHeight + 0.015 },
        {
          point: to.point,
          height: curbRampLevel(to.point, sidewalkHeight, ramps),
        },
        { point: to.top, height: sidewalkLevel(to.top) },
      ],
    };
  }
  // Between the two zebras the route stays on the cathedral's corner.
  // On Sucre it uses the outside of the portico and passes the planters
  // on their street side before entering the aisle of the flower market.
  const west = curbLeg(benigno);
  const south = curbLeg(sucre);
  const walk = (points, park = false) => ({
    points: points.map((point) => ({ point, height: sidewalkLevel(point) })),
    park,
  });
  return [
    walk([start, [11.4, 98.42], [9.6, 99.03], west.points[0].point], true),
    west,
    walk([
      west.points.at(-1).point,
      [-1.42, 101.76],
      [-3.84, 102.26],
      south.points[0].point,
    ]),
    south,
    walk([
      south.points.at(-1).point,
      [-7.4, 111.48],
      [-25.8, 110.69],
      [-36.5, 110.19],
      [-42, 110.02],
      [-61, 109.26],
      [-71.7, 108.83],
      [-83.3, 108.6],
      [-83.3, 111.2],
      [-82.35, 112.47],
      [-80.55, 114.76],
      flowerShop.counter,
    ]),
  ];
}

export function flowerTrip(streets, traffic, park, others = []) {
  const outbound = flowerWalk(streets);
  const inbound = [...outbound].reverse().map((leg) => ({
    ...leg,
    points: [...leg.points].reverse(),
  }));
  const vendor = {
    ...walkingPose(flowerShop.vendor, -Math.PI / 2),
    height: sidewalkLevel(flowerShop.vendor),
    profile: "florist",
    serving: 0,
    previousServing: 0,
  };
  const otherVendor = {
    ...walkingPose(flowerShop.secondVendor, Math.PI / 2),
    height: sidewalkLevel(flowerShop.secondVendor),
    profile: "floristWest",
    bouquet: true,
    action: "offerFlowers",
    actionTime: 0,
  };
  const buyer = {
    ...walkingPose(start, -0.74),
    height: sidewalkLevel(start),
    profile: "flowerBuyer",
    serving: 0,
    previousServing: 0,
    bouquet: false,
  };
  const supply = [
    [-96.8, 112.1],
    [-96.8, 116.3],
    [-98.75, 116.7],
  ];
  const helper = {
    ...walkingPose(supply[0], 0),
    height: sidewalkLevel(supply[0]),
    profile: "flowerHelper",
    bucket: true,
  };

  let stage = "outbound";
  let route = outbound;
  let leg = 0,
    point = 1,
    elapsed = 0,
    trips = 0;
  let crossing = null;
  let helperTarget = 1,
    suppliesWait = 0,
    helperDirection = 1,
    stallTime = 0;
  function tendWestStall(dt) {
    const cycle = (stallTime + dt) % 19;
    stallTime = cycle;
    otherVendor.action = cycle < 8 ? "offerFlowers" : "idle";
    otherVendor.actionTime = cycle < 8 ? cycle : cycle - 8;
  }
  function advanceHelper(dt) {
    previousPose(helper);
    if (suppliesWait > 0) {
      suppliesWait = Math.max(0, suppliesWait - dt);
      movePose(helper, dt, 0, helper.yaw);
      return;
    }
    if (!walkTo(helper, supply[helperTarget], dt, 0.79)) return;
    if (helperTarget === (helperDirection > 0 ? supply.length - 1 : 0)) {
      suppliesWait = helperDirection > 0 ? 7.5 : 11;
      helper.bucket = helperDirection < 0;
      helperDirection *= -1;
    }
    helperTarget += helperDirection;
  }
  function beginRoute(next, nextStage) {
    route = next;
    leg = 0;
    point = 1;
    stage = nextStage;
    elapsed = 0;
  }
  function walkLeg(dt, wet) {
    const current = route[leg];
    if (current.lane && !crossing) {
      if (!traffic.tryCrossing(current.lane, buyer)) {
        const [x, z] = current.points[point].point;
        movePose(buyer, dt, 0, Math.atan2(x - buyer.pos[0], z - buyer.pos[1]));
        return;
      }
      crossing = current.lane;
    }
    const target = current.points[point];
    const walkingPace = current.lane ? 1.32 : 1.31;
    const pace =
      (buyer.profile === "wheelchair" ? 1.22 : walkingPace) * (1 - wet * 0.1);
    // The trip only shares the final few metres of the park diagonal. Yield
    // to walkers already in that strip and continue once they have passed.
    let free = pace;
    if (current.park) {
      const dx = target.point[0] - buyer.pos[0],
        dz = target.point[1] - buyer.pos[1];
      const length = Math.hypot(dx, dz) || 1;
      for (const actor of park) {
        const x = actor.pos[0] - buyer.pos[0],
          z = actor.pos[1] - buyer.pos[1];
        if (Math.abs(x * dz - z * dx) / length > 0.5) continue;
        const ahead = (x * dx + z * dz) / length;
        if (ahead > 0.05 && ahead < 0.95)
          free = Math.min(free, pace * Math.max(0.28, (ahead - 0.35) / 0.6));
      }
    }
    const reached = walkTo(
      buyer,
      target.point,
      dt,
      free,
      current.park ? park : others,
    );
    const from = current.points[point - 1];
    const run = Math.hypot(
      target.point[0] - from.point[0],
      target.point[1] - from.point[1],
    );
    const remaining = Math.hypot(
      target.point[0] - buyer.pos[0],
      target.point[1] - buyer.pos[1],
    );
    buyer.height =
      target.height +
      (from.height - target.height) * Math.min(1, remaining / run);
    if (!reached || ++point < current.points.length) return;
    if (crossing) {
      traffic.finishCrossing(crossing, buyer);
      crossing = null;
    }
    point = 1;
    if (++leg < route.length) return;
    elapsed = 0;
    stage = stage === "outbound" ? "purchase" : "rest";
    if (stage === "rest") trips++;
  }
  return {
    people: [buyer, vendor, otherVendor, helper],
    buyer,
    get completed() {
      return trips;
    },
    get crossing() {
      return crossing;
    },
    get stage() {
      return stage;
    },
    get status() {
      if (crossing)
        return crossing === outbound[1].lane
          ? "Cruzando Benigno Malo"
          : "Cruzando Mariscal Sucre";
      if ((stage === "outbound" || stage === "return") && route[leg].lane)
        return "Esperando en el cruce";
      if (stage === "purchase")
        return buyer.bouquet ? "Ramo entregado" : "Preparando el ramo";
      if (stage === "return") return "De vuelta al parque con el ramo";
      if (stage === "rest") return "De regreso en el Parque Calderón";
      return "Camino a Plaza de las Flores";
    },
    step(dt, wet = 0) {
      advanceHelper(dt);
      tendWestStall(dt);
      previousPose(buyer);
      buyer.prevHeight = buyer.height;
      vendor.previousServing = vendor.serving;
      buyer.previousServing = buyer.serving;
      if (stage === "outbound" || stage === "return") {
        walkLeg(dt, wet);
      } else if (stage === "purchase") {
        elapsed += dt;
        movePose(buyer, dt, 0, Math.PI / 2);
        buyer.serving = vendor.serving = Math.min(1, elapsed / serviceTime);
        if (buyer.serving >= bouquetHandoff) buyer.bouquet = true;
        if (buyer.serving === 1) {
          buyer.previousServing = buyer.serving = 0;
          vendor.previousServing = vendor.serving = 0;
          beginRoute(inbound, "return");
        }
      } else {
        movePose(buyer, dt, 0, buyer.yaw);
        elapsed += dt;
        buyer.active = elapsed < 11.5;
        if (elapsed >= 13) {
          buyer.bouquet = false;
          buyer.profile = shoppers[trips % shoppers.length];
          buyer.active = true;
          beginRoute(outbound, "outbound");
        }
      }
    },
  };
}
