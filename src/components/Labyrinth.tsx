/** Pas entre deux couloirs (unités du dessin). */
const D = 22;

/**
 * Le labyrinthe de Cnossos à sept couloirs, celui des monnaies et des murs : un seul chemin, de l'entrée au centre, sans impasse.
 * On trace le chemin ; les murs sont les bords de son couloir. Ordre des couloirs (1 : dehors, 8 : le centre) : 3 2 1 4 7 6 5 8.
 */
function thread() {
  const R = (k: number) => (10 - k) * D, order = [3, 2, 1, 4, 7, 6, 5, 8], P: [number, number][] = [[0, 11.4 * D], [0, R(3) + D]];
  // demi-largeur du passage laissé en bas, à droite (s = 1) et à gauche (s = -1), pour loger les demi-tours
  const gap = (s: number, k: number) => (k > (s > 0 ? 4 : 3) ? 2.35 : s > 0 ? 2.6 : k === 3 ? 1.3 : 1.55) * D;
  const end = (s: number, k: number) => Math.PI / 2 - s * Math.asin(Math.min(0.98, gap(s, k) / R(k))); // angle où le couloir k s'arrête (π/2 : en bas)
  const add = (x: number, y: number) => { P.push([x, y]); };
  // quart de tour de l'entrée vers le troisième couloir, par la gauche
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); add(-gap(-1, 3) * (1 - Math.cos(a)), R(3) + D - (R(3) + D - R(3) * Math.sin(end(-1, 3))) * Math.sin(a)); }
  order.forEach((k, i) => {
    if (k === 8) return add(0, 0);
    const s = i % 2 ? -1 : 1, a = end(-s, k), b = end(s, k), from = s > 0 ? a : a + (a < Math.PI / 2 ? 2 * Math.PI : 0), to = s > 0 ? b + 2 * Math.PI : b;
    for (let j = 0; j <= 90; j++) { const t = from + ((to - from) * j) / 90; add(R(k) * Math.cos(t), R(k) * Math.sin(t)); }
    // demi-tour vers le couloir suivant : un demi-cercle entre les deux bouts
    const n = order[i + 1], x0 = R(k) * Math.cos(to), y0 = R(k) * Math.sin(to), e = end(s, n), x1 = n === 8 ? 1.6 * D : R(n) * Math.cos(e), y1 = n === 8 ? 1.3 * D : R(n) * Math.sin(e);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, ux = (x0 - x1) / 2, uy = (y0 - y1) / 2, turn = Math.sign(uy) * s;
    for (let j = 1; j < 14; j++) { const t = (Math.PI * j) / 14; add(cx + ux * Math.cos(t) - uy * Math.sin(t) * turn, cy + uy * Math.cos(t) + ux * Math.sin(t) * turn); }
  });
  // la main tremble un peu : c'est un graffito
  return "M" + P.map(([x, y], i) => `${(x + Math.sin(i * 1.7) * 0.7).toFixed(1)} ${(y + Math.sin(i * 2.3 + 1) * 0.7).toFixed(1)}`).join("L");
}
const PATH = thread();

/** p : longueur de fil déroulée, de 0 à 1. */
export default function Labyrinth({ p }: { p: number }) {
  const r = 9.7 * D;
  return (
    <svg className="laby" viewBox={`${-r} ${-r} ${2 * r} ${2 * r + 40}`} aria-hidden>
      <mask id="laby-m" maskUnits="userSpaceOnUse" x={-r} y={-r} width={2 * r} height={2 * r + 40}>
        <path d={PATH} stroke="#fff" strokeWidth={D + 2.6} /><path d={PATH} stroke="#000" strokeWidth={D - 2.6} />
      </mask>
      <rect className="laby-mur" x={-r} y={-r} width={2 * r} height={2 * r + 40} mask="url(#laby-m)" />
      <path className="laby-fil" d={PATH} pathLength={1} style={{ strokeDashoffset: 1 - p }} />
      <circle className={`laby-c${p >= 1 ? " on" : ""}`} r={7} />
    </svg>
  );
}
