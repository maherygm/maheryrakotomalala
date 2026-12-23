import { useRef, useState, type CSSProperties } from "react";
import { projects } from "../data";
import { ScrollTrigger, SplitText, gsap, splitWords, useGsapContext } from "../motion";
import { lapis, roman } from "../roman";
import { FRIEZE, HOLD, STAGES } from "./bust/acts";

/**
 * Livre IV : huit projets, huit reliefs le long du même mur. Avec la 3D, la caméra longe la frise et une lampe suit le pointeur (frieze.ts) ;
 * chaque [data-step] donne sa position à la scène (Drive.p) et son texte se lit à côté du relief. Sans 3D : les mêmes reliefs, en images.
 */
export default function Works() {
  const S = STAGES[FRIEZE], root = useRef<HTMLElement>(null), [cur, setCur] = useState(0);

  useGsapContext(root, (motion) => {
    const splits: SplitText[] = [];
    root.current!.querySelectorAll<HTMLElement>("[data-step]").forEach((el, k, all) => {
      ScrollTrigger.create({ trigger: el, start: "top 60%", end: "bottom 60%", onToggle: (s) => { if (s.isActive) setCur(k); } });
      if (!motion) return;
      const q = gsap.utils.selector(el), say = splitWords(q(".recit"));
      splits.push(say);
      const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: el, start: "top 50%", end: "bottom 50%", scrub: 0.4 } }) // même horloge que la scène (Drive.p)
        .fromTo(q(".sa-title, h3"), { "--b": 0 }, { "--b": 1, duration: 0.16 }, 0)
        .fromTo(say.words, { opacity: 0.16 }, { opacity: 1, stagger: 0.18 / say.words.length, duration: 0.03 }, 0.08)
        .fromTo(q(".et"), { "--out": 0 }, { "--out": 1, duration: 0.06 }, 0) // lu seulement avec la 3D (html.ps-3d)
        .to(q(".et"), { "--out": 0, duration: 0.12 }, HOLD)
        .set({}, {}, 1);
      if (k === all.length - 1) tl.to(".wk-ix", { autoAlpha: 0, duration: 0.12 }, HOLD); // sinon l'index flotte sur le livre suivant
    });
    return () => splits.forEach((s) => s.revert());
  });

  return (
    <section ref={root} className="pas pas--frise" id={S.id} data-act={FRIEZE} data-cur={cur} aria-labelledby="wk-t">
      <div className="st" data-step>
        <div className="et">
          <p className="sa-kicker"><b>{roman(FRIEZE + 1)}</b><span><span className="vh">Livre {FRIEZE + 1}, </span>{S.tag}</span></p>
          <h2 className="sa-title" id="wk-t" aria-label={S.title.replace(/\|/g, " ")}>{S.title.split("|").map((l) => <span key={l} aria-hidden>{lapis(l)}</span>)}</h2>
          <p className="recit">{S.text}</p>
        </div>
      </div>
      <ol>
        {projects.map((p, i) => (
          <li className="st" key={p.title} id={`travail-${i + 1}`} data-step style={{ "--i": i } as CSSProperties}>
            <article className="et">
              <p className="wk-n" aria-hidden>{roman(i + 1)}</p>
              <h3>{p.title}</h3>
              <p className="wk-k">{p.sector}, {p.year}<br />{p.tags.join(" · ")}</p>
              <p className="recit">{p.desc}</p>
              <p className="sa-cta">
                {p.url && <a className="btn" href={p.url} target="_blank" rel="noreferrer">Voir le site<span className="vh"> {p.title}</span></a>}
                <a className={p.url ? "tl" : "btn"} href={p.repo} target="_blank" rel="noreferrer">Voir le code<span className="vh"> de {p.title}</span></a>
              </p>
            </article>
            <img className="st-img" src={`/rome/metope-${i + 1}.webp`} alt="" width={560} height={560} loading="lazy" decoding="async" />
          </li>
        ))}
      </ol>
      <nav className="wk-ix" aria-label="Aller à un projet">
        {projects.map((p, i) => <a key={p.title} href={`#travail-${i + 1}`} title={p.title} aria-label={p.title} aria-current={cur === i + 1 ? "true" : undefined}>{roman(i + 1)}</a>)}
      </nav>
    </section>
  );
}
