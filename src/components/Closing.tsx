import { useRef, useState, type CSSProperties, type FormEvent } from "react";
import { CONTACT_HREF, CONTACT_LABEL } from "../data";
import { EASE, gsap, prefersReduced, useGsapContext } from "../motion";
import { lapis } from "../roman";

const PROJECTS = ["un site web", "une application web", "un assistant IA", "un outil interne", "autre chose"];
const EMPTY = { name: "", what: "", who: "" };
type Say = typeof EMPTY;

/** Le message, dans les mots du visiteur ; une case laissée vide n'y fait pas de trou. */
const compose = ({ name, what, who }: Say) =>
  ["Bonjour Mahery,", [name && `Je m'appelle ${name}.`, (what || who) && `Je voudrais créer ${what || "un projet"}${who && ` pour ${who}`}.`].filter(Boolean).join(" "), ""].join("\n\n");
console.assert(compose({ name: "Awa", what: "un site web", who: "" }) === "Bonjour Mahery,\n\nJe m'appelle Awa. Je voudrais créer un site web.\n\n", "Closing : une case vide doit disparaître du message");

/** Bords usés de la feuille : le même tracé irrégulier à gauche et à droite. */
const frayed = (() => {
  const x = (k: number) => (4 + 3.4 * Math.sin(k * 2.4) + 2.6 * Math.sin(k * 5.1 + 1)).toFixed(1), n = 64, at = Array.from({ length: n + 1 }, (_, k) => k);
  return `polygon(${[...at.map((k) => `${x(k)}px ${(k / n) * 100}%`), ...at.reverse().map((k) => `calc(100% - ${x(k + 9)}px) ${(k / n) * 100}%`)].join(",")})`;
})();

/** Bouton « copier » ; si le navigateur refuse, il le dit : l'adresse reste lisible à côté. */
function Copy({ text, label }: { text: string; label: string }) {
  const [state, set] = useState(label);
  const copy = () => navigator.clipboard.writeText(text).then(() => "Copié", () => "Copie refusée").then((s) => { set(s); setTimeout(() => set(label), 2200); });
  return <button type="button" className="tl" onClick={copy}><span aria-live="polite">{state}</span></button>;
}

/** La lettre : un rouleau de papyrus se déroule, le visiteur remplit trois blancs, et le sceau de cire prépare l'e-mail. */
export default function Closing() {
  const root = useRef<HTMLFormElement>(null);
  const [say, setSay] = useState<Say>(EMPTY), [sent, setSent] = useState(false);
  const words = Object.fromEntries(Object.entries(say).map(([k, v]) => [k, v.trim()])) as Say;

  useGsapContext(root, (motion) => {
    if (!motion) return;
    const q = gsap.utils.selector(root);
    gsap.fromTo(root.current, { "--u": 0.06 }, { "--u": 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top 82%", end: "bottom 94%", scrub: 0.5 } }); // le rouleau s'ouvre jusqu'au bas de l'écran
    gsap.from(q(".pa-seal img"), { scale: 1.8, y: -150, rotation: -26, autoAlpha: 0, duration: 0.55, ease: "power3.in", scrollTrigger: { trigger: q(".pa-seal")[0], start: "top 86%", once: true } });
  });

  const write = (k: keyof Say) => (e: { currentTarget: HTMLInputElement | HTMLSelectElement }) => setSay({ ...say, [k]: e.currentTarget.value });

  const send = (e: FormEvent) => {
    e.preventDefault();
    const subject = `Projet : ${words.what || "premier contact"}${words.name && ` (${words.name})`}`;
    const href = `${CONTACT_HREF}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(compose(words).replace(/\n/g, "\r\n"))}`;
    const open = () => { Object.assign(document.createElement("a"), { href }).click(); setSent(true); };
    if (prefersReduced()) return open();
    const seal = root.current!.querySelector(".pa-seal img");
    gsap.killTweensOf(seal); // le sceau s'enfonce dans la cire, puis la lettre part
    gsap.timeline().to(seal, { scale: 1.12, autoAlpha: 1, y: 0, rotation: 0, duration: 0.2, ease: "power2.out" }).to(seal, { scale: 0.94, duration: 0.12, ease: "power3.in" }).to(seal, { scale: 1, duration: 0.7, ease: EASE.out }).call(open, undefined, "<0.1");
  };

  return (
    <section className="lettre feuille" id="contact" aria-labelledby="pa-t">
      <form ref={root} className="pa clair" onSubmit={send}>
        <div className="pa-page">
          <div className="pa-f" aria-hidden style={{ clipPath: frayed } as CSSProperties} />
          <h2 className="titre" id="pa-t" aria-label="Le prochain livre commence par une lettre.">{["Le prochain", "livre commence", "par une lettre."].map((l) => <span key={l} aria-hidden>{lapis(l)}</span>)}</h2>
          <p className="recit pa-svb"><abbr lang="la" title="Si vales, bene est, ego valeo">S.V.B.E.E.V.</abbr> « Si tu vas bien, tant mieux ; moi, je vais bien. » Bien des lettres romaines s'ouvraient ainsi. La vôtre n'a que trois blancs à remplir.</p>
          <p className="pa-say">
            <span>Bonjour Mahery, je m'appelle <span className="bl" data-v={say.name || "votre nom"}><input aria-label="Votre nom" name="name" autoComplete="name" maxLength={60} placeholder="votre nom" value={say.name} onChange={write("name")} /></span>.</span>{" "}
            <span>Je voudrais créer <span className="bl bl--pick" data-v={say.what || "un site, une application…"}>
                <select aria-label="Ce que vous voulez créer" value={say.what} onChange={write("what")} data-empty={!say.what || undefined}>
                  <option value="" disabled hidden>un site, une application…</option>
                  {PROJECTS.map((p) => <option key={p}>{p}</option>)}
                </select></span></span>{" "}
            <span>pour <span className="bl" data-v={say.who || "mon entreprise, une idée…"}><input aria-label="Pour qui ou pour quoi" name="who" autoComplete="organization" maxLength={90} placeholder="mon entreprise, une idée…" value={say.who} onChange={write("who")} /></span>.</span>
          </p>
          <div className="pa-bas">
            <div className="pa-aide">
              <p role="status">{sent
                ? "Votre messagerie s'ouvre avec ce texte. Si rien ne s'ouvre, copiez-le et envoyez-le à l'adresse ci-dessous."
                : "Le sceau ouvre votre messagerie avec ce texte : vous relisez, vous envoyez, je réponds sous 24 h."}</p>
              <p className="pa-row"><a className="tl" href={CONTACT_HREF}>{CONTACT_LABEL}</a><Copy text={CONTACT_LABEL} label="Copier l'adresse" />{sent && <Copy text={compose(words)} label="Copier le message" />}</p>
            </div>
            <button type="submit" className="pa-seal"><img src="/rome/sceau.webp" alt="" width={440} height={440} loading="lazy" decoding="async" /><span className="btn">Sceller et préparer l'e-mail</span></button>
          </div>
        </div>
        <i className="pa-r" aria-hidden /><i className="pa-r pa-r2" aria-hidden />
      </form>
    </section>
  );
}
