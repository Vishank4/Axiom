import { useEffect, useRef } from "react";

/**
 * Lightweight 60fps 3D wireframe icosahedron + horizon grid canvas
 * inspired by VIDAR's Three.js backdrop, tuned for AXIOM's void-black & vermilion aesthetic.
 */
export default function WireframeCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Icosahedron vertices & edges
    const t = (1 + Math.sqrt(5)) / 2;
    const rawVerts: [number, number, number][] = [
      [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
      [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
      [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
    ];
    const verts = rawVerts.map(([x, y, z]) => {
      const len = Math.hypot(x, y, z);
      return [x / len, y / len, z / len] as [number, number, number];
    });

    const faces = [
      [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
      [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
      [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
    ];

    const edgeSet = new Set<string>();
    const edges: [number, number][] = [];
    for (const [a, b, c] of faces) {
      for (const [u, v] of [[a, b], [b, c], [c, a]]) {
        const key = u < v ? `${u}-${v}` : `${v}-${u}`;
        if (!edgeSet.has(key)) {
          edgeSet.add(key);
          edges.push([u, v]);
        }
      }
    }

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let mouseX = 0;
    let mouseY = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let angle = 0;
    let rafId = 0;

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouse = (e: MouseEvent) => {
      targetMouseX = (e.clientX / width - 0.5) * 0.45;
      targetMouseY = (e.clientY / height - 0.5) * 0.45;
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouse, { passive: true });

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      mouseX += (targetMouseX - mouseX) * 0.05;
      mouseY += (targetMouseY - mouseY) * 0.05;
      if (!reducedMotion) {
        angle += 0.0028;
      }

      const rotY = angle + mouseX;
      const rotX = angle * 0.55 + mouseY;

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // Position wireframe on the right side on desktop, centered subtly on mobile
      const cx = width >= 1024 ? width * 0.72 : width * 0.5;
      const cy = height * 0.52;
      const scale = Math.min(width, height) * 0.34;
      const fov = 3.2;

      const projected = verts.map(([vx, vy, vz]) => {
        // Rotate Y
        const x1 = vx * cosY - vz * sinY;
        const z1 = vx * sinY + vz * cosY;
        // Rotate X
        const y2 = vy * cosX - z1 * sinX;
        const z2 = vy * sinX + z1 * cosX;

        const perspective = fov / (fov + z2);
        return {
          x: cx + x1 * scale * perspective,
          y: cy + y2 * scale * perspective,
          z: z2,
        };
      });

      // Subtle architectural perspective grid at bottom
      ctx.strokeStyle = "rgba(240, 240, 240, 0.04)";
      ctx.lineWidth = 1;
      const gridRows = 8;
      const horizonY = height * 0.68;
      for (let i = 0; i <= gridRows; i++) {
        const y = horizonY + Math.pow(i / gridRows, 1.8) * (height - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(width * 0.5 + i * 45, horizonY);
        ctx.lineTo(width * 0.5 + i * 240, height);
        ctx.stroke();
      }

      // Draw wireframe edges
      for (const [u, v] of edges) {
        const p1 = projected[u];
        const p2 = projected[v];
        const depth = (p1.z + p2.z) * 0.5;
        const alpha = Math.max(0.06, Math.min(0.28, 0.18 - depth * 0.08));

        ctx.strokeStyle = `rgba(240, 240, 240, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      // Draw subtle vermilion & white vertex reticles
      for (let i = 0; i < projected.length; i++) {
        const p = projected[i];
        const isAccent = i % 3 === 0;
        ctx.fillStyle = isAccent
          ? "rgba(255, 90, 31, 0.55)"
          : "rgba(240, 240, 240, 0.35)";
        ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouse);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0"
      aria-hidden="true"
    />
  );
}
