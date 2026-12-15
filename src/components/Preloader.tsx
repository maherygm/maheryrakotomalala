import { useEffect, useState } from "react";

const WORDS = ["DESIGN", "BUILD", "SHIP", "POLISH"];

export default function Preloader({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0);
  const [out, setOut] = useState(false);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { onDone(); setOut(true); return; }
    const t0 = performance.now(), dur = 1600;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      setN(Math.round((1 - Math.pow(1 - p, 3)) * 100));
      if (p < 1) raf = requestAnimationFrame(tick);
      else { setOut(true); onDone(); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onDone]);

  return (
    <div className={`pre${out ? " out" : ""}`} aria-hidden="true">
      <span className="pre-l"><i />{WORDS[Math.min(WORDS.length - 1, Math.floor(n / 26))]}</span>
      <span className="pre-n tn">{String(n).padStart(3, "0")}</span>
      <div className="pre-line"><b style={{ transform: `scaleX(${n / 100})` }} /></div>
    </div>
  );
}
