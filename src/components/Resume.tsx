import { useRef } from "react";
import { GITHUB, course, fleet } from "../data";
import { EASE, SplitText, gsap, splitWords, useGsapContext } from "../motion";
import { lapis, roman } from "../roman";
import { COLUMN, HOLD, STAGES } from "./bust/acts";

/**
 * Livre IX, le CV : une colonne à la manière de celle de Trajan. Avec la 3D, la caméra monte d'un tour par étape et le relief se grave pendant la lecture (column.ts) ;
 * au sommet, la statue d'or et la flotte des compétences. Chaque [data-step] donne sa position à la scène (Drive.p). Sans 3D : les mêmes reliefs, en images.
 */
export default function Resume() {
  const S = STAGES[COLUMN], root = useRef<HTMLElement>(null);

  useGsapContext(root, (motion) => {
    if (!motion) return;
    const splits: SplitText[] = [];
    root.current!.querySelectorAll<HTMLElement>("[data-step]").forEach((el) => {
      const q = gsap.utils.selector(el), tale = splitWords(q(".recit"));
      splits.push(tale);
      gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: el, start: "top 50%", end: "bottom 50%", scrub: 0.4 } }) // même horloge que la scène (Drive.p)
        .fromTo(q(".sa-title, h3"), { "--b": 0 }, { "--b": 1, duration: 0.14 }, 0)
        .fromTo(tale.words, { opacity: 0.16 }, { opacity: 1, stagger: 0.24 / tale.words.length, duration: 0.03 }, 0.06)
        .fromTo(q(".cv-f, .sa-cta"), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.1, ease: EASE.out }, 0.22)
        .fromTo(q(".cv-nav li"), { autoAlpha: 0, x: -60 }, { autoAlpha: 1, x: 0, duration: 0.14, stagger: 0.05, ease: EASE.out }, 0.1) // la flotte entre au port
        .fromTo(q(".et"), { "--out": 0 }, { "--out": 1, duration: 0.06 }, 0) // lu seulement avec la 3D (html.ps-3d)
        .to(q(".et"), { "--out": 0, duration: 0.12 }, HOLD)
        .set({}, {}, 1);
    });
    return () => splits.forEach((s) => s.revert());
  });

  return (
    <section ref={root} className="pas pas--colonne" id={S.id} data-act={COLUMN} aria-labelledby="cv-t">
      <div className="st" data-step>
        <div className="et">
          <p className="sa-kicker"><b>{roman(COLUMN + 1)}</b><span><span className="vh">Livre {COLUMN + 1}, </span>{S.tag}</span></p>
          <h2 className="sa-title" id="cv-t" aria-label={S.title.replace(/\|/g, " ")}>{S.title.split("|").map((l) => <span key={l} aria-hidden>{lapis(l)}</span>)}</h2>
          <p className="recit">{S.text}</p>
          <p className="sa-cta"><a className="btn" href="/CV-Mahery-Rakotomalala.pdf" download>Télécharger le CV</a><a className="tl" href={GITHUB} target="_blank" rel="noreferrer">GitHub</a></p>
        </div>
        <img className="st-img" src="/rome/livre-0.webp" alt="" width={560} height={560} loading="lazy" decoding="async" />
      </div>
      <ol>
        {course.map((c, i) => (
          <li className="st" key={c.turn} data-step>
            <div className="et">
              <p className="cv-n">{c.turn}</p>
              <h3>{c.title}</h3>
              <p className="recit">{c.tale}</p>
              <dl className="cv-f">{c.facts.map((x) => <div key={x.what}><dt>{x.when}</dt><dd><b>{x.what}</b>{x.text}</dd></div>)}</dl>
            </div>
            <img className="st-img" src={`/rome/livre-${i + 1}.webp`} alt="" width={560} height={560} loading="lazy" decoding="async" />
          </li>
        ))}
      </ol>
      <div className="st st--flotte" data-step>
        <div className="et">
          <h3>La flotte</h3>
          <p className="recit">Au port d'Ostie, chaque armateur affichait ses navires en mosaïque, devant son bureau. Voici les miens : un navire par métier, un rameur par outil.</p>
          <ul className="cv-nav">
            {fleet.map((s, i) => (
              <li key={s.ship}>
                <img src={`/rome/navire-${i + 1}.webp`} alt="" width={600} height={400} loading="lazy" decoding="async" />
                <div><h4>{s.ship}</h4><p>{s.crew}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
