/**
 * « Les Métamorphoses de Mahery » : un récit en dix livres, d'après Ovide, autour d'un seul objet, mon buste en toge (public/models/bust.glb).
 * De l'aube à la nuit : le hero est le livre I, III les travaux, VII la méthode (le buste sort d'un bloc), IX le CV (la colonne) ; les autres sont des blocs
 * transparents (StoryAct) glissés entre les sections. La scène 3D, fixe derrière la page, interpole caméra, décor et lumière d'un livre au suivant (BustScene).
 */
export const MODEL = "/models/bust.glb";
export const DRACO = "/draco/";

type V3 = readonly [number, number, number];
export type Shot = readonly [V3, V3];
export interface Act {
  n: string; label: string; tag: string;
  /** ancre de la section (par défaut « acte-NN ») */
  id?: string;
  /** « | » marque un retour à la ligne du titre */
  title: string; text: string;
  /** côté du texte ; sur grand écran, le buste occupe l'autre moitié (center : il reste au milieu) */
  side: "left" | "right" | "center";
  /** caméra : [position, cible] en mètres (buste : 0,92 m, pied en y = 0, visage vers +z) ; tall : cadrage des écrans hauts */
  cam: Shot; tall?: Shot; fov: number; spin: number;
  /** marbre visible, tracé de l'architecte, or, poussière, poussière en orbite, feuilles (0 → 1) */
  solid: number; lines: number; gold: number; points: number; scatter: number; leaves: number;
  /** ciel : zénith, milieu, horizon ; wall : mur peint à fresque (panneau, cadre, filet), absent en plein air */
  sky: readonly [string, string, string]; wall?: readonly [string, string, string];
  /** soleil ou lampe : couleur, intensité, position ; ambiance : haut, bas, intensité ; contre-jours gauche et droit */
  key: readonly [string, number, V3]; amb: readonly [string, string, number]; rim: readonly [string, string, number];
  /** couleur de la poussière */
  dust: string;
}

const base = { solid: 1, lines: 0, gold: 0, points: 0, scatter: 0, leaves: 0, spin: 0 };
const DAWN = ["#4f7ea6", "#c9bdc0", "#f4bb92"] as const, NIGHT = ["#050a1c", "#0c1836", "#2a3560"] as const;

export const STAGES: Act[] = [
  { ...base, n: "00", label: "L'aube", tag: "Prologue", title: "Mahery Rakotomalala", text: "", side: "center",
    cam: [[0, 0.5, 4.75], [0, 0.69, 0]], tall: [[0, 0.36, 5.15], [0, 0.5, 0]], fov: 32, sky: DAWN,
    key: ["#ffdeb7", 3.6, [-2.5, 1.35, 2.8]], amb: ["#cdd3de", "#baaca0", 2.5], rim: ["#ffb27a", "#a8c4ff", 0.5], dust: "#fff1d8" },
  { ...base, n: "01", label: "Janus", tag: "Full stack", title: "Deux visages,|une seule tête.", side: "left",
    text: "Janus gardait les portes de Rome : un visage vers la rue, l'autre vers la maison. Un développeur full stack fait pareil. Un visage pour l'interface, l'autre pour le serveur.",
    cam: [[0, 0.66, 2.15], [0, 0.6, 0]], fov: 28, spin: -Math.PI / 2, sky: DAWN, wall: ["#97261a", "#1b110e", "#e0a63c"],
    key: ["#ffe3c0", 3.4, [-1.7, 1.9, 2.2]], amb: ["#ffd9c0", "#6a1d12", 1.1], rim: ["#ffb25a", "#6f9dff", 2.6], dust: "#ffd9a0" },
  { ...base, n: "02", label: "Vitruve", tag: "Architecture", title: "Solide, utile,|beau.", side: "right",
    text: "Il y a deux mille ans, Vitruve demandait trois qualités à un bâtiment. Je demande les mêmes à un logiciel : un code qui tient, un produit qui sert, une interface qu'on a plaisir à regarder.",
    cam: [[0, 0.68, 2.3], [0, 0.6, 0]], fov: 28, lines: 1, sky: DAWN, wall: ["#e6dcca", "#a8321f", "#c98a2b"],
    key: ["#fff2de", 3.0, [-1.4, 2.2, 2.4]], amb: ["#ffffff", "#e6d2b8", 2.6], rim: ["#fff0d8", "#dfe8ff", 0.6], dust: "#a8321f" },
  // pas un StoryAct : la section Travaux elle-même (Works), une frise de huit reliefs le long du même mur ; la caméra la parcourt (frieze.ts)
  { ...base, n: "03", label: "Les travaux", tag: "Huit projets", title: "Hercule en fit douze.|J'en suis à huit.", side: "right", id: "works",
    text: "Une lampe à la main, longez la frise : chaque relief raconte un projet.",
    cam: [[0, 0.62, 1.62], [0, 0.62, -0.86]], fov: 34, sky: DAWN, wall: ["#1a1512", "#7d2013", "#c98a2b"],
    key: ["#ffd9ab", 0.35, [-1.5, 2.2, 2.0]], amb: ["#8a7a6c", "#2a1a12", 0.5], rim: ["#ffb25a", "#6f86b8", 0.4], dust: "#ffd9a0" },
  { ...base, n: "04", label: "La Sibylle", tag: "Intelligence artificielle", title: "Retrouver|la bonne|feuille.", side: "left",
    text: "La Sibylle écrivait ses réponses sur des feuilles, et le vent les dispersait. Un RAG fait le chemin inverse : parmi des milliers de feuilles, il retrouve la bonne, puis il répond. J'en construis, avec des agents et des assistants.",
    cam: [[0.25, 0.7, 2.5], [0, 0.55, 0]], fov: 30, spin: 0.35, solid: 0, leaves: 1, sky: NIGHT, wall: ["#12302a", "#0b1a17", "#c98a2b"],
    key: ["#ffd08a", 2.3, [-1.2, 2.4, 1.8]], amb: ["#4f8f80", "#0c1f1a", 0.7], rim: ["#ffb25a", "#5fd0b0", 1.4], dust: "#f0b867" },
  { ...base, n: "05", label: "L'arc", tag: "Assemblage", title: "Chaque pierre|à sa place.", side: "right",
    text: "Dans un arc romain, chaque pierre tient les autres. Interface, API, base de données, modèles d'IA, déploiement : je taille les pierres, je les assemble, et je pose la clé de voûte.",
    cam: [[-0.9, 0.42, 4.5], [0, 0.42, 0]], tall: [[-0.8, 0.45, 7], [0, -0.3, 0]], fov: 30, spin: -0.15, sky: ["#1d5fa8", "#4f9fd6", "#d8e8ec"],
    key: ["#fff0d2", 3.9, [-2.4, 2.6, 2.4]], amb: ["#a8d0f0", "#cdb594", 2.3], rim: ["#fff0d8", "#8fc4ff", 0.8], dust: "#fff4e0" },
  // la section Méthode (Process) : le bloc est posé sur l'étagère de l'atelier ; chaque étape a sa rotation (BustScene)
  { ...base, n: "06", label: "Pygmalion", tag: "Méthode", title: "Un sculpteur|aima sa statue.|Elle prit vie.", side: "left", id: "methode",
    text: "Pygmalion ne l'a pas obtenue par magie, mais par la méthode. La mienne tient en quatre temps, empruntés aux orateurs romains.",
    cam: [[0, 0.72, 3.1], [0, 0.46, 0]], fov: 30, spin: -0.5, sky: DAWN, wall: ["#c98d33", "#7a2616", "#f2e2c2"],
    key: ["#fff0d6", 3.7, [-1.8, 2.3, 2.3]], amb: ["#ffe6c0", "#8a4a1c", 1.5], rim: ["#ffd9a0", "#c8dcff", 0.8], dust: "#fff4e0" },
  { ...base, n: "07", label: "Midas", tag: "Finition", title: "Tout changer|en or ne|suffit pas.", side: "left",
    text: "Midas changeait tout ce qu'il touchait en or, même son pain : c'était beau, et inutilisable. Je garde l'or pour la fin. Tests, performance, accessibilité, animations : un site doit briller et servir.",
    cam: [[-0.5, 0.5, 2.0], [0, 0.6, 0]], fov: 30, spin: -0.25, gold: 1, sky: NIGHT, wall: ["#120d0a", "#2a1408", "#c98a2b"],
    key: ["#ffdcae", 3.0, [-1.6, 2.2, 1.9]], amb: ["#6a4a2a", "#1a0e06", 0.6], rim: ["#ffb25a", "#ffcf90", 2.4], dust: "#ffcf80" },
  // la section CV (Resume) : la colonne qui se grave ; la caméra monte d'un livre à chaque tour (column.ts)
  { ...base, n: "08", label: "La colonne", tag: "Parcours", title: "La course|d'une vie.", side: "left", id: "resume",
    text: "Curriculum vitæ : en latin, la course d'une vie. Trajan fit graver la sienne en spirale autour d'une colonne. Voici la mienne. Tout y est vrai, sauf les monstres.",
    cam: [[0, 0.7, 3.1], [0, 0.7, 0]], fov: 30, sky: ["#2a1a44", "#8a3f5a", "#f0935a"],
    key: ["#ffc890", 3.6, [-2.6, 1.0, 2.2]], amb: ["#b08ac0", "#7a4a3a", 1.5], rim: ["#ff9a5a", "#8a6fd0", 1.2], dust: "#ffd9a0" },
  { ...base, n: "09", label: "Les étoiles", tag: "Épilogue", title: "Le prochain|livre est|le vôtre.", side: "center",
    text: "À la fin, les héros montent au ciel. Hercule y a sa constellation : quatre étoiles en son centre s'appellent la Clé de voûte. Racontez-moi ce que vous voulez bâtir, je reviens avec un plan clair et une proposition.",
    cam: [[0, 0.5, 4.75], [0, 0.69, 0]], tall: [[0, 0.36, 5.15], [0, 0.5, 0]], fov: 32, spin: 0, sky: NIGHT,
    key: ["#8fb0ff", 0.5, [2.0, 3.2, 1.4]], amb: ["#2a3c70", "#5a2c14", 0.7], rim: ["#ff8a3a", "#ff8a3a", 3.4], dust: "#ffe2b0" },
];

export const LAST = STAGES.length - 1;
/** Dans une section à étapes, part de l'étape pendant laquelle la caméra tient la pose : le texte s'y lit, puis s'efface quand elle repart. */
export const HOLD = 0.64;
/** Livres qui ont leur propre décor : les travaux, l'arc, la méthode, la colonne. */
export const FRIEZE = 3, ARCH = 5, CARVE = 6, COLUMN = 8;

/**
 * Position du récit partagée entre la page (qui l'écrit) et la scène (qui la lit) : f ∈ [0, LAST] ;
 * p[i] : avancement dans l'acte i, une unité par étape ([data-step]), ou de 0 à 1 s'il n'en a pas.
 */
export interface Drive { f: number; p: number[] }

/** Lien préchargeur ↔ scène : ready = buste chargé (événement « story:ready ») ; go = le préchargeur s'est retiré, l'intro peut jouer. */
export const intro = { ready: false, go: false };
