import { useRef, type ElementType, type ReactNode } from "react";
import { gsap } from "../gsap";
import { useGsapContext } from "../useGsapContext";
import { DUR, EASE, STAGGER, DIST, SCROLL_START } from "../tokens";

/** Fait entrer les enfants directs en cascade (opacité + léger décalage vertical). */
export default function Stagger({ as: Tag = "div", className, children }: { as?: ElementType; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useGsapContext(ref, (motion) => {
    const items = Array.from(ref.current!.children);
    gsap.from(items, {
      autoAlpha: 0, y: motion ? DIST.rise : 0,
      duration: motion ? DUR.reveal : DUR.fade, ease: EASE.out, stagger: motion ? STAGGER.items : 0,
      scrollTrigger: { trigger: ref.current, start: SCROLL_START, once: true },
    });
  });
  return <Tag ref={ref} className={className}>{children}</Tag>;
}
