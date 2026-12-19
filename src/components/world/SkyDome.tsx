import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/** Direction du soleil (vers la lumière) : celle de la lumière clé du rig, posée en (6, 10, 8) × échelle autour de la cible. */
export const SUN_DIR = new THREE.Vector3(6, 10, 8).normalize();

export interface SkyUniforms {
  uZenith: THREE.IUniform<THREE.Color>; uHorizon: THREE.IUniform<THREE.Color>; uGround: THREE.IUniform<THREE.Color>;
  uSun: THREE.IUniform<THREE.Color>; uSunDir: THREE.IUniform<THREE.Vector3>; uDisk: THREE.IUniform<number>; uTime: THREE.IUniform<number>;
}

/** horizon = couleur du brouillard (raccord sans couture) ; disk = 0 pour le ciel des reflets (la lumière clé fait déjà le reflet du soleil). */
export function skyUniforms(zenith: string, horizon: string, ground: string, sun: string, disk = 1): SkyUniforms {
  return {
    uZenith: { value: new THREE.Color(zenith) }, uHorizon: { value: new THREE.Color(horizon) }, uGround: { value: new THREE.Color(ground) },
    uSun: { value: new THREE.Color(sun) }, uSunDir: { value: SUN_DIR.clone() }, uDisk: { value: disk }, uTime: { value: 0 },
  };
}

const vertexShader = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  // rotation de la vue seulement : le ciel reste centré sur la caméra, au plan lointain (z = w)
  vec4 p = projectionMatrix * vec4( ( viewMatrix * vec4( position, 0.0 ) ).xyz, 1.0 );
  gl_Position = p.xyww;
}`;

const fragmentShader = /* glsl */ `
uniform vec3 uZenith, uHorizon, uGround, uSun, uSunDir;
uniform float uDisk, uTime;
varying vec3 vDir;

float hash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float noise( vec2 p ) {
  vec2 i = floor( p ), f = fract( p ), u = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( hash( i ), hash( i + vec2( 1.0, 0.0 ) ), u.x ), mix( hash( i + vec2( 0.0, 1.0 ) ), hash( i + vec2( 1.0, 1.0 ) ), u.x ), u.y );
}
float fbm( vec2 p ) {
  float v = 0.0, a = 0.5;
  for ( int i = 0; i < 5; i++ ) { v += a * noise( p ); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}

void main() {
  vec3 d = normalize( vDir );
  float h = d.y;
  float mu = max( dot( d, uSunDir ), 0.0 );

  // dégradé horizon → zénith, halo de diffusion et disque du soleil
  vec3 sky = mix( uHorizon, uZenith, pow( clamp( h, 0.0, 1.0 ), 0.5 ) );
  sky += uSun * ( 0.16 * pow( mu, 6.0 ) + 0.4 * pow( mu, 48.0 ) );
  sky += uSun * uDisk * 8.0 * smoothstep( 0.99965, 0.9999, mu );

  // nuages : couche plane projetée (d.xz / d.y) qui dérive lentement, effacée près de l'horizon
  vec2 uv = d.xz / max( h, 0.06 ) * 0.55 + uTime * vec2( 0.006, 0.002 );
  float c = smoothstep( 0.52, 0.8, fbm( uv * 1.6 ) ) * smoothstep( 0.03, 0.3, h );
  vec3 cloud = mix( uHorizon, vec3( 1.0 ), 0.65 ) * ( 0.84 + 0.28 * mu );
  sky = mix( sky, cloud, c * 0.8 );

  // sous l'horizon : le sol lointain, qui part de la couleur du brouillard
  vec3 ground = mix( uHorizon, uGround, smoothstep( 0.0, 0.2, - h ) );
  gl_FragColor = vec4( mix( ground, sky, step( 0.0, h ) ), 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/**
 * Ciel procédural : dégradé zénith → horizon, halo et disque du soleil, couche de nuages fbm qui dérive.
 * Toujours centré sur la caméra et dessiné après les opaques au plan lointain : le test de profondeur élimine
 * ce que le décor recouvre, le shader ne tourne que sur le ciel visible.
 * main : le ciel du rendu, masqué quand la scène passe en maquette (overrideMaterial) ; sinon, le ciel figé des reflets.
 */
export default function SkyDome({ u, main = false }: { u: SkyUniforms; main?: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  const [geometry, material] = useMemo(() => [
    new THREE.SphereGeometry(1, 48, 24),
    new THREE.ShaderMaterial({ uniforms: u as unknown as Record<string, THREE.IUniform>, vertexShader, fragmentShader, side: THREE.BackSide, depthWrite: false }),
  ] as const, [u]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  useFrame((s) => { if (main && mesh.current) mesh.current.visible = !s.scene.overrideMaterial; });
  return <mesh ref={mesh} geometry={geometry} material={material} renderOrder={1000} frustumCulled={false} />;
}
