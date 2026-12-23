import * as THREE from "three";
import { WALL_Z } from "./decor";
import { marble } from "./matter";
import { reliefMaterial } from "./relief";

export const METOPES = "/models/metopes.webp";
/** Une métope carrée tous les PITCH mètres, la première en FIRST ; entre deux, un triglyphe. */
const SIDE = 1.05, PITCH = 1.6, FIRST = 2.5, N = 8, Y = 0.62;
/** Où se tient la caméra (x) à chaque étape des travaux : l'introduction, puis une métope par projet. */
export const FRIEZE_X = [1.15, ...Array.from({ length: N }, (_, i) => FIRST + i * PITCH)];
/** Au bout de la frise, le buste attend (livre de la Sibylle) ; valeur calée sur les panneaux du mur peint (decor.ts). */
export const FAR_X = 15.7;

/** Profil horizontal d'un triglyphe : deux canaux et deux demi-canaux en V. */
function triglyph() {
  const w = PITCH - SIDE - 0.02, k = w / 12, z = [0.075, 0.03], s = new THREE.Shape(), x0 = -w / 2;
  s.moveTo(x0, -0.05); s.lineTo(x0, z[1]);
  ([[1, 0], [3, 0], [4, 1], [5, 0], [7, 0], [8, 1], [9, 0], [11, 0], [12, 1]] as const).forEach(([i, q]) => s.lineTo(x0 + i * k, z[q]));
  s.lineTo(w / 2, -0.05); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: SIDE, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, SIDE, 0); // profil (x, z), hauteur y
  return g;
}
/** Moulure continue : profil (z, y) tiré le long du mur. */
function moulding(p: [number, number][], from: number, to: number) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([z, y]) => new THREE.Vector2(z, y))), { depth: to - from, bevelEnabled: false });
  g.rotateY(-Math.PI / 2); g.translate(to, 0, 0); return g;
}
/** Lampe à huile en terre cuite : réservoir rond, bec où brûle la mèche, anse. */
function lamp() {
  const pts = [[0, 0], [0.036, 0], [0.04, 0.007], [0.062, 0.022], [0.068, 0.036], [0.06, 0.05], [0.046, 0.055], [0.04, 0.05], [0.012, 0.048], [0, 0.049]].map(([x, y]) => new THREE.Vector2(x, y));
  const m = new THREE.MeshStandardMaterial({ color: "#a87a5c", roughness: 0.72 }), g = new THREE.Group();
  const beak = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.027, 0.075, 24).rotateZ(Math.PI / 2 - 0.3), m); beak.position.set(-0.082, 0.04, 0);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.006, 10, 28).rotateX(Math.PI / 2 - 0.1), m); lip.position.set(-0.112, 0.056, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0075, 10, 32), m); ring.position.set(0.082, 0.045, 0);
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 48), m), beak, lip, ring); return { g, m };
}

/**
 * Les travaux : une frise dorique le long du mur. Huit métopes sculptées, une par projet, dans l'ordre de data.ts (art/relief.py).
 * Le fond garde ses pigments, comme dans l'Antiquité ; on l'éclaire avec une lampe à huile que l'on tient à la main.
 */
export function makeFrieze(atlas: THREE.Texture, shadows: boolean, light: THREE.PointLight) {
  const group = new THREE.Group(), stone = marble("#d6ccbd", 0.6), from = 0.95, to = FIRST + (N - 1) * PITCH + SIDE / 2 + 0.75;
  const { m, u } = reliefMaterial(atlas, { uId: { value: 0 } }, SIDE,
    `	rN = floor( ( vW.x - ${(FIRST - PITCH / 2).toFixed(3)} ) / ${PITCH.toFixed(3)} + 0.001 ); rQ = vec2( vL.x, - vL.y ) / ${SIDE.toFixed(3)} + 0.5;`,
    `	float rP = smoothstep( 0.012, 0.0, rH ) * step( 0.032, min( min( rQ.x, 1.0 - rQ.x ), min( rQ.y, 1.0 - rQ.y ) ) ) * smoothstep( 0.30, 0.62, rW2 + 0.2 );
	diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.34, 0.045, 0.03 ), vec3( 0.03, 0.13, 0.24 ), mod( rN, 2.0 ) ) * ( 0.7 + 0.6 * rW2 ), 0.86 * rP ); // fonds rouges et bleus, usés`);
  const slabs = new THREE.InstancedMesh(new THREE.PlaneGeometry(SIDE, SIDE), m, N), glyphs = new THREE.InstancedMesh(triglyph(), stone, N + 1), M = new THREE.Matrix4();
  for (let i = 0; i < N; i++) slabs.setMatrixAt(i, M.makeTranslation(FIRST + i * PITCH, Y, WALL_Z + 0.03));
  for (let i = 0; i <= N; i++) glyphs.setMatrixAt(i, M.makeTranslation(FIRST + (i - 0.5) * PITCH, Y - SIDE / 2, WALL_Z + 0.03));
  const top = Y + SIDE / 2, low = Y - SIDE / 2;
  const cornice = new THREE.Mesh(moulding([[0, top], [0.09, top], [0.09, top + 0.05], [0.075, top + 0.055], [0.085, top + 0.075], [0.115, top + 0.095], [0.16, top + 0.105], [0.16, top + 0.15], [0, top + 0.15]], from, to), stone);
  const taenia = new THREE.Mesh(moulding([[0, low - 0.09], [0.075, low - 0.09], [0.09, low - 0.075], [0.09, low - 0.02], [0.08, low], [0, low]], from, to), stone);
  cornice.position.z = taenia.position.z = WALL_Z;
  for (const o of [slabs, glyphs, cornice, taenia]) { o.frustumCulled = false; o.receiveShadow = shadows; group.add(o); }

  // la lampe et sa flamme ; la lumière, elle, reste dans la scène
  const { g: body, m: clay } = lamp(), held = new THREE.Group();
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), depthWrite: false, transparent: true }));
  flame.position.set(-0.113, 0.105, 0); flame.scale.set(0.12, 0.22, 1);
  held.add(body, flame); group.add(held); group.visible = false;
  const pos = new THREE.Vector3(1.5, 0.9, -0.3);
  return {
    group,
    /** x, y : où l'on veut la lampe devant le mur (m) ; on : elle est allumée (0 → 1) */
    update(t: number, dt: number, x: number, y: number, on: number) {
      pos.x += (x - pos.x) * (1 - Math.exp(-dt * 5)); pos.y += (y - pos.y) * (1 - Math.exp(-dt * 5));
      if (Math.abs(x - pos.x) > 3) pos.x = x; // arrivée directe par une ancre
      held.position.copy(pos);
      const f = 0.93 + 0.07 * Math.sin(t * 11) * Math.sin(t * 6.1);
      light.intensity = 1.55 * on * f; flame.scale.y = 0.22 * (0.9 + 0.2 * f); flame.material.opacity = on; held.visible = on > 0.02;
      light.position.set(pos.x - 0.113, pos.y + 0.13, pos.z + 0.06); u.uLum.value.set(light.position.x, light.position.y, light.position.z, 1);
    },
    dispose() { for (const o of [slabs, glyphs, cornice, taenia]) o.geometry.dispose(); slabs.dispose(); glyphs.dispose(); m.dispose(); stone.dispose(); clay.dispose(); flame.material.map!.dispose(); flame.material.dispose(); body.children.forEach((o) => (o as THREE.Mesh).geometry.dispose()); },
  };
}
export type Frieze = ReturnType<typeof makeFrieze>;

/** Flamme dessinée une fois : un cœur clair, un halo. */
function glow() {
  const c = document.createElement("canvas"); c.width = 64; c.height = 128;
  const g = c.getContext("2d")!, r = (y: number, ry: number, rx: number, a: string) => { g.save(); g.translate(32, y); g.scale(rx / ry, 1); const q = g.createRadialGradient(0, 0, 0, 0, 0, ry); q.addColorStop(0, a); q.addColorStop(1, "rgba(255,120,20,0)"); g.fillStyle = q; g.fillRect(-64 * ry, -ry, 128 * ry, 2 * ry); g.restore(); };
  r(74, 54, 30, "rgba(255,140,40,.55)"); r(74, 46, 13, "rgba(255,190,90,1)"); r(82, 30, 9, "rgba(255,240,200,1)"); r(86, 20, 7, "#fff");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
