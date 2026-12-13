'use client';

import React, { useRef, useState } from 'react';

export interface VirtualJoystickProps {
  vectorRef: React.MutableRefObject<{ x: number; y: number }>;
  onEngage?: () => void;
}

/**
 * Translucent circular thumbstick matching the reference navigation control.
 * Supports touch and mouse dragging without triggering React re-renders per frame.
 */
export function VirtualJoystick({ vectorRef, onEngage }: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const updateFromPointer = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = rect.width * 0.34;

    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);

    const ox = dist > 0.001 ? Math.cos(angle) * clampedDist : 0;
    const oy = dist > 0.001 ? Math.sin(angle) * clampedDist : 0;

    setKnobOffset({ x: ox, y: oy });
    vectorRef.current.x = ox / maxRadius;
    vectorRef.current.y = -oy / maxRadius; // Up on screen = +1 forward
  };

  const resetKnob = () => {
    activePointerIdRef.current = null;
    vectorRef.current.x = 0;
    vectorRef.current.y = 0;
    setKnobOffset({ x: 0, y: 0 });
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Movement Direction Joystick"
      onPointerDown={(e) => {
        e.stopPropagation();
        activePointerIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        onEngage?.();
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        resetKnob();
      }}
      onPointerCancel={resetKnob}
      className="pointer-events-auto fixed bottom-[4.75rem] md:bottom-20 right-12 sm:right-32 z-30 w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 border-white/40 bg-white/[0.08] backdrop-blur-md shadow-2xl flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing"
    >
      <div
        style={{
          transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`
        }}
        className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/90 shadow-elevation-3 pointer-events-none transition-transform duration-75 ease-out"
      />
    </div>
  );
}

