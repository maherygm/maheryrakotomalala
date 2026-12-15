import { steps } from "../data";
import Reveal from "./Reveal";
import { SplitReveal } from "../motion";

export default function Process() {
  return (
    <section className="proc">
      <div className="wrap">
        <div className="shead">
          <SplitReveal as="h2" className="h2">Du premier échange à la mise en ligne</SplitReveal>
          <Reveal className="r"><p>Une méthode simple en quatre étapes, avec des points de validation réguliers.</p></Reveal>
        </div>
        <div className="bento2">
          {steps.map((s, i) => (
            <Reveal as="article" key={s.title} className={`b2 ${s.cls}`}>
              <span className="mono tn b2-m">{String(i + 1).padStart(2, "0")}</span>
              <div><h4>{s.title}</h4><p>{s.text}</p></div>
              <img className="b2-pose" src={`/poses/${s.pose}.webp`} alt="" aria-hidden="true" loading="lazy" decoding="async" />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
