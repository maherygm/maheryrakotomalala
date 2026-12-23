import { Component, Suspense, useCallback, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { ScrollTrigger, useReducedMotion } from "../../motion";
import Post from "../world/Post";
import { useAmbient } from "../world/useAmbient";
import { detectTier, probeGpu, type Tier } from "../world/world";
import BustScene from "../bust/BustScene";
import { LAST, intro, type Drive } from "../bust/acts";

/**
 * Scène 3D fixe derrière toute la page : elle se montre à travers les actes ([data-act] : hero, StoryAct, projets, méthode, CV, blocs transparents)
 * et suit le scroll de la page d'un acte à l'autre. Les sections de contenu (.feuille), opaques et coiffées d'une corniche, la recouvrent entre deux actes.
 * Garde-fous : mouvement réduit / WebGL absent / .glb manquant → rien ici, les actes restent des bandes de texte.
 */

type Knot = [y: number, f: number]; // y : centre de l'écran (px, repère document)

/** Part de la hauteur d'écran sur laquelle le plan se forme après une jonction (et se défait avant la suivante) ; au plus un quart du bloc. */
const RAMP = 0.6;

/** f = i sur tout le bloc i sauf ses bords (le plan est tenu le temps de lire), i ± 0,5 quand il entre / sort de l'écran ; constant tant qu'une section le recouvre. */
function knotsFor(spans: [top: number, bot: number][], vh: number): Knot[] {
  const k: Knot[] = [];
  spans.forEach(([top, bot], i) => {
    const enter = top - vh / 2, prev = k[k.length - 1], r = Math.min(RAMP * vh, (bot - top) / 4);
    if (prev && prev[0] >= enter) prev[0] = (prev[0] + enter) / 2; // deux actes collés : une seule jonction à i - 0,5
    else k.push([enter, i - 0.5]);
    k.push([top + r, i], [bot - r, i], [bot + vh / 2, i + 0.5]);
  });
  return k;
}
/** Repères de la page : les nœuds du récit et, pour chaque acte, le haut de chacune de ses étapes ([data-step]) puis son bas. */
interface Plan { knots: Knot[]; marks: number[][] }
function measure(blocks: HTMLElement[]): Plan {
  const top = (e: Element) => e.getBoundingClientRect().top + scrollY, bot = (e: Element) => e.getBoundingClientRect().bottom + scrollY;
  return {
    knots: knotsFor(blocks.map((b) => [top(b), bot(b)]), innerHeight),
    marks: blocks.map((b) => { const s = [...b.querySelectorAll("[data-step]")]; return s.length ? [...s.map(top), bot(s[s.length - 1])] : [top(b), bot(b)]; }),
  };
}
/** Étape en cours et avancement dans cette étape : 1,5 = au milieu de la deuxième. */
function stepAt(m: number[], y: number) {
  let k = 0;
  while (k < m.length - 2 && y >= m[k + 1]) k++;
  return THREE.MathUtils.clamp(k + (y - m[k]) / Math.max(1, m[k + 1] - m[k]), 0, m.length - 1);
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
  console.assert(fAt(k, 200) === 0.5 && fAt(k, 55) === 0 && fAt(k, 145) === 0 && fAt(k, 175) === 0.25 && fAt(k, 300) === 1 && fAt(k, -50) === 0,
    "PageStory3D : jonction et plans tenus des actes");
  console.assert(stepAt([0, 100, 300], 200) === 1.5 && stepAt([0, 100, 300], -9) === 0 && stepAt([0, 100, 300], 999) === 2, "PageStory3D : étapes d'un acte");
}

function Driver({ drive, plan }: { drive: MutableRefObject<Drive>; plan: MutableRefObject<Plan> }) {
  useFrame(() => { // avant la scène et la caméra
    const y = scrollY + innerHeight / 2, d = drive.current;
    d.f = fAt(plan.current.knots, y);
    plan.current.marks.forEach((m, i) => { d.p[i] = stepAt(m, y); });
  }, -1);
  return null;
}

class Guard extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.warn("PageStory3D : repli 2D", e); this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function PageStory3D() {
  const reduced = useReducedMotion();
  const [broken, setBroken] = useState(() => probeGpu() === null);
  const [tier] = useState<Tier>(detectTier); // fixe : en changer referait toute la scène, au pire moment
  const [slow, setSlow] = useState(0);       // baisses de régime constatées : d'abord sans anticrénelage ni grain, puis en résolution simple
  const [live, setLive] = useState(false); // un acte est à l'écran : on rend la scène
  const [hud, setHud] = useState(false);   // la scène occupe toute la zone du HUD : on le montre
  const [act, setAct] = useState(0);
  const drive = useRef<Drive>({ f: 0, p: [] });
  const plan = useRef<Plan>({ knots: [], marks: [] });
  const ui = useRef<HTMLDivElement>(null);
  const sound = useAmbient();
  const on = !reduced && !broken;

  // pas de 3D : le préchargeur n'attend pas la scène
  useEffect(() => { if (!on) { intro.ready = true; dispatchEvent(new Event("story:ready")); } }, [on]);

  useEffect(() => {
    if (!on) return;
    const blocks = [...document.querySelectorAll<HTMLElement>("[data-act]")];
    if (!blocks.length) return;
    console.assert(blocks.every((b, k) => Number(b.dataset.act) === k), "PageStory3D : data-act doit suivre l'ordre de STAGES");
    const html = document.documentElement;
    html.classList.add("ps-3d");
    const up = () => html.classList.add("ps-up"); // scène chargée : l'affiche du hero s'efface (réseau lent : elle tient lieu de scène jusque-là)
    if (intro.ready) up(); else addEventListener("story:ready", up);
    ScrollTrigger.refresh(); // les actes s'allongent (250vh) : tous les déclencheurs de la page en dessous se décalent
    // HUD : seulement quand la scène occupe toute la zone où il est dessiné, sinon il recouvre le hero ou une section
    const spans: [number, number][] = [];
    let zone = innerHeight * 0.45; // haut de la zone du HUD (px depuis le haut de l'écran)
    const check = () => { const a = scrollY + zone, b = scrollY + innerHeight; setHud(spans.some(([t, B]) => t <= a && B >= b)); };
    const remeasure = () => {
      plan.current = measure(blocks);
      spans.length = 0;
      for (const el of blocks) { // actes collés = une seule bande ; pas de HUD sur la liste des projets
        if (el.id === "works") continue;
        const r = el.getBoundingClientRect(), t = r.top + scrollY, B = r.bottom + scrollY, p = spans[spans.length - 1];
        if (p && t - p[1] < 2) p[1] = B; else spans.push([t, B]);
      }
      const tops = [...(ui.current?.querySelectorAll<HTMLElement>(".wn-snd") ?? [])].map((e) => e.getBoundingClientRect().top);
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
    return () => { ro.disconnect(); removeEventListener("resize", remeasure); removeEventListener("scroll", check); removeEventListener("story:ready", up); ios.forEach((io) => io.disconnect()); html.classList.remove("ps-3d", "ps-up"); ScrollTrigger.refresh(); };
  }, [on]);

  const degrade = useCallback(() => setSlow((n) => n + 1), []);
  const fail = useCallback(() => setBroken(true), []);

  if (!on) return null;
  return (
    <>
      <div className={`ps-stage${live ? " on" : ""}`} aria-hidden>
        <Guard onError={fail}>
          <Canvas
            shadows={tier !== "low" && "percentage"} dpr={tier === "low" || slow > (tier === "high" ? 1 : 0) ? 1 : [1, 1.5]} frameloop={live ? "always" : "never"}
            camera={{ fov: 32, near: 0.05, far: 60, position: [0, 0.5, 4.75] }}
            gl={{ antialias: tier === "low", powerPreference: "high-performance", toneMapping: THREE.NeutralToneMapping }}
          >
            <PerformanceMonitor onDecline={degrade} flipflops={2} />
            <Driver drive={drive} plan={plan} />
            <Suspense fallback={null}>
              <BustScene tier={tier} drive={drive} onAct={setAct} />
            </Suspense>
            {tier !== "low" && <Post tier={slow ? "mid" : tier} />}
          </Canvas>
        </Guard>
      </div>

      {/* le hero (acte 00) a son propre texte : le HUD n'apparaît qu'à partir de l'acte 01 */}
      <div ref={ui} className={`ps-ui${hud && live && act > 0 ? " on" : ""}`}>
        <button type="button" className={`wn-snd${sound.on ? " on" : ""}`} onClick={sound.toggle}>
          {sound.on ? "Couper le son" : "Mettre le son"}
        </button>
      </div>
    </>
  );
}
