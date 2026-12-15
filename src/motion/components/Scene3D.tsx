import { useEffect, useRef } from "react";
import { PALETTE } from "../tokens";
import { isLowPower, onReducedChange, prefersReduced } from "../useReducedMotion";

/**
 * Scène Three.js légère : icosaèdre orange éclairé + arêtes + anneau, parallaxe au pointeur.
 * - three est chargé à la demande (aucun coût sur le premier rendu)
 * - rendu en pause hors écran / onglet masqué ; une seule image fixe si mouvement réduit
 * - toutes les ressources GPU sont libérées au démontage
 * Personnalisation : PALETTE (tokens.ts), `speed` (rotation), formes ci-dessous.
 */
export default function Scene3D({ speed = 0.25 }: { speed?: number }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current; if (!el) return;
    let dispose = () => {}; let dead = false;

    import("three").then((THREE) => {
      if (dead) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try { renderer = new THREE.WebGLRenderer({ antialias: !isLowPower(), alpha: true, powerPreference: "low-power" }); }
      catch { return; } // WebGL indisponible : le fond dégradé du parent reste
      renderer.setPixelRatio(Math.min(devicePixelRatio, isLowPower() ? 1.25 : 1.75));
      renderer.setClearColor(0x000000, 0);
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50); camera.position.set(0, 0, 5.2);

      const group = new THREE.Group(); scene.add(group);
      const geo = new THREE.IcosahedronGeometry(1.25, 1);
      const mat = new THREE.MeshStandardMaterial({ color: PALETTE.orange, roughness: 0.38, metalness: 0.1, flatShading: true });
      group.add(new THREE.Mesh(geo, mat));
      const edgeGeo = new THREE.EdgesGeometry(geo);
      const edgeMat = new THREE.LineBasicMaterial({ color: PALETTE.ink, transparent: true, opacity: 0.55 });
      group.add(new THREE.LineSegments(edgeGeo, edgeMat));
      const ringGeo = new THREE.TorusGeometry(1.95, 0.018, 8, 120);
      const ringMat = new THREE.MeshBasicMaterial({ color: PALETTE.accent });
      const ring = new THREE.Mesh(ringGeo, ringMat); ring.rotation.x = 1.15; group.add(ring);

      scene.add(new THREE.AmbientLight(0xfff1e2, 0.7));
      const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 4, 5); scene.add(key);
      const rim = new THREE.DirectionalLight(0xff4d1f, 1.4); rim.position.set(-4, -2, -3); scene.add(rim);

      const size = () => {
        const { clientWidth: w, clientHeight: h } = el; if (!w || !h) return;
        renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(size); ro.observe(el); size();

      let px = 0, py = 0, rx = 0, ry = 0, raf = 0, visible = true, last = performance.now();
      const onMove = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        px = ((e.clientX - r.left) / r.width - 0.5) * 2; py = ((e.clientY - r.top) / r.height - 0.5) * 2;
      };
      const frame = (t: number) => {
        raf = 0;
        const dt = Math.min((t - last) / 1000, 0.05); last = t;
        rx += (py * 0.5 - rx) * 0.06; ry += (px * 0.7 - ry) * 0.06;
        group.rotation.x = rx + t * 0.0001 * speed * 2; group.rotation.y = ry + t * 0.0002 * speed * 2;
        ring.rotation.z += dt * 0.3;
        renderer.render(scene, camera);
        schedule();
      };
      const running = () => visible && !document.hidden && !prefersReduced();
      const schedule = () => { if (!raf && running()) raf = requestAnimationFrame(frame); };
      const still = () => { group.rotation.set(0.35, 0.6, 0); renderer.render(scene, camera); };

      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); }, { threshold: 0.05 });
      io.observe(el);
      const onVis = () => schedule();
      document.addEventListener("visibilitychange", onVis);
      if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", onMove, { passive: true });
      const offReduced = onReducedChange((r) => { if (r) { cancelAnimationFrame(raf); raf = 0; still(); } else schedule(); });

      if (prefersReduced()) still(); else schedule();

      dispose = () => {
        cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); offReduced();
        document.removeEventListener("visibilitychange", onVis); removeEventListener("pointermove", onMove);
        geo.dispose(); mat.dispose(); edgeGeo.dispose(); edgeMat.dispose(); ringGeo.dispose(); ringMat.dispose();
        renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
      };
    });

    return () => { dead = true; dispose(); };
  }, [speed]);

  return <div ref={host} className="s3d" role="img" aria-label="Solide 3D interactif décoratif" />;
}
