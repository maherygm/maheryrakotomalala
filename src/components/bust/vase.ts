import * as THREE from "three";
import type { Tier } from "../world/world";
import { BUMP, FORM, NOISE, RELIEF, seg, smooth } from "./kit";

export const AMPHORA = "/models/amphora.glb";
/** Décor peint, en masque : R = argile laissée nue (le reste est couvert de vernis noir), G = rehauts d'or. */
export const PAINT = (t: Tier) => `/models/amphora-${t === "high" ? "4k" : "2k"}.webp`;

/** Six tableaux autour de la panse, un tous les 60° : 0 pour le proème, puis un par chant. */
const PANELS = 6;
export const VTURN = Array.from({ length: PANELS }, (_, k) => (-(k + 0.5) * Math.PI) / 3);
/** Le tour de potier : à la fin de chaque étape, le vase passe au tableau suivant. */
export const WHEEL = 0.76;
/** Nombre de tableaux peints : chacun arrive nu et se peint au début de son chant (le premier, une fois le vase formé). */
export function paintAt(p: number) {
  const k = Math.min(PANELS - 1, Math.floor(p));
  return k + smooth(k ? seg(p - k, 0.02, 0.5) : seg(p, 0.3, 0.72));
}
console.assert(paintAt(0) === 0 && paintAt(2) === 2 && paintAt(2.5) === 3 && paintAt(7) === PANELS, "vase : un tableau par chant, tous peints à la fin");

/** Le dernier chant (étape 6) : le vase se défait, du col au pied, en une mer de points. */
export const meltAt = (p: number) => smooth(seg(p, 5.94, 6.3));

/** Plan de chaque étape : le vase entier, puis de près devant chaque tableau (les monstres vus d'en bas), enfin l'horizon marin. */
export const VCAM = ([
  [[0, 0.74, 2.75], [0, 0.5, 0]],
  [[0, 0.64, 1.52], [0, 0.515, 0]],
  [[0, 0.36, 1.46], [0, 0.53, 0]],
  [[0, 0.7, 1.5], [0, 0.515, 0]],
  [[0, 0.5, 1.4], [0, 0.52, 0]],
  [[0, 0.66, 1.5], [0, 0.515, 0]],
  [[0, 0.62, 2.75], [0, 0.44, 0]],
] as const).map((c) => c.map((v) => new THREE.Vector3(...v)));

/**
 * L'amphore du CV : argile orangée, vernis noir brillant, rehauts d'or.
 * uPaint avance d'une unité par tableau : la figure se pose par traînées de pinceau, du haut vers le bas, encore humide (brillante) sur son bord.
 */
export function makeVase(geo: THREE.BufferGeometry, map: THREE.Texture, tier: Tier, glow: THREE.Color) {
  map.flipY = false; // UV au format glTF
  map.anisotropy = tier === "low" ? 2 : 8;
  map.needsUpdate = true;
  const u = { uSolid: { value: 0 }, uPaint: { value: 0 }, uMask: { value: map }, uGlow: { value: glow } };
  const mat = new THREE.MeshStandardMaterial({ color: "#ffffff" });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = "varying vec3 vObj;\nvarying vec2 vTex;\n" + sh.vertexShader
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n\tvObj = transformed;\n\tvTex = uv;");
    sh.fragmentShader = `uniform float uSolid, uPaint;\nuniform vec3 uGlow;\nuniform sampler2D uMask;\nvarying vec3 vObj;\nvarying vec2 vTex;\n${NOISE}${BUMP}
float tour( vec3 p ) { // traces du tour : fins sillons horizontaux, et le grain de l'argile
	return 0.00014 * sin( p.y * 520.0 + 2.0 * bNoise( p * 9.0 ) ) * bNoise( p * vec3( 7.0, 22.0, 7.0 ) ) + 0.0005 * bNoise( p * 120.0 );
}\n` + sh.fragmentShader
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
	vec2 pMask = texture2D( uMask, vTex ).rg; // avant tout discard : les dérivées restent valides
${FORM("0.92")}
	float pAt = vTex.x * 6.0, pNo = min( floor( pAt ), 5.0 );
	vec2 pQ = vec2( pAt - pNo - 0.1, vTex.y - 0.4295 ) / vec2( 0.8, 0.3235 ); // la figure, dans son cadre (0 à 1, haut-gauche)
	float pIn = step( 0.0, pQ.x ) * step( pQ.x, 1.0 ) * step( 0.0, pQ.y ) * step( pQ.y, 1.0 );
	float pHair = bNoise( vec3( pQ.x * 3.0, pQ.y * 46.0, pNo * 7.0 ) ); // poils du pinceau
	float pLag = clamp( uPaint - pNo, 0.0, 1.0 ) * 1.32 - ( 0.7 * pQ.y + 0.22 * pQ.x + 0.2 * pHair + 0.02 ); // > 0 : le pinceau est passé
	float pOn = mix( 1.0, smoothstep( 0.0, 0.02, pLag ), pIn );
	float pClay = mix( 1.0, pMask.r, pOn ), pGold = pMask.g * mix( 1.0, smoothstep( 0.08, 0.16, pLag ), pIn );
	float pWet = pIn * pOn * ( 1.0 - pClay ) * ( 1.0 - smoothstep( 0.02, 0.24, pLag ) );`)
      .replace("#include <color_fragment>", `#include <color_fragment>
	float pFire = bNoise( vObj * 5.0 ) * 0.6 + bNoise( vObj * 23.0 ) * 0.4; // cuisson inégale
	vec3 pEarth = mix( vec3( 0.47, 0.125, 0.038 ), vec3( 0.66, 0.225, 0.075 ), pFire ) * ( 0.94 + 0.12 * bNoise( vObj * 90.0 ) );
	diffuseColor.rgb = mix( mix( vec3( 0.0075, 0.0052, 0.004 ), pEarth, pClay ), vec3( 0.72, 0.42, 0.14 ), pGold );`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n\troughnessFactor = mix( mix( mix( 0.3, 0.07, pWet ), 0.66, pClay ), 0.3, pGold );")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n\tmetalnessFactor = 0.85 * pGold;")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n\tnormal = ${RELIEF("tour")};`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
	totalEmissiveRadiance += uGlow * ( bEdge * 6.0 + pIn * pGold * ( 0.12 + 1.6 * ( 1.0 - smoothstep( 0.12, 0.4, pLag ) ) ) );`);
  };
  const mesh = new THREE.Mesh(geo, mat), shadows = tier !== "low";
  mesh.receiveShadow = shadows;
  mesh.visible = false;
  return {
    group: mesh as THREE.Object3D,
    /** p : avancement dans l'Odyssée ; solid : le vase prend forme (0 → 1) */
    update(p: number, solid: number) {
      u.uSolid.value = solid; u.uPaint.value = paintAt(p);
      mesh.visible = solid > 0.001; mesh.castShadow = shadows && solid > 0.5;
    },
    dispose() { mat.dispose(); },
  };
}
export type Vase = ReturnType<typeof makeVase>;
