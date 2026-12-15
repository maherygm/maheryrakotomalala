import { useEffect, type RefObject } from "react";
import { gsap, NO_PREF, REDUCE } from "./gsap";

/**
 * Exécute `setup` dans un gsap.matchMedia lié au composant.
 * `motion` est vrai si le mouvement complet est autorisé ; sinon `setup` doit proposer l'alternative (fondu).
 * Tout est annulé (tweens, ScrollTriggers, styles inline) au démontage ou si le réglage système change.
 */
export function useGsapContext(
  scope: RefObject<HTMLElement | null>,
  setup: (motion: boolean) => void | (() => void),
  deps: unknown[] = []
) {
  useEffect(() => {
    const mm = gsap.matchMedia(scope.current ?? undefined);
    mm.add({ ok: NO_PREF, reduce: REDUCE }, (ctx) => setup(!!ctx.conditions?.ok));
    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
