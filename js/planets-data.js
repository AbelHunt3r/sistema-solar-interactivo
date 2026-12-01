/* ============================================================
   planets-data.js
   Parámetros físicos (relativos, no a escala real) del Sol y los
   ocho planetas: radio visual, distancia orbital visual, periodo
   orbital relativo (en "años terrestres"), periodo de rotación
   relativo (en "días terrestres", negativo = rotación retrógrada),
   inclinación axial y paleta de color para la textura procedural.

   Las distancias y radios están comprimidos artísticamente (no son
   proporcionales a la realidad) para que los ocho planetas sean
   visibles simultáneamente en una sola escena; en cambio, las
   RELACIONES de velocidad orbital/rotación sí respetan las
   proporciones astronómicas reales, documentadas en las
   referencias bibliográficas del proyecto.
   ============================================================ */

const PLANETS_DATA = [
  {
    name: "Mercurio",
    radius: 0.34,
    orbitRadius: 6.0,
    orbitalPeriodYears: 0.241,
    rotationPeriodDays: 58.6,
    axialTilt: 0.03,
    colors: [[90, 80, 75], [140, 120, 110], [190, 175, 160], [215, 205, 195]],
    craters: true,
  },
  {
    name: "Venus",
    radius: 0.52,
    orbitRadius: 8.2,
    orbitalPeriodYears: 0.615,
    rotationPeriodDays: -243,
    axialTilt: 3.1,
    colors: [[120, 90, 40], [190, 150, 80], [230, 195, 120], [245, 225, 170]],
    craters: false,
    clouds: true,
  },
  {
    name: "Tierra",
    radius: 0.55,
    orbitRadius: 10.6,
    orbitalPeriodYears: 1.0,
    rotationPeriodDays: 1.0,
    axialTilt: 0.41,
    colors: [[15, 40, 90], [20, 80, 150], [40, 120, 70], [90, 150, 80], [225, 225, 215]],
    craters: false,
    clouds: true,
  },
  {
    name: "Marte",
    radius: 0.42,
    orbitRadius: 13.2,
    orbitalPeriodYears: 1.881,
    rotationPeriodDays: 1.03,
    axialTilt: 0.44,
    colors: [[90, 35, 20], [150, 65, 35], [190, 100, 60], [225, 155, 110]],
    craters: true,
  },
  {
    name: "Júpiter",
    radius: 1.65,
    orbitRadius: 18.0,
    orbitalPeriodYears: 11.86,
    rotationPeriodDays: 0.414,
    axialTilt: 0.05,
    colors: [[120, 85, 55], [180, 140, 100], [215, 185, 150], [235, 215, 190]],
    bands: true,
  },
  {
    name: "Saturno",
    radius: 1.42,
    orbitRadius: 23.0,
    orbitalPeriodYears: 29.46,
    rotationPeriodDays: 0.444,
    axialTilt: 0.47,
    colors: [[150, 130, 90], [195, 175, 135], [225, 210, 175], [240, 230, 205]],
    bands: true,
    hasRing: true,
  },
  {
    name: "Urano",
    radius: 1.0,
    orbitRadius: 27.0,
    orbitalPeriodYears: 84.0,
    rotationPeriodDays: -0.718,
    axialTilt: 1.71, // ~98° (inclinación extrema, característica real de Urano)
    colors: [[60, 130, 150], [90, 170, 190], [140, 205, 215], [190, 230, 230]],
  },
  {
    name: "Neptuno",
    radius: 0.97,
    orbitRadius: 30.0,
    orbitalPeriodYears: 164.8,
    rotationPeriodDays: 0.671,
    axialTilt: 0.49,
    colors: [[30, 50, 140], [45, 80, 180], [70, 120, 210], [120, 160, 230]],
  },
];

const SUN_DATA = {
  radius: 3.4,
  rotationPeriodDays: 27,
};
