import { Fragment, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { NAME } from "../data";
import { EASE, ScrollTrigger, gsap, useGsapContext } from "../motion";

/** Une face du portrait par métier, dans l'ordre du titre. */
const FACES = [
  { word: "front-end", end: ",", img: "/avatar.webp", cap: "L'interface : ce que vos utilisateurs voient et touchent." },
  { word: "full stack", end: "", img: "/sculpt/portrait-stone.webp", cap: "La structure : API, données, tout ce qui porte l'interface." },
  { word: "IA", end: ".", img: "/sculpt/portrait-points.webp", cap: "Les données : des points dans l'espace, où la machine retrouve le sens." },
] as const;
const FLUTES = Array.from({ length: 12 }, (_, i) => i); // même nombre que dans styles.css (.pr)

/** Nombre de tiers de tour (signé, donc par le chemin le plus court) pour montrer la face f en partant de turn. */
const toFace = (turn: number, f: number) => { const d = (((f - turn) % 3) + 3) % 3; return turn + (d === 2 ? -1 : d); };
console.assert(toFace(0, 2) === -1 && toFace(-1, 0) === 0 && toFace(4, 2) === 5, "About : la face demandée s'atteint en un tiers de tour");

/**
 * Un portrait, trois métiers : l'image est coupée en 12 cannelures, chacune est un prisme à trois faces (illustration, pierre, points).
 * Elles pivotent en vague : au fil du scroll, puis selon le mot choisi dans le titre (survol, focus, toucher). Près du curseur, elles s'entrouvrent.
 */
export default function About() {
  const root = useRef<HTMLElement>(null), row = useRef<HTMLDivElement>(null);
  const picked = useRef(false); // dès que le visiteur choisit une face, le scroll ne la change plus
  const [turn, setTurn] = useState(0);
  const [near, setNear] = useState(false); // images chargées à l'approche de la section
  const face = ((turn % 3) + 3) % 3;
  const show = (f: number, byUser = true) => { if (byUser) picked.current = true; setTurn((t) => toFace(t, f)); };

  useGsapContext(root, (motion) => {
    const sec = root.current!;
    ScrollTrigger.create({ trigger: sec, start: "top bottom+=120%", once: true, onEnter: () => setNear(true) });
    if (!motion) return;
    ScrollTrigger.create({ trigger: sec, start: "top 40%", end: "bottom 70%", onUpdate: (s) => { if (!picked.current) show(Math.min(2, Math.floor(s.progress * 3)), false); } });
    gsap.from(sec.querySelectorAll(".me-l > span"), { yPercent: 112, duration: 1, ease: EASE.out, stagger: 0.09, scrollTrigger: { trigger: sec.querySelector("h2"), start: "top 84%", once: true } });
  });

  // les cannelures voisines du curseur s'entrouvrent et laissent voir la face suivante
  const open = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || !row.current) return;
    const r = row.current.getBoundingClientRect(), x = e.type === "pointerleave" ? 9 : (e.clientX - r.left) / r.width;
    [...row.current.children].forEach((el, i) => {
      const d = (i + 0.5) / FLUTES.length - x, k = Math.max(0, 1 - Math.abs(d) / 0.24);
      (el as HTMLElement).style.setProperty("--t", (Math.sign(d) * k * k * 46).toFixed(1));
    });
  };

  return (
    <section ref={root} className="me" id="about">
      <div className="wrap me-in">
        <figure className="pr-fig" onPointerMove={open} onPointerLeave={open} onClick={() => show(face + 1)}>
          <div className="pr" role="img" aria-label={`Portrait de ${NAME} : illustré, taillé dans la pierre, puis dessiné en points`} style={{ "--turn": turn } as CSSProperties}>
            <div ref={row} className="pr-row">
              {FLUTES.map((i) => (
                <div key={i} className="pr-s" style={{ "--i": i } as CSSProperties}>
                  <div className="pr-p">{FACES.map((f, k) => <i key={k} className={`pr-${k}`} style={{ "--f": k, "--img": near ? `url(${f.img})` : "none" } as CSSProperties} />)}</div>
                </div>
              ))}
            </div>
          </div>
          <figcaption>En malgache, <em lang="mg">mahery</em> veut dire « fort ». Ajoutez <em lang="mg">fo</em>, le cœur : <em lang="mg">maherifo</em>, le héros.</figcaption>
        </figure>
        <div className="me-tx">
          <h2>
            <span className="me-l"><span>Je suis {NAME},</span></span> <span className="me-l"><span>développeur</span></span>{" "}
            {FACES.map((f, k) => (
              <Fragment key={f.word}>
                <span className="me-l"><span>{k === 2 && "et "}
                  <button type="button" aria-pressed={face === k} onClick={() => show(k)} onPointerEnter={(e) => { if (e.pointerType === "mouse") show(k); }} onFocus={() => show(k)}>{f.word}</button>{f.end}
                </span></span>{" "}
              </Fragment>
            ))}
          </h2>
          <p className="me-cap" key={face} aria-live="polite">{FACES[face].cap}</p>
          <p className="me-lead">Développeur front-end spécialisé en JavaScript et TypeScript, je conçois des applications web modernes et j'y intègre l'intelligence artificielle : systèmes RAG, agents autonomes et applications basées sur des LLM.</p>
        </div>
      </div>
    </section>
  );
}
