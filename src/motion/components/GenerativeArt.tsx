import { useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "../gsap";
import { useGsapContext } from "../useGsapContext";
import { DIST, PALETTE } from "../tokens";

export type ArtVariant = "orbits" | "waves" | "rays" | "net" | "blobs";
const VARIANTS: ArtVariant[] = ["orbits", "waves", "rays", "net", "blobs"];

/* PRNG déterministe : une même graine donne toujours le même dessin. */
function hash(s: string) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const W = 400, H = 300;
const f = (n: number) => +n.toFixed(1);

interface Shape { d: string; w: number; ink: boolean; fill?: boolean }

function build(variant: ArtVariant, r: () => number): Shape[] {
  const out: Shape[] = [];
  const cx = W * (0.35 + r() * 0.3), cy = H * (0.35 + r() * 0.3);
  if (variant === "orbits") {
    const n = 6 + Math.floor(r() * 3);
    for (let i = 1; i <= n; i++) {
      const rad = i * (16 + r() * 8);
      out.push({ d: `M${f(cx - rad)} ${f(cy)}a${f(rad)} ${f(rad)} 0 1 0 ${f(rad * 2)} 0a${f(rad)} ${f(rad)} 0 1 0 ${f(-rad * 2)} 0`, w: 1.4, ink: i % 3 !== 0 });
      const a = r() * 6.28;
      out.push({ d: `M${f(cx + Math.cos(a) * rad)} ${f(cy + Math.sin(a) * rad)}h.1`, w: 9 + r() * 7, ink: false });
    }
  } else if (variant === "waves") {
    const n = 9;
    for (let i = 0; i < n; i++) {
      const y0 = 30 + i * 27, amp = 8 + r() * 22, ph = r() * 6.28, fr = 0.015 + r() * 0.02;
      let d = "";
      for (let x = -10; x <= W + 10; x += 10) d += `${x === -10 ? "M" : "L"}${x} ${f(y0 + Math.sin(x * fr * 6.28 + ph) * amp)}`;
      out.push({ d, w: 1.4, ink: i % 4 !== 0 });
    }
  } else if (variant === "rays") {
    const n = 26;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + r() * 0.1, r0 = 20 + r() * 30, r1 = 90 + r() * 170;
      out.push({ d: `M${f(cx + Math.cos(a) * r0)} ${f(cy + Math.sin(a) * r0)}L${f(cx + Math.cos(a) * r1)} ${f(cy + Math.sin(a) * r1)}`, w: 1.3, ink: i % 5 !== 0 });
    }
    out.push({ d: `M${f(cx - 22)} ${f(cy)}a22 22 0 1 0 44 0a22 22 0 1 0 -44 0`, w: 1.6, ink: false, fill: true });
  } else if (variant === "net") {
    const pts = Array.from({ length: 14 }, () => [30 + r() * (W - 60), 24 + r() * (H - 48)]);
    pts.forEach((p, i) => {
      const near = pts.map((q, j) => ({ j, d: Math.hypot(p[0] - q[0], p[1] - q[1]) })).filter(o => o.j > i).sort((a, b) => a.d - b.d).slice(0, 2);
      near.forEach(o => out.push({ d: `M${f(p[0])} ${f(p[1])}L${f(pts[o.j][0])} ${f(pts[o.j][1])}`, w: 1.2, ink: true }));
      out.push({ d: `M${f(p[0])} ${f(p[1])}h.1`, w: 7 + r() * 9, ink: i % 4 !== 0 });
    });
  } else {
    for (let b = 0; b < 3; b++) {
      const bx = W * (0.2 + r() * 0.6), by = H * (0.25 + r() * 0.5), base = 40 + r() * 50, k = 5 + Math.floor(r() * 3), ph = r() * 6.28;
      let d = "";
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * 6.28, rad = base * (1 + 0.28 * Math.sin(a * k + ph) + 0.1 * Math.sin(a * 2 + b));
        d += `${i ? "L" : "M"}${f(bx + Math.cos(a) * rad)} ${f(by + Math.sin(a) * rad)}`;
      }
      out.push({ d: d + "Z", w: 1.5, ink: b !== 1, fill: b === 1 });
    }
  }
  return out;
}

interface Props {
  seed: string; variant?: ArtVariant | number;
  c1?: string; c2?: string; ink?: string; accent?: string;
  /** vrai/faux pilote le tracé ; si absent, il se déclenche à l'entrée dans le viewport */
  active?: boolean;
  /** léger parallaxe de l'illustration au scroll (ignoré si mouvement réduit) */
  parallax?: boolean;
  className?: string;
}

/**
 * Illustration vectorielle procédurale, tracée (stroke-dashoffset) à l'apparition.
 * Personnalisation : seed = forme, variant = famille, c1/c2 = fond, ink/accent = traits.
 */
export default function GenerativeArt({ seed, variant, c1 = "#16130f", c2 = "#0e0c0a", ink = "rgba(242,237,228,.5)", accent = PALETTE.accent, active, parallax, className = "" }: Props) {
  const v: ArtVariant = typeof variant === "number" ? VARIANTS[variant % VARIANTS.length] : variant ?? VARIANTS[hash(seed) % VARIANTS.length];
  const shapes = useMemo(() => build(v, rng(hash(seed + v))), [seed, v]);
  const root = useRef<SVGSVGElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const gid = useMemo(() => "g" + hash(seed + c1 + c2).toString(36), [seed, c1, c2]);

  useEffect(() => {
    if (active !== undefined) return;
    const el = root.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.25 });
    io.observe(el); return () => io.disconnect();
  }, [active]);

  useGsapContext(wrap, (motion) => {
    if (!parallax || !motion) return;
    gsap.fromTo(wrap.current!, { yPercent: -DIST.parallax }, {
      yPercent: DIST.parallax, ease: "none",
      scrollTrigger: { trigger: wrap.current!.parentElement, start: "top bottom", end: "bottom top", scrub: true },
    });
  }, [parallax]);

  const on = active ?? seen;
  const svg = (
    <svg ref={root} className={`ga ${on ? "on" : ""} ${className}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true" focusable="false">
      <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={c1} /><stop offset="1" stopColor={c2} /></linearGradient></defs>
      <rect width={W} height={H} fill={`url(#${gid})`} />
      {shapes.map((s, i) => (
        <path key={i} d={s.d} pathLength={1} className={s.fill ? "d f" : "d"} style={{ ["--k" as string]: i, ["--o" as string]: 0.22 }}
          stroke={s.ink ? ink : accent} strokeWidth={s.w} fill={s.fill ? accent : "none"} />
      ))}
    </svg>
  );
  return parallax ? <div ref={wrap} className="ga-wrap">{svg}</div> : svg;
}
