import React, { useCallback, useMemo, useState } from 'react';
import { LogOut, X } from 'lucide-react';
import {
  ALL_CREATIVE_HOTBAR_OPTIONS,
  ArmorId,
  ARMORS_CATALOG,
  FoodId,
  getClassSpec,
  HotbarItemId,
  HudSnapshot,
  JewelId,
  MOUNT_CATALOG,
  MountType,
  SpawnEggId,
  WeaponId,
  WEAPONS_CATALOG,
  WORLD_TIERS,
} from '../game/types';
import { CraftingBenchTab } from './workshop/CraftingBenchTab';
import { CreativeInventoryTab } from './workshop/CreativeInventoryTab';
import { SurvivalInventoryTab } from './workshop/SurvivalInventoryTab';
import { GuideAndSaveTab, WorldExpandTab } from './workshop/WorldExpandAndGuideTab';
import {
  canAffordCost,
  CraftCategoryFilter,
  CraftEntry,
  CreativeInventoryCategory,
  MaterialKey,
  TopSection,
  WorkshopTab,
} from './workshop/workshopTypes';

export type { WorkshopTab };

interface WorkshopModalProps {
  mode: 'workshop' | 'pause';
  initialTab: WorkshopTab;
  hud: HudSnapshot;
  onClose: () => void;
  onSwitchTab: (tab: WorkshopTab) => void;
  onForgeWeapon: (id: WeaponId) => void;
  onEquipWeapon: (id: WeaponId) => void;
  onCraftArmor: (id: ArmorId) => void;
  onEquipArmor: (id: ArmorId) => void;
  onCraftPotion: () => void;
  onCraftMount?: (type: MountType) => void;
  onUsePotion: () => void;
  onEatFood?: (foodId?: FoodId) => void;
  onSetHotbarSlot?: (slotIndex: number, itemId: HotbarItemId) => void;
  onSpawnEgg?: (eggId: SpawnEggId) => void;
  onUpgradeBoots: () => void;
  onExpandWorld: () => void;
  onSaveGame: () => void;
  onLoadGame: () => void;
  onResetWorld: () => void;
  onExportSave: () => void;
  onImportSave: (jsonText: string) => void;
  onOpenSettings?: () => void;
  onOpenMultiplayer?: () => void;
  onReturnToTitle?: () => void;
  onEquipJewel?: (socketIndex: number, jewelId: JewelId) => void;
  onUnequipJewel?: (socketIndex: number) => void;
  onStartPlaceInventoryHousing?: (kind: 'workbench' | 'cooking_counter') => void;
}

const POTION_COST: Partial<Record<MaterialKey, number>> = { essence: 1, wood: 1 };

export const WorkshopModal: React.FC<WorkshopModalProps> = ({
  mode,
  initialTab,
  hud,
  onClose,
  onSwitchTab,
  onForgeWeapon,
  onEquipWeapon,
  onCraftArmor,
  onEquipArmor,
  onCraftPotion,
  onCraftMount,
  onUsePotion,
  onEatFood,
  onSetHotbarSlot,
  onSpawnEgg,
  onUpgradeBoots,
  onExpandWorld,
  onSaveGame,
  onLoadGame,
  onResetWorld,
  onExportSave,
  onImportSave,
  onOpenSettings,
  onOpenMultiplayer,
  onReturnToTitle,
  onEquipJewel,
  onUnequipJewel,
  onStartPlaceInventoryHousing,
}) => {
  const isWorkbenchSession = mode === 'workshop' && (initialTab === 'forge' || initialTab === 'armor');
  const [guideOverride, setGuideOverride] = useState<boolean>(mode === 'pause');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CraftCategoryFilter>(
    initialTab === 'armor' ? 'armor' : 'all',
  );
  const [craftableOnly, setCraftableOnly] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string>('');
  const [creativeCat, setCreativeCat] = useState<CreativeInventoryCategory>('all');
  const [creativeSearch, setCreativeSearch] = useState('');
  const [targetSlotIndex, setTargetSlotIndex] = useState<number>(0);

  const isCreative = hud.gameMode === 'creative';

  const activeSection: TopSection = isWorkbenchSession
    ? 'craft'
    : guideOverride
      ? 'guide'
      : initialTab === 'expand'
        ? 'expand'
        : 'inventory';

  const selectTopSection = useCallback(
    (sec: TopSection) => {
      if (sec === 'guide') {
        setGuideOverride(true);
        return;
      }
      setGuideOverride(false);
      if (sec === 'expand') onSwitchTab('expand');
      else onSwitchTab('inventory');
    },
    [onSwitchTab],
  );

  const classSpec = getClassSpec(hud.playerClass);

  const bootsCost = useMemo<Partial<Record<MaterialKey, number>>>(
    () =>
      hud.upgrades.bootsLevel === 1
        ? { wood: 3, stone: 3 }
        : { wood: 6, stone: 4, iron: 3 },
    [hud.upgrades.bootsLevel],
  );

  const canUpgradeBoots =
    hud.upgrades.bootsLevel < 3 && canAffordCost(hud.inventory, bootsCost);
  const canCraftPotion = canAffordCost(hud.inventory, POTION_COST);

  const nextTier = hud.worldTier < WORLD_TIERS.length ? WORLD_TIERS[hud.worldTier] : null;
  const canExpand =
    !!nextTier &&
    hud.inventory.wood >= nextTier.unlockCost.wood &&
    hud.inventory.stone >= nextTier.unlockCost.stone &&
    hud.inventory.iron >= nextTier.unlockCost.iron &&
    hud.inventory.crystal >= nextTier.unlockCost.crystal;

  const creativeFilteredItems = useMemo(() => {
    const q = creativeSearch.trim().toLowerCase();
    return ALL_CREATIVE_HOTBAR_OPTIONS.filter((opt) => {
      if (creativeCat !== 'all' && opt.kind !== creativeCat) return false;
      if (!q) return true;
      return (
        opt.label.toLowerCase().includes(q) ||
        opt.shortLabel.toLowerCase().includes(q) ||
        opt.hint.toLowerCase().includes(q)
      );
    });
  }, [creativeCat, creativeSearch]);

  const craftEntries = useMemo<CraftEntry[]>(() => {
    const list: CraftEntry[] = [];

    const visibleWeapons = WEAPONS_CATALOG.filter(
      (w) => !w.classId || w.classId === hud.playerClass || hud.ownedWeapons.includes(w.id),
    );

    for (const w of visibleWeapons) {
      const isTool = w.category === 'axe' || w.category === 'pickaxe';
      const owned = hud.ownedWeapons.includes(w.id);
      const equipped = hud.equippedWeapon === w.id;
      const canCraft = !owned && canAffordCost(hud.inventory, w.cost);
      list.push({
        key: `weapon:${w.id}`,
        artKey: w.id,
        accentHex: classSpec.accentHex,
        category: isTool ? 'tool' : 'weapon',
        categoryLabel: isTool ? '도구' : '무기',
        name: w.name,
        subtitle: w.specialtyLabel,
        description: w.description,
        statLine: `공격력 ${w.monsterDamage} · 벌목 ${w.treeDamage} · 채광 ${w.rockDamage}${w.attackRange ? ` · 사거리 ${w.attackRange.toFixed(1)}m` : ''}${w.critBonus ? ` · 치명 +${Math.round(w.critBonus * 100)}%` : ''}`,
        craftAmountText: '×1 제작',
        cost: w.cost as Partial<Record<MaterialKey, number>>,
        owned,
        equipped,
        countBadge: equipped ? '장착' : owned ? '보유' : undefined,
        canCraft,
        actionType: 'weapon',
        weaponId: w.id,
      });
    }

    const visibleArmors = ARMORS_CATALOG.filter(
      (a) => !a.classId || a.classId === hud.playerClass || hud.ownedArmors.includes(a.id),
    );
    for (const a of visibleArmors) {
      const owned = hud.ownedArmors.includes(a.id);
      const equipped = hud.equippedArmor === a.id;
      const canCraft = !owned && canAffordCost(hud.inventory, a.cost);
      const drPct = Math.round(a.damageReduction * 100);
      list.push({
        key: `armor:${a.id}`,
        artKey: `armor:${a.id}`,
        accentHex: a.accentHex,
        category: 'armor',
        categoryLabel: '방어구',
        name: a.name,
        subtitle: `${a.tierLabel} · 3D 외형 즉시 반영`,
        description: a.description,
        statLine: `최대 HP +${a.bonusHp} · 피해 감소 ${drPct}%${a.bonusStamina > 0 ? ` · 기력 +${a.bonusStamina}` : ''}`,
        craftAmountText: '×1 제작',
        cost: a.cost as Partial<Record<MaterialKey, number>>,
        owned,
        equipped,
        countBadge: equipped ? '착용' : owned ? '보유' : undefined,
        canCraft,
        actionType: 'armor',
        armorId: a.id,
      });
    }

    list.push({
      key: 'consumable:potion',
      artKey: 'potion',
      accentHex: '#4ade80',
      category: 'consumable',
      categoryLabel: '물품',
      name: '치유 물약',
      subtitle: '전투·탐험용 즉시 회복 물품',
      description: '마시면 체력(HP)과 기력을 즉시 크게 회복합니다. 시련의 탑 보스전에 필수입니다.',
      statLine: `HP +50 · 기력 +40 회복 · 보유 ×${hud.inventory.potion}`,
      craftAmountText: '×2 제작',
      cost: POTION_COST,
      owned: false,
      equipped: false,
      countBadge: hud.inventory.potion > 0 ? `×${hud.inventory.potion}` : undefined,
      canCraft: canCraftPotion,
      actionType: 'potion',
    });

    list.push({
      key: 'upgrade:boots',
      artKey: 'boots',
      accentHex: '#f59e0b',
      category: 'upgrade',
      categoryLabel: '강화',
      name: `개척자 장화 (Lv.${hud.upgrades.bootsLevel}/3)`,
      subtitle: '기동력 · 수영 · 점프 강화',
      description: '이동 속도와 달리기 속도를 높이고 점프 도약력과 최대 기력을 영구히 상승시킵니다.',
      statLine:
        hud.upgrades.bootsLevel >= 3
          ? '최대 강화 완료 · 이동·도약·기력 보너스 활성'
          : `다음 단계 Lv.${hud.upgrades.bootsLevel + 1} · 기동력 + 최대 기력 증가`,
      craftAmountText: '×1 강화',
      cost: hud.upgrades.bootsLevel >= 3 ? {} : bootsCost,
      owned: hud.upgrades.bootsLevel >= 3,
      equipped: false,
      maxed: hud.upgrades.bootsLevel >= 3,
      countBadge: `Lv.${hud.upgrades.bootsLevel}`,
      canCraft: canUpgradeBoots,
      actionType: 'boots',
    });

    // Mount Saddles (탈것 안장 제작 및 해금)
    const mountCosts: Record<MountType, Partial<Record<MaterialKey, number>>> = {
      frost_wolf: { leather: 4, fang: 2, essence: 1 },
      white_tiger: { leather: 6, fang: 4, essence: 2 },
      shadow_horse: { leather: 3, wood: 4, iron: 2 },
      golden_stag: { leather: 5, crystal: 3, essence: 2 },
    };

    for (const m of MOUNT_CATALOG) {
      const cost = mountCosts[m.id];
      const owned = (hud.unlockedMounts ?? []).includes(m.id);
      const equipped = Boolean(hud.isMounted && hud.mountType === m.id);
      const canCraft = !owned && canAffordCost(hud.inventory, cost);

      list.push({
        key: `mount:${m.id}`,
        artKey: `mount:${m.id}`,
        accentHex: m.accentHex,
        category: 'mount',
        categoryLabel: '탈것',
        name: `${m.name} 안장`,
        subtitle: `이동 속도 ${m.speedLabel} · ${m.howToObtain}`,
        description: `${m.description}\n제작 완료 시 단축키 Y 또는 탈것 버튼을 통해 언제든 즉시 소환 및 탑승할 수 있습니다.`,
        statLine: `이동 속도 ${m.speedLabel} · 단축키 Y 즉시 탑승`,
        craftAmountText: '안장 제작 & 해금',
        cost,
        owned,
        equipped,
        countBadge: equipped ? '탑승중' : owned ? '길들임' : undefined,
        canCraft,
        actionType: 'mount',
        mountType: m.id,
      });
    }

    return list;
  }, [
    hud.playerClass,
    hud.ownedWeapons,
    hud.equippedWeapon,
    hud.inventory,
    hud.ownedArmors,
    hud.equippedArmor,
    hud.upgrades.bootsLevel,
    classSpec.accentHex,
    canCraftPotion,
    canUpgradeBoots,
    bootsCost,
    hud.unlockedMounts,
    hud.isMounted,
    hud.mountType,
  ]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return craftEntries.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      if (craftableOnly && !entry.canCraft) return false;
      if (
        q &&
        !entry.name.toLowerCase().includes(q) &&
        !entry.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [craftEntries, categoryFilter, craftableOnly, searchQuery]);

  const readyCount = useMemo(
    () => craftEntries.filter((e) => e.canCraft).length,
    [craftEntries],
  );

  const selectedEntry = useMemo(() => {
    const found =
      filteredEntries.find((e) => e.key === selectedKey) ||
      craftEntries.find((e) => e.key === selectedKey);
    return found || filteredEntries[0] || craftEntries[0];
  }, [filteredEntries, craftEntries, selectedKey]);

  const groupedSections = useMemo(() => {
    const order: Array<{ id: Exclude<CraftCategoryFilter, 'all'>; label: string }> = [
      { id: 'tool', label: '도구' },
      { id: 'weapon', label: '무기' },
      { id: 'armor', label: '방어구' },
      { id: 'mount', label: '탈것' },
      { id: 'consumable', label: '물품' },
      { id: 'upgrade', label: '강화' },
    ];
    return order
      .map((sec) => ({
        ...sec,
        items: filteredEntries.filter((e) => e.category === sec.id),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [filteredEntries]);

  const handlePrimaryCraftAction = useCallback(
    (entry: CraftEntry) => {
      if (entry.actionType === 'weapon' && entry.weaponId) {
        if (entry.owned) {
          if (!entry.equipped) onEquipWeapon(entry.weaponId);
        } else if (entry.canCraft) {
          onForgeWeapon(entry.weaponId);
        }
      } else if (entry.actionType === 'armor' && entry.armorId) {
        if (entry.owned) {
          if (!entry.equipped) onEquipArmor(entry.armorId);
        } else if (entry.canCraft) {
          onCraftArmor(entry.armorId);
        }
      } else if (entry.actionType === 'potion') {
        if (entry.canCraft) onCraftPotion();
      } else if (entry.actionType === 'boots') {
        if (entry.canCraft) onUpgradeBoots();
      } else if (entry.actionType === 'mount' && entry.mountType) {
        if (entry.canCraft && onCraftMount) onCraftMount(entry.mountType);
      }
    },
    [onEquipWeapon, onForgeWeapon, onEquipArmor, onCraftArmor, onCraftPotion, onUpgradeBoots, onCraftMount],
  );

  const handleToggleCraftableOnly = useCallback(() => {
    setCraftableOnly((v) => !v);
  }, []);

  const handleAdvanceTargetSlot = useCallback(() => {
    setTargetSlotIndex((prev) => (prev + 1) % 9);
  }, []);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#090a0c]/84 p-[clamp(8px,2vw,18px)] animate-ui-backdrop"
      style={{
        paddingTop: 'max(clamp(8px,2vw,18px), env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(clamp(8px,2vw,18px), env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'max(clamp(8px,2vw,18px), env(safe-area-inset-left, 0px))',
        paddingRight: 'max(clamp(8px,2vw,18px), env(safe-area-inset-right, 0px))',
      }}
      onClick={onClose}
    >
      <div
        className="w-[min(95vw,1040px)] max-h-[88dvh] flex flex-col rounded-lg bg-[#141517] border border-[#2a2d33] border-t-[3px] border-t-[#f97316] shadow-2xl overflow-hidden text-[#f1f5f9] animate-ui-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOP NAVIGATION BAR (Workbench-only header vs Inventory/Expand/Guide bar without Crafting tab) */}
        {isWorkbenchSession ? (
          <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 bg-[#121315] border-b border-[#25282e] shrink-0">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#f8fafc]">
                모험가 제작대 · 무기 · 도구 · 방어구 제작
              </h2>
              <p className="text-[11px] text-[#94a3b8] mt-0.5">
                하우징에 설치된 제작대에서만 새로운 장비와 물약을 제작할 수 있습니다. (좌클릭 3회 채집 시 가방으로 회수)
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded bg-[#25282e] hover:bg-[#352326] border border-[#353942] hover:border-[#f87171]/50 font-bold text-xs sm:text-sm text-[#e2e8f0] hover:text-[#fecaca] transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5"
            >
              <X className="w-4 h-4" />
              <span>닫기</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2 px-3 sm:px-4 pt-3 pb-2.5 bg-[#121315] border-b border-[#25282e] shrink-0">
            <button
              type="button"
              onClick={() => selectTopSection('inventory')}
              className={`h-11 sm:h-12 rounded font-bold text-xs sm:text-sm tracking-tight transition-colors cursor-pointer whitespace-nowrap border ${
                activeSection === 'inventory'
                  ? 'bg-gradient-to-b from-[#f97316] to-[#ea580c] border-[#fb923c] text-[#110c08] shadow'
                  : 'bg-[#25282e] hover:bg-[#2f333b] border-[#353942] text-[#e2e8f0]'
              }`}
            >
              인벤토리
            </button>

            <button
              type="button"
              onClick={() => selectTopSection('expand')}
              className={`relative h-11 sm:h-12 rounded font-bold text-xs sm:text-sm tracking-tight transition-colors cursor-pointer whitespace-nowrap border ${
                activeSection === 'expand'
                  ? 'bg-gradient-to-b from-[#f97316] to-[#ea580c] border-[#fb923c] text-[#110c08] shadow'
                  : 'bg-[#25282e] hover:bg-[#2f333b] border-[#353942] text-[#e2e8f0]'
              }`}
            >
              <span>월드 확장 ({hud.worldTier}/10)</span>
              {canExpand && activeSection !== 'expand' && (
                <span className="absolute -top-1.5 right-1.5 px-1.5 py-0.2 rounded bg-[#22c55e] text-[#052e16] text-[9px] font-extrabold">
                  가능
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => selectTopSection('guide')}
              className={`h-11 sm:h-12 rounded font-bold text-xs sm:text-sm tracking-tight transition-colors cursor-pointer whitespace-nowrap border ${
                activeSection === 'guide'
                  ? 'bg-gradient-to-b from-[#f97316] to-[#ea580c] border-[#fb923c] text-[#110c08] shadow'
                  : 'bg-[#25282e] hover:bg-[#2f333b] border-[#353942] text-[#e2e8f0]'
              }`}
            >
              가이드 · 저장
            </button>

            <button
              type="button"
              onClick={onClose}
              className="h-11 sm:h-12 rounded bg-[#25282e] hover:bg-[#352326] border border-[#353942] hover:border-[#f87171]/50 font-bold text-xs sm:text-sm text-[#e2e8f0] hover:text-[#fecaca] transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1"
            >
              <X className="w-4 h-4 hidden sm:block" />
              <span>닫기</span>
            </button>
          </div>
        )}

        {/* SECTION 1: CRAFTING WORKBENCH (Only when opened via placed housing workbench) */}
        {activeSection === 'craft' && (
          <CraftingBenchTab
            inventory={hud.inventory}
            classSpec={classSpec}
            searchQuery={searchQuery}
            onChangeSearch={setSearchQuery}
            categoryFilter={categoryFilter}
            onChangeCategory={setCategoryFilter}
            craftableOnly={craftableOnly}
            onToggleCraftableOnly={handleToggleCraftableOnly}
            readyCount={readyCount}
            groupedSections={groupedSections}
            selectedEntry={selectedEntry}
            onSelectKey={setSelectedKey}
            onPrimaryCraftAction={handlePrimaryCraftAction}
          />
        )}

        {/* SECTION 2A: CREATIVE INVENTORY */}
        {activeSection === 'inventory' && isCreative && (
          <CreativeInventoryTab
            hud={hud}
            creativeCat={creativeCat}
            onChangeCat={setCreativeCat}
            creativeSearch={creativeSearch}
            onChangeSearch={setCreativeSearch}
            targetSlotIndex={targetSlotIndex}
            onSelectTargetSlot={setTargetSlotIndex}
            onAdvanceTargetSlot={handleAdvanceTargetSlot}
            filteredItems={creativeFilteredItems}
            onSetHotbarSlot={onSetHotbarSlot}
            onSpawnEgg={onSpawnEgg}
            onEquipWeapon={onEquipWeapon}
            onEquipArmor={onEquipArmor}
            onEatFood={onEatFood}
            onEquipJewel={onEquipJewel}
            onUnequipJewel={onUnequipJewel}
            onStartPlaceInventoryHousing={onStartPlaceInventoryHousing}
            onClose={onClose}
          />
        )}

        {/* SECTION 2B: SURVIVAL INVENTORY */}
        {activeSection === 'inventory' && !isCreative && (
          <SurvivalInventoryTab
            hud={hud}
            onUsePotion={onUsePotion}
            onEatFood={onEatFood}
            onEquipWeapon={onEquipWeapon}
            onEquipArmor={onEquipArmor}
            onEquipJewel={onEquipJewel}
            onUnequipJewel={onUnequipJewel}
            onStartPlaceInventoryHousing={onStartPlaceInventoryHousing}
          />
        )}

        {/* SECTION 3: WORLD EXPAND */}
        {activeSection === 'expand' && (
          <WorldExpandTab
            hud={hud}
            canExpand={canExpand}
            onExpandWorld={onExpandWorld}
            onClose={onClose}
          />
        )}

        {/* SECTION 4: GUIDE & SAVE MANAGEMENT */}
        {activeSection === 'guide' && (
          <GuideAndSaveTab
            hud={hud}
            onSaveGame={onSaveGame}
            onLoadGame={onLoadGame}
            onResetWorld={onResetWorld}
            onExportSave={onExportSave}
            onImportSave={onImportSave}
            onOpenSettings={onOpenSettings}
            onOpenMultiplayer={onOpenMultiplayer}
            onReturnToTitle={onReturnToTitle}
            onClose={onClose}
          />
        )}

        {/* Quick Pause Bar when viewing other tabs during pause */}
        {mode === 'pause' && activeSection !== 'guide' && onReturnToTitle && (
          <div className="shrink-0 px-4 py-2.5 bg-[#101216] border-t border-[#262a33] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onReturnToTitle}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#2a1d24] hover:bg-[#3b2630] border border-[#f87171]/40 text-[#fecaca] font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 text-[#f87171]" />
              <span>메인 메뉴로 나가기</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded bg-[#f97316] hover:bg-[#fb923c] text-[#110c08] font-extrabold text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              계속 플레이하기
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
