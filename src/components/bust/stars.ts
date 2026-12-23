import * as THREE from "three";

/** La constellation d'Hercule, telle qu'au ciel : ascension droite (h), déclinaison (°), magnitude (catalogue J2000). Les quatre premières forment la Clé de voûte. */
const HER: [string, number, number, number][] = [
  ["π", 17.2508, 36.81, 3.15], ["η", 16.7149, 38.92, 3.48], ["ζ", 16.6881, 31.6, 2.81], ["ε", 17.0048, 30.93, 3.92],
  ["δ", 17.2505, 24.84, 3.12], ["λ", 17.5123, 26.11, 4.41], ["μ", 17.7743, 27.72, 3.42], ["ξ", 17.9627, 29.25, 3.7], ["ο", 18.1257, 28.76, 3.83],
  ["β", 16.5037, 21.49, 2.78], ["γ", 16.3653, 19.15, 3.74], ["α", 17.2441, 14.39, 3.06], ["σ", 16.5684, 42.44, 4.2], ["τ", 16.329, 46.31, 3.91], ["φ", 16.1462, 44.93, 4.23],
  ["ρ", 17.3947, 37.15, 4.15], ["θ", 17.9376, 37.25, 3.86], ["ι", 17.6577, 46.01, 3.82],
];
const LINKS = "π-η η-ζ ζ-ε ε-π ε-δ δ-λ λ-μ μ-ξ ξ-ο ζ-β β-γ δ-α η-σ σ-τ τ-φ π-ρ ρ-θ θ-ι".split(" ").map((l) => l.split("-"));
/** Position sur la carte : le nord en haut, l'est à gauche, comme quand on lève les yeux. */
const at = (n: string): [number, number] => { const s = HER.find((h) => h[0] === n)!; return [-(s[1] - 17.1) * 15 * Math.cos((s[2] * Math.PI) / 180), s[2] - 30.5]; };
console.assert(LINKS.flat().every((n) => HER.some((h) => h[0] === n)), "stars : chaque trait relie deux étoiles connues");

/** Elle se trace étoile après étoile, puis la Clé de voûte s'illumine. */
export function makeStars() {
  const group = new THREE.Group(), K = 0.235, u = { uDraw: { value: 0 }, uTime: { value: 0 }, uScale: { value: 1000 } };
  const lp: number[] = [], lt: number[] = [], lk: number[] = [];
  LINKS.forEach(([a, b], i) => { const A = at(a), B = at(b); lp.push(A[0] * K, A[1] * K, 0, B[0] * K, B[1] * K, 0); lt.push(i / LINKS.length, (i + 1) / LINKS.length); lk.push(i < 4 ? 1 : 0, i < 4 ? 1 : 0); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute("aT", new THREE.Float32BufferAttribute(lt, 1)); lg.setAttribute("aKey", new THREE.Float32BufferAttribute(lk, 1));
  const add = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending } as const;
  const lm = new THREE.ShaderMaterial({ ...add, uniforms: u,
    vertexShader: "attribute float aT, aKey; varying float vT, vK; void main() { vT = aT; vK = aKey; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }",
    fragmentShader: "uniform float uDraw; varying float vT, vK; void main() { float a = step( vT, uDraw * 1.02 ) * smoothstep( 0.0, 0.02, uDraw ); if ( a < 0.01 ) discard; vec3 c = mix( vec3( 0.42, 0.52, 0.85 ), vec3( 1.5, 0.95, 0.38 ), vK * smoothstep( 0.8, 1.0, uDraw ) ); gl_FragColor = vec4( c * 0.75, a ); }" });
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(HER.flatMap((h) => [...at(h[0]).map((v) => v * K), 0]), 3)); pg.setAttribute("aM", new THREE.Float32BufferAttribute(HER.map((h, i) => (4.9 - h[3]) * (i < 4 ? 1.25 : 1)), 1));
  const pm = new THREE.ShaderMaterial({ ...add, uniforms: u,
    vertexShader: "attribute float aM; uniform float uScale, uDraw, uTime; varying float vA; void main() { vec4 v = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * v; vA = smoothstep( 0.0, 0.3, uDraw ) * ( 0.85 + 0.15 * sin( uTime * 2.0 + position.x * 9.0 ) ); gl_PointSize = ( 0.16 + 0.17 * aM ) * uScale / - v.z; }",
    fragmentShader: "varying float vA; void main() { vec2 c = gl_PointCoord - 0.5; float d = length( c ); float a = pow( max( 0.0, 1.0 - d * 2.0 ), 3.5 ) * 1.6 + smoothstep( 0.075, 0.05, d ) * 2.0; gl_FragColor = vec4( vec3( 1.0, 0.94, 0.80 ) * a * vA, a * vA ); }" });
  group.add(new THREE.LineSegments(lg, lm), new THREE.Points(pg, pm));
  group.children.forEach((c) => { c.frustumCulled = false; c.renderOrder = -5; });
  return {
    group,
    update(draw: number, time: number, scale: number) { group.visible = draw > 0.001; u.uDraw.value = draw; u.uTime.value = time; u.uScale.value = scale; },
    dispose() { lg.dispose(); lm.dispose(); pg.dispose(); pm.dispose(); },
  };
}
export type Stars = ReturnType<typeof makeStars>;
