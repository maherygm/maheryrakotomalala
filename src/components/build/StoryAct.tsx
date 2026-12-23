import { useRef, type CSSProperties } from "react";
import { DUR, SCROLL_START, gsap, splitWords, useGsapContext } from "../../motion";
import { lapis, roman } from "../../roman";
import { FRIEZE, LAST, STAGES } from "../bust/acts";

/**
 * Un livre du récit, glissé entre deux sections : son numéro, un titre gravé (lignes séparées par « | »), un texte court.
 * Avec la 3D (html.ps-3d), le bloc est transparent et le buste occupe l'autre moitié de l'écran ; sans 3D, une image de la même scène (public/rome/acte-NN.webp) prend sa place.
 * Tout suit le scroll, dans les deux sens : la lumière passe sur l'inscription, les mots s'allument à la lecture.
 */
export default function StoryAct({ i }: { i: number }) {
  const S = STAGES[i], root = useRef<HTMLElement>(null);

  useGsapContext(root, (motion) => {
    const sec = root.current!, q = gsap.utils.selector(sec);
    if (!motion) {
      gsap.from(q(".sa-txt"), { autoAlpha: 0, duration: DUR.fade, scrollTrigger: { trigger: sec, start: SCROLL_START, once: true } });
      return;
    }
    const body = splitWords(q(".sa-body")), late = i === LAST ? 0.26 : i === FRIEZE + 1 ? 0.08 : 0; // le texte attend que la caméra ait quitté le temple (épilogue) ou le dernier relief (Sibylle)
    gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: sec, start: "top bottom", end: "bottom top", scrub: 0.5 } })
      .fromTo(q(".sa-txt"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.06 }, 0.09 + late)
      .fromTo(q(".sa-title"), { "--b": 0 }, { "--b": 1, duration: 0.2 - late / 3 }, 0.1 + late)
      .fromTo(body.words, { opacity: 0.16 }, { opacity: 1, stagger: (0.16 - late / 4) / body.words.length, duration: 0.03 }, 0.18 + late * 0.9)
      .to(q(".sa-txt"), { autoAlpha: 0, y: -30, duration: 0.09 }, 0.74 + late / 2) // avant que le marbre ne se défasse à la jonction
      .set({}, {}, 1);
    return () => body.revert();
  });

  return (
    <section ref={root} className={`sa sa--${S.side}`} id={`acte-${S.n}`} data-act={i} aria-labelledby={`t-${S.n}`} style={{ "--mur": S.wall?.[0] ?? S.sky[1], "--cadre": S.wall?.[2] } as CSSProperties}>
      <img className="sa-img" src={`/rome/acte-${S.n}.webp`} alt="" width={1600} height={900} loading="lazy" decoding="async" />
      <div className="sa-card">
        <div className="sa-txt">
          <p className="sa-kicker"><b>{roman(i + 1)}</b><span><span className="vh">Livre {i + 1}, </span>{S.tag}</span></p>
          <h2 className="sa-title" id={`t-${S.n}`} aria-label={S.title.replace(/\|/g, " ")}>
            {S.title.split("|").map((l) => <span key={l} aria-hidden>{lapis(l)}</span>)}
          </h2>
          <p className="sa-body">{S.text}</p>
          {i === LAST && <p className="sa-cta"><a className="btn" href="#contact">Écrire le livre {roman(LAST + 2)}</a><a className="tl" href="#">Relire depuis l'aube</a></p>}
        </div>
      </div>
    </section>
  );
}
