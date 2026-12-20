import { CONTACT_HREF, CONTACT_LABEL } from "../data";
import { SplitReveal } from "../motion";

export default function Closing() {
  return (
    <section className="closing" id="contact">
      <div className="wrap">
        <div className="cl-t">
          <p className="mono">Contact · réponse sous 24 h</p>
          <SplitReveal as="h2">Votre prochain projet commence par un court message.</SplitReveal>
          <div className="row">
            <a className="btn" href={CONTACT_HREF} target="_blank" rel="noreferrer">Démarrer un projet <i>→</i></a>
            <a className="tl" href={CONTACT_HREF} target="_blank" rel="noreferrer">{CONTACT_LABEL}</a>
          </div>
        </div>
      </div>
    </section>
  );
}
