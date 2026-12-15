/**
 * Tokens de mouvement : UNE seule source de vérité côté JS.
 * Les mêmes valeurs existent côté CSS dans motion.css (--m-*). Modifier ici ET là.
 *
 * Personnalisation rapide :
 *  - plus lent / plus rapide : multipliez SPEED (1 = défaut, 0.7 = plus vif, 1.4 = plus posé)
 *  - plus de relief : DIST.rise
 */
export const SPEED = 1;
const s = (n: number) => +(n * SPEED).toFixed(3);

export const DUR = {
  micro: s(0.18), // hover, press
  ui: s(0.3),     // transitions de vue, tiroirs
  reveal: s(0.9), // apparition de titres et blocs
  draw: s(1.2),   // tracés SVG
  fade: 0.18,     // alternative réduite : fondu seul (jamais ralenti)
} as const;

/** Courbes enregistrées dans gsap.ts via CustomEase (mêmes valeurs que motion.css). */
export const EASE = {
  out: "mOut",     // cubic-bezier(0.23, 1, 0.32, 1)  : entrées
  inOut: "mInOut", // cubic-bezier(0.77, 0, 0.175, 1) : déplacements à l'écran
} as const;
export const BEZIER = { out: "0.23,1,0.32,1", inOut: "0.77,0,0.175,1" } as const;

export const STAGGER = { lines: s(0.09), items: s(0.07), draw: s(0.06) } as const;
export const DIST = { rise: 32, parallax: 6 } as const; // px / % de déplacement
export const SCROLL_START = "top 86%";

/** Palette partagée par les visuels génératifs, la 3D et l'ASCII. */
export const PALETTE = { ink: "#0e0e0e", accent: "#ff4d1f", orange: "#e98a33", cream: "#fdf7f1" } as const;
