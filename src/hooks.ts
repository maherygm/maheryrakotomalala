import { useEffect, useRef, useState } from "react";

/** Ajoute la classe "in" quand l'élément entre dans le viewport. */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, shown ? " in" : ""] as const;
}

/** Vrai quand on a dépassé `offset` pixels de scroll. */
export function useScrolledPast(offset: () => number) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const on = () => setPast(window.scrollY > offset());
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [offset]);
  return past;
}

/** Écran « haut » (portrait, tablette debout) : même seuil que la scène 3D (BustScene) et que styles.css. */
export function useTall(): boolean {
  const [tall, setTall] = useState(() => matchMedia("(max-aspect-ratio:11/10)").matches);
  useEffect(() => {
    const mq = matchMedia("(max-aspect-ratio:11/10)"), on = () => setTall(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return tall;
}
