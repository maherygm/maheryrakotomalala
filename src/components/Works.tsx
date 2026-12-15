import { projects } from "../data";
import Reveal from "./Reveal";
import CaseCursor from "./CaseCursor";
import { GenerativeArt } from "../motion";

export default function Works() {
  const total = String(projects.length).padStart(2, "0");
  return (
    <section className="works" id="works">
      <div className="wrap">
        <div className="shead">
          <h2 className="h2">Projets choisis <sup className="mono" style={{ fontSize: ".28em", verticalAlign: "top" }}>({projects.length})</sup></h2>
        </div>
        <div className="wks">
          {projects.map((p, i) => {
            const bd = p.dark ? { borderColor: "rgba(255,255,255,.3)" } : undefined;
            return (
              <Reveal as="article" key={p.title} className={`wkc${p.dark ? " dark" : ""}`} style={{ "--i": i } as React.CSSProperties}>
                <div className="wkc-in">
                  <div className="wkc-tx">
                    <div className="wkc-top mono tn"><span>{String(i + 1).padStart(2, "0")} / {total}</span><span>{p.kind}</span></div>
                    <div>
                      <h3>{p.title}</h3>
                      <p className="mono wkc-sec">{p.sector}</p>
                      <p className="wkc-desc">{p.desc}</p>
                      <ul className="wkc-tags">{p.tags.map(t => <li key={t} style={bd}>{t}</li>)}</ul>
                    </div>
                    <div className="wkc-bot">
                      <div className="wkc-res mono">{p.year}<b style={{ fontSize: "1em" }}>{p.stack}</b></div>
                      <a className="btn sm" href={p.url ?? p.repo} target="_blank" rel="noreferrer">{p.url ? "Voir le site" : "Voir le code"} <i>→</i></a>
                    </div>
                  </div>
                  <a className="wkc-img" href={p.url ?? p.repo} target="_blank" rel="noreferrer" aria-label={p.title}>
                    <GenerativeArt seed={p.title} variant={i} c1={p.c1} c2={p.c2} ink={p.dark ? "rgba(255,255,255,.7)" : undefined} parallax />
                  </a>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
      <CaseCursor selector=".wkc-img" label="Voir" />
    </section>
  );
}
