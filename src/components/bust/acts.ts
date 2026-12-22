/**
 * « L'anatomie d'un développeur » : un récit en 10 actes autour d'un seul objet, mon buste sculpté (public/models/bust.glb).
 * L'acte 00 est le hero, 03 les projets, 06 la méthode (le buste sort d'un bloc de marbre), 08 le CV (il devient une amphore) ;
 * les autres sont des blocs transparents (StoryAct) glissés entre les sections.
 * La scène 3D, fixe derrière la page, interpole caméra, matière et lumière d'un acte au suivant (voir BustScene).
 */
export const MODEL = "/models/bust.glb";
export const DRACO = "/draco/";

type V3 = readonly [number, number, number];
export interface Act {
  n: string; label: string; tag: string;
  /** ancre de la section (par défaut « acte-NN ») */
  id?: string;
  /** « | » marque un retour à la ligne du titre */
  title: string; text: string;
  /** côté du texte ; sur grand écran, le buste occupe l'autre moitié */
  side: "left" | "right";
  /** caméra : [position, cible] en mètres (le buste mesure 0,92 m, pied en y = 0, visage vers +z) */
  cam: readonly [V3, V3]; fov: number;
  /** plâtre visible, courbes de niveau, or poli, nuage de points, points en orbite (0 → 1) ; rotation du buste (rad) */
  solid: number; lines: number; gold: number; points: number; scatter: number; spin: number;
  /** fond, projecteur, contre-jour */
  bg: string; key: string; rim: string;
}

export const STAGES: Act[] = [
  { n: "00", label: "Mahery", tag: "Prologue", title: "Mahery Rakotomalala", text: "", side: "left",
    cam: [[0, 0.6, 2.75], [0, 0.5, 0]], fov: 30, solid: 1, lines: 0, gold: 0, points: 0, scatter: 0, spin: 0,
    bg: "#0a0908", key: "#ffe2bf", rim: "#ffb35c" },
  { n: "01", label: "Le regard", tag: "Observer", title: "Regarder|de plus près.", side: "left",
    text: "Avant d'écrire une ligne de code, j'observe : qui va utiliser l'interface, ce qui bloque, ce qui compte vraiment. Un bon produit commence toujours par une bonne question.",
    cam: [[0.62, 0.78, 1.05], [0.02, 0.69, 0.04]], fov: 24, solid: 1, lines: 0, gold: 0, points: 0, scatter: 0, spin: 0.25,
    bg: "#0a0908", key: "#ffe0b8", rim: "#ffb35c" },
  { n: "02", label: "Structure", tag: "Architecture", title: "Sous|la surface.", side: "right",
    text: "Sous chaque interface, une structure : composants, état, routes, données. On ne la voit pas, mais c'est elle qui rend un produit rapide, accessible et simple à faire évoluer.",
    cam: [[-2.2, 0.72, 0.7], [0, 0.54, 0]], fov: 28, solid: 1, lines: 1, gold: 0, points: 0, scatter: 0, spin: -0.2,
    bg: "#05070b", key: "#b9d1ff", rim: "#5f8cff" },
  // pas un StoryAct : la section Projets elle-même (Works), posée sur la scène ; le buste en contre-jour, de trois quarts, regarde la liste
  { n: "03", label: "Projets", tag: "Réalisations", title: "Projets|choisis.", side: "left", id: "works",
    text: "Huit projets, du front-end à l'IA générative. Chaque ligne ouvre le site en ligne ou son code.",
    cam: [[0.55, 0.95, 5.4], [0, 0.48, 0]], fov: 28, solid: 1, lines: 0, gold: 0, points: 0, scatter: 0, spin: -0.6,
    bg: "#070605", key: "#3f332a", rim: "#ffb35c" },
  { n: "04", label: "Données", tag: "Intelligence artificielle", title: "Tout devient|des points.", side: "left",
    text: "Pour une IA, un texte, une image ou ce visage ne sont que des points dans un espace de vecteurs. Je construis des RAG, des agents et des assistants qui y retrouvent le sens.",
    cam: [[0.3, 0.72, 2.3], [0, 0.52, 0]], fov: 30, solid: 0, lines: 0, gold: 0, points: 1, scatter: 0, spin: 0.5,
    bg: "#070608", key: "#ffd9a0", rim: "#ffc06b" },
  { n: "05", label: "Full stack", tag: "Assemblage", title: "Chaque pièce|à sa place.", side: "right",
    text: "Interface, API, base de données, modèles d'IA, déploiement : en full stack, chaque pièce a son rôle. Je les dessine, je les assemble, et je sais où chacune se branche.",
    cam: [[1.2, 1.35, 2.1], [0, 0.48, 0]], fov: 36, solid: 0.78, lines: 0, gold: 0, points: 1, scatter: 1, spin: 0.9,
    bg: "#060607", key: "#ffd9a0", rim: "#9fb4ff" },
  // la section Méthode (Process) : le bloc est posé au sol, sous une lumière plus frontale ; chaque étape a sa rotation (BustScene)
  { n: "06", label: "Méthode", tag: "Quatre étapes", title: "Du premier échange|à la mise en ligne.", side: "left", id: "methode",
    text: "Une méthode simple en quatre étapes, avec des points de validation réguliers.",
    cam: [[0, 0.62, 3.25], [0, 0.2, 0]], fov: 30, solid: 1, lines: 0, gold: 0, points: 0, scatter: 0, spin: -0.5,
    bg: "#0a0908", key: "#ffe6c8", rim: "#ffb35c" },
  { n: "07", label: "Finition", tag: "Qualité", title: "Poli jusqu'au|dernier détail.", side: "left",
    text: "Tests, performance, accessibilité, animations : tout se joue dans les derniers pourcents. Je livre des interfaces finies, pas des maquettes qui marchent à peu près.",
    cam: [[-0.85, 0.32, 1.55], [0, 0.62, 0]], fov: 30, solid: 1, lines: 0, gold: 1, points: 0, scatter: 0, spin: -0.3,
    bg: "#0c0906", key: "#ffd6a0", rim: "#ff9f4a" },
  // la section CV (Resume) : l'amphore qui raconte le parcours ; elle tourne d'un tableau par chant (BustScene)
  { n: "08", label: "Mon CV", tag: "Parcours", title: "L'Odyssée|de Mahery.", side: "left", id: "resume",
    text: "Mon CV, raconté comme un conte grec. Tout y est vrai, sauf les monstres.",
    cam: [[0, 0.74, 2.75], [0, 0.5, 0]], fov: 30, solid: 1, lines: 0, gold: 0, points: 0, scatter: 0, spin: -0.52,
    bg: "#0a0706", key: "#ffe0b8", rim: "#ff9f5a" },
  { n: "09", label: "À vous", tag: "Épilogue", title: "La suite|s'écrit à deux.", side: "left",
    text: "Le prochain chapitre peut être le vôtre. Racontez-moi ce que vous voulez construire : je reviens vers vous avec un plan clair et une proposition.",
    cam: [[0, 0.95, 3.6], [0, 0.52, 0]], fov: 32, solid: 1, lines: 0, gold: 1, points: 0.85, scatter: 1, spin: -2 * Math.PI, // le vase a presque fait un tour : il le finit
    bg: "#050506", key: "#ffe2bf", rim: "#ffb35c" },
];

export const LAST = STAGES.length - 1;
/** Les deux actes découpés en étapes : la méthode et le CV. */
export const CARVE = 6, VASE = 8;

/**
 * Position du récit partagée entre la page (qui l'écrit) et la scène (qui la lit) : f ∈ [0, LAST] ;
 * p[i] : avancement dans l'acte i, une unité par étape ([data-step]), ou de 0 à 1 s'il n'en a pas.
 */
export interface Drive { f: number; p: number[] }

/** Lien préchargeur ↔ scène : ready = buste chargé (événement « story:ready ») ; go = le préchargeur s'est retiré, l'intro peut jouer. */
export const intro = { ready: false, go: false };
