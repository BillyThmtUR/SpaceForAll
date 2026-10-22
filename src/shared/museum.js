// =====================================================================
// Musée de l'espace : ailes (par institution) et objets exposés.
//
// Les fusées sont des maquettes au 1/10 (toutes à la même échelle, pour
// comparer leurs tailles). Les satellites et sondes sont réduits à une
// échelle propre à chaque objet ; les combinaisons sont à taille réelle.
// Les dimensions des modèles (`model`) sont en mètres réels.
// Sources : NASA, ESA, Roscosmos, CNSA, ISRO.
// =====================================================================

export const ROCKET_SCALE = 0.1;

export const WINGS = [
  {
    id: 'nasa',
    name: 'NASA',
    full: "National Aeronautics and Space Administration",
    country: 'États-Unis',
    founded: 1958,
    color: '#2f6fd6',
    accent: '#fc3d21',
    intro: "Créée en 1958 en pleine course à l'espace, la NASA a posé les premiers humains sur la Lune et envoyé des sondes jusqu'aux confins du Système solaire.",
  },
  {
    id: 'esa',
    name: 'ESA',
    full: 'Agence spatiale européenne',
    country: 'Europe (23 États membres)',
    founded: 1975,
    color: '#00a0e1',
    accent: '#e8eef2',
    intro: "L'ESA réunit les pays européens autour des lanceurs Ariane, tirés depuis Kourou, et de missions scientifiques vers les comètes, Jupiter ou Mercure.",
  },
  {
    id: 'russie',
    name: 'URSS / Roscosmos',
    full: 'Programme spatial soviétique puis russe',
    country: 'URSS puis Russie',
    founded: 1955,
    color: '#d22630',
    accent: '#f2c14e',
    intro: "Premier satellite, premier être humain, première station modulaire : le programme soviétique a ouvert l'ère spatiale. La fusée Soyouz vole encore aujourd'hui.",
  },
  {
    id: 'chine',
    name: 'CNSA',
    full: 'Administration spatiale nationale chinoise',
    country: 'Chine',
    founded: 1993,
    color: '#e0301e',
    accent: '#ffde00',
    intro: "Troisième pays à envoyer seul des humains dans l'espace (2003), la Chine possède sa propre station, Tiangong, et a réussi le premier atterrissage sur la face cachée de la Lune.",
  },
  {
    id: 'inde',
    name: 'ISRO',
    full: "Organisation indienne de recherche spatiale",
    country: 'Inde',
    founded: 1969,
    color: '#ff9933',
    accent: '#138808',
    intro: "L'ISRO a placé une sonde autour de Mars dès son premier essai et réussi en 2023 le premier atterrissage près du pôle Sud lunaire, avec des budgets très maîtrisés.",
  },
];

const S = (label, value) => ({ label, value });

export const EXHIBITS = [
  // ---------------------------------------------------------------- NASA
  {
    id: 'saturn-v',
    wing: 'nasa',
    kind: 'rocket',
    name: 'Saturn V',
    subtitle: 'Le lanceur du programme Apollo',
    year: '1967 – 1973',
    stats: [S('Hauteur', '110,6 m'), S('Masse au décollage', '≈ 2 950 t'), S('Charge en orbite basse', '≈ 140 t'), S('Lancements', '13')],
    description:
      "Encore aujourd'hui l'une des fusées les plus puissantes jamais lancées. Ses cinq moteurs F-1 brûlaient près de 13 tonnes d'ergols par seconde. C'est elle qui a envoyé Apollo 11 vers la Lune en juillet 1969.",
    facts: ['Les 13 lancements ont tous atteint l\'orbite.', 'Elle a aussi placé en orbite la station Skylab en 1973.'],
    model: {
      type: 'rocket',
      stack: [
        { h: 42, r: 5.05, color: 'white', checker: [[0, 0.22], [0.8, 1]], fins: 4, text: { value: 'USA', stack: true, at: [0.3, 0.66], u: 0, size: 3.4 }, flag: { code: 'us', at: 0.76, u: 0, w: 4.2 } },
        { h: 24.8, r: 5.05, color: 'white', bands: [[0.92, 1, 'black']], text: { value: 'UNITED STATES', at: [0.08, 0.88], u: 0, size: 2.2 } },
        { h: 3, r: 5.05, rTop: 3.3, color: 'white' },
        { h: 17.8, r: 3.3, color: 'white', bands: [[0, 0.12, 'black']] },
        { h: 0.9, r: 3.3, color: 'grey' },
        { h: 8.5, r: 3.3, rTop: 1.95, color: 'silver' },
        { h: 4, r: 1.95, color: 'silver' },
        { h: 3.2, r: 1.95, rTop: 0.2, color: 'silver' },
      ],
      engines: { count: 5, r: 1.1, h: 4 },
      tower: { h: 7, r: 0.35 },
    },
  },
  {
    id: 'shuttle',
    wing: 'nasa',
    kind: 'rocket',
    name: 'Navette spatiale',
    subtitle: 'Space Shuttle, le premier vaisseau réutilisable',
    year: '1981 – 2011',
    stats: [S('Hauteur (ensemble)', '56,1 m'), S("Longueur de l'orbiteur", '37,2 m'), S('Missions', '135'), S('Orbiteurs', '5')],
    description:
      "Mi-fusée, mi-avion : l'orbiteur décollait à la verticale, accroché à un réservoir orange et à deux propulseurs à poudre, puis revenait se poser comme un planeur. Les navettes ont assemblé l'ISS et réparé Hubble.",
    facts: ['Columbia, Challenger, Discovery, Atlantis et Endeavour ont volé dans l\'espace.', 'Sa soute pouvait accueillir un bus scolaire.'],
    model: { type: 'shuttle' },
  },
  {
    id: 'sls',
    wing: 'nasa',
    kind: 'rocket',
    name: 'SLS',
    subtitle: 'Space Launch System, le lanceur du programme Artemis',
    year: 'depuis 2022',
    stats: [S('Hauteur', '98 m'), S('Masse au décollage', '≈ 2 600 t'), S('Premier vol', '16 nov. 2022'), S('Équipage', 'capsule Orion (4)')],
    description:
      "Héritier de la navette (même réservoir orange, mêmes moteurs RS-25, propulseurs allongés), le SLS lance la capsule Orion vers la Lune. Artemis I a fait le tour de la Lune sans équipage en 2022.",
    facts: ['Ses 4 moteurs RS-25 ont, pour certains, déjà volé sur la navette.'],
    model: {
      type: 'rocket',
      stack: [
        { h: 64.6, r: 4.2, color: 'orange', foam: true, bands: [[0, 0.04, 'grey']], text: { value: 'NASA', at: [0.55, 0.78], u: 0, size: 3.2, color: '#ffffff' }, flag: { code: 'us', at: 0.5, u: 0, w: 4 } },
        { h: 6, r: 4.2, rTop: 2.5, color: 'white' },
        { h: 10, r: 2.5, color: 'white' },
        { h: 4, r: 2.5, color: 'white' },
        { h: 3.3, r: 2.5, rTop: 0.4, color: 'silver' },
      ],
      engines: { count: 4, r: 1.1, h: 3.5 },
      boosters: { count: 2, h: 54, r: 1.85, color: 'white', nose: 'cone', segments: 4 },
      tower: { h: 9.6, r: 0.35 },
    },
  },
  {
    id: 'a7l',
    wing: 'nasa',
    kind: 'suit',
    name: 'Combinaison A7L',
    subtitle: 'La combinaison des marcheurs lunaires',
    year: '1968 – 1975',
    stats: [S('Programme', 'Apollo'), S('Couches', 'plus de 20'), S('Usage', 'sortie lunaire'), S('Taille', 'sur mesure')],
    description:
      "Portée par Neil Armstrong et Buzz Aldrin sur la Lune, elle protégeait des micrométéorites et des écarts de température entre l'ombre et le soleil. Le sac à dos fournissait oxygène et refroidissement par eau.",
    facts: ['Chaque combinaison était fabriquée sur mesure pour un astronaute.', 'La visière dorée filtrait la lumière du Soleil.'],
    model: { type: 'suit', body: '#f2f2ee', accent: '#9aa0a8', visor: 'gold', backpack: true, flag: 'us', gloves: '#c3c7cc' },
  },
  {
    id: 'hubble',
    wing: 'nasa',
    kind: 'satellite',
    name: 'Télescope spatial Hubble',
    subtitle: 'L\'œil de l\'humanité sur l\'Univers',
    year: 'depuis 1990',
    scale: 5,
    stats: [S('Longueur', '13,2 m'), S('Miroir', '2,4 m'), S('Orbite', '≈ 540 km'), S('Réparations', '5 missions')],
    description:
      "Lancé par la navette Discovery, Hubble a dû être corrigé en 1993 car son miroir était mal poli. Il a depuis mesuré l'expansion de l'Univers et photographié des galaxies situées à plus de 13 milliards d'années-lumière.",
    facts: ['Il a été développé avec l\'ESA.', 'Il fait le tour de la Terre en environ 95 minutes.'],
    model: { type: 'hubble' },
  },
  {
    id: 'voyager',
    wing: 'nasa',
    kind: 'satellite',
    name: 'Voyager 1',
    subtitle: "L'objet humain le plus lointain",
    year: 'depuis 1977',
    scale: 4,
    stats: [S('Lancement', '5 sept. 1977'), S('Antenne', '3,7 m'), S('Espace interstellaire', 'depuis 2012'), S('Énergie', 'générateur nucléaire')],
    description:
      "Après avoir survolé Jupiter et Saturne, Voyager 1 a quitté la bulle du vent solaire en 2012. Elle emporte un disque en or contenant des sons et des images de la Terre, destiné à d'éventuels extraterrestres.",
    facts: ['Ses signaux mettent plus de 20 heures pour nous parvenir.'],
    model: { type: 'voyager' },
  },

  // ----------------------------------------------------------------- ESA
  {
    id: 'ariane-5',
    wing: 'esa',
    kind: 'rocket',
    name: 'Ariane 5',
    subtitle: 'Le lanceur lourd européen',
    year: '1996 – 2023',
    stats: [S('Hauteur', '≈ 52 m'), S('Masse au décollage', '≈ 780 t'), S('Lancements', '117'), S('Base', 'Kourou')],
    description:
      "Pendant près de 30 ans, Ariane 5 a lancé des satellites de télécommunication, les cargos ATV vers l'ISS et, le 25 décembre 2021, le télescope James Webb avec une précision remarquable.",
    facts: ['Son lancement si précis a fait gagner à James Webb des années de carburant.'],
    model: {
      type: 'rocket',
      stack: [
        { h: 30.5, r: 2.7, color: 'white', bands: [[0.96, 1, 'grey']], text: { value: 'ARIANE 5', at: [0.35, 0.95], u: 0, size: 2.2, color: '#1d2a5c' } },
        { h: 4.7, r: 2.7, color: 'grey' },
        { h: 13, r: 2.7, color: 'white', text: { value: 'ESA', at: [0.3, 0.75], u: 0, size: 2.0, color: '#0b6bb0' } },
        { h: 4, r: 2.7, rTop: 0.2, color: 'white', ogive: true },
      ],
      engines: { count: 1, r: 1.1, h: 3.5 },
      boosters: { count: 2, h: 31.6, r: 1.53, color: 'white', nose: 'cone', segments: 2, bands: [[0.05, 0.1, 'grey']] },
    },
  },
  {
    id: 'ariane-6',
    wing: 'esa',
    kind: 'rocket',
    name: 'Ariane 6',
    subtitle: 'La nouvelle génération',
    year: 'depuis 2024',
    stats: [S('Hauteur', 'jusqu\'à ≈ 62 m'), S('Premier vol', '9 juillet 2024'), S('Versions', '2 ou 4 boosters'), S('Base', 'Kourou')],
    description:
      "Ariane 6 existe en deux versions selon la masse à lancer. Son étage supérieur, équipé du moteur Vinci, peut se rallumer plusieurs fois pour déposer des satellites sur des orbites différentes.",
    facts: ['Ses boosters P120C sont aussi le premier étage de la petite fusée Vega-C.'],
    model: {
      type: 'rocket',
      stack: [
        { h: 30, r: 2.7, color: 'white', text: { value: 'ARIANE 6', at: [0.3, 0.95], u: 0, size: 2.2, color: '#1d2a5c' } },
        { h: 11.6, r: 2.7, color: 'white', bands: [[0, 0.05, 'grey']] },
        { h: 15, r: 2.7, color: 'white', text: { value: 'ESA', at: [0.3, 0.7], u: 0, size: 2.0, color: '#0b6bb0' } },
        { h: 5, r: 2.7, rTop: 0.2, color: 'white', ogive: true },
      ],
      engines: { count: 1, r: 1.1, h: 3.2 },
      boosters: { count: 4, h: 13.5, r: 1.7, color: 'lightgrey', nose: 'cone' },
    },
  },
  {
    id: 'rosetta',
    wing: 'esa',
    kind: 'satellite',
    name: 'Rosetta & Philae',
    subtitle: 'Premier atterrissage sur une comète',
    year: '2004 – 2016',
    scale: 8,
    stats: [S('Lancement', 'mars 2004'), S('Cible', 'comète 67P'), S('Atterrissage de Philae', '12 nov. 2014'), S('Panneaux', '2 × 14 m')],
    description:
      "Après dix ans de voyage, Rosetta s'est placée en orbite autour de la comète Tchourioumov-Guérassimenko. Son petit atterrisseur Philae s'y est posé : une première dans l'histoire.",
    facts: ['Philae a rebondi plusieurs fois avant de s\'immobiliser à l\'ombre d\'une falaise.'],
    model: { type: 'rosetta' },
  },
  {
    id: 'galileo',
    wing: 'esa',
    kind: 'satellite',
    name: 'Satellite Galileo',
    subtitle: 'Le GPS européen',
    year: 'depuis 2011',
    scale: 3,
    stats: [S('Altitude', '23 222 km'), S('Masse', '≈ 700 kg'), S('Précision', 'métrique'), S('Horloges', 'atomiques')],
    description:
      "Galileo est le système européen de navigation par satellites. Ses satellites, qui emportent plusieurs horloges atomiques, permettent à nos téléphones de se localiser à environ un mètre près.",
    facts: ['Galileo propose aussi un service de recherche et de sauvetage.'],
    model: { type: 'galileo' },
  },
  {
    id: 'juice',
    wing: 'esa',
    kind: 'satellite',
    name: 'JUICE',
    subtitle: 'Explorateur des lunes glacées de Jupiter',
    year: 'lancée en 2023',
    scale: 10,
    stats: [S('Lancement', '14 avril 2023'), S('Arrivée', '2031'), S('Panneaux solaires', '≈ 85 m²'), S('Cible', 'Ganymède')],
    description:
      "Lancée par Ariane 5, JUICE étudiera Ganymède, Europe et Callisto, qui pourraient cacher des océans d'eau liquide sous leur glace. Elle sera la première sonde à orbiter autour d'une lune autre que la nôtre.",
    facts: ['Ses panneaux solaires sont immenses car la lumière du Soleil est 25 fois plus faible près de Jupiter.'],
    model: { type: 'juice' },
  },

  // -------------------------------------------------------- URSS / Russie
  {
    id: 'sputnik',
    wing: 'russie',
    kind: 'satellite',
    name: 'Spoutnik 1',
    subtitle: 'Le premier satellite artificiel',
    year: '4 octobre 1957',
    scale: 1,
    stats: [S('Diamètre', '58 cm'), S('Masse', '83,6 kg'), S('Antennes', '4'), S('Émission', '≈ 3 semaines')],
    description:
      "Une sphère d'aluminium poli et quatre antennes : Spoutnik émettait un simple « bip-bip » que les radioamateurs du monde entier pouvaient capter. Son lancement a déclenché la course à l'espace.",
    facts: ['Il a fait le tour de la Terre en 96 minutes.', '« Spoutnik » signifie « compagnon de route ».'],
    model: { type: 'sputnik' },
  },
  {
    id: 'vostok',
    wing: 'russie',
    kind: 'rocket',
    name: 'Fusée Vostok',
    subtitle: 'Celle de Youri Gagarine',
    year: '12 avril 1961',
    stats: [S('Hauteur', '≈ 38 m'), S('Boosters', '4'), S('Vol de Gagarine', '108 min'), S('Base', 'Baïkonour')],
    description:
      "Dérivée du missile R-7, la fusée Vostok a lancé Youri Gagarine, premier humain dans l'espace. Ses quatre boosters coniques, disposés autour du corps central, se détachent en forme de croix.",
    facts: ['La même famille de fusées vole encore sous le nom de Soyouz.'],
    model: {
      type: 'rocket',
      stack: [
        { h: 28, r: 1.47, rTop: 1.3, color: 'lightgrey' },
        { h: 2.8, r: 1.3, color: 'grey' },
        { h: 4, r: 1.3, rTop: 0.3, color: 'white' },
      ],
      engines: { count: 4, r: 0.4, h: 1.5 },
      boosters: { count: 4, h: 19.6, r: 1.34, rTop: 0.45, color: 'lightgrey', nose: 'none' },
    },
  },
  {
    id: 'soyuz',
    wing: 'russie',
    kind: 'rocket',
    name: 'Soyouz',
    subtitle: 'La fusée la plus utilisée de l\'histoire',
    year: 'depuis 1966',
    stats: [S('Hauteur', '≈ 46 m'), S('Lancements (famille R-7)', 'plus de 1 900'), S('Équipage', '3'), S('Bases', 'Baïkonour, Plessetsk, Kourou…')],
    description:
      "Descendante directe de la fusée de Gagarine, Soyouz a été de 2011 à 2020 le seul moyen d'envoyer des astronautes vers l'ISS. Thomas Pesquet a décollé à son bord en 2016.",
    facts: ['Des Soyouz ont décollé de Kourou, en Guyane, de 2011 à 2022.'],
    model: {
      type: 'rocket',
      stack: [
        { h: 27.1, r: 1.47, rTop: 1.33, color: 'lightgrey' },
        { h: 6.7, r: 1.33, color: 'grey' },
        { h: 8, r: 1.5, color: 'white', text: { value: 'РОССИЯ', at: [0.1, 0.7], u: 0, size: 1.1, color: '#1d3a8a' }, flag: { code: 'ru', at: 0.92, u: 0, w: 1.6 } },
        { h: 4.2, r: 1.5, rTop: 0.3, color: 'white', ogive: true },
      ],
      engines: { count: 4, r: 0.4, h: 1.5 },
      boosters: { count: 4, h: 19.6, r: 1.34, rTop: 0.45, color: 'lightgrey', nose: 'none' },
      tower: { h: 3, r: 0.25 },
    },
  },
  {
    id: 'sk1',
    wing: 'russie',
    kind: 'suit',
    name: 'Combinaison SK-1',
    subtitle: 'La tenue de Youri Gagarine',
    year: '1961',
    stats: [S('Porteur', 'Youri Gagarine'), S('Couleur', 'orange'), S('Usage', 'vol Vostok'), S('Casque', 'blanc, lettres « СССР »')],
    description:
      "Gagarine portait une combinaison pressurisée recouverte d'une enveloppe orange, pour être repéré facilement à l'atterrissage. Il s'est éjecté de sa capsule et a fini sa descente en parachute.",
    facts: ['Les lettres « СССР » ont été peintes sur son casque peu avant le décollage.'],
    model: { type: 'suit', body: '#e8731b', accent: '#d9d9d9', helmet: '#f5f5f5', visor: 'clear', helmetText: 'СССР', gloves: '#e8731b' },
  },
  {
    id: 'mir',
    wing: 'russie',
    kind: 'satellite',
    name: 'Station Mir',
    subtitle: 'La première station modulaire',
    year: '1986 – 2001',
    scale: 25,
    stats: [S('Modules', '7'), S('Masse', '≈ 130 t'), S('Record', '437 jours (Poliakov)'), S('Visiteurs', 'plus de 100')],
    description:
      "Assemblée module après module, Mir a été occupée presque sans interruption pendant dix ans. Des astronautes français, comme Jean-Loup Chrétien ou Claudie Haigneré, y ont séjourné.",
    facts: ['Valeri Poliakov y a passé 437 jours d\'affilée : le record pour un seul vol.'],
    model: { type: 'mir' },
  },
  {
    id: 'lunokhod',
    wing: 'russie',
    kind: 'satellite',
    name: 'Lunokhod 1',
    subtitle: 'Le premier rover sur un autre astre',
    year: '1970 – 1971',
    scale: 2,
    stats: [S('Arrivée', 'nov. 1970 (Luna 17)'), S('Roues', '8'), S('Distance', '≈ 10 km'), S('Pilotage', 'depuis la Terre')],
    description:
      "Ce véhicule en forme de baignoire à huit roues a été piloté depuis la Terre pendant onze mois. Son couvercle, recouvert de cellules solaires, se rabattait la nuit pour conserver la chaleur.",
    facts: ['Son réflecteur laser sert encore à mesurer la distance Terre-Lune.'],
    model: { type: 'lunokhod' },
  },

  // ---------------------------------------------------------------- Chine
  {
    id: 'cz5',
    wing: 'chine',
    kind: 'rocket',
    name: 'Longue Marche 5',
    subtitle: 'Le lanceur lourd chinois',
    year: 'depuis 2016',
    stats: [S('Hauteur', '≈ 57 m'), S('Premier vol', '3 nov. 2016'), S('Charge en orbite basse', '≈ 25 t'), S('Boosters', '4')],
    description:
      "Longue Marche 5 a lancé le module central de la station Tiangong, la mission de retour d'échantillons lunaires Chang'e 5 et la sonde martienne Tianwen-1.",
    facts: ['Elle décolle de Wenchang, sur l\'île tropicale de Hainan.'],
    model: {
      type: 'rocket',
      stack: [
        { h: 33.2, r: 2.5, color: 'white', bands: [[0.4, 0.43, 'red']], text: { value: '长征五号', stack: true, at: [0.48, 0.95], u: 0, size: 2.4, color: '#c8102e' }, flag: { code: 'cn', at: 0.36, u: 0, w: 3 } },
        { h: 11.5, r: 2.5, color: 'white' },
        { h: 8, r: 2.6, color: 'white' },
        { h: 4.3, r: 2.6, rTop: 0.2, color: 'white', ogive: true },
      ],
      engines: { count: 2, r: 1, h: 3 },
      boosters: { count: 4, h: 27.6, r: 1.675, color: 'white', nose: 'ogive', text: { value: '中国航天', stack: true, at: [0.45, 0.9], u: 0, size: 1.6, color: '#c8102e' } },
    },
  },
  {
    id: 'shenzhou',
    wing: 'chine',
    kind: 'satellite',
    name: 'Vaisseau Shenzhou',
    subtitle: 'Le vaisseau habité chinois',
    year: 'depuis 2003',
    scale: 4,
    stats: [S('Premier vol habité', '15 oct. 2003'), S('Équipage', 'jusqu\'à 3'), S('Modules', '3'), S('Longueur', '≈ 9 m')],
    description:
      "Le 15 octobre 2003, Yang Liwei devient le premier taïkonaute à bord de Shenzhou 5. Le vaisseau comprend un module orbital, une capsule de retour et un module de service avec quatre panneaux solaires.",
    facts: ['Son module orbital pouvait continuer à voler seul après le retour de l\'équipage.'],
    model: { type: 'shenzhou' },
  },
  {
    id: 'feitian',
    wing: 'chine',
    kind: 'suit',
    name: 'Combinaison Feitian',
    subtitle: 'Pour les sorties dans l\'espace',
    year: 'depuis 2008',
    stats: [S('Première sortie', 'sept. 2008'), S('Taïkonaute', 'Zhai Zhigang'), S('Vaisseau', 'Shenzhou 7'), S('Nom', '« voler dans le ciel »')],
    description:
      "Zhai Zhigang a réalisé la première sortie extravéhiculaire chinoise avec cette combinaison. Une nouvelle génération est utilisée aujourd'hui à bord de la station Tiangong.",
    facts: ['« Feitian » est le nom des divinités volantes des grottes de Dunhuang.'],
    model: { type: 'suit', body: '#f4f4f2', accent: '#d7261e', accent2: '#1f4fa3', visor: 'gold', backpack: true, flag: 'cn' },
  },
  {
    id: 'tiangong',
    wing: 'chine',
    kind: 'satellite',
    name: 'Station Tiangong',
    subtitle: 'Le « palais céleste »',
    year: 'depuis 2021',
    scale: 25,
    stats: [S('Module central', 'Tianhe (2021)'), S('Modules', '3, en forme de T'), S('Achèvement', 'fin 2022'), S('Équipage', '3 (6 lors des relèves)')],
    description:
      "Construite en un an et demi autour du module Tianhe, la station chinoise accueille en permanence trois taïkonautes. Ses modules Wentian et Mengtian abritent des expériences scientifiques.",
    facts: ['Elle orbite à environ 400 km, comme l\'ISS.'],
    model: { type: 'tiangong' },
  },
  {
    id: 'yutu2',
    wing: 'chine',
    kind: 'satellite',
    name: "Chang'e 4 & Yutu-2",
    subtitle: 'Premier atterrissage sur la face cachée de la Lune',
    year: 'depuis janvier 2019',
    scale: 2,
    stats: [S('Atterrissage', '3 janv. 2019'), S('Lieu', 'cratère Von Kármán'), S('Roues', '6'), S('Relais', 'satellite Queqiao')],
    description:
      "Comme la face cachée ne voit jamais la Terre, un satellite relais a été placé au-delà de la Lune pour transmettre les données. Le petit rover Yutu-2 (« lapin de jade ») a parcouru plus d'un kilomètre.",
    facts: ['Yutu-2 a battu le record de durée de fonctionnement d\'un rover lunaire.'],
    model: { type: 'yutu' },
  },

  // ---------------------------------------------------------------- Inde
  {
    id: 'pslv',
    wing: 'inde',
    kind: 'rocket',
    name: 'PSLV',
    subtitle: 'Le « cheval de trait » de l\'ISRO',
    year: 'depuis 1993',
    stats: [S('Hauteur', '44 m'), S('Étages', '4'), S('Boosters', 'jusqu\'à 6'), S('Record', '104 satellites (2017)')],
    description:
      "Fiable et peu coûteux, le PSLV a lancé Chandrayaan-1 vers la Lune et la sonde martienne Mangalyaan. En 2017, il a placé 104 satellites en orbite en un seul lancement.",
    facts: ['Il alterne étages à poudre et étages à liquide.'],
    model: {
      type: 'rocket',
      stack: [
        { h: 20.3, r: 1.4, color: 'white', bands: [[0.3, 0.33, 'grey']], text: { value: 'ISRO', at: [0.4, 0.95], u: 0, size: 1.6, color: '#1d3a8a' }, flag: { code: 'in', at: 0.3, u: 0, w: 2 } },
        { h: 12.8, r: 1.4, color: 'white' },
        { h: 3.6, r: 1.0, color: 'grey' },
        { h: 2.6, r: 1.0, color: 'gold' },
        { h: 3.5, r: 1.6, color: 'white' },
        { h: 1.5, r: 1.6, rTop: 0.2, color: 'white', ogive: true },
      ],
      engines: { count: 1, r: 0.9, h: 2 },
      boosters: { count: 6, h: 12, r: 0.5, color: 'lightgrey', nose: 'cone' },
    },
  },
  {
    id: 'lvm3',
    wing: 'inde',
    kind: 'rocket',
    name: 'LVM3',
    subtitle: 'Le lanceur lourd indien (ex-GSLV Mk III)',
    year: 'depuis 2017',
    stats: [S('Hauteur', '43,5 m'), S('Masse au décollage', '≈ 640 t'), S('Boosters', '2 (S200)'), S('Missions', 'Chandrayaan-2 et 3')],
    description:
      "LVM3 a lancé les missions lunaires Chandrayaan-2 et Chandrayaan-3 ; une version adaptée doit emporter les premiers astronautes indiens du programme Gaganyaan.",
    facts: ['Ses deux propulseurs à poudre S200 font partie des plus grands du monde.'],
    model: {
      type: 'rocket',
      stack: [
        { h: 21, r: 2.0, color: 'white', text: { value: 'LVM3', at: [0.3, 0.9], u: 0, size: 2.2, color: '#1d3a8a' } },
        { h: 13.5, r: 2.0, color: 'white', bands: [[0, 0.06, 'grey']], flag: { code: 'in', at: 0.7, u: 0, w: 2.4 } },
        { h: 6.5, r: 2.5, color: 'white' },
        { h: 2.5, r: 2.5, rTop: 0.2, color: 'white', ogive: true },
      ],
      engines: { count: 2, r: 0.8, h: 2.5 },
      boosters: { count: 2, h: 25, r: 1.6, color: 'lightgrey', nose: 'cone', segments: 2, text: { value: 'ISRO', at: [0.5, 0.9], u: 0, size: 1.5, color: '#1d3a8a' } },
    },
  },
  {
    id: 'aryabhata',
    wing: 'inde',
    kind: 'satellite',
    name: 'Aryabhata',
    subtitle: 'Le premier satellite indien',
    year: '19 avril 1975',
    scale: 1,
    stats: [S('Masse', '360 kg'), S('Forme', 'polyèdre à 26 faces'), S('Lanceur', 'soviétique (Kosmos-3M)'), S('Nom', 'astronome indien du Ve siècle')],
    description:
      "Construit en Inde et lancé par l'Union soviétique, Aryabhata a marqué l'entrée de l'Inde dans l'ère spatiale. Ses faces étaient recouvertes de cellules solaires.",
    facts: ['Il est représenté au dos des billets indiens de 2 roupies émis à partir de 1976.'],
    model: { type: 'aryabhata' },
  },
  {
    id: 'mangalyaan',
    wing: 'inde',
    kind: 'satellite',
    name: 'Mangalyaan',
    subtitle: 'Mars Orbiter Mission',
    year: '2013 – 2022',
    scale: 2,
    stats: [S('Lancement', '5 nov. 2013'), S('Arrivée', '24 sept. 2014'), S('Masse', '≈ 1 340 kg'), S('Exploit', 'réussie du premier coup')],
    description:
      "L'Inde est devenue le premier pays asiatique à atteindre Mars, et le premier au monde à y réussir dès sa première tentative. La mission a coûté moins cher que de nombreux films de science-fiction.",
    facts: ['Prévue pour 6 mois, elle a fonctionné près de 8 ans.'],
    model: { type: 'mangalyaan' },
  },
  {
    id: 'vikram',
    wing: 'inde',
    kind: 'satellite',
    name: 'Chandrayaan-3 : Vikram & Pragyan',
    subtitle: 'Premier atterrissage près du pôle Sud lunaire',
    year: '23 août 2023',
    scale: 2,
    stats: [S('Atterrisseur', 'Vikram'), S('Rover', 'Pragyan (6 roues)'), S('Lieu', 'près du pôle Sud'), S('Durée prévue', '1 jour lunaire')],
    description:
      "Le 23 août 2023, l'Inde devient le quatrième pays à se poser en douceur sur la Lune, et le premier près de son pôle Sud, une région où de la glace d'eau pourrait être piégée.",
    facts: ['Le point d\'atterrissage a été baptisé « Shiv Shakti ».'],
    model: { type: 'vikram' },
  },
  {
    id: 'gaganyaan-suit',
    wing: 'inde',
    kind: 'suit',
    name: 'Combinaison Gaganyaan',
    subtitle: 'Pour les futurs astronautes indiens',
    year: 'présentée en 2018',
    stats: [S('Programme', 'Gaganyaan'), S('Type', 'intravéhiculaire'), S('Couleur', 'orange'), S('Équipage prévu', '3')],
    description:
      "Le programme Gaganyaan prépare les premiers vols habités indiens. Cette combinaison orange, portée dans la capsule pendant le lancement et le retour, a été dévoilée à Bangalore en 2018.",
    facts: ['Les futurs astronautes indiens sont appelés « gagannautes ».'],
    model: { type: 'suit', body: '#f28c28', accent: '#2a2f45', helmet: '#f2f2f2', visor: 'clear', flag: 'in', gloves: '#2a2f45' },
  },
];

// ---------------------------------------------------------------------
// Plan du musée : hall d'accueil puis une aile par institution, le long
// de l'axe -z. Les objets alternent à gauche et à droite de l'allée.
// ---------------------------------------------------------------------
export const HALL = { width: 18, height: 15 };
const SPACING = 8;
const ENTRANCE = 12;
const LOBBY = 14;

export function layoutMuseum() {
  let z = -LOBBY;
  const wings = [];
  const exhibits = [];
  for (const wing of WINGS) {
    const items = EXHIBITS.filter((e) => e.wing === wing.id);
    const start = z;
    items.forEach((item, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const ez = start - ENTRANCE - i * SPACING;
      const tall = item.kind === 'rocket';
      exhibits.push({ ...item, position: [side * (tall ? 5.2 : 5.6), 0, ez], side, wingColor: wing.color, wingAccent: wing.accent, wingName: wing.name });
    });
    z = start - ENTRANCE - items.length * SPACING;
    wings.push({ ...wing, start, end: z, count: items.length });
  }
  return { wings, exhibits, length: -z + 6 };
}
