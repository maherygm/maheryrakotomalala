import { NAME, FULL_NAME, ROLE, GITHUB, GITHUB_LABEL, projects } from "../data";
import HeroStage from "./HeroStage";
import HiReveal from "./HiReveal";
import { LottieIcon } from "../motion";
import pulse from "../motion/lottie/pulse.json";

const HI_LABEL = `Bonjour, je suis ${NAME}. Je conçois des applications web rapides, modernes et j'y intègre l'IA.`;

export default function Hero({ ready }: { ready: boolean }) {
  return (
    <div className="page">
      <section className={`ah-hero${ready ? " ready" : ""}`}>
        <a className="ah-logo" href="#" aria-label={`${NAME} — retour en haut`}>
          <b><img src="/avatar.webp" alt="" width={34} height={34} decoding="async" /></b>
          {NAME}
        </a>
        <HeroStage name={NAME} ready={ready} />
        <p className="ah-role">Développeur front-end &amp; IA</p>
        <div className="ah-cta">
          <a className="c1" href="#works">Voir mes travaux <i>→</i></a>
          <a className="c2" href="#contact">Me contacter</a>
        </div>
        <div className="ah-trust">
          <div className="av" aria-hidden="true">
            <i><img src="/avatar.webp" alt="" width={30} height={30} decoding="async" /></i>
            <i><img src="/poses/welcome.webp" alt="" width={30} height={30} loading="lazy" decoding="async" /></i>
            <i><img src="/poses/laptop.webp" alt="" width={30} height={30} loading="lazy" decoding="async" /></i>
            <i>+12</i>
          </div>
          <span>{projects.length} projets en vedette, plus de 49 dépôts sur GitHub</span>
        </div>
        <aside className="ah-panel">
          <nav className="ah-pnav">
            <a href="#works">Travaux</a><a href="#about">À propos</a>
            <a href="#services">Services</a><a href="#contact">Contact</a>
          </nav>
          <HiReveal
            label={HI_LABEL}
            parts={[
              { text: "Bonjour, je suis " },
              { text: NAME, em: true },
              { text: ". Je conçois des applications web " },
              { text: "rapides, modernes", em: true },
              { text: " et j'y intègre l'IA." },
            ]}
          />
          <ul className="ah-pts">
            <li>Code propre et accessible</li><li>Animations fluides</li><li>Responsive sur tous les écrans</li>
          </ul>
          <div className="ah-res">
            <div className="k">Profil</div>
            <div className="ah-card">
              <b>{FULL_NAME}</b>
              <span>{ROLE}</span>
              <a href={GITHUB} target="_blank" rel="noreferrer">Voir mon GitHub <i>→</i></a>
            </div>
            <div className="ah-meta">{GITHUB_LABEL}</div>
            <div className="ah-meta on" style={{ display: "flex", alignItems: "center", gap: 4 }}><LottieIcon data={pulse} size={22} label="" />Ouvert aux missions</div>
            <div className="ah-meta" style={{ fontFamily: "'Mona Sans'", textTransform: "none", fontSize: 13 }}>React · TypeScript · LangChain · Node</div>
          </div>
        </aside>
      </section>
    </div>
  );
}
