import { cv, LOCATION, FULL_NAME, ROLE, GITHUB } from "../data";
import Reveal from "./Reveal";

export default function Resume() {
  return (
    <section className="cv" id="resume">
      <div className="wrap shead">
        <h2 className="h2">Mon CV</h2>
        <Reveal className="r"><p>La version courte : expérience, formation et compétences.</p></Reveal>
      </div>
      <div className="wrap cv-in">
        <Reveal className="cv-card">
          <div><h3>{FULL_NAME}</h3><p>{ROLE}</p></div>
          <div className="cv-act"><a className="btn" href="/CV-Mahery-Rakotomalala.pdf" download>Télécharger le CV <i>→</i></a><a className="tl" href={GITHUB} target="_blank" rel="noreferrer">GitHub</a></div>
          <p className="mono cv-meta">PDF · 2 pages · {LOCATION}</p>
        </Reveal>
        <dl className="cv-list">
          {cv.map(r => (
            <Reveal key={r.when}><dt>{r.when}</dt><dd>{r.title && <b>{r.title}</b>}{r.text}</dd></Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}
