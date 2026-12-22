import { useRef, type CSSProperties } from "react";
import { GITHUB, fleet, odyssey } from "../data";
import { EASE, SplitText, gsap, useGsapContext } from "../motion";
import { useTall } from "../hooks";
import { STAGES, VASE } from "./bust/acts";

/** Une trière en figure rouge : la voile porte le nom du métier, un rameur et une rame par outil. */
function Ship({ name, oars }: { name: string; oars: number }) {
  const at = (i: number) => 64 + ((i + 0.5) * 146) / oars;
  return (
    <svg className="od-ship" viewBox="0 0 280 214" aria-hidden>
      <g className="od-ropes"><path d="M139 18 40 62M139 18 238 92M88 108 74 126M190 106 206 124" /></g>
      <path className="od-mast" d="M139 12V128" />
      <path className="od-sail" d="M84 36C112 41 168 39 194 32C207 58 204 84 190 106C160 113 116 114 88 108C79 84 78 60 84 36Z" />
      <path className="od-mast" d="M76 38 202 29" />
      <text x="140" y="83" textAnchor="middle" fontSize={name.length > 4 ? 28 : 40}>{name}</text>
      <g className="od-heads">{Array.from({ length: oars }, (_, i) => <circle key={i} cx={at(i)} cy={122 - Math.abs(at(i) - 137) * 0.03} r="4.1" />)}</g>
      <path className="od-hull" d="M30 134C15 113 9 84 25 62C33 50 50 49 53 61C55 70 45 74 42 67C39 78 41 98 51 112C62 122 82 126 100 126L214 122C226 119 232 109 233 92L242 90C244 112 241 128 237 139L270 158L231 163C180 173 90 175 56 163C44 157 36 147 30 134Z" />
      <path className="od-ink" d="M54 134C96 142 178 141 234 131M58 146C100 154 178 153 236 146M31 96 41 94M31 106 44 103M22 76 40 76" />
      <path className="od-eye" d="M206 140C212 133 224 132 230 137C224 145 212 146 206 140Z" /><circle className="od-ink-f" cx="218.5" cy="139" r="3.1" />
      <g className="od-oars">{Array.from({ length: oars }, (_, i) => <path key={i} style={{ "--i": i, transformOrigin: `${at(i)}px 150px` } as CSSProperties} d={`M${at(i)} 150l-13 44`} />)}</g>
    </svg>
  );
}

/**
 * Le CV, raconté comme un conte grec. Avec la 3D, une amphore se peint au fil du récit (un tableau par chant), puis se défait
 * en une mer où passent les vaisseaux des compétences ; chaque [data-step] donne sa position à la scène (Drive.p).
 * Sans 3D : les mêmes chants, à côté des tableaux peints.
 */
export default function Resume() {
  const S = STAGES[VASE], root = useRef<HTMLElement>(null), tall = useTall();

  useGsapContext(root, (motion) => {
    if (!motion) return;
    const splits: SplitText[] = [];
    root.current!.querySelectorAll<HTMLElement>(".od-song").forEach((el) => {
      const q = gsap.utils.selector(el), tale = SplitText.create(q(".od-tale"), { type: "words" });
      splits.push(tale);
      // la voix du conteur : le titre se peint, les mots s'allument, la grecque mesure le chemin parcouru
      gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: el, start: "top 66%", end: "bottom 50%", scrub: 0.4 } })
        .fromTo(q(".od-n, h2, h3"), { "--b": 0 }, { "--b": 1, duration: 0.2, stagger: 0.03 }, 0)
        .fromTo(q(".od-cap"), { autoAlpha: 0, rotate: -38, scale: 0.5 }, { autoAlpha: 1, rotate: 0, scale: 1, duration: 0.12, ease: "back.out(2)" }, 0.12)
        .fromTo(tale.words, { opacity: 0.16 }, { opacity: 1, stagger: 0.3 / tale.words.length, duration: 0.03 }, 0.14)
        .fromTo(q(".od-key"), { "--k": 0 }, { "--k": 1, duration: 0.72 }, 0.14)
        .fromTo(q(".od-facts, .sa-cta"), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.1, ease: EASE.out }, 0.3)
        .fromTo(q(".ms-card"), { "--out": 1 }, { "--out": 0, duration: 0.1 }, 0.88) // lu seulement avec la 3D (html.ps-3d)
        .set({}, {}, 1);
    });
    // la flotte entre à la rame : chaque vaisseau à son allure, les rames suivent le scroll
    const f = root.current!.querySelector(".od-fleet")!, q = gsap.utils.selector(f), away = { xPercent: -60, x: () => -innerWidth * 0.7 };
    const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: f, start: "top 60%", end: "bottom 60%", scrub: 0.6 } })
      .fromTo(q("h3"), { "--b": 0 }, { "--b": 1, duration: 0.14 }, 0.02)
      .fromTo(q(".od-say"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, tall ? 0.04 : 0.12)
      .fromTo(q(".od-ship"), { "--row": 0 }, { "--row": 26, duration: 1 }, 0);
    if (tall) q("li").forEach((li) => { // écran haut : les vaisseaux sont l'un sous l'autre, chacun arrive avec sa ligne
      gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: li, start: "top 96%", end: "top 62%", scrub: 0.6 } })
        .fromTo(li.querySelector(".od-ship"), away, { xPercent: 0, x: 0, duration: 1, ease: "power1.out" }, 0)
        .fromTo(li.querySelector(".od-crew"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0.6);
    });
    else tl.fromTo(q(".od-ship"), away, { xPercent: 0, x: 0, duration: 0.42, ease: "power1.out", stagger: { each: 0.05, from: "end" } }, 0.06)
      .fromTo(q(".od-crew"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1, stagger: 0.03 }, 0.44);
    tl.set({}, {}, 1);
    return () => splits.forEach((s) => s.revert());
  }, [tall]);

  return (
    <section ref={root} className="proc od" id={S.id} data-act={VASE} aria-labelledby="od-t">
      <div className="ms od-song" data-step>
        <div className="ms-card">
          <h2 className="sa-title" id="od-t">{S.title.split("|")[0]} <em>{S.title.split("|")[1]}</em></h2>
          <p className="od-say">{S.text}</p>
          <p className="od-tale">Ulysse, dit-on, avait mille tours. J'ai mille onglets ouverts. Muse, aide-moi à n'en fermer aucun, et à chanter dans l'ordre mes travaux, mes compagnons et l'oracle que j'ai fait parler.</p>
          <div className="sa-cta">
            <a className="btn" href="/CV-Mahery-Rakotomalala.pdf" download>Télécharger le CV <i>↓</i></a>
            <a className="sa-link" href={GITHUB} target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>
        <img className="ms-still" src="/sculpt/tableau-0.webp" alt="" width={590} height={875} loading="lazy" decoding="async" />
      </div>
      <ol className="ms-list">
        {odyssey.map((c, i) => (
          <li className="ms od-song" key={c.song} data-step>
            <div className="ms-card">
              <p className="od-n">{c.song}</p>
              <h3>{c.title}</h3>
              <p className="od-tale"><span className="od-cap">{c.tale[0]}</span>{c.tale.slice(1)}</p>
              <i className="od-key" aria-hidden />
              <dl className="od-facts">
                {c.facts.map((x) => <div key={x.what}><dt>{x.when}</dt><dd><b>{x.what}</b>{x.text}</dd></div>)}
              </dl>
            </div>
            <img className="ms-still" src={`/sculpt/tableau-${i + 1}.webp`} alt="" width={590} height={875} loading="lazy" decoding="async" />
          </li>
        ))}
      </ol>
      <div className="ms od-fleet" data-step>
        <div className="ms-card">
          <h3>Le catalogue des vaisseaux</h3>
          <p className="od-say">Homère compta les navires partis pour Troie. Voici les miens, sur la mer couleur de vin : un vaisseau par métier, un rameur par outil.</p>
          <ul>
            {fleet.map((s) => (
              <li key={s.ship}>
                <h4 className="vh">{s.ship}</h4>
                <p className="od-crew">{s.crew}</p>
                <Ship name={s.ship} oars={s.crew.split(", ").length} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
