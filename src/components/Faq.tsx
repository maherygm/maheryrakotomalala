import { useState } from "react";
import { faq } from "../data";
import Reveal from "./Reveal";

export default function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="faq">
      <div className="wrap faq-in">
        <div>
          <h2 className="h2">Questions, réponses</h2>
          <Reveal className="faq-card"><img className="faq-av" src="/avatar.webp" alt="" aria-hidden="true" loading="lazy" decoding="async" /><p>Une autre question ? Écrivez-moi, je réponds sous 24 heures.</p></Reveal>
        </div>
        <div className="acc">
          {faq.map((f, i) => (
            <div key={f.q} className={`acc-i${open === i ? " open" : ""}`}>
              <button className="acc-b" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>{f.q}</button>
              <div className="acc-p"><div><p>{f.a}</p></div></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
