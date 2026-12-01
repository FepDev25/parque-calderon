// Frontage lines interpreted from the Street View elevations and the OSM parcels.
// All coordinates are local site metres. The rear of the model is cut at the board edge.
export const bolivarParcels = [
  {
    id: "1151354066",
    west: 4.45,
    east: 35.86,
    rear: [
      [36.92, -18.74],
      [23.82, -20.17],
      [23.48, -48.9],
      [2.2, -48.39],
    ],
  },
  {
    id: "1168417906",
    west: 35.86,
    east: 51.22,
    rear: [
      [52.56, -45.66],
      [38.89, -46.56],
      [36.92, -18.74],
    ],
  },
  {
    id: "1168417905",
    west: 51.22,
    east: 63.73,
    rear: [
      [63.36, -46.44],
      [52.56, -45.66],
    ],
  },
  {
    id: "1168417904",
    west: 63.73,
    east: 73.56,
    rear: [
      [74.9, -44.88],
      [63.36, -46.44],
    ],
  },
  {
    id: "552625880",
    west: 73.56,
    east: 92.34,
    rear: [
      [91.44, -44.71],
      [74.9, -44.88],
    ],
  },
];
export const bolivarWayIds = new Set(bolivarParcels.map(({ id }) => id));
export const bolivarFront = (x) => -5.35 + 0.0195 * (x - 4.45);
export const gobernacionEast = (z) => 92.34 + 0.038 * (z - bolivarFront(92.34));
export const seminarioWest = (z) => 4.45 + 0.052 * (z - bolivarFront(4.45));
export const bolivarFootprints = bolivarParcels.map(({ west, east, rear }) => [
  [west, bolivarFront(west)],
  [east, bolivarFront(east)],
  ...rear,
]);

export const bolivarGalleryLevel = (x) => {
  if (x >= 73.56) return 1.18 + 0.006 * (x - 73.56);
  // The first gallery has a continuous floor between its end elevations.
  if (x < 35.86)
    return (
      0.31 +
      ((0.36 + 0.0156 * (35.86 - 21) - 0.31) * (x - 4.45)) / (35.86 - 4.45)
    );
  return 0.36 + 0.0156 * (x - 21);
};

export const gobernacionEntrance = {
  stairs: { landing: 85.16, foot: 86.88, inner: -0.43, outer: 0.88 },
  ramp: { landing: 85.16, foot: 91.64, inner: -2.51, outer: -0.81 },
};
