import { useRef, type ElementType } from "react";
import { gsap, SplitText } from "../gsap";
import { useGsapContext } from "../useGsapContext";
import { DUR, EASE, STAGGER, SCROLL_START } from "../tokens";

interface Props { as?: ElementType; className?: string; children: string; delay?: number }

/**
 * Titre révélé ligne par ligne derrière un masque (SplitText + ScrollTrigger).
 * Mouvement réduit : simple fondu de 180 ms. Le texte reste lisible par les lecteurs d'écran (aria-label auto).
 * Usage : <SplitReveal as="h2" className="h2">Mon titre</SplitReveal>
 */
export default function SplitReveal({ as: Tag = "h2", className = "", children, delay = 0 }: Props) {
  const ref = useRef<HTMLElement>(null);

  useGsapContext(ref, (motion) => {
    const el = ref.current!;
    const trigger = { trigger: el, start: SCROLL_START, once: true };
    if (!motion) {
      el.classList.remove("sr-wait");
      gsap.from(el, { autoAlpha: 0, duration: DUR.fade, scrollTrigger: trigger });
      return;
    }
    let split: SplitText | undefined;
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (cancelled) return;
      split = SplitText.create(el, {
        type: "lines", mask: "lines", autoSplit: true,
        onSplit: (self) => {
          el.classList.remove("sr-wait");
          // le masque rogne les jambages (g, y, p) : on agrandit sa zone sans changer l'interligne
          self.masks?.forEach((m) => { (m as HTMLElement).style.paddingBottom = ".14em"; (m as HTMLElement).style.marginBottom = "-.14em"; });
          return gsap.from(self.lines, {
            yPercent: 110, duration: DUR.reveal, ease: EASE.out, stagger: STAGGER.lines, delay,
            scrollTrigger: trigger,
          });
        },
      });
    });
    return () => { cancelled = true; split?.revert(); el.classList.remove("sr-wait"); };
  }, [children]);

  return <Tag ref={ref} className={`${className} sr-wait`}>{children}</Tag>;
}
