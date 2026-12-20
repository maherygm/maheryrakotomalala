import { useEffect, useRef, useState } from "react";
import { projects } from "../data";
import { GenerativeArt, ScrollTrigger, gsap, useGsapContext } from "../motion";
import { STAGES } from "./bust/acts";

/** Place de la section dans le récit 3D (acts.ts) : avec la 3D, la liste est posée sur la scène et le buste la regarde. */
const ACT = 3;

/**
 * Projets : un index typographique. Grand titre qui défile au scroll, puis une ligne par projet
 * (titres pleins et en contour, en alternance) ; toute la ligne ouvre le site ou le code.
 * Souris : un aperçu suit le curseur et l'illustration du projet survolé s'y dessine.
 * Tactile : le détail est affiché sous chaque titre, la ligne au centre de l'écran s'allume.
 */
export default function Works() {
  const S = STAGES[ACT];
  const root = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const place = useRef<(x: number, y: number, jump: boolean) => void>(() => {});
  const kb = useRef(false); // aperçu ouvert au clavier : la perte du focus le referme
  const [cur, setCur] = useState(-1);

  useGsapContext(root, (motion) => {
    if (!motion) return;
    const sec = root.current!;
    gsap.fromTo(sec.querySelector(".wx-track"), { xPercent: 4 }, {
      xPercent: -36, ease: "none", scrollTrigger: { trigger: sec.querySelector(".wx-marq"), start: "top bottom", end: "bottom top", scrub: true },
    });
    sec.querySelectorAll(".wx-row").forEach((row) => ScrollTrigger.create({ trigger: row, start: "top 50%", end: "bottom 50%", toggleClass: "act" }));
  });

  // aperçu qui suit la souris, amorti ; la boucle ne tourne que pendant qu'il se déplace
  useEffect(() => {
    const el = card.current;
    if (!el || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const tilt = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const tick = () => {
      const dx = tx - x;
      x += dx * 0.16; y += (ty - y) * 0.16;
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${tilt ? Math.max(-6, Math.min(6, dx * 0.04)).toFixed(2) : 0}deg)`;
      raf = Math.abs(dx) + Math.abs(ty - y) > 0.4 ? requestAnimationFrame(tick) : 0;
    };
    place.current = (cx, cy, jump) => {
      const w = el.offsetWidth, h = el.offsetHeight;
      tx = cx + 48 + w > innerWidth - 16 ? cx - 48 - w : cx + 48; // à droite du curseur, à gauche près du bord
      ty = Math.min(Math.max(cy - h / 2, 16), innerHeight - h - 16);
      if (jump) { x = tx; y = ty; }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    return () => { cancelAnimationFrame(raf); place.current = () => {}; };
  }, []);

  return (
    <section ref={root} className="works" id="works" data-act={ACT} aria-labelledby="works-t">
      <h2 id="works-t" className="vh">Projets choisis</h2>
      <div className="wx-marq" aria-hidden>
        <div className="wx-track">
          {[0, 1, 2].map((k) => <span key={k}>Projets <em>choisis</em><i>✦</i></span>)}
        </div>
      </div>
      <div className="wrap">
        <div className="wx-head">
          <p className="wx-k"><i aria-hidden />{S.n} · {S.tag} · {projects.length} projets</p>
          <p className="wx-lead">{S.text}</p>
        </div>
        <ol className="wx-list" onPointerMove={(e) => e.pointerType === "mouse" && place.current(e.clientX, e.clientY, cur < 0)} onPointerLeave={() => setCur(-1)}>
          {projects.map((p, i) => (
            <li key={p.title} className="wx-row">
              <a className="wx-a" href={p.url ?? p.repo} target="_blank" rel="noreferrer"
                onPointerEnter={(e) => e.pointerType === "mouse" && setCur(i)}
                onFocus={(e) => {
                  if (!e.currentTarget.matches(":focus-visible")) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  place.current(r.left + r.width * 0.5, r.top + r.height / 2, cur < 0); setCur(i); kb.current = true;
                }}
                onBlur={() => { if (kb.current) { kb.current = false; setCur(-1); } }}>
                <span className="wx-n mono tn">{String(i + 1).padStart(2, "0")}</span>
                <span className="wx-t">{p.title}</span>
                <span className="wx-m mono">{p.kind}<b>{p.year}</b></span>
                <span className="wx-go" aria-hidden>→</span>
              </a>
              <div className="wx-d">
                <p className="mono wx-sec">{p.sector}</p>
                <p className="wx-desc">{p.desc}</p>
                <ul className="wx-tags">{p.tags.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div ref={card} className={`wx-pv${cur >= 0 ? " on" : ""}`} aria-hidden>
        <div className="wx-pv-in">
          <div className="wx-pv-img">
            {projects.map((p, i) => <GenerativeArt key={p.title} seed={p.title} variant={i} c1={p.c1} c2={p.c2} active={cur === i} className={cur === i ? "cur" : ""} />)}
          </div>
          <div className="wx-pv-tx">
            {projects.map((p, i) => (
              <div key={p.title} className={cur === i ? "cur" : ""}>
                <p className="mono wx-sec">{p.sector}</p>
                <p className="wx-pv-d">{p.desc}</p>
                <p className="mono wx-pv-f"><span>{p.url ? "Voir le site" : "Voir le code"} ↗</span><span>{p.stack}</span></p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
