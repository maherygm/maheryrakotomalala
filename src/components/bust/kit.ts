/** Outils partagés par les matières de la scène : lissages, puis bruit et relief en GLSL. */
export const smooth = (t: number) => t * t * (3 - 2 * t);
/** Part de [a, b] parcourue par p, bornée à 0–1. */
export const seg = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

export const NOISE = /* glsl */ `
float bHash( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float bNoise( vec3 x ) {
  vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( bHash( i ), bHash( i + vec3( 1.0, 0.0, 0.0 ) ), f.x ), mix( bHash( i + vec3( 0.0, 1.0, 0.0 ) ), bHash( i + vec3( 1.0, 1.0, 0.0 ) ), f.x ), f.y ),
              mix( mix( bHash( i + vec3( 0.0, 0.0, 1.0 ) ), bHash( i + vec3( 1.0, 0.0, 1.0 ) ), f.x ), mix( bHash( i + vec3( 0.0, 1.0, 1.0 ) ), bHash( i + vec3( 1.0, 1.0, 1.0 ) ), f.x ), f.y ), f.z );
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
