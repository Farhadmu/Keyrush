'use client';

import React, { useEffect, useRef } from 'react';

interface SpeedStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  thickness: number;
  hue: 'cyan' | 'blue' | 'violet';
  alpha: number;
}

/**
 * Ambient animated motorsport telemetry canvas fixed behind the entire platform.
 * Adds smooth horizontal velocity streaks, subtle perspective grid pulse, and cursor parallax
 * without fighting text contrast in either dark or light mode.
 */
export default function AnimatedRacingBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rootEl = document.documentElement;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const streaks: SpeedStreak[] = Array.from({ length: 34 }, (_, idx) => {
      const hues: SpeedStreak['hue'][] = ['cyan', 'blue', 'violet'];
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        len: 48 + Math.random() * 140,
        speed: 0.7 + Math.random() * 2.1,
        thickness: 0.7 + Math.random() * 1.1,
        hue: hues[idx % hues.length],
        alpha: 0.08 + Math.random() * 0.16,
      };
    });

    let targetParallaxX = 0;
    let targetParallaxY = 0;
    let parallaxX = 0;
    let parallaxY = 0;
    let frameId = 0;
    let gridOffset = 0;

    const onMouseMove = (e: MouseEvent) => {
      targetParallaxX = (e.clientX / Math.max(width, 1) - 0.5) * 18;
      targetParallaxY = (e.clientY / Math.max(height, 1) - 0.5) * 12;
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      const isLight = rootEl.classList.contains('light');

      parallaxX += (targetParallaxX - parallaxX) * 0.05;
      parallaxY += (targetParallaxY - parallaxY) * 0.05;

      if (!reducedMotion) {
        gridOffset = (gridOffset + 0.32) % 64;
      }

      // Subtle drifting diagonal racing lane lines in background
      ctx.save();
      ctx.strokeStyle = isLight ? 'rgba(37, 99, 235, 0.045)' : 'rgba(59, 130, 246, 0.045)';
      ctx.lineWidth = 1;
      const laneSpacing = 128;
      for (let x = -laneSpacing; x < width + laneSpacing; x += laneSpacing) {
        const px = x + ((gridOffset * 2 + parallaxX) % laneSpacing);
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px - height * 0.18, height);
        ctx.stroke();
      }
      ctx.restore();

      // Kinetic wind-tunnel velocity streaks
      for (const s of streaks) {
        if (!reducedMotion) {
          s.x -= s.speed;
          if (s.x + s.len < -20) {
            s.x = width + Math.random() * 160;
            s.y = Math.random() * height;
          }
        }

        const sy = s.y + parallaxY * 0.35;
        const sx = s.x + parallaxX * 0.4;

        const color =
          s.hue === 'cyan'
            ? isLight ? `rgba(8, 145, 178, ${s.alpha * 0.9})` : `rgba(34, 211, 238, ${s.alpha})`
            : s.hue === 'violet'
              ? isLight ? `rgba(124, 58, 237, ${s.alpha * 0.75})` : `rgba(139, 92, 246, ${s.alpha * 0.9})`
              : isLight ? `rgba(37, 99, 235, ${s.alpha * 0.85})` : `rgba(59, 130, 246, ${s.alpha})`;

        const grad = ctx.createLinearGradient(sx, sy, sx + s.len, sy);
        grad.addColorStop(0, color);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = s.thickness;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + s.len, sy);
        ctx.stroke();
      }

      if (!reducedMotion) {
        frameId = window.requestAnimationFrame(drawFrame);
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    drawFrame();

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      <div className="absolute -top-40 left-1/4 h-[34rem] w-[34rem] rounded-full bg-primary/10 blur-[130px] animate-pulse-slow" />
      <div className="absolute bottom-0 right-1/5 h-[30rem] w-[30rem] rounded-full bg-accent/10 blur-[130px] animate-pulse-slow" />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
