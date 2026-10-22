// =====================================================================
// Fiches des astres : données affichées dans le HUD et réglages de la
// scène 3D (textures progressives, éclairage, rotation).
// Sources : NASA Planetary Fact Sheets, ESA, IAU.
// =====================================================================

const L = (type, color, position, intensity) => ({ type, color, position, intensity });
const CYAN = "#00d0e3";
const WHITE = "#ffffff";

const LIGHTS = {
  rocky: [
    L("dir", WHITE, [180, -8, -10], 1),
    L("dir", WHITE, [-5, 5, 5], 1.2),
    L("dir", WHITE, [5, 7, 1], 0.5),
    L("point", CYAN, [5, 7, 1], 2),
    L("point", CYAN, [0, 5, 10], 4),
    L("dir", WHITE, [-10, -5, -10], 1),
    L("dir", WHITE, [-180, 180, 180], 1),
    L("point", WHITE, [-2, 5, 5], 10),
    L("point", WHITE, [-5, 5, 5], 5),
  ],
  bright: [
    L("dir", WHITE, [180, -8, -10], 1.5),
    L("dir", WHITE, [-5, 5, 5], 2),
    L("dir", WHITE, [5, 7, 1], 3),
    L("point", CYAN, [5, 7, 1], 2),
    L("point", CYAN, [0, 5, 10], 4),
    L("dir", WHITE, [-10, -5, -10], 2),
    L("point", WHITE, [-2, 5, 5], 10),
    L("point", WHITE, [-5, 5, 5], 5),
  ],
  giant: [
    L("dir", WHITE, [180, -8, -10], 2),
    L("dir", WHITE, [-10, -10, -10], 2),
    L("dir", WHITE, [5, 7, 1], 2),
    L("point", CYAN, [5, 7, 1], 2),
    L("point", CYAN, [0, 5, 10], 2),
    L("dir", WHITE, [-10, -5, -10], 1),
    L("dir", WHITE, [-180, 180, 180], 2),
    L("point", WHITE, [-2, 5, 5], 20),
    L("point", WHITE, [-5, 50, 5], 20),
    L("point", WHITE, [-20, 0, 0], 20),
  ],
  saturn: [
    L("dir", WHITE, [180, -8, -10], 2),
    L("dir", WHITE, [-5, 5, 5], 0.5),
    L("dir", WHITE, [5, 7, 1], 1),
    L("point", CYAN, [5, 7, 1], 2),
    L("point", CYAN, [0, 5, 10], 2),
    L("dir", WHITE, [-10, -5, -10], 1),
    L("point", WHITE, [-2, 5, 5], 10),
    L("point", WHITE, [-5, 5, 5], 10),
  ],
  sun: [
    L("dir", "#fdbd4f", [180, -8, -10], 1.5),
    L("dir", "#fdbd4f", [-5, 5, 5], 2),
    L("dir", WHITE, [5, 7, 1], 3),
    L("point", "#fdbd4f", [5, 7, 1], 2),
    L("point", "#fdbd4f", [0, 5, 10], 4),
    L("dir", WHITE, [-10, -5, -10], 2),
    L("point", "#fdbd4f", [-2, 5, 5], 10),
    L("point", "#fdbd4f", [-5, 5, 5], 5),
  ],
};

export const EARTH_LIGHTS = (day) => {
  const i = day ? 4 : 6;
  return [
    L("dir", WHITE, [180, -8, -10], i),
    L("dir", WHITE, [-5, 5, 5], i),
    L("dir", WHITE, [5, 7, 1], 0.5),
    L("point", CYAN, [5, 7, 1], i),
    L("point", CYAN, [0, 5, 10], i),
    L("dir", WHITE, [-10, -5, -10], 1),
    L("dir", WHITE, [-180, 180, 180], 5),
    L("point", CYAN, [1, 5, 5], 30),
    L("point", CYAN, [180, 180, 5], 10),
  ];
};

export const PLANETS = [
  {
    id: "sun",
    route: "/sun",
    name: "Le Soleil",
    category: "Étoile",
    icon: "sunIcon.png",
    accent: "#ffb347",
    tagline: "Une naine jaune de 4,6 milliards d'années, cœur de notre Système solaire.",
    stats: [
      { label: "Diamètre", value: 1392700, unit: "km" },
      { label: "Masse", value: 333000, unit: "× Terre" },
      { label: "Température de surface", value: 5500, unit: "°C" },
      { label: "Température du cœur", value: 15, unit: "millions °C" },
      { label: "Distance à la Terre", value: 149.6, unit: "millions km", decimals: 1 },
      { label: "Rotation (équateur)", value: 25, unit: "jours" },
    ],
    gravity: 274,
    description:
      "Le Soleil est une étoile : une gigantesque boule de gaz (surtout de l'hydrogène et de l'hélium) dont le cœur fusionne 600 millions de tonnes d'hydrogène par seconde. Cette fusion nucléaire produit la lumière et la chaleur qui rendent la vie possible sur Terre.",
    facts: [
      "Sa lumière met environ 8 minutes et 20 secondes pour nous parvenir.",
      "Il contient 99,86 % de la masse de tout le Système solaire.",
      "On pourrait y loger environ 1,3 million de Terres.",
      "Ne jamais l'observer directement, même avec des lunettes de soleil !",
    ],
    scene: { radius: 3.7, map: "sun", bump: "sun-bump", bumpScale: 1.5, lights: LIGHTS.sun, spin: 0.0005, bloom: { threshold: 0.1, smoothing: 0.4, intensity: 1.5 }, flares: true },
  },
  {
    id: "mercury",
    route: "/mercury",
    name: "Mercure",
    category: "Planète tellurique",
    icon: "mercureIcon.png",
    accent: "#b0a99f",
    tagline: "La plus petite planète, et la plus proche du Soleil.",
    stats: [
      { label: "Diamètre", value: 4879, unit: "km" },
      { label: "Distance au Soleil", value: 57.9, unit: "millions km", decimals: 1 },
      { label: "Année", value: 88, unit: "jours" },
      { label: "Jour solaire", value: 176, unit: "jours terrestres" },
      { label: "Température", text: "−173 à 427 °C" },
      { label: "Lunes", value: 0, unit: "" },
    ],
    gravity: 3.7,
    description:
      "Sans véritable atmosphère pour retenir la chaleur, Mercure passe d'un four brûlant le jour à un congélateur la nuit. Sa surface criblée de cratères ressemble à celle de la Lune. Les sondes Mariner 10, MESSENGER puis BepiColombo (ESA/JAXA) l'ont cartographiée.",
    facts: [
      "Une journée sur Mercure (du lever au lever du Soleil) dure plus longtemps que son année !",
      "Malgré sa proximité au Soleil, de la glace d'eau existe au fond de cratères toujours à l'ombre.",
      "Son noyau de fer occupe environ 85 % de son rayon.",
    ],
    toggle: {
      label: "Couleurs amplifiées NASA",
      description:
        "La NASA a cartographié Mercure en « fausses couleurs » pour distinguer les cratères récents (en bleu) des bassins d'impact plus anciens (en orange).",
      map: "mercury-enhanced",
    },
    scene: { radius: 4, map: "mercury", bump: "mercury-bump", bumpScale: 0.5, lights: LIGHTS.bright, spin: 0.001 },
  },
  {
    id: "venus",
    route: "/venus",
    name: "Vénus",
    category: "Planète tellurique",
    icon: "venusIcon.png",
    accent: "#e8c07d",
    tagline: "La planète la plus chaude, sous un épais manteau de nuages.",
    stats: [
      { label: "Diamètre", value: 12104, unit: "km" },
      { label: "Distance au Soleil", value: 108.2, unit: "millions km", decimals: 1 },
      { label: "Année", value: 225, unit: "jours" },
      { label: "Rotation", value: 243, unit: "jours (à l'envers)" },
      { label: "Température moyenne", value: 465, unit: "°C" },
      { label: "Pression au sol", value: 92, unit: "× Terre" },
    ],
    gravity: 8.87,
    description:
      "Vénus a presque la taille de la Terre, mais son atmosphère de dioxyde de carbone provoque un effet de serre extrême : il y fait plus chaud que sur Mercure. Ses nuages d'acide sulfurique réfléchissent tant la lumière qu'elle est l'astre le plus brillant du ciel après la Lune.",
    facts: [
      "Elle tourne sur elle-même dans le sens inverse des autres planètes : le Soleil s'y lève à l'ouest.",
      "On l'appelle « l'étoile du berger », mais c'est une planète.",
      "La sonde soviétique Venera 7 a été la première à se poser sur une autre planète (1970).",
    ],
    slider: { label: "Atmosphère", min: 0, max: 1, step: 0.1, initial: 1 },
    scene: { radius: 4, map: "venus", bump: "venus-bump", bumpScale: 0.4, overlay: "venus-atmosphere", overlayScale: 1.03, lights: LIGHTS.bright, spin: -0.0005, overlaySpin: -0.0007 },
  },
  {
    id: "earth",
    route: "/earth",
    name: "La Terre",
    category: "Planète tellurique",
    icon: "terreIcon.png",
    accent: "#4fc3f7",
    tagline: "La seule planète connue à abriter la vie.",
    stats: [
      { label: "Diamètre", value: 12742, unit: "km" },
      { label: "Distance au Soleil", value: 149.6, unit: "millions km", decimals: 1 },
      { label: "Année", value: 365.26, unit: "jours", decimals: 2 },
      { label: "Rotation", text: "23 h 56 min" },
      { label: "Température", text: "−89 à 57 °C" },
      { label: "Lune", value: 1, unit: "" },
    ],
    gravity: 9.81,
    description:
      "La Terre est la troisième planète du Système solaire. Son eau liquide, son atmosphère riche en diazote et en dioxygène et son champ magnétique, qui nous protège du vent solaire, en font un monde unique. La texture affichée suit ton heure : carte de jour ou carte des lumières nocturnes.",
    facts: [
      "71 % de sa surface est recouverte d'océans.",
      "Elle tourne autour du Soleil à environ 107 000 km/h.",
      "Son atmosphère protège la surface de la plupart des météoroïdes, qui s'y consument.",
    ],
    dayNight: true,
    scene: { radius: 4, map: "earth-day", nightMap: "earth-night", bump: "earth-specular", bumpScale: 0.1, overlay: "earth-clouds", overlayScale: 1.03, spin: 0.0005, overlaySpin: 0.0007, bloom: { threshold: 0.7, smoothing: 0.9, intensity: 1.5 } },
  },
  {
    id: "moon",
    route: "/moon",
    name: "La Lune",
    category: "Satellite naturel",
    icon: "luneIcon.png",
    accent: "#cfd8dc",
    tagline: "Notre compagne de toujours, à 384 400 km.",
    stats: [
      { label: "Diamètre", value: 3474, unit: "km" },
      { label: "Distance à la Terre", value: 384400, unit: "km" },
      { label: "Révolution", value: 27.3, unit: "jours", decimals: 1 },
      { label: "Pesanteur", text: "1/6 de la Terre" },
      { label: "Température", text: "−173 à 127 °C" },
      { label: "Humains sur le sol", value: 12, unit: "astronautes" },
    ],
    gravity: 1.62,
    description:
      "La Lune met autant de temps à tourner sur elle-même qu'autour de la Terre : elle nous montre donc toujours la même face. Ses mers sombres sont d'anciennes coulées de lave, ses zones claires des terrains très anciens couverts de cratères.",
    facts: [
      "Elle s'éloigne de la Terre d'environ 3,8 cm par an.",
      "Elle provoque l'essentiel des marées océaniques.",
      "Neil Armstrong y a posé le pied le 21 juillet 1969 (heure française).",
    ],
    moonPhases: true,
    scene: { radius: 4, map: "moon", bump: "moon-bump", bumpScale: 0.01, lights: LIGHTS.rocky, spin: 0.001 },
  },
  {
    id: "mars",
    route: "/mars",
    name: "Mars",
    category: "Planète tellurique",
    icon: "marsIcon.png",
    accent: "#ff7043",
    tagline: "La planète rouge, prochaine destination des explorateurs.",
    stats: [
      { label: "Diamètre", value: 6779, unit: "km" },
      { label: "Distance au Soleil", value: 227.9, unit: "millions km", decimals: 1 },
      { label: "Année", value: 687, unit: "jours" },
      { label: "Jour (sol)", text: "24 h 37 min" },
      { label: "Température", text: "−125 à 20 °C" },
      { label: "Lunes", value: 2, unit: "(Phobos, Deimos)" },
    ],
    gravity: 3.71,
    description:
      "Mars doit sa couleur à l'oxyde de fer de sa poussière. Elle abrite Olympus Mons, le plus grand volcan du Système solaire, et Valles Marineris, un canyon de 4 000 km. Des vallées asséchées prouvent que de l'eau liquide y a coulé : les rovers Curiosity et Perseverance y cherchent des traces de vie ancienne.",
    facts: [
      "Olympus Mons s'élève à environ 22 km : 2,5 fois l'Everest.",
      "Les tempêtes de poussière peuvent recouvrir la planète entière.",
      "L'hélicoptère Ingenuity a réalisé le premier vol motorisé sur une autre planète (2021).",
    ],
    scene: { radius: 4, map: "mars", bump: "mars-bump", bumpScale: 0.65, lights: LIGHTS.rocky, spin: 0.001 },
  },
  {
    id: "jupiter",
    route: "/jupiter",
    name: "Jupiter",
    category: "Géante gazeuse",
    icon: "jupiterIcon.png",
    accent: "#d7a26a",
    tagline: "La géante du Système solaire et sa Grande Tache rouge.",
    stats: [
      { label: "Diamètre", value: 139820, unit: "km" },
      { label: "Masse", value: 318, unit: "× Terre" },
      { label: "Distance au Soleil", value: 778.5, unit: "millions km", decimals: 1 },
      { label: "Année", value: 11.9, unit: "ans", decimals: 1 },
      { label: "Jour", text: "9 h 56 min" },
      { label: "Lunes", text: "plus de 90" },
    ],
    gravity: 24.79,
    description:
      "Jupiter est si grande que toutes les autres planètes tiendraient à l'intérieur. Cette boule d'hydrogène et d'hélium, sans surface solide, tourne si vite qu'elle est aplatie aux pôles. La Grande Tache rouge est un anticyclone plus large que la Terre, observé depuis plus de 150 ans.",
    facts: [
      "Ses quatre plus grandes lunes (Io, Europe, Ganymède, Callisto) ont été découvertes par Galilée en 1610.",
      "Europe cache probablement un océan d'eau liquide sous sa glace : la sonde JUICE (ESA) va l'étudier.",
      "Sa gravité dévie de nombreux astéroïdes et comètes.",
    ],
    scene: { radius: 4, map: "jupiter", bump: "jupiter-bump", bumpScale: 0.1, lights: LIGHTS.giant, spin: 0.001 },
  },
  {
    id: "saturn",
    route: "/saturn",
    name: "Saturne",
    category: "Géante gazeuse",
    icon: "saturnIcon.png",
    accent: "#e9d8a6",
    tagline: "Le joyau aux anneaux du Système solaire.",
    stats: [
      { label: "Diamètre", value: 116460, unit: "km" },
      { label: "Masse", value: 95, unit: "× Terre" },
      { label: "Distance au Soleil", value: 1434, unit: "millions km" },
      { label: "Année", value: 29.5, unit: "ans", decimals: 1 },
      { label: "Température", text: "−189 à −139 °C" },
      { label: "Lunes", text: "plus de 270" },
    ],
    gravity: 10.44,
    description:
      "Les anneaux de Saturne sont faits de milliards de morceaux de glace et de roche, du grain de poussière au bloc de la taille d'une maison. Ils s'étendent sur 280 000 km mais ne font souvent que 10 à 100 m d'épaisseur. La sonde Cassini les a étudiés de 2004 à 2017.",
    facts: [
      "Saturne est moins dense que l'eau : elle flotterait dans une baignoire géante !",
      "Sa lune Titan possède une atmosphère épaisse et des lacs de méthane liquide.",
      "Des geysers d'eau jaillissent de sa lune Encelade.",
    ],
    scene: { radius: 2.5, map: "saturn", overlay: "saturn-clouds", overlayScale: 1.004, overlayOpacity: 0.9, lights: LIGHTS.saturn, spin: 0.0005, overlaySpin: 0.0007, rings: true, cameraZ: 12.5 },
  },
  {
    id: "uranus",
    route: "/uranus",
    name: "Uranus",
    category: "Géante de glaces",
    icon: "uranusIcon.png",
    accent: "#81d4fa",
    tagline: "La planète couchée sur le côté.",
    stats: [
      { label: "Diamètre", value: 50724, unit: "km" },
      { label: "Masse", value: 14.5, unit: "× Terre", decimals: 1 },
      { label: "Distance au Soleil", value: 2871, unit: "millions km" },
      { label: "Année", value: 84, unit: "ans" },
      { label: "Inclinaison de l'axe", value: 98, unit: "°" },
      { label: "Température minimale", value: -224, unit: "°C" },
    ],
    gravity: 8.69,
    description:
      "Uranus roule presque sur son orbite : son axe est incliné de 98°, sans doute à cause d'une collision géante. Le méthane de son atmosphère absorbe la lumière rouge et lui donne sa couleur bleu-vert. Seule la sonde Voyager 2 l'a survolée, en 1986.",
    facts: [
      "Chaque pôle connaît 42 ans de jour puis 42 ans de nuit.",
      "Elle a été découverte au télescope par William Herschel en 1781.",
      "Elle possède aussi des anneaux, sombres et fins.",
    ],
    scene: { radius: 4, map: "uranus", bump: "uranus-bump", bumpScale: 0.7, lights: LIGHTS.giant, spin: 0.001, tilt: 98, spinAxis: "x" },
  },
  {
    id: "neptune",
    route: "/neptune",
    name: "Neptune",
    category: "Géante de glaces",
    icon: "neptuneIcon.png",
    accent: "#5c6bc0",
    tagline: "La planète des vents les plus violents.",
    stats: [
      { label: "Diamètre", value: 49244, unit: "km" },
      { label: "Masse", value: 17.1, unit: "× Terre", decimals: 1 },
      { label: "Distance au Soleil", value: 4495, unit: "millions km" },
      { label: "Année", value: 165, unit: "ans" },
      { label: "Vents", value: 2100, unit: "km/h" },
      { label: "Lunes", value: 16, unit: "" },
    ],
    gravity: 11.15,
    description:
      "Neptune est la planète la plus éloignée du Soleil. Elle a été trouvée par le calcul avant d'être vue : en 1846, le Français Urbain Le Verrier a prédit sa position à partir des perturbations de l'orbite d'Uranus. Ses vents dépassent 2 000 km/h.",
    facts: [
      "Depuis sa découverte en 1846, elle n'a bouclé qu'une seule orbite (en 2011).",
      "Sa grande lune Triton tourne « à l'envers » : sans doute un objet capturé.",
      "La lumière du Soleil met plus de 4 heures pour l'atteindre.",
    ],
    scene: { radius: 4, map: "neptune", bump: "neptune-bump", bumpScale: 0.6, lights: LIGHTS.giant, spin: 0.001 },
  },
];

export const PLANET_BY_ID = new Map(PLANETS.map((p) => [p.id, p]));

export const MENU = [
  { label: "Les étoiles", items: ["sun"] },
  { label: "Les planètes", items: ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"] },
  { label: "Les satellites naturels", items: ["moon"] },
];
