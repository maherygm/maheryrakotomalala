import { FULL_NAME, GITHUB, GITHUB_LABEL, NAME, projects, services } from "../data";
import { lapis, roman } from "../roman";

const YEAR = new Date().getFullYear();
const DOORS = [["#works", "Travaux", `${roman(projects.length)} projets`], ["#services", "Services", `${roman(services.length)} métiers`], ["#about", "À propos", "Trois visages"], ["#contact", "Contact", "Une lettre"]] as const;

/** Le temple de l'aube, la nuit venue : au fronton un adieu (« vale », portez-vous bien), sur la frise une dédicace comme au Panthéon, et une porte par section. */
export default function Footer() {
  return (
    <footer className="ft">
      <div className="ft-toit"><p><span lang="la">Vale</span><small>Portez-vous bien</small></p></div>
      <p className="ft-frise" aria-label={`${FULL_NAME} l'a fait en ${YEAR}`}><span aria-hidden>{lapis(FULL_NAME).replace(" ", " · ")} · fecit · {roman(YEAR)}</span></p>
      <nav className="ft-port" aria-label="Sections">
        {DOORS.map(([href, label, sub]) => <a key={href} href={href}><b>{label}</b><small>{sub}</small></a>)}
      </nav>
      <div className="ft-pas">
        <span>© {YEAR} {FULL_NAME}</span>
        <a className="tl" href={GITHUB} target="_blank" rel="noreferrer">{GITHUB_LABEL}</a>
        <span>Modélisé, écrit et développé par {NAME}</span>
      </div>
    </footer>
  );
}
