import { useRef, type CSSProperties, type PointerEvent } from "react";
import { EASE, gsap, prefersReduced, useGsapContext } from "../motion";
import { Seams, pct, shine, useBreak } from "./Slab";
import Temple from "./Temple";

/** L'inscription, répétée dans chaque éclat : un segment ne se coupe jamais, donc les lignes tombent au même endroit partout. */
const Inscription = () => (
  <div className="fe-tx">
    <p className="fe-a"><span><b>Un problème</b> <b>est une chance</b></span><span><b>de faire</b> <b>de son mieux.</b></span></p>
    <p className="fe-b"><span><b>Je m'assure</b> <b>que votre projet</b></span><span><b>y arrive.</b></span></p>
  </div>
);

/**
 * « La fêlure » : une dalle gravée se brise au scroll, la lumière passe entre les éclats, puis l'or la répare (kintsugi)
 * et allume la seconde phrase. Un clic frappe la pierre : les éclats sautent, l'or tient.
 * Mouvement réduit : la dalle est déjà réparée, sans défilement épinglé.
 */
export default function Intro() {
  const b = useBreak();
  const pin = useRef<HTMLDivElement>(null);
  const slab = useRef<HTMLDivElement>(null);

  useGsapContext(pin, (motion) => {
    if (!motion) return;
    const q = gsap.utils.selector(pin), shards = q(".sl-sh");
    // chaque éclat s'éloigne du point d'impact ; le petit éclat arraché (le dernier) vient vers nous
    const away = b.shards.map(({ c }, i) => {
      const dx = c[0] - b.hit[0], dy = c[1] - b.hit[1], n = Math.hypot(dx, dy) || 1, last = i === b.shards.length - 1;
      return { x: last ? -0.05 : (dx / n) * 0.05 + dx * 0.16, y: last ? 0.1 : (dy / n) * 0.05 + dy * 0.2, z: last ? 420 : 60 + (i % 3) * 70, r: (i % 2 ? 1 : -1) * (last ? 34 : 5 + (i % 4) * 2.5), d: n };
    });
    const order = away.map((a, i) => [a.d, i]).sort((m, n) => m[0] - n[0]).map(([, i]) => shards[i]);
    const W = () => slab.current!.offsetWidth, H = () => slab.current!.offsetHeight;

    gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: pin.current, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true } })
      .fromTo(q(".sl-crack"), { "--r": "0%", autoAlpha: 1 }, { "--r": "130%", duration: 0.09, ease: "power1.in" }, 0.05)
      .to(slab.current, { x: 5, duration: 0.008, repeat: 5, yoyo: true }, 0.07)
      .fromTo(q(".sl-whole"), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.001 }, 0.15)
      .to(q(".sl-crack"), { autoAlpha: 0, duration: 0.03 }, 0.15)
      .fromTo(q(".fe-glow"), { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.15)
      .fromTo(shards, { x: 0, y: 0, z: 0, rotationX: 0, rotationY: 0, rotationZ: 0 }, {
        x: (i) => away[i].x * W(), y: (i) => away[i].y * H(), z: (i) => away[i].z,
        rotationX: (i) => -away[i].r * 1.3, rotationY: (i) => away[i].r * 1.5, rotationZ: (i) => away[i].r * 0.45, duration: 0.27, ease: "power2.out",
      }, 0.15)
      .to(order, { x: 0, y: 0, z: 0, rotationX: 0, rotationY: 0, rotationZ: 0, duration: 0.2, ease: "power2.inOut", stagger: 0.008 }, 0.46)
      .to(q(".fe-glow"), { opacity: 0, duration: 0.16 }, 0.58)
      .fromTo(q(".sl-seam"), { "--r": "0%" }, { "--r": "135%", duration: 0.24, ease: "power1.inOut" }, 0.6)
      .fromTo(slab.current, { "--g": 0 }, { "--g": 115, duration: 0.13 }, 0.77)
      .fromTo(q(".fe-hint"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, 0.9)
      .set({}, {}, 1);
  }, [b]);

  const strike = (e: PointerEvent<HTMLDivElement>) => {
    if (prefersReduced()) return;
    const el = e.currentTarget, r = el.getBoundingClientRect();
    el.querySelectorAll(".sl-k").forEach((k, i) => {
      const { c } = b.shards[i], dx = r.left + c[0] * r.width - e.clientX, dy = r.top + c[1] * r.height - e.clientY;
      const n = Math.hypot(dx, dy) || 1, f = 30 * Math.exp(-n / (r.width * 0.3));
      gsap.killTweensOf(k);
      gsap.timeline()
        .to(k, { x: (dx / n) * f, y: (dy / n) * f, z: -f * 3, rotationX: (-dy / n) * f * 0.5, rotationY: (dx / n) * f * 0.5, duration: 0.09, ease: "power3.out" })
        .to(k, { x: 0, y: 0, z: 0, rotationX: 0, rotationY: 0, duration: 1.1, ease: "elastic.out(1,0.42)" });
    });
    gsap.fromTo(el.querySelector(".sl-seam"), { filter: "brightness(2.6)" }, { filter: "brightness(1)", duration: 1.1, ease: EASE.out, clearProps: "filter" });
  };

  return (
    <section className="intro">
      <h2 className="vh">Un problème est une chance de faire de son mieux. Je m'assure que votre projet y arrive.</h2>
      <div ref={pin} className="fe" aria-hidden>
        <div className="fe-in">
          <div ref={slab} className="sl fe-sl" onPointerMove={shine} onPointerDown={strike}
            style={{ "--ix": pct(b.hit[0]), "--iy": pct(b.hit[1]) } as CSSProperties}>
            <div className="fe-glow" />
            {b.shards.map((s, i) => (
              <div key={i} className="sl-sh" style={{ left: pct(s.x), top: pct(s.y), width: pct(s.w), height: pct(s.h) }}>
                <div className="sl-k">
                  <div className="sl-cut" style={{ clipPath: s.clip, "--a": `${i * 67}deg` } as CSSProperties}>
                    <div className="sl-face" style={{ left: pct(-s.x / s.w), top: pct(-s.y / s.h), width: pct(1 / s.w), height: pct(1 / s.h) }}><Inscription /></div>
                  </div>
                </div>
              </div>
            ))}
            <div className="sl-whole"><div className="sl-face"><Inscription /></div></div>
            <svg className="sl-crack" viewBox="0 0 100 100" preserveAspectRatio="none"><path d={b.line} /></svg>
            <Seams b={b} />
            <div className="sl-light" />
            <p className="fe-hint">Frappez la pierre : l'or tient.</p>
          </div>
        </div>
      </div>
      <Temple />
    </section>
  );
}
