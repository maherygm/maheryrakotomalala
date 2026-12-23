import { useRef, useState } from "react";
import { CONTACT_HREF, faq } from "../data";
import { EASE, SCROLL_START, gsap, useGsapContext } from "../motion";
import { lapis } from "../roman";
import Labyrinth from "./Labyrinth";

/**
 * Un mur de Pompéi : le titre y est peint en rouge, comme les annonces, et les réponses sont écrites au stylet dans des tablettes de cire qui se déplient.
 * À gauche, le graffito du labyrinthe : chaque réponse lue déroule le fil d'Ariane, la dernière atteint le centre.
 */
export default function Faq() {
  const [open, setOpen] = useState<number | null>(0), [seen, setSeen] = useState(() => new Set([0])), root = useRef<HTMLElement>(null), done = seen.size === faq.length;
  useGsapContext(root, (motion) => {
    if (!motion) return;
    const q = gsap.utils.selector(root);
    gsap.fromTo(q(".titre"), { "--b": 0 }, { "--b": 1, duration: 1.4, ease: "none", scrollTrigger: { trigger: q(".titre")[0], start: SCROLL_START, once: true } });
    gsap.from(q(".tb"), { rotation: (i) => (i % 2 ? 5 : -5), y: 46, autoAlpha: 0, duration: 1, ease: EASE.out, stagger: 0.08, scrollTrigger: { trigger: q(".tbs")[0], start: "top 80%", once: true } });
  });
  return (
    <section ref={root} className="faq feuille clair" aria-labelledby="faq-t">
      <div className="wrap faq-in">
        <div className="faq-t">
          <h2 className="titre" id="faq-t" aria-label="Questions, réponses"><span aria-hidden>{lapis("Questions, réponses")}</span></h2>
          <p className="recit">Les Romains prenaient leurs notes au stylet, dans la cire. Une autre question ? <a className="tl" href={CONTACT_HREF}>Écrivez-moi</a>, je réponds sous 24 heures.</p>
          <figure className="laby-f">
            <Labyrinth p={seen.size / faq.length} />
            <figcaption><span lang="la">Labyrinthvs. Hic habitat Minotavrvs.</span>{done ? "Vous voilà au centre. Le Minotaure, c'était la question que vous n'osiez pas poser." : "Graffito de Pompéi. Chaque réponse ouverte déroule un peu plus le fil d'Ariane."}</figcaption>
          </figure>
        </div>
        <div className="tbs">
          {faq.map((f, i) => (
            <div key={f.q} className={`tb${open === i ? " on" : ""}`}>
              <h3><button type="button" aria-expanded={open === i} aria-controls={`tb-${i}`} onClick={() => { setOpen(open === i ? null : i); setSeen(new Set(seen).add(i)); }}>{f.q}</button></h3>
              <div className="tb-p" id={`tb-${i}`}><div><p>{f.a}</p></div></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
