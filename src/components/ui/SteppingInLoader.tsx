'use client';

import React, { useEffect, useState } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { PulsatingXBackground } from '@/components/ui/PulsatingXBackground';

export function SteppingInLoader({
  headline = 'Stepping into X3M Ideas',
  subline = '1st Cannes Lion Winner in Nigeria & Africa',
  statusLabel = 'Preparing your agency workspace...'
}: {
  headline?: string;
  subline?: string;
  statusLabel?: string;
}) {
  const [percent, setPercent] = useState(8);

  useEffect(() => {
    const interval = setInterval(() => {
      setPercent((prev) => {
        if (prev >= 96) return 96;
        const step = prev < 45 ? 7 : prev < 78 ? 4 : 1;
        return Math.min(96, prev + step);
      });
    }, 110);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center bg-brand-charcoal text-brand-white p-6">
      {/* Signature X3M Lagos Studio Ambient Glow */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 52% at 14% 12%, rgba(211,47,47,0.34) 0%, transparent 65%), radial-gradient(ellipse 60% 50% at 88% 18%, rgba(249,168,37,0.22) 0%, transparent 60%), radial-gradient(ellipse 65% 48% at 50% 96%, rgba(183,28,28,0.24) 0%, transparent 65%)'
        }}
        aria-hidden="true"
      />
      <PulsatingXBackground variant="dark" />

      <div className="relative z-10 w-full max-w-sm text-center space-y-5">
        <div className="flex justify-center">
          <BrandLogo size="md" variant="light" />
        </div>

        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-display font-extrabold tracking-tight text-brand-white">
            {headline}
          </h1>
          <p className="text-xs sm:text-sm font-body text-brand-white/75">{subline}</p>
        </div>

        {/* Loading Percentage Readout + Sleek Brand Progress Bar */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-end justify-between px-0.5">
            <span className="text-[11px] font-display font-semibold uppercase tracking-wider text-brand-white/65">
              {statusLabel}
            </span>
            <span className="text-2xl font-display font-extrabold tabular-nums bg-gradient-to-r from-amber-300 via-rose-400 to-amber-300 bg-clip-text text-transparent">
              {percent}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={headline}
            className="h-2.5 w-full rounded-full bg-white/10 border border-white/15 overflow-hidden p-0.5 shadow-inner"
          >
            <div
              style={{ width: `${percent}%` }}
              className="h-full rounded-full bg-gradient-to-r from-rose-600 via-amber-400 to-rose-500 transition-all duration-150 ease-out shadow-[0_0_12px_rgba(249,168,37,0.65)]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
