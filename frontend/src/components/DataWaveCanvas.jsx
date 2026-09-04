import React, { useEffect, useRef } from 'react';

export default function DataWaveCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isReducedMotion = mediaQuery.matches;

    const resizeCanvas = () => {
      canvas.width = canvas.parentElement.offsetWidth || window.innerWidth;
      canvas.height = canvas.parentElement.offsetHeight || 600;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Particle data stream wave
    const particleCount = isReducedMotion ? 25 : 75;
    const particles = [];

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        speedX: (Math.random() * 0.4 + 0.1) * (isReducedMotion ? 0.1 : 1),
        size: Math.random() * 2 + 1,
        alpha: Math.random() * 0.6 + 0.2,
        amplitude: Math.random() * 20 + 5,
        frequency: Math.random() * 0.01 + 0.005,
        offset: Math.random() * Math.PI * 2
      });
    }

    let time = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      time += 0.015;

      // Draw subtle wave lines
      const waveCount = 3;
      const colors = [
        'rgba(139, 92, 246, 0.25)', // Violet
        'rgba(6, 182, 212, 0.25)',  // Cyan
        'rgba(37, 99, 235, 0.2)'   // Blue
      ];

      for (let w = 0; w < waveCount; w++) {
        ctx.beginPath();
        ctx.strokeStyle = colors[w];
        ctx.lineWidth = 1.5 + w * 0.5;

        for (let x = 0; x <= canvas.width; x += 15) {
          const y = canvas.height * 0.65 +
            Math.sin(x * 0.004 + time + w * 1.5) * 35 +
            Math.cos(x * 0.002 - time * 0.5) * 20;

          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      // Render data stream particles
      particles.forEach(p => {
        p.x += p.speedX;
        if (p.x > canvas.width) p.x = 0;

        const waveY = p.y + Math.sin(p.x * p.frequency + time + p.offset) * p.amplitude;

        ctx.beginPath();
        ctx.arc(p.x, waveY, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(6, 182, 212, ${p.alpha})`;
        ctx.fill();

        // Connect nearby particles with subtle data vector lines
        particles.forEach(other => {
          const dx = p.x - other.x;
          const dy = waveY - (other.y + Math.sin(other.x * other.frequency + time + other.offset) * other.amplitude);
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 60) {
            ctx.beginPath();
            ctx.moveTo(p.x, waveY);
            ctx.lineTo(other.x, other.y + Math.sin(other.x * other.frequency + time + other.offset) * other.amplitude);
            ctx.strokeStyle = `rgba(139, 92, 246, ${0.15 * (1 - dist / 60)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        });
      });

      if (!isReducedMotion) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0
      }}
    />
  );
}
