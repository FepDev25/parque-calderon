import { seminaryEast } from "./bolivar-west-frontage.js";
import { cathedralLanding } from "./cathedral-layout.js";
import { sidewalkHeight } from "./streets.js";

// The covered route runs behind the street piers, then turns at the cathedral.
export const galleryPoint = (z, inset) => [seminaryEast(z) - inset, z];

// Round the turn inside the Padre Aguirre curb so the leading pedestrian
// can change lanes without stepping back into the person behind.
const padreAguirreTurn = Array.from({ length: 7 }, (_, i) => {
  const angle = (i * Math.PI) / 6;
  return [-106.95 - 0.45 * Math.sin(angle), 50.54 + 0.51 * Math.cos(angle)];
});

export const benignoWalks = [
  {
    count: 11,
    pace: 0.98,
    points: [
      galleryPoint(8, 1.48), galleryPoint(29.7, 1.48), galleryPoint(31.6, 1.7),
      galleryPoint(33.1, 1.53),
      galleryPoint(37, 1.53), galleryPoint(38.8, 1.72), galleryPoint(44.9, 1.72),
      [-4.82, 47.15], [-6.6, 48.25], [-7.32, 50.05],
      [-7.24, 55.6], [-7.23, 66.5], [-7.42, 69.4], [-7.42, 72.1],
      [-7.22, 83.5], [-7.22, 95.3], [-7.18, 99.9],
      [-8.13, 99.9], [-8.17, 95.3], [-8.19, 55.6], [-8.24, 50.05],
      [-7.55, 47.8], [-5.65, 46.74], galleryPoint(45.95, 2.28),
      galleryPoint(42.35, 2.14), galleryPoint(41.47, 2.34),
      galleryPoint(38.8, 2.33), galleryPoint(37, 2.19), galleryPoint(33.1, 2.19),
      galleryPoint(31.6, 2.33), galleryPoint(29.7, 2.08), galleryPoint(8, 2.08),
    ],
  },
  {
    count: 12,
    pace: 1.04,
    points: [
      ...padreAguirreTurn, [-89.1, 49.98], [-86.9, 48.97], [-68, 47.85],
      [-25, 47.85], [-10.5, 47.78], [-2.15, 48.05],
      [-2.05, 49.13], [-10.5, 49.06], [-25, 49.05], [-68, 49.16],
      [-86.9, 49.73], [-89.1, 50.92],
    ],
  },
];

// Stations across the stone passage, starting just inside Padre Aguirre.
export const santaAnaPaving = [
  [-105.68, 49.47, 52.35],
  [-97.1, 46.82, 52.06],
  [-50, 46.65, 51.44],
  [-16, 46.57, 50.85],
  [-10.6, 46.5, 50.71],
  [-3.1, 46.42, 52.3],
  [-1.25, 46.42, 52.3],
];

export const benignoEspumillas = {
  vendor: [-5.6, 57.67],
  counter: [-4.71, 57.67],
  queue: [-3.37, 57.67],
  height: cathedralLanding,
  heightAt: ([x, z]) => x < -3 && z >= 55.38 && z <= 62.22 ? cathedralLanding : sidewalkHeight,
  view: [-5.02, 57.57],
  approach: [[-1.43, 51.56], [-1.56, 57.38], [-3.17, 57.67], [-3.37, 57.67]],
  exit: [[-4.67, 60.28], [-1.34, 60.28], [-1.19, 63.48], [-1.12, 67.0]],
  initial: [{ point: [-2.87, 57.67], next: 2 }],
  customers: ["student", "cholaDiaria", "olderShopper", "university"],
};

export const benignoStalls = {
  espumillas: { point: [-5.86, 56.57], height: cathedralLanding },
  bread: { vendor: galleryPoint(34.45, 2.88), buyer: galleryPoint(35.79, 2.88) },
};

// The stalls share pockets behind the through lanes, clear of the main portal.
export const shineStands = [
  { z: 12.55, direction: -1, seat: 0.72, footrest: 0.244, style: "red" },
  { z: 17.9, direction: 1, seat: 0.62, footrest: 0.20, style: "wood" },
  { z: 23.0, direction: -1, seat: 0.67, footrest: 0.22, style: "green" },
].map((stand) => ({ ...stand, point: galleryPoint(stand.z, 2.83) }));

export const craftStands = [
  { z: 12.8, top: 0.065, cloth: "#8d4d4d", display: "mat" },
  { z: 17.85, top: 0.535, cloth: "#3d6866", display: "table" },
  { z: 23.1, top: 0.40, cloth: "#685675", display: "case" },
].map((stand) => ({ ...stand, point: galleryPoint(stand.z, 2.85) }));
