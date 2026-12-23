import * as THREE from "three";
import { marble } from "./matter";
import { reliefMaterial } from "./relief";
import { HOLD } from "./acts";
import { seg, smooth } from "./kit";

export const COLONNE = "/models/colonne.webp";
/** La spirale : quatre cases par tour, une hauteur de case gagnée à chaque tour ; la scène d'un livre fait toujours face quand on s'y arrête. */
const PITCH = 0.82, PER = 4, R = (PITCH * PER) / (2 * Math.PI), SCENES = 6, LOW = -1.6, TOP = PITCH * (SCENES + 0.42);
/** Hauteur gagnée pendant le parcours (p : 0 à 7, une unité par étape) : un tour par livre, puis le sommet, où la statue attend. */
export const climbAt = (p: number) => { const k = Math.min(Math.floor(p), SCENES), t = smooth(seg(p - k, HOLD, 1)); return k + (k < SCENES ? t : 0); };
console.assert(climbAt(0) === 0 && climbAt(1) === 1 && climbAt(2.3) === 2 && climbAt(7) === SCENES, "column : un tour par étape");

/**
 * Le CV : une colonne comme celle de Trajan. Le relief se grave à mesure qu'on lit (uCarved : place du ciseau le long de la bande) ;
 * à chaque étape la colonne fait un tour et la caméra monte d'une spire. Au sommet, la statue d'or.
 */
export function makeColumn(atlas: THREE.Texture, shadows: boolean) {
  const own = { uCarved: { value: 0 }, uBase: { value: 0 } };
  const { m, u } = reliefMaterial(atlas, own, PITCH, `
	float rTh = atan( vL.x, vL.z ), rVv = ( vL.y - ${(PITCH * 0.08).toFixed(4)} ) / ${PITCH.toFixed(3)} - rTh / 6.2831853, rRow = floor( rVv ), rBand = ${PER.toFixed(1)} * ( rRow + rTh / 6.2831853 ) + 0.5, rI = floor( rBand );
	rQ = vec2( fract( rBand ), 1.0 - fract( rVv ) );
	float rScene = mod( rI, ${PER.toFixed(1)} );
	rN = rScene < 0.5 ? clamp( rRow, 0.0, 5.0 ) : ( mod( rScene, 2.0 ) < 0.5 ? 7.0 : 6.0 );
	rQ.y = ( rQ.y - 0.5 ) / 0.92 + 0.5;
	float rRope = min( fract( rVv ), 1.0 - fract( rVv ) );
	rK = smoothstep( 0.05, - 0.05, rBand - uCarved + 0.12 * ( bNoise( vL * 26.0 ) - 0.5 ) ) * smoothstep( 0.02, 0.05, rRope ) * step( - 0.5, rRow ) * step( rRow, 5.5 );
	rF = 1.1 * smoothstep( 0.05, 0.0, abs( rBand - uCarved + 0.12 * ( bNoise( vL * 26.0 ) - 0.5 ) ) ) * step( - 0.5, rRow ) * step( rRow, 5.5 );`,
    `	diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.05, 0.16, 0.27 ), 0.42 * rK * smoothstep( 0.010, 0.0, rH ) * smoothstep( 0.34, 0.66, rW2 + 0.08 ) ); // restes de bleu dans les fonds
	diffuseColor.rgb *= 1.0 - 0.45 * smoothstep( 0.016, 0.004, abs( rRope - 0.022 ) ); // le filet qui borde la spirale`);
  const stone = marble("#ddd2c2", 0.55), group = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(R, R, TOP - LOW, 128, 1, true), m); shaft.geometry.translate(0, (TOP + LOW) / 2, 0);
  const lathe = (p: [number, number][], y: number) => { const o = new THREE.Mesh(new THREE.LatheGeometry(p.map(([r, h]) => new THREE.Vector2(r, h)), 96), stone); o.position.y = y; return o; };
  // chapiteau dorique romain : gorgerin, échine, tailloir
  const cap = lathe([[R, 0], [R + 0.02, 0.01], [R + 0.02, 0.035], [R, 0.045], [R, 0.09], [R + 0.02, 0.11], [R + 0.06, 0.15], [R + 0.08, 0.195], [R + 0.075, 0.225]], TOP);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(2 * R + 0.2, 0.12, 2 * R + 0.2), stone); slab.position.y = TOP + 0.285;
  const drum = lathe([[0.3, 0], [0.3, 0.02], [0.27, 0.035], [0.27, 0.1], [0.3, 0.12], [0.3, 0.14], [0, 0.14]], TOP + 0.35);
  for (const o of [shaft, cap, slab, drum]) { o.receiveShadow = shadows; o.castShadow = shadows && o !== shaft; group.add(o); }
  group.visible = false;
  return {
    group,
    /** hauteur où poser la statue (m, repère de la scène) */
    seat: 0,
    update(p: number, sun: THREE.Vector3) {
      const c = climbAt(p), k = Math.min(Math.floor(p), SCENES), q = p - k;
      group.rotation.y = -c * 2 * Math.PI; group.position.y = 0.29 - c * PITCH - smooth(seg(p, SCENES - 0.5, SCENES)) * 1.02; // à la dernière étape, la caméra passe le chapiteau
      this.seat = group.position.y + TOP + 0.49;
      own.uCarved.value = q < 0.36 ? PER * k - 0.1 + seg(q, 0, 0.36) * 1.25 : PER * k + 1.15 + seg(q, 0.36, 1) * (PER - 1.25);
      u.uLum.value.set(sun.x, sun.y, sun.z, 0);
    },
    dispose() { for (const o of [shaft, cap, slab, drum]) o.geometry.dispose(); m.dispose(); stone.dispose(); },
  };
}
export type Column = ReturnType<typeof makeColumn>;
