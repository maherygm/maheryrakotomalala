import { useId, useMemo, type PointerEvent } from "react";
import { useTall } from "../hooks";

/**
 * Dalle de marbre noir : elle se brise puis se répare à l'or dans l'intro ; la même revient pour le contact, où un sceau d'or remplace l'éclat perdu.
 * La cassure est un petit graphe (sommets V, éclats F). Chaque arête n'est déchiquetée qu'une fois : deux éclats voisins s'emboîtent exactement.
 */
type P = [x: number, y: number];
/** Où placer le point d'impact (0–1), et le rapport largeur / hauteur de la dalle. */
export type Seat = [x: number, y: number, ratio: number];

// repère 0–1, dalle en largeur ; en hauteur, x et y sont échangés. 16, 17, 18 : le petit éclat arraché au point d'impact.
// Les fêlures horizontales passent entre les deux phrases gravées (y ≈ .4 à .62), pour ne pas barrer les lettres.
const V: P[] = [
  [0, 0], [1, 0], [1, 1], [0, 1], [0.29, 0], [0.72, 0], [1, 0.3], [1, 0.59], [0.76, 1], [0.47, 1], [0.15, 1], [0, 0.52],
  [0.31, 0.43], [0.44, 0.6], [0.82, 0.55], [0.17, 0.65], [0.6, 0.4], [0.68, 0.45], [0.61, 0.53],
];
const F = [
  [0, 4, 12, 11], [4, 5, 16, 12], [5, 1, 6, 17, 16], [17, 6, 7, 14], [14, 7, 2, 8], [18, 17, 14, 8, 9, 13],
  [12, 16, 18, 13, 15], [11, 12, 15, 10, 3], [15, 13, 9, 10], [16, 17, 18],
];

const rng = (s: number) => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
const border = (a: P, b: P) => [0, 1].some((k) => a[k] === b[k] && (a[k] === 0 || a[k] === 1));

/** Ligne brisée de a à b, par déplacement des milieux ; A = largeur / hauteur de la dalle, pour des dents régulières à l'écran. */
function crack(a: P, b: P, A: number, rnd: () => number): P[] {
  let pts: P[] = [a, b];
  for (let amp = 0.17, l = 0; l < 4; l++, amp *= 0.72) pts = pts.flatMap((p, i): P[] => {
    const q = pts[i + 1];
    if (!q) return [p];
    const dx = q[0] - p[0], dy = q[1] - p[1], m = 0.35 + rnd() * 0.3, k = (rnd() - 0.5) * amp;
    return [p, [p[0] + dx * m - (dy * k) / A, p[1] + dy * m + dx * A * k]];
  });
  return pts;
}

export interface Break { tall: boolean; hit: P; shards: { x: number; y: number; w: number; h: number; clip: string; c: P }[]; gold: string; line: string }

function build(tall: boolean, seat?: Seat): Break {
  // en hauteur, le texte occupe le haut et le bas : les fêlures se resserrent vers le milieu
  const A = seat?.[2] ?? (tall ? 0.58 : 2.05), mid = (x: number) => (x % 1 ? 0.5 + (x - 0.5) * 0.55 : x);
  let v = V.map(([x, y]): P => (tall ? [y, mid(x)] : [x, y]));
  const heart = (): P => [(v[16][0] + v[17][0] + v[18][0]) / 3, (v[16][1] + v[17][1] + v[18][1]) / 3];
  if (seat) { // une puissance par axe amène l'impact sous le sceau sans bouger les bords (0 et 1)
    const h = heart(), k = [0, 1].map((a) => Math.log(seat[a]) / Math.log(h[a]));
    v = v.map(([x, y]): P => [x ** k[0], y ** k[1]]);
  }
  const cracks = new Map<string, P[]>();
  const edge = (a: number, b: number): P[] => {
    const lo = Math.min(a, b), hi = Math.max(a, b);
    if (border(v[lo], v[hi])) return [v[a], v[b]];
    const key = `${lo}-${hi}`, e = cracks.get(key) ?? crack(v[lo], v[hi], A, rng(lo * 97 + hi));
    cracks.set(key, e);
    return a < b ? e : [...e].reverse();
  };
  let area = 0;
  const shards = F.map((f) => {
    const pts = f.flatMap((a, i) => edge(a, f[(i + 1) % f.length]).slice(0, -1));
    area += Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    const c: P = [xs.reduce((a, b) => a + b) / xs.length, ys.reduce((a, b) => a + b) / ys.length];
    return { x, y, w, h, c, clip: `polygon(${pts.map((p) => `${(((p[0] - x) / w) * 100).toFixed(2)}% ${(((p[1] - y) / h) * 100).toFixed(2)}%`).join()})` };
  });
  console.assert(Math.abs(area - 1) < 1e-6, "Slab : les éclats doivent recouvrir exactement la dalle");

  // filets d'or : rubans d'épaisseur irrégulière, plus larges aux croisements, comme de la laque coulée
  const xy = (p: P) => `${(p[0] * 100).toFixed(2)} ${(p[1] * 100).toFixed(2)}`, rnd = rng(7);
  let gold = "", line = "";
  cracks.forEach((e) => {
    const L: P[] = [], R: P[] = [];
    e.forEach((p, i) => {
      const a = e[Math.max(0, i - 1)], b = e[Math.min(e.length - 1, i + 1)], dx = (b[0] - a[0]) * A, dy = b[1] - a[1], n = Math.hypot(dx, dy);
      const t = (tall ? 0.0026 : 0.0024) * (i === 0 || i === e.length - 1 ? 2.1 : 0.5 + rnd() * 1.15);
      L.push([p[0] - (dy / n) * t / A, p[1] + (dx / n) * t]); R.push([p[0] + (dy / n) * t / A, p[1] - (dx / n) * t]);
    });
    gold += `M${[...L, ...R.reverse()].map(xy).join("L")}Z`;
    line += `M${e.map(xy).join("L")}`;
  });
  return { tall, shards, gold, line, hit: heart() };
}

/** La cassure pour l'orientation de l'écran ; elle change si l'on tourne le téléphone (ou si le sceau se déplace). */
export function useBreak(seat?: Seat): Break {
  const tall = useTall();
  return useMemo(() => build(tall, seat), [tall, seat]);
}

export const pct = (v: number) => `${(v * 100).toFixed(3)}%`;

/** Le reflet de la lampe suit la souris. */
export const shine = (e: PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", pct((e.clientX - r.left) / r.width));
  e.currentTarget.style.setProperty("--my", pct((e.clientY - r.top) / r.height));
};

/** Réseau d'or posé sur la dalle. */
export function Seams({ b }: { b: Break }) {
  const id = useId();
  return (
    <svg className="sl-seam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          {["#8f5f25", "#f6d592", "#c98f43", "#fbe6b4", "#a8712f", "#efc67d", "#8f5f25"].map((c, i) => <stop key={i} offset={i / 6} stopColor={c} />)}
        </linearGradient>
      </defs>
      <path d={b.gold} fill={`url(#${id})`} />
      <path d={b.line} className="sl-shine" />
    </svg>
  );
}
