import * as THREE from "three";
import type { Tier } from "../world/world";
import { NOISE, TRAME } from "./kit";

export const TEMPLE = "/models/temple.glb", CAMPAGNA = "/models/campagna.webp", SOL = "/models/sol.webp";
/** Hauteur du sol du temple (m) : le piédestal porte le buste en y = 0. */
export const GROUND = -0.78;
/** Colonnes de face : écartement [écran large, écran haut] ; le nom tient en une ligne ou en deux. */
const X1 = [0.86, 0.6], X2 = [1.86, 1.5], ZF = 0.55, ZB = -1.05;

/** Lumière précalculée dans Blender : _l l'aube, _n la nuit au feu des braseros (racine carrée de la luminance / 4). */
const BAKED_VS = /* glsl */ `
attribute vec3 _l, _n;
varying vec3 vL, vNt, vP;
void main() {
  vL = _l; vNt = _n;
  vec4 w = vec4( position, 1.0 );
  #ifdef USE_INSTANCING
    w = instanceMatrix * w;
  #endif
  w = modelMatrix * w; vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const STONE = /* glsl */ `
vec3 stone( vec3 p, vec3 c ) { // marbre clair : nuages larges, veines grises
  float n = bNoise( p * 2.1 + 1.6 * bNoise( p * 5.0 ) ), v = 1.0 - smoothstep( 0.0, 0.06, abs( n - 0.5 ) );
  return c * ( 0.90 + 0.16 * bNoise( p * 1.3 + 7.0 ) ) * ( 1.0 - 0.16 * v * bNoise( p * 3.0 ) ) * ( 0.965 + 0.07 * bNoise( p * 70.0 ) );
}`;
/** Le décor apparaît et s'efface par plaques, comme un enduit qui tombe (même langage que le mur peint). */
const FADE = /* glsl */ `if ( 0.6 * bNoise( vP * 2.4 ) + 0.4 * bNoise( vP * 13.0 ) > uShow * 1.3 - 0.15 ) discard;`;
const BAKED_FS = /* glsl */ `
uniform float uNight, uShow, uFire;
uniform vec3 uTint;
varying vec3 vL, vNt, vP;
${NOISE}${STONE}
void main() {
  ${FADE}
  vec3 light = mix( vL * vL, vNt * vNt * uFire, uNight ) * 4.0;
  gl_FragColor = vec4( stone( vP, uTint ) * light, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** Sol en opus sectile, comme au Panthéon : carrés et disques de porphyre, de serpentine et de jaune antique, sous la lumière précalculée. */
const FLOOR_FS = /* glsl */ `
uniform float uNight, uShow, uFire;
uniform sampler2D uMap;
uniform vec3 uSky;
varying vec2 vUv;
varying vec3 vP;
${NOISE}${STONE}
void main() {
  ${FADE}
  vec2 q = vP.xz / 0.62, c = floor( q ), f = fract( q ) - 0.5;
  float odd = mod( c.x + c.y, 2.0 ), k = bHash( vec3( c, 3.0 ) );
  vec3 white = vec3( 0.56, 0.51, 0.45 ), red = vec3( 0.20, 0.052, 0.046 ), green = vec3( 0.066, 0.105, 0.078 ), yellow = vec3( 0.46, 0.27, 0.105 );
  float sq = max( abs( f.x ), abs( f.y ) ), fw = fwidth( q.x ) + 0.002;
  vec3 a = odd > 0.5 ? mix( k > 0.5 ? red : green, yellow, smoothstep( 0.35 - fw, 0.35 + fw, length( f ) ) ) : mix( k > 0.4 ? yellow : red, white, smoothstep( 0.27 - fw, 0.27 + fw, sq ) );
  a = mix( a, white, smoothstep( 0.455 - fw, 0.455 + fw, sq ) );
  a *= 1.0 - 0.6 * smoothstep( 0.495 - fw, 0.5, sq );
  vec3 l = texture2D( uMap, vec2( vUv.x * 0.5, vUv.y ) ).rgb, n = texture2D( uMap, vec2( 0.5 + vUv.x * 0.5, vUv.y ) ).rgb;
  vec3 V = normalize( cameraPosition - vP ), c3 = stone( vP * 2.0, a * 1.25 ) * mix( l * l, n * n * uFire, uNight ) * 4.0;
  c3 = mix( c3, uSky * ( 0.55 + 0.45 * bNoise( vP * 3.0 ) ), 0.62 * pow( 1.0 - clamp( V.y, 0.0, 1.0 ), 4.0 ) ); // marbre poli : l'horizon s'y reflète
  gl_FragColor = vec4( c3, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const FIRE_FS = /* glsl */ `
uniform float uTime, uNight, uShow;
varying vec2 vUv;
varying float vK;
${NOISE}
void main() {
  vec2 p = vec2( vUv.x - 0.5, vUv.y );
  float n = bNoise( vec3( p.x * 7.0, p.y * 4.0 - uTime * 2.6, vK + uTime * 0.7 ) ), m = bNoise( vec3( p.x * 15.0, p.y * 9.0 - uTime * 4.2, vK ) );
  p.x += ( n - 0.5 ) * 0.36 * p.y;
  float w = 0.27 * pow( 1.0 - p.y, 0.75 ) * smoothstep( 0.0, 0.16, p.y ) * ( 0.72 + 0.6 * n );
  float a = smoothstep( w, w * 0.2, abs( p.x ) ) * smoothstep( 0.98, 0.3, p.y + 0.34 * m );
  vec3 c = mix( vec3( 1.0, 0.20, 0.03 ), vec3( 1.0, 0.78, 0.34 ), smoothstep( 0.15, 0.95, a ) );
  gl_FragColor = vec4( c * a * mix( 1.5, 3.2, uNight ) * uShow, a );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Le temple : colonnes, entablement, sol, braseros, lettres d'or du nom, et la campagne romaine derrière. */
export function makeTemple(scene: THREE.Object3D, campagna: THREE.Texture, sol: THREE.Texture, horizon: THREE.Color, tier: Tier) {
  const geo = (n: string) => (scene.getObjectByName(n) as THREE.Mesh).geometry;
  campagna.colorSpace = THREE.SRGBColorSpace; campagna.anisotropy = 4;
  const u = { uNight: { value: 0 }, uShow: { value: 1 }, uFire: { value: 1 }, uTime: { value: 0 }, ...TRAME };
  const floorOn = { value: 1 }; // le sol reste sous l'arc, quand le temple n'est plus là
  const baked = (c: THREE.ColorRepresentation) => new THREE.ShaderMaterial({ vertexShader: BAKED_VS, fragmentShader: BAKED_FS, side: THREE.DoubleSide, uniforms: { ...u, uTint: { value: new THREE.Color(c) } } });
  const marble = baked("#ece6da"), back = baked("#ddd2c4"), bronze = baked("#8a5a2c");
  const group = new THREE.Group(), mats: THREE.Material[] = [marble, back, bronze];
  const add = (g: THREE.BufferGeometry, m: THREE.Material, y = 0) => { const o = new THREE.Mesh(g, m); o.position.y = y; group.add(o); return o; };
  add(geo("Entablement"), marble); add(geo("EntablementFond"), back); add(geo("Plafond"), back);

  const M = new THREE.Matrix4(), front = new THREE.InstancedMesh(geo("Colonne"), marble, 6), rear = new THREE.InstancedMesh(geo("ColonneFond"), back, 6);
  const pots = new THREE.InstancedMesh(geo("Brasero"), bronze, 2);
  for (const o of [front, rear, pots]) { o.frustumCulled = false; group.add(o); }

  const floor = add(geo("Sol"), new THREE.ShaderMaterial({ fragmentShader: FLOOR_FS, uniforms: { ...u, uMap: { value: sol }, uSky: { value: horizon }, uShow: floorOn },
    vertexShader: "varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vP = position * vec3( 2.4, 1.0, 1.0 ); vUv.x = clamp( vP.x / 9.0 + 0.5, 0.002, 0.998 ); gl_Position = projectionMatrix * viewMatrix * vec4( vP, 1.0 ); }" }));
  mats.push(floor.material as THREE.Material);

  // lettres de bronze doré : vraies normales, vrais reflets (Environment)
  const gold = new THREE.MeshStandardMaterial({ color: "#f2b95c", metalness: 1, roughness: 0.36, transparent: true, emissive: "#7a3a08", emissiveIntensity: 0.12 });
  mats.push(gold);
  const names = ["NomLarge", "NomHaut", "NomBas"].map((n) => add(geo(n), gold));

  // flammes : deux plans tournés vers la caméra
  const fg = new THREE.InstancedBufferGeometry(); fg.index = new THREE.PlaneGeometry(1, 1).index;
  { const q = new THREE.PlaneGeometry(1, 1); fg.setAttribute("position", q.getAttribute("position")); fg.setAttribute("uv", q.getAttribute("uv")); }
  fg.setAttribute("aK", new THREE.InstancedBufferAttribute(new Float32Array([0, 7.3]), 1)); fg.instanceCount = 2;
  const fire = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fragmentShader: FIRE_FS, uniforms: { ...u, uX: { value: 1.36 } },
    vertexShader: `attribute float aK; uniform float uX; varying vec2 vUv; varying float vK;
void main() { vUv = uv; vK = aK; vec4 c = viewMatrix * vec4( aK > 0.0 ? uX : - uX, ${(GROUND + 0.9).toFixed(3)}, -0.2, 1.0 ); c.xy += position.xy * vec2( 0.3, 0.52 ); gl_Position = projectionMatrix * c; }` });
  const flames = new THREE.Mesh(fg, fire); flames.frustumCulled = false; group.add(flames); mats.push(fire);

  // la campagne à l'aube, peinte sur un seul plan lointain (70° de large)
  campagna.wrapS = THREE.MirroredRepeatWrapping; // doublée en miroir : aucun bord visible quand la caméra tourne
  const W = 2 * 24 * Math.tan(THREE.MathUtils.degToRad(35)), land = new THREE.MeshBasicMaterial({ map: campagna, transparent: true, depthWrite: false, fog: false });
  const landGeo = new THREE.PlaneGeometry(2 * W, (W * 780) / 2600), luv = landGeo.getAttribute("uv");
  for (let i = 0; i < luv.count; i++) luv.setXY(i, luv.getX(i) * 2 - 0.5, 1 - luv.getY(i));
  const far = new THREE.Mesh(landGeo, land); far.position.set(0, 1.25, -19.5); far.renderOrder = -1;
  group.add(far); mats.push(land);

  let tall: boolean | null = null;
  return {
    group,
    /** show : le temple est là (0 → 1) ; night : aube ou nuit ; landOn : le paysage reste visible seul (l'arc) ; climb : crépuscule, vu d'une colonne où l'on monte (0 → 1 ; -1 : ailleurs) */
    update(t: number, show: number, night: number, landOn: number, isTall: boolean, climb: number) {
      group.visible = show > 0.002 || landOn > 0.002;
      if (!group.visible) return;
      if (isTall !== tall) {
        tall = isTall; const k = tall ? 1 : 0, xs = [X1[k], -X1[k], X2[k], -X2[k], 2.86, -2.86];
        xs.forEach((x, i) => { front.setMatrixAt(i, M.makeTranslation(x, GROUND, ZF)); rear.setMatrixAt(i, M.makeTranslation(x, GROUND, ZB)); });
        [1.36, -1.36].forEach((x, i) => pots.setMatrixAt(i, M.makeTranslation(x * (tall ? 0.8 : 1), GROUND, -0.2)));
        front.instanceMatrix.needsUpdate = rear.instanceMatrix.needsUpdate = pots.instanceMatrix.needsUpdate = true;
        fire.uniforms.uX.value = tall ? 1.09 : 1.36;
        names[0].visible = !tall; names[1].visible = names[2].visible = tall;
      }
      u.uTime.value = t; u.uShow.value = show; floorOn.value = Math.max(show, landOn); u.uNight.value = night; u.uFire.value = 0.92 + 0.08 * Math.sin(t * 9) * Math.sin(t * 5.3) + 0.06 * Math.sin(t * 2.1);
      gold.opacity = show; gold.emissiveIntensity = 0.12 + 0.95 * night;
      if (climb < 0) land.color.setRGB(1 - 0.93 * night, 1 - 0.89 * night, 1 - 0.78 * night); else land.color.setRGB(0.6, 0.36, 0.42);
      far.position.y = 1.25 - (climb < 0 ? 0 : 1.75 + 5.2 * climb); land.opacity = Math.max(show, landOn);
      for (const o of group.children) if (o !== far) o.visible = show > 0.002 && (o !== names[0] || !tall) && ((o !== names[1] && o !== names[2]) || !!tall);
      floor.visible = floorOn.value > 0.002 && climb < 0; floor.frustumCulled = false;
      flames.visible = show > 0.002 && tier !== "low" || night > 0;
    },
    dispose() { mats.forEach((m) => m.dispose()); front.dispose(); rear.dispose(); pots.dispose(); fg.dispose(); far.geometry.dispose(); },
  };
}
export type Temple = ReturnType<typeof makeTemple>;
