import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "./gsap";
import { onReducedChange, prefersReduced } from "./useReducedMotion";

/** Instance partagée (pour scrollTo programmatique, ex. transitions d'ancres). */
export let lenis: Lenis | null = null;

/** Réglages : duration = inertie (s), plus grand = plus doux. */
const OPTIONS = { duration: 1.15, easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true };

/**
 * Défilement fluide (Lenis) piloté par le ticker GSAP : une seule boucle, ScrollTrigger resynchronisé à chaque scroll.
 * Désactivé si « réduire les animations » est actif (et réagit au changement en direct). Le tactile garde le scroll natif.
 */
export function useSmoothScroll() {
  useEffect(() => {
    const tick = (t: number) => lenis?.raf(t * 1000);
    const start = () => {
      if (lenis) return;
      lenis = new Lenis(OPTIONS);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    };
    const stop = () => {
      if (!lenis) return;
      gsap.ticker.remove(tick);
      lenis.destroy(); lenis = null;
      gsap.ticker.lagSmoothing(500, 33);
    };
    if (!prefersReduced()) start();
    const off = onReducedChange((r) => (r ? stop() : start()));
    return () => { off(); stop(); };
  }, []);
}
