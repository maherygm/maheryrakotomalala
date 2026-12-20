import { FULL_NAME, LOCATION, NAME, ROLE } from "../data";

/**
 * Hero = acte 00 du récit : bloc transparent (.sa) derrière lequel le buste 3D apparaît (BustScene).
 * Sans 3D (mouvement réduit, WebGL absent), le rendu fixe du buste (bust-poster.webp) prend sa place.
 */
export default function Hero({ ready }: { ready: boolean }) {
  return (
    <section className={`sa hero${ready ? " ready" : ""}`} id="acte-00" data-act={0} aria-label={`${FULL_NAME}, ${ROLE}`}>
      <img className="hero-poster" src="/bust-poster.webp" alt="" width={1080} height={1350} decoding="async" />
      <div className="hero-in">
        <p className="hero-k"><i aria-hidden />Portfolio 2026 · {LOCATION}</p>
        <h1 className="hero-t">
          <span className="l"><span>{NAME}</span></span>
          <span className="l"><span><em>Rakotomalala</em></span></span>
        </h1>
        <p className="hero-r">Développeur front-end, full stack &amp; IA. Je conçois des applications web rapides et modernes, et j'y intègre l'intelligence artificielle.</p>
        <div className="hero-cta">
          <a className="btn" href="#works">Voir mes travaux <i>→</i></a>
          <a className="tl" href="#contact">Me contacter</a>
        </div>
      </div>
      <div className="hero-foot" aria-hidden>
        <span><b />Ouvert aux missions</span>
        <span>Faites défiler</span>
      </div>
    </section>
  );
}
