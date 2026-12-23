import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { BUMP, FORM, HEAD, NOISE, RELIEF, TRAME } from "./kit";

type U<T> = { value: T };
export interface Shared {
  uHead: U<THREE.Vector2>; uTime: U<number>; uSolid: U<number>; uGlow: U<THREE.Color>;
  /** tracé de Vitruve, or qui monte (0 → 1), second visage de Janus (0 → 1) */
  uLines: U<number>; uGold: U<number>; uJanus: U<number>;
  /** taille : marbre brut, front de taille (z), polissage (y) */
  uRaw: U<number>; uCut: U<number>; uPolish: U<number>;
}
export const shared = (): Shared => ({
  uHead: { value: new THREE.Vector2() }, uTime: { value: 0 }, uSolid: { value: 0 }, uGlow: { value: new THREE.Color("#f0b867").multiplyScalar(1.6) },
  uLines: { value: 0 }, uGold: { value: 0 }, uJanus: { value: 0 }, uRaw: { value: 0 }, uCut: { value: 9 }, uPolish: { value: 2 },
});

/** Distance au plan où se rejoignent les deux têtes de Janus (> 0 : côté visage) ; incliné, parce que les oreilles du modèle ne sont pas à la même profondeur : une seule reste de chaque côté. */
const JANUS = "#define JANUS( p ) ( dot( ( p ).xz, vec2( 0.26, 0.9656 ) ) + 0.0325 )";

/**
 * Le marbre de Carrare du buste : veines grises, creux assombris (occlusion précalculée, attribut _ao), et tout ce qui lui arrive dans le récit :
 * tête qui suit le pointeur, matière qui se forme du pied vers la tête, tracé rouge de Vitruve, or de Midas qui monte par plaques, taille puis polissage.
 * leaf : la couronne, toujours en or. twin : le second visage de Janus, moitié avant de la même tête (ou couronne) qui pivote d'un demi-tour.
 */
export function bustMaterial(u: Shared, leaf = false, twin = false) {
  const m = new THREE.MeshStandardMaterial({ color: leaf ? "#d99a3c" : "#e4ded3", roughness: leaf ? 0.34 : 0.46, metalness: leaf ? 1 : 0, side: THREE.DoubleSide, shadowSide: leaf ? THREE.DoubleSide : THREE.BackSide });
  m.customProgramCacheKey = () => `buste ${leaf} ${twin}`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, TRAME);
    sh.vertexShader = `${HEAD}\n${JANUS}\nuniform float uJanus;\nattribute float _ao;\nvarying float vAo;\nvarying vec3 vObj;\n` + sh.vertexShader
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\n\tmat3 hR = headRot( position );\n\tobjectNormal = hR * objectNormal;
	${leaf ? "" : `vec3 jP = PIVOT + hR * ( position - PIVOT ), jR0 = jP - vec3( 0.0, min( jP.y, 0.7 ), - 0.01 ); // près de la jonction, les deux têtes rentrent l'une dans l'autre, vers leur axe, au lieu de s'arrêter net
	float jT = clamp( JANUS( jP ) / 0.05, 0.0, 1.0 ), jK = 0.13 * uJanus * smoothstep( 0.46, 0.52, jP.y );
	objectNormal = normalize( objectNormal - vec3( 0.26, 0.0, 0.9656 ) * dot( jR0, objectNormal ) * jK / 0.05 * 6.0 * jT * ( 1.0 - jT ) );`}
	${twin ? "float jA = uJanus * 3.14159265, jC = cos( jA ), jS = sin( jA );\n\tmat3 jR = mat3( jC, 0.0, - jS, 0.0, 1.0, 0.0, jS, 0.0, jC );\n\tobjectNormal = jR * objectNormal;" : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n\ttransformed = PIVOT + hR * ( transformed - PIVOT );\n\tvObj = transformed;\n\tvAo = _ao;
	${leaf ? "" : "transformed -= jR0 * jK * ( 1.0 - jT * jT * ( 3.0 - 2.0 * jT ) );"}
	${twin ? "transformed = jR * ( transformed + vec3( 0.0, 0.0, 0.01 ) ) - vec3( 0.0, 0.0, 0.01 );" : ""}`);
    sh.fragmentShader = `${JANUS}\nuniform float uSolid, uLines, uTime, uRaw, uCut, uPolish, uGold, uJanus;\nuniform vec3 uGlow;\nvarying float vAo;\nvarying vec3 vObj;\n${NOISE}${BUMP}
float bRaw = 0.0, bGold = 0.0, bInk = 0.0;
float gradine( vec3 p ) { // ciseau denté : hachures fines, presque toutes dans la même direction, par coups interrompus
	float a = 0.5 + 1.1 * bHash( floor( p * 13.0 + 1.6 * bNoise( p * 17.0 ) ) );
	return bRaw * ( 0.0007 * smoothstep( 0.35, 0.7, bNoise( p * 26.0 ) ) * sin( dot( p.xy + 0.6 * p.z, vec2( cos( a ), sin( a ) ) ) * 460.0 ) + 0.0042 * bNoise( p * 44.0 ) );
}
float ligne( float v, float at ) { float d = abs( v - at ), w = fwidth( v ) * 0.9 + 0.0006; return smoothstep( w * 2.0, w, d ); }\n` + sh.fragmentShader
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n${FORM("0.92")}
	${twin ? "if ( uJanus < 0.01 || JANUS( vObj ) < 0.0 || vObj.y < 0.452 ) discard;" : "if ( uJanus > 0.0 && JANUS( vObj ) < 0.0 && vObj.y > 0.5 && dot( vec2( dot( vObj.xz, vec2( 0.9656, - 0.26 ) ), JANUS( vObj ) ), vec2( sin( uJanus * 3.14159265 ), cos( uJanus * 3.14159265 ) ) ) > 0.0 ) discard;"}
	bRaw = uRaw * ( 1.0 - smoothstep( -0.02, 0.02, vObj.y - uPolish ) );
	bEdge += uRaw * ( 0.55 * ( 1.0 - smoothstep( 0.0, 0.0055, abs( vObj.z - uCut ) ) ) + 0.35 * ( 1.0 - smoothstep( 0.0, 0.007, abs( vObj.y - uPolish ) ) ) );
	float gT = uGold * 1.24 - 0.12 - ( 0.7 * vObj.y / 0.92 + 0.3 * bNoise( vObj * 11.0 ) );        // l'or monte du socle vers la tête, par plaques
	bGold = smoothstep( 0.0, 0.012, gT );
	bEdge += step( 0.001, uGold ) * step( uGold, 0.999 ) * smoothstep( 0.035, 0.0, abs( gT ) ) * 0.7;`)
      .replace("#include <color_fragment>", leaf ? "#include <color_fragment>\n\tdiffuseColor.rgb *= 0.45 + 0.55 * vAo;" : `#include <color_fragment>
	float mN = bNoise( vObj * 4.6 + 1.7 * bNoise( vObj * 10.0 ) ), mV = ( 1.0 - smoothstep( 0.0, 0.05, abs( mN - 0.5 ) ) ) * bNoise( vObj * 5.0 + 3.0 );
	diffuseColor.rgb *= ( 0.95 + 0.09 * bNoise( vObj * 2.4 ) ) * ( 1.0 - 0.17 * mV ) * ( 1.0 - 0.1 * bRaw );
	if ( uLines > 0.0 ) { // Vitruve : le visage en trois parts égales, du menton aux narines, aux sourcils, à la naissance des cheveux ; courbes de niveau sur le drapé
		float h = vObj.y * 62.0, iso = 1.0 - clamp( abs( fract( h - 0.5 ) - 0.5 ) / max( fwidth( h ), 1e-4 ), 0.0, 1.0 );
		float scan = 1.0 - smoothstep( 0.0, 0.12, vObj.y - ( uLines * 1.5 - 0.3 ) );
		bInk = scan * uLines * max( iso * ( 1.0 - smoothstep( 0.44, 0.5, vObj.y ) ) * 0.75, step( 0.0, vObj.z ) * step( 0.482, vObj.y ) * max( ligne( vObj.x, 0.0 ) * step( vObj.y, 0.807 ), max( max( ligne( vObj.y, 0.487 ), ligne( vObj.y, 0.592 ) ), max( ligne( vObj.y, 0.697 ), ligne( vObj.y, 0.802 ) ) ) ) );
		diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.42, 0.045, 0.02 ), bInk );
	}
	diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.72, 0.42, 0.13 ), bGold );`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n\troughnessFactor = mix( mix( roughnessFactor, 0.95, bRaw ), 0.24, bGold );")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n\tmetalnessFactor = max( metalnessFactor, bGold );")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n\tif ( uRaw > 0.0 ) normal = ${RELIEF("gradine")};`)
      .replace("#include <lights_fragment_maps>", "#include <lights_fragment_maps>\n#if defined( USE_ENVMAP ) && defined( STANDARD )\n\tiblIrradiance *= 0.3; radiance *= mix( 0.7, 1.0, max( bGold, metalnessFactor ) );\n#endif")
      .replace("#include <aomap_fragment>", `
	float bA = mix( pow( max( vAo, 0.0 ), 0.65 ), 1.0, 0.16 );
	${leaf ? "" : "float bIn = gl_FrontFacing ? smoothstep( 0.0, 0.1, vAo ) : 0.08; bA *= gl_FrontFacing ? 1.0 : 0.12; reflectedLight.directDiffuse *= bIn; reflectedLight.directSpecular *= bIn; // sous le drapé, le buste est creux et sombre"}
	reflectedLight.indirectDiffuse *= bA; reflectedLight.indirectSpecular *= bA * bA; reflectedLight.directDiffuse *= mix( 1.0, bA, 0.35 );`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += uGlow * bEdge * 4.0;");
  };
  return m;
}

/** Marbre des accessoires (piédestal, étagère) : mêmes veines que le buste, dans le repère du monde. */
export function marble(color: string, rough = 0.5) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, TRAME);
    sh.vertexShader = "varying vec3 vW;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
	vec4 mW = vec4( transformed, 1.0 );
	#ifdef USE_INSTANCING
		mW = instanceMatrix * mW; mW.xyz = transformed * 1.3 + vec3( float( gl_InstanceID ) * 3.7 );
	#else
		mW = modelMatrix * mW;
	#endif
	vW = mW.xyz;`);
    sh.fragmentShader = `varying vec3 vW;\n${NOISE}\n` + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
	diffuseColor.rgb *= ( 0.88 + 0.2 * bNoise( vW * 1.7 ) ) * ( 1.0 - 0.18 * bVein( vW ) ) * ( 0.95 + 0.1 * bNoise( vW * 60.0 ) );`);
  };
  return m;
}

/** Points tirés au hasard sur la surface du buste : positions, normales, aléas. */
export function sampleSurface(geo: THREE.BufferGeometry, n: number) {
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(geo)).build();
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), rnd = new Float32Array(n * 4), p = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    sampler.sample(p, q); p.toArray(pos, i * 3); q.toArray(nor, i * 3);
    for (let k = 0; k < 4; k++) rnd[i * 4 + k] = Math.random();
  }
  return { pos, nor, rnd };
}

/** Le vol commun à la poussière et aux feuilles : sur le buste (s = 0) ou dans un anneau de vent incliné autour de lui (s = 1) ; elles partent les unes après les autres. */
const FLIGHT = /* glsl */ `${HEAD}
attribute vec4 aRnd;
uniform float uTime, uScatter;
float gone() { float s = clamp( ( uScatter - aRnd.x * 1.25 ) * 4.0, 0.0, 1.0 ); return s * s * ( 3.0 - 2.0 * s ); } // à fond : 60 % en orbite, 20 % restent sur le buste
vec3 ring( vec3 p, float wide ) {
  float a = atan( p.z, p.x ) + aRnd.y * 2.0 + uTime * ( 0.1 + 0.16 * aRnd.z ), r = 0.58 + wide * aRnd.x * aRnd.x;
  vec3 q = vec3( cos( a ) * r, ( aRnd.w - 0.5 ) * 0.09 * ( 1.0 + wide ) + 0.02 * sin( a * 3.0 + aRnd.z * 6.2832 ), sin( a ) * r );
  return vec3( q.x, 0.52 + q.y * 0.95 - q.z * 0.31, q.y * 0.31 + q.z * 0.95 ); // incliné de 18°
}`;
/** Poussière de marbre et d'or. */
export function makeDust(s: ReturnType<typeof sampleSurface>, u: Shared) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(s.pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(s.nor, 3)); g.setAttribute("aRnd", new THREE.BufferAttribute(s.rnd, 4));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 2); // l'orbite déborde du buste
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uHead: u.uHead, uTime: u.uTime, uScatter: { value: 1 }, uScale: { value: 1000 }, uPoints: { value: 1 }, uXray: { value: 0 }, uColor: { value: new THREE.Color("#fff1d8") } },
    vertexShader: `${FLIGHT}
uniform float uScale, uPoints, uXray;
varying float vA;
void main() {
  mat3 hR = headRot( position );
  vec3 p = PIVOT + hR * ( position - PIVOT ), n = hR * normal;
  float s = gone();
  vec3 q = mix( p, ring( p, 0.9 ), s ) + n * ( sin( 3.14159 * s ) * 0.2 + 0.004 * sin( uTime * 2.0 + aRnd.z * 40.0 ) ); // gonfle en vol, respire au repos
  vec4 mv = modelViewMatrix * vec4( q, 1.0 );
  gl_Position = projectionMatrix * mv;
  gl_PointSize = 0.0045 * uScale * ( 0.5 + aRnd.y ) / -mv.z;
  vA = uPoints * mix( 1.0, 0.55 + 0.45 * sin( uTime * 2.0 + aRnd.w * 40.0 ), s ); // scintille en orbite
  vA *= mix( 1.0, 1.5 * pow( max( dot( normalize( normalMatrix * n ), vec3( 0.46, 0.34, 0.82 ) ), 0.0 ), 1.6 ), uXray ); // rayons X : éclairé de côté, les traits se lisent
}`,
    fragmentShader: `uniform vec3 uColor;
varying float vA;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float a = vA * ( 1.0 - smoothstep( 0.0, 0.25, dot( c, c ) ) );
  if ( a < 0.004 ) discard;
  gl_FragColor = vec4( uColor, a );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  return new THREE.Points(g, m);
}

/** Les feuilles de la Sibylle : le buste entier est fait de feuilles d'or, que le vent emporte. */
export function makeLeaves(s: ReturnType<typeof sampleSurface>, n: number, u: Shared) {
  const g = new THREE.InstancedBufferGeometry(), v: number[] = [], ix: number[] = [], K = 4;
  for (let i = 0; i <= K; i++) { const t = i / K, w = 0.3 * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.05)) ** 0.8; v.push(-w, t - 0.5, 0.07 * w, 0, t - 0.5, -0.06 * Math.sin(Math.PI * t), w, t - 0.5, 0.07 * w); }
  for (let i = 0; i < K; i++) for (const o of [0, 1]) { const a = i * 3 + o; ix.push(a, a + 1, a + 4, a, a + 4, a + 3); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix);
  g.setAttribute("aPos", new THREE.InstancedBufferAttribute(s.pos.subarray(0, n * 3), 3)); g.setAttribute("aNor", new THREE.InstancedBufferAttribute(s.nor.subarray(0, n * 3), 3)); g.setAttribute("aRnd", new THREE.InstancedBufferAttribute(s.rnd.subarray(0, n * 4), 4));
  g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uHead: u.uHead, uTime: u.uTime, uScatter: { value: 0 }, uGrow: { value: 0 }, uLamp: { value: new THREE.Vector3(-1, 1.4, 1.6) } },
    vertexShader: `${FLIGHT}
attribute vec3 aPos, aNor;
uniform float uGrow;
varying vec3 vN, vV, vP;
varying float vR;
mat3 spin( vec3 a, float t ) { float c = cos( t ), s = sin( t ), o = 1.0 - c; return mat3( o * a.x * a.x + c, o * a.x * a.y + a.z * s, o * a.z * a.x - a.y * s, o * a.x * a.y - a.z * s, o * a.y * a.y + c, o * a.y * a.z + a.x * s, o * a.z * a.x + a.y * s, o * a.y * a.z - a.x * s, o * a.z * a.z + c ); }
void main() {
  mat3 hR = headRot( aPos );
  vec3 p = PIVOT + hR * ( aPos - PIVOT ), n = normalize( hR * aNor );
  float s = gone(), k = 1.0 - smoothstep( uGrow * 1.3 - 0.3, uGrow * 1.3, aRnd.z ); // les feuilles poussent les unes après les autres
  vec3 up = normalize( vec3( aRnd.y - 0.5, - 0.9, aRnd.w - 0.5 ) ), t = normalize( up - n * dot( up, n ) + 1e-4 ), b = cross( t, n ); // au repos : couchées comme un plumage
  vec3 ax = normalize( aRnd.xyz - 0.47 );
  mat3 R = spin( ax, s * ( 2.0 + uTime * ( 0.6 + 1.6 * aRnd.w ) ) ) * mat3( b, t, n );
  float size = mix( 0.050, 0.075, aRnd.y ) * k * mix( 1.0, 1.25, s );
  vec3 l = R * ( position + vec3( 0.0, 0.0, 0.10 + 0.25 * position.y * position.y ) ) * size;
  vec4 w = modelMatrix * vec4( mix( p, ring( p, 1.5 ), s ) + n * sin( 3.14159 * s ) * 0.25 + l, 1.0 );
  vP = w.xyz; vV = cameraPosition - w.xyz; vR = aRnd.w;
  vN = mat3( modelMatrix ) * R * normalize( vec3( position.x * 1.2, 0.25 * position.y, 1.0 ) );
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `uniform vec3 uLamp;
varying vec3 vN, vV, vP;
varying float vR;
void main() {
  vec3 V = normalize( vV ), N = normalize( vN ) * ( gl_FrontFacing ? 1.0 : - 1.0 ), L = normalize( uLamp - vP ), H = normalize( L + V );
  float d = max( dot( N, L ), 0.0 ), s = pow( max( dot( N, H ), 0.0 ), 26.0 ), f = pow( 1.0 - max( dot( N, V ), 0.0 ), 3.0 );
  vec3 gold = mix( vec3( 0.80, 0.46, 0.12 ), vec3( 0.50, 0.42, 0.12 ), smoothstep( 0.55, 1.0, vR ) );
  gl_FragColor = vec4( gold * ( 0.10 + 1.05 * d ) + vec3( 1.0, 0.78, 0.42 ) * s * 1.5 + vec3( 0.16, 0.42, 0.34 ) * f * 0.35, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}
