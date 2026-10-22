// =====================================================================
// Paliers de la mission (quiz) et fiches de cours, partagés entre le
// navigateur et l'API. Les questions et leurs réponses restent côté
// serveur (netlify/lib/questions.mjs).
//
// Chaque palier correspond à une altitude réelle : la fusée monte de la
// base de lancement jusqu'à Mars au fil des niveaux débloqués.
// =====================================================================

export const LEVELS = {
  college: "Collège",
  lycee: "Lycée",
};

export const MODES = {
  former: { label: "Former", description: "Fiches de cours + entraînement avec correction immédiate." },
  former_evaluer: { label: "Former + évaluer", description: "Fiches, entraînement, puis une évaluation notée par palier." },
  evaluer: { label: "Évaluer", description: "Évaluation seule, sans fiche ni correction pendant le quiz." },
};

export const THEMES = {
  fusees: { label: "Fusées & propulsion", color: "#ff8a3d" },
  atmosphere: { label: "Atmosphère", color: "#4fc3f7" },
  orbites: { label: "Orbites & satellites", color: "#00d0e3" },
  terre_lune: { label: "Terre & Lune", color: "#b0bec5" },
  systeme_solaire: { label: "Système solaire", color: "#ffd54f" },
  exploration: { label: "Exploration & astronautes", color: "#ba68c8" },
  univers: { label: "Étoiles & Univers", color: "#7986cb" },
};

export const QUESTIONS_PER_RUN = 5;
/** Seuils d'étoiles (part de bonnes réponses). Une étoile = palier validé. */
export const STAR_THRESHOLDS = [0.6, 0.8, 1];

export const starsFor = (score, total) => {
  const ratio = total ? score / total : 0;
  return STAR_THRESHOLDS.filter((t) => ratio >= t - 1e-9).length;
};

export const STAGES = [
  {
    id: "pad",
    name: "Base de lancement",
    altitudeKm: 0,
    altitudeLabel: "0 km",
    zone: "Sol — Kourou, Guyane",
    icon: "🚀",
    theme: "fusees",
    info: "Le Centre spatial guyanais est proche de l'équateur : la rotation de la Terre y donne un élan gratuit d'environ 465 m/s vers l'est.",
    fiche: {
      college: {
        intro:
          "Une fusée avance grâce au principe d'action-réaction : elle éjecte des gaz très chauds vers le bas, et les gaz la poussent vers le haut. Elle emporte son carburant ET son comburant (l'oxygène), car il n'y a pas d'air dans l'espace.",
        points: [
          "L'Europe lance ses fusées Ariane depuis Kourou, en Guyane française (Amérique du Sud).",
          "Près de l'équateur, la Terre tourne plus vite : la fusée profite de cet élan en partant vers l'est.",
          "Le carburant et le comburant d'une fusée s'appellent les ergols.",
          "Le compte à rebours se termine à « H0 » : c'est l'instant du décollage.",
        ],
        fact: "Au décollage, une fusée Ariane 6 pèse environ 900 tonnes — la masse de 600 voitures !",
      },
      lycee: {
        intro:
          "La propulsion repose sur la conservation de la quantité de mouvement (3e loi de Newton) : la masse de gaz éjectée vers l'arrière à grande vitesse communique à la fusée une quantité de mouvement égale et opposée. L'équation de Tsiolkovski relie le gain de vitesse Δv à la vitesse d'éjection et au rapport des masses initiale/finale.",
        points: [
          "Δv = v_e · ln(m_initiale / m_finale) : on largue des étages vides pour améliorer le rapport de masses.",
          "Pour rester en orbite basse, il faut environ 7,8 km/s ; pour échapper à l'attraction terrestre, 11,2 km/s.",
          "Le moteur Vulcain d'Ariane brûle de l'hydrogène liquide (−253 °C) avec de l'oxygène liquide (−183 °C).",
          "Lancer vers l'est depuis l'équateur ajoute ≈ 0,46 km/s grâce à la rotation terrestre.",
        ],
        fact: "Plus de 85 % de la masse d'une fusée au décollage, ce sont les ergols.",
      },
    },
  },
  {
    id: "troposphere",
    name: "Troposphère",
    altitudeKm: 12,
    altitudeLabel: "12 km",
    zone: "Altitude des avions de ligne",
    icon: "✈️",
    theme: "atmosphere",
    info: "C'est ici que se forment les nuages et la météo. Les avions de ligne volent vers 10 à 12 km, où il fait environ −55 °C.",
    fiche: {
      college: {
        intro:
          "La troposphère est la couche de l'atmosphère où nous vivons. Elle contient l'essentiel de l'air et presque toute la vapeur d'eau : c'est là que naissent les nuages, la pluie et les orages.",
        points: [
          "L'air est composé d'environ 78 % de diazote et 21 % de dioxygène.",
          "Plus on monte, plus il fait froid : environ −6,5 °C tous les 1 000 m.",
          "Les avions de ligne volent entre 10 et 12 km d'altitude.",
          "La troposphère s'arrête à la tropopause, vers 12 km (plus haut à l'équateur, plus bas aux pôles).",
        ],
        fact: "Le sommet de l'Everest (8 849 m) est encore dans la troposphère.",
      },
      lycee: {
        intro:
          "La troposphère concentre environ 80 % de la masse de l'atmosphère. Chauffée par le sol, elle présente un gradient thermique moyen de −6,5 °C/km et une pression qui décroît de façon quasi exponentielle avec l'altitude.",
        points: [
          "À 10 km, la pression ne vaut plus qu'environ 0,26 bar (26 % de la pression au sol).",
          "Épaisseur : ≈ 16–18 km à l'équateur, ≈ 8 km aux pôles.",
          "Les mouvements de convection y brassent l'air : c'est le siège de la météo.",
          "La tropopause (≈ −56 °C aux latitudes moyennes) sépare troposphère et stratosphère.",
        ],
        fact: "Les cabines d'avion sont pressurisées comme si l'on était à environ 2 000 m d'altitude.",
      },
    },
  },
  {
    id: "stratosphere",
    name: "Stratosphère",
    altitudeKm: 50,
    altitudeLabel: "50 km",
    zone: "Couche d'ozone",
    icon: "🎈",
    theme: "atmosphere",
    info: "La couche d'ozone, entre 20 et 30 km, filtre les ultraviolets du Soleil. Les ballons météo éclatent vers 30–35 km.",
    fiche: {
      college: {
        intro:
          "Au-dessus de la troposphère commence la stratosphère. Elle abrite la couche d'ozone, un bouclier invisible qui absorbe une grande partie des rayons ultraviolets (UV) du Soleil, dangereux pour la vie.",
        points: [
          "L'ozone est une molécule formée de 3 atomes d'oxygène (O₃).",
          "Dans la stratosphère, la température remonte quand on monte, grâce à l'ozone qui absorbe les UV.",
          "Les ballons-sondes météo montent jusqu'à 30–35 km avant d'éclater.",
          "En 2012, Felix Baumgartner a sauté en parachute depuis environ 39 km.",
        ],
        fact: "Depuis la stratosphère, le ciel est déjà noir en plein jour.",
      },
      lycee: {
        intro:
          "La stratosphère (≈ 12 à 50 km) présente une inversion de température : l'ozone y absorbe les UV-B et UV-C, ce qui réchauffe l'air jusqu'à ≈ 0 °C à la stratopause. L'air, stable et stratifié, y est très sec.",
        points: [
          "Le maximum de concentration d'ozone se situe vers 20–30 km.",
          "Les CFC ont creusé le « trou de la couche d'ozone » ; le protocole de Montréal (1987) les a interdits.",
          "L'absence de convection rend cette couche très stable (d'où son nom : strates).",
          "Le Concorde volait vers 18 km, dans la basse stratosphère.",
        ],
        fact: "Grâce au protocole de Montréal, la couche d'ozone est en voie de reconstitution.",
      },
    },
  },
  {
    id: "mesosphere",
    name: "Mésosphère",
    altitudeKm: 85,
    altitudeLabel: "85 km",
    zone: "Étoiles filantes",
    icon: "☄️",
    theme: "atmosphere",
    info: "La couche la plus froide de l'atmosphère : jusqu'à −90 °C. Les étoiles filantes s'y consument.",
    fiche: {
      college: {
        intro:
          "La mésosphère s'étend d'environ 50 à 85 km. C'est la couche la plus froide de l'atmosphère. C'est là que brûlent la plupart des petits cailloux venus de l'espace : on les voit comme des étoiles filantes.",
        points: [
          "Une étoile filante n'est pas une étoile : c'est une poussière ou un petit caillou qui brûle en frottant l'air.",
          "La température peut y descendre à −90 °C.",
          "Trop haute pour les avions et trop basse pour les satellites, elle est étudiée avec des fusées-sondes.",
          "On y observe parfois des nuages nocturnes lumineux, vers 80 km.",
        ],
        fact: "Des dizaines de tonnes de poussières cosmiques tombent chaque jour sur la Terre.",
      },
      lycee: {
        intro:
          "Dans la mésosphère (≈ 50–85 km), la température décroît à nouveau avec l'altitude jusqu'à la mésopause (≈ −90 °C), point le plus froid de l'atmosphère terrestre. La densité y est encore suffisante pour freiner et vaporiser les météoroïdes.",
        points: [
          "Météoroïde (dans l'espace) → météore (traînée lumineuse) → météorite (s'il atteint le sol).",
          "Les nuages noctulescents sont formés de cristaux de glace vers 80–85 km.",
          "La pression n'y vaut plus qu'environ 1/100 000 de la pression au sol.",
          "C'est la couche la moins explorée : on parle parfois d'« ignorosphère ».",
        ],
        fact: "Un météore typique entre dans l'atmosphère entre 11 et 72 km/s.",
      },
    },
  },
  {
    id: "karman",
    name: "Ligne de Kármán",
    altitudeKm: 100,
    altitudeLabel: "100 km",
    zone: "Frontière de l'espace",
    icon: "🌌",
    theme: "exploration",
    info: "Par convention, l'espace commence à 100 km. Au-dessus, la thermosphère accueille les aurores polaires.",
    fiche: {
      college: {
        intro:
          "La ligne de Kármán, à 100 km d'altitude, est la frontière conventionnelle entre l'atmosphère et l'espace. Au-delà de cette ligne, on devient astronaute ! Juste au-dessus, dans la thermosphère, se forment les aurores polaires.",
        points: [
          "Elle porte le nom de l'ingénieur Theodore von Kármán.",
          "Le 12 avril 1961, Youri Gagarine est le premier humain à aller dans l'espace.",
          "Les aurores polaires naissent quand des particules du Soleil percutent la haute atmosphère.",
          "Le ciel y est noir et la courbure de la Terre bien visible.",
        ],
        fact: "100 km, c'est à peu près la distance Paris–Rouen… mais à la verticale !",
      },
      lycee: {
        intro:
          "La limite de 100 km correspond à l'altitude où un avion devrait voler à la vitesse orbitale pour trouver assez de portance : l'aéronautique laisse place à l'astronautique. La thermosphère (≈ 85–600 km) y est chauffée par le rayonnement solaire.",
        points: [
          "La FAI retient 100 km ; l'armée de l'air américaine retient 80 km (50 miles).",
          "Dans la thermosphère, la température des particules dépasse 1 000 °C, mais l'air est si raréfié qu'on y aurait froid.",
          "Les aurores résultent de la collision d'électrons du vent solaire avec O et N₂ (vert : oxygène vers 100–250 km).",
          "Les vols suborbitaux franchissent 100 km sans atteindre la vitesse orbitale.",
        ],
        fact: "Gagarine a fait le tour complet de la Terre en 108 minutes.",
      },
    },
  },
  {
    id: "iss",
    name: "Station spatiale internationale",
    altitudeKm: 400,
    altitudeLabel: "400 km",
    zone: "Orbite basse",
    icon: "🛰️",
    theme: "orbites",
    info: "L'ISS tourne à environ 28 000 km/h : elle fait le tour de la Terre en 92 minutes, soit 16 levers de soleil par jour.",
    fiche: {
      college: {
        intro:
          "La Station spatiale internationale (ISS) est un laboratoire habité qui tourne autour de la Terre à environ 400 km d'altitude. Les astronautes y flottent car la station est en chute libre permanente autour de la Terre.",
        points: [
          "Elle va à environ 28 000 km/h et fait un tour de Terre en 92 minutes.",
          "Les astronautes voient environ 16 levers de soleil par jour.",
          "Thomas Pesquet est un astronaute français qui y a séjourné en 2016-2017 et en 2021.",
          "L'ISS est grande comme un terrain de football (109 m).",
        ],
        fact: "On peut voir l'ISS à l'œil nu : c'est un point brillant qui traverse le ciel en quelques minutes.",
      },
      lycee: {
        intro:
          "À 400 km, la gravité vaut encore ≈ 8,7 m/s² (89 % de sa valeur au sol). L'impesanteur ressentie vient de la chute libre : la station « tombe » en permanence autour de la Terre, sa vitesse tangentielle (≈ 7,66 km/s) l'empêchant de s'en rapprocher.",
        points: [
          "Vitesse orbitale : v = √(GM / r), avec r = rayon terrestre + altitude.",
          "Période ≈ 92 min (3e loi de Kepler : T² ∝ r³).",
          "Les traces d'atmosphère freinent l'ISS : elle doit être régulièrement « remontée ».",
          "Le télescope Hubble orbite vers 540 km depuis 1990.",
        ],
        fact: "L'ISS est habitée en permanence depuis novembre 2000.",
      },
    },
  },
  {
    id: "gps",
    name: "Constellations GPS & Galileo",
    altitudeKm: 20200,
    altitudeLabel: "20 200 km",
    zone: "Orbite moyenne",
    icon: "📡",
    theme: "orbites",
    info: "Les satellites GPS tournent à 20 200 km, ceux du système européen Galileo à 23 222 km. Il en faut au moins 4 pour te localiser.",
    fiche: {
      college: {
        intro:
          "Ton téléphone sait où tu es grâce aux satellites de navigation. Chacun envoie en continu un signal contenant l'heure exacte. En mesurant le temps mis par les signaux pour arriver, le récepteur calcule sa distance à plusieurs satellites, donc sa position.",
        points: [
          "GPS est américain, Galileo est européen, GLONASS est russe, BeiDou est chinois.",
          "Il faut capter au moins 4 satellites pour se localiser.",
          "Les satellites GPS sont à 20 200 km, ceux de Galileo à 23 222 km.",
          "Chaque satellite embarque des horloges atomiques ultra-précises.",
        ],
        fact: "Le signal met environ 0,07 seconde pour venir d'un satellite GPS jusqu'à toi.",
      },
      lycee: {
        intro:
          "Le positionnement repose sur la mesure de durées de propagation : d = c × Δt. Avec 3 distances on obtient une position ; la 4e mesure corrige le décalage de l'horloge du récepteur. Une erreur d'une microseconde correspond à 300 m.",
        points: [
          "Période d'un satellite GPS ≈ 11 h 58 min (un demi-jour sidéral).",
          "La relativité générale et restreinte décale les horloges d'environ 38 µs/jour : on les corrige.",
          "Galileo offre une précision métrique pour le grand public.",
          "Ces orbites traversent en partie les ceintures de radiation de Van Allen.",
        ],
        fact: "Sans correction relativiste, le GPS dériverait d'environ 10 km par jour.",
      },
    },
  },
  {
    id: "geo",
    name: "Orbite géostationnaire",
    altitudeKm: 35786,
    altitudeLabel: "35 786 km",
    zone: "Satellites télécom & météo",
    icon: "🛰",
    theme: "orbites",
    info: "À 35 786 km au-dessus de l'équateur, un satellite fait un tour en 23 h 56 min : il semble immobile dans le ciel.",
    fiche: {
      college: {
        intro:
          "Un satellite géostationnaire tourne à la même vitesse que la Terre : vu du sol, il paraît toujours au même endroit. C'est pour cela que les antennes paraboliques de télévision restent fixes.",
        points: [
          "Altitude : 35 786 km, uniquement au-dessus de l'équateur.",
          "Il fait le tour de la Terre en un jour (23 h 56 min).",
          "On y place des satellites de télévision, de télécommunication et de météo (Meteosat).",
          "L'idée a été popularisée par l'écrivain Arthur C. Clarke en 1945.",
        ],
        fact: "Trois satellites géostationnaires bien placés suffisent à couvrir presque toute la Terre.",
      },
      lycee: {
        intro:
          "Pour une période égale au jour sidéral (86 164 s), la 3e loi de Kepler impose un rayon orbital de ≈ 42 164 km, soit 35 786 km d'altitude. L'orbite doit être circulaire et équatoriale pour que le satellite reste fixe par rapport au sol.",
        points: [
          "Vitesse orbitale ≈ 3,07 km/s.",
          "Un aller-retour de signal dure ≈ 0,24 s : on le remarque dans les appels par satellite.",
          "Les positions sur cet anneau sont attribuées par l'Union internationale des télécommunications.",
          "En fin de vie, les satellites sont repoussés sur une « orbite cimetière » plus haute.",
        ],
        fact: "Meteosat photographie tout un hémisphère terrestre toutes les 10 à 15 minutes.",
      },
    },
  },
  {
    id: "moon",
    name: "La Lune",
    altitudeKm: 384400,
    altitudeLabel: "384 400 km",
    zone: "Notre satellite naturel",
    icon: "🌕",
    theme: "terre_lune",
    info: "La lumière met 1,3 seconde pour venir de la Lune. Douze astronautes y ont marché entre 1969 et 1972.",
    fiche: {
      college: {
        intro:
          "La Lune est le seul satellite naturel de la Terre. Elle tourne autour de nous en environ 27 jours et nous montre toujours la même face. Ses phases (croissant, pleine lune…) dépendent de la partie éclairée par le Soleil que nous voyons.",
        points: [
          "Distance moyenne : 384 400 km.",
          "Le 21 juillet 1969, Neil Armstrong (Apollo 11) est le premier humain à marcher sur la Lune.",
          "Sur la Lune, la pesanteur est 6 fois plus faible que sur Terre.",
          "La Lune provoque l'essentiel des marées sur Terre.",
        ],
        fact: "Sans atmosphère ni vent, les traces de pas des astronautes y sont toujours.",
      },
      lycee: {
        intro:
          "La Lune est en rotation synchrone : sa période de rotation est égale à sa période de révolution (27,3 jours), d'où une face cachée. Sa formation s'explique probablement par un impact géant entre la jeune Terre et un corps de la taille de Mars (Théia).",
        points: [
          "g lunaire ≈ 1,62 m/s², soit environ 1/6 de g terrestre.",
          "La Lune s'éloigne de la Terre d'environ 3,8 cm par an (effet des marées).",
          "Une éclipse de Soleil se produit quand la Lune passe entre le Soleil et la Terre.",
          "Le programme Artemis prépare le retour d'humains sur la Lune.",
        ],
        fact: "Des réflecteurs laser déposés par Apollo servent encore à mesurer la distance Terre-Lune au centimètre près.",
      },
    },
  },
  {
    id: "mars",
    name: "Mars",
    altitudeKm: 225000000,
    altitudeLabel: "≈ 225 millions km",
    zone: "La planète rouge",
    icon: "🔴",
    theme: "systeme_solaire",
    info: "Entre 55 et 400 millions de km de la Terre selon les positions. Un voyage dure environ 7 mois.",
    fiche: {
      college: {
        intro:
          "Mars est la quatrième planète du Système solaire. Sa couleur rouge vient de l'oxyde de fer (la rouille) qui recouvre son sol. Des robots l'explorent pour savoir si la vie y a existé.",
        points: [
          "Mars possède le plus grand volcan du Système solaire : Olympus Mons (≈ 22 km de haut).",
          "Elle a deux petites lunes : Phobos et Deimos.",
          "Le rover Perseverance l'explore depuis 2021, avec l'hélicoptère Ingenuity.",
          "Une journée martienne (un « sol ») dure 24 h 37 min.",
        ],
        fact: "Il faut environ 7 mois de voyage pour atteindre Mars.",
      },
      lycee: {
        intro:
          "Mars possède une atmosphère ténue (≈ 0,6 % de la pression terrestre) composée à ≈ 95 % de CO₂. Les fenêtres de tir favorables reviennent tous les 26 mois environ, lorsque Terre et Mars sont bien alignées (orbite de transfert de Hohmann).",
        points: [
          "g martien ≈ 3,71 m/s² (38 % de g terrestre).",
          "Une année martienne dure 687 jours terrestres.",
          "Un signal radio met de 3 à 22 minutes pour aller de la Terre à Mars : impossible de piloter un rover en direct.",
          "Des réseaux de vallées et de deltas montrent que de l'eau liquide y a coulé autrefois.",
        ],
        fact: "Perseverance a produit de l'oxygène à partir du CO₂ martien avec l'expérience MOXIE.",
      },
    },
  },
];

export const STAGE_BY_ID = new Map(STAGES.map((s, index) => [s.id, { ...s, index }]));

export const BADGES = {
  first_launch: { label: "Premier décollage", icon: "🚀", description: "Valider un premier palier." },
  perfect: { label: "Sans faute", icon: "💎", description: "Obtenir 100 % à un palier." },
  combo5: { label: "Combo x5", icon: "🔥", description: "Enchaîner 5 bonnes réponses." },
  karman: { label: "Astronaute", icon: "👩‍🚀", description: "Franchir la ligne de Kármán (100 km)." },
  iss: { label: "Habitant de l'ISS", icon: "🛰️", description: "Valider le palier de l'ISS." },
  moon: { label: "Pas sur la Lune", icon: "🌕", description: "Atteindre la Lune." },
  mars: { label: "Mission Mars", icon: "🔴", description: "Atteindre Mars : mission accomplie !" },
  streak3: { label: "Régulier", icon: "📅", description: "Jouer 3 jours de suite." },
  curious: { label: "Curieux", icon: "📚", description: "Lire 5 fiches de cours." },
  constellation: { label: "Constellation", icon: "✨", description: "3 étoiles sur tous les paliers." },
};

/** Barème des points d'expérience (XP), appliqué côté serveur. */
export const XP_RULES = {
  correct: 10,
  correctEvaluation: 12,
  comboFrom: 3,
  comboBonus: 5,
  quickMs: 8000,
  quickBonus: 3,
  perfect: 30,
  firstClear: 50,
  fiche: 5,
  streakPerDay: 5,
  streakCap: 7,
  maxJokers: 5,
};

/** Rang d'un élève selon ses XP (affichage uniquement). */
export const RANKS = [
  { xp: 0, label: "Cadet de l'espace" },
  { xp: 150, label: "Apprenti pilote" },
  { xp: 400, label: "Pilote" },
  { xp: 800, label: "Astronaute" },
  { xp: 1400, label: "Commandant" },
  { xp: 2200, label: "Explorateur interplanétaire" },
];

export const rankFor = (xp) => {
  let current = RANKS[0];
  let next = null;
  for (const rank of RANKS) {
    if (xp >= rank.xp) current = rank;
    else {
      next = rank;
      break;
    }
  }
  return { ...current, next };
};

export const formatAltitude = (km) => {
  if (km >= 1e6) return `${Math.round(km / 1e6)} millions km`;
  return `${km.toLocaleString("fr-FR")} km`;
};
