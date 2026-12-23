import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useScrolledPast } from "../hooks";
import { roman } from "../roman";
import { STAGES } from "./bust/acts";

const LINKS = [
  { id: "works", label: "Travaux" },
  { id: "services", label: "Services" },
  { id: "about", label: "À propos" },
] as const;
const STORY = "[data-act]:not(#works)";

/**
 * Navigation flottante : apparaît après le hero. Dans un livre du récit, son titre remplace les liens et ouvre le sommaire ;
 * dans les sections de contenu, les liens reviennent (aria-current + pastille glissante). Un trait doré, le long du bas, suit la progression dans la page.
 */
export default function FloatingNav() {
  const offset = useCallback(() => (document.querySelector<HTMLElement>(".hero")?.offsetHeight ?? 700) - 80, []);
  const visible = useScrolledPast(offset);
  const [active, setActive] = useState<string>("");
  const [act, setAct] = useState({ i: 1, on: false }); // dernier acte croisé, et s'il est encore au milieu de l'écran
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);

  // Section courante : celle qui traverse la ligne médiane de l'écran ; les actes sont les [data-act], sauf les projets (qui ont leur lien)
  useEffect(() => {
    const ids = [...LINKS.map(l => l.id), "contact"];
    const els = ids.map(id => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => entries.forEach(e => {
        const el = e.target as HTMLElement;
        if (!el.matches(STORY)) { setActive(a => e.isIntersecting ? el.id : a === el.id ? "" : a); return; }
        const n = Number(el.dataset.act);
        setAct(a => e.isIntersecting ? { i: n, on: true } : a.i === n && a.on ? { i: n, on: false } : a);
      }),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    [...els, ...document.querySelectorAll(STORY)].forEach(el => io.observe(el));
    const onScroll = () => {
      if (scrollY < offset()) setActive("");
      const max = document.documentElement.scrollHeight - innerHeight; // écrit dans le DOM : pas de re-render à chaque scroll
      nav.current?.style.setProperty("--p", String(max > 0 ? Math.min(1, scrollY / max) : 0));
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => { io.disconnect(); removeEventListener("scroll", onScroll); };
  }, [offset]);

  // Position de la pastille sous le lien actif
  useLayoutEffect(() => {
    const el = list.current?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    setPill(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
  }, [active, visible]);

  // Sommaire : se ferme au clic ailleurs, sur Échap (le focus revient au bouton), et quand on sort du récit
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!nav.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    addEventListener("pointerdown", away);
    addEventListener("keydown", esc);
    return () => { removeEventListener("pointerdown", away); removeEventListener("keydown", esc); };
  }, [open]);
  useEffect(() => { if (!act.on || !visible) setOpen(false); }, [act.on, visible]);

  const S = STAGES[act.i];
  return (
    <nav ref={nav} className={`nav${visible ? " show" : ""}${act.on ? " story" : ""}`} aria-label="Navigation principale">
      <a className="nav-brand" href="#" aria-label="Retour en haut de page">
        <img src="/rome/sceau.webp" alt="" width={44} height={44} decoding="async" />
      </a>
      <div className="nav-mid">
        <div className="nav-links" ref={list}>
          <i className="nav-pill" aria-hidden="true" style={pill ? { width: pill.w, transform: `translateX(${pill.x}px)`, opacity: 1 } : undefined} />
          {LINKS.map(l => (
            <a key={l.id} data-id={l.id} href={`#${l.id}`} aria-current={active === l.id ? "location" : undefined}>{l.label}</a>
          ))}
        </div>
        <button ref={btn} type="button" className="nav-act" aria-expanded={open} aria-controls="nav-som" onClick={() => setOpen(o => !o)}>
          <span className="nav-act-t" key={S.n}><span className="vh">Livre {act.i + 1}, </span><b aria-hidden="true">{roman(act.i + 1)}</b>{S.label}</span>
          <small>Sommaire</small>
          <i aria-hidden="true" />
        </button>
      </div>
      <a className="nav-cta" href="#contact" aria-current={active === "contact" ? "location" : undefined}>
        <span className="long">Démarrer un projet</span><span className="short">Contact</span>
      </a>
      <ol id="nav-som" className="nav-som" hidden={!open} onClick={(e) => { if ((e.target as Element).closest("a")) setOpen(false); }}>
        {STAGES.map((s, i) => (
          <li key={s.n}>
            <a href={`#${s.id ?? `acte-${s.n}`}`} aria-current={act.on && act.i === i ? "location" : undefined}><b>{roman(i + 1)}</b>{s.label}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
