import { useRef } from "react";
import { gsap, splitWords, useGsapContext } from "../motion";
import { lapis } from "../roman";
import Aqueduct from "./Aqueduct";
import Mosaic from "./Mosaic";

/** Le seuil de la maison : la mosaïque « CAVE BVG » se pose pierre à pierre pendant la lecture, puis l'aqueduc des langages. */
export default function Intro() {
  const pin = useRef<HTMLDivElement>(null), floor = useRef({ p: 1, draw: () => {} });

  useGsapContext(pin, (motion) => {
    if (!motion) return;
    const q = gsap.utils.selector(pin), says = q(".recit").map(splitWords);
    floor.current.p = 0;
    const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: pin.current, start: "top 55%", end: "bottom bottom", scrub: 0.5 } })
      .to(floor.current, { p: 1, duration: 0.78, onUpdate: () => floor.current.draw() }, 0)
      .fromTo(q("h2"), { "--b": 0 }, { "--b": 1, duration: 0.16 }, 0.12);
    says.forEach((s, k) => tl.fromTo(s.words, { opacity: 0.16 }, { opacity: 1, stagger: 0.2 / s.words.length, duration: 0.03 }, 0.26 + k * 0.32));
    tl.set({}, {}, 1);
    return () => says.forEach((s) => s.revert());
  });

  return (
    <section className="intro feuille">
      <div ref={pin} className="mo">
        <div className="mo-in wrap">
          <div className="mo-tx">
            <h2 className="titre" aria-label="Attention au bug."><span aria-hidden>{lapis("Attention au bug.")}</span></h2>
            <p className="recit">À l'entrée de leurs maisons, les Romains écrivaient en mosaïque « attention au chien ». Chez moi, c'est au bug.</p>
            <p className="recit">Un problème est une chance de faire de son mieux. Je m'assure que votre projet y arrive.</p>
          </div>
          <Mosaic at={floor} />
        </div>
      </div>
      <Aqueduct />
    </section>
  );
}
