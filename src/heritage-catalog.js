import { fountainCenter, parkCenter } from "./park-layout.js";
import { carmenFront } from "./flores-layout.js";
import { espumillaSite } from "./espumillas.js";
import { benignoEspumillas, benignoStalls, craftStands, shineStands } from "./benigno-layout.js";
import { passageWall, santaAnaRelief, terraceEntry } from "./santa-ana-layout.js";
import { benchSeat, breadStop, candleStand, iceBench, iceDoor, morningBench, pitimaDoor } from "./everyday-layout.js";

const view = (label, point, eye, camera, zoom) => ({
  label,
  point,
  eye,
  camera,
  zoom,
});

const existing = [
  {
    id: "nueva",
    name: "Catedral Nueva",
    aliases: ["Catedral de la Inmaculada Concepción"],
    type: "Arquitectura religiosa",
    point: [-48, 76],
    viewLabel: "Conjunto",
    views: [
      view("Portada", [-2.4, 79.3], 20.4, [1.9, 0.76, 0.56], 4.0),
      view("Cúpulas", [-65, 75], 31, [-0.16, 2.7, 1.25], 2.7),
      view("Costado de Sucre", [-63, 98.8], 16.8, [0.24, 1.58, 1.9], 3.12),
      view("Ábside", [-97, 70.8], 15.2, [-2, 1.48, 0.21], 4.14),
      view("Costado de Santa Ana", [-56, 52], 14, [0.42, 1.96, -1.08], 3.36),
      { ...view("Arco hacia Santa Ana", [-6.55, 54.28], 2.65, [1.14, 0.67, -0.38], 15), mobileZoom: 11.5 },
      { ...view("Velas y estampitas", candleStand.point, 1.37, [0.69, 0.64, 0.73], 32), activity: "candles", mobileZoom: 26 },
    ],
    related: ["benigno", "sucre", "aguirre", "santa-ana"],
    info: "Tres cúpulas altas de cerámica azul se alternan con tres bajas. La portada principal mira a Benigno Malo, la Puerta Santa abre hacia Sucre y el ábside se alza sobre Padre Aguirre.",
  },
  {
    id: "parque",
    name: "Parque Calderón",
    aliases: ["Parque Abdón Calderón"],
    type: "Espacio público",
    point: [48, 53],
    viewLabel: "Conjunto",
    views: [
      view("Paseantes", [29, 72], 1.1, [-0.37, 1.62, 1.67], 11),
      view("Bancas y lectura", [29.1, 103.5], 1.05, [0.09, 1.27, 1], 22),
      view("Encuentro en la banca", [73, 103.7], 0.97, [0.17, 0.84, 0.98], 27),
      { ...view("Pan de canasta", [breadStop[0] + 0.41, breadStop[1] + 0.37], 1.21, [0.85, 0.65, 0.53], 29), activity: "bread", mobileZoom: 24 },
      { ...view("Amigos de la mañana", benchSeat(morningBench).point, 1.04, [-0.8, 0.72, -0.60], 31), activity: "morning", mobileZoom: 24 },
      { ...view("Paletas en el parque", benchSeat(iceBench).point, 1.18, [-0.26, 0.65, -0.97], 29), activity: "ice", mobileZoom: 24 },
    ],
    related: ["abdon", "glorieta", "pileta"],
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
    viewLabel: "Soportal",
    views: [
      view("Patio principal", [-26, 24], 4, [0.58, 2, -0.42], 6),
      view("Patio occidental", [-64, 24], 4, [-0.48, 2, -0.52], 6.9),
    ],
    related: ["santa-ana", "dos-chorreras", "bolivar"],
    info: "Quince arcos forman el soportal de Benigno Malo. El acceso central lleva al patio adoquinado. Hacia el oeste, otro patio reúne los jardines y la fuente. Santa Ana separa el conjunto de la Catedral Nueva.",
  },
  {
    id: "vieja",
    name: "Catedral Vieja",
    aliases: ["El Sagrario"],
    type: "Arquitectura religiosa",
    point: [112, 81],
    camera: [-1.8, 2, -1.1],
    zoom: 3.45,
    eye: 7.4,
    viewLabel: "Atrio",
    views: [view("Portada de Sucre", [115, 104], 6.4, [0.34, 1.28, 1.65], 5.6)],
    related: ["canonigos", "cordero", "sucre"],
    info: "Desde Luis Cordero, la puerta roja de El Sagrario se abre al atrio entre dos contrafuertes inclinados, debajo del campanario. La portada con rosetón mira a Mariscal Sucre.",
  },
  {
    id: "municipio",
    name: "Palacio Municipal",
    aliases: ["Municipio de Cuenca"],
    type: "Arquitectura moderna",
    point: [37, 121],
    camera: [93, 106, -205],
    zoom: 2.6,
    eye: 11,
    related: ["sucre", "benigno", "banecuador"],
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
    related: ["sucre", "cordero", "teatro"],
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
    related: ["hortensia", "jerves", "bolivar"],
    info: "En la esquina de Bolívar y Luis Cordero, la escalera y la rampa suben al soportal de la Gobernación. El balcón con su inscripción gira hacia la galería de celosías de Luis Cordero.",
  },
  {
    id: "casa",
    name: "Casa del Parque",
    aliases: ["Mansión Matilde"],
    type: "Arquitectura civil",
    point: [113, 22],
    camera: [-160, 100, -97],
    zoom: 2.9,
    eye: 6,
    related: ["cordero", "bolivar", "canonigos"],
    info: "La casa de la esquina de Bolívar y Luis Cordero se distingue por la fachada ocre, los arcos del portal y los balcones sobre la plaza.",
  },
  {
    id: "salon",
    name: "Salón del Pueblo",
    type: "Arquitectura civil",
    point: [-23.3, 115.1],
    camera: [-1.8, 2, -1.1],
    zoom: 3.75,
    eye: 5.65,
    related: ["convento", "carmen", "sucre"],
    info: "El soportal blanco y los miradores cerrados de madera dan a Mariscal Sucre. La casona perteneció al conjunto del Carmen y hoy alberga la sala Efraín Jara Idrovo.",
  },
  {
    id: "flores",
    name: "Plaza de las Flores",
    aliases: ["Plazoleta de las Flores"],
    type: "Espacio público",
    point: [-89.6, 122.6],
    camera: [-1.1, 1.52, -0.94],
    zoom: 3.9,
    eye: 4.5,
    viewLabel: "Desde Padre Aguirre",
    views: [
      view("Desde Sucre", [-88.5, 123.1], 4.2, [0.28, 2.18, -1.27], 4.45),
      { ...view("Puesto de ramos", [-80.05, 114.7], 1.2, [-1.45, 1.17, -0.66], 20), activity: "ramos" },
      { ...view("Agua de pítimas", [pitimaDoor.point[0] - 0.37, pitimaDoor.point[1]], 1.69, [-0.93, 0.6, -0.37], 30), activity: "pitimas", mobileZoom: 25 },
    ],
    related: ["carmen", "convento", "san-agustin"],
    info: "Los puestos de flores se agrupan a los lados del atrio. Entre la jardinera circular y los toldos queda libre el acceso al Santuario Mariano desde Mariscal Sucre.",
  },
  {
    id: "aguirre",
    name: "Padre Aguirre",
    type: "Calle",
    point: [-110, 62],
    camera: [-1.15, 1.48, 1.69],
    zoom: 1.94,
    eye: 5,
    viewLabel: "Cuadra",
    views: [
      view("Desde Bolívar", [-109, 23], 5, [-0.6, 1.85, -1.72], 4.1),
      view("Desde Sucre", [-107.9, 93], 7, [-0.35, 1.48, 1.83], 4.1),
    ],
    related: ["dos-chorreras", "santa-ana", "san-agustin"],
    info: "Entre Simón Bolívar y Mariscal Sucre, la calle bordea el Seminario San Luis, la entrada de Santa Ana y el ábside de la Catedral Nueva. En la esquina de Sucre, el Edificio San Agustín mira hacia la Plaza de las Flores.",
  },
];

const streets = [
  {
    id: "bolivar",
    name: "Simón Bolívar",
    type: "Calle",
    point: [42, 0.8],
    eye: 4,
    camera: [0.35, 1.65, 1.35],
    zoom: 2,
    viewLabel: "Frente al parque",
    views: [
      view("Hacia Padre Aguirre", [-57, -0.31], 4.8, [-0.72, 2, 1.38], 2.15),
      view("Hacia Luis Cordero", [99, 2], 6, [0.8, 1.55, 1.23], 3.35),
      view("Bajo los portales", [20.2, -6.5], 1.42, [-0.5, 0.65, 0.87], 15),
      view("Oficios junto al parque", [21.7, 5.85], 1.04, [1, 0.67, 0.17], 17),
      { ...view("Helados rumbo al parque", [-9.6, 0.8], 1.93, [0.64, 0.82, 0.77], 11), activity: "ice", mobileZoom: 8.3 },
      { ...view("Mostrador de paletas", [iceDoor.x - 0.23, iceDoor.z - 0.68], 1.42, [0.06, 0.36, 1], 32), activity: "ice", mobileZoom: 26, streetDistance: 7.5 },
    ],
    related: [
      "gobernacion",
      "montesinos",
      "sojos",
      "loza",
      "hortensia",
      "jerves",
    ],
    info: "El tramo modelado pasa por el costado norte del Parque Calderón. Entre Benigno Malo y Padre Aguirre, los portales del Seminario quedan frente a las casas Montesinos Arce, Sojos y de Loza.",
  },
  {
    id: "benigno",
    name: "Benigno Malo",
    type: "Calle",
    point: [9, 53],
    eye: 6,
    camera: [1.65, 0.97, 0.19],
    zoom: 2.65,
    viewLabel: "Entre Bolívar y Sucre",
    views: [
      view("Portales del Seminario", [-1, 24], 5, [1.65, 1.35, -0.5], 4.4),
      view("Atrio de la Catedral", [0.8, 82], 6, [1.65, 1.36, 0.37], 3.85),
      { ...view("Cruce con Sucre", [3.0, 103.0], 2.6, [1.03, 1.08, 0.64], 8.9), mobileZoom: 7.4, streetDistance: 24, activity: "cruce-sucre" },
      { ...view("Puestos junto a Santa Ana", benignoEspumillas.view, 1.62, [1.08, 0.49, 0.57], 23), streetDistance: 12, mobileZoom: 20, activity: "espumillas-portico" },
      { ...view("Pan de canasta en San Luis", [benignoStalls.bread.vendor[0], 35.55], 1.32, [1, 0.54, -0.055], 26), streetDistance: 10, mobileZoom: 21, activity: "benignoBread" },
      { ...view("Lustrabotas del soportal", shineStands[1].point, 1.47, [1, 0.41, 0.24], 16), streetDistance: 12, mobileZoom: 16, activity: "portal-shoes" },
      { ...view("Detalle del lustrado", shineStands[0].point, 1.26, [1, 0.3, 0.24], 32), streetDistance: 9.5, mobileZoom: 24, activity: "portal-shoes" },
      { ...view("Artesanos al atardecer", craftStands[1].point, 1.28, [1, 0.44, 0.24], 16), streetDistance: 12, mobileZoom: 17, activity: "portal-crafts" },
      { ...view("Paletas en el cruce", [0.6, 7.5], 1.18, [0.82, 1.81, 0.58], 17), activity: "ice", mobileZoom: 13 },
      {
        ...view("Espumillas", espumillaSite.view, 1.08, [0.52, 1.49, 1.37], 23),
        activity: "espumillas",
      },
    ],
    related: ["seminario", "santa-ana", "nueva", "parque", "municipio"],
    info: "La acera occidental pasa por los soportales del Seminario, el acceso a Santa Ana y los pórticos de la Catedral. En la maqueta, los betuneros atienden de 08:00 a 18:00 y los artesanos llegan al atardecer. La hora se ajusta en Ambiente.",
  },
  {
    id: "sucre",
    name: "Mariscal Sucre",
    type: "Calle",
    point: [50, 110.4],
    eye: 5,
    camera: [0.39, 1.82, -1.28],
    zoom: 2.1,
    viewLabel: "Parque y Municipio",
    views: [
      view("Hacia Plaza de las Flores", [-52, 106], 5.8, [0.62, 2, 1.44], 2.45),
      view("Hacia el Teatro Sucre", [132, 112], 5.7, [-0.24, 1.8, -1.34], 3.4),
    ],
    related: ["municipio", "salon", "flores", "corte", "vinueza", "teatro"],
    info: "El tramo de la maqueta une Plaza de las Flores, el frente sur del Parque Calderón y el entorno de El Sagrario con la Corte y el acceso al Teatro Sucre.",
  },
  {
    id: "cordero",
    name: "Luis Cordero",
    aliases: ["Presidente Luis Cordero"],
    type: "Calle",
    point: [99, 55],
    eye: 5,
    camera: [-1.48, 1.85, 0.89],
    zoom: 2.2,
    viewLabel: "Frente al parque",
    views: [
      view("Esquina con Bolívar", [97.7, 5], 5.25, [-1.64, 1.57, 0.64], 3.85),
      view(
        "Atrio y esquina con Sucre",
        [101, 98],
        5.6,
        [-1.55, 1.75, 0.55],
        3.8,
      ),
      {
        ...view("Parada del bus turístico", [102.7, 84.75], 1.83, [0.42, 2.0, -0.58], 15),
        activity: "bus",
      },
    ],
    related: ["casa", "canonigos", "vieja", "gobernacion", "banecuador"],
    info: "Al este del Parque Calderón se pasa del soportal de la Casa del Parque a la galería de los Canónigos y al atrio de El Sagrario.",
  },
  {
    id: "santa-ana",
    name: "Calle Santa Ana",
    aliases: ["Pasaje Santa Ana"],
    type: "Pasaje peatonal",
    point: [-47, 48.9],
    eye: 1.8,
    camera: [0.3, 2.8, -0.46],
    zoom: 1.95,
    viewLabel: "Pasaje completo",
    views: [
      { ...view("Entrada de Benigno Malo", [-8.45, 48.65], 2.35, [1.6, 0.67, 0.09], 13),
        streetView: { from: [-1.95, 48.55, 1.91], to: [-26.5, 48.78, 2.84] } },
      { ...view(
        "Entrada de Padre Aguirre",
        [-104.8, 50.7],
        2.9,
        [-1.58, 2.55, -0.53],
        7.7,
      ), streetView: { from: [-105.37, 50.65, 1.93], to: [-71, 48.28, 3.0] } },
      { ...view("Galería florida", [-75, 48.6], 4.0, [-1.6, 0.75, -0.61], 8.9),
        streetView: { from: [-90.55, 50.83, 2.05], to: [-67, 49.3, 4.25], fov: 48 } },
      { ...view("Santa Ana y María", [santaAnaRelief.x, 50.8], 4.3, [-1.2, 0.85, -1.6], 13),
        streetView: { from: [-85.27, 47.03, 2.2],
          to: [santaAnaRelief.x, passageWall(santaAnaRelief.x) - 0.33, santaAnaRelief.base + 0.54], fov: 39 } },
      { ...view("Acceso al mirador", [terraceEntry.x, 49.5], 2.05, [1.16, 0.66, -1.07], 17),
        streetView: { from: [-10.5, 47.65, 1.97], to: [terraceEntry.x, passageWall(terraceEntry.x), 1.65], fov: 44 } },
    ],
    related: ["seminario", "nueva", "benigno", "aguirre"],
    info: "El pasaje comunica Benigno Malo con Padre Aguirre. Frente a la galería florida del Seminario, el muro de la Catedral sostiene la escultura de Santa Ana y María, del maestro César Sinchi. Por esta calle se accede a la terraza de la Catedral.",
  },
];

const buildings = [
  {
    id: "carmen",
    name: "Santuario del Carmen de la Asunción",
    aliases: ["Iglesia del Carmen"],
    type: "Arquitectura religiosa",
    point: [carmenFront.x, carmenFront.z],
    eye: 8.35,
    camera: [-0.50, 0.91, -1.22],
    zoom: 7.35,
    viewLabel: "Portada",
    views: [
      view("Costado de Padre Aguirre", [-98.4, 144], 7.7, [-1.42, 1.32, -0.57], 4.6),
      view("Cubierta y convento", [-76.4, 146.2], 6.4, [0.55, 2.1, 0.95], 4.1),
    ],
    related: ["flores", "convento", "sucre"],
    info: "La portada de piedra con columnas salomónicas se abre bajo dos campanarios. La nave de teja se extiende junto a Padre Aguirre hasta el fondo del conjunto.",
  },
  {
    id: "convento",
    name: "Convento del Carmen",
    type: "Arquitectura religiosa",
    point: [-55.3, 111.5],
    eye: 4.8,
    camera: [0.65, 2.55, -0.88],
    zoom: 5,
    related: ["carmen", "salon", "flores"],
    info: "Los muros encalados con ventanas enrejadas y cubiertas de teja acompañan Mariscal Sucre y el borde oriental de Plaza de las Flores.",
  },
  {
    id: "canonigos",
    name: "Casa de los Canónigos",
    type: "Arquitectura civil",
    point: [105.3, 47],
    eye: 5.3,
    camera: [-1.72, 1.2, -0.38],
    zoom: 6.5,
    related: ["cordero", "vieja", "casa"],
    info: "La galería blanca con bases de piedra, marcos azul grisáceo y balcón forma parte del conjunto patrimonial de El Sagrario.",
  },
  {
    id: "vinueza",
    name: "Antigua Casa Vinueza",
    type: "Arquitectura civil",
    point: [148.8, 105.5],
    eye: 7.7,
    camera: [0.15, 1.15, 1.48],
    zoom: 6.1,
    related: ["sucre", "teatro", "vieja"],
    info: "La fachada de varios niveles y el acceso en chaflán distinguen la casa proyectada por Román Viver. Su frente mira a Mariscal Sucre.",
  },
  {
    id: "teatro",
    name: "Teatro Sucre",
    type: "Equipamiento cultural",
    point: [165, 117.6],
    eye: 4.8,
    camera: [0.16, 1.75, -1.08],
    zoom: 7,
    related: ["sucre", "vinueza", "corte"],
    info: "La maqueta muestra el acceso sobre Mariscal Sucre entre Luis Cordero y Antonio Borrero. El zócalo de ladrillo contrasta con el cuerpo superior retirado.",
  },
  {
    id: "montesinos",
    name: "Casa Montesinos Arce",
    aliases: ["Casa Arce"],
    type: "Arquitectura civil",
    point: [-16.45, -6.5],
    eye: 7.7,
    camera: [1.22, 1.14, 1.36],
    zoom: 6.15,
    related: ["bolivar", "sojos", "loza"],
    info: "El torreón de la antigua casa del médico Manuel Arce Torres marca la esquina de Bolívar y Benigno Malo. Balcones y cornisas giran con la fachada.",
  },
  {
    id: "sojos",
    name: "Casa Sojos",
    aliases: ["Klinkitch Sojos", "Botica Sojos"],
    type: "Arquitectura civil",
    point: [-33.8, -6.7],
    eye: 6.5,
    camera: [0.06, 1.56, 1.64],
    zoom: 6.6,
    related: ["bolivar", "montesinos", "loza"],
    info: "La casa de Benjamín Sojos, vinculada a su antigua botica, se reconoce por su fachada ornamentada y el balcón sobre Simón Bolívar.",
  },
  {
    id: "loza",
    name: "Casa de la Loza",
    aliases: ["Casa de Loza", "Méndez Calderón"],
    type: "Arquitectura civil",
    point: [-64.5, -6.98],
    eye: 6.5,
    camera: [0.24, 1.52, 1.65],
    zoom: 6.7,
    related: ["bolivar", "sojos", "montesinos"],
    info: "Los azulejos amarillos y verdes y los arcos apuntados distinguen la antigua casa de Federico Malo Andrade en Simón Bolívar.",
  },
  {
    id: "jerves",
    name: "Casa Jerves Calero",
    type: "Arquitectura civil",
    point: [43.4, -4.2],
    eye: 8.25,
    camera: [0.32, 1.4, 1.55],
    zoom: 6,
    related: ["bolivar", "hortensia", "gobernacion"],
    info: "El frente de ladrillo con balcón y vanos en serie se levanta sobre el soportal de Simón Bolívar, frente al Parque Calderón.",
  },
  {
    id: "hortensia",
    name: "Pasaje Hortensia Mata",
    aliases: ["Casa Ordóñez Jerves"],
    type: "Arquitectura civil",
    point: [68.5, -5.3],
    eye: 7.3,
    camera: [0.27, 1.42, 1.6],
    zoom: 6.55,
    related: ["bolivar", "gobernacion", "jerves"],
    info: "El pasaje ocupa la antigua casa Ordóñez Jerves. Su arco de acceso abre un paso profundo detrás del soportal de Bolívar.",
  },
  {
    id: "dos-chorreras",
    name: "Anexo de Dos Chorreras",
    aliases: ["Chocolatería Dos Chorreras"],
    type: "Arquitectura comercial",
    point: [-106.8, 11.55],
    eye: 4.8,
    camera: [-1.56, 1.55, -1.12],
    zoom: 6,
    related: ["aguirre", "bolivar", "seminario"],
    info: "En la esquina del Seminario, la planta alta con ventanales sobresale sobre el comercio de madera y las jardineras. La referencia muestra el local de Dos Chorreras en 2022.",
  },
  {
    id: "san-agustin",
    name: "Edificio San Agustín",
    aliases: ["Flore", "Antigua Casa Neira"],
    type: "Arquitectura civil",
    point: [-114.55, 97.25],
    eye: 8.2,
    camera: [1.02, 1.32, 1.27],
    zoom: 5.6,
    related: ["aguirre", "sucre", "flores"],
    info: "La antigua casa Neira tiene una esquina ochavada entre Padre Aguirre y Sucre. Sus bandas claras enmarcan el ladrillo y el balcón de piedra se prolonga por ambos frentes.",
  },
  {
    id: "banecuador",
    name: "BanEcuador",
    type: "Arquitectura civil",
    point: [83.3, 119.9],
    eye: 6.2,
    camera: [0.45, 1.34, -1.59],
    zoom: 5.7,
    related: ["municipio", "sucre", "cordero"],
    info: "El edificio de la esquina de Sucre y Luis Cordero remata el frente al sur del parque, próximo al Palacio Municipal.",
  },
];

const parkFeatures = [
  {
    id: "abdon",
    name: "Monumento a Abdón Calderón",
    type: "Monumento",
    point: parkCenter,
    eye: 5.55,
    camera: [0.48, 2.2, 1.35],
    zoom: 11.6,
    related: ["parque", "glorieta", "pileta"],
    info: "En el encuentro de los senderos del parque, una figura arrodillada sostiene la bandera sobre el pedestal. La rodea la hilera de araucarias.",
  },
  {
    id: "glorieta",
    name: "Glorieta del Parque Calderón",
    type: "Espacio público",
    point: [48, 12.05],
    eye: 3.5,
    camera: [0.3, 1.65, -0.95],
    zoom: 10.9,
    related: ["parque", "bolivar", "abdon"],
    info: "Junto a Simón Bolívar, la plazoleta y las gradas llevan a la glorieta de cubierta escalonada.",
  },
  {
    id: "pileta",
    name: "Pileta del Parque Calderón",
    type: "Espacio público",
    point: fountainCenter,
    eye: 1.1,
    camera: [0.76, 1.45, -0.76],
    zoom: 12,
    related: ["parque", "glorieta", "abdon"],
    info: "La pileta octogonal ocupa el jardín próximo a la esquina de Simón Bolívar y Luis Cordero. Los caminos secundarios bordean su plataforma.",
  },
];

export const categories = [
  ["calles", "Calles"],
  ["edificios", "Edificios"],
  ["espacios", "Espacios"],
];
const categoryOf = ({ type }) => {
  if (["Calle", "Pasaje peatonal"].includes(type)) return "calles";
  if (["Espacio público", "Monumento"].includes(type)) return "espacios";
  return "edificios";
};
export const places = [
  ...existing,
  ...streets,
  ...buildings,
  ...parkFeatures,
].map((place) => ({ ...place, category: categoryOf(place) }));
export const placesById = new Map(places.map((place) => [place.id, place]));

const searchable = (value) =>
  value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
export function filterPlaces(query, category = "todas") {
  const terms = searchable(query).trim().split(/\s+/);
  return places.filter((place) => {
    if (category !== "todas" && place.category !== category) return false;
    const label = searchable(
      [place.name, place.type, ...(place.aliases ?? [])].join(" "),
    );
    return terms.every((term) => label.includes(term));
  });
}

export function closestView(place, point) {
  let nearest = 0,
    distance = Infinity;
  [place, ...(place.views ?? [])].forEach(({ point: [x, z], activity }, index) => {
    if (activity) return;
    const d = Math.hypot(x - point[0], z - point[1]);
    if (d < distance) {
      nearest = index;
      distance = d;
    }
  });
  return nearest;
}

export function streetPicker(ways, { carriageways, walks }) {
  const streetIds = new Map(
    places
      .filter(({ category }) => category === "calles")
      .map(({ name, id }) => [name, id]),
  );
  const labels = new Map(ways.map(({ id, t }) => [id, streetIds.get(t.name)]));
  const faces = [...carriageways, ...walks].filter(({ wayId }) =>
    labels.get(wayId),
  );
  return ([x, z]) => {
    const face = faces.find(({ points }) => {
      let inside = false;
      for (const [i, [a, b]] of points.entries()) {
        const [c, d] = points[(i + 1) % points.length];
        if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b))
          inside = !inside;
      }
      return inside;
    });
    return labels.get(face?.wayId);
  };
}
