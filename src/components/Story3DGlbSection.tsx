import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Scroll, ScrollControls, useGLTF, useProgress, useScroll } from "@react-three/drei";
import * as THREE from "three";
import { useReducedMotion } from "../motion";

/**
 * Récit 3D piloté par le scroll : charge /models/story-scenes.glb (Blender) et joue 4 actes.
 * Groupes attendus dans le .glb : Act1_Grid, Act2_Layers, Act3_Core (positions = scène finale assemblée).
 * - mouvement réduit, WebGL absent ou .glb introuvable → version 2D (StoryStatic), jamais de crash
 * - Draco : useGLTF charge le décodeur (CDN) uniquement si le .glb est compressé ; le nôtre ne l'est pas
 */
const MODEL = "/models/story-scenes.glb";
useGLTF.preload(MODEL);

const ACTS = [
  { n: "01", tag: "Front-End & UI", title: "L'écran blanc", text: "Tout commence par une page vide. Je la transforme en interface claire, accessible et fluide : composants, grilles, états, détails." },
  { n: "02", tag: "Full-Stack", title: "La salle des machines", text: "Sous l'écran, des couches : API, base de données, authentification, déploiement. Chacune est testée et posée pour tenir la charge." },
  { n: "03", tag: "Intelligence artificielle", title: "Le dialogue avec le modèle", text: "J'intègre des modèles de langage dans de vrais produits : prompts, outils, recherche, évaluation. Un dialogue, pas une boîte noire." },
  { n: "04", tag: "Production", title: "Le rideau se lève", text: "Tout s'assemble, se mesure et se met en ligne. Prêt à construire le vôtre ?" },
] as const;

/** Groupes du .glb : position de départ en X avant assemblage (acte IV les ramène à 0) et centre de focus au scroll. */
const GROUPS = [
  { name: "Act1_Grid", spreadX: -14, focus: 0 },
  { name: "Act2_Layers", spreadX: 0, focus: 1 / 3 },
  { name: "Act3_Core", spreadX: 14, focus: 2 / 3 },
] as const;

/** Le texte de l'acte i est centré au scroll i/3 : tout est calé sur ces repères. Caméra : [scroll, position xyz, cible xyz]. */
const KF: ReadonlyArray<readonly number[]> = [
  [0, -15.8, 2.6, 3.6, -14, 2.4, -3],   // I   : rapprochée sur la grille (décalée pour laisser la place au texte)
  [0.1, -15.8, 2.6, 3.6, -14, 2.4, -3],
  [0.2, 5.5, 3.5, 8.5, 0, 1.2, 0],      // II  : recul…
  [0.45, -5.5, 4, 8, 0, 1.4, 0],        //      … et orbite autour des couches
  [0.58, 12.2, 3.9, 5.2, 14, 3.7, 0],   // III : face au noyau
  [0.75, 12.2, 3.9, 5.2, 14, 3.7, 0],
  [0.92, 6, 5.5, 14, 0, 2.2, -0.5],     // IV  : dézoom global
  [1, 6, 5.5, 14, 0, 2.2, -0.5],
];

const POS = new THREE.Vector3();
const LOOK = new THREE.Vector3();
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

function sampleCamera(o: number) {
  let i = 0;
  while (i < KF.length - 2 && o > KF[i + 1][0]) i++;
  const a = KF[i], b = KF[i + 1];
  const t = smooth(clamp01((o - a[0]) / (b[0] - a[0])));
  POS.set(THREE.MathUtils.lerp(a[1], b[1], t), THREE.MathUtils.lerp(a[2], b[2], t), THREE.MathUtils.lerp(a[3], b[3], t));
  LOOK.set(THREE.MathUtils.lerp(a[4], b[4], t), THREE.MathUtils.lerp(a[5], b[5], t), THREE.MathUtils.lerp(a[6], b[6], t));
}

function Story({ onAct }: { onAct: (i: number) => void }) {
  const gltf = useGLTF(MODEL);
  const scroll = useScroll();
  const pointer = useThree((s) => s.pointer);
  const sun = useRef<THREE.DirectionalLight>(null);
  const ground = useRef<THREE.Mesh>(null);
  const last = useRef(-1);
  const sunTarget = useMemo(() => new THREE.Object3D(), []);

  // Copie privée : le cache de useGLTF reste intact ; matériaux clonés pour animer l'opacité par groupe
  const model = useMemo(() => {
    const root = gltf.scene.clone(true);
    const mats: THREE.Material[] = [];
    const groups = GROUPS.map((g) => {
      const node = root.getObjectByName(g.name);
      if (!node) throw new Error(`Groupe « ${g.name} » absent de ${MODEL}`);
      const own: THREE.Material[] = [];
      node.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const mat = (m.material as THREE.Material).clone();
        mat.transparent = true;
        m.material = mat; own.push(mat); mats.push(mat);
        m.castShadow = !/cage|ring|node/.test(m.name);       // les fils fins ne portent pas d'ombre
        m.receiveShadow = !g.name.startsWith("Act3");
      });
      return { node, restX: node.position.x, mats: own };
    });
    const core = groups[2].node;
    return { root, mats, groups, orb: core.getObjectByName("Act3_Core_orb"), rings: [core.getObjectByName("Act3_Core_ringA"), core.getObjectByName("Act3_Core_ringB")] };
  }, [gltf.scene]);

  useEffect(() => { if (sun.current) sun.current.target = sunTarget; }, [sunTarget]);
  useEffect(() => () => model.mats.forEach((m) => m.dispose()), [model]);
  // Le conteneur de scroll de drei capte la molette : on l'isole de Lenis
  useEffect(() => scroll.el?.setAttribute("data-lenis-prevent", ""), [scroll.el]);

  useFrame((state, dt) => {
    const o = scroll.offset;
    const assemble = smooth(scroll.range(0.7, 0.2));

    model.groups.forEach((g, i) => {
      const cfg = GROUPS[i];
      g.node.position.x = g.restX + cfg.spreadX * (1 - assemble);
      const focus = Math.max(clamp01(1 - Math.abs(o - cfg.focus) / 0.3), assemble);
      const op = THREE.MathUtils.lerp(0.12, 1, focus);
      for (const m of g.mats) m.opacity = op;
    });

    // Acte III : le noyau réagit au pointeur, anneaux en rotation lente
    const core = model.groups[2].node;
    const live = clamp01(1 - Math.abs(o - 2 / 3) / 0.25);
    core.rotation.y = THREE.MathUtils.damp(core.rotation.y, pointer.x * 0.7 * live + state.clock.elapsedTime * 0.15, 4, dt);
    core.rotation.x = THREE.MathUtils.damp(core.rotation.x, -pointer.y * 0.4 * live, 4, dt);
    model.rings.forEach((r, i) => { if (r) r.rotation.z += dt * (i ? -0.5 : 0.35); });

    sampleCamera(o);
    state.camera.position.set(POS.x + pointer.x * 0.3, POS.y + pointer.y * 0.2, POS.z);
    state.camera.lookAt(LOOK.x, LOOK.y, LOOK.z);

    if (sun.current) { // l'ombre suit la zone regardée : carte d'ombre étroite, donc nette
      sun.current.position.set(LOOK.x + 5, 9, 7);
      sunTarget.position.set(LOOK.x, 0, 0);
      sunTarget.updateMatrixWorld();
    }
    if (ground.current) ground.current.position.x = LOOK.x;

    const idx = Math.round(o * 3);
    if (idx !== last.current) { last.current = idx; onAct(idx); }
  });

  return (
    <>
      <primitive object={model.root} />
      <mesh ref={ground} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[40, 30]} />
        <shadowMaterial opacity={0.22} />
      </mesh>
      <directionalLight ref={sun} intensity={2.4} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004}>
        <orthographicCamera attach="shadow-camera" args={[-9, 9, 9, -9, 1, 30]} />
      </directionalLight>
      <primitive object={sunTarget} />
    </>
  );
}

function Pages() {
  return (
    <Scroll html style={{ width: "100%" }}>
      {ACTS.map((a, i) => (
        <div className="s3-page" key={a.n} style={{ top: `${i * 100}vh` }}>
          <div className="s3-card">
            <p className="s3-tag">Acte {a.n} · {a.tag}</p>
            <h2>{a.title}</h2>
            <p>{a.text}</p>
            {i === 3 && <a className="btn" href="#contact">Me contacter <i>→</i></a>}
          </div>
        </div>
      ))}
    </Scroll>
  );
}

function LoadBar() {
  const { progress } = useProgress();
  if (progress >= 100) return null;
  return (
    <div className="s3-load" role="status" aria-live="polite">
      <span>Chargement de la scène {Math.round(progress)}%</span>
      <i style={{ transform: `scaleX(${progress / 100})` }} />
    </div>
  );
}

/** Version 2D lisible : mouvement réduit, WebGL indisponible ou modèle manquant. */
function StoryStatic() {
  return (
    <div className="wrap s3-static">
      <h2>Du premier pixel à la mise en ligne</h2>
      <ol>
        {ACTS.map((a) => (
          <li key={a.n}>
            <span>{a.n} · {a.tag}</span>
            <h3>{a.title}</h3>
            <p>{a.text}</p>
          </li>
        ))}
      </ol>
      <a className="btn" href="#contact">Me contacter <i>→</i></a>
    </div>
  );
}

class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.warn("Story3D : repli 2D", e); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export default function Story3DGlbSection() {
  const reduced = useReducedMotion();
  const host = useRef<HTMLElement>(null);
  const [act, setAct] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = host.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  if (reduced) return <section className="s3 s3--static" id="story"><StoryStatic /></section>;

  return (
    <section className="s3" id="story" ref={host} aria-label="Mon parcours en quatre actes">
      <Guard fallback={<StoryStatic />}>
        <Canvas
          shadows dpr={[1, 1.5]} frameloop={visible ? "always" : "never"}
          camera={{ fov: 40, near: 0.1, far: 80, position: [-14, 2.6, 3.6] }}
          gl={{ antialias: true, powerPreference: "low-power" }}
          aria-hidden
        >
          <color attach="background" args={["#f4f2ee"]} />
          <ambientLight intensity={0.5} />
          <Environment resolution={256} frames={1}>
            <Lightformer form="rect" intensity={2} position={[0, 6, 6]} scale={[12, 6, 1]} />
            <Lightformer form="rect" intensity={1.2} color="#ff6a3d" position={[-8, 2, -4]} scale={[8, 6, 1]} />
          </Environment>
          <Suspense fallback={null}>
            <ScrollControls pages={4} damping={0.15}>
              <Story onAct={setAct} />
              <Pages />
            </ScrollControls>
          </Suspense>
        </Canvas>
        <LoadBar />
        <div className="s3-count" aria-hidden>
          <b>{ACTS[act].n}</b> / 04
        </div>
      </Guard>
    </section>
  );
}
