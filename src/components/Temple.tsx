import { useRef, type CSSProperties } from "react";
import { GITHUB, REPOS, platforms } from "../data";
import { EASE, gsap, useGsapContext } from "../motion";

const cols = [...platforms].sort((a, b) => b[1] - a[1]);
const OFFER = [
  ["Ce que je fais", "Du développement front-end et full stack, et des applications d'IA générative : RAG, agents et assistants."],
  ["Comment", "React, Angular et TypeScript côté interface ; Node, NestJS, Spring Boot et LangChain côté API et IA."],
  ["Ce que vous obtenez", "Une interface rapide, lisible sur chaque écran, au code propre (POO, SOLID, MVC)."],
] as const;

/** Un fût : chaque tambour est un peu plus étroit que celui qui le porte (unité : largeur du premier tambour). */
function shaft(n: number) {
  let y = 0;
  const drums = Array.from({ length: n }, (_, i) => { const s = 1 - 0.011 * i, d = { s, y }; y += 0.42 * s; return d; });
  return { drums, top: { s: 1 - 0.011 * n, y } };
}
const place = ({ s, y }: { s: number; y: number }, i = 0) => ({ "--s": s, "--y": y.toFixed(3), "--i": i }) as CSSProperties;

/**
 * Six colonnes en ruine, comme à Delphes : une par langage, un tambour de pierre par dépôt public, sur trois marches qui portent l'essentiel.
 * À l'arrivée, les marches glissent en place, puis les tambours tombent un à un. Survol ou focus : la colonne s'éclaire, le lien ouvre ses dépôts.
 */
export default function Temple() {
  const root = useRef<HTMLDivElement>(null);
  useGsapContext(root, (motion) => {
    if (!motion) return;
    const q = gsap.utils.selector(root);
    const tl = gsap.timeline({ scrollTrigger: { trigger: q(".tp-base")[0], start: "top 90%", once: true } });
    tl.from(q(".tp-s").reverse(), { xPercent: (i) => (i % 2 ? -9 : 9), autoAlpha: 0, duration: 1, ease: EASE.out, stagger: 0.13 }, 0)
      .from(q(".tp-names"), { autoAlpha: 0, y: -14, duration: 0.5, ease: "power2.in" }, 0.5);
    q(".tp-col").forEach((col, c) => {
      const drums = col.querySelectorAll(".tp-d"), t0 = 0.75 + c * 0.07;
      tl.from(drums, { y: () => -innerHeight * 0.75, duration: 0.5, ease: "power2.in", stagger: 0.062 }, t0)
        .from(drums, { autoAlpha: 0, duration: 0.08, stagger: 0.062 }, t0)
        .from(col.querySelector(".tp-v"), { autoAlpha: 0, y: 14, duration: 0.6, ease: EASE.out }, t0 + 0.45 + drums.length * 0.062);
    });
  });

  return (
    <div ref={root} className="tp wrap">
      <p className="tp-cap">{REPOS} dépôts publics, un tambour de pierre pour chacun.</p>
      <ul className="tp-cols">
        {cols.map(([name, n], c) => {
          const { drums, top } = shaft(n);
          return (
            <li key={name}>
              <a className="tp-col" href={`${GITHUB}?tab=repositories&language=${name.split(" ")[0].toLowerCase()}`} target="_blank" rel="noreferrer"
                aria-label={`${name} : ${n} dépôts publics sur GitHub`} style={{ "--h": top.y.toFixed(3) } as CSSProperties}>
                <span className="tp-shaft" aria-hidden>
                  {drums.map((d, i) => <i key={i} className={`tp-d d${(i * 2 + c) % 3}`} style={place(d, i)} />)}
                  {c === 0 && <i className="tp-d tp-capital" style={place(top, n)} />}
                </span>
                <span className="tp-v" aria-hidden>{n}</span>
              </a>
            </li>
          );
        })}
      </ul>
      <div className="tp-base">
        <ul className="tp-names" aria-hidden>{cols.map(([name]) => <li key={name}>{name}</li>)}</ul>
        {OFFER.map(([t, p]) => <div key={t} className="tp-s"><h3>{t}</h3><p>{p}</p></div>)}
      </div>
    </div>
  );
}
