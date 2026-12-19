import * as THREE from "three";

/** Monde Blender : 4 îles (1 par acte) + fil de lanternes (épilogue). Positions = celles du .glb. */
export const MODEL = "/models/world-archipelago.glb";

export type Tier = "high" | "mid" | "low";

/**
 * Mise en scène par acte. Caméra : [décalage position, décalage cible] relatifs au centre de l'île
 * (repère glTF : +z = face avant des bâtiments). L'épilogue est calculé sur le centre de l'archipel.
 * fov : plan serré = petit angle (35° Observatoire), plan d'ensemble = grand (52° épilogue).
 */
export const ACTS = [
  { n: "01", island: "Isle1_Atelier", tag: "Front-End & UI", title: "L'Atelier",
    text: "Tout commence ici : une interface claire, accessible, fluide. Composants, grilles, états, détails — chaque pixel a une raison d'être.",
    cam: [[-5.5, 3.6, 13], [-1.6, 2.4, 0]], fov: 44, exposure: 1.0, fog: "#f0d6b8", density: 0.016, key: "#fff0dc", rim: "#ff9a5a" },
  { n: "02", island: "Isle2_Forge", tag: "Full-Stack", title: "La Forge",
    text: "Sous la surface, des couches : API, base de données, authentification, déploiement. Chacune est testée et posée pour tenir la charge.",
    cam: [[-3.5, 3.8, 11], [-1.4, 2.2, 0]], fov: 46, exposure: 0.95, fog: "#d9a27a", density: 0.021, key: "#ffd9b0", rim: "#ff7a3a" },
  { n: "03", island: "Isle3_Observatory", tag: "Intelligence artificielle", title: "L'Observatoire",
    text: "J'y observe les modèles et je les branche à de vrais produits : prompts, outils, recherche, évaluation. Un dialogue, pas une boîte noire.",
    cam: [[3.4, 4.4, 10], [-1.2, 3.5, -0.4]], fov: 35, exposure: 1.18, fog: "#181e36", density: 0.03, key: "#9db4ff", rim: "#ff6a3d" },
  { n: "04", island: "Isle4_Harbor", tag: "Production", title: "Le Port",
    text: "Tout s'assemble, se mesure et prend la mer : CI/CD, performance, monitoring. Le phare reste allumé.",
    cam: [[-4.5, 3, 12.5], [-1, 2.6, -1]], fov: 42, exposure: 1.05, fog: "#eeae86", density: 0.019, key: "#ffe2c0", rim: "#ff9a5a" },
  { n: "05", island: "", tag: "Épilogue", title: "L'Archipel",
    text: "Quatre îles, un seul système. Il ne manque que votre projet.",
    cam: [[0, 21, 40], [0, 0, 0]], fov: 52, exposure: 1.12, fog: "#121830", density: 0.013, key: "#9db4ff", rim: "#ff8a4a" },
] as const;

export const KEY_COLORS = ACTS.map((a) => new THREE.Color(a.key));
export const RIM_COLORS = ACTS.map((a) => new THREE.Color(a.rim));
export const FOG_COLORS = ACTS.map((a) => new THREE.Color(a.fog));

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
