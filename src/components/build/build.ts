/**
 * « Du plan à la mise en ligne » : un récit en 11 actes qui court sur toute la page.
 * Chaque acte est un bloc transparent glissé entre deux sections (StoryAct) ; la scène 3D, fixe derrière la page,
 * suit le centre de l'écran d'un bloc à l'autre (voir PageStory3D).
 */
export const MODEL = "/models/datacenter-build.glb";
export const DRACO = "/draco/";

/** Échelle de la scène (mètres) : sert à dimensionner ombres, lumières et mouvements de caméra. */
export const SCALE = 4;

/**
 * group : groupe du .glb qui se construit pendant l'acte (null = rien de neuf, la caméra raconte).
 * cam : [position, cible] absolues en mètres (repère glTF : +z = route au sud, -z = la mer au nord).
 * from : [dx, dy, dz, échelle] — d'où arrivent les éléments du groupe.
 * fov, exposure, fog, density, key, rim, sky (zénith), ground (sol lointain) : ambiance interpolée d'un acte à l'autre (du matin à la fin d'après-midi : toujours de jour).
 */
export const STAGES = [
  { n: "00", label: "Le plan", tag: "Prologue", title: "Tout commence par un plan", group: null,
    text: "Vu du ciel, rien n'existe encore. Avant la première ligne de code, je dessine le plan : les parcours, les écrans, les données et ce qui les relie. Faites défiler, le chantier va prendre forme.",
    cam: [[0, 230, 120], [10, 0, -20]], from: [0, 0, 0, 1], fov: 34, exposure: 1.0, fog: "#f4f2ee", density: 0.0008, key: "#fff4e2", rim: "#dfe8ff", sky: "#d7e3ee", ground: "#fffbf2" },
  { n: "01", label: "Livraison", tag: "Logistique", title: "La livraison", group: "S0_World",
    text: "Un semi-remorque descend la route côtière. Dans sa remorque : les contenus, les maquettes, les accès, les objectifs. Un projet bien mené est d'abord une affaire de logistique : rien ne doit manquer le jour où l'on commence.",
    cam: [[-48, 7, 58], [-14, 2, 36]], from: [0, -1.5, 0, 0.995], fov: 38, exposure: 1.0, fog: "#dde3e6", density: 0.0024, key: "#fff0d8", rim: "#9ec2ff", sky: "#8db8e3", ground: "#cbc2ae" },
  { n: "02", label: "Fondations", tag: "Terrassement", title: "Les fondations", group: "S1_Site",
    text: "Terrassement, coffrage, dalle en béton. Côté code, ce sont l'architecture, le dépôt Git, les environnements et l'intégration continue. Une fois le projet livré, on ne les voit plus, mais tout repose dessus.",
    cam: [[-46, 26, 60], [-4, 3, -2]], from: [0, -3, 0, 0.99], fov: 38, exposure: 1.0, fog: "#d6e0e8", density: 0.0024, key: "#fff1dc", rim: "#9ec2ff", sky: "#83b2e2", ground: "#c9c0ab" },
  { n: "03", label: "Charpente", tag: "Gros œuvre", title: "La charpente", group: "S2_Structure",
    text: "Portique après portique, l'ossature se dresse. C'est le design system, les composants et le routage : la structure qui garde chaque page cohérente, accessible et rapide à charger.",
    cam: [[40, 20, 50], [0, 6, 0]], from: [0, -9, 0, 0.99], fov: 36, exposure: 1.0, fog: "#dfe7ee", density: 0.0022, key: "#ffffff", rim: "#9ec2ff", sky: "#79abe0", ground: "#cfc6b2" },
  { n: "04", label: "Serveurs", tag: "Installation", title: "La salle des machines", group: "S3_Systems",
    text: "Les baies se remplissent, les câbles se tirent, la climatisation démarre. API, base de données, authentification, tâches de fond : le back-end prend vie, rangée après rangée.",
    cam: [[4, 6.5, 31], [0, 2.8, -1]], from: [0, -5, 0, 0.99], fov: 48, exposure: 1.05, fog: "#ece2d2", density: 0.003, key: "#ffd9a8", rim: "#7fa4ff", sky: "#9dbbdb", ground: "#cdbb9f" },
  { n: "05", label: "Réseau", tag: "Raccordement", title: "Le raccordement", group: "S4_Network",
    text: "Fibre enterrée, ligne électrique, antenne hertzienne, câble venu de la mer. Une application ne vit jamais seule : elle se branche à ses services, à ses paiements et à ses modèles d'IA.",
    cam: [[15, 6, 42], [0, 1.5, 12]], from: [0, -2.5, 0, 0.98], fov: 40, exposure: 1.05, fog: "#ecdcc6", density: 0.003, key: "#ffe0b8", rim: "#cfe0ff", sky: "#9fbcdc", ground: "#d2c2a8" },
  { n: "06", label: "Océan", tag: "Câble sous-marin", title: "Traverser les océans", group: null,
    text: "Au large, un porte-conteneurs croise la route d'un câble sous-marin. Vos visiteurs sont partout dans le monde : le contenu voyage par ces câbles et doit arriver vite, où qu'ils soient.",
    cam: [[-5, 150, -98], [-5, 0, -130]], from: [0, 0, 0, 1], fov: 42, exposure: 1.05, fog: "#dfe7ec", density: 0.0012, key: "#fff3e0", rim: "#cfe0ff", sky: "#7fb0dd", ground: "#a9bfc9" },
  { n: "07", label: "En ligne", tag: "Mise en service", title: "En ligne.", group: "S5_Live", display: true,
    text: "En fin de journée, le datacenter s'allume. Tests, déploiement, supervision : le projet passe en production, et il tient la charge.",
    cam: [[-6, 9, 66], [-4, 6, 0]], from: [0, -4, 0, 0.99], fov: 42, exposure: 1.1, fog: "#f2e0c8", density: 0.0026, key: "#ffd9a8", rim: "#ffb27a", sky: "#a6bfdc", ground: "#d6c3a6" },
  { n: "08", label: "Coupe", tag: "Plan de coupe", title: "Le plan de coupe", group: null,
    text: "On retire le toit pour voir l'intérieur, comme une maquette d'architecte. Chaque rangée a un rôle, chaque câble une raison d'être : un code lisible se comprend de la même façon, d'un coup d'œil.",
    cam: [[-42, 46, 42], [0, 0, 0]], from: [0, 0, 0, 1], fov: 30, exposure: 1.0, fog: "#e9e7e2", density: 0.002, key: "#ffffff", rim: "#dfe6ff", sky: "#e3e6ea", ground: "#e9e7e2" },
  { n: "09", label: "Visite", tag: "Salle serveurs", title: "Entrez dans la salle", group: null,
    text: "Chaque LED qui clignote correspond à une requête servie. Ce portfolio aussi tourne quelque part, dans une salle comme celle-ci.",
    cam: [[3, 1.8, 6.5], [-4, 1.7, -6]], from: [0, 0, 0, 1], fov: 70, exposure: 2.4, fog: "#dde2e8", density: 0.004, key: "#fff1dc", rim: "#cfe0ff", sky: "#a9c4e0", ground: "#cfd3d8" },
  { n: "10", label: "Épilogue", tag: "Épilogue", title: "Le prochain chantier", group: null,
    text: "Le chantier est livré, le port reprend son rythme. Le prochain projet peut être le vôtre : racontez-moi ce que vous voulez construire.",
    cam: [[-120, 75, 140], [10, 0, -40]], from: [0, 0, 0, 1], fov: 40, exposure: 1.05, fog: "#e6e9ea", density: 0.0012, key: "#fff2dc", rim: "#d6e4ff", sky: "#86b5e2", ground: "#c8c0ad" },
] as const;

export const LAST = STAGES.length - 1;
/** Actes à effets particuliers : mise en service (lumières), plan de coupe (maquette), océan (navire). */
export const ACT = { live: 7, cut: 8, ocean: 6 } as const;

/** Position du récit partagée entre la page (qui l'écrit) et la scène (qui la lit) : f ∈ [0, LAST]. */
export interface Drive { f: number }
