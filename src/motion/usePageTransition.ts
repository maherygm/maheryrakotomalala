import { useEffect } from "react";
import { prefersReduced } from "./useReducedMotion";
import { lenis } from "./useSmoothScroll";

type VTDoc = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };

/**
 * Navigation par ancres (#works…) avec transition de page (View Transitions API).
 * Adapté du pattern page-transition (SPA Vite) : sortie floue + entrée ease-out.
 * Repli : Lenis smooth / saut direct si mouvement réduit.
 */
export function usePageTransition() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href")!.slice(1);
      const target = id ? document.getElementById(id) : document.documentElement;
      if (!target) return;
      e.preventDefault();
      const go = () => {
        if (lenis) lenis.scrollTo(target as HTMLElement, { immediate: true });
        else target.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: "start" });
        history.replaceState(null, "", id ? `#${id}` : location.pathname);
        (target as HTMLElement).setAttribute("tabindex", "-1");
        (target as HTMLElement).focus({ preventScroll: true });
      };
      const d = document as VTDoc;
      if (prefersReduced()) return go();
      if (d.startViewTransition) {
        const vt = d.startViewTransition(go);
        vt?.finished.catch(() => {});
      } else if (lenis) lenis.scrollTo(target as HTMLElement, { duration: 1.4 });
      else target.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
}
