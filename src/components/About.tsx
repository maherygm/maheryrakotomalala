import { NAME } from "../data";
import Reveal from "./Reveal";
import { SplitReveal } from "../motion";

export default function About() {
  return (
    <section className="me" id="about">
      <div className="wrap me-in">
        <Reveal as="figure" className="me-ph"><img className="me-img" src="/avatar.webp" alt={`Portrait illustré de ${NAME}`} width={864} height={1152} loading="lazy" decoding="async" /></Reveal>
        <div className="me-tx">
          <SplitReveal as="h2" className="h2">{`Je suis ${NAME}, développeur front-end, full stack et IA.`}</SplitReveal>
          <Reveal as="p" className="lead">Développeur front-end spécialisé en JavaScript et TypeScript, je conçois des applications web modernes et j'y intègre l'intelligence artificielle : systèmes RAG, agents autonomes et applications basées sur des LLM.</Reveal>
        </div>
      </div>
    </section>
  );
}
