import { useRef, type CSSProperties } from "react";
import { steps } from "../data";
import { EASE, SplitText, gsap, useGsapContext } from "../motion";
import { CARVE, STAGES } from "./bust/acts";

/**
 * La méthode, racontée par un sculpteur : à chaque étape, le marbre de la scène 3D avance d'un état (bloc, rayons X, tracé, taille, polissage).
 * Chaque [data-step] donne sa position à la scène (Drive.p). Les titres se gravent par coups de ciseau ; tout suit le scroll, dans les deux sens.
 * Sans 3D : les mêmes étapes, illustrées par des images de la scène.
 */
export default function Process() {
  const S = STAGES[CARVE], root = useRef<HTMLElement>(null);

  useGsapContext(root, (motion) => {
    if (!motion) return;
    const splits: SplitText[] = [];
    root.current!.querySelectorAll<HTMLElement>("[data-step]").forEach((el, k) => {
      const q = gsap.utils.selector(el), body = SplitText.create(q(".sa-body"), { type: "words" });
      splits.push(body);
      const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: el, start: k ? "top 62%" : "top 80%", end: "bottom 50%", scrub: 0.4 } });
      if (k) {
        const cut = SplitText.create(q("h3"), { type: "chars" });
        splits.push(cut);
        // le ciseau : chaque lettre se découvre en trois coups, de gauche à droite
        tl.fromTo(cut.chars, { clipPath: "inset(-20% 100% -25% -12%)" }, { clipPath: "inset(-20% -12% -25% -12%)", duration: 0.05, ease: "steps(3)", stagger: 0.012 }, 0.04)
          .fromTo(q(".ms-l"), { "--cut": "0%" }, { "--cut": "100%", duration: 0.2, ease: "steps(7)" }, 0)
          .fromTo(q(".ms-say"), { autoAlpha: 0, x: -18 }, { autoAlpha: 1, x: 0, duration: 0.12, ease: EASE.out }, 0.16);
      } else tl.fromTo(q(".sa-l > span"), { yPercent: 115 }, { yPercent: 0, stagger: 0.06, duration: 0.24, ease: EASE.out }, 0.12);
      tl.fromTo(body.words, { opacity: 0.14 }, { opacity: 1, stagger: 0.01, duration: 0.03 }, 0.22)
        .fromTo(q(".ms-card"), { "--out": 1 }, { "--out": 0, duration: 0.1 }, k === steps.length ? 0.74 : 0.87) // lu seulement avec la 3D (html.ps-3d)
        .set({}, {}, 1);
    });
    return () => splits.forEach((s) => s.revert());
  });

  return (
    <section ref={root} className="proc" id={S.id} data-act={CARVE} aria-labelledby="ms-t">
      <div className="ms" data-step>
        <div className="ms-card">
          <h2 className="sa-title" id="ms-t" aria-label={S.title.replace("|", " ")}>
            {S.title.split("|").map((l, k) => <span className="sa-l" key={k} aria-hidden><span>{k ? <em>{l}</em> : l}</span></span>)}
          </h2>
          <p className="sa-body">{S.text}</p>
        </div>
      </div>
      <ol className="ms-list">
        {steps.map((s, i) => (
          <li className="ms" key={s.title} data-step>
            <div className="ms-card">
              <span className="ms-l" lang="el" aria-hidden style={{ "--cut": "100%" } as CSSProperties}>{s.letter}</span>
              <h3>{s.title}</h3>
              <p className="ms-say">{s.say}</p>
              <p className="sa-body">{s.text}</p>
            </div>
            <img className="ms-still" src={`/sculpt/etape-${i + 1}.webp`} alt="" width={760} height={760} loading="lazy" decoding="async" />
          </li>
        ))}
      </ol>
    </section>
  );
}
