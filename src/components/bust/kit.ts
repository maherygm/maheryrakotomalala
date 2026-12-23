import * as THREE from "three";

/** Outils partagés par les matières de la scène : lissages, puis bruit et relief en GLSL. */
export const smooth = (t: number) => t * t * (3 - 2 * t);
/** Part de [a, b] parcourue par p, bornée à 0–1. */
export const seg = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

/** 32³ valeurs au hasard, les mêmes à chaque visite ; chaque texel porte les quatre coins d'une face de sa maille. */
function lattice() {
  const N = 32, v = new Uint8Array(N ** 3), d = new Uint8Array(4 * N ** 3); let s = 1;
  for (let i = 0; i < v.length; i++) v[i] = (s = (s * 48271) % 2147483647) >> 16; // Park et Miller
  for (let i = 0; i < v.length; i++) {
    const x = i % N, right = i - x + ((x + 1) % N), up = (i % (N * N)) + N < N * N ? N : N - N * N;
    d[4 * i] = v[i]; d[4 * i + 1] = v[right]; d[4 * i + 2] = v[i + up]; d[4 * i + 3] = v[right + up];
  }
  const t = new THREE.Data3DTexture(d, N, N, N); t.needsUpdate = true; return t;
}
/** À joindre aux uniformes de toute matière qui emploie NOISE. */
export const TRAME = { uTrame: { value: lattice() } };

/** Le bruit lit la trame au lieu de recalculer huit hachages : sous Windows, chaque matière se compile deux fois plus vite. Interpolé ici, car le filtre de la carte n'a que 256 crans. */
export const NOISE = /* glsl */ `
uniform highp sampler3D uTrame;
float bHash( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float bNoise( vec3 x ) {
  vec3 i = floor( x ), f = x - i; f = f * f * ( 3.0 - 2.0 * f ); ivec3 c = ivec3( i ) & 31;
  vec4 m = mix( texelFetch( uTrame, c, 0 ), texelFetch( uTrame, ( c + ivec3( 0, 0, 1 ) ) & 31, 0 ), f.z );
  vec2 n = mix( m.xz, m.yw, f.x ); return mix( n.x, n.y, f.y );
}
float bVein( vec3 p ) { // veines du marbre : longues, obliques, qui apparaissent et se perdent
  float t = dot( p, vec3( 1.9, 3.1, 1.3 ) ) + 2.3 * bNoise( p * 1.7 ) + 0.7 * bNoise( p * 5.3 ) + 0.16 * bNoise( p * 19.0 );
  return smoothstep( 0.94, 1.0, abs( sin( t * 1.55 ) ) ) * smoothstep( 0.42, 0.78, bNoise( p * 2.1 + 9.0 ) );
}`;

/**
 * Relief au pixel à partir d'une fonction de hauteur f (en mètres), sans texture (méthode de Mikkelsen) ; p : position objet.
 * f est évaluée en trois points voisins : dériver la hauteur elle-même (dFdx) donnerait des pavés de 2 × 2 pixels.
 */
export const RELIEF = (f: string, p = "vObj") => `bBump( normal, - vViewPosition, vec2( ${f}( ${p} + dFdx( ${p} ) ), ${f}( ${p} + dFdy( ${p} ) ) ) - ${f}( ${p} ) )`;
export const BUMP = /* glsl */ `
vec3 bBump( vec3 N, vec3 P, vec2 dh ) {
  vec3 sx = dFdx( P ), sy = dFdy( P ), r1 = cross( sy, N ), r2 = cross( N, sx );
  float det = dot( sx, r1 );
  return normalize( abs( det ) * N - sign( det ) * ( dh.x * r1 + dh.y * r2 ) );
}`;

/** Une matière qui prend forme : front qui monte du pied vers la tête, en grain (bThr), avec un liseré (bEdge). H : hauteur de l'objet (m). */
export const FORM = (H: string) => /* glsl */ `
	float bD = 0.62 * vObj.y / ${H} + 0.38 * bNoise( vObj * 16.0 );
	float bThr = uSolid * 1.25 - 0.12;
	if ( bD > bThr ) discard;
	float bEdge = ( 1.0 - smoothstep( 0.0, 0.04, bThr - bD ) ) * step( bThr, 1.05 );`;

/** Tête sans squelette : les sommets au-dessus du cou tournent autour de PIVOT, d'autant plus qu'ils sont hauts (le cou se tord en douceur). */
export const HEAD = /* glsl */ `
uniform vec2 uHead;
const vec3 PIVOT = vec3( 0.0, 0.47, -0.02 );
mat3 headRot( vec3 p ) {
  float w = smoothstep( 0.43, 0.56, p.y );
  float a = uHead.x * w, b = uHead.y * w;
  float ca = cos( a ), sa = sin( a ), cb = cos( b ), sb = sin( b );
  return mat3( ca, 0.0, -sa, 0.0, 1.0, 0.0, sa, 0.0, ca ) * mat3( 1.0, 0.0, 0.0, 0.0, cb, sb, 0.0, -sb, cb );
}`;
