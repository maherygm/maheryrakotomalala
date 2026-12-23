import { useRef, useState } from "react";
import { GITHUB, REPOS, platforms } from "../data";
import { EASE, gsap, useGsapContext } from "../motion";
import { lapis, roman } from "../roman";

const OFFER = [
  ["Ce que je fais", "Du développement front-end et full stack, et des applications d'IA générative : RAG, agents et assistants."],
  ["Comment", "React, Angular et TypeScript côté interface ; Node, NestJS, Spring Boot et LangChain côté API et IA."],
  ["Ce que vous obtenez", "Une interface rapide, lisible sur chaque écran, au code propre (POO, SOLID, MVC)."],
] as const;

/** Les arches du rendu (public/rome/aqueduc.webp, repère 1000 × 451), rang par rang : nombre, première arche [x0, x1], pas, naissance de l'arc, sol. */
const RANKS = [[16, 35.9, 71.6, 59.5, 82.3, 115], [16, 27.4, 71.8, 60.05, 167.9, 238.7], [8, 29.7, 121.8, 121.21, 328.5, 432.7]] as const;
const ARCHES = RANKS.flatMap(([n, a, b, step, y, bot]) => Array.from({ length: n }, (_, i) => { const x0 = a + i * step, r = (b - a) / 2; return `M${x0.toFixed(1)} ${bot}V${y}a${r} ${r} 0 0 1 ${2 * r} 0V${bot}Z`; }));
/** Une arche par dépôt public : les langages les plus présents portent l'eau en haut. */
const langs = [...platforms].sort((a, b) => b[1] - a[1]).map(([name, n], i, all) => { const from = all.slice(0, i).reduce((s, l) => s + l[1], 0); return { name, n, arches: ARCHES.slice(from, from + n) }; });
console.assert(ARCHES.length === REPOS, "Aqueduct : une arche par dépôt, à redessiner si leur nombre change");

/** L'aqueduc : quarante arches pour quarante dépôts publics. Survol ou focus d'un langage : la lumière passe dans ses arches ; le lien ouvre ses dépôts. */
export default function Aqueduct() {
  const root = useRef<HTMLDivElement>(null), [lit, setLit] = useState(-1);
  useGsapContext(root, (motion) => {
    if (!motion) return;
    const q = gsap.utils.selector(root);
    // écran haut : le pont dépasse de l'écran, on le longe en défilant (--x, lu aussi par son reflet)
    const over = () => Math.min(0, innerWidth - q(".aq-pont")[0].offsetWidth);
    gsap.fromTo(root.current, { "--x": "0px" }, { "--x": () => `${over()}px`, ease: "none", scrollTrigger: { trigger: q(".aq-pont")[0], start: "top 70%", end: "bottom 30%", scrub: 0.4, invalidateOnRefresh: true } });
    gsap.fromTo(q(".aq-pont"), { yPercent: 7 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "center center", scrub: true } });
    gsap.timeline({ scrollTrigger: { trigger: q(".aq-pont")[0], start: "top 62%", once: true } }) // le jour se lève : les arches s'allument une à une, puis l'eau les laisse
      .fromTo(q(".aq-arc path"), { opacity: 0 }, { opacity: 1, duration: 0.25, stagger: 0.028, ease: "power2.out" })
      .to(q(".aq-arc path"), { opacity: 0, duration: 0.9, stagger: 0.02, ease: EASE.out, clearProps: "opacity" }, 1.5);
  });

  return (
    <div ref={root} className="aq clair">
      <div className="aq-ciel">
        <h2 className="titre wrap" aria-label={`${REPOS} dépôts publics, une arche pour chacun.`}><span aria-hidden>{roman(REPOS)} {lapis("dépôts publics,")}</span><span aria-hidden>{lapis("une arche pour chacun.")}</span></h2>
        <div className="aq-pont" aria-hidden onPointerLeave={() => setLit(-1)}>
          <img src="/rome/aqueduc.webp" srcSet="/rome/aqueduc-s.webp 1100w, /rome/aqueduc.webp 2240w" sizes="(max-aspect-ratio:11/10) 170vw, 94vw" alt="" width={2240} height={1010} loading="lazy" decoding="async" />
          <svg viewBox="0 0 1000 451">
            <linearGradient id="aq-g" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ff9a3c" stopOpacity=".42" /><stop offset="1" stopColor="#ffdc9a" stopOpacity=".96" /></linearGradient>
            {langs.map((l, i) => <g key={l.name} className={`aq-arc${lit === i ? " on" : ""}`} onPointerEnter={() => setLit(i)}>{l.arches.map((d) => <path key={d} d={d} />)}</g>)}
          </svg>
        </div>
        <div className="aq-eau" aria-hidden />
      </div>
      <ul className="aq-noms wrap">
        {langs.map((l, i) => (
          <li key={l.name}>
            <a className={lit === i ? "on" : ""} href={`${GITHUB}?tab=repositories&language=${l.name.split(" ")[0].toLowerCase()}`} target="_blank" rel="noreferrer" aria-label={`${l.name} : ${l.n} dépôts publics sur GitHub`}
              onPointerEnter={() => setLit(i)} onPointerLeave={() => setLit(-1)} onFocus={() => setLit(i)} onBlur={() => setLit(-1)}>
              <b>{roman(l.n)}</b>{l.name}
            </a>
          </li>
        ))}
      </ul>
      <div className="aq-stele"><div className="wrap">{OFFER.map(([t, p]) => <div key={t}><h3>{t}</h3><p>{p}</p></div>)}</div></div>
    </div>
  );
}
