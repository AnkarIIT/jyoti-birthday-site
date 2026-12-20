import { useEffect, useRef } from "react";

/**
 * Canvas-based particle system for threshold celebrations.
 * Particles burst from a point and fade out with physics.
 */
function ParticleSystem({ active, x, y, color = "#ff6f9e", count = 12, reducedMotion }) {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const rafRef = useRef(null);

  // Initialize particles when triggered
  useEffect(() => {
    if (reducedMotion || !active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();

    // Create particles at the trigger point
    particlesRef.current = Array.from({ length: count }, () => ({
      x: x * rect.width,
      y: y * rect.height,
      vx: (Math.random() - 0.5) * 8,
      vy: (Math.random() - 0.5) * 8 - 2, // upward bias
      life: 1,
      decay: 0.015 + Math.random() * 0.01,
      size: 4 + Math.random() * 4,
      hue: Math.random() * 30 + 330, // pink range
    }));

    // Animation loop
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let alive = 0;
      for (const p of particlesRef.current) {
        if (p.life <= 0) continue;
        alive++;

        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.15; // gravity
        p.life -= p.decay;

        ctx.globalAlpha = p.life;
        ctx.fillStyle = `hsl(${p.hue}, 85%, 60%)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.1, p.size * p.life), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (alive > 0) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [active, x, y, color, count, reducedMotion]);

  // Resize handler
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="particle-canvas"
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 10 }}
    />
  );
}

export default ParticleSystem;