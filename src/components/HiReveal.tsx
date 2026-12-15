import { useEffect, useRef } from "react";

type Part = { text: string; em?: boolean };

/** Révélation mot-à-mot (kinetic typography) + Caveat. aria-label conserve le texte pour les lecteurs d'écran. */
export default function HiReveal({ parts, label }: { parts: Part[]; label: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("hi-ready");
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("hi-ready");
          io.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  let i = 0;
  return (
    <p ref={ref} className="ah-hi" aria-label={label}>
      {parts.map((p, pi) => {
        const words = p.text.split(/(\s+)/);
        return words.map((w, wi) => {
          if (/^\s+$/.test(w)) return <span key={`${pi}-${wi}`}>{w}</span>;
          const delay = i++;
          const inner = p.em ? <em>{w}</em> : w;
          return (
            <span key={`${pi}-${wi}`} className="hi-w" aria-hidden="true" style={{ ["--hi" as string]: delay }}>
              <span>{inner}</span>
            </span>
          );
        });
      })}
    </p>
  );
}
