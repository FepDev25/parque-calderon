// Metres. The silhouettes are representative of light vehicles in Cuenca.
// Appearance and traffic share dimensions so a long pickup needs more room.
export const fleet = {
  hatch: {
    length: 3.64,
    width: 1.62,
    height: 1.48,
    wheelbase: 2.39,
    tire: 0.287,
  },
  sedan: {
    length: 4.31,
    width: 1.71,
    height: 1.47,
    wheelbase: 2.57,
    tire: 0.298,
  },
  crossover: {
    length: 4.25,
    width: 1.77,
    height: 1.62,
    wheelbase: 2.57,
    tire: 0.326,
  },
  suv: {
    length: 4.56,
    width: 1.87,
    height: 1.67,
    wheelbase: 2.73,
    tire: 0.349,
  },
  pickup: {
    length: 5.19,
    width: 1.88,
    height: 1.78,
    wheelbase: 3.1,
    tire: 0.368,
  },
  van: {
    length: 4.42,
    width: 1.68,
    height: 1.92,
    wheelbase: 2.79,
    tire: 0.307,
  },
};

const mix = [
  ["hatch", 0.22, 0.17],
  ["sedan", 0.57, 0.62],
  ["crossover", 0.73, 0],
  ["suv", 0.85, 0],
  ["pickup", 0.97, 0],
  ["van", 1, 0],
];

export function assignVehicle(draw, livery) {
  const [model, , taxiShare] = mix.find(([, limit]) => draw < limit);
  return { model, taxi: livery < taxiShare, ...fleet[model] };
}
