import { useEffect, useRef } from "react";
import Figure from "./Figure";

/** Nom en lettres + figure 3D qui suit le curseur (lerp rAF). */
export default function HeroStage({ name, ready }: { name: string; ready: boolean }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, visible = true, hasPointer = false;

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      hasPointer = true;
      el.style.setProperty("--gx", `${((e.clientX - r.left) / r.width) * 100}%`);
      el.style.setProperty("--gy", `${((e.clientY - r.top) / r.height) * 100}%`);
    };
    const loop = (t: number) => {
      if (visible) {
        if (!hasPointer) { tx = Math.sin(t / 2200) * 0.35; ty = Math.cos(t / 3100) * 0.12; }
        x += (tx - x) * 0.075; y += (ty - y) * 0.075;
        el.style.setProperty("--nx", x.toFixed(4));
        el.style.setProperty("--ny", y.toFixed(4));
      }
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(el);
    window.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener("pointermove", onMove); };
  }, []);

  return (
    <div ref={box} className={`stage${ready ? " ready" : ""}`}>
      <div className="ah-glow" /><div className="ah-haze" />
      <span className="ah-tag open" aria-hidden="true">&lt;h1&gt;</span>
      <h1 className="ah-name" aria-label={name}>
        {[...name].map((c, i) => <span key={i} aria-hidden="true" style={{ ["--i" as string]: i }}>{c}</span>)}
      </h1>
      <span className="ah-tag close" aria-hidden="true">&lt;/h1&gt;</span>
      <Figure />
    </div>
  );
}
