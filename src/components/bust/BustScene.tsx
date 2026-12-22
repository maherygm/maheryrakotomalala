import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import type { Tier } from "../world/world";
import { CARVE, DRACO, LAST, MODEL, STAGES, VASE, intro, type Drive } from "./acts";
import { BLOCK, CARVE_MAP, cutAt, makeCarve, type Carve } from "./carve";
import { BUMP, FORM, NOISE, RELIEF, seg, smooth } from "./kit";
import { AMPHORA, PAINT, VCAM, VTURN, WHEEL, makeVase, meltAt, type Vase } from "./vase";

useGLTF.preload(MODEL, DRACO);

const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
/** 1 quand l'acte n est tenu, 0 à ses deux jonctions. */
const hold = (f: number, n: number) => smooth(Math.max(0, 1 - 2 * Math.abs(f - n)));
/** Une clé par étape : tenue au début de l'étape, puis glissée vers la suivante à partir de « from ». */
function track(keys: readonly number[], p: number, from = 0.45) {
  const i = clamp(Math.floor(p), 0, keys.length - 1);
  return lerp(keys[i], keys[Math.min(i + 1, keys.length - 1)], smooth(seg(p - i, from, 1)));
}

/** Points échantillonnés sur la surface du buste, selon le niveau de qualité. */
const COUNT: Record<Tier, number> = { high: 60000, mid: 34000, low: 16000 };
const PLASTER = new THREE.Color("#d9d0c3"), GOLD = new THREE.Color("#c8964f");
const SPOT: [number, number, number] = [0.25, 3.0, 0.62], AIM: [number, number, number] = [0, 0.55, 0];
/** Atelier (acte Méthode) : la lampe passe devant, le bloc est posé au sol. */
const LAMP = new THREE.Vector3(1.5, 2.3, 1.95), FLOOR = -0.3;
/** Rotation du bloc à chaque étape de la méthode : entier, de face, dessin des deux côtés, taille de trois quarts, buste de face. */
const TURN = [-0.55, -0.1, 0.62, 0.5, -0.12];
const SHAFT = 3.1; // longueur du faisceau visible (m)
/** Recul des gros plans quand la fenêtre large devient presque carrée. */
const aspectFix = (s: { width: number; height: number }) => Math.max(1, s.width / s.height > 1.1 ? (1.62 * s.height) / s.width : 1);

/** Tête sans squelette : les sommets au-dessus du cou tournent autour de PIVOT, d'autant plus qu'ils sont hauts (le cou se tord en douceur). */
const HEAD = /* glsl */ `
uniform vec2 uHead;
const vec3 PIVOT = vec3( 0.0, 0.47, -0.02 );
mat3 headRot( vec3 p ) {
  float w = smoothstep( 0.43, 0.56, p.y );
  float a = uHead.x * w, b = uHead.y * w;
  float ca = cos( a ), sa = sin( a ), cb = cos( b ), sb = sin( b );
  return mat3( ca, 0.0, -sa, 0.0, 1.0, 0.0, sa, 0.0, ca ) * mat3( 1.0, 0.0, 0.0, 0.0, cb, sb, 0.0, -sb, cb );
}`;
/**
 * Nuage de points : sur la surface (s = 0) ou en orbite sur un anneau incliné autour du buste (s = 1) ; les points partent les uns après les autres.
 * uMorph : la surface passe du buste à l'amphore. uSea : l'amphore se défait, du col au pied, en une mer « couleur de vin » étalée devant la caméra.
 */
const POINTS_VS = /* glsl */ `${HEAD}
attribute vec4 aRnd;
attribute vec3 aPos2, aNor2;
uniform float uTime, uScatter, uSize, uScale, uPoints, uXray, uMorph, uSea, uYaw, uSpan, uEye;
varying float vA, vWine;
void main() {
  mat3 hR = headRot( position );
  vec3 p = mix( PIVOT + hR * ( position - PIVOT ), aPos2, uMorph );
  vec3 n = mix( hR * normal, aNor2, uMorph );
  float e = clamp( uSea * 2.0 - 1.0 + clamp( p.y / 0.92, 0.0, 1.0 ), 0.0, 1.0 ); e = e * e * ( 3.0 - 2.0 * e );
  float far = 1.0 / mix( 0.085, 0.8, pow( aRnd.z, 1.35 ) ); // distance à la caméra : dense à l'horizon, clairsemée au premier plan
  vec3 w = vec3( ( aRnd.w * 2.0 - 1.0 ) * far * uSpan, 0.0, uEye - far );
  w.y = 0.05 * sin( w.x * 1.9 + w.z * 1.1 + uTime * 0.7 ) + 0.035 * sin( w.z * 2.7 - w.x * 1.3 + uTime * 0.9 ) + 0.014 * sin( w.x * 7.1 + w.z * 5.3 - uTime * 1.5 );
  float crest = smoothstep( 0.015, 0.085, w.y );
  w.xz = mat2( cos( uYaw ), sin( uYaw ), -sin( uYaw ), cos( uYaw ) ) * w.xz; // la mer ne tourne pas avec le vase
  p = mix( p, w, e ) + vec3( 0.0, 0.16 * sin( 3.14159 * e ), 0.0 );
  float s = clamp( ( uScatter - aRnd.x * 1.25 ) * 4.0, 0.0, 1.0 ); s = s * s * ( 3.0 - 2.0 * s ); // à fond : 60 % des points en orbite, 20 % restent sur le buste
  float ang = atan( p.z, p.x ) + aRnd.y * 2.0 + uTime * ( 0.1 + 0.16 * aRnd.z );
  float rad = 0.58 + 0.9 * aRnd.x * aRnd.x;
  vec3 ring = vec3( cos( ang ) * rad, ( aRnd.w - 0.5 ) * 0.08 + 0.02 * sin( ang * 3.0 + aRnd.z * 6.2832 ), sin( ang ) * rad );
  ring = vec3( ring.x, 0.52 + ring.y * 0.95 - ring.z * 0.31, ring.y * 0.31 + ring.z * 0.95 ); // anneau incliné de 18°
  vec3 q = mix( p, ring, s ) + n * ( sin( 3.14159 * s ) * 0.2 + 0.004 * sin( uTime * 2.0 + aRnd.z * 40.0 ) ); // gonfle en vol, respire au repos
  vec4 mv = modelViewMatrix * vec4( q, 1.0 );
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uScale * ( 0.5 + aRnd.y ) / -mv.z;
  vA = uPoints * mix( 1.0, 0.55 + 0.45 * sin( uTime * 2.0 + aRnd.w * 40.0 ), s ); // scintille en orbite
  vA *= mix( 1.0, ( 0.2 + 0.8 * crest ) * smoothstep( 1.25, 2.6, far ), e * ( 1.0 - s ) );
  vWine = e * ( 1.0 - s ) * ( 1.0 - crest );
  vA *= mix( 1.0, 1.5 * pow( max( dot( normalize( normalMatrix * n ), vec3( 0.46, 0.34, 0.82 ) ), 0.0 ), 1.6 ), uXray ); // rayons X : éclairé de côté, les traits se lisent
}`;
/** Poussière dorée qui monte lentement dans le faisceau du projecteur. */
const DUST_VS = /* glsl */ `
attribute vec4 aRnd;
uniform float uTime, uScale, uAlpha;
varying float vA;
void main() {
  vec3 p = position;
  p.y = -0.3 + mod( p.y + uTime * ( 0.012 + 0.03 * aRnd.x ), 2.6 );
  p.x += sin( uTime * 0.3 + aRnd.y * 6.2832 ) * 0.06;
  p.z += cos( uTime * 0.23 + aRnd.z * 6.2832 ) * 0.06;
  vec4 mv = modelViewMatrix * vec4( p, 1.0 );
  gl_Position = projectionMatrix * mv;
  gl_PointSize = ( 0.003 + 0.006 * aRnd.w ) * uScale / -mv.z;
  float cone = 1.0 - smoothstep( 0.3, 1.0, length( p.xz ) / ( 0.25 + 0.38 * max( 2.6 - p.y, 0.0 ) ) ); // plus vive dans la lumière
  vA = uAlpha * ( 0.15 + 0.85 * cone ) * ( 0.45 + 0.55 * sin( uTime * ( 0.8 + 2.0 * aRnd.x ) + aRnd.y * 40.0 ) );
}`;
const DOT_FS = /* glsl */ `
uniform vec3 uColor;
varying float vA;
#ifdef SEA
varying float vWine;
#endif
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float a = vA * ( 1.0 - smoothstep( 0.0, 0.25, dot( c, c ) ) );
  if ( a < 0.004 ) discard;
  gl_FragColor = vec4( uColor, a );
  #ifdef SEA
  gl_FragColor.rgb = mix( uColor, vec3( 0.95, 0.09, 0.2 ), vWine );
  #endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** Faisceau du projecteur : cône ouvert, lumineux au centre de sa silhouette et près de la source. */
const SHAFT_VS = /* glsl */ `
uniform float uLen;
varying float vT, vF;
void main() {
  vT = position.z / uLen;
  vec4 mv = modelViewMatrix * vec4( position, 1.0 );
  vF = abs( dot( normalize( normalMatrix * normal ), normalize( -mv.xyz ) ) );
  gl_Position = projectionMatrix * mv;
}`;
const SHAFT_FS = /* glsl */ `
uniform vec3 uColor;
uniform float uAlpha;
varying float vT, vF;
void main() {
  gl_FragColor = vec4( uColor, uAlpha * pow( vF, 3.0 ) * ( 1.0 - 0.75 * vT ) * smoothstep( 0.0, 0.1, vT ) );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

type U<T> = { value: T };
interface Shared { uHead: U<THREE.Vector2>; uTime: U<number>; uSolid: U<number>; uLines: U<number>; uGlow: U<THREE.Color>; uRaw: U<number>; uCut: U<number>; uPolish: U<number> }

/**
 * Plâtre ↔ or (couleur, métal, rugosité pilotés depuis useFrame) + trois effets injectés dans le shader standard :
 * tête qui suit le pointeur, matière qui apparaît du pied vers la tête avec un liseré doré, courbes de niveau qui s'allument.
 * Pendant la taille (uRaw = 1) : traces de gradine sur la peau, ligne d'or là où la pierre est touchée (z = uCut), puis polissage qui descend (y = uPolish).
 */
function bustMaterial(u: Shared) {
  const m = new THREE.MeshStandardMaterial({ color: PLASTER, roughness: 0.72, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = `${HEAD}\nvarying vec3 vObj;\n` + sh.vertexShader
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n\tmat3 hR = headRot( position );\n\tobjectNormal = hR * objectNormal;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n\ttransformed = PIVOT + hR * ( transformed - PIVOT );\n\tvObj = transformed;");
    sh.fragmentShader = `uniform float uSolid, uLines, uTime, uRaw, uCut, uPolish;\nuniform vec3 uGlow;\nvarying vec3 vObj;\n${NOISE}${BUMP}
float bRaw = 0.0;
float gradine( vec3 p ) { // ciseau denté : hachures fines, presque toutes dans la même direction, par coups interrompus
	float a = 0.5 + 1.1 * bHash( floor( p * 13.0 + 1.6 * bNoise( p * 17.0 ) ) );
	return bRaw * ( 0.0007 * smoothstep( 0.35, 0.7, bNoise( p * 26.0 ) ) * sin( dot( p.xy + 0.6 * p.z, vec2( cos( a ), sin( a ) ) ) * 460.0 ) + 0.0042 * bNoise( p * 44.0 ) );
}\n` + sh.fragmentShader
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n${FORM("0.92")}
	bRaw = uRaw * ( 1.0 - smoothstep( -0.02, 0.02, vObj.y - uPolish ) );
	bEdge += uRaw * ( 0.55 * ( 1.0 - smoothstep( 0.0, 0.0055, abs( vObj.z - uCut ) ) ) + 0.35 * ( 1.0 - smoothstep( 0.0, 0.007, abs( vObj.y - uPolish ) ) ) );`)
      .replace("#include <color_fragment>", "#include <color_fragment>\n\tdiffuseColor.rgb *= ( 1.0 - 0.9 * uLines ) * ( 1.0 - 0.1 * bRaw );")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n\troughnessFactor = mix( roughnessFactor, 0.95, bRaw );")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n\tif ( uRaw > 0.0 ) normal = ${RELIEF("gradine")};`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
	float bH = vObj.y * 95.0;
	float bIso = 1.0 - clamp( abs( fract( bH - 0.5 ) - 0.5 ) / max( fwidth( bH ), 1e-4 ), 0.0, 1.0 ); // une courbe par centimètre
	float bScan = exp( -pow( ( vObj.y - mod( uTime * 0.18, 1.4 ) + 0.2 ) * 9.0, 2.0 ) );           // bande de balayage qui monte
	totalEmissiveRadiance += uGlow * ( bIso * uLines * ( 0.5 + 2.5 * bScan ) + bEdge * 6.0 );`);
  };
  return m;
}

function sampleSurface(geo: THREE.BufferGeometry, n: number) {
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(geo)).build();
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), rnd = new Float32Array(n * 4);
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    sampler.sample(p, q);
    p.toArray(pos, i * 3); q.toArray(nor, i * 3);
    for (let k = 0; k < 4; k++) rnd[i * 4 + k] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("aRnd", new THREE.BufferAttribute(rnd, 4));
  g.setAttribute("aPos2", g.getAttribute("position")); g.setAttribute("aNor2", g.getAttribute("normal")); // en attendant l'amphore
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 2); // l'orbite déborde du buste
  return g;
}

function dustGeometry(n: number) {
  const pos = new Float32Array(n * 3), rnd = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const r = Math.sqrt(Math.random()) * 1.5, a = Math.random() * Math.PI * 2;
    pos.set([Math.cos(a) * r, Math.random() * 2.6, Math.sin(a) * r], i * 3);
    for (let k = 0; k < 4; k++) rnd[i * 4 + k] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aRnd", new THREE.BufferAttribute(rnd, 4));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3);
  return g;
}

interface Props { tier: Tier; drive: MutableRefObject<Drive>; onAct: (i: number) => void }

interface Extra { group: THREE.Object3D; dispose(): void }
/** Un second objet de la scène (bloc de marbre, amphore), chargé une fois le hero en place : il ne retarde pas l'arrivée sur le site. */
function Later<T extends Extra>({ api, url, map, make }: { api: MutableRefObject<T | null>; url: string; map: string; make: (g: THREE.BufferGeometry, m: THREE.Texture) => T }) {
  const { scene } = useGLTF(url, DRACO), tex = useTexture(map), { gl, camera, scene: root } = useThree();
  const o = useMemo(() => {
    let g: THREE.BufferGeometry | undefined;
    scene.traverse((n) => { if ((n as THREE.Mesh).isMesh) g = (n as THREE.Mesh).geometry; }); // un seul maillage par fichier
    return make(g!, tex);
  }, [scene, tex, make]);
  useEffect(() => {
    api.current = o;
    gl.compileAsync(o.group, camera, root).catch(() => {}); // shaders prêts avant d'y arriver : pas d'à-coup au scroll
    return () => { api.current = null; o.dispose(); };
  }, [o, api, gl, camera, root]);
  return <primitive object={o.group} />;
}

/**
 * Le buste sous un projecteur, dans le noir. Chaque acte règle sa matière (plâtre, courbes de niveau, points, orbite, or),
 * sa caméra et sa lumière ; tout est interpolé selon f, la position du récit écrite par la page, en passant par un nuage de poussière.
 * À l'arrivée, les points convergent vers le buste puis le plâtre apparaît (intro jouée une fois, au départ du préchargeur).
 */
export default function BustScene({ tier, drive, onAct }: Props) {
  const gltf = useGLTF(MODEL, DRACO);
  const bust = useRef<THREE.Group>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const rimL = useRef<THREE.DirectionalLight>(null);
  const bgRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.Fog>(null);

  const geo = useMemo(() => (gltf.scene.getObjectByName("Bust") as THREE.Mesh).geometry, [gltf.scene]);
  const u = useMemo<Shared>(() => ({ uHead: { value: new THREE.Vector2() }, uTime: { value: 0 }, uSolid: { value: 0 }, uLines: { value: 0 }, uGlow: { value: new THREE.Color("#f0b867").multiplyScalar(1.6) }, uRaw: { value: 0 }, uCut: { value: 9 }, uPolish: { value: 2 } }), []);
  const mat = useMemo(() => bustMaterial(u), [u]);
  const points = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      defines: { SEA: "" }, vertexShader: POINTS_VS, fragmentShader: DOT_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uHead: u.uHead, uTime: u.uTime, uScatter: { value: 1 }, uSize: { value: 0.0045 }, uScale: { value: 1000 }, uPoints: { value: 1 }, uXray: { value: 0 }, uMorph: { value: 0 }, uSea: { value: 0 }, uYaw: { value: 0 }, uSpan: { value: 1 }, uEye: { value: 2.75 }, uColor: { value: new THREE.Color("#f2c27a").multiplyScalar(1.4) } },
    });
    return new THREE.Points(sampleSurface(geo, COUNT[tier]), m);
  }, [geo, tier, u]);
  const dust = useMemo(() => new THREE.Points(dustGeometry(tier === "low" ? 250 : 600), new THREE.ShaderMaterial({
    vertexShader: DUST_VS, fragmentShader: DOT_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: u.uTime, uScale: { value: 1000 }, uAlpha: { value: 0.8 }, uColor: { value: new THREE.Color("#ffd9a0").multiplyScalar(1.3) } },
  })), [tier, u]);
  const shaft = useMemo(() => {
    const g = new THREE.ConeGeometry(0.85, SHAFT, 48, 1, true);
    g.translate(0, -SHAFT / 2, 0); g.rotateX(-Math.PI / 2); // sommet à l'origine, base vers +z
    const m = new THREE.ShaderMaterial({
      vertexShader: SHAFT_VS, fragmentShader: SHAFT_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uLen: { value: SHAFT }, uAlpha: { value: 0.1 }, uColor: { value: new THREE.Color("#ffd9a8") } },
    });
    const mesh = new THREE.Mesh(g, m);
    const holder = new THREE.Group(); holder.position.set(...SPOT); holder.lookAt(new THREE.Vector3(...AIM)); holder.add(mesh);
    return holder;
  }, []);
  const target = useMemo(() => { const o = new THREE.Object3D(); o.position.set(...AIM); return o; }, []);

  // couleurs et poses précalculées : rien n'est alloué image par image
  const cache = useMemo(() => ({
    pos: STAGES.map((s) => new THREE.Vector3(...s.cam[0])), look: STAGES.map((s) => new THREE.Vector3(...s.cam[1])),
    bg: STAGES.map((s) => new THREE.Color(s.bg)), key: STAGES.map((s) => new THREE.Color(s.key)), rim: STAGES.map((s) => new THREE.Color(s.rim)),
    P: new THREE.Vector3(), L: new THREE.Vector3(), D: new THREE.Vector3(), c: new THREE.Color(),
  }), []);
  const st = useRef({ act: -1, time: 0, t0: -1, ptr: new THREE.Vector2(), head: new THREE.Vector2(), free: 1, moved: false, late: false });
  const [late, setLate] = useState(false);
  const carve = useRef<Carve | null>(null), vase = useRef<Vase | null>(null);
  const makeBlock = useCallback((g: THREE.BufferGeometry, m: THREE.Texture) => makeCarve(g, m, points.geometry.getAttribute("position") as THREE.BufferAttribute, tier, u.uGlow.value), [points, tier, u]);
  const makePot = useCallback((g: THREE.BufferGeometry, m: THREE.Texture) => {
    const s = sampleSurface(g, COUNT[tier]);
    points.geometry.setAttribute("aPos2", s.getAttribute("position")); points.geometry.setAttribute("aNor2", s.getAttribute("normal"));
    return makeVase(g, m, tier, u.uGlow.value);
  }, [points, tier, u]);

  useEffect(() => {
    const move = (e: PointerEvent) => { st.current.ptr.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); st.current.moved = true; };
    addEventListener("pointermove", move, { passive: true });
    // buste chargé : le préchargeur peut se retirer (deux images plus tard, une fois les shaders compilés)
    let r = requestAnimationFrame(() => { r = requestAnimationFrame(() => { intro.ready = true; dispatchEvent(new Event("story:ready")); }); });
    return () => { removeEventListener("pointermove", move); cancelAnimationFrame(r); };
  }, []);
  useEffect(() => () => { mat.dispose(); }, [mat]);
  useEffect(() => () => { points.geometry.dispose(); (points.material as THREE.Material).dispose(); }, [points]);
  useEffect(() => () => { dust.geometry.dispose(); (dust.material as THREE.Material).dispose(); }, [dust]);
  useEffect(() => () => { const m = shaft.children[0] as THREE.Mesh; m.geometry.dispose(); (m.material as THREE.Material).dispose(); }, [shaft]);

  useFrame((state, dt) => {
    // temps propre à la scène : l'horloge de R3F repart de zéro à chaque pause du rendu, et l'arrivée des points se rejouait à chaque retour de la scène
    const s = st.current, C = cache, T = (s.time += Math.min(dt, 0.1));
    const f = clamp(drive.current.f, 0, LAST);
    const i = Math.min(LAST - 1, Math.floor(f)), t = smooth(f - i);
    const A = STAGES[i], B = STAGES[i + 1];
    const mix = (k: "solid" | "lines" | "gold" | "points" | "scatter") => lerp(A[k], B[k], t);

    // intro (3,4 s) : les points convergent, le plâtre monte, puis les points s'effacent
    if (intro.go && s.t0 < 0) s.t0 = T;
    const k = s.t0 < 0 ? 0 : clamp((T - s.t0) / 3.4, 0, 1);
    if (!s.late && (k === 1 || f > 3)) { s.late = true; setLate(true); } // bloc et amphore : après l'intro, ou tout de suite si la page s'ouvre plus bas
    // transition : à mi-chemin de deux actes (j = 1), le buste s'est défait en poussière dorée partie en orbite ; il se reforme dans l'acte suivant.
    // Après la méthode, le buste reste entier : le marbre poli devient or. Après le CV, la mer reste calme tant que la flotte se lit : l'anneau attend la FAQ.
    const x = f - i, j = i === CARVE ? 0 : Math.sin(Math.PI * (i === VASE && x < 0.5 ? Math.max(0, 2 * x - 0.5) : x)) ** 2;
    let solid = Math.min(mix("solid"), 1 - j, smooth(clamp((k - 0.45) / 0.5, 0, 1)));
    const scatter = Math.max(mix("scatter"), 0.9 * j, 1 - smooth(clamp(k / 0.6, 0, 1)));
    let pts = Math.max(mix("points"), j, k < 1 ? 1 - smooth(clamp((k - 0.7) / 0.3, 0, 1)) : 0);
    const gold = mix("gold");

    // méthode : le bloc, puis le buste qu'il contient (rayons X), le tracé, la taille, le polissage
    const cv = Math.abs(f - CARVE) < 0.5 ? carve.current : null, p = drive.current.p[CARVE] ?? 0, shop = cv ? hold(f, CARVE) : 0;
    const xray = cv ? smooth(seg(p, 0.95, 1.35)) * (1 - smooth(seg(p, 2.1, 2.4))) : 0;
    if (carve.current) carve.current.group.visible = !!cv;
    if (cv) { cv.update(p, solid); if (p < 2.9) solid = 0; }
    // CV : l'amphore prend la place du buste, tourne d'un tableau par chant, puis se défait en mer
    const vz = Math.abs(f - VASE) < 0.5 ? vase.current : null, q = drive.current.p[VASE] ?? 0, pot = vz ? hold(f, VASE) : 0;
    const melt = f < VASE + 0.5 ? meltAt(q) : 0, sea = smooth(seg(q, 5.98, 6.42)) * (1 - smooth(seg(f, VASE + 0.38, VASE + 0.66)));
    solid = Math.min(solid, 1 - melt);
    if (vase.current) vase.current.group.visible = !!vz;
    if (vz) {
      vz.update(q, solid); solid = 0;
      const a = clamp(Math.floor(q), 0, VCAM.length - 2), e = smooth(seg(q - a, WHEEL, 1)), near = aspectFix(state.size) - 1;
      C.pos[VASE].lerpVectors(VCAM[a][0], VCAM[a + 1][0], e); C.look[VASE].lerpVectors(VCAM[a][1], VCAM[a + 1][1], e);
      C.pos[VASE].addScaledVector(C.D.subVectors(C.pos[VASE], C.look[VASE]), near * (1 - sea)); // fenêtre presque carrée : on recule, le texte garde sa moitié
    }
    pts = Math.max(pts, xray, f < VASE + 0.5 ? smooth(seg(q, 5.9, 6.06)) : 0);
    u.uRaw.value = cv ? 1 : 0; u.uCut.value = cv ? cutAt(p) : 9; u.uPolish.value = lerp(1.0, -0.06, seg(p, 4.36, 4.62));

    // caméra : plan interpolé, petite montée de grue entre deux actes, parallaxe du pointeur
    // écran large (> 1,1, même seuil que la media query max-aspect-ratio:11/10 de styles.css) : le buste laisse la moitié de l'écran au texte ;
    // écran haut : la caméra recule et le buste monte dans la moitié haute, le texte occupe le bas
    const cam = state.camera as THREE.PerspectiveCamera, W = state.size.width, H = state.size.height, aspect = W / H;
    const wide = aspect > 1.1;
    C.P.lerpVectors(C.pos[i], C.pos[i + 1], t); C.L.lerpVectors(C.look[i], C.look[i + 1], t);
    cam.position.copy(C.L).addScaledVector(C.D.subVectors(C.P, C.L), wide ? 1 : Math.max(1.25, 0.75 / aspect));
    cam.position.y += Math.sin(Math.PI * (f - i)) * 0.12 - s.head.y * 0.04;
    cam.position.x += s.head.x * 0.08;
    cam.lookAt(C.L);
    cam.fov = lerp(A.fov, B.fov, t);
    const side = (a: typeof A) => (a.side === "left" ? -1 : 1);
    cam.setViewOffset(W, H, wide ? lerp(side(A), side(B), t) * lerp(0.16, 0.2, pot) * W * (1 - sea) : 0, wide ? 0 : lerp(0.16, 0.21, pot * (1 - sea)) * H, W, H); // la mer occupe toute la largeur

    // tête : suit le pointeur (ou flâne doucement sur tactile), amortie
    const hx = s.moved ? s.ptr.x * 0.32 : Math.sin(T * 0.35) * 0.12, hy = s.moved ? s.ptr.y * 0.12 : Math.sin(T * 0.27) * 0.04;
    const damp = 1 - Math.exp(-dt * 3);
    s.head.x += (hx - s.head.x) * damp; s.head.y += (hy - s.head.y) * damp;
    // prise dans la pierre, la tête ne bouge pas : c'est le bloc entier (ou le vase) qui répond au pointeur
    s.free += (((cv && p < 4.45) || vz ? 0 : 1) - s.free) * damp;
    u.uHead.value.copy(s.head).multiplyScalar(s.free);

    // buste : flotte et pivote selon l'acte ; dans l'atelier, posé au sol
    const g = bust.current!;
    g.position.y = lerp(0.05 + Math.sin(T * 0.8) * 0.008, FLOOR, shop);
    const spin = (n: number) => (n === CARVE ? track(TURN, p) : n === VASE ? track(VTURN, q, WHEEL) : STAGES[n].spin);
    g.rotation.y = lerp(spin(i), spin(i + 1), t) + Math.sin(T * 0.25) * 0.03 * (1 - shop) + s.head.x * 0.3 * (1 - s.free);

    // matière
    u.uSolid.value = solid; u.uLines.value = mix("lines"); u.uTime.value = T;
    mat.color.lerpColors(PLASTER, GOLD, gold); mat.metalness = gold; mat.roughness = lerp(lerp(0.72, 0.4, shop), 0.26, gold);
    const mesh = g.children[0] as THREE.Mesh;
    mesh.visible = solid > 0.001;
    mesh.castShadow = tier !== "low" && solid > 0.5;
    const pm = points.material as THREE.ShaderMaterial;
    points.visible = pts > 0.004;
    pm.uniforms.uPoints.value = pts; pm.uniforms.uScatter.value = scatter;
    pm.uniforms.uMorph.value = vase.current ? smooth(seg(f, VASE - 0.65, VASE - 0.35)) * (1 - smooth(seg(f, VASE + 0.35, VASE + 0.65))) : 0;
    pm.uniforms.uSea.value = sea; pm.uniforms.uYaw.value = g.rotation.y; pm.uniforms.uEye.value = cam.position.z;
    pm.uniforms.uSpan.value = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * aspect * 1.12;
    pm.uniforms.uXray.value = xray; pm.depthTest = xray === 0; // rayons X : les points du buste se voient à travers la pierre
    const scale = (H * state.viewport.dpr * 0.5) / Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    pm.uniforms.uScale.value = scale; (dust.material as THREE.ShaderMaterial).uniforms.uScale.value = scale;

    // lumière et atmosphère
    C.c.copy(C.bg[i]).lerp(C.bg[i + 1], t);
    bgRef.current?.copy(C.c); fogRef.current?.color.copy(C.c);
    const dim = 1 - Math.max(0.9 * xray, 0.8 * (cv ? smooth(seg(p, 1.6, 2.1)) * (1 - smooth(seg(p, 2.86, 3.12))) : 0)); // la lampe baisse pour les rayons X et le tracé
    if (spot.current) {
      spot.current.color.copy(C.key[i]).lerp(C.key[i + 1], t); spot.current.intensity = lerp(34, 22, gold) * lerp(1, 1.5 * dim, shop) * lerp(1, 1.45, pot) * (1 - 0.97 * sea);
      spot.current.position.set(...SPOT).lerp(LAMP, Math.max(shop, pot)); target.position.set(...AIM); target.position.y = lerp(AIM[1], 0.2, shop);
      shaft.position.copy(spot.current.position); shaft.lookAt(target.position);
    }
    if (rimL.current) { rimL.current.color.copy(C.rim[i]).lerp(C.rim[i + 1], t); rimL.current.intensity = lerp(2.2, 0.8, shop) * (1 - 0.9 * sea); } // posé au sol : moins de contre-jour, sinon le sol brunit
    const beam = ((shaft.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;
    beam.uColor.value.copy(C.key[i]).lerp(C.key[i + 1], t); beam.uAlpha.value = 0.1 * (1 - sea);
    state.scene.environmentIntensity = Math.max(lerp(0.14, 1.1, gold) * lerp(1, dim, shop), 0.75 * pot) * (1 - 0.8 * sea); // le vernis noir vit de ses reflets

    const idx = Math.round(f);
    if (idx !== s.act) { s.act = idx; onAct(idx); }
  });

  const shadows = tier !== "low";
  return (
    <>
      <color ref={bgRef} attach="background" args={[STAGES[0].bg]} />
      <fog ref={fogRef} attach="fog" args={[STAGES[0].bg, 3, 8]} />{/* le sol (7 m) se fond dans le noir avant son bord : pas de ligne d'horizon */}
      <group ref={bust}>
        <mesh geometry={geo} material={mat} receiveShadow={shadows} />
        <primitive object={points} />
        {late && <Suspense fallback={null}><Later api={carve} url={BLOCK} map={CARVE_MAP} make={makeBlock} /></Suspense>}
        {late && <Suspense fallback={null}><Later api={vase} url={AMPHORA} map={PAINT(tier)} make={makePot} /></Suspense>}
      </group>
      <primitive object={dust} />
      <primitive object={shaft} />
      <primitive object={target} />
      <spotLight ref={spot} position={SPOT} target={target} angle={0.36} penumbra={0.8} decay={2} intensity={34}
        castShadow={shadows} shadow-mapSize={tier === "high" ? [2048, 2048] : [1024, 1024]} shadow-bias={-0.0002} shadow-normalBias={0.02} shadow-radius={4}
        shadow-camera-near={0.5} shadow-camera-far={6} />
      <directionalLight ref={rimL} position={[-1.6, 1.4, -1.6]} intensity={2.2} />
      <directionalLight position={[1.7, 0.9, -1.3]} intensity={1.1} color="#9fb4ff" />
      <ambientLight intensity={0.02} />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.3} receiveShadow={shadows}>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#0d0b09" roughness={0.85} />
      </mesh>
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} color="#ffe6c4" position={[0, 3, 1]} scale={[3, 1.2, 1]} target={[0, 0.6, 0]} />
        <Lightformer form="rect" intensity={1.4} color="#ffd29a" position={[-2.5, 1, 0.5]} scale={[0.6, 3, 1]} target={[0, 0.6, 0]} />
        <Lightformer form="rect" intensity={0.9} color="#a9c0ff" position={[2.5, 0.8, -0.5]} scale={[0.6, 3, 1]} target={[0, 0.6, 0]} />
        <Lightformer form="ring" intensity={1.2} color="#ffb366" position={[0, 0.8, -3]} scale={2} target={[0, 0.6, 0]} />
      </Environment>
    </>
  );
}
