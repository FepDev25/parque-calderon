import { cathedralWall } from "./cathedral-layout.js";

export const santaAnaGallery = {
  west: -83.6,
  east: -57.2,
  back: 44.1,
  face: 46.31,
  deck: 3.62,
  eave: 7.19,
};

export const santaAnaRelief = {
  x: -83.5,
  base: 3.65,
};

export const terraceEntry = {
  x: -14.65,
  radius: 0.69,
  sill: 0.55,
  spring: 2.35,
};

export const northCathedralFace = Math.PI + Math.atan(0.028);
export const passageWall = (x) => cathedralWall(x, -1);
