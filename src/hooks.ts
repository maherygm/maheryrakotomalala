import { useEffect, useState } from "react";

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
