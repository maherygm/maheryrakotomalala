import * as THREE from "three";
import { seg, smooth } from "./kit";
import { marble } from "./matter";
import { GROUND } from "./temple";

/** L'arc : rayon intérieur, extérieur, profondeur, naissance de la voûte (m) ; 5 assises par pile, 11 claveaux dont la clé. */
const R0 = 0.66, R1 = 0.93, DEPTH = 0.46, SPRING = 0.34, N = 11, ROWS = 5;
const WORDS = ["INTERFACE", "API", "DONNÉES", "IA", "MISE EN LIGNE", "REACT", "NODE", "POSTGRESQL", "RAG", "DOCKER"];

interface Block { at: THREE.Vector3; rot: number; from: THREE.Vector3; axis: THREE.Vector3; turn: number; t: number }

function extrude(pts: [number, number][], depth: number) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), { depth: depth - 0.016, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 1 });
  g.translate(0, 0, -(depth - 0.016) / 2); return g;
}
/** Claveau centré sur l'axe vertical : secteur d'anneau de demi-angle a. */
function wedge(r0: number, r1: number, a: number, depth: number) {
  const p: [number, number][] = [], k = 4;
  for (let i = 0; i <= k; i++) { const t = -a + (2 * a * i) / k; p.push([Math.sin(t) * r0, Math.cos(t) * r0]); }
  for (let i = k; i >= 0; i--) { const t = -a + (2 * a * i) / k; p.push([Math.sin(t) * r1, Math.cos(t) * r1]); }
  return extrude(p, depth);
}
const rect = (w: number, h: number): [number, number][] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

/** Mots gravés sur les piles : une planche de dix lignes, une par bloc. */
function wordsTexture() {
  const c = document.createElement("canvas"), W = (c.width = 512), H = (c.height = 1280), x = c.getContext("2d")!;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const draw = () => {
    x.clearRect(0, 0, W, H); x.textAlign = "center"; x.textBaseline = "middle";
    WORDS.forEach((w, i) => {
      let s = 62; x.font = `600 ${s}px Cinzel, serif`;
      const wide = x.measureText(w).width; if (wide > 430) { s *= 430 / wide; x.font = `600 ${s}px Cinzel, serif`; }
      const y = 128 * i + 66;
      x.fillStyle = "rgba(255,246,228,.75)"; x.fillText(w, 256 + 2, y + 2.4); // lèvre éclairée de la gravure
      x.fillStyle = "rgba(92,34,18,.92)"; x.fillText(w, 256, y);
    });
    t.needsUpdate = true;
  };
  draw(); document.fonts?.load("600 62px Cinzel").then(draw).catch(() => {});
  return t;
}

/** Les pierres arrivent de partout et se posent dans l'ordre d'un vrai chantier : les piles, les claveaux des deux côtés, la clé de voûte en dernier. */
export function makeArch(shadows: boolean) {
  const stone = marble("#e2d2b6", 0.78), key = marble("#f1e9da", 0.5), da = Math.PI / N / 2, h = (SPRING - GROUND) / ROWS;
  const gW = wedge(R0, R1, da - 0.004, DEPTH), gK = wedge(R0 - 0.03, R1 + 0.1, da - 0.004, DEPTH + 0.09), gP = extrude(rect(0.3, h - 0.006), DEPTH), gI = extrude(rect(0.36, 0.05), DEPTH + 0.06);
  const words = wordsTexture(), label = new THREE.MeshBasicMaterial({ map: words, transparent: true, depthWrite: false });
  const group = new THREE.Group(), blocks: { o: THREE.Object3D; b: Block }[] = [];
  let r = 0.37; const rnd = () => (r = (r * 97.13 + 0.271) % 1); // même chantier à chaque visite
  const put = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, rot: number, t: number) => {
    const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadows; o.matrixAutoUpdate = false; group.add(o);
    const s = Math.sign(x) || 1;
    blocks.push({ o, b: { at: new THREE.Vector3(x, y, 0), rot, from: new THREE.Vector3(s * (1.1 + 1.3 * rnd()), 0.5 + 1.6 * rnd(), (rnd() - 0.35) * 2.6), axis: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), turn: 2 + 3 * rnd(), t } });
    return o;
  };
  const px = (R0 + R1) / 2 + 0.02, geos: THREE.BufferGeometry[] = [gW, gK, gP, gI];
  for (let i = 0; i < ROWS; i++) for (const s of [-1, 1]) {
    const o = put(gP, stone, s * px, GROUND + h * (i + 0.5), 0, (i / ROWS) * 0.42 + (s > 0 ? 0.03 : 0));
    const k = (s < 0 ? 0 : ROWS) + (ROWS - 1 - i), g = new THREE.PlaneGeometry(0.26, 0.065), uv = g.getAttribute("uv");
    for (let v = 0; v < uv.count; v++) uv.setY(v, 1 - (k + 1 - uv.getY(v)) / 10);
    const l = new THREE.Mesh(g, label); l.position.z = DEPTH / 2 + 0.001; o.add(l); geos.push(g);
  }
  for (const s of [-1, 1]) put(gI, key, s * px, SPRING + 0.025, 0, 0.44);
  for (let i = 0; i < N; i++) {
    const a = -Math.PI / 2 + (Math.PI * (i + 0.5)) / N, mid = i === (N - 1) / 2, d = Math.min(i, N - 1 - i);
    const o = put(mid ? gK : gW, mid ? key : stone, Math.sin(a) * 1e-4, SPRING + 0.05, -a, mid ? 0.86 : 0.5 + 0.055 * d);
    const b = blocks[blocks.length - 1].b; b.from.set(mid ? 0 : Math.sign(a) * (0.9 + rnd()), mid ? 1.3 : 0.7 + rnd(), mid ? 0 : (rnd() - 0.4) * 2.4); if (mid) { b.axis.set(0, 1, 0); b.turn = Math.PI; }
    o.userData.r = (R0 + R1) / 2;
  }
  const M = new THREE.Matrix4(), T = new THREE.Matrix4(), Q = new THREE.Quaternion(), Z = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), ZA = new THREE.Vector3(0, 0, 1);
  let last = NaN;
  return {
    group,
    /** p : 0 = pierres dispersées, 1 = arc fermé */
    update(p: number, time: number) {
      const wob = Math.max(0, 1 - p); if (p === last && wob < 0.02) return; last = p;
      for (const { o, b } of blocks) {
        const k = smooth(seg(p, b.t * 0.86, b.t * 0.86 + 0.14)), e = 1 - k, rad = (o.userData.r as number) ?? 0;
        P.copy(b.at).addScaledVector(b.from, e); P.y += e * 0.05 * Math.sin(time * 0.7 + b.turn * 5);
        Q.setFromAxisAngle(b.axis, e * b.turn + e * 0.12 * Math.sin(time * 0.4 + b.turn)).multiply(Z.setFromAxisAngle(ZA, b.rot));
        // un claveau tourne autour de son propre centre, pas autour de celui de la voûte
        if (rad) { P.x += Math.sin(-b.rot) * rad; P.y += Math.cos(-b.rot) * rad; M.compose(P, Q, ONE).multiply(T.makeTranslation(0, -rad, 0)); } else M.compose(P, Q, ONE);
        o.matrix.copy(M); o.matrixWorldNeedsUpdate = true;
      }
    },
    dispose() { geos.forEach((g) => g.dispose()); stone.dispose(); key.dispose(); label.dispose(); words.dispose(); },
  };
}
export type Arch = ReturnType<typeof makeArch>;
