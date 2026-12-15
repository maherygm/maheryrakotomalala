import { useEffect, useRef } from "react";

/** Pastille qui suit le curseur au survol des visuels de projet (souris uniquement). */
export default function CaseCursor({ selector, label }: { selector: string; label: string }) {
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = dot.current;
    if (!el || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, active = false;
    const loop = () => {
      x += (tx - x) * 0.2; y += (ty - y) * 0.2;
      el.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
      raf = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => {
      const on = !!(e.target as Element).closest(selector);
      if (on && !active) { x = tx = e.clientX; y = ty = e.clientY; }
      tx = e.clientX; ty = e.clientY;
      if (on !== active) { active = on; el.classList.toggle("on", on); }
    };
    raf = requestAnimationFrame(loop);
    addEventListener("pointermove", onMove, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener("pointermove", onMove); };
  }, [selector]);

  return <div ref={dot} className="ccur" aria-hidden="true"><span>{label}</span></div>;
}
