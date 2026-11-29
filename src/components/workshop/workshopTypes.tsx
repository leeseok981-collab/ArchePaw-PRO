import React from 'react';
import { Sparkles } from 'lucide-react';
import {
  ArmorId,
  ARMORS_CATALOG,
  FOOD_CATALOG,
  FoodId,
  HotbarItemId,
  Inventory,
  MaterialItemId,
  MountType,
  SPAWN_EGGS_CATALOG,
  SpawnEggId,
  WeaponId,
} from '../../game/types';
import { CraftItemArt } from '../CraftItemArt';

export type WorkshopTab = 'forge' | 'armor' | 'inventory' | 'expand';
export type TopSection = 'inventory' | 'craft' | 'expand' | 'guide';
export type CraftCategoryFilter = 'all' | 'tool' | 'weapon' | 'armor' | 'consumable' | 'upgrade' | 'mount';
export type CreativeInventoryCategory =
  | 'all'
  | 'furniture'
  | 'jewel'
  | 'egg'
  | 'weapon'
  | 'armor'
  | 'food'
  | 'material'
  | 'action';

export type MaterialKey = 'wood' | 'stone' | 'iron' | 'crystal' | 'leather' | 'fang' | 'essence' | 'flame_stone';

export const MATERIAL_META: Record<MaterialKey, { label: string; color: string }> = {
  wood: { label: '원목', color: '#f3c37a' },
  stone: { label: '석재', color: '#e2e8f0' },
  iron: { label: '철광석', color: '#93c5fd' },
  crystal: { label: '마력 수정', color: '#67e8f9' },
  leather: { label: '가죽', color: '#fdba74' },
  fang: { label: '야수 송곳니', color: '#fef3c7' },
  essence: { label: '마력 정수', color: '#6ee7b7' },
  flame_stone: { label: '불의 돌', color: '#ef4444' },
};

export const MATERIAL_ORDER: MaterialKey[] = [
  'wood',
  'stone',
  'iron',
  'crystal',
  'leather',
  'fang',
  'essence',
  'flame_stone',
];

export interface CraftEntry {
  key: string;
  artKey: string;
  accentHex?: string;
  category: Exclude<CraftCategoryFilter, 'all'>;
  categoryLabel: string;
  name: string;
  subtitle: string;
  description: string;
  statLine: string;
  craftAmountText: string;
  cost: Partial<Record<MaterialKey, number>>;
  owned: boolean;
  equipped: boolean;
  maxed?: boolean;
  countBadge?: string;
  canCraft: boolean;
  actionType: 'weapon' | 'armor' | 'potion' | 'boots' | 'mount';
  mountType?: MountType;
  weaponId?: WeaponId;
  armorId?: ArmorId;
}

export function canAffordCost(inv: Inventory, c: Partial<Inventory>): boolean {
  return (
    inv.wood >= (c.wood ?? 0) &&
    inv.stone >= (c.stone ?? 0) &&
    inv.iron >= (c.iron ?? 0) &&
    inv.crystal >= (c.crystal ?? 0) &&
    inv.leather >= (c.leather ?? 0) &&
    inv.fang >= (c.fang ?? 0) &&
    inv.essence >= (c.essence ?? 0) &&
    (inv.flame_stone ?? 0) >= (c.flame_stone ?? 0)
  );
}

export function getMissingMaterials(
  inv: Inventory,
  cost: Partial<Record<MaterialKey, number>>,
): MaterialKey[] {
  return MATERIAL_ORDER.filter((k) => {
    const need = cost[k] ?? 0;
    return need > 0 && inv[k] < need;
  });
}

export function renderCreativeItemArt(itemId: HotbarItemId, size = 34): React.ReactNode {
  if (itemId.startsWith('egg:')) {
    const eggId = itemId.slice(4) as SpawnEggId;
    const egg = SPAWN_EGGS_CATALOG.find((e) => e.id === eggId);
    const base = egg?.accentHex || '#cbd5e1';
    const spot = egg?.secondaryHex || '#475569';
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M16 3.5C10.2 3.5 6.5 12.4 6.5 19.2C6.5 25.1 10.6 28.5 16 28.5C21.4 28.5 25.5 25.1 25.5 19.2C25.5 12.4 21.8 3.5 16 3.5Z"
          fill={base}
          stroke="#ffffff"
          strokeOpacity="0.55"
          strokeWidth="1.6"
        />
        <circle cx="12.6" cy="14.6" r="2.8" fill={spot} />
        <circle cx="19.4" cy="19.6" r="3.2" fill={spot} />
        <circle cx="14.2" cy="23.2" r="1.9" fill={spot} />
        <ellipse cx="12.4" cy="9.8" rx="1.9" ry="3" fill="#ffffff" fillOpacity="0.34" />
      </svg>
    );
  }
  if (itemId.startsWith('weapon:')) {
    return <CraftItemArt itemKey={itemId.slice(7)} size={size} />;
  }
  if (itemId.startsWith('armor:')) {
    const aId = itemId.slice(6) as ArmorId;
    const armor = ARMORS_CATALOG.find((a) => a.id === aId);
    return <CraftItemArt itemKey={itemId} accentHex={armor?.accentHex} size={size} />;
  }
  if (itemId.startsWith('material:')) {
    const mId = itemId.slice(9) as MaterialItemId;
    return <CraftItemArt itemKey={`mat:${mId}`} size={size} />;
  }
  if (itemId.startsWith('food:')) {
    const fId = itemId.slice(5) as FoodId;
    const food = FOOD_CATALOG.find((f) => f.id === fId);
    return (
      <span
        className="rounded-md flex items-center justify-center shrink-0 border border-white/15"
        style={{ width: size, height: size, backgroundColor: `${food?.colorHex || '#fb923c'}28` }}
      >
        <span
          className="w-3.5 h-3.5 rounded-full shadow-sm"
          style={{ backgroundColor: food?.colorHex || '#fb923c' }}
        />
      </span>
    );
  }
  if (itemId === 'action:potion') {
    return <CraftItemArt itemKey="potion" size={size} />;
  }
  return (
    <span
      className="rounded-md flex items-center justify-center shrink-0 bg-[#232935] border border-white/10 text-[#facc15]"
      style={{ width: size, height: size }}
    >
      <Sparkles className="w-4 h-4" />
    </span>
  );
}
