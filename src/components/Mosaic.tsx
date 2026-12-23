import { useEffect, useRef, type MutableRefObject, type PointerEvent } from "react";
import { prefersReduced } from "../motion";

const W = 1200, H = 800, REC = 10; // cave.bin : x, y (u16, dixièmes de pixel), angle, côté, r, v, b, hasard (u8), dans l'ordre de pose
const VERT = `#version 300 es
in vec2 c; in vec2 p; in vec2 g; in vec4 h; uniform float P, N; uniform vec3 K; out vec2 v, q; out vec4 t; out float a;
void main(){
  float z = h.w, k = clamp((P * 1.12 - float(gl_InstanceID) / N) * 9., 0., 1.); k = 1. - pow(1. - k, 3.);
  vec2 o = p / 10., d = o - K.xy; float w = exp(-pow((length(d) - K.z * 900.) / 46., 2.)) * (1. - K.z) * step(.001, K.z); // onde de choc
  float r = g.x * 1.5708 + (1. - k) * (z - .5) * 8. + w * (z - .5) * 5., s = g.y * 25.5 * (1. + (1. - k) * (1.6 + z) + w * .55);
  v = c; q = o + (1. - k) * ((o - vec2(600., 400.)) * .5 + vec2(z - .5, .4 - z) * 260.) + normalize(d + .01) * w * 14.;
  a = k; t = h; q += mat2(cos(r), sin(r), -sin(r), cos(r)) * c * s;
  gl_Position = vec4(q.x / 600. - 1., 1. - q.y / 400., 0., 1.);
}`;
const FRAG = `#version 300 es
precision highp float; in vec2 v, q; in vec4 t; in float a; uniform vec3 L; out vec4 o;
void main(){
  float e = .5 - max(abs(v.x), abs(v.y)), x = fract(t.w * 57.3) - .5, y = fract(t.w * 91.7) - .5;
  vec3 n = normalize(vec3(vec2(x, y) * .5 + v * smoothstep(.12, .0, e) * 1.4, 1.)), l = vec3(L.xy - q, 230.); float f = exp(-dot(l.xy, l.xy) / 90000.) * L.z; l = normalize(l);
  float s = pow(max(dot(reflect(-l, n), vec3(0., 0., 1.)), 0.), 22.) * f;
  vec3 b = t.rgb * (.86 + .3 * dot(n.xy, vec2(-.6, -.8)) + .16 * f) + vec3(1., .86, .6) * s * .4;
  float m = smoothstep(0., .07, e) * a; o = vec4(b * m, m);
}`;

/**
 * « CAVE BVG » : un sol de 6 700 tesselles qui se posent une à une selon at.current (0 → 1). Chaque pierre a sa propre pente : elle s'allume quand la lampe (le pointeur) passe.
 * Un clic frappe le sol, une onde le parcourt. Sans WebGL2 ou en mouvement réduit : l'image du même sol.
 */
export default function Mosaic({ at }: { at: MutableRefObject<{ p: number; draw: () => void }> }) {
  const cv = useRef<HTMLCanvasElement>(null), lamp = useRef([430, 230, 1]), hit = useRef([0, 0, 0]);

  useEffect(() => {
    const el = cv.current!;
    if (prefersReduced()) return;
    let raf = 0, dead = false;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); load(); } }, { rootMargin: "120%" });
    io.observe(el);

    async function load() {
      const res = await fetch("/rome/cave.bin").catch(() => null), gl = el.getContext("webgl2", { premultipliedAlpha: true, antialias: false }); // ici seulement : ouvrir un contexte à l'arrivée retardait toute la page
      if (dead || !gl || !res?.ok) return; // l'image reste
      const data = await res.arrayBuffer(), n = Math.floor(data.byteLength / REC), prog = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn("Mosaic :", gl.getProgramInfoLog(prog)); return; }
      gl.useProgram(prog);
      const attr = (name: string, size: number, type: number, norm: boolean, stride: number, off: number, div: number) => {
        const i = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, type, norm, stride, off); gl.vertexAttribDivisor(i, div);
      };
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW); attr("c", 2, gl.FLOAT, false, 0, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      attr("p", 2, gl.UNSIGNED_SHORT, false, REC, 0, 1); attr("g", 2, gl.UNSIGNED_BYTE, true, REC, 4, 1); attr("h", 4, gl.UNSIGNED_BYTE, true, REC, 6, 1);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const U = (k: string) => gl.getUniformLocation(prog, k), P = U("P"), L = U("L"), K = U("K");
      gl.uniform1f(U("N"), n);
      const paint = () => {
        raf = 0;
        const w = Math.round(el.clientWidth * Math.min(devicePixelRatio, 2)), h = Math.round((w * H) / W);
        if (el.width !== w) { el.width = w; el.height = h; }
        gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(P, at.current.p); gl.uniform3fv(L, lamp.current); gl.uniform3fv(K, hit.current);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
        if (hit.current[2] > 0) { hit.current[2] += 0.022; if (hit.current[2] >= 1) hit.current[2] = 0; at.current.draw(); }
      };
      at.current.draw = () => { if (!raf) raf = requestAnimationFrame(paint); };
      el.parentElement!.classList.add("on");
      at.current.draw();
    }
    const again = () => at.current.draw();
    addEventListener("resize", again);
    return () => { dead = true; io.disconnect(); cancelAnimationFrame(raf); removeEventListener("resize", again); at.current.draw = () => {}; };
  }, [at]);

  const place = (e: PointerEvent) => { const r = cv.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  return (
    <div className="mo-sol" role="img" aria-label="Mosaïque de sol à la romaine : un scarabée tenu en laisse, au-dessus des mots CAVE BVG, « attention au bug »"
      onPointerMove={(e) => { [lamp.current[0], lamp.current[1]] = place(e); at.current.draw(); }}
      onPointerDown={(e) => { const [x, y] = place(e); hit.current = [x, y, 0.02]; at.current.draw(); }}>
      <img src="/rome/cave.webp" alt="" width={1050} height={700} loading="lazy" decoding="async" />
      <canvas ref={cv} />
    </div>
  );
}
