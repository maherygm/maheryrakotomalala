import { useEffect, useState } from "react";
import { prefersReduced } from "../motion";
import { roman } from "../roman";
import { intro } from "./bust/acts";

const TIPS = ["On allume les lampes", "On réveille les dieux", "On accorde les lyres", "Janus tourne la clé"];

/**
 * Les portes de bronze du temple de Janus. Compteur romain de 2,4 s au moins ; il attend à XCII que la scène 3D signale « story:ready » (7 s au plus),
 * puis les battants s'ouvrent et l'intro du buste se joue (intro.go).
 */
export default function Preloader({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(1);
  const [step, setStep] = useState<"load" | "open" | "gone">(() => (prefersReduced() ? "gone" : "load"));

  useEffect(() => {
    if (prefersReduced()) { intro.go = true; onDone(); return; }
    let ready = intro.ready, raf = 0;
    const timers: number[] = [], onReady = () => { ready = true; };
    addEventListener("story:ready", onReady);
    timers.push(window.setTimeout(onReady, 7000)); // réseau ou machine lente : l'affiche du hero tient lieu de scène en attendant
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 2400), v = Math.max(1, Math.round(Math.min(1 - Math.pow(1 - p, 2.6), ready ? 1 : 0.92) * 100));
      setN(v);
      if (v < 100) { raf = requestAnimationFrame(tick); return; }
      timers.push(window.setTimeout(() => { setStep("open"); intro.go = true; onDone(); }, 420), window.setTimeout(() => setStep("gone"), 2700));
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); removeEventListener("story:ready", onReady); };
  }, [onDone]);

  if (step === "gone") return null;
  return (
    <div className={`pre ${step}`} role="progressbar" aria-label="Chargement de la page" aria-valuemin={0} aria-valuemax={100} aria-valuenow={n}>
      <div className="pre-d pre-l"><i /></div>
      <div className="pre-d pre-r"><i /></div>
      <div className="pre-c" aria-hidden>
        <b>{roman(n)}</b>
        <p key={Math.min(3, Math.floor(n / 25))}>{TIPS[Math.min(3, Math.floor(n / 25))]}</p>
      </div>
    </div>
  );
}
