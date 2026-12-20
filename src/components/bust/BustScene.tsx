import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import type { Tier } from "../world/world";
import { DRACO, LAST, MODEL, STAGES, intro, type Drive } from "./acts";

useGLTF.preload(MODEL, DRACO);

const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Points échantillonnés sur la surface du buste, selon le niveau de qualité. */
const COUNT: Record<Tier, number> = { high: 60000, mid: 34000, low: 16000 };
const PLASTER = new THREE.Color("#d9d0c3"), GOLD = new THREE.Color("#c8964f");
const SPOT: [number, number, number] = [0.25, 3.0, 0.62], AIM: [number, number, number] = [0, 0.55, 0];
const SHAFT = 3.1; // longueur du faisceau visible (m)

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
const NOISE = /* glsl */ `
float bHash( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float bNoise( vec3 x ) {
  vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( bHash( i ), bHash( i + vec3( 1.0, 0.0, 0.0 ) ), f.x ), mix( bHash( i + vec3( 0.0, 1.0, 0.0 ) ), bHash( i + vec3( 1.0, 1.0, 0.0 ) ), f.x ), f.y ),
              mix( mix( bHash( i + vec3( 0.0, 0.0, 1.0 ) ), bHash( i + vec3( 1.0, 0.0, 1.0 ) ), f.x ), mix( bHash( i + vec3( 0.0, 1.0, 1.0 ) ), bHash( i + vec3( 1.0, 1.0, 1.0 ) ), f.x ), f.y ), f.z );
}`;

/** Nuage de points : sur la surface (s = 0) ou en orbite sur un anneau incliné autour du buste (s = 1) ; les points partent les uns après les autres. */
const POINTS_VS = /* glsl */ `${HEAD}
attribute vec4 aRnd;
uniform float uTime, uScatter, uSize, uScale, uPoints;
varying float vA;
void main() {
  mat3 hR = headRot( position );
  vec3 p = PIVOT + hR * ( position - PIVOT );
  vec3 n = hR * normal;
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
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float a = vA * ( 1.0 - smoothstep( 0.0, 0.25, dot( c, c ) ) );
  if ( a < 0.004 ) discard;
  gl_FragColor = vec4( uColor, a );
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
interface Shared { uHead: U<THREE.Vector2>; uTime: U<number>; uSolid: U<number>; uLines: U<number>; uGlow: U<THREE.Color> }

/**
 * Plâtre ↔ or (couleur, métal, rugosité pilotés depuis useFrame) + trois effets injectés dans le shader standard :
 * tête qui suit le pointeur, matière qui apparaît du pied vers la tête avec un liseré doré, courbes de niveau qui s'allument.
 */
function bustMaterial(u: Shared) {
  const m = new THREE.MeshStandardMaterial({ color: PLASTER, roughness: 0.72, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = `${HEAD}\nvarying vec3 vObj;\n` + sh.vertexShader
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n\tmat3 hR = headRot( position );\n\tobjectNormal = hR * objectNormal;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n\ttransformed = PIVOT + hR * ( transformed - PIVOT );\n\tvObj = transformed;");
    sh.fragmentShader = `uniform float uSolid, uLines, uTime;\nuniform vec3 uGlow;\nvarying vec3 vObj;\n${NOISE}\n` + sh.fragmentShader
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
	float bD = 0.62 * vObj.y / 0.92 + 0.38 * bNoise( vObj * 16.0 ); // front de matière : du pied vers la tête, en grain
	float bThr = uSolid * 1.25 - 0.12;
	if ( bD > bThr ) discard;
	float bEdge = ( 1.0 - smoothstep( 0.0, 0.04, bThr - bD ) ) * step( bThr, 1.05 );`)
      .replace("#include <color_fragment>", "#include <color_fragment>\n\tdiffuseColor.rgb *= 1.0 - 0.9 * uLines;")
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

interface Props { tier: Tier; drive: MutableRefObject<Drive>; onAct: (i: number) => void; onProgress: (o: number) => void }

/**
 * Le buste sous un projecteur, dans le noir. Chaque acte règle sa matière (plâtre, courbes de niveau, points, orbite, or),
 * sa caméra et sa lumière ; tout est interpolé selon f, la position du récit écrite par la page, en passant par un nuage de poussière.
 * À l'arrivée, les points convergent vers le buste puis le plâtre apparaît (intro jouée une fois, au départ du préchargeur).
 */
export default function BustScene({ tier, drive, onAct, onProgress }: Props) {
  const gltf = useGLTF(MODEL, DRACO);
  const bust = useRef<THREE.Group>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const rimL = useRef<THREE.DirectionalLight>(null);
  const bgRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.Fog>(null);

  const geo = useMemo(() => (gltf.scene.getObjectByName("Bust") as THREE.Mesh).geometry, [gltf.scene]);
  const u = useMemo<Shared>(() => ({ uHead: { value: new THREE.Vector2() }, uTime: { value: 0 }, uSolid: { value: 0 }, uLines: { value: 0 }, uGlow: { value: new THREE.Color("#f0b867").multiplyScalar(1.6) } }), []);
  const mat = useMemo(() => bustMaterial(u), [u]);
  const points = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      vertexShader: POINTS_VS, fragmentShader: DOT_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uHead: u.uHead, uTime: u.uTime, uScatter: { value: 1 }, uSize: { value: 0.0045 }, uScale: { value: 1000 }, uPoints: { value: 1 }, uColor: { value: new THREE.Color("#f2c27a").multiplyScalar(1.4) } },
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
  const st = useRef({ act: -1, t0: -1, ptr: new THREE.Vector2(), head: new THREE.Vector2(), moved: false });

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
    const s = st.current, C = cache, T = state.clock.elapsedTime;
    const f = clamp(drive.current.f, 0, LAST);
    const i = Math.min(LAST - 1, Math.floor(f)), t = smooth(f - i);
    const A = STAGES[i], B = STAGES[i + 1];
    const mix = (k: "solid" | "lines" | "gold" | "points" | "scatter" | "spin") => lerp(A[k], B[k], t);

    // intro (3,4 s) : les points convergent, le plâtre monte, puis les points s'effacent
    if (intro.go && s.t0 < 0) s.t0 = T;
    const k = s.t0 < 0 ? 0 : clamp((T - s.t0) / 3.4, 0, 1);
    // transition : à mi-chemin de deux actes (j = 1), le buste s'est défait en poussière dorée partie en orbite ; il se reforme dans l'acte suivant
    const j = Math.sin(Math.PI * (f - i)) ** 2;
    const solid = Math.min(mix("solid"), 1 - j, smooth(clamp((k - 0.45) / 0.5, 0, 1)));
    const scatter = Math.max(mix("scatter"), 0.9 * j, 1 - smooth(clamp(k / 0.6, 0, 1)));
    const pts = Math.max(mix("points"), j, k < 1 ? 1 - smooth(clamp((k - 0.7) / 0.3, 0, 1)) : 0);
    const gold = mix("gold");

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
    cam.setViewOffset(W, H, wide ? lerp(side(A), side(B), t) * 0.16 * W : 0, wide ? 0 : 0.16 * H, W, H);

    // tête : suit le pointeur (ou flâne doucement sur tactile), amortie
    const hx = s.moved ? s.ptr.x * 0.32 : Math.sin(T * 0.35) * 0.12, hy = s.moved ? s.ptr.y * 0.12 : Math.sin(T * 0.27) * 0.04;
    const damp = 1 - Math.exp(-dt * 3);
    s.head.x += (hx - s.head.x) * damp; s.head.y += (hy - s.head.y) * damp;
    u.uHead.value.copy(s.head);

    // buste : flotte, pivote selon l'acte
    const g = bust.current!;
    g.position.y = 0.05 + Math.sin(T * 0.8) * 0.008;
    g.rotation.y = mix("spin") + Math.sin(T * 0.25) * 0.03;

    // matière
    u.uSolid.value = solid; u.uLines.value = mix("lines"); u.uTime.value = T;
    mat.color.lerpColors(PLASTER, GOLD, gold); mat.metalness = gold; mat.roughness = lerp(0.72, 0.26, gold);
    const mesh = g.children[0] as THREE.Mesh;
    mesh.visible = solid > 0.001;
    mesh.castShadow = tier !== "low" && solid > 0.5;
    const pm = points.material as THREE.ShaderMaterial;
    points.visible = pts > 0.004;
    pm.uniforms.uPoints.value = pts; pm.uniforms.uScatter.value = scatter;
    const scale = (H * state.viewport.dpr * 0.5) / Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    pm.uniforms.uScale.value = scale; (dust.material as THREE.ShaderMaterial).uniforms.uScale.value = scale;

    // lumière et atmosphère
    C.c.copy(C.bg[i]).lerp(C.bg[i + 1], t);
    bgRef.current?.copy(C.c); fogRef.current?.color.copy(C.c);
    if (spot.current) { spot.current.color.copy(C.key[i]).lerp(C.key[i + 1], t); spot.current.intensity = lerp(34, 22, gold); }
    if (rimL.current) rimL.current.color.copy(C.rim[i]).lerp(C.rim[i + 1], t);
    ((shaft.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uColor.value.copy(C.key[i]).lerp(C.key[i + 1], t);
    state.scene.environmentIntensity = lerp(0.14, 1.1, gold);

    onProgress(f / LAST);
    const idx = Math.round(f);
    if (idx !== s.act) { s.act = idx; onAct(idx); }
  });

  const shadows = tier !== "low";
  return (
    <>
      <color ref={bgRef} attach="background" args={[STAGES[0].bg]} />
      <fog ref={fogRef} attach="fog" args={[STAGES[0].bg, 4.5, 11]} />
      <group ref={bust}>
        <mesh geometry={geo} material={mat} receiveShadow={shadows} />
        <primitive object={points} />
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
