'use client';

import React from 'react';
import {
  getBottomHex,
  getShoeHex,
  type AccessoryValue,
  type BottomKeyValue,
  type FabricValue,
  type GenderPresentationValue,
  type HairstyleValue,
  type HeadwearValue,
  type ShoeKeyValue,
  type TopKeyValue
} from '@/config/character-options';

export function GenderPortraitVisual({
  gender,
  skinHex
}: {
  gender: GenderPresentationValue;
  skinHex: string;
}) {
  const isFemale = gender === 'female';
  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={`bg-${gender}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={isFemale ? '#D32F2F' : '#1F2937'} stopOpacity="0.22" />
          <stop offset="100%" stopColor="#F9A825" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill={`url(#bg-${gender})`} />
      <path
        d={isFemale ? 'M14 56 C16 44 48 44 50 56 Z' : 'M11 56 C14 42 50 42 53 56 Z'}
        fill={isFemale ? '#D32F2F' : '#1F2937'}
      />
      <rect x="27.5" y="38" width="9" height="9" rx="4" fill={skinHex} />
      {isFemale && (
        <path
          d="M17 28 C16 14 48 14 47 28 L49 48 C45 50 42 48 41 44 L23 44 C22 48 19 50 15 48 Z"
          fill="#181412"
        />
      )}
      <ellipse cx="32" cy="28" rx={isFemale ? 11.5 : 12} ry="13.5" fill={skinHex} />
      {isFemale ? (
        <path d="M20 26 C20 14 44 14 44 26 C40 20 24 20 20 26 Z" fill="#181412" />
      ) : (
        <path d="M20 24 C20 13 44 13 44 24 L42 20 C37 17 27 17 22 20 Z" fill="#181412" />
      )}
      <circle cx="27.5" cy="28.5" r="1.6" fill="#111827" />
      <circle cx="36.5" cy="28.5" r="1.6" fill="#111827" />
      <path
        d="M28 34 Q32 37.5 36 34"
        stroke={isFemale ? '#9F1239' : '#2C1810'}
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
      {isFemale && (
        <>
          <circle cx="19.5" cy="33" r="2.6" stroke="#F9A825" strokeWidth="1.4" fill="none" />
          <circle cx="44.5" cy="33" r="2.6" stroke="#F9A825" strokeWidth="1.4" fill="none" />
        </>
      )}
    </svg>
  );
}

export function SkinToneVisual({ hex }: { hex: string }) {
  return (
    <svg viewBox="0 0 56 56" className="w-11 h-11 shrink-0" aria-hidden="true">
      <circle cx="28" cy="28" r="26" fill={hex} stroke="#FFFFFF" strokeWidth="2.5" />
      <ellipse cx="21" cy="19" rx="7" ry="4.5" fill="#FFFFFF" opacity="0.22" transform="rotate(-24 21 19)" />
      <circle cx="22.5" cy="28" r="1.8" fill="#111827" opacity="0.55" />
      <circle cx="33.5" cy="28" r="1.8" fill="#111827" opacity="0.55" />
      <path
        d="M23.5 35 Q28 38.5 32.5 35"
        stroke="#111827"
        strokeOpacity="0.45"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export function HairstyleVisual({
  hairstyle,
  skinHex
}: {
  hairstyle: HairstyleValue;
  skinHex: string;
}) {
  const hair = '#1A1512';
  const hairHi = '#2E251F';

  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
      {/* Back Hair Layers */}
      {hairstyle === 'box_braids' && (
        <g fill={hair}>
          <rect x="14" y="22" width="4.2" height="34" rx="2.1" />
          <rect x="19" y="20" width="4.2" height="36" rx="2.1" fill={hairHi} />
          <rect x="40.8" y="20" width="4.2" height="36" rx="2.1" fill={hairHi} />
          <rect x="45.8" y="22" width="4.2" height="34" rx="2.1" />
        </g>
      )}
      {hairstyle === 'locs' && (
        <g fill={hair}>
          <rect x="15" y="20" width="5" height="28" rx="2.5" />
          <rect x="20.5" y="16" width="4.8" height="26" rx="2.4" fill={hairHi} />
          <rect x="38.7" y="16" width="4.8" height="26" rx="2.4" fill={hairHi} />
          <rect x="44" y="20" width="5" height="28" rx="2.5" />
        </g>
      )}
      {hairstyle === 'bob_wig' && (
        <path d="M16 26 C16 11 48 11 48 26 L50 45 C44 47 20 47 14 45 Z" fill={hair} />
      )}
      {hairstyle === 'ponytail' && (
        <g>
          <path d="M36 12 C48 6 56 18 52 34 C49 42 44 42 43 32 C42 22 39 18 35 16 Z" fill={hair} />
          <rect x="31" y="12" width="8" height="3.5" rx="1.7" fill="#F9A825" />
        </g>
      )}
      {hairstyle === 'afro_puff' && (
        <g>
          <circle cx="32" cy="13.5" r="10.5" fill={hair} />
          <rect x="26" y="20.5" width="12" height="3" rx="1.5" fill="#F9A825" />
        </g>
      )}
      {hairstyle === 'packing_gel' && (
        <g>
          <circle cx="32" cy="14" r="6.8" fill={hair} />
          <rect x="27" y="19" width="10" height="2.6" rx="1.3" fill="#D32F2F" />
        </g>
      )}
      {hairstyle === 'bantu_knots' && (
        <g fill={hair}>
          <circle cx="21" cy="18" r="5" />
          <circle cx="32" cy="14" r="5.5" />
          <circle cx="43" cy="18" r="5" />
        </g>
      )}
      {hairstyle === 'short_afro' && <circle cx="32" cy="25" r="18" fill={hair} />}

      {/* Neck & Head */}
      <rect x="27" y="45" width="10" height="8" rx="3" fill={skinHex} />
      <ellipse cx="32" cy="34" rx="12.5" ry="14" fill={skinHex} />

      {/* Clean Shave scalp sheen */}
      {hairstyle === 'clean_shave' && (
        <ellipse cx="28" cy="24" rx="5.5" ry="2.8" fill="#FFFFFF" opacity="0.22" transform="rotate(-15 28 24)" />
      )}

      {/* Top Hair Silhouettes */}
      {hairstyle === 'low_cut' && (
        <path d="M19.5 29 C19.5 18 44.5 18 44.5 29 C39.5 24 24.5 24 19.5 29 Z" fill={hair} />
      )}
      {hairstyle === 'waves_360' && (
        <g>
          <path d="M19.5 29 C19.5 17 44.5 17 44.5 29 C40 23.5 24 23.5 19.5 29 Z" fill={hair} />
          <path d="M24 22.5 Q32 19.5 40 22.5" stroke="#4B3E35" strokeWidth="1.2" fill="none" />
          <path d="M26 20 Q32 17.5 38 20" stroke="#4B3E35" strokeWidth="1.1" fill="none" />
        </g>
      )}
      {hairstyle === 'twists' && (
        <g fill={hair}>
          <circle cx="23" cy="20" r="5" />
          <circle cx="29" cy="17" r="5.5" fill={hairHi} />
          <circle cx="35" cy="17" r="5.5" />
          <circle cx="41" cy="20" r="5" fill={hairHi} />
          <path d="M20 26 C21 18 43 18 44 26 Z" />
        </g>
      )}
      {hairstyle === 'cornrows' && (
        <g>
          <path d="M19.5 29 C19.5 16 44.5 16 44.5 29 C40 23 24 23 19.5 29 Z" fill={hair} />
          <line x1="25" y1="18" x2="25" y2="25" stroke="#F6EFE2" strokeWidth="1.1" opacity="0.6" />
          <line x1="32" y1="17" x2="32" y2="24" stroke="#F6EFE2" strokeWidth="1.1" opacity="0.6" />
          <line x1="39" y1="18" x2="39" y2="25" stroke="#F6EFE2" strokeWidth="1.1" opacity="0.6" />
        </g>
      )}
      {(hairstyle === 'box_braids' ||
        hairstyle === 'locs' ||
        hairstyle === 'afro_puff' ||
        hairstyle === 'bantu_knots' ||
        hairstyle === 'packing_gel' ||
        hairstyle === 'ponytail' ||
        hairstyle === 'bob_wig' ||
        hairstyle === 'short_afro') && (
        <path d="M19.5 29 C20 17 44 17 44.5 29 C39 23 25 23 19.5 29 Z" fill={hair} />
      )}

      {/* Minimal Facial Features */}
      <circle cx="27.5" cy="34" r="1.5" fill="#111827" />
      <circle cx="36.5" cy="34" r="1.5" fill="#111827" />
      <path d="M28.5 40 Q32 42.5 35.5 40" stroke="#2C1810" strokeWidth="1.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function TopVisual({
  topKey,
  primaryHex,
  secondaryHex,
  fabric
}: {
  topKey: TopKeyValue;
  primaryHex: string;
  secondaryHex: string;
  fabric: FabricValue;
}) {
  const isLong = topKey === 'long_sleeve' || topKey === 'button_down';

  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
      {isLong ? (
        <path
          d="M18 14 L26 11 C29 14 35 14 38 11 L46 14 L56 44 L48 47 L43 27 L43 54 L21 54 L21 27 L16 47 L8 44 Z"
          fill={primaryHex}
        />
      ) : (
        <path
          d="M18 14 L26 11 C29 14 35 14 38 11 L46 14 L55 25 L48 32 L43 27 L43 54 L21 54 L21 27 L16 32 L9 25 Z"
          fill={primaryHex}
        />
      )}

      {/* Fabric pattern hint */}
      {fabric === 'stripes' && (
        <g fill={secondaryHex} opacity="0.55">
          <rect x="25" y="18" width="2.5" height="35" />
          <rect x="31" y="18" width="2.5" height="35" />
          <rect x="37" y="18" width="2.5" height="35" />
        </g>
      )}
      {fabric === 'check' && (
        <g stroke={secondaryHex} strokeWidth="2" opacity="0.55">
          <line x1="26" y1="18" x2="26" y2="53" />
          <line x1="38" y1="18" x2="38" y2="53" />
          <line x1="21" y1="30" x2="43" y2="30" />
          <line x1="21" y1="42" x2="43" y2="42" />
        </g>
      )}

      {/* Style-specific details */}
      {topKey === 'studio_polo' && (
        <g>
          <path d="M24 11 L32 19 L40 11 L37 10 L32 15 L27 10 Z" fill={secondaryHex} />
          <rect x="30.8" y="17" width="2.4" height="10" fill={secondaryHex} />
          <circle cx="32" cy="20.5" r="1.1" fill="#FFFFFF" />
          <circle cx="32" cy="24.5" r="1.1" fill="#FFFFFF" />
        </g>
      )}
      {topKey === 'button_down' && (
        <g>
          <path d="M24 11 L32 18 L40 11 L37 10 L32 15 L27 10 Z" fill={secondaryHex} />
          <line x1="32" y1="15" x2="32" y2="54" stroke={secondaryHex} strokeWidth="2.2" />
          <circle cx="32" cy="22" r="1.3" fill="#FFFFFF" />
          <circle cx="32" cy="31" r="1.3" fill="#FFFFFF" />
          <circle cx="32" cy="40" r="1.3" fill="#FFFFFF" />
          <circle cx="32" cy="49" r="1.3" fill="#FFFFFF" />
        </g>
      )}
    </svg>
  );
}

export function BottomVisual({ bottomKey }: { bottomKey: BottomKeyValue }) {
  const hex = getBottomHex(bottomKey);
  const isShort = bottomKey === 'tailored_shorts' || bottomKey === 'cargo_shorts';

  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
      {isShort ? (
        <g>
          <path d="M17 14 L47 14 L51 44 L36 44 L32 30 L28 44 L13 44 Z" fill={hex} />
          <rect x="17" y="14" width="30" height="4.5" fill="#111827" opacity="0.22" />
          {bottomKey === 'cargo_shorts' && (
            <>
              <rect x="16" y="29" width="7" height="8" rx="1.5" fill="#FFFFFF" opacity="0.2" />
              <rect x="41" y="29" width="7" height="8" rx="1.5" fill="#FFFFFF" opacity="0.2" />
            </>
          )}
        </g>
      ) : (
        <g>
          <path d="M18 11 L46 11 L49 55 L36 55 L32 29 L28 55 L15 55 Z" fill={hex} />
          <rect x="18" y="11" width="28" height="4.5" fill="#111827" opacity="0.22" />
          {bottomKey === 'street_joggers' && (
            <>
              <rect x="15" y="51" width="13" height="4" rx="1.5" fill="#F9A825" opacity="0.7" />
              <rect x="36" y="51" width="13" height="4" rx="1.5" fill="#F9A825" opacity="0.7" />
            </>
          )}
        </g>
      )}
    </svg>
  );
}

export function ShoeVisual({ shoeKey }: { shoeKey: ShoeKeyValue }) {
  const hex = getShoeHex(shoeKey);
  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
      <path
        d="M11 36 L15 24 L25 24 L31 32 L51 35 C55 36 56 41 53 44 L11 44 Z"
        fill={hex}
        stroke="#111827"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />
      <rect x="11" y="42" width="43" height="4.5" rx="2" fill={shoeKey === 'black_loafers' ? '#09090B' : '#F8FAFC'} />
      {shoeKey === 'black_loafers' ? (
        <rect x="27" y="32" width="10" height="3" rx="1.5" fill="#F9A825" />
      ) : (
        <>
          <line x1="25" y1="28" x2="31" y2="28" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
          <line x1="27" y1="31.5" x2="33" y2="31.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
        </>
      )}
    </svg>
  );
}

export function HeadwearVisual({
  headwear,
  primaryHex,
  secondaryHex
}: {
  headwear: HeadwearValue;
  primaryHex: string;
  secondaryHex: string;
}) {
  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
      {headwear === 'none' && (
        <g>
          <circle cx="32" cy="32" r="18" stroke="#9CA3AF" strokeWidth="2.5" strokeDasharray="4 4" fill="none" />
          <line x1="22" y1="22" x2="42" y2="42" stroke="#9CA3AF" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {headwear === 'baseball_cap' && (
        <g>
          <path d="M12 39 C12 21 48 21 48 39 Z" fill={primaryHex} />
          <path d="M10 39 L58 39 C58 44 48 45 36 43 L10 43 Z" fill={secondaryHex} />
          <circle cx="30" cy="22" r="2.5" fill={secondaryHex} />
        </g>
      )}
      {headwear === 'bucket_hat' && (
        <g>
          <path d="M18 35 L21 20 L43 20 L46 35 Z" fill={primaryHex} />
          <rect x="18.5" y="31" width="27" height="4" fill={secondaryHex} />
          <path d="M8 43 L18 35 L46 35 L56 43 C44 46 20 46 8 43 Z" fill={primaryHex} />
        </g>
      )}
      {headwear === 'beanie' && (
        <g>
          <path d="M15 39 C15 18 49 18 49 39 Z" fill={primaryHex} />
          <rect x="13" y="36" width="38" height="9" rx="4.5" fill={secondaryHex} />
        </g>
      )}
      {headwear === 'beret' && (
        <g>
          <ellipse cx="33" cy="33" rx="22" ry="11" fill={primaryHex} transform="rotate(-10 33 33)" />
          <rect x="31" y="18" width="3" height="6" rx="1.5" fill={secondaryHex} />
        </g>
      )}
    </svg>
  );
}

export function AccessoryVisual({
  accessory,
  gender
}: {
  accessory: AccessoryValue;
  gender: GenderPresentationValue;
}) {
  const isFemale = gender === 'female';

  return (
    <svg viewBox="0 0 64 64" className="w-11 h-11 shrink-0" aria-hidden="true">
      {accessory === 'glasses' && (
        <g>
          <rect x="7" y="23" width="21" height="14" rx="4.5" fill="#1F2937" fillOpacity="0.22" stroke="#111827" strokeWidth="2.8" />
          <rect x="36" y="23" width="21" height="14" rx="4.5" fill="#1F2937" fillOpacity="0.22" stroke="#111827" strokeWidth="2.8" />
          <path d="M28 29 Q32 26.5 36 29" stroke="#111827" strokeWidth="2.6" fill="none" />
          <line x1="4" y1="27" x2="7" y2="27" stroke="#111827" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="57" y1="27" x2="60" y2="27" stroke="#111827" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      )}

      {accessory === 'earrings' && (
        <g>
          {isFemale ? (
            <>
              <circle cx="22" cy="34" r="10" stroke="#F9A825" strokeWidth="3.5" fill="none" />
              <circle cx="42" cy="34" r="10" stroke="#F9A825" strokeWidth="3.5" fill="none" />
            </>
          ) : (
            <>
              <polygon points="22,22 29,32 22,42 15,32" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
              <polygon points="42,22 49,32 42,42 35,32" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
            </>
          )}
        </g>
      )}
    </svg>
  );
}
