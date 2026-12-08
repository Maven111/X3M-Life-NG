'use client';

import React, { useEffect, useRef } from 'react';

export interface PulsatingXBackgroundProps {
  /** Adapts stroke palette & contrast to light (/auth) vs dark (Stepping into X3M / studio) themes */
  variant?: 'light' | 'dark';
  className?: string;
}

const CYCLE_DURATION_MS = 4600;
const RING_COUNT = 12;
const RING_STAGGER = 0.042; // ~193ms spacing per contour echo so rings frame the viewport cleanly
const RING_TRAVEL = 0.86; // Sweeps smoothly from center to edges across most of the cycle
const QUAD_STEPS = 32; // Smooth quarter-curve samples (mirrored across 4 quadrants = 128 vertices)

function segDistance(px: number, py: number, ax: number, ay: number): number {
  const lenSq = ax * ax + ay * ay;
  const t = Math.max(-1, Math.min(1, (px * ax + py * ay) / lenSq));
  const dx = px - t * ax;
  const dy = py - t * ay;
  return Math.hypot(dx, dy);
}

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function sdfRoundedX(px: number, py: number, ax: number, ay: number, k: number): number {
  return smin(segDistance(px, py, ax, ay), segDistance(px, py, ax, -ay), k);
}

/**
 * Generates a single smooth closed contour ring matching the offset geometry of the X3M rounded "X" mark.
 * Uses 4-way quadrant symmetry + binary-searched radial distance along [0, pi/2].
 */
function traceContourRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scaleUnit: number,
  progress: number
): void {
  const ax = scaleUnit * (0.052 + progress * 0.165);
  const ay = scaleUnit * (0.056 + progress * 0.175);
  const k = scaleUnit * (0.015 + progress * 0.028);
  const offsetR = scaleUnit * (0.01 + progress * 0.64);
  const hiBound = offsetR + ax + ay + scaleUnit * 0.05;

  const qPts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= QUAD_STEPS; i++) {
    const theta = (i / QUAD_STEPS) * (Math.PI * 0.5);
    const ux = Math.cos(theta);
    const uy = Math.sin(theta);

    let lo = 0;
    let hi = hiBound;
    for (let iter = 0; iter < 16; iter++) {
      const mid = (lo + hi) * 0.5;
      if (sdfRoundedX(mid * ux, mid * uy, ax, ay, k) < offsetR) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const r = (lo + hi) * 0.5;
    qPts.push({ x: r * ux, y: r * uy });
  }

  // Mirror quadrant points clockwise around the full closed loop
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < QUAD_STEPS; i++) {
    pts.push({ x: cx + qPts[i].x, y: cy + qPts[i].y });
  }
  for (let i = QUAD_STEPS; i > 0; i--) {
    pts.push({ x: cx - qPts[i].x, y: cy + qPts[i].y });
  }
  for (let i = 0; i < QUAD_STEPS; i++) {
    pts.push({ x: cx - qPts[i].x, y: cy - qPts[i].y });
  }
  for (let i = QUAD_STEPS; i > 0; i--) {
    pts.push({ x: cx + qPts[i].x, y: cy - qPts[i].y });
  }

  const n = pts.length;
  if (n < 3) return;

  ctx.beginPath();
  const startMidX = (pts[n - 1].x + pts[0].x) * 0.5;
  const startMidY = (pts[n - 1].y + pts[0].y) * 0.5;
  ctx.moveTo(startMidX, startMidY);

  for (let i = 0; i < n; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
  }
  ctx.closePath();
}

function ringAlphaEnvelope(progress: number, peakOpacity: number): number {
  const fadeIn = Math.min(1, progress / 0.08);
  const fadeOut = progress < 0.72 ? 1 : Math.max(0, 1 - (progress - 0.72) / 0.28);
  return peakOpacity * fadeIn * fadeOut;
}

/**
 * Ambient pulsating X3M rounded-"X" contour ripple inspired by the official X3M Ideas hero section.
 * Blends with both light M3 (/auth) and dark studio charcoal (Stepping into X3M Ideas) surfaces.
 */
export function PulsatingXBackground({
  variant = 'dark',
  className = ''
}: PulsatingXBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;

    const updateSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (nowMs: number) => {
      if (width === 0 || height === 0) return;
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const scaleUnit = Math.max(width, height);
      const peakOpacity = variant === 'light' ? 0.34 : 0.28;

      // Subtle diagonal X3M brand gradient stroke tuned for current page theme
      const strokeGrad = ctx.createLinearGradient(0, 0, width, height);
      if (variant === 'light') {
        // Blends on light #F3F4F6 canvas with X3M Orange -> X3M Red warmth
        strokeGrad.addColorStop(0, 'rgb(245, 158, 11)');
        strokeGrad.addColorStop(0.55, 'rgb(225, 29, 72)');
        strokeGrad.addColorStop(1, 'rgb(211, 47, 47)');
      } else {
        // Blends on dark charcoal + crimson/amber studio backdrop with luminous X3M rose-white + warm gold accents
        strokeGrad.addColorStop(0, 'rgb(251, 191, 36)');
        strokeGrad.addColorStop(0.45, 'rgb(255, 245, 240)');
        strokeGrad.addColorStop(1, 'rgb(244, 63, 94)');
      }

      ctx.strokeStyle = strokeGrad;
      ctx.lineWidth = variant === 'light' ? 2.0 : 1.8;

      if (reducedMotion) {
        for (let i = 0; i < 8; i++) {
          const p = 0.04 + i * 0.085;
          ctx.globalAlpha = ringAlphaEnvelope(p, peakOpacity);
          traceContourRing(ctx, cx, cy, scaleUnit, p);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        return;
      }

      const cyclePhase = (nowMs % CYCLE_DURATION_MS) / CYCLE_DURATION_MS;

      for (let i = 0; i < RING_COUNT; i++) {
        const startPhase = i * RING_STAGGER;
        const localPhase = (cyclePhase - startPhase + 1) % 1;
        if (localPhase > RING_TRAVEL) continue;

        const linearP = localPhase / RING_TRAVEL;
        // Smooth gentle ease-out pulse matching the sweeping outward contour wave
        const easedP = 0.76 * linearP + 0.24 * (1 - Math.pow(1 - linearP, 2));
        const alpha = ringAlphaEnvelope(easedP, peakOpacity);
        if (alpha <= 0.004) continue;

        ctx.globalAlpha = alpha;
        traceContourRing(ctx, cx, cy, scaleUnit, easedP);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
    };

    const startLoop = () => {
      cancelAnimationFrame(rafId);
      if (reducedMotion) {
        drawFrame(0);
        return;
      }
      const tick = (t: number) => {
        drawFrame(t);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };

    updateSize();
    startLoop();

    const resizeObserver = new ResizeObserver(() => {
      updateSize();
      if (reducedMotion) drawFrame(0);
    });
    resizeObserver.observe(canvas);

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      startLoop();
    };
    motionQuery.addEventListener('change', handleMotionChange);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
    />
  );
}
