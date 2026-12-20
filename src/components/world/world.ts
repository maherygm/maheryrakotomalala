export type Tier = "high" | "mid" | "low";

/** Niveau de qualité : « low » = pas de post-traitement ; « mid » = bloom + vignette sans MSAA ; « high » = tout. */
export function detectTier(): Tier {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const small = matchMedia("(max-width: 700px)").matches;
  const cores = navigator.hardwareConcurrency ?? 8;
  const mem = nav.deviceMemory ?? 8;
  let soft = false;
  try {
    const gl = document.createElement("canvas").getContext("webgl");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    const name = ext ? String(gl!.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    soft = /swiftshader|llvmpipe|software|mali-4|adreno \(tm\) [23]\d\d/i.test(name);
  } catch { /* contexte indisponible : on reste prudent ci-dessous */ }
  if (soft || cores <= 2 || (small && (cores <= 4 || mem <= 4))) return "low";
  if (small || cores <= 4 || mem <= 4) return "mid";
  return "high";
}
