import { useRef } from "react";
import { DUR, EASE, SCROLL_START, SplitText, gsap, useGsapContext } from "../../motion";
import { LAST, STAGES } from "../bust/acts";

/**
 * Un acte du récit, glissé entre deux sections : petite ligne mono, grand titre en serif (lignes séparées par « | »), texte court.
 * Le texte occupe un côté (S.side) ; avec la 3D (html.ps-3d), le bloc est transparent et le buste occupe l'autre moitié de l'écran.
 * Sans 3D : bande sombre lisible avec le même texte.
 *
 * Mouvement (scrub au scroll, réversible) : lignes du titre qui montent derrière un masque, lettres de la ligne mono
 * qui s'écrivent, mots du texte qui s'allument à la lecture ; sortie vers le haut. Souris : léger parallaxe des lignes.
 */
export default function StoryAct({ i }: { i: number }) {
  const S = STAGES[i];
  const title = S.title.replace(/\|/g, " ");
  const root = useRef<HTMLElement>(null);

  useGsapContext(root, (motion) => {
    const sec = root.current!;
    if (!motion) {
      gsap.from(sec.querySelector(".sa-card"), { autoAlpha: 0, duration: DUR.fade, scrollTrigger: { trigger: sec, start: SCROLL_START, once: true } });
      return;
    }
    const kick = SplitText.create(sec.querySelector(".sa-k")!, { type: "chars" });
    const body = SplitText.create(sec.querySelector(".sa-body")!, { type: "words" });
    const heads = sec.querySelectorAll(".sa-l > span");
    const rest = sec.querySelectorAll(".sa-kicker, .sa-body, .sa-cta");
    const cta = sec.querySelector(".sa-cta");

    // un seul fil sur tout le passage du bloc : entrée (≈ 0–0,3), lecture, sortie (0,72–0,84) avant que le buste ne se défasse à la jonction
    const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: sec, start: "top bottom", end: "bottom top", scrub: 0.5 } });
    tl.fromTo(heads, { yPercent: 115 }, { yPercent: 0, stagger: 0.035, duration: 0.16, ease: EASE.out }, 0.08)
      .fromTo(kick.chars, { autoAlpha: 0 }, { autoAlpha: 1, stagger: 0.004, duration: 0.01 }, 0.1)
      .fromTo(body.words, { opacity: 0.14 }, { opacity: 1, stagger: 0.006, duration: 0.02 }, 0.16);
    if (cta) tl.fromTo(cta, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.08, ease: EASE.out }, 0.3);
    tl.to(heads, { yPercent: -115, stagger: 0.02, duration: 0.1, ease: "power2.in" }, 0.72)
      .to(rest, { autoAlpha: 0, y: -24, duration: 0.09 }, 0.74)
      .set({}, {}, 1);

    let off = () => {};
    if (matchMedia("(pointer: fine)").matches) { // parallaxe : chaque ligne suit la souris avec sa propre profondeur
      const tos = [...sec.querySelectorAll<HTMLElement>(".sa-l")].map((l) => gsap.quickTo(l, "x", { duration: 0.9, ease: "power3" }));
      const move = (e: PointerEvent) => { const nx = e.clientX / innerWidth - 0.5; tos.forEach((to, k) => to(nx * (12 + k * 10))); };
      const leave = () => tos.forEach((to) => to(0));
      sec.addEventListener("pointermove", move);
      sec.addEventListener("pointerleave", leave);
      off = () => { sec.removeEventListener("pointermove", move); sec.removeEventListener("pointerleave", leave); };
    }
    return () => { off(); kick.revert(); body.revert(); };
  });

  return (
    <section ref={root} className={`sa sa--${S.side}`} id={`acte-${S.n}`} data-act={i} aria-label={`Acte ${S.n} : ${title}`}>
      <div className="sa-card">
        <div className="sa-txt">
          <p className="sa-kicker"><i aria-hidden /><span className="sa-k">{S.n} · {S.tag}</span></p>
          <h2 className="sa-title" aria-label={title}>
            {S.title.split("|").map((line, k) => (
              <span className="sa-l" key={k} aria-hidden><span>{k === 1 ? <em>{line}</em> : line}</span></span>
            ))}
          </h2>
          <p className="sa-body">{S.text}</p>
          {i === LAST && (
            <div className="sa-cta">
              <a className="btn" href="#contact">Me contacter <i>→</i></a>
              <a className="sa-link" href="#acte-00">Revoir depuis le début</a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
