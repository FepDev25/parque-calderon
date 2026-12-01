// Local metric coordinates. Street View establishes the sequence and offsets;
// the OSM extract supplies the street axis and the approximate parcel depths.
export const aguirreRoad = "567060339";
export const aguirrePedestrian = "49217113";

const sample = (stations, z) => {
  const i = stations.findIndex(([at]) => at > z);
  if (i === -1) return stations.at(-1)[1];
  if (!i) return stations[0][1];
  const [a, x] = stations[i - 1];
  const [b, y] = stations[i];
  return x + ((z - a) / (b - a)) * (y - x);
};
const curbStations = [
  // [station, west curb, east curb]
  [-38, -117.4, -111.1],
  [-5, -115.95, -109.55],
  [5.65, -115.35, -109.85],
  [12, -115.05, -109.85],
  [23, -114.45, -109.25],
  [36, -113.5, -108.27],
  [46, -113.5, -108.5],
  [51.84, -113.4, -108.45],
  [64, -112.18, -106.42],
  [75, -111.45, -105.85],
  [89, -110.45, -105.18],
  [97.52, -110.8, -104.66],
  [103.9, -110.86, -104.62],
];
const westCurb = curbStations.map(([z, x]) => [z, x]);
const eastCurb = curbStations.map(([z, , x]) => [z, x]);
export const aguirreCurbWest = (z) => sample(westCurb, z);
export const aguirreCurbEast = (z) => sample(eastCurb, z);

export const aguirreAnnex = {
  way: "1081353731",
  start: 6.41,
  end: 23.32,
  street: (z) => -108.12 + 0.038 * (z - 6.41),
};
export const aguirreAnnexOutline = [
  [aguirreAnnex.street(aguirreAnnex.start), aguirreAnnex.start],
  [aguirreAnnex.street(aguirreAnnex.end), aguirreAnnex.end],
  [-92.34, 31.34],
  [-87.9, 25.72],
  [-88.44, 6.58],
];
export const santaAnaEntrance = { north: 49.47, south: 52.35 };
export const aguirreGarageRamp = {
  z: 31.23,
  width: 4.75,
  flare: 0.54,
  depth: 1.27,
};
export const cathedralRearLine = (z) => -103.35 + 0.026 * (z - 53.2);

// Adjacent volumes with distinct shopfronts and separate rooflines.
// z, frontage x and depth describe each end of the principal volume.
export const aguirreWestLots = [
  {
    id: "corner",
    way: "1168417914",
    north: [5.39, -118.37, 9.05],
    south: [17.7, -118.09, 9.55],
    height: 3.67,
  },
  {
    id: "white",
    way: "1168417917",
    north: [17.7, -118.09, 9.52],
    south: [28.14, -118.06, 8.98],
    height: 11.85,
  },
  {
    id: "graphite",
    way: "1168417916",
    north: [28.14, -118.06, 8.98],
    south: [40.65, -117.97, 7.75],
    height: 11.25,
  },
  {
    id: "brick",
    way: "1168417915",
    north: [40.65, -117.97, 8.23],
    south: [54.55, -118.65, 9.35],
    height: 12.94,
  },
  {
    id: "salmon",
    way: "1168417919",
    north: [54.55, -118.65, 10.25],
    south: [62.35, -118.06, 11.8],
    height: 8.82,
  },
  {
    id: "green",
    way: "1168417919",
    north: [62.35, -117.49, 11.38],
    south: [67.94, -116.03, 13.58],
    height: 10.1,
  },
  {
    id: "glass",
    way: "1234319710",
    north: [67.94, -116.4, 14],
    south: [75.36, -117.54, 26.4],
    height: 10.7,
  },
  {
    id: "tower",
    way: "1168417918",
    north: [75.36, -117.54, 26.2],
    south: [84.25, -117.01, 20.3],
    height: 17.55,
  },
];
export const sanAgustin = [
  [-136.9, 85.1],
  [-117.0, 84.25],
  [-114.42, 84.2],
  [-113.02, 97.79],
  [-116.56, 100.38],
  [-138.04, 99.77],
  [-138.16, 88.55],
];
export const aguirreLotOutline = ({
  id,
  north: [a, ax, aw],
  south: [b, bx, bw],
}) =>
  id === "corner"
    ? [
        [ax, a],
        [bx, b],
        [bx - bw, b],
        [-127.6, 5.02],
        [-120.03, 5.14],
      ]
    : [
        [ax, a],
        [bx, b],
        [bx - bw, b],
        [ax - aw, a],
      ];
export const aguirreWestWayIds = new Set([
  ...aguirreWestLots.map(({ way }) => way),
  "1151353334",
]);

const westFront = [
  [-38, -119.6],
  [-6, -118.89],
  [4.4, -118.69],
  ...aguirreWestLots.flatMap(({ north: [a, x], south: [b, y] }) => [
    [a + 0.15, x],
    [b - 0.15, y],
  ]),
  [84.55, -114.4],
  [97.79, -113.02],
  [100.38, -116.56],
  [107, -112.7],
  [123.7, -112.0],
  [132.0, -111.8],
];
const eastFront = [
  [-38, -108.95],
  [-8, -107.65],
  [6.41, aguirreAnnex.street(6.41)],
  [22.5, aguirreAnnex.street(22.5)],
  [23.8, -106.89],
  [40.3, -106.0],
  [49.15, -106.81],
  [50.3, -106.81],
  [52.44, cathedralRearLine(52.44)],
  [97.52, cathedralRearLine(97.52)],
  [101.3, -102.1],
  [105, -100.8],
];
export const aguirreWestFront = (z) => sample(westFront, z);
export const aguirreEastFront = (z) => sample(eastFront, z);
// Short transitions at storefront steps allow the sidewalk to meet both returns.
export const aguirreStations = [
  ...new Set([
    ...curbStations.map(([z]) => z),
    ...westFront.map(([z]) => z),
    ...eastFront.map(([z]) => z),
    ...[-1, 1].flatMap((side) =>
      [0, aguirreGarageRamp.flare].map(
        (flare) =>
          aguirreGarageRamp.z +
          side * (aguirreGarageRamp.width / 2 + flare) +
          0.13,
      ),
    ),
    santaAnaEntrance.north,
    santaAnaEntrance.south,
  ]),
].sort((a, b) => a - b);
