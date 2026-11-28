import React from 'react';
import { Droplets, Moon } from 'lucide-react';
import {
  HudSnapshot,
  JEWEL_CATALOG,
  JEWEL_SOCKET_COUNT,
  JewelId,
} from '../../game/types';
import { CraftItemArt } from '../CraftItemArt';

interface MoonJewelMasteryPanelProps {
  hud: HudSnapshot;
  isCreative?: boolean;
  onEquipJewel?: (socketIndex: number, jewelId: JewelId) => void;
  onUnequipJewel?: (socketIndex: number) => void;
}

export const MoonJewelMasteryPanel: React.FC<MoonJewelMasteryPanelProps> = React.memo(
  ({ hud, isCreative = false, onEquipJewel, onUnequipJewel }) => {
    const ownedWater = hud.inventory.water_jewel ?? 0;
    const ownedFlame = hud.inventory.flame_stone ?? 0;
    const totalJewelCount = ownedWater + ownedFlame;
    if (!isCreative && totalJewelCount < 1) {
      return null;
    }
    const hasEquipSupply = isCreative || totalJewelCount > 0;
    const hasEmptySocket = (hud.equippedJewels ?? [null, null, null, null, null, null]).some(
      (j) => j === null,
    );

    return (
      <div className="p-4 rounded-xl bg-[#101824] border border-[#38bdf8]/35 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Moon className="w-4 h-4 text-[#7dd3fc]" />
            <span className="text-xs sm:text-sm font-bold text-[#f0f9ff]">
              월륜 보석 마스터리 (방어구 각인 · {hud.jewelBonuses?.waterCount ?? 0}/{JEWEL_SOCKET_COUNT})
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono-num">
            <span className="text-[#7dd3fc]">
              {isCreative ? (
                <strong>크리에이티브 무한 장착</strong>
              ) : (
                <>
                  보유 보석: <strong>{totalJewelCount}</strong>개
                </>
              )}
            </span>
            <span className="text-[#64748b]">·</span>
            <span
              className={
                hud.jewelBonuses?.fullMoonActive
                  ? 'text-[#fde047] font-bold'
                  : hud.jewelBonuses?.resonanceActive
                    ? 'text-[#67e8f9] font-bold'
                    : 'text-[#94a3b8]'
              }
            >
              {hud.jewelBonuses?.fullMoonActive
                ? '만월 공명 (×1.35)'
                : hud.jewelBonuses?.resonanceActive
                  ? '반월 공명 (×1.15)'
                  : '공명 대기 (3개 이상 활성)'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[248px_1fr] gap-5 items-center">
          {/* Circular Moon Halo with 6 Radial Jewel Sockets */}
          <div className="relative mx-auto w-[236px] h-[236px] flex items-center justify-center shrink-0">
            <svg viewBox="0 0 236 236" className="absolute inset-0 w-full h-full" aria-hidden="true">
              <circle
                cx="118"
                cy="118"
                r="96"
                fill="none"
                stroke="rgba(56, 189, 248, 0.28)"
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
              <circle
                cx="118"
                cy="118"
                r="86"
                fill="none"
                stroke={
                  hud.jewelBonuses?.fullMoonActive
                    ? 'rgba(253, 224, 71, 0.65)'
                    : 'rgba(103, 232, 249, 0.45)'
                }
                strokeWidth="2"
              />
              <circle
                cx="118"
                cy="118"
                r="46"
                fill="rgba(12, 34, 54, 0.72)"
                stroke="rgba(125, 211, 252, 0.35)"
                strokeWidth="1.2"
              />
            </svg>

            <div className="relative z-10 flex flex-col items-center justify-center text-center pointer-events-none">
              <svg width="34" height="34" viewBox="0 0 40 40" fill="none" aria-hidden="true">
                <path
                  d="M25.5 7.5C18.2 8.2 12.5 14.4 12.5 22C12.5 29.6 18.2 35.8 25.5 36.5C19.6 34.4 16.8 28.8 16.8 22C16.8 15.2 19.6 9.6 25.5 7.5Z"
                  fill="#7dd3fc"
                />
                <circle cx="26" cy="15" r="2.2" fill="#fde047" />
              </svg>
              <span className="text-[11px] font-mono-num font-bold text-[#e0f2fe] tabular-nums">
                {hud.jewelBonuses?.waterCount ?? 0} / {JEWEL_SOCKET_COUNT}
              </span>
            </div>

            {Array.from({ length: JEWEL_SOCKET_COUNT }).map((_, socketIdx) => {
              const equippedId = hud.equippedJewels?.[socketIdx] ?? null;
              const angleRad = ((-90 + socketIdx * 60) * Math.PI) / 180;
              const radius = 86;
              const cx = Math.cos(angleRad) * radius;
              const cy = Math.sin(angleRad) * radius;
              const canEquip = !equippedId && hasEquipSupply;

              return (
                <button
                  key={`moon-socket-${socketIdx}`}
                  type="button"
                  onClick={() => {
                    if (equippedId) {
                      onUnequipJewel?.(socketIdx);
                    } else if (canEquip) {
                      onEquipJewel?.(socketIdx, 'water_jewel');
                    }
                  }}
                  disabled={!equippedId && !canEquip}
                  title={
                    equippedId
                      ? `${JEWEL_CATALOG[equippedId].name} 장착됨 — 클릭해 해제`
                      : canEquip
                        ? `월륜 ${socketIdx + 1}번 슬롯에 물 보석 장착`
                        : '물 보석이 부족합니다 (폭포 보스 웨이브 드롭 토벌로 획득)'
                  }
                  style={{ transform: `translate(${cx}px, ${cy}px)` }}
                  className={`absolute z-20 w-12 h-12 rounded-full border-2 flex flex-col items-center justify-center transition-transform ${
                    equippedId
                      ? 'bg-[#0e2e44] border-[#38bdf8] shadow-[0_0_14px_rgba(56,189,248,0.45)] hover:scale-105 cursor-pointer'
                      : canEquip
                        ? 'bg-[#162130] border-[#7dd3fc]/65 border-dashed hover:scale-105 hover:bg-[#1b2c40] cursor-pointer'
                        : 'bg-[#131922] border-white/15 border-dashed opacity-60 cursor-not-allowed'
                  }`}
                >
                  {equippedId ? (
                    <CraftItemArt itemKey="mat:water_jewel" size={28} />
                  ) : (
                    <>
                      <Droplets className="w-3.5 h-3.5 text-[#7dd3fc]" />
                      <span className="text-[9px] font-mono-num text-[#94a3b8]">
                        {socketIdx + 1}
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#e0f2fe]">
                {JEWEL_CATALOG.water_jewel.name} 추가 속성 (슬롯 클릭으로 장착·해제)
              </div>
              <p className="text-[11px] text-[#94a3b8] leading-relaxed">
                {JEWEL_CATALOG.water_jewel.description}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono-num tabular-nums">
              <div className="px-2.5 py-2 rounded-lg bg-[#14202e] border border-white/8">
                <div className="text-[10px] text-[#94a3b8]">공격력 증가</div>
                <div className="font-bold text-[#fde68a]">+{hud.jewelBonuses?.atkPct ?? 0}%</div>
              </div>
              <div className="px-2.5 py-2 rounded-lg bg-[#14202e] border border-white/8">
                <div className="text-[10px] text-[#94a3b8]">물 속성 추가 피해</div>
                <div className="font-bold text-[#38bdf8]">
                  +{hud.jewelBonuses?.waterBonusDmg ?? 0}
                </div>
              </div>
              <div className="px-2.5 py-2 rounded-lg bg-[#14202e] border border-white/8">
                <div className="text-[10px] text-[#94a3b8]">최대 HP · 초당 재생</div>
                <div className="font-bold text-[#86efac]">
                  +{hud.jewelBonuses?.maxHp ?? 0} · +{hud.jewelBonuses?.hpRegenPerSec ?? 0}/s
                </div>
              </div>
              <div className="px-2.5 py-2 rounded-lg bg-[#14202e] border border-white/8">
                <div className="text-[10px] text-[#94a3b8]">이동 속도</div>
                <div className="font-bold text-[#7dd3fc]">
                  +{hud.jewelBonuses?.moveSpeedPct ?? 0}%
                </div>
              </div>
              <div className="px-2.5 py-2 rounded-lg bg-[#14202e] border border-white/8">
                <div className="text-[10px] text-[#94a3b8]">스킬 재사용 감소</div>
                <div className="font-bold text-[#c4b5fd]">
                  -{hud.jewelBonuses?.cooldownPct ?? 0}%
                </div>
              </div>
              <div className="px-2.5 py-2 rounded-lg bg-[#14202e] border border-white/8">
                <div className="text-[10px] text-[#94a3b8]">월륜 공명 보너스</div>
                <div className="font-bold text-[#fef08a]">
                  {hud.jewelBonuses?.fullMoonActive
                    ? '6셋 ×1.35'
                    : hud.jewelBonuses?.resonanceActive
                      ? '3셋 ×1.15'
                      : '3셋/6셋 대기'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={!hasEquipSupply || !hasEmptySocket}
                onClick={() => {
                  const emptyIdx = (hud.equippedJewels ?? [null, null, null, null, null, null]).findIndex(
                    (j) => j === null,
                  );
                  if (emptyIdx >= 0) onEquipJewel?.(emptyIdx, 'water_jewel');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  hasEquipSupply && hasEmptySocket
                    ? 'bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#081724] cursor-pointer'
                    : 'bg-[#1f2936] text-[#64748b] cursor-not-allowed'
                }`}
              >
                빈 월륜 슬롯에 장착
              </button>
              {(hud.jewelBonuses?.waterCount ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    for (let idx = 0; idx < JEWEL_SOCKET_COUNT; idx++) {
                      if (hud.equippedJewels?.[idx]) onUnequipJewel?.(idx);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#202937] hover:bg-[#2c384a] text-xs font-semibold text-[#cbd5e1] cursor-pointer whitespace-nowrap"
                >
                  모두 해제
                </button>
              )}
              <span className="text-[11px] text-[#7dd3fc]">
                {isCreative
                  ? '크리에이티브에서는 소모 없이 6칸 모두 자유롭게 장착·해제할 수 있습니다'
                  : "폭포 비밀 동굴 보스 '웨이브 드롭' 처치 시 물 보석 획득"}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  },
);
