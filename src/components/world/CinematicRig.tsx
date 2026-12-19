import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import SkyDome, { skyUniforms } from "./SkyDome";
import type { Tier } from "./world";

export interface Pose { pos: THREE.Vector3; look: THREE.Vector3 }
/** Ambiance d'un plan : le rig interpole entre deux plans consécutifs. */
/** sky : zénith ; ground : sol lointain sous l'horizon ; l'horizon du ciel reprend la couleur du brouillard. */
export interface Mood { fov: number; exposure: number; fog: string; density: number; key: string; rim: string; sky: string; ground: string }
interface Props {
  poses: Pose[]; acts: readonly Mood[]; tier: Tier;
  /** Position du récit, f ∈ [0, acts.length - 1], écrite par la page à chaque image. */
  drive: MutableRefObject<{ f: number }>;
  onAct: (i: number) => void; onProgress?: (o: number) => void; scale?: number;
}

const lerp = THREE.MathUtils.lerp;
const smooth = (t: number) => t * t * (3 - 2 * t);
const _c = new THREE.Color();

/**
 * Caméra cinéma + atmosphère + éclairage.
 * - position/cible : smoothstep entre deux plans, avec une légère montée « grue » pendant le trajet
 * - handheld : micro-mouvement organique (sommes de sinus), atténué pendant le scroll
 * - fov, exposition, brouillard exp², couleurs de lumière et du ciel : interpolés par acte
 * - ciel procédural (SkyDome) : son horizon suit le brouillard, son soleil suit la lumière clé
 * - rien n'est alloué dans useFrame (objets réutilisés)
 */
export default function CinematicRig({ poses, acts, tier, drive, onAct, onProgress, scale: sc = 1 }: Props) {
  const N = acts.length;
  const colors = useMemo(() => ({
    fog: acts.map((a) => new THREE.Color(a.fog)), key: acts.map((a) => new THREE.Color(a.key)), rim: acts.map((a) => new THREE.Color(a.rim)),
    sky: acts.map((a) => new THREE.Color(a.sky)), ground: acts.map((a) => new THREE.Color(a.ground)),
  }), [acts]);
  const sky = useMemo(() => skyUniforms(acts[0].sky, acts[0].fog, acts[0].ground, acts[0].key), [acts]);
  const fog = useRef<THREE.FogExp2>(null);
  const bg = useRef<THREE.Color>(null);
  const ambient = useRef<THREE.AmbientLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const rim = useRef<THREE.DirectionalLight>(null);
  const last = useRef(-1);
  const prevF = useRef(0);
  const target = useMemo(() => new THREE.Object3D(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const shadows = tier !== "low";

  useEffect(() => { // lumières directionnelles : même cible, déplacée à chaque image
    if (key.current) key.current.target = target;
    if (rim.current) rim.current.target = target;
  }, [target]);

  useFrame((state, dt) => {
    const f = THREE.MathUtils.clamp(drive.current.f, 0, N - 1);
    const i = Math.min(N - 2, Math.floor(f));
    const raw = f - i;
    const t = smooth(raw);
    const a = poses[i], b = poses[i + 1], A = acts[i], B = acts[i + 1];

    // Handheld : très discret, quasi nul pendant que l'on défile
    const speed = Math.abs(f - prevF.current) / Math.max(dt, 1e-3); prevF.current = f;
    const still = 1 - Math.min(1, speed * 2);
    const T = state.clock.elapsedTime;
    const hx = (Math.sin(T * 0.7) * 0.06 + Math.sin(T * 1.9 + 1.3) * 0.025) * still * sc;
    const hy = (Math.sin(T * 0.9 + 0.5) * 0.05 + Math.sin(T * 2.3) * 0.02) * still * sc;
    const roll = Math.sin(T * 0.45) * 0.0035 * still;

    const cam = state.camera as THREE.PerspectiveCamera;
    const lift = Math.sin(Math.PI * raw) * 3.5 * sc; // petite montée de grue entre deux plans
    cam.position.set(lerp(a.pos.x, b.pos.x, t) + hx, lerp(a.pos.y, b.pos.y, t) + lift + hy, lerp(a.pos.z, b.pos.z, t));
    look.set(lerp(a.look.x, b.look.x, t), lerp(a.look.y, b.look.y, t), lerp(a.look.z, b.look.z, t));
    cam.lookAt(look);
    cam.rotateZ(roll);

    const fov = lerp(A.fov, B.fov, t);
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }

    // Ambiance : brouillard synchronisé avec la couleur de fond
    _c.copy(colors.fog[i]).lerp(colors.fog[i + 1], t);
    if (fog.current) { fog.current.color.copy(_c); fog.current.density = lerp(A.density, B.density, t); }
    if (bg.current) bg.current.copy(_c);
    sky.uHorizon.value.copy(_c);
    sky.uZenith.value.copy(colors.sky[i]).lerp(colors.sky[i + 1], t);
    sky.uGround.value.copy(colors.ground[i]).lerp(colors.ground[i + 1], t);
    sky.uTime.value = T;

    // Exposition : renderer (low) ou facteur de lumière (post-traitement, où le tone mapping est un effet)
    const exposure = lerp(A.exposure, B.exposure, t);
    state.gl.toneMappingExposure = tier === "low" ? exposure : 1;
    const k = tier === "low" ? 1 : exposure;

    // plein jour : le soleil porte la lumière, le ciel (environnement + hémisphère) remplit les ombres
    if (ambient.current) ambient.current.intensity = 0.12 * k;
    if (key.current) {
      key.current.color.copy(colors.key[i]).lerp(colors.key[i + 1], t);
      key.current.intensity = 3.2 * k;
      sky.uSun.value.copy(key.current.color);
      key.current.position.set(look.x + 6 * sc, 10 * sc, look.z + 8 * sc);
    }
    if (rim.current) {
      rim.current.color.copy(colors.rim[i]).lerp(colors.rim[i + 1], t);
      rim.current.intensity = 0.4 * k;
      rim.current.position.set(look.x - 7 * sc, 5 * sc, look.z - 11 * sc); // contre-jour : détache les volumes du fond
    }
    target.position.set(look.x, 0, look.z);
    target.updateMatrixWorld();

    onProgress?.(f / (N - 1));
    const idx = Math.round(f);
    if (idx !== last.current) { last.current = idx; onAct(idx); }
  });

  return (
    <>
      <color ref={bg} attach="background" args={[acts[0].fog]} />
      <fogExp2 ref={fog} attach="fog" args={[acts[0].fog, acts[0].density]} />
      <primitive object={target} />
      <SkyDome u={sky} main />
      <ambientLight ref={ambient} intensity={0.12} />
      <directionalLight ref={key} intensity={3.2} castShadow={shadows} shadow-mapSize={tier === "high" ? [4096, 4096] : [2048, 2048]} shadow-bias={-0.0004}>
        <orthographicCamera attach="shadow-camera" args={[-14 * sc, 14 * sc, 14 * sc, -14 * sc, 1, 40 * sc]} />
      </directionalLight>
      <directionalLight ref={rim} intensity={0.4} />
    </>
  );
}
