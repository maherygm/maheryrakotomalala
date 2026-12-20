import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";

/**
 * Étalonnage « salle obscure » : tone mapping neutral (Khronos PBR Neutral) qui garde l'or fidèle et ne compresse que les hautes lumières.
 * Bloom sélectif : seuls les points, le liseré de matière, les courbes de niveau et les reflets de l'or dépassent le seuil.
 * « high » : MSAA 4× et grain de pellicule. « mid » : bloom + vignette, sans MSAA ni grain.
 */
export default function Post({ tier }: { tier: "high" | "mid" }) {
  return tier === "high" ? (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur luminanceThreshold={0.9} intensity={0.7} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <Vignette darkness={0.6} offset={0.25} />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.12} />
    </EffectComposer>
  ) : (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur luminanceThreshold={0.9} intensity={0.6} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <Vignette darkness={0.6} offset={0.25} />
    </EffectComposer>
  );
}
