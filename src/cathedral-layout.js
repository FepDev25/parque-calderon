// Local metric anchors. The OSM outline controls the street walls. Six
// consecutive bays follow the structural plan and the satellite sequence.
export const cathedralCenter = 75;
export const cathedralNorthPortal = {
  x: -7.15,
  z: 52.3,
  radius: 1.82,
  spring: 3.62,
  depth: 3.08,
};
export const cathedralSouthPortal = {
  x: -6.95,
  z: 98.5,
  radius: 1.83,
  spring: 3.63,
  depth: 3.48,
};
export const cathedralLanding = 0.4;
export const cathedralBays = Array.from(
  { length: 6 },
  (_, i) => -84.7 + i * 13.15,
);
export const cathedralBay = 13.15;
export const transept = cathedralBays[2];
export const cathedralSouthSlope = 0.036;
export const cathedralNorthSlope = -0.028;
export const cathedralWall = (x, side) =>
  side > 0
    ? 99.0 + (x + 2) * cathedralSouthSlope
    : 50.38 + (x + 2) * cathedralNorthSlope;

export const cathedralDomes = cathedralBays.map((x, i) => ({
  x,
  high: i % 2 === 0,
  largest: i === 2,
  glazed: i === 3,
}));
