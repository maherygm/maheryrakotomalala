import { Component, Suspense, useCallback, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor, useProgress } from "@react-three/drei";
import * as THREE from "three";
import { ScrollTrigger, useReducedMotion } from "../../motion";
import Post from "../world/Post";
import { useAmbient } from "../world/useAmbient";
import { detectTier, type Tier } from "../world/world";
import BuildScene from "./BuildScene";
import { LAST, STAGES, type Drive } from "./build";

/**
 * Scène 3D fixe derrière toute la page : elle se montre à travers les actes (StoryAct, blocs transparents)
 * et suit le scroll de la page d'un acte à l'autre. Les sections de contenu, opaques, la recouvrent entre deux actes.
 * Garde-fous : mouvement réduit / WebGL absent / .glb manquant → rien ici, les actes restent des bandes de texte.
 */

type Knot = [y: number, f: number]; // y : centre de l'écran (px, repère document)

/** Part de la hauteur d'écran, de part et d'autre du centre d'un acte, où le plan reste immobile (le temps de lire). */
const HOLD = 0.2;

/** f = i au centre du bloc i (tenu sur ± HOLD écran), i ± 0,5 quand il entre / sort de l'écran ; constant tant qu'une section le recouvre. */
function knotsFor(spans: [top: number, bot: number][], vh: number): Knot[] {
  const k: Knot[] = [], hold = HOLD * vh;
  spans.forEach(([top, bot], i) => {
    const enter = top - vh / 2, prev = k[k.length - 1], mid = (top + bot) / 2;
    if (prev && prev[0] >= enter) prev[0] = (prev[0] + enter) / 2; // deux actes collés : une seule jonction à i - 0,5
    else k.push([enter, i - 0.5]);
    k.push([mid - hold, i], [mid + hold, i], [bot + vh / 2, i + 0.5]);
  });
  return k;
}
function measure(blocks: HTMLElement[]): Knot[] {
  const y0 = scrollY;
  return knotsFor(blocks.map((b) => { const r = b.getBoundingClientRect(); return [r.top + y0, r.bottom + y0]; }), innerHeight);
}
function fAt(k: Knot[], y: number) {
  if (!k.length) return 0;
  let f = y <= k[0][0] ? k[0][1] : k[k.length - 1][1];
  for (let j = 1; j < k.length && y > k[0][0]; j++) {
    if (y < k[j][0]) { const [ya, fa] = k[j - 1], [yb, fb] = k[j]; f = fa + ((fb - fa) * (y - ya)) / Math.max(1, yb - ya); break; }
  }
  return THREE.MathUtils.clamp(f, 0, LAST);
}
// auto-vérification : deux actes collés de deux écrans → jonction unique à 0,5, plan tenu autour de chaque centre
{
  const k = knotsFor([[0, 200], [200, 400]], 100);
  console.assert(fAt(k, 200) === 0.5 && fAt(k, 85) === 0 && fAt(k, 115) === 0 && fAt(k, 160) === 0.25 && fAt(k, 300) === 1 && fAt(k, -50) === 0,
    "PageStory3D : jonction et plans tenus des actes");
}

function Driver({ drive, knots }: { drive: MutableRefObject<Drive>; knots: MutableRefObject<Knot[]> }) {
  useFrame(() => { drive.current.f = fAt(knots.current, scrollY + innerHeight / 2); }, -1); // avant la scène et la caméra
  return null;
}

function LoadBar() {
  const { progress, active } = useProgress();
  if (!active && progress >= 100) return null;
  return (
    <div className="wn-load" role="status" aria-live="polite">
      <span>Chargement du chantier… {Math.round(progress)}%</span>
      <i style={{ transform: `scaleX(${progress / 100})` }} />
    </div>
  );
}

class Guard extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.warn("PageStory3D : repli 2D", e); this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function PageStory3D() {
  const reduced = useReducedMotion();
  const [broken, setBroken] = useState(() => !document.createElement("canvas").getContext("webgl2"));
  const [tier, setTier] = useState<Tier>(detectTier);
  const [live, setLive] = useState(false); // un acte est à l'écran : on rend la scène
  const [hud, setHud] = useState(false);   // la scène occupe toute la zone du HUD : on le montre
  const [act, setAct] = useState(0);
  const drive = useRef<Drive>({ f: 0 });
  const knots = useRef<Knot[]>([]);
  const pct = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const ui = useRef<HTMLDivElement>(null);
  const shownPct = useRef(-1);
  const sound = useAmbient();
  const on = !reduced && !broken;

  useEffect(() => {
    if (!on) return;
    const blocks = [...document.querySelectorAll<HTMLElement>(".sa")];
    if (!blocks.length) return;
    const html = document.documentElement;
    html.classList.add("ps-3d");
    ScrollTrigger.refresh(); // les actes passent à 180vh : tous les déclencheurs de la page en dessous se décalent
    // HUD : seulement quand la scène occupe toute la zone où il est dessiné, sinon il recouvre le hero ou une section
    const spans: [number, number][] = [];
    let zone = innerHeight * 0.45; // haut de la zone du HUD (px depuis le haut de l'écran)
    const check = () => { const a = scrollY + zone, b = scrollY + innerHeight; setHud(spans.some(([t, B]) => t <= a && B >= b)); };
    const remeasure = () => {
      knots.current = measure(blocks);
      spans.length = 0;
      for (const el of blocks) { // actes collés (07-08, 09-10) = une seule bande
        const r = el.getBoundingClientRect(), t = r.top + scrollY, B = r.bottom + scrollY, p = spans[spans.length - 1];
        if (p && t - p[1] < 2) p[1] = B; else spans.push([t, B]);
      }
      const tops = [...(ui.current?.querySelectorAll<HTMLElement>(".wn-chap, .wn-hud") ?? [])].map((e) => e.getBoundingClientRect().top);
      if (tops.length) zone = Math.min(...tops) - 16;
      check();
    };
    const ro = new ResizeObserver(remeasure);
    ro.observe(document.body);
    addEventListener("resize", remeasure);
    addEventListener("scroll", check, { passive: true });
    const watch = (set: (v: boolean) => void, rootMargin: string) => {
      const seen = new Set<Element>();
      const io = new IntersectionObserver((es) => {
        for (const e of es) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); }
        set(seen.size > 0);
      }, { rootMargin });
      blocks.forEach((b) => io.observe(b));
      return io;
    };
    const ios = [watch(setLive, "0px")];
    remeasure();
    return () => { ro.disconnect(); removeEventListener("resize", remeasure); removeEventListener("scroll", check); ios.forEach((io) => io.disconnect()); html.classList.remove("ps-3d"); ScrollTrigger.refresh(); };
  }, [on]);

  // HUD : écrit directement dans le DOM (pas de re-render React à chaque image)
  const onProgress = useCallback((o: number) => {
    const v = Math.round(o * 100);
    if (v !== shownPct.current && pct.current) { shownPct.current = v; pct.current.textContent = String(v).padStart(3, "0"); }
    if (fill.current) fill.current.style.transform = `scaleX(${o})`;
  }, []);
  const onFlash = useCallback((a: number) => { if (flash.current) flash.current.style.opacity = String(a); }, []);
  const degrade = useCallback(() => setTier((t) => (t === "high" ? "mid" : "low")), []);
  const fail = useCallback(() => setBroken(true), []);

  if (!on) return null;
  const S = STAGES[act];
  return (
    <>
      <div className={`ps-stage${live ? " on" : ""}`} aria-hidden>
        <Guard onError={fail}>
          <Canvas
            shadows={tier !== "low" && "percentage"} dpr={tier === "low" ? [1, 1] : [1, 1.5]} frameloop={live ? "always" : "never"}
            camera={{ fov: 34, near: 0.5, far: 1500, position: [0, 230, 120] }}
            gl={{ antialias: tier === "low", powerPreference: "high-performance", toneMapping: THREE.NeutralToneMapping }}
          >
            <PerformanceMonitor onDecline={degrade} flipflops={2} />
            <Driver drive={drive} knots={knots} />
            <Suspense fallback={null}>
              <BuildScene tier={tier} drive={drive} onAct={setAct} onProgress={onProgress} onFlash={onFlash} />
            </Suspense>
            {tier !== "low" && <Post tier={tier} />}
          </Canvas>
        </Guard>
        <div className="ps-flash" ref={flash} />
      </div>

      <div ref={ui} className={`ps-ui${hud && live ? " on" : ""}`}>
        <LoadBar />
        <div className="wn-hud" aria-hidden>
          <div className="wn-hud-pct"><span ref={pct}>000</span><small>%</small></div>
          <div className="wn-hud-stage"><small>Acte {S.n} / {STAGES[LAST].n}</small><b>{S.label}</b></div>
          <div className="wn-hud-bar"><i ref={fill} /></div>
        </div>
        <nav className="wn-chap" aria-label="Actes du récit">
          {STAGES.map((s, i) => (
            <a key={s.n} href={`#acte-${s.n}`} className={act === i ? "on" : ""} aria-current={act === i ? "step" : undefined}>
              <b>{s.n}</b><span>{s.label}</span>
            </a>
          ))}
        </nav>
        <button type="button" className="wn-snd" onClick={sound.toggle} aria-pressed={sound.on} aria-label={sound.on ? "Couper l'ambiance sonore" : "Activer l'ambiance sonore"}>
          {sound.on ? "Son · on" : "Son · off"}
        </button>
      </div>
    </>
  );
}
