import { useRef } from "react";
import { DUR, EASE, SCROLL_START, SplitText, gsap, useGsapContext } from "../../motion";
import { LAST, STAGES } from "./build";

/**
 * Un acte du récit, glissé entre deux sections, typographié comme le footer :
 * petit texte + ligne mono à gauche, grand titre empilé mot par mot à droite (numéro d'acte en exposant orange).
 * Avec la 3D (html.ps-3d) : bloc transparent sur la scène. Sans : bande sombre lisible avec le même texte.
 *
 * Mouvement (scrub au scroll, réversible) : lignes du titre qui montent derrière un masque, lettres de la ligne mono
 * qui s'écrivent, mots du texte qui s'allument à la lecture ; sortie vers le haut. Souris : léger parallaxe des lignes.
 */
export default function StoryAct({ i }: { i: number }) {
  const S = STAGES[i];
  const display = "display" in S;
  const root = useRef<HTMLElement>(null);

  useGsapContext(root, (motion) => {
    const sec = root.current!;
    if (!motion) {
      gsap.from(sec.querySelector(".sa-card"), { autoAlpha: 0, duration: DUR.fade, scrollTrigger: { trigger: sec, start: SCROLL_START, once: true } });
      return;
    }
    const kick = SplitText.create(sec.querySelector(".sa-k")!, { type: "chars" });
    const body = SplitText.create(sec.querySelector(".sa-body")!, { type: "words" });
    const chars = sec.querySelectorAll(".sa-c");
    const heads = chars.length ? chars : sec.querySelectorAll(".sa-l > span");
    const side = sec.querySelector(".sa-side");
    const cta = sec.querySelector(".sa-cta");

    // un seul fil sur tout le passage du bloc : entrée (≈ 0–0,35), lecture, sortie (0,8–1)
    const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: sec, start: "top bottom", end: "bottom top", scrub: 0.5 } });
    tl.fromTo(heads, { yPercent: 115 }, { yPercent: 0, stagger: chars.length ? 0.012 : 0.035, duration: 0.16, ease: EASE.out }, 0.08)
      .fromTo(kick.chars, { autoAlpha: 0 }, { autoAlpha: 1, stagger: 0.004, duration: 0.01 }, 0.1)
      .fromTo(body.words, { opacity: 0.14 }, { opacity: 1, stagger: 0.006, duration: 0.02 }, 0.16);
    if (cta) tl.fromTo(cta, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.08, ease: EASE.out }, 0.3);
    tl.to(heads, { yPercent: -115, stagger: chars.length ? 0.008 : 0.02, duration: 0.12, ease: "power2.in" }, 0.8)
      .to(side, { autoAlpha: 0, y: -24, duration: 0.1 }, 0.82)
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

  const lines = display ? [S.title] : S.title.split(" ");
  return (
    <section ref={root} className={`sa${display ? " sa--display" : ""}`} id={`acte-${S.n}`} data-act={i} aria-label={`Acte ${S.n} : ${S.title}`}>
      <div className="sa-card">
        <div className="sa-side">
          <p className="sa-kicker"><i aria-hidden /><span className="sa-k">Acte {S.n} · {S.tag}</span></p>
          <p className="sa-body">{S.text}</p>
          {i === LAST && (
            <div className="sa-cta">
              <a className="btn" href="#contact">Me contacter <i>→</i></a>
              <a className="sa-link" href="#acte-00">Revoir la traversée</a>
            </div>
          )}
        </div>
        <h2 className="sa-title" aria-label={S.title}>
          {lines.map((w, k) => (
            <span className="sa-l" key={k} aria-hidden>
              <span>
                {display ? [...w].map((c, j) => <span className="sa-c" key={j}>{c === " " ? "\u00a0" : c}</span>) : w}
                {k === 0 && !display && <sup>{S.n}</sup>}
              </span>
            </span>
          ))}
        </h2>
      </div>
    </section>
  );
}
