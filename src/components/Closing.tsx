import { CONTACT_HREF, CONTACT_LABEL } from "../data";
import { Scene3D, SplitReveal } from "../motion";

export default function Closing() {
  return (
    <section className="closing" id="contact">
      <div className="wrap cl">
        <div className="cl-t">
          <div />
          <SplitReveal as="h2">Votre prochain projet commence par un court message.</SplitReveal>
          <div className="row">
            <a className="btn" href={CONTACT_HREF} target="_blank" rel="noreferrer">Démarrer un projet <i>→</i></a>
            <a className="tl" href={CONTACT_HREF} target="_blank" rel="noreferrer" style={{ color: "#fff" }}>{CONTACT_LABEL}</a>
          </div>
        </div>
        <div className="cl-i"><Scene3D /></div>
      </div>
    </section>
  );
}
