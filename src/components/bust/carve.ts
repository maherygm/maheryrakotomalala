import * as THREE from "three";
import type { Tier } from "../world/world";
import { BUMP, FORM, NOISE, RELIEF, TRAME, seg, smooth } from "./kit";

export const BLOCK = "/models/block.glb", CARVE_MAP = "/models/carve.webp";

/** La taille se fait entre ces deux moments de la méthode (p : 0 à 5, une unité par étape), par coups réguliers. */
const FROM = 3.06, TO = 4.34, STROKES = 16;
/** Demi-épaisseur du bloc (m) : le front de taille va de +HALF (bloc entier) à un peu moins que -HALF (il n'en reste rien). */
const HALF = 0.37, RUN = 0.75;
/** z du front de taille : tout ce qui est devant lui est déjà tombé, le buste en émerge comme d'une eau qui baisse. */
export function cutAt(p: number) {
  const q = seg(p, FROM, TO) * STROKES, k = Math.floor(q);
  return HALF - (RUN * (k + smooth(Math.min(1, (q - k) * 2.5)))) / STROKES;
}
console.assert(cutAt(0) === HALF && cutAt(5) < -HALF && cutAt(3.7) < cutAt(3.4), "carve : le bloc doit être entier au départ et avoir disparu à la fin");

const N_CHIPS: Record<Tier, number> = { high: 170, mid: 110, low: 60 };
const G = 2.4; // chute ralentie (m/s²)

interface Chip { p: THREE.Vector3; v: THREE.Vector3; axis: THREE.Vector3; w: number; s: THREE.Vector3; t: number; land: number }

/** Éclats : deux sur trois partent du contour du buste, là où le front le touche ; les autres des angles du bloc. */
function chips(n: number, surface: THREE.BufferAttribute): Chip[] {
  const r = Math.random, out: Chip[] = [];
  while (out.length < n) {
    const p = new THREE.Vector3();
    if (out.length % 3) p.fromBufferAttribute(surface, Math.floor(r() * surface.count));
    else { p.set((r() - 0.5) * 0.82, 0.04 + r() * 0.96, r() * 0.7 - 0.35); if (Math.abs(p.x) < 0.37 && p.y < 0.92) continue; }
    const v = new THREE.Vector3(p.x * 1.2 + (r() - 0.5) * 0.7, 0.3 + r() * 0.9, 0.35 + r() * 1.1), s = 0.005 + 0.024 * r() ** 3;
    out.push({
      p, v, axis: new THREE.Vector3().randomDirection(), w: 3 + r() * 10, s: new THREE.Vector3(s, s * (0.35 + r() * 0.4), s * (0.6 + r() * 0.5)),
      t: FROM + ((HALF - p.z) / RUN) * (TO - FROM), land: (v.y + Math.sqrt(v.y * v.y + 2 * G * p.y)) / G,
    });
  }
  return out;
}

/**
 * Le bloc de marbre d'où sort le buste (acte Méthode) : tracés sur les faces, front de taille qui recule, éclats qui volent et retombent.
 * Tout dépend de p, donc du scroll : en remontant, les éclats rejoignent la pierre.
 */
export function makeCarve(raw: THREE.BufferGeometry, map: THREE.Texture, surface: THREE.BufferAttribute, tier: Tier, glow: THREE.Color) {
  const u = { uSolid: { value: 0 }, uDepth: { value: 1 }, uDraw: { value: 0 }, uChisel: { value: 0 }, uStroke: { value: 0 }, uCarve: { value: map }, uGlow: { value: glow }, ...TRAME };
  const mat = new THREE.MeshStandardMaterial({ color: "#ddd3c3", roughness: 0.88 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = "uniform float uDepth;\nvarying vec3 vObj, vNo;\n" + sh.vertexShader
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n\tvObj = vec3( transformed.xy, ( transformed.z + 0.37 ) * uDepth - 0.37 );\n\tvNo = normal;");
    sh.fragmentShader = `uniform float uSolid, uDraw, uChisel, uStroke;\nuniform vec3 uGlow;\nuniform sampler2D uCarve;\nvarying vec3 vObj, vNo;\n${NOISE}${BUMP}
float sFront = 0.0, sSide = 0.0;
float stone( vec3 p ) { // grain de la cassure, puis coups de pointe : sillons obliques de longueur inégale, redessinés à chaque coup
	float h = 0.0042 * bNoise( p * 36.0 ) + 0.0018 * bNoise( p * 84.0 );
	if ( uChisel * sFront == 0.0 ) return h;
	vec2 q = p.xy + 0.012 * bNoise( p * 30.0 ) + uStroke * 0.37;
	float row = q.x * 22.0 + q.y * 38.0, len = bNoise( vec3( floor( row ) * 3.7, q.x * 13.0 - q.y * 7.5, 1.0 ) );
	return h + uChisel * 0.011 * smoothstep( 0.2, 0.75, len ) * ( 0.5 - abs( fract( row ) - 0.5 ) );
}\n` + sh.fragmentShader
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n${FORM("1.05")}
	// le dessin : la face sur le devant (canal R), le profil sur les côtés (canal B), et un quadrillage de sculpteur ; il descend du haut vers le bas
	sFront = step( 0.6, vNo.z ); sSide = step( 0.6, abs( vNo.x ) );
	float sInk = sFront * texture2D( uCarve, vec2( vObj.x + 0.5, 1.0 - vObj.y ) ).r * ( 1.0 - uChisel ) + sSide * texture2D( uCarve, vec2( 0.5 - vObj.z, 1.0 - vObj.y ) ).b;
	vec2 sQ = vec2( sFront > 0.5 ? vObj.x : vObj.z, vObj.y ) * 10.0;
	vec2 sL = abs( fract( sQ - 0.5 ) - 0.5 ) / fwidth( sQ );
	float sGrid = ( 1.0 - min( min( sL.x, sL.y ), 1.0 ) ) * max( sFront * ( 1.0 - uChisel ), sSide ) * 0.34;
	float sGone = vObj.y - 1.12 + uDraw * 1.25 + 0.05 * bNoise( vObj * 24.0 ); // > 0 : déjà tracé
	float sDraw = max( sInk, sGrid ) * smoothstep( 0.0, 0.03, sGone );
	float sTip = ( 1.0 - smoothstep( 0.0, 0.09, sGone ) ) * step( 0.0, sGone );`)
      .replace("#include <color_fragment>", `#include <color_fragment>
	float sVein = bVein( vObj );
	diffuseColor.rgb *= ( 0.9 + 0.14 * bNoise( vObj * 60.0 ) ) * ( 1.0 - 0.26 * sVein ) * ( 1.0 - 0.9 * sDraw );`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n\tnormal = ${RELIEF("stone")};`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += uGlow * ( sDraw * ( 0.8 + 3.0 * sTip ) + bEdge * 5.0 );");
  };
  const geo = raw.clone().scale(1, 1, 1.22); // le drapé est plus profond que l'ancien buste
  const block = new THREE.Mesh(geo, mat);

  const cg = new THREE.OctahedronGeometry(1, 0), cp = cg.getAttribute("position");
  for (let i = 0; i < cp.count; i++) { // irrégulier, mais identique pour les sommets confondus : l'éclat reste fermé
    const k = 1 + 0.4 * Math.sin(cp.getX(i) * 12.9 + cp.getY(i) * 78.2 + cp.getZ(i) * 37.7);
    cp.setXYZ(i, cp.getX(i) * k, cp.getY(i) * k, cp.getZ(i) * k);
  }
  const cm = new THREE.MeshStandardMaterial({ color: "#d3cabc", roughness: 0.85, flatShading: true, emissive: "#2c241a" });
  const list = chips(N_CHIPS[tier], surface), inst = new THREE.InstancedMesh(cg, cm, list.length);
  inst.frustumCulled = false; // les éclats bougent sans recalcul de la sphère englobante
  const shadows = tier !== "low";
  block.receiveShadow = inst.castShadow = inst.receiveShadow = shadows;
  const group = new THREE.Group();
  group.add(block, inst); group.visible = false;

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), K = new THREE.Vector3();
  let last = NaN;
  return {
    group,
    /** p : avancement dans la méthode ; solid : le bloc prend forme (0 → 1) */
    update(p: number, solid: number) {
      const cut = cutAt(p), depth = (cut + HALF) / (2 * HALF);
      block.visible = depth > 0.01 && solid > 0.001;
      block.castShadow = shadows && solid > 0.5;
      block.scale.z = Math.max(depth, 0.01); block.position.z = HALF * (block.scale.z - 1); // le dos ne bouge pas
      u.uSolid.value = solid; u.uDepth.value = block.scale.z;
      u.uDraw.value = seg(p, 2.1, 2.78); u.uChisel.value = seg(p, FROM, FROM + 0.06); u.uStroke.value = Math.round(((HALF - cut) / RUN) * STROKES);
      if (p === last) return;
      last = p;
      const gone = 1 - smooth(seg(p, 4.5, 4.64));
      inst.visible = p > FROM && gone > 0;
      if (!inst.visible) return;
      list.forEach((c, i) => {
        const tau = (p - c.t) * 3, t = Math.min(Math.max(tau, 0), c.land);
        P.copy(c.p).addScaledVector(c.v, t); P.y = Math.max(P.y - 0.5 * G * t * t, 0.004);
        inst.setMatrixAt(i, M.compose(P, Q.setFromAxisAngle(c.axis, c.w * t), K.copy(c.s).multiplyScalar(tau > 0 ? gone : 0)));
      });
      inst.instanceMatrix.needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); cg.dispose(); cm.dispose(); inst.dispose(); },
  };
}
export type Carve = ReturnType<typeof makeCarve>;
