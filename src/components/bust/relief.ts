import * as THREE from "three";
import { NOISE, TRAME } from "./kit";

/**
 * Bas-reliefs : un atlas gris de huit cases (metopes.webp, colonne.webp, 2560 × 3200) donne les normales, la hauteur et l'occlusion.
 * La pierre se fait de l'ombre à elle-même vers la lumière principale : c'est ce qui rend le relief vivant quand la lampe bouge.
 * cell : GLSL qui remplit rN (numéro de case), rQ (place dans la case, y vers le bas), rK (gravé, 0 → 1) et rF (liseré du ciseau) à partir de vW et vL.
 */
export function reliefMaterial(atlas: THREE.Texture, own: Record<string, { value: unknown }>, size: number, cell: string, tint: string) {
  atlas.format = THREE.RedFormat; atlas.anisotropy = 4; // gris : un seul canal, quatre fois moins de mémoire
  const u = { uAtlas: { value: atlas }, uLum: { value: new THREE.Vector4(0, 1, 1, 0) }, ...TRAME, ...own };
  const m = new THREE.MeshStandardMaterial({ color: "#ddd4c6", roughness: 0.62 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = "varying vec3 vW, vL, vNw;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
	vL = position; vec4 rW = vec4( position, 1.0 ); vNw = normal;
	#ifdef USE_INSTANCING
		rW = instanceMatrix * rW;
	#endif
	vW = ( modelMatrix * rW ).xyz; vNw = normalize( mat3( modelMatrix ) * vNw );`);
    sh.fragmentShader = `uniform sampler2D uAtlas;\nuniform vec4 uLum;\n${Object.entries(own).map(([k, v]) => `uniform ${v.value instanceof THREE.Color ? "vec3" : "float"} ${k};`).join("\n")}\nvarying vec3 vW, vL, vNw;\n${NOISE}
float rN = 0.0, rK = 1.0, rF = 0.0, rS = 1.0, rA = 1.0, rH = 0.0;
vec2 rQ = vec2( 0.5 );
float rTile( vec2 q, float row ) { // row 0 : normales x, 1 : normales y
	q = clamp( q, 0.003, 0.997 ); return texture2D( uAtlas, vec2( mod( rN, 4.0 ) + q.x, ( floor( rN / 4.0 ) + q.y + row * 2.0 ) * 0.8 ) * 0.25 ).r;
}
float rSmall( vec2 q, float row ) { q = clamp( q, 0.006, 0.994 ); return texture2D( uAtlas, vec2( ( rN + q.x ) / 8.0, 0.8 + ( row + q.y ) * 0.1 ) ).r; }
float rHigh( vec2 q ) { return ( rSmall( q, 0.0 ) * 0.28 - 0.07 ) * rK; }\n` + sh.fragmentShader
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n${cell}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
	rH = rHigh( rQ ); rA = mix( 1.0, rSmall( rQ, 1.0 ), rK );
	float rW2 = bNoise( vL * 9.0 ) * 0.6 + bNoise( vL * 31.0 ) * 0.4;
	diffuseColor.rgb *= ( 0.9 + 0.16 * bNoise( vL * 1.7 ) ) * ( 1.0 - 0.18 * bVein( vL + rN ) ) * mix( 0.55, 1.0, rA );
	${tint}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
	{
		vec3 rNw = normalize( vNw ), rT = normalize( cross( vec3( 0.0, 1.0, 0.0 ), rNw ) ), rB = cross( rNw, rT );
		vec2 rn = ( vec2( rTile( rQ, 0.0 ), rTile( rQ, 1.0 ) ) * 2.0 - 1.0 ) * rK;
		rn += ( 1.0 - rK ) * 0.16 * ( vec2( bNoise( vL * 95.0 ) + bNoise( vL * 210.0 ), bNoise( vL * 95.0 + 9.0 ) + bNoise( vL * 210.0 + 5.0 ) ) - 1.0 ); // pas encore gravé : pierre dégrossie
		normal = normalize( mat3( viewMatrix ) * ( rT * rn.x + rB * rn.y + rNw * sqrt( max( 0.02, 1.0 - dot( rn, rn ) ) ) ) );
		vec3 rl = uLum.w > 0.5 ? uLum.xyz - vW : uLum.xyz; rl = vec3( dot( rl, rT ), - dot( rl, rB ), max( dot( rl, rNw ), 0.0 ) );
		float rk = max( rl.z / max( length( rl.xy ), 1e-3 ), 0.36 ), rj = 0.6 + 0.8 * bHash( vec3( gl_FragCoord.xy, 1.0 ) );
		vec2 rd = normalize( rl.xy + 1e-4 );
		for ( float i = 1.0; i < 13.0; i ++ ) { float s = 0.017 * ( i + rj - 1.0 ); rS = min( rS, 1.0 - smoothstep( 0.0, 0.016, rHigh( rQ + rd * s ) - rH - rk * s ) ); }
		rS = mix( 1.0, rS, smoothstep( 0.0, 0.07, min( rQ.x, 1.0 - rQ.x ) ) ); // l'ombre ne passe pas d'une case à l'autre : elle s'éteint avant le bord
	}`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
	reflectedLight.directDiffuse *= mix( 0.06, 1.0, rS ); reflectedLight.directSpecular *= rS; reflectedLight.indirectDiffuse *= rA; reflectedLight.indirectSpecular *= rA * rA * 0.5;`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vec3( 1.5, 0.62, 0.16 ) * rF;");
  };
  m.customProgramCacheKey = () => cell + tint + size;
  return { m, u };
}
