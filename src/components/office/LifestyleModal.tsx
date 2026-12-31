'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BadgeCheck,
  Briefcase,
  Car,
  CheckCircle2,
  Crown,
  Flame,
  Footprints,
  Gem,
  GraduationCap,
  Headphones,
  Laptop,
  Lock,
  MonitorUp,
  Mouse,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Smartphone,
  Trophy,
  Wallet,
  Watch,
  X
} from 'lucide-react';
import { Badge } from '@/components/ui';
import {
  GRADE_LABELS,
  LIFESTYLE_CATALOG,
  formatNaira,
  getEquipActionLabel,
  getEquippedBadgeLabel,
  type EquippedLifestyleState,
  type LifestyleCategory,
  type LifestyleItem
} from './lifestyleCatalog';

type FilterTab = 'all' | LifestyleCategory;

function GradeLevelIcon({ level, className }: { level: number; className?: string }) {
  const cls = className || 'w-4 h-4';
  switch (level) {
    case 1:
      return <Flame className={`${cls} text-orange-400`} />;
    case 2:
      return <GraduationCap className={`${cls} text-sky-400`} />;
    case 3:
      return <BadgeCheck className={`${cls} text-teal-400`} />;
    case 4:
      return <ShieldCheck className={`${cls} text-indigo-400`} />;
    case 5:
      return <Briefcase className={`${cls} text-amber-400`} />;
    case 6:
      return <Award className={`${cls} text-purple-400`} />;
    case 7:
      return <Trophy className={`${cls} text-amber-300`} />;
    case 8:
      return <Crown className={`${cls} text-yellow-300`} />;
    default:
      return <Flame className={`${cls} text-orange-400`} />;
  }
}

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
  equipped?: EquippedLifestyleState;
  onPurchase: (item: LifestyleItem) => void;
  onOpenCollection: (focusItemId?: string) => void;
  onClose: () => void;
}

export function LifestyleModal({
  playerLevel,
  gradeLabel,
  walletBalance,
  ownedIds,
  equipped = {},
  onPurchase,
  onOpenCollection,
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
                  Lifestyle and Marketplace
                </h2>
                <p className="text-[11px] font-body text-white/65">
                  Progressively upgrade your lifestyle as you rise through your career grade level.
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

        {/* Summary Strip: Left = Grade Level stacked over prominent Available Balance | Right = Progress & Filter Tabs */}
        <div className="px-5 py-3.5 border-b border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-3.5 bg-white/[0.02]">
          <div className="flex flex-col items-start gap-2.5 min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.07] border border-white/15 text-xs font-display font-bold shadow-sm">
              <GradeLevelIcon level={playerLevel} className="w-4 h-4 shrink-0" />
              <span className="text-white">
                L{playerLevel} · {gradeLabel || GRADE_LABELS[playerLevel] || 'Ignite'}
              </span>
            </div>

            <div className="px-4 py-2.5 rounded-2xl bg-gradient-to-br from-emerald-500/18 via-emerald-500/10 to-transparent border border-emerald-400/35 shadow-sm min-w-[215px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-display font-bold uppercase tracking-[0.14em] text-emerald-300/90">
                  Available Balance
                </span>
                <Wallet className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              </div>
              <div className="mt-0.5 text-xl sm:text-2xl font-display font-extrabold tracking-tight text-emerald-300 leading-tight">
                {formatNaira(walletBalance)}
              </div>
              <div className="mt-0.5 text-[10px] font-body text-white/55">
                In-game funds only
              </div>
            </div>
          </div>

          {/* Right: Collection Shortcut, Progress Count & Category Filter Tabs */}
          <div className="flex flex-col items-start sm:items-end gap-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-[11px] font-body text-white/65">
                {unlockedCount}/{LIFESTYLE_CATALOG.length} unlocked · {ownedIds.length} owned
              </span>
              {ownedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => onOpenCollection()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 text-[11px] font-display font-bold transition-all cursor-pointer"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  My Collection ({ownedIds.length})
                </button>
              )}
            </div>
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
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-display font-bold transition-all cursor-pointer ${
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
                      <button
                        type="button"
                        onClick={() => onOpenCollection(item.id)}
                        className="w-full py-2 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 text-[11px] font-display font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.98]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {equipped[item.slot] === item.id
                            ? `${getEquippedBadgeLabel(item)} · Open Collection`
                            : 'In Your Collection →'}
                        </span>
                      </button>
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

interface MyCollectionModalProps {
  ownedIds: string[];
  equipped: EquippedLifestyleState;
  highlightedItemId?: string | null;
  onToggleEquip: (item: LifestyleItem) => void;
  onBackToMarketplace: () => void;
  onClose: () => void;
}

export function MyCollectionModal({
  ownedIds,
  equipped,
  highlightedItemId,
  onToggleEquip,
  onBackToMarketplace,
  onClose
}: MyCollectionModalProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const ownedItems = useMemo(() => {
    const ownedSet = new Set(ownedIds);
    return LIFESTYLE_CATALOG.filter((item) => ownedSet.has(item.id));
  }, [ownedIds]);

  const visibleItems = useMemo(() => {
    const list =
      activeTab === 'all'
        ? ownedItems
        : ownedItems.filter((item) => item.category === activeTab);
    return [...list].sort((a, b) => {
      const aHighlight = a.id === highlightedItemId ? 0 : 1;
      const bHighlight = b.id === highlightedItemId ? 0 : 1;
      return aHighlight - bHighlight || a.category.localeCompare(b.category);
    });
  }, [activeTab, highlightedItemId, ownedItems]);

  const equippedCount = Object.values(equipped).filter(Boolean).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="My Collection"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[86vh] flex flex-col rounded-3xl bg-[#0F131C]/96 border border-emerald-400/25 shadow-elevation-5 text-white overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-start justify-between gap-3 bg-gradient-to-r from-emerald-500/15 via-transparent to-amber-500/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-display font-extrabold tracking-tight text-white">
                My Collection
              </h2>
              <p className="text-[11px] font-body text-white/65">
                Equip outfits, accessories, work tools &amp; vehicles to see them live on your character and workspace.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close My Collection"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Controls Bar */}
        <div className="px-5 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2.5 bg-white/[0.02]">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onBackToMarketplace}
              className="px-3 py-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 text-[11px] font-display font-bold text-white transition-colors cursor-pointer"
            >
              ← Back to Marketplace
            </button>
            <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-[11px] font-display font-bold">
              {equippedCount} Active on Character / Desk
            </span>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.06] border border-white/10">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'fashion', label: 'Fashion' },
                { id: 'gadgets', label: 'Gadgets' },
                { id: 'vehicles', label: 'Vehicles' }
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1 rounded-lg text-[11px] font-display font-bold transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'text-white/65 hover:text-white hover:bg-white/10'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Collection Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {visibleItems.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-display font-bold text-white/80">
                No items in this category yet.
              </p>
              <p className="text-xs font-body text-white/55">
                Head back to Lifestyle and Marketplace to acquire upgrades with your in-game funds.
              </p>
              <button
                type="button"
                onClick={onBackToMarketplace}
                className="mt-2 px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red/90 text-white text-xs font-display font-bold cursor-pointer"
              >
                Browse Marketplace
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {visibleItems.map((item) => {
                const isEquipped = equipped[item.slot] === item.id;
                const isHighlighted = highlightedItemId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl p-4 border flex flex-col justify-between gap-3 transition-all ${
                      isEquipped
                        ? 'bg-emerald-500/[0.11] border-emerald-400/55 shadow-[0_0_24px_-8px_rgba(16,185,129,0.5)]'
                        : isHighlighted
                        ? 'bg-amber-500/[0.08] border-amber-400/55'
                        : 'bg-white/[0.04] border-white/15'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${
                            isEquipped
                              ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200'
                              : 'bg-white/[0.07] border-white/15 text-amber-300'
                          }`}
                        >
                          <LifestyleItemIcon icon={item.icon} className="w-5 h-5" />
                        </div>
                        <Badge variant={isEquipped ? 'success' : 'default'} size="sm">
                          {isEquipped ? getEquippedBadgeLabel(item) : item.slot}
                        </Badge>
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

                    <button
                      type="button"
                      onClick={() => onToggleEquip(item)}
                      className={`w-full py-2 px-3 rounded-xl text-[11px] font-display font-bold transition-all cursor-pointer active:scale-[0.98] ${
                        isEquipped
                          ? 'bg-white/10 hover:bg-rose-500/25 border border-white/20 hover:border-rose-400/45 text-white hover:text-rose-200'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-[#0B1210] shadow-sm'
                      }`}
                    >
                      {getEquipActionLabel(item, isEquipped)}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
