import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { CONTACT_HREF, CONTACT_LABEL } from "../data";
import { EASE, gsap, prefersReduced, useGsapContext } from "../motion";
import { Seams, pct, shine, useBreak, type Seat } from "./Slab";

const PROJECTS = ["un site web", "une application web", "un assistant IA", "un outil interne", "autre chose"];
const EMPTY = { name: "", what: "", who: "" };
type Say = typeof EMPTY;

/** Le message, dans les mots du visiteur ; une case laissée vide n'y fait pas de trou. */
const compose = ({ name, what, who }: Say) =>
  ["Bonjour Mahery,", [name && `Je m'appelle ${name}.`, (what || who) && `Je voudrais créer ${what || "un projet"}${who && ` pour ${who}`}.`].filter(Boolean).join(" "), ""].join("\n\n");
console.assert(compose({ name: "Awa", what: "un site web", who: "" }) === "Bonjour Mahery,\n\nJe m'appelle Awa. Je voudrais créer un site web.\n\n", "Closing : une case vide doit disparaître du message");

/** Bouton « copier » ; si le navigateur refuse, il le dit : l'adresse reste lisible à côté. */
function Copy({ text, label }: { text: string; label: string }) {
  const [state, set] = useState(label);
  const copy = () => navigator.clipboard.writeText(text).then(() => "Copié", () => "Copie refusée").then((s) => { set(s); setTimeout(() => set(label), 2200); });
  return <button type="button" className="cl-copy" onClick={copy}><span aria-live="polite">{state}</span></button>;
}

/**
 * « Il ne manque qu'une pièce » : la dalle de l'intro revient, sans l'éclat que le choc avait arraché.
 * Un sceau d'or tombe à sa place ; chaque mot du visiteur fait avancer l'or dans les fêlures, et le message est prêt.
 */
export default function Closing() {
  const slab = useRef<HTMLFormElement>(null);
  const [seat, setSeat] = useState<Seat>([0.85, 0.46, 2]);
  const [say, setSay] = useState<Say>(EMPTY), [sent, setSent] = useState(false);
  const b = useBreak(seat);
  const words = Object.fromEntries(Object.entries(say).map(([k, v]) => [k, v.trim()])) as Say;
  const filled = Object.values(words).filter(Boolean).length;

  // les fêlures partent du sceau : on mesure où la mise en page l'a posé
  useLayoutEffect(() => {
    const el = slab.current!, hole = el.querySelector(".cl-hole")!;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect(), h = hole.getBoundingClientRect(), n = (v: number) => Math.round(v * 200) / 200;
      const s: Seat = [n((h.left + h.width / 2 - r.left) / r.width), n((h.top + h.height / 2 - r.top) / r.height), n(r.width / r.height)];
      setSeat((p) => (p.join() === s.join() ? p : s));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useGsapContext(slab, (motion) => {
    if (!motion) return;
    const q = gsap.utils.selector(slab), fall = () => -Math.min(q(".cl-seal")[0].offsetHeight * 0.8, innerHeight * 0.4);
    gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: q(".cl-hole")[0], start: "top 98%", end: "center 56%", scrub: 0.5, invalidateOnRefresh: true } })
      .fromTo(q(".cl-coin"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.06 }, 0)
      .fromTo(q(".cl-coin"), { y: fall, scale: 1.85, rotationX: 1080, rotationZ: 24 }, { y: 0, scale: 1, rotationX: 0, rotationZ: 0, duration: 0.68, ease: "power1.in" }, 0)
      .fromTo(slab.current, { "--l": 0 }, { "--l": 1, duration: 0.32, ease: "power2.out" }, 0.68);
  });

  useEffect(() => {
    gsap.to(slab.current, { "--f": `${37 + filled * 28}%`, duration: prefersReduced() ? 0 : 1.6, ease: EASE.out });
  }, [filled]);

  const write = (k: keyof Say) => (e: { currentTarget: HTMLInputElement | HTMLSelectElement }) => {
    setSay({ ...say, [k]: e.currentTarget.value });
    // les lettres sont coulées : blanches de chaleur, puis elles refroidissent en or
    if (!prefersReduced()) gsap.fromTo(e.currentTarget.parentElement, { "--h": 1 }, { "--h": 0, duration: 1.1, ease: EASE.out });
  };

  const send = (e: FormEvent) => {
    e.preventDefault();
    const subject = `Projet : ${words.what || "premier contact"}${words.name && ` (${words.name})`}`;
    const href = `${CONTACT_HREF}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(compose(words).replace(/\n/g, "\r\n"))}`;
    const open = () => { Object.assign(document.createElement("a"), { href }).click(); setSent(true); };
    if (prefersReduced()) return open();
    const q = gsap.utils.selector(slab);
    gsap.killTweensOf(q(".cl-press, .sl-seam"));
    gsap.timeline()
      .to(q(".cl-press"), { scale: 1.16, duration: 0.2, ease: "power2.out" })
      .to(q(".cl-press"), { scale: 1, duration: 0.11, ease: "power3.in" })
      .fromTo(q(".sl-seam"), { filter: "brightness(2.6)" }, { filter: "brightness(1)", duration: 1.2, ease: EASE.out, clearProps: "filter" })
      .fromTo(q(".sl-whole"), { y: 4 }, { y: 0, duration: 0.5, ease: "elastic.out(1,0.3)" }, "<")
      .call(open, undefined, "<0.15");
  };

  return (
    <section className="closing" id="contact" aria-labelledby="cl-t">
      <form ref={slab} className="sl cl-sl" onSubmit={send} onPointerMove={shine} style={{ "--ix": pct(seat[0]), "--iy": pct(seat[1]) } as CSSProperties}>
        <div className="sl-whole"><div className="sl-face" /></div>
        <svg className="sl-crack" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d={b.line} /></svg>
        <Seams b={b} />
        <div className="sl-light" />
        <h2 id="cl-t">Votre prochain projet commence par un court message.</h2>
        <p className="cl-say">
          <span>Bonjour Mahery, je m'appelle <span className="cl-b" data-v={say.name || "votre nom"}><input aria-label="Votre nom" name="name" autoComplete="name" maxLength={60} placeholder="votre nom" value={say.name} onChange={write("name")} /></span>.</span>{" "}
          <span>Je voudrais créer <span className="cl-b cl-b--pick" data-v={say.what || "un site, une application…"}>
              <select aria-label="Ce que vous voulez créer" value={say.what} onChange={write("what")} data-empty={!say.what || undefined}>
                <option value="" disabled hidden>un site, une application…</option>
                {PROJECTS.map((p) => <option key={p}>{p}</option>)}
              </select></span></span>{" "}
          <span>pour <span className="cl-b" data-v={say.who || "mon entreprise, une idée…"}><input aria-label="Pour qui ou pour quoi" name="who" autoComplete="organization" maxLength={90} placeholder="mon entreprise, une idée…" value={say.who} onChange={write("who")} /></span>.</span>
        </p>
        <button type="submit" className="cl-seal">
          <span className="cl-hole" aria-hidden>
            <span className="cl-coin"><span className="cl-press"><span className="cl-turn">
              {[0, 1, 2, 3, 4, 5, 6].map((i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}
              <img src="/sculpt/coin-back.webp" alt="" width={440} height={440} loading="lazy" decoding="async" />
              <img src="/sculpt/coin-front.webp" alt="" width={440} height={440} loading="lazy" decoding="async" />
            </span></span></span>
          </span>
          <span className="btn">Préparer l'e-mail <i>→</i></span>
        </button>
        <div className="cl-help">
          <p role="status">{sent
            ? "Votre messagerie s'ouvre avec ce texte. Si rien ne s'ouvre, copiez-le et envoyez-le à l'adresse ci-dessous."
            : "Il ne manque qu'une pièce, la vôtre. Votre messagerie s'ouvre avec ce texte : vous relisez, vous envoyez, je réponds sous 24 h."}</p>
          <p className="cl-row"><a className="tl" href={CONTACT_HREF}>{CONTACT_LABEL}</a><Copy text={CONTACT_LABEL} label="Copier l'adresse" />{sent && <Copy text={compose(words)} label="Copier le message" />}</p>
        </div>
      </form>
    </section>
  );
}
