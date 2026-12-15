import { useEffect, useState } from "react";

const STAGES = [
  { at: 0, label: "INIT", tip: "Préparation de l'expérience" },
  { at: 12, label: "LOAD", tip: "Chargement des polices" },
  { at: 28, label: "DESIGN", tip: "Composition du hero" },
  { at: 48, label: "BUILD", tip: "Assemblage des sections" },
  { at: 68, label: "MOTION", tip: "Calibrage des animations" },
  { at: 86, label: "POLISH", tip: "Finitions visuelles" },
  { at: 98, label: "READY", tip: "Bienvenue" },
] as const;

function stageFor(n: number): (typeof STAGES)[number] {
  let s: (typeof STAGES)[number] = STAGES[0];
  for (const st of STAGES) if (n >= st.at) s = st;
  return s;
}

export default function Preloader({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0);
  const [out, setOut] = useState(false);
  const [hold, setHold] = useState(false);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onDone();
      setOut(true);
      return;
    }
    const t0 = performance.now();
    const dur = 3200;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      // ease-out cubic, with a soft dwell near the end
      const eased = 1 - Math.pow(1 - p, 2.6);
      const val = Math.round(eased * 100);
      setN(val);
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setHold(true);
        setTimeout(() => {
          setOut(true);
          onDone();
        }, 420);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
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
