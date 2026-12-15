import { LottieIcon } from "../motion";
import pulse from "../motion/lottie/pulse.json";
import { CONTACT_HREF, CONTACT_LABEL, FULL_NAME, NAME, projects } from "../data";

export default function Footer() {
  return (
    <footer className="ft">
      <div className="wrap">
        <div className="ft-grid">
          <div>
            <p>Développeur front-end, full stack et IA — Madagascar.</p>
            <p style={{ marginTop: 14 }}><a href={CONTACT_HREF} target="_blank" rel="noreferrer">{CONTACT_LABEL}</a></p>
            <p className="mono" style={{ marginTop: 28, color: "rgba(244,242,238,.62)", fontSize: 13 }}><LottieIcon data={pulse} mode="scroll" size={26} scrollTrigger=".ft" />Ouvert aux missions</p>
          </div>
          <nav className="ft-links">
            <a href="#works">Travaux <sup>{projects.length}</sup></a><a href="#services">Services <sup>5</sup></a>
            <a href="#about">À propos</a><a href="#contact">Contact</a>
          </nav>
        </div>
        <p className="ft-word">{NAME}</p>
        <div className="ft-bot"><span>© {new Date().getFullYear()} {FULL_NAME}</span><span>Conçu et développé par moi</span></div>
      </div>
    </footer>
  );
}
