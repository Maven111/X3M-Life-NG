export interface CharacterOption<T extends string = string> {
  readonly value: T;
  readonly label: string;
}

export interface ColorSwatchOption<T extends string = string> extends CharacterOption<T> {
  readonly hex: string;
  readonly accentHex?: string;
}

export const GENDER_OPTIONS = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' }
] as const;

export const SKIN_TONE_OPTIONS = [
  { value: 'fair_ivory', label: 'Fair Ivory', hex: '#F2C9A5' },
  { value: 'warm_peach', label: 'Warm Peach', hex: '#E6B38A' },
  { value: 'light_sand', label: 'Light Sand', hex: '#D89F74' },
  { value: 'golden_tan', label: 'Golden Tan', hex: '#C3885B' },
  { value: 'caramel_bronze', label: 'Caramel Bronze', hex: '#B07449' },
  { value: 'honey_amber', label: 'Honey Amber', hex: '#9D643D' },
  { value: 'golden_chestnut', label: 'Golden Chestnut', hex: '#8A5433' },
  { value: 'warm_mahogany', label: 'Warm Mahogany', hex: '#734328' },
  { value: 'cocoa_brown', label: 'Cocoa Brown', hex: '#5F351F' },
  { value: 'rich_ebony', label: 'Rich Ebony', hex: '#4C2A18' },
  { value: 'deep_espresso', label: 'Deep Espresso', hex: '#3A1F12' },
  { value: 'obsidian_brown', label: 'Obsidian', hex: '#29150C' }
] as const satisfies readonly ColorSwatchOption[];

export const BUILD_OPTIONS = [
  { value: 'slim', label: 'Slim' },
  { value: 'average', label: 'Average' },
  { value: 'athletic', label: 'Athletic' },
  { value: 'curvy', label: 'Curvy' },
  { value: 'broad', label: 'Broad' }
] as const;

export interface FaceSliders {
  jaw: number;
  cheeks: number;
  noseWidth: number;
  lips: number;
  eyeSize: number;
  chin: number;
}

export const DEFAULT_FACE_SLIDERS: FaceSliders = {
  jaw: 50,
  cheeks: 50,
  noseWidth: 50,
  lips: 50,
  eyeSize: 50,
  chin: 50
};

export const MALE_HAIRSTYLE_OPTIONS = [
  { value: 'low_cut', label: 'Low Cut' },
  { value: 'clean_shave', label: 'Clean Shave' },
  { value: 'waves_360', label: '360 Waves' },
  { value: 'short_afro', label: 'Short Natural' },
  { value: 'twists', label: 'Twists' },
  { value: 'locs', label: 'Locs' },
  { value: 'cornrows', label: 'Cornrows' }
] as const;

export const FEMALE_HAIRSTYLE_OPTIONS = [
  { value: 'box_braids', label: 'Box Braids' },
  { value: 'afro_puff', label: 'Afro Puff' },
  { value: 'bantu_knots', label: 'Bantu Knots' },
  { value: 'packing_gel', label: 'Packing Gel Bun' },
  { value: 'ponytail', label: 'High Ponytail' },
  { value: 'bob_wig', label: 'Bob Wig' },
  { value: 'locs', label: 'Locs' },
  { value: 'cornrows', label: 'Cornrows' }
] as const;

export const HAIRSTYLE_OPTIONS_BY_GENDER = {
  male: MALE_HAIRSTYLE_OPTIONS,
  female: FEMALE_HAIRSTYLE_OPTIONS
} as const;

export const TOP_OPTIONS = [
  { value: 'plain_tee', label: 'Plain Tee', shortSleeve: true },
  { value: 'studio_polo', label: 'Studio Polo', shortSleeve: true },
  { value: 'long_sleeve', label: 'Long-Sleeve Tee', shortSleeve: false },
  { value: 'button_down', label: 'Button-Down Shirt', shortSleeve: false }
] as const;

export const BOTTOM_OPTIONS = [
  { value: 'tailored_shorts', label: 'Tailored Shorts', defaultHex: '#D6C7A9', isShort: true },
  { value: 'cargo_shorts', label: 'Cargo Shorts', defaultHex: '#4B5563', isShort: true },
  { value: 'chino_trousers', label: 'Chino Trousers', defaultHex: '#1F2937', isShort: false },
  { value: 'lagos_denim', label: 'Lagos Denim', defaultHex: '#1E3A5F', isShort: false },
  { value: 'street_joggers', label: 'Street Joggers', defaultHex: '#111827', isShort: false }
] as const;

export const SHOE_OPTIONS = [
  { value: 'white_kicks', label: 'Crisp White Kicks', hex: '#F3F4F6' },
  { value: 'x3m_runners', label: 'X3M Crimson Runners', hex: '#C62828' },
  { value: 'black_loafers', label: 'Jet Black Loafers', hex: '#18181B' },
  { value: 'amber_trainers', label: 'Amber Street Trainers', hex: '#D97706' },
  { value: 'tan_suede', label: 'Tan Suede Sneakers', hex: '#B08968' }
] as const;

export const HEADWEAR_OPTIONS = [
  { value: 'none', label: 'No Headwear' },
  { value: 'baseball_cap', label: 'Baseball Cap' },
  { value: 'bucket_hat', label: 'Bucket Hat' },
  { value: 'beanie', label: 'Studio Beanie' },
  { value: 'beret', label: 'Creative Beret' }
] as const;

export const ACCESSORY_OPTIONS = [
  { value: 'glasses', label: 'Glasses' },
  { value: 'earrings', label: 'Earrings' }
] as const;

export const OUTFIT_COLOR_OPTIONS = [
  { value: 'x3m_crimson', label: 'X3M Crimson', hex: '#D32F2F', accentHex: '#F9A825' },
  { value: 'sunset_amber', label: 'Amber Gold', hex: '#EAB308', accentHex: '#1F2937' },
  { value: 'burnt_orange', label: 'Lagos Orange', hex: '#EA580C', accentHex: '#FEF3C7' },
  { value: 'crisp_ivory', label: 'Ivory Cream', hex: '#EFECE6', accentHex: '#1F2937' },
  { value: 'warm_sand', label: 'Warm Sand', hex: '#D4C3A3', accentHex: '#1F2937' },
  { value: 'cobalt_blue', label: 'Cobalt Blue', hex: '#1D6FA5', accentHex: '#F8FAFC' },
  { value: 'royal_navy', label: 'Royal Navy', hex: '#1E3A5F', accentHex: '#F9A825' },
  { value: 'lagos_emerald', label: 'Emerald', hex: '#156B45', accentHex: '#FDE047' },
  { value: 'olive_street', label: 'Olive Street', hex: '#55702A', accentHex: '#FEF08A' },
  { value: 'deep_plum', label: 'Deep Plum', hex: '#6D28D9', accentHex: '#F5D0FE' },
  { value: 'wine_red', label: 'Burgundy', hex: '#7F1D1D', accentHex: '#FDE68A' },
  { value: 'charcoal_black', label: 'Charcoal', hex: '#1F2937', accentHex: '#F9A825' }
] as const satisfies readonly ColorSwatchOption[];

export const FABRIC_OPTIONS = [
  { value: 'plain', label: 'Plain' },
  { value: 'stripes', label: 'Stripes' },
  { value: 'check', label: 'Check' }
] as const;

export const GENDER_VALUES = ['female', 'male'] as const;
export const SKIN_TONE_VALUES = [
  'fair_ivory',
  'warm_peach',
  'light_sand',
  'golden_tan',
  'caramel_bronze',
  'honey_amber',
  'golden_chestnut',
  'warm_mahogany',
  'cocoa_brown',
  'rich_ebony',
  'deep_espresso',
  'obsidian_brown'
] as const;
export const BUILD_VALUES = ['slim', 'average', 'athletic', 'curvy', 'broad'] as const;
export const HAIRSTYLE_VALUES = [
  'low_cut',
  'clean_shave',
  'waves_360',
  'short_afro',
  'twists',
  'locs',
  'cornrows',
  'box_braids',
  'afro_puff',
  'bantu_knots',
  'packing_gel',
  'ponytail',
  'bob_wig'
] as const;
export const TOP_VALUES = ['plain_tee', 'studio_polo', 'long_sleeve', 'button_down'] as const;
export const BOTTOM_VALUES = [
  'tailored_shorts',
  'cargo_shorts',
  'chino_trousers',
  'lagos_denim',
  'street_joggers'
] as const;
export const SHOE_VALUES = [
  'white_kicks',
  'x3m_runners',
  'black_loafers',
  'amber_trainers',
  'tan_suede'
] as const;
export const HEADWEAR_VALUES = ['none', 'baseball_cap', 'bucket_hat', 'beanie', 'beret'] as const;
export const ACCESSORY_VALUES = ['glasses', 'earrings'] as const;
export const OUTFIT_COLOR_VALUES = [
  'x3m_crimson',
  'sunset_amber',
  'burnt_orange',
  'crisp_ivory',
  'warm_sand',
  'cobalt_blue',
  'royal_navy',
  'lagos_emerald',
  'olive_street',
  'deep_plum',
  'wine_red',
  'charcoal_black'
] as const;
export const FABRIC_VALUES = ['plain', 'stripes', 'check'] as const;

export type GenderPresentationValue = (typeof GENDER_VALUES)[number];
export type SkinToneValue = (typeof SKIN_TONE_VALUES)[number];
export type BuildValue = (typeof BUILD_VALUES)[number];
export type HairstyleValue = (typeof HAIRSTYLE_VALUES)[number];
export type TopKeyValue = (typeof TOP_VALUES)[number];
export type BottomKeyValue = (typeof BOTTOM_VALUES)[number];
export type ShoeKeyValue = (typeof SHOE_VALUES)[number];
export type HeadwearValue = (typeof HEADWEAR_VALUES)[number];
export type AccessoryValue = (typeof ACCESSORY_VALUES)[number];
export type OutfitColorValue = (typeof OUTFIT_COLOR_VALUES)[number];
export type FabricValue = (typeof FABRIC_VALUES)[number];

export const DEFAULT_CHARACTER_APPEARANCE = {
  genderPresentation: 'female' as GenderPresentationValue,
  skinTone: 'warm_mahogany' as SkinToneValue,
  build: 'average' as BuildValue,
  height: 100,
  face: DEFAULT_FACE_SLIDERS,
  hairstyle: 'box_braids' as HairstyleValue,
  topKey: 'plain_tee' as TopKeyValue,
  bottomKey: 'tailored_shorts' as BottomKeyValue,
  shoeKey: 'white_kicks' as ShoeKeyValue,
  headwear: 'none' as HeadwearValue,
  outfitColor: 'x3m_crimson' as OutfitColorValue,
  secondColor: 'crisp_ivory' as OutfitColorValue,
  fabric: 'plain' as FabricValue,
  accessories: ['glasses'] as AccessoryValue[]
};

export function getSkinToneHex(value: string): string {
  return SKIN_TONE_OPTIONS.find((s) => s.value === value)?.hex ?? '#734328';
}

export function getOutfitColorSwatch(value: string): { hex: string; accentHex: string } {
  const found = OUTFIT_COLOR_OPTIONS.find((c) => c.value === value);
  return {
    hex: found?.hex ?? '#D32F2F',
    accentHex: found?.accentHex ?? '#EFECE6'
  };
}

export function getBottomHex(value: string): string {
  return BOTTOM_OPTIONS.find((b) => b.value === value)?.defaultHex ?? '#1F2937';
}

export function getShoeHex(value: string): string {
  return SHOE_OPTIONS.find((s) => s.value === value)?.hex ?? '#F3F4F6';
}
