import { useRef } from "react";
import { FULL_NAME, LOCATION, ROLE } from "../data";
import { gsap, useGsapContext } from "../motion";

/**
 * Livre I, l'aube : la façade du temple et le buste sont en 3D (BustScene), et le nom est taillé dans la scène ; le titre reste ici pour les lecteurs d'écran.
 * Sans 3D (mouvement réduit, WebGL absent), une image de la même scène prend sa place.
 */
export default function Hero({ ready }: { ready: boolean }) {
  const root = useRef<HTMLElement>(null);
  // le texte et son voile s'effacent avant que le mur de Janus n'arrive
  useGsapContext(root, (motion) => { if (motion) gsap.fromTo(root.current, { "--h": 1 }, { "--h": 0, ease: "none", scrollTrigger: { trigger: root.current, start: "2% top", end: "28% top", scrub: true } }); });
  return (
    <section ref={root} className={`sa hero${ready ? " ready" : ""}`} id="acte-00" data-act={0} aria-labelledby="hero-t">
      <picture className="hero-poster">
        <source media="(max-aspect-ratio:11/10)" srcSet="/rome/aube-haut.webp" />
        <img src="/rome/aube.webp" alt="" decoding="async" />
      </picture>
      <h1 className="vh" id="hero-t">{FULL_NAME}, {ROLE}</h1>
      <div className="hero-in">
        <div>
          <p className="hero-k">Les Métamorphoses de Mahery</p>
          <p className="hero-r">Ovide racontait des formes changées en des corps nouveaux. Je change des idées en applications.</p>
        </div>
        <p className="hero-go">Faites défiler pour entrer<i aria-hidden /></p>
        <div className="hero-cta">
          <p>Développeur front-end, full stack et IA, {LOCATION}</p>
          <p><a className="btn" href="#works">Voir mes travaux</a><a className="tl" href="#contact">Me contacter</a></p>
        </div>
      </div>
    </section>
  );
}
