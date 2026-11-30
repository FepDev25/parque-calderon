import { parkBenches } from "./park-layout.js";
import { marketEastWall } from "./flores-layout.js";
import {
  westBolivarHouses,
  westBolivarNorth,
} from "./bolivar-west-frontage.js";

const house = westBolivarHouses[0];
export const iceDoor = {
  x: house.west + (house.east - house.west) / 10,
  z: westBolivarNorth((house.west + house.east) / 2),
  width: 1.96,
  height: 2.78,
};
export const iceCrossings = [
  {
    id: "bolivar-oeste",
    lane: "337277970",
    center: [-5.72, -0.04],
    across: [0, 1],
    half: 2.62,
  },
  {
    id: "benigno-norte",
    lane: "49217102",
    osm: "1296513971",
    center: [0.28, 7.09],
    across: [0.99991, -0.01338],
    half: 2.64,
    park: true,
  },
];

export function benchSeat(index, across = 0) {
  const [x, z, heading] = parkBenches[index];
  const yaw = (heading * Math.PI) / 180;
  return {
    point: [
      x + across * Math.cos(yaw) + 0.43 * Math.sin(yaw),
      z - across * Math.sin(yaw) + 0.43 * Math.cos(yaw),
    ],
    yaw,
  };
}

export const breadStop = [49.65, 5.75];
export const breadBuyer = [49.9, 6.6];
export const morningBench = 3;
export const iceBench = 7;

const pitimaZ = 110.22;
export const pitimaDoor = {
  point: [marketEastWall(pitimaZ) - 0.155, pitimaZ],
  ground: 0.16,
  yaw: -Math.PI / 2 + Math.atan(0.031),
  width: 1.45,
};
export const candleStand = {
  point: [-6.32, 70.45],
  ground: 0.4,
  yaw: Math.PI / 2,
};
