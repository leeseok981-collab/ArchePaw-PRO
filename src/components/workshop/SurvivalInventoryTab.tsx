import React, { useEffect, useState } from 'react';
import { Hammer, Sprout, Utensils } from 'lucide-react';
import {
  ArmorId,
  ARMORS_CATALOG,
  FOOD_CATALOG,
  FoodId,
  HudSnapshot,
  JewelId,
  SEED_CATALOG,
  WeaponId,
  WEAPONS_CATALOG,
} from '../../game/types';
import { CraftItemArt } from '../CraftItemArt';
import { MoonJewelMasteryPanel } from './MoonJewelMasteryPanel';
import { MATERIAL_META, MATERIAL_ORDER } from './workshopTypes';

type FurnitureKind = 'workbench' | 'cooking_counter';

const FURNITURE_BAG_ITEMS: Array<{
  kind: FurnitureKind;
  name: string;
  costHint: string;
  description: string;
}> = [
  {
    kind: 'workbench',
    name: '모험가 제작대',
    costHint: '원목 2 · 석재 3',
    description: '설치 후 F키로 무기·도구·방어구·물약을 제작합니다.',
  },
  {
    kind: 'cooking_counter',
    name: '요리 조리대',
    costHint: '원목 2 · 석재 2',
    description: '설치 후 F키로 작물과 식재료 요리를 조리합니다.',
  },
];

interface SurvivalInventoryTabProps {
  hud: HudSnapshot;
  onUsePotion: () => void;
  onEatFood?: (foodId?: FoodId) => void;
  onEquipWeapon: (id: WeaponId) => void;
  onEquipArmor: (id: ArmorId) => void;
  onEquipJewel?: (socketIndex: number, jewelId: JewelId) => void;
  onUnequipJewel?: (socketIndex: number) => void;
  onStartPlaceInventoryHousing?: (kind: FurnitureKind) => void;
}

export const SurvivalInventoryTab: React.FC<SurvivalInventoryTabProps> = React.memo(
  ({
    hud,
    onUsePotion,
    onEatFood,
    onEquipWeapon,
    onEquipArmor,
    onEquipJewel,
    onUnequipJewel,
    onStartPlaceInventoryHousing,
  }) => {
    const [contextMenu, setContextMenu] = useState<{
      kind: FurnitureKind;
      x: number;
      y: number;
    } | null>(null);

    useEffect(() => {
      if (!contextMenu) return;
      const close = () => setContextMenu(null);
      window.addEventListener('click', close);
      return () => window.removeEventListener('click', close);
    }, [contextMenu]);

    return (
      <div
        className="p-4 sm:p-5 space-y-5 overflow-y-auto flex-1 bg-[#141517]"
        onClick={() => setContextMenu(null)}
      >
        {/* Furniture Inventory (Right-Click -> Place Translucent Preview) */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2">
              <div className="w-[3px] h-4 bg-[#38f2c8] rounded-full" />
              <Hammer className="w-3.5 h-3.5 text-[#38f2c8]" />
              <span className="text-xs font-bold text-[#e2e8f0]">
                보관 가구 (우클릭 → 설치)
              </span>
            </div>
            <span className="text-[11px] text-[#94a3b8]">
              하우징(5단계) 제작 후 캐내면 가방에 보관됩니다 · 우클릭 후 [설치] 클릭
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {FURNITURE_BAG_ITEMS.map((item) => {
              const count = hud.inventory[item.kind] ?? 0;
              return (
                <div
                  key={item.kind}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setContextMenu({
                      kind: item.kind,
                      x: Math.min(e.clientX, window.innerWidth - 190),
                      y: Math.min(e.clientY, window.innerHeight - 130),
                    });
                  }}
                  title="우클릭하여 [설치] 메뉴 열기"
                  className={`flex items-center justify-between gap-3 p-3 rounded-lg border transition-colors select-none ${
                    count > 0
                      ? 'bg-[#172329] hover:bg-[#1d2c33] border-[#38f2c8]/45 cursor-context-menu'
                      : 'bg-[#181a20] border-[#292d36] opacity-65'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CraftItemArt itemKey={item.kind} size={36} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#f8fafc] truncate">{item.name}</span>
                        <span className="text-[10px] font-mono-num text-[#94a3b8]">({item.costHint})</span>
                      </div>
                      <p className="text-[10px] text-[#94a3b8] truncate mt-0.5">{item.description}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`text-sm font-extrabold font-mono-num ${
                        count > 0 ? 'text-[#5df7d4]' : 'text-[#64748b]'
                      }`}
                    >
                      {count}개
                    </div>
                    <div className="text-[10px] text-[#7dd3fc]">
                      {count > 0 ? '우클릭 설치' : '미보유'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Seeds Bag (for Housing Farm Plot) */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2">
              <div className="w-[3px] h-4 bg-[#84cc16] rounded-full" />
              <Sprout className="w-3.5 h-3.5 text-[#84cc16]" />
              <span className="text-xs font-bold text-[#e2e8f0]">
                보유 농사 씨앗 ({SEED_CATALOG.length}종)
              </span>
            </div>
            <span className="text-[11px] text-[#94a3b8]">
              하우징 [농사 경작 토지]에 F키로 파종 · 물 주기 시 성장 2.1배
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {SEED_CATALOG.map((seed) => {
              const count = hud.inventory[seed.id] ?? 0;
              return (
                <div
                  key={seed.id}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded border ${
                    count > 0
                      ? 'bg-[#1a221b] border-[#84cc16]/35'
                      : 'bg-[#181a20] border-[#282c35] opacity-65'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <CraftItemArt itemKey={`seed:${seed.id}`} size={28} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#f8fafc] truncate">{seed.name}</div>
                      <div className="text-[10px] text-[#94a3b8] truncate">
                        수확 {seed.harvestMin}~{seed.harvestMax}개 · {seed.growthSeconds}초
                      </div>
                    </div>
                  </div>
                  <span
                    className="text-sm font-extrabold font-mono-num shrink-0"
                    style={{ color: count > 0 ? seed.accentHex : '#64748b' }}
                  >
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Raw Material & Loot Bag */}
        <div>
          <div className="flex items-center gap-2 mb-2.5">
            <div className="w-[3px] h-4 bg-[#f97316] rounded-full" />
            <span className="text-xs font-bold text-[#e2e8f0]">채집 재료 · 몬스터 전리품 가방</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {MATERIAL_ORDER.map((k) => (
              <div
                key={k}
                className="flex items-center justify-between gap-2.5 px-3 py-2.5 rounded bg-[#1c1e23] border border-[#2c3038]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <CraftItemArt itemKey={`mat:${k}`} size={28} />
                  <span className="text-xs font-semibold text-[#d1d5db] truncate">
                    {MATERIAL_META[k].label}
                  </span>
                </div>
                <span
                  className="text-sm font-extrabold font-mono-num"
                  style={{ color: MATERIAL_META[k].color }}
                >
                  {hud.inventory[k]}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between gap-2.5 px-3 py-2.5 rounded bg-[#142230] border border-[#38bdf8]/35">
              <div className="flex items-center gap-2 min-w-0">
                <CraftItemArt itemKey="mat:water_jewel" size={28} />
                <span className="text-xs font-semibold text-[#bae6fd] truncate">물 보석</span>
              </div>
              <span className="text-sm font-extrabold font-mono-num text-[#38bdf8]">
                {hud.inventory.water_jewel ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2.5 px-3 py-2.5 rounded bg-[#2e1414] border border-[#ef4444]/35">
              <div className="flex items-center gap-2 min-w-0">
                <CraftItemArt itemKey="mat:flame_stone" size={28} />
                <span className="text-xs font-semibold text-[#fca5a5] truncate">불의 돌</span>
              </div>
              <span className="text-sm font-extrabold font-mono-num text-[#ef4444]">
                {hud.inventory.flame_stone ?? 0}
              </span>
            </div>
            <button
              type="button"
              onClick={onUsePotion}
              disabled={hud.inventory.potion <= 0}
              className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded border transition-colors ${
                hud.inventory.potion > 0
                  ? 'bg-[#15281e] hover:bg-[#1b3628] border-[#22c55e]/50 cursor-pointer'
                  : 'bg-[#1c1e23] border-[#2c3038] opacity-55 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <CraftItemArt itemKey="potion" size={28} />
                <span className="text-xs font-semibold text-[#86efac] truncate">물약 사용</span>
              </div>
              <span className="text-sm font-extrabold font-mono-num text-[#4ade80]">
                {hud.inventory.potion}
              </span>
            </button>
          </div>
        </div>

        {/* Food Bag */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2">
              <div className="w-[3px] h-4 bg-[#fb923c] rounded-full" />
              <Utensils className="w-3.5 h-3.5 text-[#fb923c]" />
              <span className="text-xs font-bold text-[#e2e8f0]">
                보유 음식 · 배고픔 회복 ({FOOD_CATALOG.length}종)
              </span>
            </div>
            <span className="text-[11px] font-mono-num text-[#fdba74]">
              현재 포만감 {hud.hunger}/{hud.maxHunger}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {FOOD_CATALOG.map((food) => {
              const count = hud.inventory[food.id] ?? 0;
              return (
                <div
                  key={food.id}
                  className={`flex flex-col justify-between gap-2 p-2.5 rounded border transition-colors ${
                    count > 0
                      ? 'bg-[#1c1f26] border-[#343a46]'
                      : 'bg-[#17191e] border-[#252830] opacity-65'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CraftItemArt itemKey={`food:${food.id}`} size={26} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#f8fafc] truncate">{food.name}</div>
                        <div className="text-[10px] text-[#94a3b8] truncate">{food.sourceLabel}</div>
                      </div>
                    </div>
                    <span
                      className="text-sm font-extrabold font-mono-num shrink-0"
                      style={{ color: count > 0 ? food.colorHex : '#64748b' }}
                    >
                      {count}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/6">
                    <span className="text-[10px] font-mono-num text-[#cbd5e1]">
                      배고픔 +{food.hungerRestore}
                      {food.hpRestore > 0 ? ` · HP +${food.hpRestore}` : ''}
                    </span>
                    <button
                      type="button"
                      disabled={count <= 0}
                      onClick={() => onEatFood?.(food.id)}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors whitespace-nowrap ${
                        count > 0
                          ? 'bg-[#fb923c] hover:bg-[#fdba74] text-[#1a1107] cursor-pointer'
                          : 'bg-[#232730] text-[#64748b] cursor-not-allowed'
                      }`}
                    >
                      먹기
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Owned Weapons & Tools */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <div className="w-[3px] h-4 bg-[#f97316] rounded-full" />
              <span className="text-xs font-bold text-[#e2e8f0]">
                보유 도구 · 무기 ({hud.ownedWeapons.length}종)
              </span>
            </div>
            <span className="text-[11px] text-[#94a3b8]">
              새 무기·도구는 하우징 [모험가 제작대] 앞에서 F키로 제작
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {WEAPONS_CATALOG.filter((w) => hud.ownedWeapons.includes(w.id)).map((w) => {
              const active = hud.equippedWeapon === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onEquipWeapon(w.id)}
                  className={`flex items-center justify-between gap-2.5 p-2.5 rounded border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1a2730] border-[#38bdf8]'
                      : 'bg-[#1c1e23] hover:bg-[#24272e] border-[#2c3038]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CraftItemArt itemKey={w.id} size={36} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#f8fafc] truncate">{w.name}</div>
                      <div className="text-[10px] text-[#9ca3af] truncate">{w.specialtyLabel}</div>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-bold whitespace-nowrap ${
                      active ? 'text-[#38bdf8]' : 'text-[#9ca3af]'
                    }`}
                  >
                    {active ? '장착 중' : '장착'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Owned Armors */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <div className="w-[3px] h-4 bg-[#f97316] rounded-full" />
              <span className="text-xs font-bold text-[#e2e8f0]">
                보유 방어구 ({hud.ownedArmors.length}종 · 클릭해 3D 외형 즉시 변경)
              </span>
            </div>
            <span className="text-[11px] text-[#94a3b8]">
              새 방어구는 하우징 [모험가 제작대] 앞에서 F키로 제작
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {ARMORS_CATALOG.filter((a) => hud.ownedArmors.includes(a.id)).map((a) => {
              const active = hud.equippedArmor === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => onEquipArmor(a.id)}
                  className={`flex items-center justify-between gap-2.5 p-2.5 rounded border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1a2730] border-[#38bdf8]'
                      : 'bg-[#1c1e23] hover:bg-[#24272e] border-[#2c3038]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CraftItemArt itemKey={`armor:${a.id}`} accentHex={a.accentHex} size={36} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#f8fafc] truncate">{a.name}</div>
                      <div className="text-[10px] text-[#4ade80] font-mono-num">
                        HP +{a.bonusHp} · 감소 {Math.round(a.damageReduction * 100)}%
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-bold whitespace-nowrap ${
                      active ? 'text-[#38bdf8]' : 'text-[#9ca3af]'
                    }`}
                  >
                    {active ? '착용 중' : '착용'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Moon-Ring Jewel Mastery ("월륜 보석 마스터리") */}
        <MoonJewelMasteryPanel
          hud={hud}
          onEquipJewel={onEquipJewel}
          onUnequipJewel={onUnequipJewel}
        />

        {/* Right-Click Context Menu for Furniture Placement */}
        {contextMenu && (() => {
          const item = FURNITURE_BAG_ITEMS.find((f) => f.kind === contextMenu.kind);
          const count = hud.inventory[contextMenu.kind] ?? 0;
          return (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ left: contextMenu.x, top: contextMenu.y }}
              className="fixed z-[80] w-44 rounded-xl bg-[#101620] border border-[#38f2c8]/55 shadow-2xl p-1.5 space-y-1"
            >
              <div className="px-2.5 py-1 text-[11px] font-bold text-[#f8fafc] border-b border-white/10 truncate">
                {item?.name} ({count}개)
              </div>
              <button
                type="button"
                disabled={count <= 0}
                onClick={() => {
                  setContextMenu(null);
                  onStartPlaceInventoryHousing?.(contextMenu.kind);
                }}
                className={`w-full px-3 py-2 rounded-lg text-xs font-extrabold text-left transition-colors ${
                  count > 0
                    ? 'bg-[#38f2c8] hover:bg-[#5df7d4] text-[#081915] cursor-pointer'
                    : 'bg-[#1e2430] text-[#64748b] cursor-not-allowed'
                }`}
              >
                {count > 0 ? '설치 (반투명 미리보기)' : '보유 수량 부족'}
              </button>
              <button
                type="button"
                onClick={() => setContextMenu(null)}
                className="w-full px-3 py-1.5 rounded-lg text-[11px] text-[#94a3b8] hover:bg-white/6 text-left cursor-pointer"
              >
                닫기
              </button>
            </div>
          );
        })()}
      </div>
    );
  },
);
