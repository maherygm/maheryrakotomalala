import { useEffect, useState } from "react";

const Q = "(prefers-reduced-motion: reduce)";

/** Lecture ponctuelle (hors React : boucles, handlers). */
export const prefersReduced = () => typeof matchMedia !== "undefined" && matchMedia(Q).matches;

/** Abonnement aux changements du réglage système (sans rechargement). */
export function onReducedChange(cb: (reduced: boolean) => void) {
  const mq = matchMedia(Q);
  const h = () => cb(mq.matches);
  mq.addEventListener("change", h);
  return () => mq.removeEventListener("change", h);
}

export function useReducedMotion() {
  const [r, setR] = useState(prefersReduced);
  useEffect(() => onReducedChange(setR), []);
  return r;
}

/** Appareil modeste : on réduit la densité (particules, cellules ASCII, pixel ratio). */
export const isLowPower = () =>
  typeof navigator !== "undefined" &&
  (matchMedia("(max-width: 700px)").matches || (navigator.hardwareConcurrency ?? 8) <= 4);
