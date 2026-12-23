const R: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
/** Entier (à partir de 1) → chiffres romains. */
export function roman(n: number): string {
  let s = "";
  for (const [v, c] of R) while (n >= v) { s += c; n -= v; }
  return s;
}
console.assert(roman(2026) === "MMXXVI" && roman(40) === "XL" && roman(9) === "IX", "roman");
/** Écriture lapidaire, pour l'œil seulement : U se grave V. Le vrai texte reste dans un aria-label. */
export const lapis = (s: string) => s.replace(/u/gi, "V");
