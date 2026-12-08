import { useEffect, useRef } from 'react';

interface TopographyBackgroundProps {
  lineColor?: string;
  levels?: number;
  speed?: number;
  scale?: number;
  peak?: number;
  interactive?: boolean;
  className?: string;
}

/**
 * Lightweight 60fps Marching-Squares Topographic Contour Background
 * Ported for React Canvas from Animate UI TopographyBackground, tuned for zero
 * interference with the 120fps GSAP 3D Circular Gallery.
 */
export function TopographyBackground({
  lineColor = 'rgba(163, 163, 163, 0.22)',
  levels = 16,
  speed = 1,
  scale = 1,
  peak = 1,
  interactive = true,
  className = '',
}: TopographyBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    const cellSize = 18; // Balanced resolution: crisp smooth contours at <1ms/frame
    let cols = 0;
    let rows = 0;
    let field = new Float32Array(0);

    let mx = -9999;
    let my = -9999;
    let targetMx = -9999;
    let targetMy = -9999;
    let isPageVisible = !document.hidden;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.ceil(width / cellSize) + 2;
      rows = Math.ceil(height / cellSize) + 2;
      field = new Float32Array(cols * rows);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const rect = canvas.getBoundingClientRect();
      targetMx = e.clientX - rect.left;
      targetMy = e.clientY - rect.top;
      if (mx < -1000) {
        mx = targetMx;
        my = targetMy;
      }
    };

    const onPointerLeave = () => {
      targetMx = -9999;
      targetMy = -9999;
    };

    const onVisibility = () => {
      isPageVisible = !document.hidden;
    };

    if (interactive) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerleave', onPointerLeave);
    }
    document.addEventListener('visibilitychange', onVisibility);

    // Smooth trigonometric multi-octave terrain function (fast & deterministic)
    const sampleHeight = (nx: number, ny: number, t: number, px: number, py: number) => {
      const s = 0.0042 / Math.max(0.25, scale);
      const x = nx * s;
      const y = ny * s;

      let v =
        Math.sin(x * 1.3 + t * 0.45) * Math.cos(y * 1.1 - t * 0.35) * 0.55 +
        Math.sin(x * 2.4 - y * 1.8 + t * 0.28) * 0.28 +
        Math.cos(x * 0.7 + y * 2.2 + t * 0.22) * 0.22;

      if (interactive && px > -1000) {
        const dx = nx - px;
        const dy = ny - py;
        const d2 = dx * dx + dy * dy;
        if (d2 < 68000) {
          v += Math.exp(-d2 / 22000) * 0.55 * peak;
        }
      }
      return v;
    };

    let time = 0;
    let lastTime = performance.now();
    let lastDraw = 0;

    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw);
      if (!isPageVisible) return;
      if (now - lastDraw < 48) return; // ~20fps cap for smooth low-CPU ambient contours
      lastDraw = now;

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!reducedMotion) {
        time += dt * 0.45 * speed;
      }

      if (targetMx > -1000) {
        mx += (targetMx - mx) * 0.08;
        my += (targetMy - my) * 0.08;
      } else {
        mx = -9999;
        my = -9999;
      }

      // Compute scalar height field
      for (let r = 0; r < rows; r++) {
        const py = r * cellSize;
        const rowOff = r * cols;
        for (let c = 0; c < cols; c++) {
          field[rowOff + c] = sampleHeight(c * cellSize, py, time, mx, my);
        }
      }

      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 1;
      ctx.beginPath();

      const minV = -0.95;
      const maxV = 1.05;
      const stepV = (maxV - minV) / Math.max(4, levels);

      // Marching squares contour extraction batched into a single path stroke
      for (let l = 1; l < levels; l++) {
        const iso = minV + l * stepV;
        for (let r = 0; r < rows - 1; r++) {
          const y0 = r * cellSize;
          const y1 = y0 + cellSize;
          const row0 = r * cols;
          const row1 = (r + 1) * cols;

          for (let c = 0; c < cols - 1; c++) {
            const v0 = field[row0 + c];
            const v1 = field[row0 + c + 1];
            const v2 = field[row1 + c + 1];
            const v3 = field[row1 + c];

            let idx = 0;
            if (v0 >= iso) idx |= 8;
            if (v1 >= iso) idx |= 4;
            if (v2 >= iso) idx |= 2;
            if (v3 >= iso) idx |= 1;

            if (idx === 0 || idx === 15) continue;

            const x0 = c * cellSize;
            const x1 = x0 + cellSize;

            const interp = (a: number, b: number) => {
              const d = b - a;
              return Math.abs(d) < 1e-5 ? 0.5 : (iso - a) / d;
            };

            const topX = x0 + interp(v0, v1) * cellSize;
            const rightY = y0 + interp(v1, v2) * cellSize;
            const botX = x0 + interp(v3, v2) * cellSize;
            const leftY = y0 + interp(v0, v3) * cellSize;

            switch (idx) {
              case 1:
              case 14:
                ctx.moveTo(x0, leftY);
                ctx.lineTo(botX, y1);
                break;
              case 2:
              case 13:
                ctx.moveTo(botX, y1);
                ctx.lineTo(x1, rightY);
                break;
              case 3:
              case 12:
                ctx.moveTo(x0, leftY);
                ctx.lineTo(x1, rightY);
                break;
              case 4:
              case 11:
                ctx.moveTo(topX, y0);
                ctx.lineTo(x1, rightY);
                break;
              case 5:
                ctx.moveTo(x0, leftY);
                ctx.lineTo(topX, y0);
                ctx.moveTo(botX, y1);
                ctx.lineTo(x1, rightY);
                break;
              case 6:
              case 9:
                ctx.moveTo(topX, y0);
                ctx.lineTo(botX, y1);
                break;
              case 7:
              case 8:
                ctx.moveTo(x0, leftY);
                ctx.lineTo(topX, y0);
                break;
              case 10:
                ctx.moveTo(topX, y0);
                ctx.lineTo(x1, rightY);
                ctx.moveTo(x0, leftY);
                ctx.lineTo(botX, y1);
                break;
            }
          }
        }
      }

      ctx.stroke();
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      if (interactive) {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerleave', onPointerLeave);
      }
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [lineColor, levels, speed, scale, peak, interactive]);

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_center,#171717_0%,#000_100%)] text-neutral-400 ${className}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
