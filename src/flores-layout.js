import { sitePoint } from "./geography.js";

// Site coordinates in metres. The OSM nave anchors the frontage broadened by
// the two towers. The market fittings describe the August 2022 arrangement.
export const carmenNaveId = "699286484";
export const padreAguirreSouth = "692006726";
export function carmenNave(ways) {
  return (
    ways
      .find(({ id }) => id === carmenNaveId)
      ?.p.slice(0, -1)
      .map(sitePoint) ?? []
  );
}

export const carmenFront = {
  x: -93.55,
  z: 128.55,
  yaw: Math.PI - 0.026,
  width: 15.2,
};
export const marketEastWall = (z) => -72.4 + (z - 109) * -0.031;
export const floresAtrium = [
  [-104.65, 107.2],
  [marketEastWall(109), 108.25],
  [marketEastWall(129.4), 129.4],
  [-85.65, 128.83],
  [-101.2, 128.42],
  [-104.15, 129.03],
  [-104.7, 122.4],
];

export const flowerTree = [-85.4, 116.65];
export const flowerPlanterTrees = [
  { point: [-99.75, 120.3], radius: 1.43, height: 6.05, spread: 2.4 },
  { point: [-99.4, 126.3], radius: 1.04, height: 2.9, spread: 0.92 },
];
export const flowerPlanters = [
  [-99.15, 109.35, 1.25, 0.9],
  [-91.1, 109.65, 1.37, 1.0],
  [-89.5, 109.84, 1.28, 0.96],
  [-81.05, 111.18, 1.1, 0.86],
];

// width/depth refer to the canvas, yaw to the counter's front. Aisles between
// the groups remain open toward the church and the corner of Padre Aguirre.
export const flowerStalls = [
  { x: -102.7, z: 112.1, w: 3.85, d: 3.25, yaw: 1.6, cloth: "#c88070" },
  { x: -102.8, z: 116.1, w: 3.9, d: 3.4, yaw: 1.55, cloth: "#ceae72" },
  { x: -102.45, z: 120.4, w: 4.3, d: 3.46, yaw: 1.63, cloth: "#b86962" },
  { x: -102.37, z: 123.85, w: 2.82, d: 2.79, yaw: 1.53, cloth: "#a58f7e" },
  { x: -76.37, z: 113.6, w: 4.78, d: 4.3, yaw: -1.52, cloth: "#c87668" },
  { x: -75.94, z: 118.45, w: 4.49, d: 4.62, yaw: -1.59, cloth: "#d2b474" },
  { x: -76.35, z: 123.33, w: 4.65, d: 4.4, yaw: -1.67, cloth: "#c37769" },
  {
    x: -81.55,
    z: 126.35,
    w: 4.44,
    d: 3.28,
    yaw: Math.PI + 0.08,
    cloth: "#b96d69",
  },
  { x: -80.44, z: 121.75, w: 3.46, d: 3.14, yaw: -1.59, cloth: "#a08987" },
];
