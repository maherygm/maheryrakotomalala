import { useRef, useState } from "react";
import { GITHUB, services } from "../data";
import { EASE, SCROLL_START, gsap, useGsapContext } from "../motion";
import { lapis } from "../roman";

/**
 * Cinq fresques, cinq métiers : à Rome, chacun avait son dieu. Le panneau choisi (survol, focus, toucher) s'élargit et raconte ;
 * les autres restent peints à côté, debout sur grand écran, couchés sur téléphone.
 */
export default function Services() {
  const [open, setOpen] = useState(0), root = useRef<HTMLElement>(null);
  useGsapContext(root, (motion) => {
    if (!motion) return;
    const q = gsap.utils.selector(root);
    gsap.fromTo(q(".titre"), { "--b": 0 }, { "--b": 1, duration: 1.6, ease: "none", scrollTrigger: { trigger: q(".titre")[0], start: SCROLL_START, once: true } });
    gsap.from(q(".dx-p"), { clipPath: "inset(100% 0 0 0)", duration: 1.3, ease: EASE.inOut, stagger: 0.1, clearProps: "clipPath", scrollTrigger: { trigger: q(".dx")[0], start: "top 78%", once: true } }); // le peintre découvre ses panneaux
  });
  return (
    <section ref={root} className="dieux feuille clair" id="services" aria-labelledby="dx-t">
      <header className="wrap tete">
        <h2 className="titre" id="dx-t" aria-label="Un dieu par métier."><span aria-hidden>{lapis("Un dieu par métier.")}</span></h2>
        <p className="recit">Rome priait un dieu pour chaque art. Ici, une seule personne, de la maquette à la mise en ligne. <a className="tl" href={GITHUB} target="_blank" rel="noreferrer">Voir tous mes dépôts</a></p>
      </header>
      <div className="dx">
        {services.map((s, i) => (
          <article key={s.title} className={`dx-p${open === i ? " on" : ""}`} onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}>
            <img src={`/rome/${s.img}.webp`} alt="" width={960} height={1000} loading="lazy" decoding="async" />
            <div className="dx-tx">
              <h3><button type="button" aria-expanded={open === i} onClick={() => setOpen(i)} onFocus={() => setOpen(i)}><small>{s.god}</small>{s.title}</button></h3>
              <div className="dx-say"><div><p><em>{s.say}</em></p><p>{s.text}</p></div></div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
