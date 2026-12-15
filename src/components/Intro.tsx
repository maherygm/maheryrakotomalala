import { platforms, GITHUB } from "../data";
import ScrollWords from "./ScrollWords";
import { AsciiField, Stagger } from "../motion";

export default function Intro() {
  return (
    <section className="intro" style={{ position: "relative" }}>
      <AsciiField />
      <div className="wrap" style={{ position: "relative" }}>
        <ScrollWords text="Un problème est une chance de faire de son mieux. Je m'assure que votre projet y arrive." />
        <Stagger className="intro-cols">
          <div><h3>Ce que je fais</h3><p>Du développement front-end et full stack, et des applications d'IA générative : RAG, agents et assistants.</p></div>
          <div><h3>Comment</h3><p>React, Angular et TypeScript côté interface ; Node, NestJS, Spring Boot et LangChain côté API et IA.</p></div>
          <div><h3>Ce que vous obtenez</h3><p>Une interface rapide, lisible sur chaque écran, au code propre (POO, SOLID, MVC).</p></div>
        </Stagger>
        <Stagger className="chips">
          {platforms.map(([name, n]) => (
            <a key={name} href={GITHUB} target="_blank" rel="noreferrer">{name} <small>{n} dépôts</small></a>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
