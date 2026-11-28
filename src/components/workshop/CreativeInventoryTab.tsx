import React, { useEffect, useState } from 'react';
import { Hammer, Search, Sparkles, Sprout } from 'lucide-react';
import {
  ALL_CREATIVE_HOTBAR_OPTIONS,
  ArmorId,
  ARMORS_CATALOG,
  FOOD_CATALOG,
  FoodId,
  getHotbarOptionMeta,
  HotbarItemId,
  HudSnapshot,
  JEWEL_SOCKET_COUNT,
  JewelId,
  MATERIAL_ITEMS_CATALOG,
  SEED_CATALOG,
  SPAWN_EGGS_CATALOG,
  SpawnEggId,
  WEAPONS_CATALOG,
  WeaponId,
} from '../../game/types';
import { CraftItemArt } from '../CraftItemArt';
import { MoonJewelMasteryPanel } from './MoonJewelMasteryPanel';
import { CreativeInventoryCategory, renderCreativeItemArt } from './workshopTypes';

type FurnitureKind = 'workbench' | 'cooking_counter';

const CREATIVE_FURNITURE_LIST: Array<{
  kind: FurnitureKind;
  name: string;
  costHint: string;
  hint: string;
}> = [
  {
    kind: 'workbench',
    name: '모험가 제작대',
    costHint: '원목 2 · 석재 3',
    hint: '우클릭 → [설치]로 반투명 배치 · F키로 제작대 열기',
  },
  {
    kind: 'cooking_counter',
    name: '요리 조리대',
    costHint: '원목 2 · 석재 2',
    hint: '우클릭 → [설치]로 반투명 배치 · F키로 요리 조리대 열기',
  },
];

interface CreativeInventoryTabProps {
  hud: HudSnapshot;
  creativeCat: CreativeInventoryCategory;
  onChangeCat: (cat: CreativeInventoryCategory) => void;
  creativeSearch: string;
  onChangeSearch: (q: string) => void;
  targetSlotIndex: number;
  onSelectTargetSlot: (idx: number) => void;
  onAdvanceTargetSlot: () => void;
  filteredItems: typeof ALL_CREATIVE_HOTBAR_OPTIONS;
  onSetHotbarSlot?: (slotIndex: number, itemId: HotbarItemId) => void;
  onSpawnEgg?: (eggId: SpawnEggId) => void;
  onEquipWeapon: (id: WeaponId) => void;
  onEquipArmor: (id: ArmorId) => void;
  onEatFood?: (foodId?: FoodId) => void;
  onEquipJewel?: (socketIndex: number, jewelId: JewelId) => void;
  onUnequipJewel?: (socketIndex: number) => void;
  onStartPlaceInventoryHousing?: (kind: FurnitureKind) => void;
  onClose: () => void;
}

export const CreativeInventoryTab: React.FC<CreativeInventoryTabProps> = React.memo(
  ({
    hud,
    creativeCat,
    onChangeCat,
    creativeSearch,
    onChangeSearch,
    targetSlotIndex,
    onSelectTargetSlot,
    onAdvanceTargetSlot,
    filteredItems,
    onSetHotbarSlot,
    onSpawnEgg,
    onEquipWeapon,
    onEquipArmor,
    onEatFood,
    onEquipJewel,
    onUnequipJewel,
    onStartPlaceInventoryHousing,
    onClose,
  }) => {
    const equippedJewelCount = hud.jewelBonuses?.waterCount ?? 0;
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
      <div className="flex flex-col flex-1 min-h-0 bg-[#141517]" onClick={() => setContextMenu(null)}>
        {/* Top Bar: Creative Search + Category Filters */}
        <div className="px-4 sm:px-5 pt-3.5 pb-3 border-b border-[#25282e] space-y-2.5 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-[#f8fafc] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#67e8f9]" />
                <span>크리에이티브 전체 아이템 인벤토리</span>
                <span className="text-xs font-mono-num text-[#94a3b8]">
                  총 {ALL_CREATIVE_HOTBAR_OPTIONS.length}종 · 몹 생성알 {SPAWN_EGGS_CATALOG.length}종
                </span>
              </div>
              <p className="text-[11px] text-[#9ca3af] mt-0.5">
                단축 슬롯 배치 또는 가구 우클릭 → [설치]로 반투명 배치를 시작할 수 있습니다.
              </p>
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-[#9ca3af] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={creativeSearch}
                onChange={(e) => onChangeSearch(e.target.value)}
                placeholder="아이템·몬스터 이름 검색..."
                className="w-full pl-8 pr-3 py-1.5 rounded bg-[#1c1f26] border border-[#2f343f] text-xs text-[#f8fafc] placeholder-[#6b7280] focus:outline-none focus:border-[#67e8f9]"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(
              [
                { id: 'all', label: `전체 (${ALL_CREATIVE_HOTBAR_OPTIONS.length})` },
                { id: 'furniture', label: '가구·씨앗 (5)' },
                { id: 'jewel', label: `보석 슬롯 (${equippedJewelCount}/${JEWEL_SOCKET_COUNT})` },
                { id: 'egg', label: `몹 생성알 (${SPAWN_EGGS_CATALOG.length})` },
                { id: 'weapon', label: `무기·도구 (${WEAPONS_CATALOG.length})` },
                { id: 'armor', label: `방어구 (${ARMORS_CATALOG.length})` },
                { id: 'food', label: `음식 (${FOOD_CATALOG.length})` },
                { id: 'material', label: `재료 (${MATERIAL_ITEMS_CATALOG.length})` },
                { id: 'action', label: '기능·소모품' },
              ] as Array<{ id: CreativeInventoryCategory; label: string }>
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onChangeCat(cat.id)}
                className={`px-2.5 py-1.5 rounded text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  creativeCat === cat.id
                    ? 'bg-[#67e8f9] text-[#091820]'
                    : cat.id === 'furniture'
                      ? 'bg-[#142c29] hover:bg-[#1a3c37] text-[#5df7d4] border border-[#38f2c8]/40'
                      : cat.id === 'jewel'
                        ? 'bg-[#132535] hover:bg-[#1a334a] text-[#7dd3fc] border border-[#38bdf8]/45'
                        : 'bg-[#1c1f26] hover:bg-[#252a34] text-[#cbd5e1] border border-[#2c313c]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Creative Item Grid + Furniture + Moon-Ring Jewel Mastery */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {(creativeCat === 'furniture' || (creativeCat === 'all' && !creativeSearch.trim())) && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#5df7d4]">
                  <Hammer className="w-3.5 h-3.5" />
                  <span>보관 가구 (우클릭 → 설치) &amp; 농사 씨앗</span>
                </div>
                <span className="text-[11px] text-[#94a3b8]">
                  가구 우클릭 후 [설치] 버튼으로 반투명 배치 모드 시작
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CREATIVE_FURNITURE_LIST.map((f) => (
                  <div
                    key={f.kind}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setContextMenu({
                        kind: f.kind,
                        x: Math.min(e.clientX, window.innerWidth - 190),
                        y: Math.min(e.clientY, window.innerHeight - 130),
                      });
                    }}
                    title="우클릭하여 [설치] 메뉴 열기"
                    className="flex items-center justify-between gap-2.5 p-2.5 rounded-lg border bg-[#172329] hover:bg-[#1d2d35] border-[#38f2c8]/45 cursor-context-menu select-none"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CraftItemArt itemKey={f.kind} size={34} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#f8fafc] truncate">
                          {f.name} <span className="text-[10px] font-mono-num text-[#94a3b8]">({f.costHint})</span>
                        </div>
                        <div className="text-[10px] text-[#94a3b8] truncate">{f.hint}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono-num font-bold text-[#5df7d4] shrink-0">
                      ∞ (우클릭 설치)
                    </span>
                  </div>
                ))}
              </div>
              {creativeCat === 'furniture' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  {SEED_CATALOG.map((seed) => (
                    <div
                      key={seed.id}
                      className="flex items-center justify-between gap-2.5 p-2.5 rounded-lg border bg-[#19221b] border-[#84cc16]/35"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <CraftItemArt itemKey={`seed:${seed.id}`} size={28} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#f8fafc] truncate">{seed.name}</div>
                          <div className="text-[10px] text-[#94a3b8] truncate flex items-center gap-1">
                            <Sprout className="w-3 h-3 text-[#84cc16]" />
                            <span>{seed.description}</span>
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-mono-num font-bold text-[#bef264] shrink-0">∞</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {creativeCat === 'jewel' && (
            <MoonJewelMasteryPanel
              hud={hud}
              isCreative
              onEquipJewel={onEquipJewel}
              onUnequipJewel={onUnequipJewel}
            />
          )}
          {creativeCat !== 'jewel' && creativeCat !== 'furniture' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {filteredItems.map((opt) => {
                const placedSlotIdx = hud.hotbarSlots.indexOf(opt.id);
                const isEgg = opt.kind === 'egg' && opt.eggId;
                const isWeapon = opt.kind === 'weapon' && opt.weaponId;
                const isArmor = opt.kind === 'armor' && opt.armorId;
                const isFood = opt.kind === 'food' && opt.foodId;

                return (
                  <div
                    key={opt.id}
                    className={`flex items-center justify-between gap-2.5 p-2.5 rounded-lg border transition-colors ${
                      placedSlotIdx >= 0
                        ? 'bg-[#172530] border-[#67e8f9]/55'
                        : 'bg-[#1b1e25] hover:bg-[#222630] border-[#2c303a]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSetHotbarSlot?.(targetSlotIndex, opt.id);
                        onAdvanceTargetSlot();
                      }}
                      title={`클릭하여 [${targetSlotIndex + 1}]번 단축 슬롯에 배치`}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      {renderCreativeItemArt(opt.id, 34)}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-[#f8fafc] truncate">{opt.label}</span>
                          {placedSlotIdx >= 0 && (
                            <span className="text-[10px] font-mono-num font-bold text-[#67e8f9] shrink-0">
                              [{placedSlotIdx + 1}]
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#9ca3af] truncate">{opt.hint}</div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onSetHotbarSlot?.(targetSlotIndex, opt.id);
                          onAdvanceTargetSlot();
                        }}
                        className="px-2 py-1 rounded bg-[#273140] hover:bg-[#334155] text-[#facc15] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        슬롯 {targetSlotIndex + 1}
                      </button>
                      {isEgg && opt.eggId && (
                        <button
                          type="button"
                          onClick={() => {
                            onSpawnEgg?.(opt.eggId!);
                            onClose();
                          }}
                          className="px-2 py-1 rounded bg-[#facc15] hover:bg-[#fde047] text-[#171208] text-[10px] font-extrabold cursor-pointer whitespace-nowrap"
                        >
                          소환
                        </button>
                      )}
                      {isWeapon && opt.weaponId && (
                        <button
                          type="button"
                          onClick={() => onEquipWeapon(opt.weaponId!)}
                          className="px-2 py-1 rounded bg-[#1d3444] hover:bg-[#24445a] text-[#7dd3fc] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          장착
                        </button>
                      )}
                      {isArmor && opt.armorId && (
                        <button
                          type="button"
                          onClick={() => onEquipArmor(opt.armorId!)}
                          className="px-2 py-1 rounded bg-[#1d3444] hover:bg-[#24445a] text-[#7dd3fc] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          착용
                        </button>
                      )}
                      {isFood && opt.foodId && (
                        <button
                          type="button"
                          onClick={() => onEatFood?.(opt.foodId!)}
                          className="px-2 py-1 rounded bg-[#fb923c] hover:bg-[#fdba74] text-[#1a1107] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          먹기
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {creativeCat !== 'jewel' && creativeCat !== 'furniture' && filteredItems.length === 0 && (
            <div className="py-12 text-center text-xs text-[#9ca3af]">
              검색어와 일치하는 아이템이 없습니다.
            </div>
          )}
          {creativeCat === 'all' && (
            <MoonJewelMasteryPanel
              hud={hud}
              isCreative
              onEquipJewel={onEquipJewel}
              onUnequipJewel={onUnequipJewel}
            />
          )}
        </div>

        {/* Pinned Interactive 9-Slot Bottom Hotbar Target Selector */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#262a33] bg-[#101318] shrink-0">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold text-[#f8fafc]">
              하단 9칸 단축바 배치 대상:{' '}
              <span className="text-[#facc15] font-mono-num">[{targetSlotIndex + 1}번 슬롯]</span>
            </span>
            <span className="text-[11px] text-[#94a3b8]">
              슬롯을 선택하고 위 아이템을 클릭해 원하는 구성으로 채우세요
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5">
            {hud.hotbarSlots.map((slotItem, idx) => {
              const meta = getHotbarOptionMeta(slotItem);
              const active = targetSlotIndex === idx;
              return (
                <button
                  key={`creative-slot-${idx}`}
                  type="button"
                  onClick={() => onSelectTargetSlot(idx)}
                  className={`relative flex flex-col items-center justify-center px-1.5 py-2 rounded-lg border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#2a2414] border-[#facc15] shadow-[0_0_0_1px_rgba(250,204,21,0.45)]'
                      : 'bg-[#191e27] hover:bg-[#222936] border-white/10'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1.5 text-[10px] font-mono-num font-bold ${
                      active ? 'text-[#facc15]' : 'text-[#94a3b8]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="mt-1">{renderCreativeItemArt(slotItem, 24)}</div>
                  <span className="mt-1 text-[10px] font-semibold text-[#e2e8f0] truncate max-w-full">
                    {meta.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {contextMenu && (() => {
          const item = CREATIVE_FURNITURE_LIST.find((f) => f.kind === contextMenu.kind);
          return (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ left: contextMenu.x, top: contextMenu.y }}
              className="fixed z-[80] w-44 rounded-xl bg-[#101620] border border-[#38f2c8]/55 shadow-2xl p-1.5 space-y-1"
            >
              <div className="px-2.5 py-1 text-[11px] font-bold text-[#f8fafc] border-b border-white/10 truncate">
                {item?.name} (∞)
              </div>
              <button
                type="button"
                onClick={() => {
                  setContextMenu(null);
                  onStartPlaceInventoryHousing?.(contextMenu.kind);
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#38f2c8] hover:bg-[#5df7d4] text-[#081915] text-xs font-extrabold text-left cursor-pointer"
              >
                설치 (반투명 미리보기)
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
