import { useEffect, useRef } from "react";
import { isLowPower, onReducedChange, prefersReduced } from "../useReducedMotion";

const RAMP = " .:-=+*#%@";

/**
 * Fond ASCII discret : champ de bruit (sommes de sinus) rendu en caractères monospace sur <canvas>.
 * Perf : ~20 fps plafonnés, cellules plus grandes sur mobile, pause hors écran/onglet masqué, 1 image fixe si mouvement réduit.
 * Personnalisation : RAMP (caractères), cell (taille), color, fps.
 */
export default function AsciiField({ color = "14,14,14", cell, fps = 20 }: { color?: string; cell?: number; fps?: number }) {
  const cv = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = cv.current; if (!canvas) return;
    const ctx = canvas.getContext("2d"); if (!ctx) return;
    const size = cell ?? (isLowPower() ? 18 : 13);
    let cols = 0, rows = 0, raf = 0, visible = true, last = 0, w = 0, h = 0;

    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight; if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio, 1.5);
      canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / (size * 0.62)); rows = Math.ceil(h / size);
      ctx.font = `${size}px "Spline Sans Mono", ui-monospace, monospace`; ctx.textBaseline = "top";
      draw(performance.now());
    };
    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      const k = t / 1000;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const v = (Math.sin(x * 0.18 + k * 0.9) + Math.sin(y * 0.27 - k * 0.7) + Math.sin((x + y) * 0.11 + k * 0.5) + 3) / 6;
        const i = Math.floor(v * v * (RAMP.length - 1) * 1.6);
        if (i <= 0) continue;
        ctx.fillStyle = `rgba(${color},${0.1 + Math.min(i, 9) * 0.05})`;
        ctx.fillText(RAMP[Math.min(i, RAMP.length - 1)], x * size * 0.62, y * size);
      }
    };
    const loop = (t: number) => {
      raf = 0;
      if (t - last >= 1000 / fps) { last = t; draw(t); }
      schedule();
    };
    const running = () => visible && !document.hidden && !prefersReduced();
    const schedule = () => { if (!raf && running()) raf = requestAnimationFrame(loop); };

    const ro = new ResizeObserver(resize); ro.observe(canvas); resize();
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); });
    io.observe(canvas);
    const onVis = () => schedule();
    document.addEventListener("visibilitychange", onVis);
    const off = onReducedChange((r) => { if (r) { cancelAnimationFrame(raf); raf = 0; draw(0); } else schedule(); });
    if (prefersReduced()) draw(0); else schedule();

    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); off(); document.removeEventListener("visibilitychange", onVis); };
  }, [color, cell, fps]);

  return <canvas ref={cv} className="ascii" aria-hidden="true" />;
}
