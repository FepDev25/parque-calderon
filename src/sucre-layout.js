// Metric frontage lines. Visual dimensions follow the August 2022 walk in REFERENCES.md.
export const sucreWest = "567060342";
export const sucreEast = "337277984";
export const pastFlores = "553352498";
export const flowerTransition = -72;
export const salonFront = (x) => 115.8 + 0.039 * (x + 33.8);
export const carmenWall = (x) => 111.65 + 0.041 * (x + 36.5);
export const salonEast = (z) => -2.1 + 0.042 * (z - 117);
export const salonOuterCorner = -4;
export const salonWest = -34.7;
export const carmenReturn = -36.8;
export const southSucreStations = [
  -94,
  -75,
  flowerTransition,
  -42,
  carmenReturn - 0.23,
  salonWest + 0.23,
  -25,
  -17,
];
export const eastSucreStations = [108.9, 114.7, 131, 137, 140, 150, 155.5];
export const sucreWayIds = new Set([
  "699286484",
  "552625882",
  "1175781482",
  "1188758470",
  "1151353334",
  "1151353335",
  "1175781484",
  "1177257291",
]);

// The lane remains slightly offset from the Cathedral's ashlar base. The
// opposite edge flares out under the Salón arcade and back in at the convent.
export function southSucreBack(x) {
  if (x > salonWest) return salonFront(x) + 2.7; // rear wall of the portico
  if (x > carmenReturn)
    return (
      carmenWall(carmenReturn) +
      (salonFront(salonWest) + 2.7 - carmenWall(carmenReturn)) *
        ((x - carmenReturn) / (salonWest - carmenReturn))
    );
  return carmenWall(x);
}

export function eastSucreBack(x, north) {
  if (north) {
    if (x < 109) return 106.0;
    if (x < 136.65) return 106.85;
    if (x < 140) return 106.85 - (140 - x) * 0.18;
    return 106.25 - (x - 140) * 0.024;
  }
  if (x < 115) return 118.2 + (x - 109) * 0.44;
  if (x < 154.3) return 120.85;
  return 117.6;
}

export const salonTrees = [
  { x: -9.8, z: 113.9, width: 2.24, depth: 1.52, height: 8.9, spread: 2.98 },
  { x: -19.6, z: 113.35, width: 2.25, depth: 1.53, height: 7.7, spread: 2.57 },
  { x: -29.8, z: 112.85, width: 2.42, depth: 1.68, height: 7.6, spread: 2.68 },
];
export const cathedralSucreTrees = [
  { x: -21.9, z: 103.05, width: 2.95, depth: 1.76, height: 7.3, spread: 2.8 },
  { x: -42.3, z: 101.55, width: 2.65, depth: 1.46, height: 7.6, spread: 2.96 },
];
