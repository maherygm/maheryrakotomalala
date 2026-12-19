import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import CinematicRig, { type Pose } from "../world/CinematicRig";
import SkyDome, { SUN_DIR, skyUniforms } from "../world/SkyDome";
import type { Tier } from "../world/world";
import { ACT, DRACO, MODEL, SCALE, STAGES, type Drive } from "./build";

useGLTF.preload(MODEL, DRACO);

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const SPREAD = 0.7; // chevauchement des éléments d'un groupe : 0 = tous ensemble, 1+ = l'un après l'autre
const WHEEL_R = 0.52;

interface Mat { m: THREE.Material; opacity: number; transparent: boolean }
interface Item { node: THREE.Object3D; rest: THREE.Vector3; scale: number; mats: Mat[]; last: number }

/** Matériaux d'un sous-arbre, avec leur opacité d'origine (pour les fondus d'apparition). */
function matsOf(root: THREE.Object3D): Mat[] {
  const own = new Map<THREE.Material, Mat>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !own.has(m.material as THREE.Material)) { const mm = m.material as THREE.Material; own.set(mm, { m: mm, opacity: mm.opacity, transparent: mm.transparent }); }
  });
  return [...own.values()];
}
/** Fondu d'opacité ; à 1, retour au rendu opaque d'origine (tri et ombres corrects). */
function fade(mats: Mat[], a: number, was: number) {
  if (a >= 1) { if (was < 1) for (const mm of mats) { mm.m.opacity = mm.opacity; mm.m.transparent = mm.transparent; mm.m.needsUpdate = true; } return; }
  for (const mm of mats) { mm.m.opacity = mm.opacity * a; if (!mm.m.transparent) { mm.m.transparent = true; mm.m.needsUpdate = true; } }
}
/** Remplace un morceau d'un chunk three.js ; s'il a changé (mise à jour de three), on garde le chunk tel quel plutôt que de casser la scène. */
function chunk(name: keyof typeof THREE.ShaderChunk, from: string, to: string) {
  const src = THREE.ShaderChunk[name];
  if (!src.includes(from)) { console.warn(`BuildScene : « ${from} » absent du chunk ${name}, effet ignoré`); return src; }
  return src.replace(from, to);
}
/** Mer : déclarations et fonctions injectées après <common> dans le shader du matériau DC_Water. */
const WATER_LIB = /* glsl */ `
varying vec3 vWPos;
uniform float uTime;
uniform vec4 uShip;  // x, z du navire ; force du sillage (0 à l'arrêt) ; présence (0 = navire caché)
uniform vec4 uHull;  // coque dans le repère du navire : x de la poupe, x de la proue, demi-largeur
uniform vec4 uCoast; // z du trait de côte ; z du front du quai ; x min et x max du quai
uniform vec3 uSun;   // direction du soleil
float wHash( vec2 p ) { vec3 q = fract( p.xyx * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float wNoise( vec2 p ) {
  vec2 i = floor( p ), f = fract( p ), u = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( wHash( i ), wHash( i + vec2( 1.0, 0.0 ) ), u.x ), mix( wHash( i + vec2( 0.0, 1.0 ) ), wHash( i + vec2( 1.0, 1.0 ) ), u.x ), u.y );
}
float wFbm( vec2 p ) {
  float v = 0.0, a = 0.5;
  for ( int i = 0; i < 4; i ++ ) { v += a * wNoise( p ); p = p * 2.03 + vec2( 17.1, 9.7 ); a *= 0.5; }
  return v;
}
float wBox( vec2 p, vec2 b ) { vec2 d = abs( p ) - b; return length( max( d, 0.0 ) ) + min( max( d.x, d.y ), 0.0 ); }
`;
/** Mer : couleur, écume, normale et rugosité, calculées après <color_fragment> ; wN (normale, repère du monde) et wRough servent plus loin dans main(). */
const WATER_MAIN = /* glsl */ `
vec3 wN; float wRough;
{
  vec2 p = vWPos.xz;
  float t = uTime;
  float px = length( fwidth( p ) );     // mètres couverts par un pixel
  float far = smoothstep( 0.3, 1.5, px ); // au loin, le grain de l'écume se fond dans sa moyenne (pas de scintillement)

  // rivage : distance à la plage (ligne droite) ou au quai (boîte), en mètres
  vec2 qc = vec2( 0.5 * ( uCoast.z + uCoast.w ), 0.5 * ( uCoast.x + uCoast.y ) );
  vec2 qh = vec2( 0.5 * ( uCoast.w - uCoast.z ), 0.5 * ( uCoast.x - uCoast.y ) );
  float coast = min( uCoast.x - p.y, max( wBox( p - qc, qh ), 0.0 ) );
  float shore = 0.0, cau = 0.0;
  if ( coast < 18.0 ) {
    float n = wFbm( p * 0.3 + vec2( t * 0.04, 0.0 ) );
    float edge = 1.0 - smoothstep( 0.0, 2.5, coast - 1.2 * n );                                                              // liseré au bord
    float rolls = smoothstep( 0.75, 1.0, sin( coast * 0.75 + t * 1.4 + n * 4.0 ) ) * ( 1.0 - smoothstep( 2.0, 14.0, coast ) ); // rouleaux qui avancent vers la plage
    shore = max( edge, 0.75 * rolls );
    cau = pow( 1.0 - abs( 2.0 * wNoise( p * 0.7 + t * 0.25 ) - 1.0 ), 8.0 ) * ( 1.0 - smoothstep( 1.0, 10.0, coast ) ) * ( 1.0 - far ); // caustiques sur le fond
  }

  // sillage du navire
  float wake = 0.0, aer = 0.0, chop = 0.0;
  if ( uShip.w > 0.5 ) {
    vec2 q = p - uShip.xy;                                                     // repère du navire : x vers l'avant, z sur le côté
    float side = abs( q.y ), aft = uHull.y - q.x, behind = uHull.x - q.x;
    float armZ = 0.7 * uHull.z + 0.354 * aft, armW = 1.5 + 0.04 * aft;         // sillage de Kelvin : deux bras à 19,5° depuis la proue
    float arms = ( 1.0 - smoothstep( 0.0, armW, abs( side - armZ ) ) ) * step( 0.0, aft ) * exp( -aft / 220.0 );
    float feathers = smoothstep( 0.1, 1.0, sin( 0.45 * aft - 0.9 * side ) );   // crêtes courtes en échelon le long des bras
    float washW = 0.75 * uHull.z + 0.1 * max( behind, 0.0 );                  // remous de l'hélice derrière la poupe
    float wash = ( 1.0 - smoothstep( 0.3 * washW, washW, side ) ) * step( 0.0, behind ) * exp( -behind / 220.0 );
    float d = wBox( vec2( q.x - 0.5 * ( uHull.x + uHull.y ), q.y ), vec2( 0.5 * ( uHull.y - uHull.x ) - uHull.z, 0.0 ) ) - uHull.z;
    float bow = smoothstep( uHull.x, uHull.y, q.x );
    float collar = ( 1.0 - smoothstep( 0.0, 1.5 + 4.0 * bow, d ) ) * step( -0.5, d ) * ( 0.4 + 0.6 * bow ); // écume contre la coque, plus forte à la proue
    wake = max( max( 0.5 * arms * feathers, wash ) * uShip.z, collar * ( 0.35 + 0.65 * uShip.z ) );
    aer = ( 0.9 * wash + 0.3 * arms ) * uShip.z;
    chop = ( arms + 0.6 * wash ) * uShip.z;                                    // eau agitée : vaguelettes plus fortes
  }

  // houle : vagues « exp-sinus » (crêtes pointues, creux larges), vitesse de l'eau profonde, directions autour d'un vent dominant
  float h = 0.0, hm = 0.0; vec2 g = vec2( 0.0 );
  float L = 70.0, s = 0.16;
  for ( int i = 0; i < 7; i ++ ) {
    float ang = 0.4 + 0.9 * sin( float( i ) * 2.4 );
    vec2 d = vec2( cos( ang ), sin( ang ) );
    float k = 6.2831853 / L, ph = dot( d, p ) * k - sqrt( 9.81 * k ) * t;
    float a = s / k * ( 1.0 - smoothstep( 0.1 * L, 0.35 * L, px ) ); // une vague trop fine pour l'écran s'efface (sinon elle scintille au loin)
    float e = exp( sin( ph ) - 1.0 );
    h += a * e; hm += a; g += d * ( a * k * cos( ph ) * e );
    L *= 0.6; s *= 0.9;
  }
  float hn = h / max( hm, 1e-3 ); // hauteur relative : 0,14 au creux, 1 en haut des crêtes
  vec2 rip = vec2( 0.0 );        // clapot : trois couches de la normal map qui dérivent, de 38 m à 5,5 m (le mipmap lisse les plus fines au loin)
  #ifdef USE_NORMALMAP
    rip = ( texture2D( normalMap, p / 38.0 + t * vec2( 0.012, 0.008 ) ).xy + texture2D( normalMap, p / 15.0 + t * vec2( -0.015, 0.02 ) ).xy
          + texture2D( normalMap, p / 5.5 + t * vec2( 0.03, -0.022 ) ).xy - 1.5 ) * 0.4 * ( 1.0 + 1.2 * chop );
  #endif
  wN = normalize( vec3( rip.x - g.x, 1.0, rip.y - g.y ) );

  // écume : plus l'intensité est forte, plus le bruit passe le seuil (dense au cœur, en mouchetures sur les bords)
  float caps = smoothstep( 0.72, 0.95, hn ) * smoothstep( 0.45, 0.7, wFbm( p * 0.08 + t * 0.02 ) ) * ( 1.0 - far ); // moutons au large
  float nF = mix( wFbm( vec2( p.x * 0.6, p.y * 1.1 ) + vec2( t * 0.08, -t * 0.05 ) ), 0.5, far );
  float foam = smoothstep( 0.0, 0.1, nF - 1.0 + max( max( shore, wake ), 0.75 * caps ) );

  // couleur : une moitié vient de la lumière diffusée dans la masse d'eau (émise, donc peu touchée par les ombres), l'autre de l'éclairage
  float lit = smoothstep( 0.45, 1.0, dot( wN, uSun ) ); // facettes tournées vers le soleil : la lumière traverse la vague
  float shallow = 1.0 - smoothstep( 0.0, 35.0, coast );
  vec3 col = mix( vec3( 0.006, 0.042, 0.072 ), vec3( 0.022, 0.18, 0.21 ), clamp( 0.7 * lit + 0.3 * hn, 0.0, 1.0 ) ); // creux bleu nuit, facettes éclairées turquoise
  col = mix( col, vec3( 0.03, 0.25, 0.24 ), 0.8 * shallow );                                  // turquoise près du bord
  col = mix( col, vec3( 0.34, 0.36, 0.27 ), 0.55 * ( 1.0 - smoothstep( 0.0, 4.0, coast ) ) ); // le sable affleure
  col = mix( col, vec3( 0.09, 0.33, 0.36 ), 0.6 * clamp( aer, 0.0, 1.0 ) );                     // eau aérée du sillage
  col += vec3( 0.3, 0.32, 0.22 ) * 0.25 * cau;
  diffuseColor.rgb = mix( 0.5 * col, vec3( 0.82, 0.87, 0.88 ), foam );
  totalEmissiveRadiance += 0.55 * col * ( 1.0 - foam );
  wN = normalize( mix( wN, vec3( 0.0, 1.0, 0.0 ), 0.6 * foam ) );
  // au loin, les vaguelettes trop fines pour l'écran deviennent de la rugosité : le reflet du ciel s'élargit en traînée
  wRough = mix( mix( 0.07, 0.24, smoothstep( 40.0, 700.0, length( vWPos - cameraPosition ) ) ), 0.8, foam );
}
`;
/** Abscisse du camion selon le récit : arrive pendant la livraison, repart à la mise en service. */
function truckX(f: number) {
  if (f < 0.55) return -170;
  if (f < 1.3) { const d = 1 - (f - 0.55) / 0.75; return lerp(-170, -10, 1 - d * d * d); }
  if (f < 6.55) return -10;
  if (f < 7.25) { const e = (f - 6.55) / 0.7; return lerp(-10, 230, e * e); }
  return 230;
}

interface Props { tier: Tier; drive: MutableRefObject<Drive>; onAct: (i: number) => void; onProgress: (o: number) => void; onFlash: (a: number) => void }

/**
 * Le monde du récit : chantier de datacenter au bord de la mer, port, navire, camion.
 * Chaque groupe du .glb se construit pendant son acte ; camion, navire, plan filaire et plan de coupe sont pilotés par f.
 */
export default function BuildScene({ tier, drive, onAct, onProgress, onFlash }: Props) {
  const gltf = useGLTF(MODEL, DRACO);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const prev = useRef({ truckX: -170, m: -1, flash: -1 });

  const built = useMemo(() => {
    const root = gltf.scene.clone(true); // copie privée : le cache de useGLTF reste intact
    const cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4); // plan de coupe horizontal (garde y ≤ constante)
    const all: THREE.Material[] = [];
    const lights: { mat: THREE.MeshStandardMaterial; base: number }[] = []; // LED, lampes, enseigne, faces des baies : en veille jusqu'à la mise en service
    const seen = new Map<THREE.Material, THREE.Material>();
    const truck = root.getObjectByName("T_Truck")!;
    const ship = root.getObjectByName("P_Ship")!;
    const truckMeshes = new Set<THREE.Object3D>(); truck.traverse((o) => truckMeshes.add(o));
    const truckSeen = new Map<THREE.Material, THREE.Material>(); // le camion a ses propres copies : son fondu ne touche pas le reste
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const src = m.material as THREE.MeshStandardMaterial;
      const pool = truckMeshes.has(m) ? truckSeen : seen;
      let mat = pool.get(src) as THREE.MeshStandardMaterial | undefined;
      if (!mat) { mat = src.clone(); mat.clippingPlanes = [cut]; pool.set(src, mat); all.push(mat); }
      m.material = mat;
      const glow = mat.emissive.getHex() !== 0 && !mat.emissiveMap;
      if (mat.emissive.getHex() !== 0) mat.toneMapped = false; // sans cela le tone mapping écrase l'émission sous le seuil du bloom
      if (mat.emissive.getHex() !== 0 && /LED|Lamp|Strip|Sign|RackFace/.test(mat.name) && !lights.some((l) => l.mat === mat)) lights.push({ mat, base: mat.emissiveIntensity });
      m.castShadow = !glow && !/glass|ground|pad|road|land|sea|shore|wake|marks/i.test(m.name);
      m.receiveShadow = !glow;
    });
    // shaders : mer, LED qui clignotent, vent dans le feuillage (un seul uniforme de temps partagé)
    const time = { value: 0 };
    const shipU = { value: new THREE.Vector4() }; // x, z du navire ; force du sillage ; présence
    const water = all.find((m) => m.name === "DC_Water") as THREE.MeshStandardMaterial | undefined;
    if (water) {
      root.updateMatrixWorld(true);
      const box = (n: string) => {
        const o = root.getObjectByName(n);
        if (!o) throw new Error(`« ${n} » absent de ${MODEL}`);
        return new THREE.Box3().setFromObject(o);
      };
      const hull = box("P_ship_hull"), sand = box("S0_shore_sand"), quay = box("S0_quay_deck"), seaY = box("S0_sea_water").max.y;
      // la plage descend vers le large (-z) : le trait de côte est là où sa pente passe sous le niveau de l'eau
      const beachZ = sand.max.z - ((sand.max.y - seaY) / (sand.max.y - sand.min.y)) * (sand.max.z - sand.min.z);
      console.assert(beachZ > sand.min.z && beachZ < sand.max.z && quay.min.z < beachZ, "BuildScene : trait de côte hors de la plage");
      const uHull = new THREE.Vector4(hull.min.x - ship.position.x, hull.max.x - ship.position.x, (hull.max.z - hull.min.z) / 2, 0);
      const uCoast = new THREE.Vector4(beachZ, quay.min.z, quay.min.x, quay.max.x);
      const nm = water.normalMap;
      if (nm) { nm.wrapS = nm.wrapT = THREE.RepeatWrapping; nm.anisotropy = gl.capabilities.getMaxAnisotropy(); nm.needsUpdate = true; }
      const oldWake = root.getObjectByName("P_ship_wake");
      if (oldWake) oldWake.visible = false; // l'ancien sillage (triangles plats) laisse la place à l'écume du shader
      water.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, { uTime: time, uShip: shipU, uHull: { value: uHull }, uCoast: { value: uCoast }, uSun: { value: SUN_DIR } });
        sh.vertexShader = "varying vec3 vWPos;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n\tvWPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", `#include <common>\n${WATER_LIB}`)
          .replace("#include <color_fragment>", `#include <color_fragment>\n${WATER_MAIN}`)
          .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n\troughnessFactor = wRough;")
          .replace("#include <normal_fragment_maps>", "normal = normalize( ( viewMatrix * vec4( wN, 0.0 ) ).xyz ); // houle : du monde vers la vue")
          .replace("#include <lights_fragment_maps>", "#include <lights_fragment_maps>\n#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )\n\tradiance *= 1.6; // la mer renvoie plus de ciel que le reste de la scène\n#endif");
      };
    }
    const face = all.find((m) => m.name === "DC_RackFace");
    if (face) face.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = time;
      sh.fragmentShader = "uniform float uTime;\n" + sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        #ifdef USE_EMISSIVEMAP
        {
          vec2 cell = floor( vEmissiveMapUv * 128.0 );
          float h = fract( sin( dot( cell, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
          float blink = step( 0.3, fract( h * 7.0 + uTime * ( 0.6 + h * 2.4 ) ) );
          totalEmissiveRadiance *= mix( 1.0, 0.15 + 0.85 * blink, step( 0.55, h ) ); // ~45 % des LED clignotent, chacune à son rythme
        }
        #endif`);
    };
    const leaves = all.find((m) => m.name === "DC_Leaves");
    // shortcut: l'ombre portée des feuilles ne suit pas le vent (matériau d'ombre standard de three) ; à passer en customDepthMaterial si on filme les arbres de près
    if (leaves) leaves.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = time;
      sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        {
          vec4 wp = modelMatrix * vec4( transformed, 1.0 );
          float sway = sin( uTime * 1.4 + wp.x * 0.37 + wp.z * 0.23 ) + 0.5 * sin( uTime * 2.9 + wp.x * 1.1 + wp.z * 0.8 );
          transformed.xz += vec2( 0.5, 0.3 ) * sway * 0.03 * clamp( wp.y - 1.0, 0.0, 9.0 ); // plus haut, plus de vent
        }`);
      // normales « sphériques » du houppier : on ne les retourne pas sur la face arrière des cartes (sinon taches sombres)
      sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", chunk("normal_fragment_begin", "normal *= faceDirection;", ""));
    };

    // prologue : calque « plan d'architecte » (bleu sur fond papier) (même géométrie, matériau filaire) qui s'estompe pendant la livraison
    const wireMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#2459c9"), wireframe: true, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, fog: false });
    const wire = gltf.scene.clone(true);
    wire.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = wireMat; m.castShadow = m.receiveShadow = false; } });
    for (const nm of ["T_Truck", "P_Ship"]) { const n = wire.getObjectByName(nm); if (n) n.visible = false; }

    // le camion arrive en fil de fer lumineux puis se matérialise
    const truckWireMat = wireMat.clone(); truckWireMat.color.set("#7cc4ff").multiplyScalar(1.6); truckWireMat.fog = true;
    const truckWire = truck.clone(true);
    truckWire.position.set(0, 0, 0); truckWire.rotation.set(0, 0, 0);
    truckWire.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = truckWireMat; m.castShadow = m.receiveShadow = false; } });
    truck.add(truckWire);
    const wheels = truck.children.filter((c) => c.name.startsWith("T_wheel_"));
    const wireWheels = truckWire.children.filter((c) => c.name.startsWith("T_wheel_"));

    // maquette du plan de coupe : un seul matériau blanc pour toute la scène
    const clay = new THREE.MeshStandardMaterial({ color: "#f1eee8", roughness: 0.85, metalness: 0, clippingPlanes: [cut] });

    const groups = STAGES.map((s) => {
      if (!s.group) return [];
      const g = root.getObjectByName(s.group);
      if (!g) throw new Error(`Groupe « ${s.group} » absent de ${MODEL}`);
      return g.children.map<Item>((node) => ({ node, rest: node.position.clone(), scale: node.scale.x, mats: matsOf(node), last: -1 }));
    });
    const poses: Pose[] = STAGES.map((s) => ({ pos: new THREE.Vector3(...s.cam[0]), look: new THREE.Vector3(...s.cam[1]) }));
    return {
      root, wire, wireMat, truckWireMat, clay, cut, all, groups, poses, lights, time,
      truck, truckRest: truck.position.clone(), truckMats: matsOf(truck).filter((mm) => mm.m !== truckWireMat), wheels, wireWheels,
      ship, shipRest: ship.position.clone(), shipU, crane: root.getObjectByName("S1_crane_top"),
    };
  }, [gltf.scene]);
  // reflets : un ciel de jour figé, capturé une fois (le soleil n'y figure pas : la lumière clé fait déjà son reflet)
  const envSky = useMemo(() => <SkyDome u={skyUniforms("#86b5e2", "#dde4ea", "#c4bba6", "#fff1dc", 0)} />, []);

  useEffect(() => { gl.localClippingEnabled = true; }, [gl]);
  useEffect(() => () => {
    built.all.forEach((m) => m.dispose()); built.wireMat.dispose(); built.truckWireMat.dispose(); built.clay.dispose();
    if (scene.overrideMaterial === built.clay) scene.overrideMaterial = null;
  }, [built, scene]);

  useFrame((state, dt) => {
    const f = drive.current.f;
    const T = state.clock.elapsedTime;

    // plan filaire → monde réel (pendant la livraison)
    const bp = 1 - smooth(clamp((f - 0.4) / 0.5, 0, 1)); // effacé avant le plan tenu de l'acte 01
    built.wire.visible = bp > 0.01; built.wireMat.opacity = 0.5 * bp;

    // construction : chaque groupe se monte pendant que son acte arrive au centre de l'écran
    built.groups.forEach((items, gi) => {
      if (!items.length) return;
      const p = smooth(clamp((f - (gi - 0.45)) / 0.5, 0, 1));
      const F = STAGES[gi].from, n = items.length;
      items.forEach((it, k) => {
        const local = clamp(p * (1 + SPREAD) - (SPREAD * k) / Math.max(1, n - 1), 0, 1);
        if (local === it.last) return; // rien ne bouge : on ne touche à rien
        const was = it.last; it.last = local;
        const d = 1 - local, ease = 1 - d * d * d;
        it.node.visible = local > 0.002;
        it.node.position.set(it.rest.x + F[0] * (1 - ease), it.rest.y + F[1] * (1 - ease), it.rest.z + F[2] * (1 - ease));
        it.node.scale.setScalar(it.scale * (F[3] + (1 - F[3]) * ease));
        fade(it.mats, ease, was < 0 ? 0 : 1 - (1 - was) ** 3);
      });
    });

    // camion : roule sur la route côtière, roues entraînées par la distance parcourue
    const x = truckX(f), dx = x - prev.current.truckX; prev.current.truckX = x;
    built.truck.position.x = built.truckRest.x + (x + 10);
    built.truck.visible = f > 0.5 && x < 220;
    if (dx) { for (const w of built.wheels) w.rotation.z -= dx / WHEEL_R; for (const w of built.wireWheels) w.rotation.z -= dx / WHEEL_R; }
    const m = smooth(clamp((f - 0.95) / 0.35, 0, 1));
    if (m !== prev.current.m) {
      const was = prev.current.m; prev.current.m = m;
      for (const mm of built.truckMats) (mm.m as THREE.Material).visible = m > 0.01;
      fade(built.truckMats, m, was);
      built.truckWireMat.opacity = 0.9 * (1 - m);
    }

    // navire : traverse le cadre pendant l'acte « océan » ; roulis et tangage sur la houle
    const s = clamp((f - (ACT.ocean - 0.6)) / 1.2, 0, 1);
    built.ship.visible = f > 0.55;
    built.ship.position.set(built.shipRest.x + lerp(-110, 70, s), built.shipRest.y + Math.sin(T * 0.6) * 0.12, built.shipRest.z);
    built.ship.rotation.x = Math.sin(T * 0.5) * 0.008;
    built.ship.rotation.z = Math.sin(T * 0.37 + 1.3) * 0.004;
    const sail = smooth(clamp(s / 0.12, 0, 1)) * smooth(clamp((1 - s) / 0.12, 0, 1)); // sillage seulement quand il avance
    built.shipU.value.set(built.ship.position.x, built.ship.position.z, sail, built.ship.visible ? 1 : 0);

    // plan de coupe : le toit s'efface, la scène devient une maquette blanche (bascule masquée par un éclair)
    const dCut = Math.abs(f - ACT.cut);
    const kCut = clamp((0.75 - dCut) / 0.3, 0, 1);
    built.cut.constant = kCut > 0 ? lerp(60, 3.4, smooth(kCut)) : 1e4;
    const clayOn = dCut < 0.55;
    if (clayOn !== (state.scene.overrideMaterial === built.clay)) state.scene.overrideMaterial = clayOn ? built.clay : null;
    const flash = Math.max(0, 1 - Math.abs(dCut - 0.55) / 0.07) * 0.9;
    if (flash !== prev.current.flash) { prev.current.flash = flash; onFlash(flash); }

    // mise en service : LED, éclairage et enseigne passent de « veille » à plein régime
    const live = 0.1 + 0.9 * smooth(clamp((f - (ACT.live - 0.6)) / 0.6, 0, 1));
    for (const l of built.lights) l.mat.emissiveIntensity = l.base * live * (/LED/.test(l.mat.name) ? 0.85 + 0.15 * Math.sin(T * 3.1 + l.base) : 1);
    if (built.crane) built.crane.rotation.y += dt * 0.06; // la grue tourne lentement
    built.time.value = T; // houle, LED, vent
  });

  return (
    <>
      <primitive object={built.root} />
      <primitive object={built.wire} />
      <CinematicRig poses={built.poses} acts={STAGES} tier={tier} drive={drive} onAct={onAct} onProgress={onProgress} scale={SCALE} />
      <hemisphereLight args={["#dfeaff", "#c9b79c", 0.3]} />
      <Environment resolution={256} frames={1} environmentIntensity={0.5}>{envSky}</Environment>
    </>
  );
}
