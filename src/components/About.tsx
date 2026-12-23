import { Fragment, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { NAME } from "../data";
import { ScrollTrigger, gsap, useGsapContext } from "../motion";

/** Une face du portrait par métier, dans l'ordre du titre. */
const FACES = [
  { word: "front-end", end: ",", img: "fresque", cap: "La fresque : ce que vos utilisateurs voient et touchent." },
  { word: "full stack", end: "", img: "marbre", cap: "Le marbre : ce qui porte tout le reste, l'API et les données." },
  { word: "IA", end: ".", img: "mosaique", cap: "La mosaïque : mille fragments, et la machine y retrouve un visage." },
] as const;
const FLUTES = Array.from({ length: 12 }, (_, i) => i); // même nombre que dans styles.css (.pr)

/** Nombre de tiers de tour (signé, donc par le chemin le plus court) pour montrer la face f en partant de turn. */
const toFace = (turn: number, f: number) => { const d = (((f - turn) % 3) + 3) % 3; return turn + (d === 2 ? -1 : d); };
console.assert(toFace(0, 2) === -1 && toFace(-1, 0) === 0 && toFace(4, 2) === 5, "About : la face demandée s'atteint en un tiers de tour");

/**
 * Les périactes de Vitruve (V, 6) : au théâtre, des prismes à trois faces tournaient pour changer de décor. Ici, douze prismes et trois portraits.
 * Ils pivotent en vague : au fil du scroll, puis selon le mot choisi dans le titre (survol, focus, toucher). Près du curseur, ils s'entrouvrent.
 */
export default function About() {
  const root = useRef<HTMLElement>(null), row = useRef<HTMLDivElement>(null);
  const picked = useRef(false); // dès que le visiteur choisit une face, le scroll ne la change plus
  const [turn, setTurn] = useState(0);
  const [near, setNear] = useState(false); // images chargées à l'approche de la section
  const face = ((turn % 3) + 3) % 3;
  const show = (f: number, byUser = true) => { if (byUser) picked.current = true; setTurn((t) => toFace(t, f)); };

  useGsapContext(root, (motion) => {
    const sec = root.current!, q = gsap.utils.selector(sec);
    ScrollTrigger.create({ trigger: sec, start: "top bottom+=120%", once: true, onEnter: () => setNear(true) });
    if (!motion) return;
    ScrollTrigger.create({ trigger: sec, start: "top 40%", end: "bottom 70%", onUpdate: (s) => { if (!picked.current) show(Math.min(2, Math.floor(s.progress * 3)), false); } });
    gsap.fromTo(sec, { "--o": 0 }, { "--o": 1, ease: "none", scrollTrigger: { trigger: sec, start: "top 60%", end: "top 5%", scrub: 0.6 } }); // le rideau s'ouvre
    gsap.fromTo(q("h2"), { "--b": 0 }, { "--b": 1, duration: 1.8, ease: "none", scrollTrigger: { trigger: q("h2")[0], start: "top 70%", once: true } });
  });

  // les prismes voisins du curseur s'entrouvrent et laissent voir la face suivante
  const open = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || !row.current) return;
    const r = row.current.getBoundingClientRect(), x = e.type === "pointerleave" ? 9 : (e.clientX - r.left) / r.width;
    [...row.current.children].forEach((el, i) => {
      const d = (i + 0.5) / FLUTES.length - x, k = Math.max(0, 1 - Math.abs(d) / 0.24);
      (el as HTMLElement).style.setProperty("--t", (Math.sign(d) * k * k * 46).toFixed(1));
    });
  };

  return (
    <section ref={root} className="me feuille" id="about">
      <i className="rideau" aria-hidden /><i className="rideau" aria-hidden />
      <div className="wrap me-in">
        <figure className="pr-fig" onPointerMove={open} onPointerLeave={open} onClick={() => show(face + 1)}>
          <div className="pr" role="img" aria-label={`Portrait de ${NAME} : à fresque, en marbre, puis en mosaïque`} style={{ "--turn": turn } as CSSProperties}>
            <div ref={row} className="pr-row">
              {FLUTES.map((i) => (
                <div key={i} className="pr-s" style={{ "--i": i } as CSSProperties}>
                  <div className="pr-p">{FACES.map((f, k) => <i key={k} style={{ "--f": k, "--img": near ? `url(/rome/portrait-${f.img}.webp)` : "none" } as CSSProperties} />)}</div>
                </div>
              ))}
            </div>
          </div>
          <figcaption>En malgache, <em lang="mg">mahery</em> veut dire « fort ». Ajoutez <em lang="mg">fo</em>, le cœur : <em lang="mg">maherifo</em>, le héros.</figcaption>
        </figure>
        <div className="me-tx">
          <h2 className="titre">
            Je suis {NAME}, développeur{" "}
            {FACES.map((f, k) => (
              <Fragment key={f.word}>
                {k === 2 && "et "}<span className="me-w"><button type="button" aria-pressed={face === k} onClick={() => show(k)} onPointerEnter={(e) => { if (e.pointerType === "mouse") show(k); }} onFocus={() => show(k)}>{f.word}</button>{f.end}</span>{" "}
              </Fragment>
            ))}
          </h2>
          <p className="me-cap" key={face} aria-live="polite">{FACES[face].cap}</p>
          <p className="recit">Au théâtre romain, des prismes à trois faces tournaient pour changer de décor. J'ai trois métiers, et c'est toujours moi : des applications web modernes en JavaScript et TypeScript, où j'intègre l'intelligence artificielle, des systèmes RAG aux agents autonomes.</p>
        </div>
      </div>
    </section>
  );
}
