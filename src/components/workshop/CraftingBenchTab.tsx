import React from 'react';
import { AlertCircle, Check, Hammer, Search } from 'lucide-react';
import { Inventory, PlayerClassSpec } from '../../game/types';
import { CraftItemArt } from '../CraftItemArt';
import {
  CraftCategoryFilter,
  CraftEntry,
  getMissingMaterials,
  MATERIAL_META,
  MATERIAL_ORDER,
} from './workshopTypes';

interface CraftingBenchTabProps {
  inventory: Inventory;
  classSpec: PlayerClassSpec;
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  categoryFilter: CraftCategoryFilter;
  onChangeCategory: (cat: CraftCategoryFilter) => void;
  craftableOnly: boolean;
  onToggleCraftableOnly: () => void;
  readyCount: number;
  groupedSections: Array<{
    id: Exclude<CraftCategoryFilter, 'all'>;
    label: string;
    items: CraftEntry[];
  }>;
  selectedEntry: CraftEntry | undefined;
  onSelectKey: (key: string) => void;
  onPrimaryCraftAction: (entry: CraftEntry) => void;
}

export const CraftingBenchTab: React.FC<CraftingBenchTabProps> = React.memo(
  ({
    inventory,
    classSpec,
    searchQuery,
    onChangeSearch,
    categoryFilter,
    onChangeCategory,
    craftableOnly,
    onToggleCraftableOnly,
    readyCount,
    groupedSections,
    selectedEntry,
    onSelectKey,
    onPrimaryCraftAction,
  }) => {
    const selectedCostEntries = selectedEntry
      ? MATERIAL_ORDER.filter((k) => (selectedEntry.cost[k] ?? 0) > 0).map((k) => ({
          key: k,
          need: selectedEntry.cost[k] ?? 0,
          have: inventory[k],
        }))
      : [];
    const selectedMissing = selectedEntry
      ? getMissingMaterials(inventory, selectedEntry.cost)
      : [];

    return (
      <div className="flex flex-col flex-1 min-h-0">
        {/* Search & Category Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-[#16181c] border-b border-[#25282e] shrink-0">
          <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
            <label className="relative flex items-center w-full sm:w-48 shrink-0">
              <Search className="w-3.5 h-3.5 text-[#9ca3af] absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onChangeSearch(e.target.value)}
                placeholder="검색"
                aria-label="제작 아이템 검색"
                className="w-full h-9 pl-8 pr-2.5 rounded bg-[#0f1012] border border-[#2d3139] focus:border-[#f97316] focus:outline-none text-xs text-[#f8fafc] placeholder:text-[#6b7280]"
              />
            </label>

            {(
              [
                { id: 'all', label: '전체' },
                { id: 'tool', label: '도구' },
                { id: 'weapon', label: '무기' },
                { id: 'armor', label: '방어구' },
                { id: 'mount', label: '탈것' },
                { id: 'consumable', label: '물품' },
                { id: 'upgrade', label: '강화' },
              ] as Array<{ id: CraftCategoryFilter; label: string }>
            ).map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onChangeCategory(cat.id)}
                  className={`h-9 px-3 rounded text-xs font-bold transition-colors cursor-pointer whitespace-nowrap border ${
                    active
                      ? 'bg-[#f97316] border-[#fb923c] text-[#110c08]'
                      : 'bg-[#22252b] hover:bg-[#2b2f37] border-[#323640] text-[#d1d5db]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleCraftableOnly}
            className={`h-9 px-3.5 rounded text-xs font-bold transition-colors cursor-pointer whitespace-nowrap border ${
              craftableOnly
                ? 'bg-[#153121] border-[#22c55e] text-[#4ade80]'
                : 'bg-[#22252b] hover:bg-[#2b2f37] border-[#323640] text-[#cbd5e1]'
            }`}
          >
            제작 가능 ({readyCount})
          </button>
        </div>

        {/* Split Main Body: Left Workbench Grid + Right Inspector Panel */}
        <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-hidden">
          {/* LEFT PANE: Categorized Square Item Grid */}
          <div className="md:col-span-7 flex flex-col min-h-0 border-b md:border-b-0 md:border-r border-[#25282e] bg-[#141517]">
            <div className="flex items-center justify-between px-4 pt-3 pb-2 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-[3px] h-7 bg-[#f97316] rounded-full shrink-0" />
                <div>
                  <div className="text-sm font-bold text-[#f8fafc] leading-tight">
                    작업대 I · {classSpec.name} 제작소
                  </div>
                  <div className="text-[11px] text-[#8b949e]">
                    채집 도구, 직업 무기, 3D 방어구, 회복 물약 및 장비 강화
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold font-mono-num text-[#4ade80] whitespace-nowrap">
                {readyCount} 준비 완료
              </span>
            </div>

            <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-4">
              {groupedSections.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#8b949e]">
                  조건에 맞는 제작 항목이 없습니다.
                </div>
              ) : (
                groupedSections.map((group) => (
                  <div key={group.id} className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-[#9ca3af]">{group.label}</div>
                    <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2">
                      {group.items.map((item) => {
                        const isSelected = selectedEntry?.key === item.key;
                        const showGreenEdge = item.canCraft || item.equipped;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => onSelectKey(item.key)}
                            className={`relative flex flex-col items-center justify-between p-2 pt-2.5 rounded bg-[#1d1f24] hover:bg-[#25282f] border transition-all cursor-pointer overflow-hidden min-h-[96px] ${
                              isSelected
                                ? 'border-[#f97316] ring-1 ring-[#f97316]/60 bg-[#23262d]'
                                : 'border-[#2c3038]'
                            }`}
                          >
                            {item.countBadge && (
                              <span
                                className={`absolute top-1 right-1.5 text-[10px] font-bold font-mono-num ${
                                  item.equipped
                                    ? 'text-[#38bdf8]'
                                    : item.owned
                                      ? 'text-[#4ade80]'
                                      : 'text-[#86efac]'
                                }`}
                              >
                                {item.countBadge}
                              </span>
                            )}
                            <div className="my-auto flex items-center justify-center">
                              <CraftItemArt
                                itemKey={item.artKey}
                                accentHex={item.accentHex}
                                size={44}
                              />
                            </div>
                            <span className="mt-1 w-full text-center text-[10px] font-semibold text-[#d1d5db] truncate">
                              {item.name}
                            </span>
                            <div
                              className="absolute bottom-0 left-0 right-0 h-[3px]"
                              style={{
                                backgroundColor: showGreenEdge
                                  ? '#22c55e'
                                  : item.owned
                                    ? '#38bdf8'
                                    : 'transparent',
                              }}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Bottom Material Source Footer */}
            <div className="px-4 py-2 bg-[#111214] border-t border-[#24272d] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num text-[#9ca3af] shrink-0">
              <span>제작 대상: 내 인벤토리</span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[#f3c37a]">원목 {inventory.wood}</span>
                <span className="text-[#e2e8f0]">석재 {inventory.stone}</span>
                <span className="text-[#93c5fd]">철 {inventory.iron}</span>
                <span className="text-[#67e8f9]">수정 {inventory.crystal}</span>
                <span className="text-[#fdba74]">가죽 {inventory.leather}</span>
                <span className="text-[#fef3c7]">송곳니 {inventory.fang}</span>
                <span className="text-[#6ee7b7]">정수 {inventory.essence}</span>
              </div>
            </div>
          </div>

          {/* RIGHT PANE: Selected Item Inspector + Required Materials + CRAFT CTA */}
          <div className="md:col-span-5 flex flex-col justify-between p-4 sm:p-5 bg-[#121316] overflow-y-auto">
            {selectedEntry ? (
              <>
                <div className="space-y-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-[74px] h-[74px] rounded bg-[#1d2026] border border-[#323640] flex items-center justify-center shrink-0">
                      <CraftItemArt
                        itemKey={selectedEntry.artKey}
                        accentHex={selectedEntry.accentHex}
                        size={58}
                      />
                    </div>
                    <div className="min-w-0 pt-0.5">
                      <h3 className="text-lg font-extrabold text-[#f8fafc] leading-snug truncate">
                        {selectedEntry.name}
                      </h3>
                      <div className="text-xs font-bold text-[#f97316] mt-0.5 font-mono-num">
                        {selectedEntry.craftAmountText}
                      </div>
                      <div className="text-[11px] text-[#9ca3af] mt-0.5">
                        {selectedEntry.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs sm:text-[13px] text-[#e5e7eb] leading-relaxed">
                      {selectedEntry.description}
                    </p>
                    <div className="text-xs font-bold text-[#4ade80] font-mono-num">
                      {selectedEntry.statLine}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#25282e] space-y-2">
                    <div className="text-[11px] font-semibold text-[#9ca3af]">필요 사항</div>

                    {selectedEntry.owned && selectedEntry.actionType !== 'potion' ? (
                      <div className="flex items-center gap-2 px-3 py-2.5 rounded bg-[#15251e] border border-[#22c55e]/35 text-xs text-[#86efac]">
                        <Check className="w-4 h-4 shrink-0" />
                        <span>
                          {selectedEntry.maxed
                            ? '최대 강화 단계에 도달했습니다.'
                            : '이미 제작 완료된 장비입니다. 바로 장착할 수 있습니다.'}
                        </span>
                      </div>
                    ) : selectedCostEntries.length === 0 ? (
                      <div className="text-xs text-[#86efac]">기본 지급 장비입니다.</div>
                    ) : (
                      <div className="space-y-1.5">
                        {selectedCostEntries.map((row) => {
                          const enough = row.have >= row.need;
                          const meta = MATERIAL_META[row.key];
                          return (
                            <div
                              key={row.key}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#181a1f] border border-[#262a32]"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-7 h-7 rounded bg-[#121418] border border-[#2c3038] flex items-center justify-center shrink-0">
                                  <CraftItemArt itemKey={`mat:${row.key}`} size={22} />
                                </div>
                                <span className="text-xs font-semibold text-[#f1f5f9] truncate">
                                  {meta.label}
                                </span>
                              </div>
                              <span
                                className={`text-xs font-bold font-mono-num whitespace-nowrap ${
                                  enough ? 'text-[#4ade80]' : 'text-[#f87171]'
                                }`}
                              >
                                {row.have}/{row.need}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {!selectedEntry.owned && selectedMissing.length > 0 && (
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#f87171] pt-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          누락된 아이템 ({selectedMissing.map((k) => MATERIAL_META[k].label).join(', ')})
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-[#25282e] flex items-center gap-2">
                  {selectedEntry.equipped ? (
                    <div className="flex-1 h-12 rounded bg-[#162731] border border-[#38bdf8]/55 flex items-center justify-center gap-1.5 text-sm font-bold text-[#7dd3fc]">
                      <Check className="w-4 h-4" />
                      <span>현재 장착 중</span>
                    </div>
                  ) : selectedEntry.owned && !selectedEntry.maxed ? (
                    <button
                      type="button"
                      onClick={() => onPrimaryCraftAction(selectedEntry)}
                      className="flex-1 h-12 rounded bg-[#2563eb] hover:bg-[#3b82f6] text-white font-extrabold text-sm tracking-wide transition-colors cursor-pointer whitespace-nowrap"
                    >
                      장착하기
                    </button>
                  ) : selectedEntry.maxed ? (
                    <div className="flex-1 h-12 rounded bg-[#16261d] border border-[#22c55e]/40 flex items-center justify-center text-sm font-bold text-[#4ade80]">
                      최대 강화 완료
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!selectedEntry.canCraft}
                      onClick={() => onPrimaryCraftAction(selectedEntry)}
                      className={`flex-1 h-12 rounded font-extrabold text-sm tracking-wider transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                        selectedEntry.canCraft
                          ? 'bg-gradient-to-b from-[#f97316] to-[#ea580c] hover:from-[#fb923c] hover:to-[#f97316] text-[#110c08] cursor-pointer shadow-lg'
                          : 'bg-[#1c1e23] border border-[#2e323a] text-[#6b7280] cursor-not-allowed'
                      }`}
                    >
                      <Hammer className="w-4 h-4" />
                      <span>
                        {selectedEntry.canCraft
                          ? selectedEntry.actionType === 'boots'
                            ? 'CRAFT · 강화하기'
                            : 'CRAFT · 제작하기'
                          : 'CRAFT'}
                      </span>
                    </button>
                  )}
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    );
  },
);
