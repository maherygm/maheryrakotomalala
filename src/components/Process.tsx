import { useRef, useState } from "react";
import { steps } from "../data";
import { ScrollTrigger, SplitText, gsap, splitWords, useGsapContext } from "../motion";
import { lapis, roman } from "../roman";
import { CARVE, HOLD, STAGES } from "./bust/acts";

/**
 * Livre VII, la méthode, racontée par Pygmalion : à chaque étape, le marbre de la scène 3D avance d'un état (bloc, rayons X, tracé, taille, polissage).
 * Chaque [data-step] donne sa position à la scène (Drive.p). Les titres se gravent par coups de ciseau ; tout suit le scroll, dans les deux sens.
 * Sans 3D : les mêmes étapes, illustrées par des images de la scène.
 */
export default function Process() {
  const S = STAGES[CARVE], root = useRef<HTMLElement>(null), [cur, setCur] = useState(0);

  useGsapContext(root, (motion) => {
    const splits: SplitText[] = [];
    root.current!.querySelectorAll<HTMLElement>("[data-step]").forEach((el, k) => {
      ScrollTrigger.create({ trigger: el, start: "top 50%", end: "bottom 50%", onToggle: (s) => { if (s.isActive) setCur(k); } });
      if (!motion) return;
      const q = gsap.utils.selector(el), body = splitWords(q(".recit")), cut = SplitText.create(q("h2 > span, h3"), { type: "words,chars" });
      splits.push(body, cut);
      gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: el, start: "top 50%", end: "bottom 50%", scrub: 0.4 } }) // même horloge que la scène (Drive.p)
        // le ciseau : chaque lettre se découvre en trois coups, de gauche à droite
        .fromTo(cut.chars, { clipPath: "inset(-20% 100% -25% -12%)" }, { clipPath: "inset(-20% -12% -25% -12%)", duration: 0.05, ease: "steps(3)", stagger: 0.2 / cut.chars.length }, 0.02)
        .fromTo(q(".sa-kicker, .ms-say"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 0.06)
        .fromTo(body.words, { opacity: 0.16 }, { opacity: 1, stagger: 0.14 / body.words.length, duration: 0.03 }, 0.14)
        .fromTo(q(".et"), { "--out": 0 }, { "--out": 1, duration: 0.06 }, 0) // lu seulement avec la 3D (html.ps-3d)
        .to(q(".et"), { "--out": 0, duration: 0.12 }, HOLD)
        .set({}, {}, 1);
    });
    return () => splits.forEach((s) => s.revert());
  });

  return (
    <section ref={root} className="pas pas--atelier clair" id={S.id} data-act={CARVE} data-cur={cur} aria-labelledby="ms-t">
      <div className="st" data-step>
        <div className="et">
          <p className="sa-kicker"><b>{roman(CARVE + 1)}</b><span><span className="vh">Livre {CARVE + 1}, </span>{S.tag}</span></p>
          <h2 className="sa-title" id="ms-t" aria-label={S.title.replace(/\|/g, " ")}>{S.title.split("|").map((l) => <span key={l} aria-hidden>{lapis(l)}</span>)}</h2>
          <p className="recit">{S.text}</p>
        </div>
      </div>
      <ol>
        {steps.map((s, i) => (
          <li className="st" key={s.title} data-step>
            <div className="et">
              <p className="sa-kicker"><b aria-hidden>{roman(i + 1)}</b><span lang="la">{s.latin}</span></p>
              <h3>{s.title}</h3>
              <p className="ms-say">{s.say}</p>
              <p className="recit">{s.text}</p>
            </div>
            <img className="st-img" src={`/rome/etape-${i + 1}.webp`} alt="" width={760} height={760} loading="lazy" decoding="async" />
          </li>
        ))}
      </ol>
    </section>
  );
}
