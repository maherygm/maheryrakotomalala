import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useScrolledPast } from "../hooks";

const LINKS = [
  { id: "works", label: "Travaux" },
  { id: "services", label: "Services" },
  { id: "about", label: "À propos" },
] as const;

/** Navigation flottante : apparaît après le hero, met en avant la section visible (aria-current + pastille glissante). */
export default function FloatingNav() {
  const offset = useCallback(() => (document.querySelector<HTMLElement>(".ah-hero")?.offsetHeight ?? 700) - 80, []);
  const visible = useScrolledPast(offset);
  const [active, setActive] = useState<string>("");
  const list = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);

  // Section courante : celle qui traverse la ligne médiane de l'écran
  useEffect(() => {
    const ids = [...LINKS.map(l => l.id), "contact"];
    const els = ids.map(id => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => entries.forEach(e => { if (e.isIntersecting) setActive(e.target.id); }),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    els.forEach(el => io.observe(el));
    const hero = () => { if (scrollY < offset()) setActive(""); };
    addEventListener("scroll", hero, { passive: true });
    return () => { io.disconnect(); removeEventListener("scroll", hero); };
  }, [offset]);

  // Position de la pastille sous le lien actif
  useLayoutEffect(() => {
    const el = list.current?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    setPill(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
  }, [active, visible]);

  return (
    <nav className={`nav${visible ? " show" : ""}`} aria-label="Navigation principale">
      <a className="nav-brand" href="#" aria-label="Retour en haut de page">
        <img src="/avatar.webp" alt="" width={36} height={36} decoding="async" />
      </a>
      <div className="nav-links" ref={list}>
        <i className="nav-pill" aria-hidden="true" style={pill ? { width: pill.w, transform: `translateX(${pill.x}px)`, opacity: 1 } : undefined} />
        {LINKS.map(l => (
          <a key={l.id} data-id={l.id} href={`#${l.id}`} aria-current={active === l.id ? "location" : undefined}>{l.label}</a>
        ))}
      </div>
      <a className="nav-cta" href="#contact" aria-current={active === "contact" ? "location" : undefined}>
        <span className="long">Démarrer un projet</span><span className="short">Contact</span>
        <b aria-hidden="true">→</b>
      </a>
    </nav>
  );
}
