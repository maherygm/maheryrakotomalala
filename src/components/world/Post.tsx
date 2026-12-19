import { Bloom, EffectComposer, N8AO, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";

/**
 * n8ao repasse toute la scène deux fois par image dès qu'il voit un matériau transparent (fondus, plan filaire, vitres) :
 * on garde l'occlusion sur les surfaces opaques seulement.
 */
function opaqueOnly(p: unknown) {
  const pass = p as { autoDetectTransparency: boolean; configuration: { transparencyAware: boolean } } | null;
  if (pass) { pass.autoDetectTransparency = false; pass.configuration.transparencyAware = false; }
}

/**
 * Étalonnage plein jour, fidèle aux couleurs du site : tone mapping « neutral » (Khronos PBR Neutral) qui garde les teintes
 * de base et ne compresse que les hautes lumières. Bloom sélectif : seuil 1.4, seules les émissives (LED, lampes, enseigne)
 * et le halo du soleil le dépassent, pas les façades éclairées.
 * « high » : occlusion ambiante (N8AO), MSAA 4×, grain léger. « mid » : bloom + vignette, sans AO, MSAA ni grain.
 */
export default function Post({ tier }: { tier: "high" | "mid" }) {
  return tier === "high" ? (
    <EffectComposer multisampling={4}>
      {/* shortcut: AO en pleine résolution, halfRes plante avec three 0.187 (cible multiple de n8ao 1.10.3) ; à réactiver après mise à jour de n8ao */}
      <N8AO ref={opaqueOnly} aoRadius={2} distanceFalloff={0.6} intensity={2.2} quality="medium" />
      <Bloom mipmapBlur luminanceThreshold={1.4} intensity={0.4} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <Vignette darkness={0.32} offset={0.3} />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.08} />
    </EffectComposer>
  ) : (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur luminanceThreshold={1.4} intensity={0.4} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <Vignette darkness={0.32} offset={0.3} />
    </EffectComposer>
  );
}
