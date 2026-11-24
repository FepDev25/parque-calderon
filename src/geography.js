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
export const places = [
  {
    id: "nueva",
    name: "Catedral Nueva",
    type: "Arquitectura religiosa",
    point: [-48, 76],
    info: "Tres cúpulas revestidas de cerámica azul coronan la nave de la Catedral de la Inmaculada Concepción. Su fachada de ladrillo se abre hacia Benigno Malo.",
  },
  {
    id: "parque",
    name: "Parque Calderón",
    type: "Espacio público",
    point: [48, 53],
    info: "Las diagonales del parque confluyen en el monumento a Abdón Calderón. Las araucarias rodean el monumento y la glorieta se abre hacia la calle Bolívar.",
  },
  {
    id: "seminario",
    name: "Seminario San Luis",
    type: "Arquitectura civil",
    point: [-32, 25],
    camera: [170, 123, -78],
    zoom: 2.45,
    eye: 7,
    info: "Quince arcos forman el soportal de Benigno Malo. El acceso central lleva al patio adoquinado. Hacia el oeste, otro patio reúne los jardines y la fuente. Santa Ana separa el conjunto de la Catedral Nueva.",
  },
  {
    id: "vieja",
    name: "Catedral Vieja",
    type: "Arquitectura religiosa",
    point: [112, 81],
    camera: [-201, 79, -20],
    zoom: 3.45,
    eye: 7.4,
    info: "Desde Luis Cordero, la puerta roja de El Sagrario se abre al atrio entre dos contrafuertes inclinados, debajo del campanario. La portada con rosetón mira a Mariscal Sucre.",
  },
  {
    id: "municipio",
    name: "Palacio Municipal",
    type: "Arquitectura moderna",
    point: [37, 121],
    camera: [93, 106, -205],
    zoom: 2.6,
    eye: 11,
    info: "Sobre Mariscal Sucre, la torre de oficinas, el paño de ventanas y el volumen de mármol componen el frente moderno proyectado por Gilberto Gatto Sobral.",
  },
  {
    id: "corte",
    name: "Corte Provincial de Justicia",
    type: "Arquitectura civil",
    point: [131, 135],
    camera: [-145, 106, -162],
    zoom: 2.8,
    eye: 9,
    info: "La fachada de piedra rosada gira en la esquina de Luis Cordero y Mariscal Sucre. Las pilastras y la cubierta metálica distinguen el acceso en chaflán.",
  },
  {
    id: "gobernacion",
    name: "Gobernación del Azuay",
    type: "Arquitectura civil",
    point: [83, -8.5],
    camera: [18, 70, 180],
    zoom: 3.65,
    eye: 5.8,
    info: "En la esquina de Bolívar y Luis Cordero, la escalera y la rampa suben al soportal de la Gobernación. El balcón con su inscripción gira hacia la galería de celosías de Luis Cordero.",
  },
  {
    id: "casa",
    name: "Casa del Parque",
    type: "Arquitectura civil",
    point: [113, 22],
    camera: [-160, 100, -97],
    zoom: 2.9,
    eye: 6,
    info: "La casa de la esquina de Bolívar y Luis Cordero se distingue por la fachada ocre, los arcos del portal y los balcones sobre la plaza.",
  },
];
