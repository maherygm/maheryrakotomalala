import * as THREE from "three";
import { NOISE, TRAME } from "./kit";

/** Le ciel derrière tout : trois couleurs du zénith à l'horizon, des nuages étirés, et la nuit ses étoiles. Un triangle plein écran, orienté par la caméra. */
const SKY_FS = /* glsl */ `
uniform vec3 uTop, uMid, uLow;
uniform float uTime, uNight;
varying vec3 vDir;
${NOISE}
void main() {
  vec3 d = normalize( vDir );
  float h = d.y, band = bNoise( vec3( d.x * 5.0 + uTime * 0.006, h * 34.0, 1.0 ) ) * 0.6 + bNoise( vec3( d.x * 13.0 - uTime * 0.004, h * 70.0, 4.0 ) ) * 0.4;
  vec3 c = mix( uLow, uMid, smoothstep( -0.03, 0.17, h ) );
  c = mix( c, uTop, smoothstep( 0.08, 0.55, h ) );
  float cloud = smoothstep( 0.5, 0.78, band ) * smoothstep( -0.02, 0.1, h ) * smoothstep( 0.75, 0.2, h ) * ( 1.0 - uNight );
  c = mix( c, mix( uLow, vec3( 1.0 ), 0.55 ), cloud * 0.55 );
  if ( uNight > 0.0 ) {
    vec2 s = vec2( atan( d.x, - d.z ), asin( clamp( h, -1.0, 1.0 ) ) ) * 62.0, i = floor( s );
    float r = bHash( vec3( i, 5.0 ) ), m = pow( r, 14.0 );
    vec2 o = 0.5 + 0.34 * ( vec2( bHash( vec3( i, 8.0 ) ), bHash( vec3( i, 9.0 ) ) ) * 2.0 - 1.0 );
    float star = smoothstep( 0.10 + 0.10 * m, 0.0, length( fract( s ) - o ) ) * step( 0.62, r ) * ( 0.25 + 1.9 * m ) * ( 0.75 + 0.25 * sin( uTime * ( 1.0 + 3.0 * r ) + r * 90.0 ) );
    float milk = smoothstep( 0.42, 0.95, bNoise( d * 4.0 ) * 0.5 + bNoise( d * 9.0 ) * 0.3 + bNoise( d * 21.0 ) * 0.2 ) * smoothstep( 0.55, 0.0, abs( d.x * 0.8 + d.y * 0.5 - 0.42 ) );
    c += uNight * ( vec3( 0.95, 0.93, 0.86 ) * star * smoothstep( -0.02, 0.16, h ) + vec3( 0.12, 0.13, 0.22 ) * milk );
  }
  gl_FragColor = vec4( c, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function makeSky() {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const uniforms = { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uTime: { value: 0 }, uNight: { value: 0 }, uInvP: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Matrix4() }, ...TRAME };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, fragmentShader: SKY_FS, depthTest: false, depthWrite: false,
    vertexShader: "uniform mat4 uInvP, uCam; varying vec3 vDir; void main() { vec4 v = uInvP * vec4( position.xy, 1.0, 1.0 ); vDir = ( uCam * vec4( v.xyz / v.w, 0.0 ) ).xyz; gl_Position = vec4( position.xy, 1.0, 1.0 ); }" }));
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  mesh.onBeforeRender = (_r, _s, cam) => { uniforms.uInvP.value.copy((cam as THREE.PerspectiveCamera).projectionMatrixInverse); uniforms.uCam.value.copy(cam.matrixWorld); };
  return { mesh, uniforms };
}

/** z du mur peint (m). */
export const WALL_Z = -0.9;
/**
 * Mur peint à fresque, façon Pompéi : grands panneaux cernés d'un cadre et d'un double filet, frise en haut, enduit passé, taché, fissuré.
 * Il continue de part et d'autre (repère du monde) ; uShow : l'enduit se pose par plaques.
 */
export function makeWall(shadows: boolean) {
  const u = { uPanel: { value: new THREE.Color() }, uFrame: { value: new THREE.Color() }, uLine: { value: new THREE.Color() }, uShow: { value: 0 }, uOff: { value: 0 }, ...TRAME };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.86 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = "varying vec3 vW;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n\tvW = ( modelMatrix * vec4( position, 1.0 ) ).xyz;");
    sh.fragmentShader = `uniform vec3 uPanel, uFrame, uLine;\nuniform float uShow, uOff;\nvarying vec3 vW;\n${NOISE}
float trait( float e, float at, float w ) { float a = fwidth( e ) + 0.0012; return smoothstep( w + a, w, abs( e - at ) ); }\n` + sh.fragmentShader
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
	float wA = bNoise( vec3( vW.xy * 1.7, 2.0 ) ) * 0.65 + bNoise( vec3( vW.xy * 7.0, 5.0 ) ) * 0.35;
	if ( wA > uShow * 1.3 - 0.12 ) discard;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
	vec2 wP = vW.xy + 0.004 * ( vec2( bNoise( vW * 9.0 ), bNoise( vW * 9.0 + 5.0 ) ) - 0.5 ); // la main tremble un peu
	float wX = 1.05 - abs( mod( wP.x - uOff + 1.05, 2.1 ) - 1.05 ), wE = min( wX, min( wP.y - 0.02, 1.46 - wP.y ) );
	vec3 wC = mix( uFrame, uPanel, smoothstep( 0.066, 0.069, wE ) );
	wC = mix( wC, uLine, 0.9 * max( trait( wE, 0.083, 0.0026 ), trait( wE, 0.100, 0.0009 ) ) );
	float wB = wP.y - 1.46; // frise : oves entre deux filets
	if ( wB > 0.0 ) {
		wC = mix( uFrame, uPanel, step( 0.155, wB ) );
		wC = mix( wC, uLine, 0.9 * max( trait( wB, 0.02, 0.0024 ), trait( wB, 0.14, 0.0024 ) ) );
		vec2 o = vec2( mod( wP.x, 0.11 ) - 0.055, wB - 0.092 );
		wC = mix( wC, uLine, 0.85 * trait( length( o * vec2( 1.0, 0.8 ) ) + step( 0.0, o.y ) * 9.0 * step( 0.044, abs( o.y ) ), 0.038, 0.0022 ) );
	}
	if ( wP.y < 0.02 ) wC = uFrame * 0.75;
	float wM = bNoise( vec3( vW.xy * 2.6, 1.0 ) ) * 0.55 + bNoise( vec3( vW.xy * vec2( 9.0, 24.0 ), 3.0 ) ) * 0.3 + bNoise( vec3( vW.xy * 90.0, 7.0 ) ) * 0.15;
	wC *= 0.72 + 0.56 * wM;                                                                       // pigment inégal, coups de brosse
	vec3 wQ = vec3( vW.xy * 1.6, 11.0 );
	float wL = bNoise( wQ ) * 0.5 + bNoise( wQ * 2.1 ) * 0.25 + bNoise( wQ * 4.3 ) * 0.14 + bNoise( wQ * 9.1 ) * 0.07 + bNoise( wQ * 21.0 ) * 0.04;
	wC = mix( wC, vec3( 0.62, 0.54, 0.45 ), smoothstep( 0.690, 0.700, wL ) * 0.22 + smoothstep( 0.52, 0.72, wL ) * 0.06 );                                            // la chaux affleure
	float wK = abs( bNoise( vec3( vW.xy * 2.2 + 0.5 * bNoise( vW * 6.0 ), 21.0 ) ) - 0.5 );
	wC *= 1.0 - 0.5 * smoothstep( 0.0045, 0.0, wK ) * smoothstep( 0.45, 0.7, bNoise( vec3( vW.xy * 0.9, 31.0 ) ) ); // fissures
	diffuseColor.rgb = wC;`);
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), m);
  mesh.position.set(0, 0.2, WALL_Z); // jusqu'à -3,3 m : sur un téléphone, on voit loin sous l'étagère
  mesh.receiveShadow = shadows;
  return { mesh, u };
}
