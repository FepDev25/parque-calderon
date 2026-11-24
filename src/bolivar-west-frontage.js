// Front lines in the local metric grid, interpreted from the 2022 panoramas and OSM lots.
export const seminaryCorner = { x: -4.7, z: 5.94 };
export const seminaryEnd = 46.34;
export const seminaryRamp = { z: 9.64, width: 1.35, flare: 0.44, depth: 0.9 };
export const padreSeminaryBack = (z) => -107.85 + 0.053 * (z - 5.53);
export const seminaryCourts = [
  { west: -42.03, east: -10.34, north: 10.29, south: 38.26, garden: false },
  { west: -76.14, east: -51.28, north: 11.9, south: 36.9, garden: true },
];
export const westBolivarNorth = (x) =>
  -6.39 + 0.0104 * (Math.max(-109, Math.min(-8, x)) + 8);
export const westBolivarSouth = (x) => {
  const setback = Math.max(0, Math.min(1, (-x - 86.0) / 3));
  return seminaryCorner.z + 0.64 * setback;
};
export const seminaryEast = (z) =>
  seminaryCorner.x + 0.039 * (z - seminaryCorner.z);
export const westBolivarStations = [-88.9, -86];

export const westBolivarHouses = [
  {
    id: "1138341733",
    west: -24.27,
    east: -9.8,
    depth: 28.6,
    top: 13.1,
    bays: 4,
    type: "montesinos",
  },
  {
    id: "1151354072",
    west: -42.9,
    east: -24.27,
    depth: 19,
    top: 13.35,
    bays: 5,
    type: "sojos",
  },
  {
    id: "260987691",
    west: -57.6,
    east: -42.9,
    depth: 10.0,
    top: 8.7,
    bays: 5,
    wall: "#e5dac8",
    type: "timber",
  },
  {
    id: "1151354076",
    west: -71.5,
    east: -57.6,
    depth: 19.1,
    top: 12.45,
    bays: 5,
    type: "loza",
  },
  {
    id: "1151354075",
    west: -87.4,
    east: -71.5,
    depth: 28.0,
    top: 14.1,
    bays: 7,
    type: "glass",
  },
  {
    id: "1151354074",
    west: -98.29,
    east: -87.4,
    depth: 13.0,
    top: 9.7,
    bays: 3,
    wall: "#d9c8af",
    type: "timber",
  },
  {
    id: "1151354073",
    west: -108.4,
    east: -98.29,
    depth: 27.2,
    top: 9.85,
    bays: 3,
    wall: "#e8dbbf",
    type: "corner",
  },
];
export const westBolivarWayIds = new Set([
  ...westBolivarHouses.map(({ id }) => id),
  "1081353731",
  "1168417907",
  "1168417914",
  "1168417922",
]);
