import React, { useRef, useState } from 'react';
import {
  Check,
  Compass,
  Download,
  FolderOpen,
  Globe,
  LogOut,
  RotateCcw,
  Save,
  Settings,
  Sparkles,
  Upload,
} from 'lucide-react';
import { HudSnapshot, WORLD_TIERS } from '../../game/types';
import { formatSavedDateTime } from '../../game/saveSystem';
import { MATERIAL_META, MaterialKey } from './workshopTypes';

interface WorldExpandTabProps {
  hud: HudSnapshot;
  canExpand: boolean;
  onExpandWorld: () => void;
  onClose: () => void;
}

export const WorldExpandTab: React.FC<WorldExpandTabProps> = React.memo(
  ({ hud, canExpand, onExpandWorld, onClose }) => {
    return (
      <div className="p-4 sm:p-5 space-y-3 overflow-y-auto flex-1 bg-[#141517]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#25282e]">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#f97316]" />
            <span className="text-sm font-bold text-[#f8fafc]">
              10단계 월드 개척 확장 (현재 {hud.worldTier} / {WORLD_TIERS.length}단계 · 반경 {hud.worldRadius}m)
            </span>
          </div>
          <span className="text-xs text-[#9ca3af]">
            확장할수록 동(해안)·서(바람계곡)·남(화산)·북(사막)의 상위 등급 정령들이 출현합니다
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {WORLD_TIERS.map((tier) => {
            const unlocked = hud.worldTier >= tier.tier;
            const isNext = hud.worldTier + 1 === tier.tier;
            const rawTierCosts: Array<{ key: MaterialKey; need: number }> = [
              { key: 'wood', need: tier.unlockCost.wood },
              { key: 'stone', need: tier.unlockCost.stone },
              { key: 'iron', need: tier.unlockCost.iron },
              { key: 'crystal', need: tier.unlockCost.crystal },
            ];
            const tierCostRows = rawTierCosts.filter((r) => r.need > 0);

            return (
              <div
                key={tier.tier}
                className={`flex flex-col justify-between gap-2.5 p-3.5 rounded border ${
                  unlocked
                    ? 'bg-[#14231b] border-[#22c55e]/40'
                    : isNext
                      ? 'bg-[#1d2027] border-[#f97316]/75'
                      : 'bg-[#17191d] border-[#262a31] opacity-65'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-bold text-[#f8fafc]">
                      {tier.tier}단계 · {tier.name}
                    </div>
                    <span className="text-[11px] font-mono-num text-[#9ca3af] shrink-0">
                      반경 {tier.radius}m
                    </span>
                  </div>
                  <p className="text-xs text-[#aeb7c4] mt-1">{tier.subtitle}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/6">
                  {unlocked ? (
                    <span className="flex items-center gap-1 text-xs font-bold text-[#4ade80]">
                      <Check className="w-3.5 h-3.5" />
                      <span>개방 완료</span>
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num">
                      {tierCostRows.map((r) => {
                        const ok = hud.inventory[r.key] >= r.need;
                        return (
                          <span
                            key={r.key}
                            className={ok ? 'text-[#4ade80]' : 'text-[#f87171]'}
                          >
                            {MATERIAL_META[r.key].label} {hud.inventory[r.key]}/{r.need}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {isNext && (
                    <button
                      type="button"
                      disabled={!canExpand}
                      onClick={() => {
                        onExpandWorld();
                        onClose();
                      }}
                      className={`px-3.5 py-1.5 rounded text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                        canExpand
                          ? 'bg-[#f97316] hover:bg-[#fb923c] text-[#110c08] cursor-pointer'
                          : 'bg-[#262930] text-[#6b7280] cursor-not-allowed'
                      }`}
                    >
                      확장 실행
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  },
);

interface GuideAndSaveTabProps {
  hud: HudSnapshot;
  onSaveGame: () => void;
  onLoadGame: () => void;
  onResetWorld: () => void;
  onExportSave: () => void;
  onImportSave: (jsonText: string) => void;
  onOpenSettings?: () => void;
  onOpenMultiplayer?: () => void;
  onReturnToTitle?: () => void;
  onClose: () => void;
}

export const GuideAndSaveTab: React.FC<GuideAndSaveTabProps> = React.memo(
  ({
    hud,
    onSaveGame,
    onLoadGame,
    onResetWorld,
    onExportSave,
    onImportSave,
    onOpenSettings,
    onOpenMultiplayer,
    onReturnToTitle,
    onClose,
  }) => {
    const [confirmReset, setConfirmReset] = useState(false);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onImportSave(reader.result);
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    };

    return (
      <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 bg-[#141517]">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
          <div className="p-3.5 rounded bg-[#1b1d22] border border-[#2a2e36]">
            <div className="text-[11px] text-[#f97316] font-bold mb-1">이동 · 수영 · 숨 게이지</div>
            <div className="text-xs text-[#e5e7eb] leading-relaxed">
              WASD 이동 · Shift 달리기 · Space 점프. 얕은 물웅덩이는 자연스럽게 걸어 지나가며, 깊은 호수·동부 바다에서는 자동으로 수영하며 숨 게이지가 표시됩니다.
            </div>
          </div>
          <div className="p-3.5 rounded bg-[#1b1d22] border border-[#2a2e36]">
            <div className="text-[11px] text-[#f97316] font-bold mb-1">5대 테마 지형 · 6단계 원소 정령</div>
            <div className="text-xs text-[#e5e7eb] leading-relaxed">
              중앙 초원 · 동쪽 해안/바다(수) · 서쪽 바람계곡(풍) · 남쪽 화산(화) · 북쪽 사막(토). 월드를 확장할수록 최하급 아기 정령부터 정령왕까지 단계별로 등장합니다.
            </div>
          </div>
          <div className="p-3.5 rounded bg-[#1b1d22] border border-[#2a2e36]">
            <div className="text-[11px] text-[#f97316] font-bold mb-1">시련의 탑 30층 전용 던전 &amp; 약점 속성</div>
            <div className="text-xs text-[#e5e7eb] leading-relaxed">
              북부 시련의 탑 입장 시 별도 3D 던전 공간으로 이동합니다. 전투 중 화면 속성 필터와 몬스터 약점 속성을 확인해 공략하세요.
            </div>
          </div>
          <div className="p-3.5 rounded bg-[#1b1d22] border border-[#2a2e36]">
            <div className="text-[11px] text-[#f97316] font-bold mb-1">화면 고정(Ctrl) · 시점(F5) · 전체화면(F2)</div>
            <div className="text-xs text-[#e5e7eb] leading-relaxed">
              Ctrl 키로 RPG 화면 고정(마우스 시점 회전·중앙 조준)을 켜고 끌 수 있습니다. F5 키로 시점 전환, F2 키로 전체화면을 전환하며 음식은 6키로 섭취합니다.
            </div>
          </div>
        </div>

        <div className="p-4 rounded bg-[#191c22] border border-[#2d323b] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-[#f8fafc] flex items-center gap-1.5">
                <Save className="w-4 h-4 text-[#f97316]" />
                <span>월드 · 하우징 저장 관리</span>
              </div>
              <div className="text-xs text-[#9ca3af] font-mono-num mt-0.5">
                {hud.lastSavedAt
                  ? `최근 저장: ${formatSavedDateTime(hud.lastSavedAt)}`
                  : '아직 저장된 기록이 없습니다'}
                {' · '}건축 타일 {hud.housing.placedCount}개 · 월드 {hud.worldTier}/10단계 · 시련의 탑 최고 {hud.trialTower.highestClearedFloor}/30층
              </div>
            </div>
            <span className="text-[11px] text-[#4ade80] font-mono-num flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>건축·확장 시 자동 저장</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSaveGame}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#f97316] hover:bg-[#fb923c] text-[#110c08] text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>지금 저장 (Ctrl+S)</span>
            </button>

            <button
              type="button"
              disabled={!hud.hasSavedGame}
              onClick={() => {
                onLoadGame();
                onClose();
              }}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded text-xs font-bold transition-colors whitespace-nowrap ${
                hud.hasSavedGame
                  ? 'bg-[#252932] hover:bg-[#313744] text-[#f8fafc] cursor-pointer border border-[#363c48]'
                  : 'bg-[#1c1f25] text-[#6b7280] cursor-not-allowed'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>저장 불러오기</span>
            </button>

            <button
              type="button"
              onClick={onExportSave}
              className="flex items-center gap-1.5 px-3 py-2 rounded bg-[#22262e] hover:bg-[#2d323c] border border-[#343944] text-[#e2e8f0] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>백업 내보내기</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-2 rounded bg-[#22262e] hover:bg-[#2d323c] border border-[#343944] text-[#e2e8f0] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>백업 불러오기</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="ml-auto flex items-center gap-1 px-3 py-2 rounded bg-[#2b1a1d] hover:bg-[#3a2226] border border-[#f87171]/35 text-[#fca5a5] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>월드 초기화</span>
              </button>
            ) : (
              <div className="ml-auto flex items-center gap-1.5">
                <span className="text-[11px] text-[#fca5a5]">저장 삭제 후 초기화?</span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetWorld();
                    onClose();
                  }}
                  className="px-2.5 py-1.5 rounded bg-[#ef4444] hover:bg-[#f87171] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  초기화 확정
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1.5 rounded bg-[#262a33] hover:bg-[#323845] text-[#cbd5e1] text-xs cursor-pointer whitespace-nowrap"
                >
                  취소
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#25282e] text-xs text-[#9ca3af]">
          <span>
            채집 {hud.harvestedTotal}회 · 몬스터 처치 {hud.monstersDefeated}마리 · 건축 {hud.housing.placedCount}개 · 보유 방어구 {hud.ownedArmors.length}종
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenMultiplayer && (
              <button
                type="button"
                onClick={onOpenMultiplayer}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#1b2938] hover:bg-[#25394e] border border-[#62e5ff]/35 text-[#bae6fd] font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>멀티플레이 서버</span>
              </button>
            )}
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#222834] hover:bg-[#2d3545] border border-white/15 text-[#f8fafc] font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5 text-[#facc15]" />
                <span>환경 설정 · 최적화</span>
              </button>
            )}
            {onReturnToTitle && (
              <button
                type="button"
                onClick={onReturnToTitle}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#2a1d24] hover:bg-[#3b2630] border border-[#f87171]/40 text-[#fecaca] font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 text-[#f87171]" />
                <span>메인 메뉴로 나가기</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded bg-[#f97316] hover:bg-[#fb923c] text-[#110c08] font-extrabold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              계속 플레이하기
            </button>
          </div>
        </div>
      </div>
    );
  },
);
