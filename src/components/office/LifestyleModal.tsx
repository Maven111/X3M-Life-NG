'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Car,
  CheckCircle2,
  Footprints,
  Gem,
  Headphones,
  Laptop,
  Lock,
  MonitorUp,
  Mouse,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Wallet,
  Watch,
  X
} from 'lucide-react';
import { Badge } from '@/components/ui';
import {
  GRADE_LABELS,
  LIFESTYLE_CATALOG,
  formatNaira,
  type LifestyleCategory,
  type LifestyleItem
} from './lifestyleCatalog';

type FilterTab = 'all' | LifestyleCategory;

function LifestyleItemIcon({ icon, className }: { icon: LifestyleItem['icon']; className?: string }) {
  const cls = className || 'w-5 h-5';
  switch (icon) {
    case 'laptop':
      return <Laptop className={cls} />;
    case 'smartphone':
      return <Smartphone className={cls} />;
    case 'mouse':
      return <Mouse className={cls} />;
    case 'stand':
      return <MonitorUp className={cls} />;
    case 'headset':
      return <Headphones className={cls} />;
    case 'shirt':
      return <Shirt className={cls} />;
    case 'pants':
      return <ShoppingBag className={cls} />;
    case 'sneakers':
    case 'shoes':
      return <Footprints className={cls} />;
    case 'ring':
      return <Gem className={cls} />;
    case 'watch':
      return <Watch className={cls} />;
    case 'car':
    case 'luxury_car':
      return <Car className={cls} />;
    default:
      return <ShoppingBag className={cls} />;
  }
}

interface LifestyleModalProps {
  playerLevel: number;
  gradeLabel: string;
  walletBalance: number;
  ownedIds: string[];
  onPurchase: (item: LifestyleItem) => void;
  onClose: () => void;
}

export function LifestyleModal({
  playerLevel,
  gradeLabel,
  walletBalance,
  ownedIds,
  onPurchase,
  onClose
}: LifestyleModalProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const ownedSet = useMemo(() => new Set(ownedIds), [ownedIds]);
  const unlockedCount = useMemo(
    () => LIFESTYLE_CATALOG.filter((item) => playerLevel >= item.minLevel).length,
    [playerLevel]
  );

  const visibleItems = useMemo(() => {
    const list =
      activeTab === 'all'
        ? LIFESTYLE_CATALOG
        : LIFESTYLE_CATALOG.filter((item) => item.category === activeTab);
    return [...list].sort((a, b) => a.minLevel - b.minLevel || a.price - b.price);
  }, [activeTab]);

  const nextGradeLabel = GRADE_LABELS[Math.min(8, playerLevel + 1)] || 'Director';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="X3M Lifestyle Store"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-3xl bg-[#0F131C]/96 border border-white/15 shadow-elevation-5 text-white overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-start justify-between gap-3 bg-gradient-to-r from-brand-red/15 via-transparent to-amber-500/10">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-2xl bg-brand-red/20 border border-brand-red/40 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4 text-brand-red" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-display font-extrabold tracking-tight text-white">
                  Lifestyle &amp; Upgrades
                </h2>
                <p className="text-[11px] font-body text-white/65">
                  Progressively unlock gadgets, fashion &amp; vehicles as you rise through X3M ranks.
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Lifestyle"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Strip */}
        <div className="px-5 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2.5 bg-white/[0.02]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[11px] font-display font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-white/90">
                L{playerLevel} · {gradeLabel || GRADE_LABELS[playerLevel] || 'Ignite'}
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/12 border border-emerald-400/30 text-[11px] font-display font-bold text-emerald-300">
              <Wallet className="w-3.5 h-3.5" />
              <span>{formatNaira(walletBalance)}</span>
            </div>
            <span className="text-[11px] font-body text-white/60">
              {unlockedCount}/{LIFESTYLE_CATALOG.length} unlocked · {ownedIds.length} owned
            </span>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.06] border border-white/10">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'gadgets', label: 'Gadgets' },
                { id: 'fashion', label: 'Fashion' },
                { id: 'vehicles', label: 'Vehicles' }
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-display font-bold transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-brand-red text-white shadow-sm'
                    : 'text-white/65 hover:text-white hover:bg-white/10'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Ignite Locked Banner */}
        {playerLevel <= 1 && (
          <div className="mx-5 mt-4 p-3 rounded-2xl bg-amber-500/12 border border-amber-400/35 flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed font-body text-amber-100/95">
              <span className="font-display font-bold text-amber-300">Ignite Tier (L1):</span>{' '}
              All lifestyle items are locked at Ignite level. Get promoted to{' '}
              <span className="font-bold text-white">{nextGradeLabel} (L2)</span> to unlock your
              first gadgets and fashion tier — Vehicles unlock at{' '}
              <span className="font-bold text-white">Deputy Director (L7)</span> &amp;{' '}
              <span className="font-bold text-white">Director (L8)</span>.
            </div>
          </div>
        )}

        {/* Item Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {visibleItems.map((item) => {
              const isOwned = ownedSet.has(item.id);
              const isUnlocked = playerLevel >= item.minLevel;
              const canAfford = walletBalance >= item.price;
              const shortfall = Math.max(0, item.price - walletBalance);

              return (
                <div
                  key={item.id}
                  className={`relative rounded-2xl p-4 border flex flex-col justify-between gap-3 transition-all ${
                    isOwned
                      ? 'bg-emerald-500/[0.08] border-emerald-400/40'
                      : isUnlocked
                      ? 'bg-white/[0.04] border-white/15 hover:border-white/30'
                      : 'bg-white/[0.02] border-white/[0.08] opacity-75'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${
                          isOwned
                            ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                            : isUnlocked
                            ? 'bg-amber-500/15 border-amber-400/35 text-amber-300'
                            : 'bg-white/[0.06] border-white/10 text-white/40'
                        }`}
                      >
                        <LifestyleItemIcon icon={item.icon} className="w-5 h-5" />
                      </div>
                      {isOwned ? (
                        <Badge variant="success" size="sm">
                          Owned
                        </Badge>
                      ) : !isUnlocked ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/[0.08] border border-white/15 text-[10px] font-display font-bold text-white/70 whitespace-nowrap">
                          <Lock className="w-2.5 h-2.5" />
                          L{item.minLevel} · {item.minGradeLabel}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-[10px] font-display font-bold text-amber-300 capitalize">
                          {item.category}
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-sm font-display font-bold text-white leading-snug">
                        {item.name}
                      </h3>
                      <p className="mt-1 text-[11px] font-body text-white/60 leading-relaxed">
                        {item.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-wider font-display font-bold text-white/45">
                        Price
                      </span>
                      <span
                        className={`text-sm font-display font-extrabold ${
                          isOwned
                            ? 'text-emerald-300'
                            : isUnlocked && canAfford
                            ? 'text-amber-300'
                            : 'text-white/80'
                        }`}
                      >
                        {formatNaira(item.price)}
                      </span>
                    </div>

                    {isOwned ? (
                      <div className="w-full py-2 px-3 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-[11px] font-display font-bold flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        In Your Collection
                      </div>
                    ) : !isUnlocked ? (
                      <div className="w-full py-2 px-3 rounded-xl bg-white/[0.05] border border-white/10 text-white/50 text-[11px] font-display font-bold flex items-center justify-center gap-1.5">
                        <Lock className="w-3 h-3" />
                        Requires {item.minGradeLabel}
                      </div>
                    ) : canAfford ? (
                      <button
                        type="button"
                        onClick={() => onPurchase(item)}
                        className="w-full py-2 px-3 rounded-xl bg-brand-red hover:bg-brand-red/90 active:scale-[0.98] text-white text-[11px] font-display font-bold transition-all cursor-pointer shadow-sm"
                      >
                        Buy Now
                      </button>
                    ) : (
                      <div className="w-full py-2 px-3 rounded-xl bg-rose-500/12 border border-rose-400/30 text-rose-300 text-[11px] font-display font-bold text-center">
                        Need {formatNaira(shortfall)} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
