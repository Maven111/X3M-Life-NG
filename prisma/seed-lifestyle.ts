import { MarketplaceCategory, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const LIFESTYLE_ITEMS: Array<{
  slug: string;
  name: string;
  category: MarketplaceCategory;
  slot: string;
  price: number;
  minLevel: number;
  description: string;
  prestigeValue: number;
}> = [
  { slug: 'gadget_wireless_mouse', name: 'Wireless Mouse', category: MarketplaceCategory.GADGET, slot: 'mouse', price: 45_000, minLevel: 2, description: 'Ergonomic silent-click desk mouse for faster brief sprints.', prestigeValue: 8 },
  { slug: 'gadget_laptop_stand', name: 'Laptop Stand', category: MarketplaceCategory.GADGET, slot: 'stand', price: 65_000, minLevel: 2, description: 'Anodized aluminum riser that upgrades your desk posture.', prestigeValue: 10 },
  { slug: 'gadget_headset', name: 'Noise-Canceling Headset', category: MarketplaceCategory.GADGET, slot: 'headset', price: 180_000, minLevel: 3, description: 'Lock out floor gist during deep pitch & review sessions.', prestigeValue: 18 },
  { slug: 'gadget_hp_laptop', name: 'HP Laptop', category: MarketplaceCategory.GADGET, slot: 'laptop', price: 950_000, minLevel: 3, description: 'Reliable HP workhorse built for decks, spreadsheets & mail.', prestigeValue: 35 },
  { slug: 'gadget_smartphone', name: 'Flagship Phone', category: MarketplaceCategory.GADGET, slot: 'phone', price: 1_450_000, minLevel: 4, description: 'Crisp camera, all-day battery & smooth client WhatsApp flow.', prestigeValue: 45 },
  { slug: 'gadget_dell_laptop', name: 'Dell Laptop', category: MarketplaceCategory.GADGET, slot: 'laptop', price: 1_650_000, minLevel: 4, description: 'Sleek Dell XPS-class power for multitasking across campaigns.', prestigeValue: 50 },
  { slug: 'gadget_mac_laptop', name: 'MacBook Pro', category: MarketplaceCategory.GADGET, slot: 'laptop', price: 3_800_000, minLevel: 5, description: 'The signature X3M creative studio machine. Zero lag, pure craft.', prestigeValue: 80 },
  { slug: 'fashion_henley_shirt', name: 'Henley Shirt', category: MarketplaceCategory.CLOTHING, slot: 'shirt', price: 55_000, minLevel: 2, description: 'Clean smart-casual agency staple for everyday office drip.', prestigeValue: 12 },
  { slug: 'fashion_baggy_pants', name: 'Baggy Pants', category: MarketplaceCategory.CLOTHING, slot: 'pants', price: 75_000, minLevel: 2, description: 'Relaxed Lagos creative-director silhouette with crisp drape.', prestigeValue: 14 },
  { slug: 'fashion_sneakers', name: 'Sneakers', category: MarketplaceCategory.CLOTHING, slot: 'footwear', price: 160_000, minLevel: 2, description: 'Fresh low-top kicks ready for TGIT and client hallway walks.', prestigeValue: 20 },
  { slug: 'fashion_shoes', name: 'Leather Shoes', category: MarketplaceCategory.CLOTHING, slot: 'footwear', price: 240_000, minLevel: 3, description: 'Polished executive loafers built for big client pitch rooms.', prestigeValue: 26 },
  { slug: 'fashion_rings', name: 'Statement Rings', category: MarketplaceCategory.CLOTHING, slot: 'ring', price: 420_000, minLevel: 4, description: 'Subtle sterling accents that seal your creative signature.', prestigeValue: 32 },
  { slug: 'fashion_wristwatch', name: 'Luxury Wrist Watch', category: MarketplaceCategory.CLOTHING, slot: 'watch', price: 1_900_000, minLevel: 5, description: 'Timeless automatic timepiece for boardroom presence.', prestigeValue: 65 },
  { slug: 'vehicle_suv', name: 'Executive SUV', category: MarketplaceCategory.VEHICLE, slot: 'vehicle', price: 28_000_000, minLevel: 7, description: 'Commanding ride made for Lagos roads and executive arrivals.', prestigeValue: 180 },
  { slug: 'vehicle_benz', name: 'Mercedes-Benz', category: MarketplaceCategory.VEHICLE, slot: 'vehicle', price: 65_000_000, minLevel: 8, description: 'Peak X3M agency arrival. Unlocks exclusively at Director level.', prestigeValue: 300 }
];

async function main() {
  for (const item of LIFESTYLE_ITEMS) {
    await prisma.marketplaceItem.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        category: item.category,
        description: item.description,
        price: item.price,
        prestigeValue: item.prestigeValue,
        modelAssetKey: item.slot,
        unlockRequirements: { minLevel: item.minLevel },
        isUniqueOwnership: true,
        isAvailable: true
      },
      create: {
        slug: item.slug,
        name: item.name,
        category: item.category,
        description: item.description,
        price: item.price,
        prestigeValue: item.prestigeValue,
        modelAssetKey: item.slot,
        unlockRequirements: { minLevel: item.minLevel },
        isUniqueOwnership: true,
        isAvailable: true
      }
    });
  }
  console.log(`[seed-lifestyle] Synced ${LIFESTYLE_ITEMS.length} lifestyle marketplace items.`);
}

main()
  .catch((err) => {
    console.error('[seed-lifestyle] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
