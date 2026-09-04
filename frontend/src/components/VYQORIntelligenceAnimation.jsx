import React, { useEffect, useRef } from 'react';

export default function VYQORIntelligenceAnimation({ heroRef, className = '', style = {} }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  // Animation & RAF state held in refs (zero React re-renders during 60 FPS animation loop)
  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);
  const rafIdRef = useRef(null);
  const isVisibleRef = useRef(true);
  const isReducedMotionRef = useRef(false);

  // Fixed pre-allocated node & geometry dataset (generated once to avoid GC pauses)
  const nodesRef = useRef([]);

  useEffect(() => {
    // Check prefers-reduced-motion
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      isReducedMotionRef.current = true;
    }

    // Pre-allocate 60 deterministic data nodes with fixed relative coordinates (0..1)
    const nodes = [];
    const NUM_NODES = 54;
    for (let i = 0; i < NUM_NODES; i++) {
      const colIndex = i % 6;
      const rowIndex = Math.floor(i / 6);
      
      // Phase 1 (Data): 6 columns in table grid
      const dataX = 0.18 + colIndex * 0.128;
      const dataY = 0.22 + rowIndex * 0.075;

      // Phase 2 (Analysis): Scatter & Distribution Bell Curve
      const angle = (i / NUM_NODES) * Math.PI * 2;
      const bellX = 0.15 + (i / NUM_NODES) * 0.7;
      const distY = 0.5 - 0.32 * Math.exp(-Math.pow((bellX - 0.5) / 0.18, 2));
      const scatterY = distY + (Math.sin(i * 3.7) * 0.08);

      // Phase 3 (Insight): 3 Converged Signal Streams
      const streamIdx = i % 3;
      const streamX = 0.2 + (i / NUM_NODES) * 0.6;
      const streamY = streamIdx === 0 ? 0.35 : streamIdx === 1 ? 0.50 : 0.65;

      // Phase 4 (Prediction): Regression Line & Forecast Points
      const predX = 0.15 + (i / NUM_NODES) * 0.7;
      const predY = 0.75 - predX * 0.5;

      // Phase 5 (Decision): Concentric Nexus Geometry
      const ringRadius = 0.12 + (i % 3) * 0.08;
      const decX = 0.5 + Math.cos(angle) * ringRadius;
      const decY = 0.5 + Math.sin(angle) * ringRadius;

      nodes.push({
        id: i,
        colIndex,
        rowIndex,
        dataX, dataY,
        bellX, scatterY,
        streamIdx, streamX, streamY,
        predX, predY,
        decX, decY,
        pulseOffset: Math.sin(i * 1.5),
        size: 2.5 + (i % 3) * 0.8
      });
    }
    nodesRef.current = nodes;

    // Helper math functions
    const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
    const smoothstep = (min, max, val) => {
      const x = Math.max(0, Math.min(1, (val - min) / (max - min)));
      return x * x * (3 - 2 * x);
    };

    // Main Draw Function
    const renderFrame = (progress) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const W = rect.width;
      const H = rect.height;

      // Clear Canvas
      ctx.clearRect(0, 0, W, H);

      // Effective animation progress (0.0 to 1.0)
      const p = Math.max(0, Math.min(1, progress));

      // Phase Progress Weights
      // Phase 1 DATA: 0.00 -> 0.25
      const p1Weight = 1.0 - smoothstep(0.18, 0.32, p);
      // Phase 2 ANALYSIS: 0.25 -> 0.45
      const p2Weight = smoothstep(0.20, 0.35, p) * (1.0 - smoothstep(0.42, 0.52, p));
      // Phase 3 INSIGHT: 0.45 -> 0.65
      const p3Weight = smoothstep(0.42, 0.55, p) * (1.0 - smoothstep(0.62, 0.72, p));
      // Phase 4 PREDICTION: 0.65 -> 0.85
      const p4Weight = smoothstep(0.62, 0.75, p) * (1.0 - smoothstep(0.82, 0.92, p));
      // Phase 5 DECISION: 0.85 -> 1.00
      const p5Weight = smoothstep(0.82, 0.95, p);

      // --- 1. BACKGROUND GRID & AXES ---
      ctx.lineWidth = 1;

      // Subtle Background Grid Lines
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.03 + p1Weight * 0.03})`;
      const gridCols = 8;
      const gridRows = 6;
      for (let c = 1; c < gridCols; c++) {
        const gx = (W / gridCols) * c;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let r = 1; r < gridRows; r++) {
        const gy = (H / gridRows) * r;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }

      // --- 2. PHASE 01: DATA TABLES & STRUCTURED COLUMNS ---
      if (p1Weight > 0.01) {
        ctx.fillStyle = `rgba(6, 182, 212, ${0.15 * p1Weight})`;
        for (let col = 0; col < 6; col++) {
          const colX = W * (0.18 + col * 0.128) - 25;
          const colY = H * 0.18;
          const colW = 50;
          const colH = H * 0.64;
          
          ctx.beginPath();
          ctx.roundRect(colX, colY, colW, colH, 4);
          ctx.fill();
          ctx.strokeStyle = `rgba(6, 182, 212, ${0.2 * p1Weight})`;
          ctx.stroke();
        }
      }

      // --- 3. PHASE 02: ANALYSIS - DISTRIBUTION BELL CURVE & CORRELATION MATRIX ---
      if (p2Weight > 0.01) {
        ctx.beginPath();
        ctx.strokeStyle = `rgba(6, 182, 212, ${0.4 * p2Weight})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        for (let x = 0.15; x <= 0.85; x += 0.01) {
          const px = W * x;
          const distY = 0.5 - 0.32 * Math.exp(-Math.pow((x - 0.5) / 0.18, 2));
          const py = H * distY;
          if (x === 0.15) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.setLineDash([]); // Reset line dash
      }

      // --- 4. PHASE 03: INSIGHT - CONVERGED SIGNAL STREAMS ---
      if (p3Weight > 0.01) {
        const streamYCoords = [0.35, 0.50, 0.65];
        const streamColors = [
          `rgba(6, 182, 212, ${0.6 * p3Weight})`,
          `rgba(16, 185, 129, ${0.6 * p3Weight})`,
          `rgba(244, 63, 94, ${0.5 * p3Weight})`
        ];

        streamYCoords.forEach((sy, sIdx) => {
          ctx.beginPath();
          ctx.strokeStyle = streamColors[sIdx];
          ctx.lineWidth = 2;
          ctx.moveTo(W * 0.15, H * sy);
          ctx.bezierCurveTo(W * 0.35, H * sy, W * 0.65, H * 0.5, W * 0.85, H * sy);
          ctx.stroke();
        });
      }

      // --- 5. PHASE 04: PREDICTION - REGRESSION LINE & FORECAST REGION ---
      if (p4Weight > 0.01) {
        const startX = W * 0.15;
        const startY = H * 0.68;
        const splitX = W * 0.55;
        const splitY = H * 0.45;
        const endX = W * 0.88;
        const endYUpper = H * 0.22;
        const endYLower = H * 0.42;

        // Shaded Forecast Confidence Band Region
        ctx.beginPath();
        ctx.fillStyle = `rgba(16, 185, 129, ${0.08 * p4Weight})`;
        ctx.moveTo(splitX, splitY);
        ctx.lineTo(endX, endYUpper);
        ctx.lineTo(endX, endYLower);
        ctx.closePath();
        ctx.fill();

        // Shaded Upper / Lower Boundary Lines
        ctx.beginPath();
        ctx.strokeStyle = `rgba(16, 185, 129, ${0.4 * p4Weight})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.moveTo(splitX, splitY);
        ctx.lineTo(endX, endYUpper);
        ctx.moveTo(splitX, splitY);
        ctx.lineTo(endX, endYLower);
        ctx.stroke();
        ctx.setLineDash([]);

        // Main OLS Regression Trend Trajectory Line
        ctx.beginPath();
        ctx.strokeStyle = `rgba(16, 185, 129, ${0.85 * p4Weight})`;
        ctx.lineWidth = 3;
        ctx.moveTo(startX, startY);
        ctx.lineTo(splitX, splitY);
        ctx.lineTo(endX, (endYUpper + endYLower) / 2);
        ctx.stroke();
      }

      // --- 6. PHASE 05: DECISION NEXUS GEOMETRY ---
      if (p5Weight > 0.01) {
        const cx = W * 0.5;
        const cy = H * 0.5;

        // Outer Luminous Pulse Ring
        ctx.beginPath();
        ctx.arc(cx, cy, 140 * p5Weight, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(6, 182, 212, ${0.25 * p5Weight})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Middle Ring
        ctx.beginPath();
        ctx.arc(cx, cy, 90 * p5Weight, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(37, 99, 235, ${0.4 * p5Weight})`;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Core Ring
        ctx.beginPath();
        ctx.arc(cx, cy, 45 * p5Weight, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(6, 182, 212, ${0.12 * p5Weight})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(6, 182, 212, ${0.8 * p5Weight})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Central Core Symbol
        ctx.beginPath();
        ctx.arc(cx, cy, 12 * p5Weight, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        // 4 Cardinal Decision Nodes & Connectors
        const cardinalAngles = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
        cardinalAngles.forEach((ang) => {
          const nx = cx + Math.cos(ang) * 90 * p5Weight;
          const ny = cy + Math.sin(ang) * 90 * p5Weight;

          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(nx, ny);
          ctx.strokeStyle = `rgba(6, 182, 212, ${0.35 * p5Weight})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(nx, ny, 6, 0, Math.PI * 2);
          ctx.fillStyle = 'var(--accent-cyan)';
          ctx.fill();
        });
      }

      // --- 7. DYNAMIC NODES INTERPOLATION & RENDERING ---
      nodesRef.current.forEach((node) => {
        // Calculate Interpolated Node Coordinates across 5 phases
        let nx = node.dataX;
        let ny = node.dataY;

        if (p <= 0.25) {
          // Phase 1 DATA
          nx = node.dataX;
          ny = node.dataY;
        } else if (p <= 0.45) {
          // Transition 1 -> 2 (Data to Analysis)
          const t = (p - 0.25) / 0.20;
          nx = lerp(node.dataX, node.bellX, t);
          ny = lerp(node.dataY, node.scatterY, t);
        } else if (p <= 0.65) {
          // Transition 2 -> 3 (Analysis to Insight)
          const t = (p - 0.45) / 0.20;
          nx = lerp(node.bellX, node.streamX, t);
          ny = lerp(node.scatterY, node.streamY, t);
        } else if (p <= 0.85) {
          // Transition 3 -> 4 (Insight to Prediction)
          const t = (p - 0.65) / 0.20;
          nx = lerp(node.streamX, node.predX, t);
          ny = lerp(node.streamY, node.predY, t);
        } else {
          // Transition 4 -> 5 (Prediction to Decision)
          const t = (p - 0.85) / 0.15;
          nx = lerp(node.predX, node.decX, t);
          ny = lerp(node.predY, node.decY, t);
        }

        const screenX = W * nx;
        const screenY = H * ny;

        // Dynamic Node Color based on active phase & stream
        let nodeColor = `rgba(6, 182, 212, 0.8)`;
        if (p > 0.65 && p <= 0.85) nodeColor = `rgba(16, 185, 129, 0.9)`;
        else if (p > 0.85) nodeColor = `rgba(255, 255, 255, 0.95)`;

        ctx.beginPath();
        ctx.arc(screenX, screenY, node.size, 0, Math.PI * 2);
        ctx.fillStyle = nodeColor;
        ctx.fill();

        // Node Glow Halo
        ctx.beginPath();
        ctx.arc(screenX, screenY, node.size * 2.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(6, 182, 212, 0.15)`;
        ctx.fill();
      });

      // --- 8. CONCEPTUAL PHASE INDICATOR BADGE ---
      let phaseLabel = '01 // RAW DATA INGESTION';
      let phaseColor = 'var(--accent-cyan)';

      if (p > 0.85) {
        phaseLabel = '05 // EMPIRICAL DECISION SUPPORT';
        phaseColor = '#FFFFFF';
      } else if (p > 0.65) {
        phaseLabel = '04 // REGRESSION & FORECAST TRAJECTORY';
        phaseColor = 'var(--accent-emerald)';
      } else if (p > 0.45) {
        phaseLabel = '03 // DECISION SIGNAL SYNTHESIS';
        phaseColor = 'var(--accent-cyan)';
      } else if (p > 0.25) {
        phaseLabel = '02 // CORRELATION & DESCRIPTIVE MATRIX';
        phaseColor = 'var(--accent-violet)';
      }

      // Draw Top-Left Phase Badge
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = phaseColor;
      ctx.fillText(phaseLabel, 28, 36);

      ctx.restore();
    };

    // Calculate normalized scroll progress through hero section
    const calculateProgress = () => {
      if (isReducedMotionRef.current) return;

      const targetSection = heroRef?.current || containerRef.current;
      if (!targetSection) return;

      const rect = targetSection.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const scrollableRange = rect.height - viewportHeight;
      if (scrollableRange <= 0) return;

      const currentScroll = -rect.top;
      const rawProgress = Math.max(0, Math.min(1, currentScroll / scrollableRange));

      // Map 0..1 hero scroll to 0..1 procedural animation progress:
      // 0..0.20 => progress = 0 (during initial hero message)
      // 0.20..0.32 => progress = 0..0.15 (during text fade transition)
      // 0.32..1.00 => progress = 0.15..1.00 (cinematic procedural transformation)
      let mapped = 0;
      if (rawProgress > 0.20) {
        mapped = (rawProgress - 0.20) / (1.0 - 0.20);
      }
      targetProgressRef.current = mapped;
    };

    // RAF Loop for inertial smooth interpolation (60 FPS)
    const tick = () => {
      if (isVisibleRef.current) {
        if (isReducedMotionRef.current) {
          renderFrame(1.0); // Static final state for reduced-motion
        } else {
          const diff = targetProgressRef.current - currentProgressRef.current;
          if (Math.abs(diff) > 0.0005) {
            currentProgressRef.current += diff * 0.12; // Smooth lerp factor
            renderFrame(currentProgressRef.current);
          } else if (currentProgressRef.current !== targetProgressRef.current) {
            currentProgressRef.current = targetProgressRef.current;
            renderFrame(targetProgressRef.current);
          }
        }
      }
      rafIdRef.current = requestAnimationFrame(tick);
    };

    // Event Listeners
    const onScroll = () => {
      calculateProgress();
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const onResize = () => {
      calculateProgress();
      renderFrame(currentProgressRef.current);
    };
    window.addEventListener('resize', onResize);

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        isVisibleRef.current = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    // Initial Trigger
    calculateProgress();
    renderFrame(currentProgressRef.current);
    rafIdRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      observer.disconnect();
    };
  }, [heroRef]);

  return (
    <div
      ref={containerRef}
      className={`vyqor-procedural-animation-container ${className}`}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: 'transparent',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid rgba(255, 255, 255, 0.06)',
        boxShadow: '0 20px 80px rgba(0, 0, 0, 0.8), 0 0 40px rgba(6, 182, 212, 0.08)',
        ...style
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          display: 'block'
        }}
      />
    </div>
  );
}
