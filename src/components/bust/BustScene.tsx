/// <reference types="vite/client" />
import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { useFrame, useLoader, useThree, type RootState } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { Tier } from "../world/world";
import { ARCH, CARVE, COLUMN, DRACO, FRIEZE, LAST, MODEL, STAGES, intro, type Drive, HOLD } from "./acts";
import { makeArch } from "./arch";
import { BLOCK, CARVE_MAP, cutAt, makeCarve, type Carve } from "./carve";
import { COLONNE, climbAt, makeColumn, type Column } from "./column";
import { WALL_Z, makeSky, makeWall } from "./decor";
import { FAR_X, FRIEZE_X, METOPES, makeFrieze, type Frieze } from "./frieze";
import { seg, smooth } from "./kit";
import { bustMaterial, makeDust, makeLeaves, marble, sampleSurface, shared } from "./matter";
import { makeStars } from "./stars";
import { CAMPAGNA, SOL, TEMPLE, makeTemple } from "./temple";

/** Image décodée hors du fil principal (une planche de 2560 × 3200 px figeait la page jusqu'à 0,8 s) ; vieux navigateur : image classique. Jamais retournée : v va vers le bas. */
class MapLoader extends THREE.Loader<THREE.Texture> {
  load(url: string, done: (t: THREE.Texture) => void, _?: unknown, fail?: (e: unknown) => void) {
    const make = (src: ImageBitmap | HTMLImageElement) => { const t = new THREE.Texture(src as HTMLImageElement); t.flipY = false; t.needsUpdate = true; done(t); };
    new THREE.ImageBitmapLoader(this.manager).setOptions({ premultiplyAlpha: "none" }).load(url, make, undefined, () => new THREE.ImageLoader(this.manager).load(url, make, undefined, fail));
  }
}
useGLTF.preload(MODEL, DRACO); useGLTF.preload(TEMPLE, DRACO); useLoader.preload(MapLoader, [CAMPAGNA, SOL]);

/** Cible d'un pixel, de même nature que celle du post-traitement : three fabrique un programme différent selon l'endroit où l'on dessine. */
const PIXEL = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
/**
 * Prépare des objets avant qu'on les voie : leurs matières se compilent hors du fil principal, puis un rendu d'un pixel envoie images et géométries à la carte graphique.
 * Sans cela, la première apparition de chaque décor figeait la page une à quatre secondes. Un groupe à la fois : le rendu final attendrait les compilations des autres.
 */
let turn: Promise<unknown> = Promise.resolve();
const warm = (objects: THREE.Object3D[], state: RootState, post: boolean) => (turn = turn.then(() => ready(objects, state, post)).catch(() => {})); // carte graphique perdue : la page s'ouvre quand même
async function ready(objects: THREE.Object3D[], { gl, scene, camera }: RootState, post: boolean) {
  const aim = <T,>(f: () => T) => { const was = gl.getRenderTarget(); gl.setRenderTarget(post ? PIXEL : null); const r = f(); gl.setRenderTarget(was); return r; };
  await Promise.all(aim(() => objects.map((o) => gl.compileAsync(o, camera, scene))));
  if (!post) return; // sans post-traitement, ce rendu irait droit à l'écran
  const was: [THREE.Object3D, boolean, boolean][] = [], show = (o: THREE.Object3D) => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; };
  for (const o of objects) { o.traverse(show); o.traverseAncestors(show); }
  aim(() => gl.render(scene, camera));
  was.reverse().forEach(([o, v, c]) => { o.visible = v; o.frustumCulled = c; }); // à rebours : un parent noté deux fois retrouve son premier état
}

const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, K0 = new THREE.Vector3();
/** 1 quand l'acte n est tenu, 0 à ses deux jonctions. */
const hold = (f: number, n: number) => smooth(Math.max(0, 1 - 2 * Math.abs(f - n)));
/** Une clé par étape : tenue au début de l'étape, puis glissée vers la suivante à partir de « from ». */
function track(keys: readonly number[], p: number, from = 0.45) {
  const i = clamp(Math.floor(p), 0, keys.length - 1);
  return lerp(keys[i], keys[Math.min(i + 1, keys.length - 1)], smooth(seg(p - i, from, 1)));
}

/** Grains de poussière et feuilles, selon le niveau de qualité. */
const DUST: Record<Tier, number> = { high: 42000, mid: 24000, low: 11000 }, LEAVES: Record<Tier, number> = { high: 5200, mid: 3000, low: 1500 };
/** Rotation du bloc à chaque étape de la méthode : entier, de face, dessin des deux côtés, taille de trois quarts, buste de face. */
const TURN = [-0.55, -0.1, 0.62, 0.5, -0.12];
/** Décalage des panneaux du mur peint, par livre : un montant passe entre le texte et le buste. */
const PANEL = [0.55, 0.55, -0.55, -0.55, -0.55, 0.55, 0.55, 0.55, 0.55, 0.55];

interface Props { tier: Tier; drive: MutableRefObject<Drive>; onAct: (i: number) => void }

interface Extra { group: THREE.Object3D; dispose(): void }
/** Un décor chargé une fois le hero en place (bloc de marbre) : il ne retarde pas l'arrivée sur le site, et n'est confié à la scène (api) qu'une fois prêt à s'afficher. */
function Later<T extends Extra>({ api, url, map, make, post }: { api: MutableRefObject<T | null>; url: string; map: string; make: (g: THREE.BufferGeometry, m: THREE.Texture) => T; post: boolean }) {
  const { scene } = useGLTF(url, DRACO), tex = useLoader(MapLoader, map), get = useThree((s) => s.get);
  const o = useMemo(() => {
    let g: THREE.BufferGeometry | undefined;
    scene.traverse((n) => { if ((n as THREE.Mesh).isMesh) g = (n as THREE.Mesh).geometry; }); // un seul maillage par fichier
    return make(g!, tex);
  }, [scene, tex, make]);
  useEffect(() => {
    let off = false;
    get().gl.initTexture(tex);
    warm([o.group], get(), post).then(() => { if (!off) api.current = o; });
    return () => { off = true; api.current = null; o.dispose(); };
  }, [o, api, tex, get, post]);
  return <primitive object={o.group} visible={false} />; // sans « visible », React l'affiche dès la fin du chargement, avant qu'il soit prêt
}

/** Un décor qui ne charge pas : lui seul manque. Sans ce garde, l'erreur remonte au Guard de la page et toute la 3D disparaît. */
class Optional extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.warn("BustScene : objet 3D indisponible", e); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Étagère de marbre qui court le long du mur : le buste, puis le bloc, y sont posés (dessus en y = 0). */
function shelfGeometry() {
  const p = [[WALL_Z, 0], [0.47, 0], [0.47, -0.03], [0.455, -0.045], [0.44, -0.05], [0.44, -0.085], [0.42, -0.105], [0.39, -0.115], [0.39, -0.14], [WALL_Z, -0.14]], s = new THREE.Shape(p.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 9, bevelEnabled: false }); g.translate(0, 0, -4.5); g.rotateY(-Math.PI / 2); return g;
}

/**
 * Le buste et ses métamorphoses. Chaque livre règle sa matière, son décor (ciel ou mur peint), sa caméra et sa lumière ;
 * tout est interpolé selon f, la position du récit écrite par la page. Entre deux livres, le marbre se défait en poussière et se reforme.
 * À l'arrivée, la poussière converge vers le piédestal et le buste apparaît (intro jouée une fois, au départ du préchargeur).
 */
export default function BustScene({ tier, drive, onAct }: Props) {
  const gltf = useGLTF(MODEL, DRACO), site = useGLTF(TEMPLE, DRACO), [campagna, sol] = useLoader(MapLoader, [CAMPAGNA, SOL]), get = useThree((s) => s.get);
  const shadows = tier !== "low", post = shadows; // « low » : ni ombres ni post-traitement
  const bust = useRef<THREE.Group>(null), laurel = useRef<THREE.Mesh>(null), key = useRef<THREE.DirectionalLight>(null), amb = useRef<THREE.HemisphereLight>(null);
  const rimL = useRef<THREE.DirectionalLight>(null), rimR = useRef<THREE.DirectionalLight>(null), ped = useRef<THREE.Mesh>(null), shelf = useRef<THREE.Mesh>(null);
  const stage = useRef<THREE.Group>(null), next = useRef<THREE.Group>(null), lamp = useRef<THREE.PointLight>(null); // next : décors des livres suivants

  const [geo, crown] = useMemo(() => ["Bust", "Laurel"].map((n) => {
    const g = (gltf.scene.getObjectByName(n) as THREE.Mesh).geometry;
    if (!g.getAttribute("normal")) { // absentes du fichier : 90 Ko de moins à charger
      g.computeVertexNormals(); const N = g.getAttribute("normal").array;
      for (let i = 0; i < N.length; i += 3) if (N[i] ** 2 + N[i + 1] ** 2 + N[i + 2] ** 2 < 0.5) N[i + 1] = 1; // normale nulle : un seul pixel NaN, et le halo noircit tout l'écran
    }
    return g;
  }), [gltf.scene]);
  const u = useMemo(shared, []);
  const mats = useMemo(() => ({ bust: bustMaterial(u), twin: bustMaterial(u, false, true), laurel: bustMaterial(u, true), crown: bustMaterial(u, true, true), plinth: marble("#ddd4c5"), shelf: marble("#cfc5b6", 0.42) }), [u]);
  const sample = useMemo(() => sampleSurface(geo, DUST[tier]), [geo, tier]);
  const dust = useMemo(() => makeDust(sample, u), [sample, u]), leaves = useMemo(() => makeLeaves(sample, LEAVES[tier], u), [sample, tier, u]);
  const pedGeo = useMemo(() => (site.scene.getObjectByName("Piedestal") as THREE.Mesh).geometry, [site.scene]), shelfGeo = useMemo(shelfGeometry, []);
  const sky = useMemo(makeSky, []), temple = useMemo(() => makeTemple(site.scene, campagna, sol, sky.uniforms.uLow.value, tier), [site.scene, campagna, sol, sky, tier]);
  const wall = useMemo(() => makeWall(shadows), [shadows]), arch = useMemo(() => makeArch(shadows), [shadows]), stars = useMemo(makeStars, []);
  const target = useMemo(() => new THREE.Object3D(), []);

  // couleurs précalculées : rien n'est alloué image par image
  const cache = useMemo(() => {
    const col = (g: (a: (typeof STAGES)[number]) => string) => STAGES.map((s) => new THREE.Color(g(s)));
    const wallOf = (k: 0 | 1 | 2) => STAGES.map((s, n) => new THREE.Color((s.wall ?? STAGES[n + 1]?.wall ?? STAGES[n - 1]?.wall ?? ["#000", "#000", "#000"])[k]));
    return {
      sky: [col((a) => a.sky[0]), col((a) => a.sky[1]), col((a) => a.sky[2])], wall: [wallOf(0), wallOf(1), wallOf(2)],
      key: col((a) => a.key[0]), up: col((a) => a.amb[0]), down: col((a) => a.amb[1]), rl: col((a) => a.rim[0]), rr: col((a) => a.rim[1]), dust: col((a) => a.dust),
      ledge: STAGES.map((a) => { const h = { h: 0, s: 0, l: 0 }; new THREE.Color(a.wall?.[0] ?? "#fff").getHSL(h); return new THREE.Color(h.l < 0.16 ? "#4b4039" : "#cfc5b6"); }), // étagère : marbre sombre devant les murs sombres
      P: new THREE.Vector3(), L: new THREE.Vector3(), P2: new THREE.Vector3(), L2: new THREE.Vector3(), D: new THREE.Vector3(),
    };
  }, []);
  const st = useRef({ act: -1, time: 0, t0: -1, ptr: new THREE.Vector2(), head: new THREE.Vector2(), free: 1, moved: false, late: 0 });
  const [late, setLate] = useState(0); // 1 : hero en place, on charge la frise et le bloc ; 2 : à mi-parcours, la colonne
  const carve = useRef<Carve | null>(null), frieze = useRef<Frieze | null>(null), column = useRef<Column | null>(null);
  const makeRow = useCallback((_: THREE.BufferGeometry, m: THREE.Texture) => makeFrieze(m, shadows, lamp.current!), [shadows]), makeTrajan = useCallback((_: THREE.BufferGeometry, m: THREE.Texture) => makeColumn(m, shadows), [shadows]);
  const makeBlock = useCallback((g: THREE.BufferGeometry, m: THREE.Texture) => makeCarve(g, m, dust.geometry.getAttribute("position") as THREE.BufferAttribute, tier, u.uGlow.value), [dust, tier, u]);

  useEffect(() => {
    const move = (e: PointerEvent) => { st.current.ptr.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); st.current.moved = true; };
    addEventListener("pointermove", move, { passive: true });
    // d'abord le hero, puis le préchargeur peut se retirer (deux images plus tard) ; les décors suivants se préparent pendant qu'on le regarde
    let off = false;
    const [body, twin, wreath, crownTwin] = bust.current!.children, frame = () => new Promise(requestAnimationFrame);
    get().gl.debug.checkShaderErrors = import.meta.env.DEV; // ce contrôle attend la fin de chaque compilation
    (async () => {
      await warm([sky.mesh, temple.group, ped.current!, body, wreath, dust], get(), post);
      if (off) return;
      stage.current!.visible = true;
      if (intro.go) st.current.t0 = st.current.time - 3.4; // portes déjà ouvertes : l'affiche montre ce plan, la scène prend sa place sans rejouer l'arrivée
      await frame(); await frame();
      intro.ready = true; dispatchEvent(new Event("story:ready"));
      await warm([next.current!, twin, crownTwin, leaves], get(), post);
      if (!off) next.current!.visible = true;
    })();
    return () => { off = true; removeEventListener("pointermove", move); };
  }, [get, post, sky, temple, dust, leaves]);
  useEffect(() => () => { Object.values(mats).forEach((m) => m.dispose()); }, [mats]);
  useEffect(() => () => { dust.geometry.dispose(); (dust.material as THREE.Material).dispose(); }, [dust]);
  useEffect(() => () => { leaves.geometry.dispose(); (leaves.material as THREE.Material).dispose(); }, [leaves]);
  useEffect(() => () => temple.dispose(), [temple]);
  useEffect(() => () => { for (const m of [sky.mesh, wall.mesh]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } arch.dispose(); stars.dispose(); shelfGeo.dispose(); }, [sky, wall, arch, stars, shelfGeo]);

  useFrame((state, dt) => {
    // temps propre à la scène : l'horloge de R3F repart de zéro à chaque pause du rendu, et l'intro se rejouait à chaque retour de la scène
    const s = st.current, C = cache, T = (s.time += Math.min(dt, 0.1)), D = drive.current;
    const f = clamp(D.f, 0, LAST), i = Math.min(LAST - 1, Math.floor(f)), x = f - i, t = smooth(x), A = STAGES[i], B = STAGES[i + 1];
    const mix = (k: "solid" | "points" | "scatter" | "leaves") => lerp(A[k], B[k], t), at = (n: number) => D.p[n] ?? 0;
    const W = state.size.width, H = state.size.height, aspect = W / H;
    // écran large (> 1,1, même seuil que max-aspect-ratio:11/10 dans styles.css) : le buste laisse la moitié de l'écran au texte ; écran haut : il monte, le texte occupe le bas
    const wide = aspect > 1.1;

    // intro (3,4 s) : la poussière converge, le marbre monte, puis elle s'efface
    if (intro.go && s.t0 < 0 && stage.current!.visible) s.t0 = T;
    const more = next.current!.visible;
    const k = s.t0 < 0 ? 0 : clamp((T - s.t0) / 3.4, 0, 1);
    const want = f > 4.3 ? 2 : k === 1 || f > 1 ? 1 : 0;
    if (want > s.late) { s.late = want; setLate(want); }

    // à mi-chemin de deux livres (j = 1), le marbre s'est défait en poussière ; il reste entier quand la caméra seule voyage (temple, frise) et quand la statue devient or
    const j = i === 0 || i === 2 || i === FRIEZE || i === CARVE ? 0 : Math.sin(Math.PI * x) ** 2;
    let solid = Math.min(mix("solid"), 1 - j, smooth(clamp((k - 0.45) / 0.5, 0, 1)));
    const scatter = Math.max(mix("scatter"), 0.9 * j, 1 - smooth(clamp(k / 0.6, 0, 1)));
    let pts = Math.max(mix("points"), j, k < 1 ? 1 - smooth(clamp((k - 0.7) / 0.3, 0, 1)) : 0);

    // méthode : le bloc, puis le buste qu'il contient (rayons X), le tracé, la taille, le polissage ; la couronne se pose à la fin
    const cv = Math.abs(f - CARVE) < 0.5 ? carve.current : null, p = at(CARVE), shop = cv ? hold(f, CARVE) : 0;
    const xray = cv ? smooth(seg(p, 0.95, 1.35)) * (1 - smooth(seg(p, 2.1, 2.4))) : 0;
    if (carve.current) carve.current.group.visible = !!cv;
    if (cv) { cv.update(p, solid); if (p < 2.9) solid = 0; }
    pts = Math.max(pts, xray);
    u.uRaw.value = cv ? 1 : 0; u.uCut.value = cv ? cutAt(p) : 9; u.uPolish.value = lerp(1.0, -0.06, seg(p, 4.36, 4.62));
    const wreath = cv ? smooth(seg(p, 4.62, 4.84)) : 1;

    // les autres métamorphoses
    u.uJanus.value = Math.abs(f - 1) < 0.5 ? smooth(seg(at(1), 0.14, 0.44)) * smooth(seg(f, 0.5, 0.9)) : 0;
    u.uLines.value = Math.abs(f - 2) < 0.5 ? smooth(seg(at(2), 0.06, 0.5)) * (1 - seg(f, 2.25, 2.5)) : 0;
    u.uGold.value = f < 6.5 ? 0 : f < 7.5 ? seg(at(7), 0.0, 0.46) : f < 8.5 ? 1 : 0;
    const lv = mix("leaves"), lm = (leaves.material as THREE.ShaderMaterial).uniforms;
    leaves.visible = more && lv > 0.01; lm.uGrow.value = lv; lm.uScatter.value = smooth(seg(at(4), 0.3, 0.85)) * 0.95; lm.uLamp.value.set(FAR_X - 1.1, 1.5, 1.7);

    // décor : le temple à l'aube et à la nuit, le mur peint au milieu, le ciel derrière
    const night = f > 8.5 ? 1 : 0, dawn = f < 1 ? 1 - smooth(seg(f, 0.14, 0.6)) : 0, show = Math.max(dawn, night);
    const plaster = (n: number) => (STAGES[n].wall ? 1 : 0), wallOn = i === 0 ? smooth(seg(f, 0.3, 0.8)) : lerp(plaster(i), plaster(i + 1), smooth(seg(x, 0.25, 0.75)));
    const open = i === ARCH || i === ARCH - 1 ? hold(f, ARCH) : Math.abs(f - COLUMN) < 0.5 ? 1 : 0;
    temple.update(T, show, night, open, !wide, Math.abs(f - COLUMN) < 0.5 ? climbAt(at(COLUMN)) / 6 : -1);
    wall.mesh.visible = wallOn > 0.01; wall.u.uShow.value = wallOn; wall.u.uOff.value = PANEL[Math.round(f)];
    (["uPanel", "uFrame", "uLine"] as const).forEach((n, q) => wall.u[n].value.lerpColors(C.wall[q][i], C.wall[q][i + 1], t));
    (["uTop", "uMid", "uLow"] as const).forEach((n, q) => sky.uniforms[n].value.lerpColors(C.sky[q][i], C.sky[q][i + 1], t));
    sky.uniforms.uTime.value = T; sky.uniforms.uNight.value = night || smooth(seg(f, 7.5, 8)) * 0.25; sky.mesh.visible = wallOn < 0.99 || !more;
    arch.group.visible = Math.abs(f - ARCH) < 0.5; if (arch.group.visible) arch.update(seg(at(ARCH), 0.0, 0.62) * smooth(seg(f, 4.5, 4.9)), T);

    // caméra : plan de chaque livre, petite montée de grue entre deux, parallaxe du pointeur
    const cam = state.camera as THREE.PerspectiveCamera, end = at(LAST);
    const pose = (n: number, P: THREE.Vector3, L: THREE.Vector3) => {
      const S = STAGES[n], [a, b] = (!wide && S.tall) || S.cam;
      P.set(...a); L.set(...b);
      if (n === LAST) { const up = smooth(seg(end, 0.08, 0.4)); P.y += up * 0.45; L.y += up * 5.4; L.z -= up * 9; }
      P.sub(L).multiplyScalar(wide ? (S.side === "center" ? 1 : Math.max(1, 1.62 / aspect)) : S.tall ? Math.max(1, 0.46 / aspect) : Math.max(1.25, 0.75 / aspect)).add(L);
      if (n === FRIEZE) { const fx = Math.max(track(FRIEZE_X, at(FRIEZE), HOLD), wide ? 0 : 1.75); P.x += fx; L.x += fx; }
      if (n === FRIEZE + 1) { P.x += FAR_X; L.x += FAR_X; }
    };
    pose(i, C.P, C.L); pose(i + 1, C.P2, C.L2); C.P.lerp(C.P2, t); C.L.lerp(C.L2, t);
    cam.position.copy(C.P);
    cam.position.z += (1 - smooth(k)) * 1.1; // l'arrivée : un pas vers le temple
    cam.position.y += (i ? Math.sin(Math.PI * x) * 0.1 : 0) - s.head.y * 0.05;
    cam.position.x += s.head.x * 0.1;
    cam.lookAt(C.L);
    cam.fov = lerp(A.fov, B.fov, t);
    const side = (a: typeof A) => (a.side === "left" ? -1 : a.side === "right" ? 1 : 0), lift = (a: typeof A) => (a.tall ? 0 : 0.17);
    cam.setViewOffset(W, H, wide ? lerp(side(A), side(B), t) * 0.17 * W : 0, wide ? 0 : lerp(lift(A), lift(B), t) * H, W, H);
    wall.mesh.position.x = shelf.current!.position.x = cam.position.x;

    // tête : suit le pointeur (ou flâne doucement sur tactile), amortie ; prise dans la pierre, elle ne bouge pas : c'est le bloc entier qui répond
    const hx = s.moved ? s.ptr.x * 0.32 : Math.sin(T * 0.35) * 0.12, hy = s.moved ? s.ptr.y * 0.12 : Math.sin(T * 0.27) * 0.04, damp = 1 - Math.exp(-dt * 3);
    s.head.x += (hx - s.head.x) * damp; s.head.y += (hy - s.head.y) * damp;
    s.free += ((cv && p < 4.45 ? 0 : 1) - s.free) * damp;
    u.uHead.value.copy(s.head).multiplyScalar(s.free); u.uHead.value.y *= 1 - u.uJanus.value;

    // le buste, et sur quoi il est posé
    const g = bust.current!, spin = (n: number) => (n === CARVE ? track(TURN, p) : n === 1 ? STAGES[1].spin + 0.55 * (at(1) - 0.5) : STAGES[n].spin);
    g.position.x = f > FRIEZE + 0.2 && f < 4.5 ? FAR_X : 0;
    g.rotation.y = lerp(spin(i), spin(i + 1), t) + s.head.x * 0.3 * (1 - s.free);
    const onFloor = f < 0.55 || Math.abs(f - ARCH) < 0.5 || f > 8.5;
    ped.current!.visible = onFloor && (f > 0.55 || dawn > 0.01); shelf.current!.visible = !onFloor && wallOn > 0.3;
    mats.shelf.color.lerpColors(C.ledge[i], C.ledge[i + 1], t);
    shelf.current!.position.y = -0.5 * (1 - smooth(seg(wallOn, 0.3, 0.95)));

    // matière
    u.uSolid.value = solid; u.uTime.value = T;
    const [body, twin, , crownTwin] = g.children as THREE.Mesh[];
    body.visible = solid > 0.001; twin.visible = crownTwin.visible = more && body.visible && u.uJanus.value > 0.01;
    body.castShadow = twin.castShadow = shadows && solid > 0.5;
    laurel.current!.visible = body.visible && wreath > 0.001; laurel.current!.castShadow = body.castShadow; laurel.current!.position.y = (1 - wreath) * 0.42; laurel.current!.rotation.y = (1 - wreath) * 1.6;
    const dm = (dust.material as THREE.ShaderMaterial).uniforms, scale = (H * state.viewport.dpr * 0.5) / Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    dust.visible = pts > 0.004; dm.uPoints.value = pts; dm.uScatter.value = scatter; dm.uXray.value = xray; dm.uScale.value = scale; dm.uColor.value.lerpColors(C.dust[i], C.dust[i + 1], t);
    (dust.material as THREE.Material).depthTest = xray === 0; // rayons X : le buste se voit à travers la pierre

    // la constellation se trace quand la caméra se lève
    stars.group.position.set(wide ? 3.1 : 0, wide ? 8.2 : 9.4, -13.7); stars.update(night * smooth(seg(end, 0.3, 0.62)), T, scale);

    // la frise et sa lampe : elle suit la souris, sans quitter le relief regardé (le texte reste dans la pénombre) ; sur tactile, elle balaie la pierre au fil du scroll
    const fz = frieze.current, inRow = f > 2.02 && f < 3.98;
    lamp.current!.intensity = 0; // jamais masquée : changer le nombre de lumières ferait recompiler toutes les matières
    if (fz) {
      fz.group.visible = inRow;
      if (inRow) {
        const q = at(FRIEZE), cx = cam.position.x, sweep = q % 1, mx = s.moved ? s.ptr.x * 1.35 + (wide ? 0.46 : 0) : lerp(-0.62, 0.5, smooth(seg(sweep, 0, 0.8))), my = s.moved ? 0.62 - s.ptr.y * 0.72 : 1.1;
        fz.update(T, dt, cx + clamp(mx, -0.75, 0.62), clamp(my, 0.12, 1.2), hold(clamp(f, 2.5, 3.5), 3));
      }
    }
    // la colonne : un tour par livre ; la statue d'or attend au sommet
    const co = column.current, onCol = Math.abs(f - COLUMN) < 0.5;
    if (co) co.group.visible = onCol;
    g.position.y = 0;
    if (co && onCol) { co.update(at(COLUMN), K0.set(...STAGES[COLUMN].key[2])); g.position.y = co.seat; }

    // lumière
    const K = key.current!, a = A.key[2], b = B.key[2], dim = 1 - Math.max(0.9 * xray, 0.72 * (cv ? smooth(seg(p, 1.6, 2.1)) * (1 - smooth(seg(p, 2.86, 3.12))) : 0)); // la lampe baisse pour les rayons X et le tracé
    K.color.lerpColors(C.key[i], C.key[i + 1], t); K.intensity = lerp(A.key[1], B.key[1], t) * lerp(1, dim, shop);
    K.position.set(lerp(a[0], b[0], t) + g.position.x, lerp(a[1], b[1], t) + 0.5, lerp(a[2], b[2], t)); target.position.set(g.position.x, 0.5, 0);
    amb.current!.color.lerpColors(C.up[i], C.up[i + 1], t); amb.current!.groundColor.lerpColors(C.down[i], C.down[i + 1], t); amb.current!.intensity = lerp(A.amb[2], B.amb[2], t) * lerp(1, 0.35 + 0.65 * dim, shop);
    const flick = night ? 0.9 + 0.1 * Math.sin(T * 9) * Math.sin(T * 5.3) : 1, r = lerp(A.rim[2], B.rim[2], t) * flick;
    rimL.current!.color.lerpColors(C.rl[i], C.rl[i + 1], t); rimR.current!.color.lerpColors(C.rr[i], C.rr[i + 1], t); rimL.current!.intensity = rimR.current!.intensity = r;
    rimL.current!.position.set(g.position.x - 1.9, 0.8, -0.6); rimR.current!.position.set(g.position.x + 1.9, 0.8, -0.6);
    state.scene.environmentIntensity = lerp(0.8, 1.15, u.uGold.value) * (night ? 0.55 : 1) * lerp(1, dim, shop);

    const idx = Math.round(f);
    if (idx !== s.act) { s.act = idx; onAct(idx); }
  });

  return (
    <>
      <group ref={stage} visible={false}>
        <primitive object={sky.mesh} />
        <primitive object={temple.group} />
        <mesh ref={ped} geometry={pedGeo} material={mats.plinth} receiveShadow={shadows} />
        <group ref={next} visible={false}>
          <primitive object={wall.mesh} />
          <primitive object={arch.group} />
          <primitive object={stars.group} />
          <mesh ref={shelf} geometry={shelfGeo} material={mats.shelf} receiveShadow={shadows} />
        </group>
        <group ref={bust}>
          <mesh geometry={geo} material={mats.bust} receiveShadow={shadows} />
          <mesh geometry={geo} material={mats.twin} receiveShadow={shadows} />
          <mesh ref={laurel} geometry={crown} material={mats.laurel} />
          <mesh geometry={crown} material={mats.crown} />
          <primitive object={dust} />
          <primitive object={leaves} />
          {late > 0 && <Optional><Suspense fallback={null}><Later api={carve} url={BLOCK} map={CARVE_MAP} make={makeBlock} post={post} /></Suspense></Optional>}
        </group>
        {late > 0 && <Optional><Suspense fallback={null}><Later api={frieze} url={BLOCK} map={METOPES} make={makeRow} post={post} /></Suspense></Optional>}
        {late > 1 && <Optional><Suspense fallback={null}><Later api={column} url={BLOCK} map={COLONNE} make={makeTrajan} post={post} /></Suspense></Optional>}
      </group>
      <primitive object={target} />
      <directionalLight ref={key} target={target} castShadow={shadows} shadow-mapSize={tier === "high" ? [2048, 2048] : [1024, 1024]} shadow-bias={-0.0004} shadow-normalBias={0.012} shadow-radius={3}
        shadow-camera-left={-1.5} shadow-camera-right={1.5} shadow-camera-top={1.5} shadow-camera-bottom={-1.5} shadow-camera-near={0.3} shadow-camera-far={8} />
      <hemisphereLight ref={amb} />
      <directionalLight ref={rimL} />
      <directionalLight ref={rimR} />
      <pointLight ref={lamp} color="#ffc184" intensity={0} distance={5} decay={1.7} />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#3a332c"]} />
        <Lightformer form="rect" intensity={3} color="#ffe6c4" position={[0, 3, 1]} scale={[3, 1.2, 1]} target={[0, 0.6, 0]} />
        <Lightformer form="rect" intensity={2.4} color="#ffd29a" position={[-2.5, 1, 0.8]} scale={[0.7, 3, 1]} target={[0, 0.6, 0]} />
        <Lightformer form="rect" intensity={1.2} color="#a9c0ff" position={[2.5, 0.8, 0]} scale={[0.7, 3, 1]} target={[0, 0.6, 0]} />
        <Lightformer form="rect" intensity={1.6} color="#ffe9cf" position={[0.4, 0.4, 3]} scale={[1.6, 0.5, 1]} target={[0, 0.6, 0]} />
      </Environment>
    </>
  );
}
