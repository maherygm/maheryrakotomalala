import { useEffect, useState } from "react";
import { intro } from "./bust/acts";

const STAGES = [
  { at: 0, label: "INIT", tip: "Préparation de la scène" },
  { at: 14, label: "MODÈLE", tip: "Chargement du buste" },
  { at: 34, label: "LUMIÈRE", tip: "Réglage du projecteur" },
  { at: 56, label: "MATIÈRE", tip: "Plâtre, or et points" },
  { at: 76, label: "MOTION", tip: "Calibrage des animations" },
  { at: 90, label: "FOCUS", tip: "Mise au point" },
  { at: 100, label: "PRÊT", tip: "Bienvenue" },
] as const;

function stageFor(n: number): (typeof STAGES)[number] {
  let s: (typeof STAGES)[number] = STAGES[0];
  for (const st of STAGES) if (n >= st.at) s = st;
  return s;
}

/**
 * Compteur de 2,4 s minimum ; il se bloque à 92 % tant que la scène 3D n'a pas signalé « story:ready » (10 s au plus),
 * puis se retire et lance l'intro du buste (intro.go).
 */
export default function Preloader({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0);
  const [out, setOut] = useState(false);
  const [hold, setHold] = useState(false);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      intro.go = true;
      onDone();
      setOut(true);
      return;
    }
    let ready = intro.ready, raf = 0, timer = 0;
    const onReady = () => { ready = true; };
    addEventListener("story:ready", onReady);
    const giveUp = window.setTimeout(onReady, 10000); // réseau lent : la page n'attend pas la 3D indéfiniment
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 2400);
      const val = Math.round(Math.min(1 - Math.pow(1 - p, 2.6), ready ? 1 : 0.92) * 100);
      setN(val);
      if (val < 100) { raf = requestAnimationFrame(tick); return; }
      setHold(true);
      timer = window.setTimeout(() => { setOut(true); intro.go = true; onDone(); }, 380);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); clearTimeout(giveUp); removeEventListener("story:ready", onReady); };
  }, [onDone]);

  const stage = stageFor(n);
  const pct = String(n).padStart(3, "0");

  return (
    <div
      className={`pre${out ? " out" : ""}${hold ? " hold" : ""}`}
      role="status"
      aria-live="polite"
      aria-busy={!out}
      aria-label={`Chargement ${n} pour cent`}
    >
      <div className="pre-top">
        <span className="pre-l">
          <i className="pre-pulse" />
          <span className="pre-stage" key={stage.label}>{stage.label}</span>
        </span>
        <span className="pre-n tn">{pct}</span>
      </div>

      <div className="pre-mid">
        <p className="pre-brand">Mahery</p>
        <p className="pre-tip" key={stage.tip}>{stage.tip}</p>
        <ul className="pre-steps" aria-hidden="true">
          {STAGES.map((s) => (
            <li key={s.label} className={n >= s.at ? "on" : ""}>{s.label}</li>
          ))}
        </ul>
      </div>

      <div className="pre-bot">
        <div className="pre-line" aria-hidden="true">
          <b style={{ transform: `scaleX(${n / 100})` }} />
        </div>
        <div className="pre-meta">
          <span>Portfolio 2026</span>
          <span className="tn">{pct}%</span>
        </div>
      </div>
    </div>
  );
}
