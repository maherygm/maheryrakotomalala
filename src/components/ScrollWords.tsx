import { useEffect, useRef } from "react";

/** Titre dont les mots passent du gris à l'encre au fil du scroll. */
export default function ScrollWords({ text }: { text: string }) {
  const root = useRef<HTMLHeadingElement>(null);
  const words = text.split(" ");

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const spans = Array.from(el.querySelectorAll("span"));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      spans.forEach(s => s.classList.add("on"));
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = innerHeight;
      // 0 quand le titre entre par le bas (85 % de l'écran), 1 quand il atteint 35 %
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.5)));
      const n = Math.round(p * spans.length);
      spans.forEach((s, i) => s.classList.toggle("on", i < n));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); };
  }, []);

  return (
    <h2 ref={root} className="sw" aria-label={text}>
      {words.map((w, i) => <span key={i} aria-hidden="true">{w}{i < words.length - 1 ? " " : ""}</span>)}
    </h2>
  );
}
