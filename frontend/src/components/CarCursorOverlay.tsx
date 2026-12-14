'use client';

import React, { useEffect, useRef } from 'react';

interface SmokeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  life: number;
  maxLife: number;
  tint: 'smoke' | 'nitro' | 'spark';
}

function normalizeAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Global custom racing car mouse cursor overlay.
 * - Replaces the default pointer on fine-pointer desktop screens.
 * - Hotspot aligns precisely with the front nose of the car for accurate clicking.
 * - Continuously emits realistic dual-exhaust smoke puffs (idling + moving + click nitro burst).
 */
export default function CarCursorOverlay() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointerQuery = window.matchMedia('(pointer: fine)');
    if (!finePointerQuery.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rootEl = document.documentElement;
    rootEl.classList.add('custom-car-cursor');

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let visible = false;
    let mouseX = -200;
    let mouseY = -200;
    let prevX = -200;
    let prevY = -200;
    // Default pointer-friendly nose orientation (pointing upper-left like an arrow)
    let angle = -Math.PI * 0.72;
    let targetAngle = angle;
    let speed = 0;
    let isHoverInteractive = false;
    let isPressed = false;
    let isTextInput = false;

    const particles: SmokeParticle[] = [];
    let lastEmitTime = 0;
    let animFrame = 0;

    const spawnSmoke = (count: number, boostMultiplier = 1) => {
      // Rear dual exhaust positions relative to hotspot (0,0 = car front nose tip)
      // Car body extends backward along (-cos(angle), -sin(angle)) from nose (0) to tail (-34)
      const tailDist = 33;
      const pipeSpread = 4.6;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const perpX = -sinA;
      const perpY = cosA;

      const isLight = rootEl.classList.contains('light');

      for (let i = 0; i < count; i++) {
        if (particles.length > 150) {
          particles.shift();
        }
        const side = i % 2 === 0 ? 1 : -1;
        const spawnX = mouseX - cosA * tailDist + perpX * pipeSpread * side + (Math.random() - 0.5) * 2;
        const spawnY = mouseY - sinA * tailDist + perpY * pipeSpread * side + (Math.random() - 0.5) * 2;

        const driftBack = (0.35 + Math.random() * 0.75) * boostMultiplier;
        const spreadVel = (Math.random() - 0.5) * 0.55;

        const isNitro = boostMultiplier > 1.35 && Math.random() < 0.38;
        const isSpark = boostMultiplier > 1.8 && Math.random() < 0.25;

        particles.push({
          x: spawnX,
          y: spawnY,
          vx: -cosA * driftBack + perpX * spreadVel + (Math.random() - 0.5) * 0.18,
          vy: -sinA * driftBack + perpY * spreadVel - 0.14 + (Math.random() - 0.5) * 0.18,
          radius: isSpark ? 1.8 : 2.6 + Math.random() * 1.8,
          maxRadius: isSpark ? 3.5 : (7.5 + Math.random() * 7) * (boostMultiplier > 1.3 ? 1.25 : 1),
          alpha: isLight ? (isNitro ? 0.55 : 0.42) : (isNitro ? 0.7 : 0.52),
          life: 0,
          maxLife: isSpark ? 18 : 34 + Math.random() * 22,
          tint: isSpark ? 'spark' : isNitro ? 'nitro' : 'smoke',
        });
      }
    };

    const inspectTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) {
        isHoverInteractive = false;
        isTextInput = false;
        return;
      }
      const interactive = target.closest('a, button, [role="button"], select, label, summary, [data-clickable="true"]');
      const textField = target.closest('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, [contenteditable="true"]');
      isHoverInteractive = Boolean(interactive);
      isTextInput = Boolean(textField);
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!visible) {
        visible = true;
        mouseX = e.clientX;
        mouseY = e.clientY;
        prevX = mouseX;
        prevY = mouseY;
      } else {
        mouseX = e.clientX;
        mouseY = e.clientY;
      }

      const dx = mouseX - prevX;
      const dy = mouseY - prevY;
      const dist = Math.hypot(dx, dy);
      if (dist > 1.8) {
        targetAngle = Math.atan2(dy, dx);
      }
      speed = Math.min(48, speed * 0.55 + dist * 0.45);
      prevX = mouseX;
      prevY = mouseY;

      inspectTarget(e.target);
    };

    const handleMouseDown = (e: MouseEvent) => {
      isPressed = true;
      inspectTarget(e.target);
      if (visible) {
        spawnSmoke(8, 2.1);
      }
    };

    const handleMouseUp = () => {
      isPressed = false;
    };

    const handleMouseLeave = () => {
      visible = false;
    };

    const handleMouseEnter = (e: MouseEvent) => {
      visible = true;
      mouseX = e.clientX;
      mouseY = e.clientY;
      prevX = mouseX;
      prevY = mouseY;
    };

    const drawCar = (now: number) => {
      if (!visible) return;

      const isLight = rootEl.classList.contains('light');
      ctx.save();
      ctx.translate(mouseX, mouseY);
      ctx.rotate(angle);

      // Slightly fade over text inputs so typing/selection stays unobstructed
      ctx.globalAlpha = isTextInput ? 0.58 : 1;

      const scale = isPressed ? 0.92 : isHoverInteractive ? 1.08 : 1;
      ctx.scale(scale, scale);

      // Subtle underglow / shadow beneath car chassis
      ctx.save();
      ctx.shadowColor = isHoverInteractive
        ? 'rgba(34, 211, 238, 0.72)'
        : isLight
          ? 'rgba(15, 23, 42, 0.35)'
          : 'rgba(59, 130, 246, 0.55)';
      ctx.shadowBlur = isHoverInteractive ? 14 : 9;
      ctx.shadowOffsetY = 2;

      // Four dark racing tires (nose is at x = 0, tail at x = -34)
      ctx.fillStyle = '#0b0f19';
      // Front-right & Front-left
      ctx.beginPath();
      ctx.roundRect(-11.5, -10.2, 7, 3.1, 1);
      ctx.roundRect(-11.5, 7.1, 7, 3.1, 1);
      // Rear-right & Rear-left
      ctx.roundRect(-29.5, -10.6, 8, 3.4, 1);
      ctx.roundRect(-29.5, 7.2, 8, 3.4, 1);
      ctx.fill();

      // Main GT Hypercar Sculpted Body (Hotspot = (0,0) front splitter tip)
      const bodyGrad = ctx.createLinearGradient(-34, -8, 0, 8);
      if (isHoverInteractive) {
        bodyGrad.addColorStop(0, '#1d4ed8');
        bodyGrad.addColorStop(0.55, '#06b6d4');
        bodyGrad.addColorStop(1, '#67e8f9');
      } else {
        bodyGrad.addColorStop(0, '#1e3a8a');
        bodyGrad.addColorStop(0.55, '#3b82f6');
        bodyGrad.addColorStop(1, '#38bdf8');
      }

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0); // Sharp aero pointer nose (exact click hotspot)
      ctx.quadraticCurveTo(-2, -6.5, -9, -8.5);
      ctx.lineTo(-27, -8.8);
      ctx.quadraticCurveTo(-33, -8.4, -34, -5.5);
      ctx.lineTo(-34, 5.5);
      ctx.quadraticCurveTo(-33, 8.4, -27, 8.8);
      ctx.lineTo(-9, 8.5);
      ctx.quadraticCurveTo(-2, 6.5, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Crisp metallic outline
      ctx.strokeStyle = isLight ? '#0f172a' : 'rgba(224, 242, 254, 0.78)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-2, -6.5, -9, -8.5);
      ctx.lineTo(-27, -8.8);
      ctx.quadraticCurveTo(-33, -8.4, -34, -5.5);
      ctx.lineTo(-34, 5.5);
      ctx.quadraticCurveTo(-33, 8.4, -27, 8.8);
      ctx.lineTo(-9, 8.5);
      ctx.quadraticCurveTo(-2, 6.5, 0, 0);
      ctx.stroke();

      // Racing Twin Center Stripe
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(-31, -1.3, 25, 0.9);
      ctx.fillRect(-31, 0.4, 25, 0.9);

      // Tinted Glass Canopy / Cockpit
      const glassGrad = ctx.createLinearGradient(-26, 0, -10, 0);
      glassGrad.addColorStop(0, '#090d16');
      glassGrad.addColorStop(0.6, '#1e293b');
      glassGrad.addColorStop(1, '#334155');
      ctx.fillStyle = glassGrad;
      ctx.beginPath();
      ctx.moveTo(-9.5, 0);
      ctx.quadraticCurveTo(-11, -5.2, -16, -5.4);
      ctx.lineTo(-24.5, -4.6);
      ctx.quadraticCurveTo(-27, 0, -24.5, 4.6);
      ctx.lineTo(-16, 5.4);
      ctx.quadraticCurveTo(-11, 5.2, -9.5, 0);
      ctx.closePath();
      ctx.fill();

      // Carbon GT Rear Wing
      ctx.fillStyle = '#090d16';
      ctx.strokeStyle = isHoverInteractive ? '#22d3ee' : '#64748b';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.roundRect(-35.2, -9.2, 3.6, 18.4, 1);
      ctx.fill();
      ctx.stroke();

      // Front Headlight Beams (subtle & crisp)
      const beamAlpha = isHoverInteractive ? 0.34 : isLight ? 0.16 : 0.22;
      const beamGrad = ctx.createLinearGradient(0, 0, 18, 0);
      beamGrad.addColorStop(0, `rgba(103, 232, 249, ${beamAlpha})`);
      beamGrad.addColorStop(1, 'rgba(103, 232, 249, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(-1, -4.8);
      ctx.lineTo(18, -10);
      ctx.lineTo(18, 10);
      ctx.lineTo(-1, 4.8);
      ctx.closePath();
      ctx.fill();

      // Front LED DRL accents
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(-2.6, -5.6, 2.2, 1.5);
      ctx.fillRect(-2.6, 4.1, 2.2, 1.5);

      // Rear Tail Lights
      ctx.fillStyle = isPressed ? '#fb7185' : '#ef4444';
      ctx.fillRect(-34.2, -6.5, 1.4, 3.2);
      ctx.fillRect(-34.2, 3.3, 1.4, 3.2);

      // Live Nitro Exhaust Flame flickers when moving fast or pressed
      if (speed > 4 || isPressed) {
        const flicker = 3.5 + Math.sin(now * 0.04) * 2 + Math.min(speed * 0.35, 8);
        const flameGrad = ctx.createLinearGradient(-34, 0, -34 - flicker, 0);
        flameGrad.addColorStop(0, 'rgba(103, 232, 249, 0.95)');
        flameGrad.addColorStop(0.5, 'rgba(59, 130, 246, 0.65)');
        flameGrad.addColorStop(1, 'rgba(59, 130, 246, 0)');
        ctx.fillStyle = flameGrad;
        ctx.beginPath();
        ctx.moveTo(-34, -5.6);
        ctx.lineTo(-34 - flicker, -4.6);
        ctx.lineTo(-34, -3.6);
        ctx.moveTo(-34, 3.6);
        ctx.lineTo(-34 - flicker, 4.6);
        ctx.lineTo(-34, 5.6);
        ctx.fill();
      }

      // Precision micro nose dot (so exact click coordinate is 100% obvious)
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const tick = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      // Smooth steering interpolation
      const diff = normalizeAngleDiff(targetAngle, angle);
      angle += diff * 0.24;
      speed *= 0.88;

      // Auto smoke emission: idle puffs every 78ms, dense trails when moving fast
      if (visible) {
        const intervalMs = speed > 6 ? 26 : 78;
        if (now - lastEmitTime >= intervalMs) {
          lastEmitTime = now;
          const boost = speed > 14 ? 1.75 : speed > 4 ? 1.3 : 1.0;
          const puffCount = speed > 14 ? 3 : speed > 4 ? 2 : 1;
          spawnSmoke(puffCount, boost);
        }
      }

      // Render & step exhaust smoke particles
      const isLight = rootEl.classList.contains('light');
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }

        const t = p.life / p.maxLife;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.96;
        p.vy *= 0.96;
        const currRadius = p.radius + (p.maxRadius - p.radius) * t;
        const currAlpha = p.alpha * (1 - t) * (1 - t * 0.45);

        ctx.save();
        if (p.tint === 'spark') {
          ctx.fillStyle = `rgba(34, 211, 238, ${currAlpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, currRadius * 0.65, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const grad = ctx.createRadialGradient(p.x, p.y, 0.2, p.x, p.y, currRadius);
          if (p.tint === 'nitro') {
            grad.addColorStop(0, `rgba(56, 189, 248, ${currAlpha})`);
            grad.addColorStop(0.55, `rgba(148, 163, 184, ${currAlpha * 0.45})`);
            grad.addColorStop(1, 'rgba(148, 163, 184, 0)');
          } else if (isLight) {
            grad.addColorStop(0, `rgba(100, 116, 139, ${currAlpha})`);
            grad.addColorStop(0.55, `rgba(148, 163, 184, ${currAlpha * 0.5})`);
            grad.addColorStop(1, 'rgba(148, 163, 184, 0)');
          } else {
            grad.addColorStop(0, `rgba(226, 232, 240, ${currAlpha})`);
            grad.addColorStop(0.55, `rgba(148, 163, 184, ${currAlpha * 0.45})`);
            grad.addColorStop(1, 'rgba(148, 163, 184, 0)');
          }
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, currRadius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      drawCar(now);
      animFrame = window.requestAnimationFrame(tick);
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);

    animFrame = window.requestAnimationFrame(tick);

    return () => {
      rootEl.classList.remove('custom-car-cursor');
      window.cancelAnimationFrame(animFrame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[9999]"
    />
  );
}
