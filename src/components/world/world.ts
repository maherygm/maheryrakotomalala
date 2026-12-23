export type Tier = "high" | "mid" | "low";

let gpu: string | null | undefined;
/**
 * Nom de la carte graphique, ou null sans WebGL2. Un seul contexte d'essai pour la page, refermé aussitôt :
 * React peut rejouer un premier rendu interrompu, et au-delà d'une quinzaine de contextes le navigateur ferme les plus anciens.
 */
export function probeGpu(): string | null {
  if (gpu !== undefined) return gpu;
  const gl = document.createElement("canvas").getContext("webgl2"), ext = gl?.getExtension("WEBGL_debug_renderer_info");
  gpu = gl ? (ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "") : null;
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return gpu;
}

/** Niveau de qualité : « low » = pas de post-traitement ; « mid » = bloom + vignette sans MSAA ; « high » = tout. */
export function detectTier(): Tier {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const small = matchMedia("(max-width: 700px)").matches;
  const cores = navigator.hardwareConcurrency ?? 8;
  const mem = nav.deviceMemory ?? 8;
  const soft = /swiftshader|llvmpipe|software|mali-4|adreno \(tm\) [23]\d\d/i.test(probeGpu() ?? "");
  if (soft || cores <= 2 || (small && (cores <= 4 || mem <= 4))) return "low";
  if (small || cores <= 4 || mem <= 4) return "mid";
  return "high";
}
