import { useEffect, useRef, useState } from "react";
import type { AnimationItem } from "lottie-web";
import { ScrollTrigger } from "../gsap";
import { onReducedChange, prefersReduced } from "../useReducedMotion";

interface Props {
  /** JSON Lottie importé (ex. import pulse from "../lottie/pulse.json") */
  data: object;
  /** loop : joue `loops` fois quand visible · hover : joue au survol du parent [data-lottie-host] · scroll : progression liée au scroll */
  mode?: "loop" | "hover" | "scroll";
  loops?: number; size?: number; label?: string;
  /** trigger ScrollTrigger pour mode "scroll" (défaut : le composant lui-même) */
  scrollTrigger?: string;
}

/**
 * Lottie léger : lottie-web (build light, SVG) chargé à la demande, avec repli CSS (point fixe) pendant le
 * chargement ou en cas d'échec. Mouvement réduit : image fixe. Hors écran : pause.
 */
export default function LottieIcon({ data, mode = "loop", loops = 3, size = 28, label, scrollTrigger }: Props) {
  const box = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = box.current; if (!el) return;
    let anim: AnimationItem | undefined, io: IntersectionObserver | undefined, st: ScrollTrigger | undefined;
    let off = () => {}, dead = false;

    import("lottie-web/build/player/lottie_light").then(({ default: lottie }) => {
      if (dead) return;
      anim = lottie.loadAnimation({
        container: el, renderer: "svg", loop: mode === "loop" ? Math.max(0, loops - 1) : false, autoplay: false,
        animationData: structuredClone(data), rendererSettings: { progressiveLoad: true, preserveAspectRatio: "xMidYMid meet" },
      });
      const still = () => anim!.goToAndStop(Math.floor(anim!.totalFrames / 2), true);
      const apply = (reduced: boolean) => {
        if (reduced) { still(); return; }
        if (mode === "loop" && io) anim!.goToAndPlay(0, true);
      };
      anim.addEventListener("DOMLoaded", () => {
        if (dead) return;
        setReady(true);
        if (mode === "loop") {
          io = new IntersectionObserver(([e]) => { if (prefersReduced()) return; e.isIntersecting ? anim!.play() : anim!.pause(); }, { threshold: 0.3 });
          io.observe(el);
        } else if (mode === "hover") {
          const host = el.closest<HTMLElement>("[data-lottie-host]") ?? el;
          const enter = () => { if (!prefersReduced()) { anim!.setDirection(1); anim!.goToAndPlay(0, true); } };
          host.addEventListener("pointerenter", enter); host.addEventListener("focusin", enter);
          off = () => { host.removeEventListener("pointerenter", enter); host.removeEventListener("focusin", enter); };
          still();
        } else {
          still();
          if (!prefersReduced()) {
            st = ScrollTrigger.create({
              trigger: scrollTrigger ? document.querySelector(scrollTrigger) ?? el : el, start: "top bottom", end: "bottom top",
              onUpdate: (s) => anim!.goToAndStop(s.progress * (anim!.totalFrames - 1), true),
            });
          }
        }
        if (prefersReduced()) still();
      });
      const stopReduced = onReducedChange((r) => apply(r));
      const prevOff = off; off = () => { prevOff(); stopReduced(); };
    }).catch(() => { /* repli CSS conservé */ });

    return () => { dead = true; io?.disconnect(); st?.kill(); off(); anim?.destroy(); setReady(false); };
  }, [data, mode, loops, scrollTrigger]);

  return (
    <span ref={box} className={`lt${ready ? " ready" : ""}`} style={{ width: size, height: size }}
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <span className="lt-fb"><i /></span>
    </span>
  );
}
