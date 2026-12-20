import { useState } from "react";
import { services } from "../data";
import Reveal from "./Reveal";
import { DrawIcon, GenerativeArt, SplitReveal, type IconName } from "../motion";

const icons: IconName[] = ["code", "mobile", "pen", "cube", "server"];

const tints: [string, string][] = [["#121a22", "#0c1117"], ["#101c14", "#0a120d"], ["#211a10", "#140f09"], ["#22140f", "#150c09"], ["#17131f", "#0e0b13"]];

export default function Services() {
  const [act, setAct] = useState(0);
  return (
    <section className="svc" id="services">
      <div className="wrap">
        <div className="shead">
          <SplitReveal as="h2" className="h2">Ce que je construis</SplitReveal>
          <Reveal className="r"><p>Une seule personne, de la maquette à la mise en ligne.</p><a className="tl" href="https://github.com/maherygm" target="_blank" rel="noreferrer">Tous mes dépôts →</a></Reveal>
        </div>
        <div className="ix-wrap">
          <div className="ix">
            {services.map((s, i) => (
              <div className={`ix-r${act === i ? " act" : ""}`} key={s.title} tabIndex={0} onMouseEnter={() => setAct(i)} onFocus={() => setAct(i)}>
                <span className="n">{String(i + 1).padStart(2, "0")}</span><h4><DrawIcon name={icons[i]} active={act === i} />{s.title}</h4><p>{s.text}</p>
              </div>
            ))}
          </div>
          <div className="dock">
            {services.map((sv, i) => (
              <div key={sv.title} className={`dk${act === i ? " on" : ""}`}>
                <GenerativeArt seed={sv.title} variant={i} c1={tints[i][0]} c2={tints[i][1]} active={act === i} />
              </div>
            ))}
            <span className="mono tn">{String(act + 1).padStart(2, "0")} / {String(services.length).padStart(2, "0")}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
