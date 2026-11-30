export const theta = Math.atan2(0.226, 0.974);
const c = Math.cos(theta),
  s = Math.sin(theta);
export function sitePoint([east, south]) {
  const x = east - 11.56,
    z = south + 19.65;
  return [x * c + z * s, -x * s + z * c];
}
export function worldPoint([x, z]) {
  return [11.56 + x * c - z * s, -19.65 + x * s + z * c];
}
export function seeded(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
