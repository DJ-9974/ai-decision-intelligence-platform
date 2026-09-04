import React, { useEffect, useRef, useState } from 'react';

const TOTAL_FRAMES = 300;

export default function VYQORFrameSequence({ heroRef, className = '', style = {} }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  // References for non-rendering state management
  const imagesRef = useRef(new Map()); // Loaded Image objects
  const targetFrameRef = useRef(1); // Target frame index (1..300) derived from scroll
  const currentFrameRef = useRef(1); // Interpolated active frame index (1..300)
  const rafIdRef = useRef(null);
  const isVisibleRef = useRef(true);
  const isReducedMotionRef = useRef(false);
  const loadingQueueRef = useRef(1); // Progressive preloader tracker

  const [initialFrameLoaded, setInitialFrameLoaded] = useState(false);

  // Programmatically generate frame paths: /VYQOR/ezgif-frame-001.jpg ... /VYQOR/ezgif-frame-300.jpg
  const getFramePath = (index) => {
    const padded = String(Math.min(TOTAL_FRAMES, Math.max(1, index))).padStart(3, '0');
    return `/VYQOR/ezgif-frame-${padded}.jpg`;
  };

  // Find nearest loaded frame if current target isn't fully decoded yet
  const getNearestLoadedImage = (targetIndex) => {
    if (imagesRef.current.has(targetIndex)) {
      const img = imagesRef.current.get(targetIndex);
      if (img.complete && img.naturalWidth > 0) return img;
    }

    // Search outwards for nearest loaded frame
    for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
      const lower = targetIndex - offset;
      if (lower >= 1 && imagesRef.current.has(lower)) {
        const img = imagesRef.current.get(lower);
        if (img.complete && img.naturalWidth > 0) return img;
      }
      const upper = targetIndex + offset;
      if (upper <= TOTAL_FRAMES && imagesRef.current.has(upper)) {
        const img = imagesRef.current.get(upper);
        if (img.complete && img.naturalWidth > 0) return img;
      }
    }

    return imagesRef.current.get(1) || null;
  };

  // Draw frame to canvas with aspect-ratio cover scaling & High-DPI devicePixelRatio handling
  const drawFrame = (frameIndex) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = getNearestLoadedImage(frameIndex);
    if (!img) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    // High-DPI canvas resolution scaling
    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const cw = rect.width;
    const ch = rect.height;
    const imgAspect = img.naturalWidth / img.naturalHeight;
    const canvasAspect = cw / ch;

    let drawW, drawH, drawX, drawY;

    if (canvasAspect > imgAspect) {
      drawW = cw;
      drawH = cw / imgAspect;
      drawX = 0;
      drawY = (ch - drawH) / 2;
    } else {
      drawH = ch;
      drawW = ch * imgAspect;
      drawX = (cw - drawW) / 2;
      drawY = 0;
    }

    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    ctx.restore();
  };

  // Progressive Preloading Queue
  const startProgressivePreload = () => {
    const BATCH_SIZE = 15;
    let activeLoads = 0;

    const loadNext = () => {
      while (activeLoads < BATCH_SIZE && loadingQueueRef.current <= TOTAL_FRAMES) {
        const frameIdx = loadingQueueRef.current;
        loadingQueueRef.current++;
        activeLoads++;

        const img = new Image();
        img.src = getFramePath(frameIdx);
        img.onload = () => {
          imagesRef.current.set(frameIdx, img);
          activeLoads--;
          loadNext();
        };
        img.onerror = () => {
          activeLoads--;
          loadNext();
        };
      }
    };

    loadNext();
  };

  // RAF Interpolation Loop: Smoothly moves currentFrame towards targetFrame with cinematic inertia
  const startRAFInterpolationLoop = () => {
    const tick = () => {
      if (isVisibleRef.current && !isReducedMotionRef.current) {
        const diff = targetFrameRef.current - currentFrameRef.current;

        if (Math.abs(diff) > 0.01) {
          // Smooth inertia interpolation factor (0.14)
          currentFrameRef.current += diff * 0.14;
          const displayFrame = Math.min(TOTAL_FRAMES, Math.max(1, Math.round(currentFrameRef.current)));
          drawFrame(displayFrame);
        } else if (Math.round(currentFrameRef.current) !== targetFrameRef.current) {
          currentFrameRef.current = targetFrameRef.current;
          drawFrame(targetFrameRef.current);
        }
      }
      rafIdRef.current = requestAnimationFrame(tick);
    };

    if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    rafIdRef.current = requestAnimationFrame(tick);
  };

  // Calculate normalized scroll progress through the hero section and map to targetFrame (1..300)
  const handleScrollProgress = () => {
    if (isReducedMotionRef.current) return;

    const targetSection = heroRef?.current || containerRef.current;
    if (!targetSection) return;

    const rect = targetSection.getBoundingClientRect();
    const viewportHeight = window.innerHeight;

    // Range over which sticky container scrolls: section height minus 100vh
    const scrollableRange = rect.height - viewportHeight;
    if (scrollableRange <= 0) return;

    // Scroll progress from top of section entering viewport to bottom
    const currentScroll = -rect.top;
    const progress = Math.max(0, Math.min(1, currentScroll / scrollableRange));

    // Sequential Frame Mapping:
    // 0..0.32 => frame 1 (during text display & fade out)
    // 0.32..1.0 => frame 001 -> 300 (cinematic animation phase)
    let calculatedTargetFrame = 1;
    if (progress > 0.32) {
      const animProgress = (progress - 0.32) / (1.0 - 0.32);
      calculatedTargetFrame = Math.min(TOTAL_FRAMES, Math.max(1, Math.round(1 + animProgress * (TOTAL_FRAMES - 1))));
    }
    targetFrameRef.current = calculatedTargetFrame;
  };

  useEffect(() => {
    // 1. Accessibility: Check prefers-reduced-motion
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      isReducedMotionRef.current = true;
    }

    // 2. Load Frame 001 immediately
    const firstImg = new Image();
    firstImg.src = getFramePath(1);
    firstImg.onload = () => {
      imagesRef.current.set(1, firstImg);
      setInitialFrameLoaded(true);
      drawFrame(1);

      if (isReducedMotionRef.current) {
        // Preload frame 300 for static reduced motion state
        const finalImg = new Image();
        finalImg.src = getFramePath(TOTAL_FRAMES);
        finalImg.onload = () => {
          imagesRef.current.set(TOTAL_FRAMES, finalImg);
          drawFrame(TOTAL_FRAMES);
        };
      } else {
        startProgressivePreload();
        startRAFInterpolationLoop();
        handleScrollProgress();
      }
    };

    // 3. Scroll Listener for target frame calculation
    const onScroll = () => {
      handleScrollProgress();
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    // 4. Viewport Intersection Observer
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

    // 5. Resize Listener
    const handleResize = () => {
      handleScrollProgress();
      drawFrame(Math.round(currentFrameRef.current));
    };
    window.addEventListener('resize', handleResize);

    return () => {
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', handleResize);
      observer.disconnect();
    };
  }, [heroRef]);

  return (
    <div
      ref={containerRef}
      className={`vyqor-frame-sequence-container ${className}`}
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
          display: 'block',
          objectFit: 'cover'
        }}
      />
    </div>
  );
}
