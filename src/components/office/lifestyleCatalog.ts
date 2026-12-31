export type LifestyleCategory = 'gadgets' | 'fashion' | 'vehicles';

export type LifestyleEquipSlot =
  | 'shirt'
  | 'pants'
  | 'footwear'
  | 'watch'
  | 'ring'
  | 'laptop'
  | 'phone'
  | 'mouse'
  | 'stand'
  | 'headset'
  | 'vehicle';

export type EquippedLifestyleState = Partial<Record<LifestyleEquipSlot, string>>;

export interface LifestyleItem {
  id: string;
  name: string;
  category: LifestyleCategory;
  slot: LifestyleEquipSlot;
  price: number;
  minLevel: number;
  minGradeLabel: string;
  tagline: string;
  icon:
    | 'laptop'
    | 'smartphone'
    | 'mouse'
    | 'stand'
    | 'headset'
    | 'shirt'
    | 'pants'
    | 'sneakers'
    | 'shoes'
    | 'ring'
    | 'watch'
    | 'car'
    | 'luxury_car';
}

export const GRADE_LABELS: Record<number, string> = {
  1: 'Ignite',
  2: 'Graduate Trainee',
  3: 'Assistant Manager',
  4: 'Deputy Manager',
  5: 'Senior Manager',
  6: 'Group Head',
  7: 'Deputy Director',
  8: 'Director'
};

/**
 * Progressive lifestyle catalog aligned to the X3M Life NG 8-level grade ladder.
 * - L1 (Ignite): Everything locked until promoted to L2 (Graduate Trainee).
 * - L2–L6: Gadgets & Fashion unlock progressively.
 * - L7 (Deputy Director, 2nd highest): SUV unlocks.
 * - L8 (Director, highest): Mercedes-Benz unlocks.
 */
export const LIFESTYLE_CATALOG: LifestyleItem[] = [
  // Gadgets
  {
    id: 'gadget_wireless_mouse',
    name: 'Wireless Mouse',
    category: 'gadgets',
    slot: 'mouse',
    price: 45_000,
    minLevel: 2,
    minGradeLabel: 'Graduate Trainee',
    tagline: 'Ergonomic silent-click desk mouse for faster brief sprints.',
    icon: 'mouse'
  },
  {
    id: 'gadget_laptop_stand',
    name: 'Laptop Stand',
    category: 'gadgets',
    slot: 'stand',
    price: 65_000,
    minLevel: 2,
    minGradeLabel: 'Graduate Trainee',
    tagline: 'Anodized aluminum riser that upgrades your desk posture.',
    icon: 'stand'
  },
  {
    id: 'gadget_headset',
    name: 'Noise-Canceling Headset',
    category: 'gadgets',
    slot: 'headset',
    price: 180_000,
    minLevel: 3,
    minGradeLabel: 'Assistant Manager',
    tagline: 'Lock out floor gist during deep pitch & review sessions.',
    icon: 'headset'
  },
  {
    id: 'gadget_hp_laptop',
    name: 'HP Laptop',
    category: 'gadgets',
    slot: 'laptop',
    price: 950_000,
    minLevel: 3,
    minGradeLabel: 'Assistant Manager',
    tagline: 'Reliable HP workhorse built for decks, spreadsheets & mail.',
    icon: 'laptop'
  },
  {
    id: 'gadget_smartphone',
    name: 'Flagship Phone',
    category: 'gadgets',
    slot: 'phone',
    price: 1_450_000,
    minLevel: 4,
    minGradeLabel: 'Deputy Manager',
    tagline: 'Crisp camera, all-day battery & smooth client WhatsApp flow.',
    icon: 'smartphone'
  },
  {
    id: 'gadget_dell_laptop',
    name: 'Dell Laptop',
    category: 'gadgets',
    slot: 'laptop',
    price: 1_650_000,
    minLevel: 4,
    minGradeLabel: 'Deputy Manager',
    tagline: 'Sleek Dell XPS-class power for multitasking across campaigns.',
    icon: 'laptop'
  },
  {
    id: 'gadget_mac_laptop',
    name: 'MacBook Pro',
    category: 'gadgets',
    slot: 'laptop',
    price: 3_800_000,
    minLevel: 5,
    minGradeLabel: 'Senior Manager',
    tagline: 'The signature X3M creative studio machine. Zero lag, pure craft.',
    icon: 'laptop'
  },

  // Fashion
  {
    id: 'fashion_henley_shirt',
    name: 'Henley Shirt',
    category: 'fashion',
    slot: 'shirt',
    price: 55_000,
    minLevel: 2,
    minGradeLabel: 'Graduate Trainee',
    tagline: 'Clean smart-casual agency staple for everyday office drip.',
    icon: 'shirt'
  },
  {
    id: 'fashion_baggy_pants',
    name: 'Baggy Pants',
    category: 'fashion',
    slot: 'pants',
    price: 75_000,
    minLevel: 2,
    minGradeLabel: 'Graduate Trainee',
    tagline: 'Relaxed Lagos creative-director silhouette with crisp drape.',
    icon: 'pants'
  },
  {
    id: 'fashion_sneakers',
    name: 'Sneakers',
    category: 'fashion',
    slot: 'footwear',
    price: 160_000,
    minLevel: 2,
    minGradeLabel: 'Graduate Trainee',
    tagline: 'Fresh low-top kicks ready for TGIT and client hallway walks.',
    icon: 'sneakers'
  },
  {
    id: 'fashion_shoes',
    name: 'Leather Shoes',
    category: 'fashion',
    slot: 'footwear',
    price: 240_000,
    minLevel: 3,
    minGradeLabel: 'Assistant Manager',
    tagline: 'Polished executive loafers built for big client pitch rooms.',
    icon: 'shoes'
  },
  {
    id: 'fashion_rings',
    name: 'Statement Rings',
    category: 'fashion',
    slot: 'ring',
    price: 420_000,
    minLevel: 4,
    minGradeLabel: 'Deputy Manager',
    tagline: 'Subtle sterling accents that seal your creative signature.',
    icon: 'ring'
  },
  {
    id: 'fashion_wristwatch',
    name: 'Luxury Wrist Watch',
    category: 'fashion',
    slot: 'watch',
    price: 1_900_000,
    minLevel: 5,
    minGradeLabel: 'Senior Manager',
    tagline: 'Timeless automatic timepiece for boardroom presence.',
    icon: 'watch'
  },

  // Vehicles (Unlocked ONLY at 2nd highest & highest grade levels: L7 & L8)
  {
    id: 'vehicle_suv',
    name: 'Executive SUV',
    category: 'vehicles',
    slot: 'vehicle',
    price: 28_000_000,
    minLevel: 7,
    minGradeLabel: 'Deputy Director',
    tagline: 'Commanding ride made for Lagos roads and executive arrivals.',
    icon: 'car'
  },
  {
    id: 'vehicle_benz',
    name: 'Mercedes-Benz',
    category: 'vehicles',
    slot: 'vehicle',
    price: 65_000_000,
    minLevel: 8,
    minGradeLabel: 'Director',
    tagline: 'Peak X3M agency arrival. Unlocks exclusively at Director level.',
    icon: 'luxury_car'
  }
];

export function resolvePlayerGradeLevel(
  gradeLabel?: string | null,
  eligibilityCurrentLevel?: number | null
): number {
  if (typeof eligibilityCurrentLevel === 'number' && eligibilityCurrentLevel >= 1) {
    return Math.min(8, Math.max(1, Math.round(eligibilityCurrentLevel)));
  }
  const normalized = (gradeLabel || '').trim().toLowerCase();
  if (!normalized || normalized.includes('ignite')) return 1;
  if (normalized.includes('graduate')) return 2;
  if (normalized.includes('assistant')) return 3;
  if (normalized.includes('deputy') && normalized.includes('director')) return 7;
  if (normalized.includes('deputy')) return 4;
  if (normalized.includes('senior')) return 5;
  if (normalized.includes('group')) return 6;
  if (normalized.includes('director')) return 8;
  return 1;
}

export function formatNaira(amount: number): string {
  return `₦${Math.max(0, Math.round(amount)).toLocaleString()}`;
}

export function getEquipActionLabel(
  item: LifestyleItem,
  isEquipped: boolean
): string {
  if (item.category === 'fashion') {
    return isEquipped ? 'Wearing · Remove' : 'Wear Item';
  }
  if (item.category === 'vehicles') {
    return isEquipped ? 'Parked · Recall' : 'Park at Office';
  }
  return isEquipped ? 'In Use · Remove' : 'Use Tool';
}

export function getEquippedBadgeLabel(item: LifestyleItem): string {
  if (item.category === 'fashion') return 'Wearing';
  if (item.category === 'vehicles') return 'Parked';
  return 'In Use';
}
