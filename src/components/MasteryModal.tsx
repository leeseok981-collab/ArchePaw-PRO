import React, { useState } from 'react';
import {
  X,
  Swords,
  Zap,
  Flame,
  Shield,
  Axe,
  Pickaxe,
  Hammer,
  ArrowUpCircle,
  Crosshair,
  Heart,
  Sparkles,
  Wand2,
  Waves,
  Droplets,
  Layers,
  Check,
  Crown,
} from 'lucide-react';
import {
  AnySkillId,
  CLASS_ADVANCEMENT_CATALOG,
  CLASS_CATALOG,
  getAllAvailableSkillsCatalog,
  getAnySkillSpec,
  getClassSkillsCatalog,
  getClassSpec,
  getSummonSpeciesFromSkillId,
  HudSnapshot,
  isSummonSkillId,
  MONSTER_SUMMON_SKILLS,
  PlayerClassId,
  PROFICIENCY_CATALOG,
  ProficiencyId,
} from '../game/types';

interface MasteryModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onUpgradeSkill: (skillId: AnySkillId) => void;
  onEquipSkillSlot?: (slotIndex: number, skillId: AnySkillId) => void;
  onPromoteClass?: () => void;
  onChangeClass?: (classId: PlayerClassId) => void;
}

type MasteryTab = 'mastery' | 'inventory';

const SLOT_KEYS = ['Q', 'E', 'R', 'T'] as const;

export const MasteryModal: React.FC<MasteryModalProps> = ({
  hud,
  onClose,
  onUpgradeSkill,
  onEquipSkillSlot,
  onPromoteClass,
  onChangeClass,
}) => {
  const [activeTab, setActiveTab] = useState<MasteryTab>('mastery');

  const classSpec = getClassSpec(hud.playerClass);
  const classSkills = getClassSkillsCatalog(hud.playerClass);
  const allCatalog = getAllAvailableSkillsCatalog(hud.playerClass, hud.capturedMonsters);
  const advancements = CLASS_ADVANCEMENT_CATALOG[hud.playerClass];
  const currentAdvSpec =
    hud.advancementTier === 1 ? advancements[0] : hud.advancementTier === 2 ? advancements[1] : null;
  const nextAdvSpec =
    hud.advancementTier === 0 ? advancements[0] : hud.advancementTier === 1 ? advancements[1] : null;
  const canPromote = Boolean(nextAdvSpec && hud.level >= nextAdvSpec.requiredLevel);
  const equippedSlots: [AnySkillId, AnySkillId, AnySkillId, AnySkillId] =
    hud.equippedSkillSlots && hud.equippedSkillSlots.length === 4
      ? hud.equippedSkillSlots
      : [
          classSkills[0]?.id || 'whirlwind',
          classSkills[1]?.id || 'vanguard_dash',
          classSkills[2]?.id || 'earthbreaker',
          classSkills[3]?.id || 'warcry',
        ];

  const getSkillSnapshot = (id: AnySkillId) =>
    hud.allSkills?.find((s) => s.id === id) ||
    hud.warriorSkills?.find((s) => s.id === id);

  const renderSkillIcon = (id: AnySkillId, accentHex: string) => {
    if (isSummonSkillId(id)) {
      return <Sparkles className="w-5 h-5" style={{ color: accentHex }} />;
    }
    if (id === 'tidal_slash') {
      return <Waves className="w-5 h-5" style={{ color: accentHex }} />;
    }
    if (id === 'abyssal_vortex') {
      return <Droplets className="w-5 h-5" style={{ color: accentHex }} />;
    }
    const cls = hud.playerClass;
    if (cls === 'archer') {
      if (id === 'whirlwind') return <Crosshair className="w-5 h-5" style={{ color: accentHex }} />;
      if (id === 'vanguard_dash') return <Zap className="w-5 h-5" style={{ color: accentHex }} />;
      if (id === 'earthbreaker') return <Sparkles className="w-5 h-5" style={{ color: accentHex }} />;
      return <Shield className="w-5 h-5" style={{ color: accentHex }} />;
    }
    if (cls === 'healer') {
      if (id === 'whirlwind') return <Sparkles className="w-5 h-5" style={{ color: accentHex }} />;
      if (id === 'vanguard_dash') return <Heart className="w-5 h-5" style={{ color: accentHex }} />;
      if (id === 'earthbreaker') return <Flame className="w-5 h-5" style={{ color: accentHex }} />;
      return <Shield className="w-5 h-5" style={{ color: accentHex }} />;
    }
    if (cls === 'mage') {
      if (id === 'whirlwind') return <Wand2 className="w-5 h-5" style={{ color: accentHex }} />;
      if (id === 'vanguard_dash') return <Sparkles className="w-5 h-5" style={{ color: accentHex }} />;
      if (id === 'earthbreaker') return <Flame className="w-5 h-5" style={{ color: accentHex }} />;
      return <Shield className="w-5 h-5" style={{ color: accentHex }} />;
    }
    if (cls === 'rogue') {
      if (id === 'whirlwind') return <Swords className="w-5 h-5" style={{ color: accentHex }} />;
      if (id === 'vanguard_dash') return <Zap className="w-5 h-5" style={{ color: accentHex }} />;
      if (id === 'earthbreaker') return <Sparkles className="w-5 h-5" style={{ color: accentHex }} />;
      return <Shield className="w-5 h-5" style={{ color: accentHex }} />;
    }
    if (cls === 'martial_artist') {
      if (id === 'whirlwind') return <Flame className="w-5 h-5" style={{ color: accentHex }} />;
      if (id === 'vanguard_dash') return <Zap className="w-5 h-5" style={{ color: accentHex }} />;
      if (id === 'earthbreaker') return <Flame className="w-5 h-5" style={{ color: accentHex }} />;
      return <Crown className="w-5 h-5" style={{ color: accentHex }} />;
    }
    if (cls === 'spellblade') {
      if (id === 'whirlwind') return <Swords className="w-5 h-5" style={{ color: accentHex }} />;
      if (id === 'vanguard_dash') return <Zap className="w-5 h-5" style={{ color: accentHex }} />;
      if (id === 'earthbreaker') return <Sparkles className="w-5 h-5" style={{ color: accentHex }} />;
      return <Shield className="w-5 h-5" style={{ color: accentHex }} />;
    }
    if (cls === 'summoner') {
      if (id === 'whirlwind') return <Flame className="w-5 h-5" style={{ color: accentHex }} />;
      if (id === 'vanguard_dash') return <Zap className="w-5 h-5" style={{ color: accentHex }} />;
      if (id === 'earthbreaker') return <Sparkles className="w-5 h-5" style={{ color: accentHex }} />;
      return <Crown className="w-5 h-5" style={{ color: accentHex }} />;
    }
    switch (id) {
      case 'whirlwind':
        return <Swords className="w-5 h-5" style={{ color: accentHex }} />;
      case 'vanguard_dash':
        return <Zap className="w-5 h-5" style={{ color: accentHex }} />;
      case 'earthbreaker':
        return <Flame className="w-5 h-5" style={{ color: accentHex }} />;
      case 'warcry':
      default:
        return <Shield className="w-5 h-5" style={{ color: accentHex }} />;
    }
  };

  const renderProficiencyIcon = (id: ProficiencyId) => {
    switch (id) {
      case 'combat':
        return <Swords className="w-4 h-4 text-[#f87171]" />;
      case 'logging':
        return <Axe className="w-4 h-4 text-[#86efac]" />;
      case 'mining':
        return <Pickaxe className="w-4 h-4 text-[#7dd3fc]" />;
      case 'craft':
        return <Hammer className="w-4 h-4 text-[#e6b43c]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b0f14]/82 p-[clamp(8px,2vw,18px)] animate-ui-backdrop"
      style={{
        paddingTop: 'max(clamp(8px,2vw,18px), env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(clamp(8px,2vw,18px), env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'max(clamp(8px,2vw,18px), env(safe-area-inset-left, 0px))',
        paddingRight: 'max(clamp(8px,2vw,18px), env(safe-area-inset-right, 0px))',
      }}
      onClick={onClose}
    >
      <div
        className="w-[min(95vw,880px)] max-h-[88dvh] flex flex-col rounded-2xl bg-[#141920] border border-white/14 shadow-2xl overflow-hidden animate-ui-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10 bg-[#10151c]">
          <div className="flex items-center gap-3">
            <div
              className="relative w-10 h-10 rounded-lg bg-[#f5efe4] border overflow-hidden shrink-0"
              style={{ borderColor: `${classSpec.accentHex}88` }}
            >
              <img
                src={classSpec.portraitUrl}
                alt={`${classSpec.name} 정면 초상화`}
                referrerPolicy="no-referrer"
                className="absolute max-w-none pointer-events-none"
                style={{
                  width: `${classSpec.portraitCrop.widthPct}%`,
                  height: 'auto',
                  left: `${classSpec.portraitCrop.leftPct}%`,
                  top: `${classSpec.portraitCrop.topPct}%`,
                }}
              />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#f7f3ea]">
                {classSpec.name} 스킬 마스터리 · 숙련도
              </h2>
              <p className="text-xs text-[#94a3b8]">
                단축키 K · {classSpec.roleLabel} · 스킬 인벤토리에서 물 스킬 2종을 Q/E/R/T 슬롯에 장착하세요
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-[10px] text-[#94a3b8]">보유 마스터리 포인트</div>
              <div
                className={`text-sm font-bold font-mono-num tabular-nums ${
                  hud.skillMasteryPoints > 0 ? 'text-[#fde047]' : 'text-[#cbd5e1]'
                }`}
              >
                {hud.skillMasteryPoints} P
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="창 닫기"
              className="w-9 h-9 rounded-lg bg-[#1e2632] hover:bg-[#2a3444] border border-white/10 flex items-center justify-center text-[#dce3ec] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Top Segmented Tabs: 숙련 · 기본 스킬 / 스킬 인벤토리 */}
        <div className="px-5 py-2.5 bg-[#0e1319] border-b border-white/10 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('mastery')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'mastery'
                ? 'bg-[#e6b43c] text-[#17120a]'
                : 'bg-[#18202b] hover:bg-[#212c3b] text-[#cbd5e1]'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            <span>숙련 · 장착 스킬</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('inventory')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'inventory'
                ? 'bg-[#38bdf8] text-[#081724]'
                : 'bg-[#18202b] hover:bg-[#212c3b] text-[#cbd5e1]'
            }`}
          >
          <div className="flex items-center gap-2">
            <Layers className="w-3.5 h-3.5" />
            <span>
              스킬 인벤토리 ({allCatalog.length}종
              {hud.capturedMonsters.length > 0
                ? ` · 포획 망령 ${hud.capturedMonsters.length}종`
                : ' · 물 스킬 2종'}
              )
            </span>
          </div>
          </button>
        </div>

        {/* Scrollable Content */}
        {activeTab === 'mastery' ? (
          <div className="p-5 space-y-5 overflow-y-auto">
            {/* SECTION 0: CLASS ADVANCEMENT (전직) & CLASS SWITCH */}
            <section className="rounded-xl bg-[#10161f] border border-white/10 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Crown
                      className="w-4 h-4 shrink-0"
                      style={{ color: currentAdvSpec?.accentHex || classSpec.accentHex }}
                    />
                    <span className="text-xs font-bold text-[#f7f3ea]">
                      직업 전직 · {classSpec.name}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded bg-[#1a222f] border border-white/10 text-[11px] font-bold"
                      style={{ color: currentAdvSpec?.accentHex || '#cbd5e1' }}
                    >
                      {currentAdvSpec ? currentAdvSpec.title : '기본 전직 전 (Lv.4 1차 · Lv.8 2차)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#94a3b8]">
                    {nextAdvSpec
                      ? `${nextAdvSpec.tier}차 전직 [${nextAdvSpec.title}] (필요 Lv.${nextAdvSpec.requiredLevel}) · 공격 +${nextAdvSpec.atkBonusPct}% · HP +${nextAdvSpec.hpBonus} · 기력 +${nextAdvSpec.staminaBonus} · 치명 +${nextAdvSpec.critBonusPct}%`
                      : `최종 2차 각성 완료! (${currentAdvSpec?.subtitle})`}
                  </p>
                </div>

                {nextAdvSpec && onPromoteClass && (
                  <button
                    type="button"
                    disabled={!canPromote}
                    onClick={onPromoteClass}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                      canPromote
                        ? 'bg-[#e6b43c] hover:bg-[#f2c652] text-[#17120a] cursor-pointer'
                        : 'bg-[#202733] text-[#64748b] cursor-not-allowed'
                    }`}
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    <span>
                      {canPromote
                        ? `${nextAdvSpec.tier}차 전직 실행!`
                        : `Lv.${nextAdvSpec.requiredLevel} 도달 시 해금`}
                    </span>
                  </button>
                )}
              </div>

              {onChangeClass && (
                <div className="pt-2 border-t border-white/8 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-semibold text-[#94a3b8] mr-1 whitespace-nowrap">
                    직업 변경:
                  </span>
                  {CLASS_CATALOG.map((cls) => {
                    const active = cls.id === hud.playerClass;
                    return (
                      <button
                        key={`cls-switch-${cls.id}`}
                        type="button"
                        onClick={() => onChangeClass(cls.id)}
                        className={`px-2 py-1 rounded-md border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#1f2c3d] text-[#f7f3ea]'
                            : 'bg-[#161e28] hover:bg-[#1f2938] border-white/10 text-[#94a3b8]'
                        }`}
                        style={active ? { borderColor: cls.accentHex, color: cls.accentHex } : undefined}
                      >
                        {cls.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* SECTION 1: CURRENTLY EQUIPPED Q / E / R / T SKILLS */}
            <section>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <h3
                  className="text-xs font-bold tracking-wider"
                  style={{ color: classSpec.accentHex }}
                >
                  현재 장착 스킬 마스터리 (Q · E · R · T)
                </h3>
                <span className="text-[11px] text-[#94a3b8] font-mono-num">
                  지역 보스 토벌 {hud.bossesDefeated}회 · 총 처치 {hud.monstersDefeated}회
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {equippedSlots.map((skillId, slotIdx) => {
                  const spec = getAnySkillSpec(hud.playerClass, skillId);
                  const snap = getSkillSnapshot(spec.id);
                  const rank = snap?.rank ?? 1;
                  const isMax = rank >= spec.maxRank;
                  const canUpgrade = !isMax && hud.skillMasteryPoints > 0;
                  const nextCd = Math.max(
                    2.4,
                    Number((spec.baseCooldown - rank * spec.cooldownPerRank).toFixed(2)),
                  );
                  const nextDmg =
                    spec.baseDamageMult > 0
                      ? Number((spec.baseDamageMult + rank * spec.damageMultPerRank).toFixed(2))
                      : 0;
                  const baseHealForBuff =
                    hud.playerClass === 'healer'
                      ? 36
                      : hud.playerClass === 'warrior'
                        ? 22
                        : 16;
                  const healStepForBuff = hud.playerClass === 'healer' ? 8 : 5;
                  const nextBuffHeal = baseHealForBuff + rank * healStepForBuff;
                  const isWater = spec.category === 'water';

                  return (
                    <div
                      key={`${slotIdx}-${spec.id}`}
                      className={`flex flex-col justify-between p-3.5 rounded-xl border ${
                        isWater
                          ? 'bg-[#12202c] border-[#38bdf8]/45'
                          : 'bg-[#19202a] border-white/10'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="w-10 h-10 rounded-lg bg-[#11171f] border flex items-center justify-center shrink-0"
                              style={{ borderColor: `${spec.accentHex}55` }}
                            >
                              {renderSkillIcon(spec.id, spec.accentHex)}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-[#273140] text-[11px] font-mono-num font-bold text-[#f7f3ea]">
                                  {SLOT_KEYS[slotIdx]}
                                </span>
                                <span className="text-sm font-bold text-[#f7f3ea]">{spec.name}</span>
                              </div>
                              <div className="text-[11px] text-[#94a3b8] mt-0.5 font-mono-num">
                                마스터리 Lv.{rank} / {spec.maxRank} · 기력 {spec.staminaCost}
                                {isWater ? ' · 수(水) 속성' : ''}
                              </div>
                            </div>
                          </div>

                          {/* Rank Pips */}
                          <div className="flex items-center gap-1 pt-1">
                            {Array.from({ length: spec.maxRank }).map((_, idx) => (
                              <span
                                key={idx}
                                className="w-2.5 h-2.5 rounded-sm border"
                                style={{
                                  backgroundColor: idx < rank ? spec.accentHex : '#141920',
                                  borderColor: idx < rank ? spec.accentHex : 'rgba(255,255,255,0.16)',
                                }}
                              />
                            ))}
                          </div>
                        </div>

                        <p className="text-xs text-[#aeb7c4] mt-2.5 leading-relaxed">
                          {spec.description}
                        </p>

                        {/* Live Numeric Readout */}
                        <div className="mt-2.5 pt-2.5 border-t border-white/8 grid grid-cols-3 gap-2 text-[11px] font-mono-num tabular-nums">
                          {spec.baseDamageMult > 0 ? (
                            <div>
                              <div className="text-[#7c8798]">피해 배율</div>
                              <div className="font-bold text-[#f7f3ea]">
                                {Math.round((snap?.damageMult ?? spec.baseDamageMult) * 100)}%
                                {(snap?.healPct ?? 0) > 0 ? (
                                  <span className="text-[#86efac] ml-1">+{snap?.healPct}%HP</span>
                                ) : null}
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div className="text-[#7c8798]">즉시 치유</div>
                              <div className="font-bold text-[#86efac]">
                                +{snap?.healPct ?? baseHealForBuff}% HP
                              </div>
                            </div>
                          )}

                          <div>
                            <div className="text-[#7c8798]">재사용 대기</div>
                            <div className="font-bold text-[#cbd5e1]">
                              {(snap?.cooldownTotal ?? spec.baseCooldown).toFixed(1)}초
                            </div>
                          </div>

                          {spec.baseDamageMult > 0 ? (
                            <div>
                              <div className="text-[#7c8798]">적용 범위</div>
                              <div className="font-bold text-[#7dd3fc]">
                                {(snap?.radius ?? spec.baseRadius).toFixed(1)}m
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div className="text-[#7c8798]">강화 버프</div>
                              <div className="font-bold text-[#fde047]">
                                +{snap?.atkBonusPct ?? 28}% / {(snap?.buffDuration ?? 7.5).toFixed(1)}초
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Upgrade Action Footer */}
                      <div className="mt-3 pt-2.5 border-t border-white/8 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#94a3b8] font-mono-num">
                          {isMax
                            ? '최고 마스터리 달성'
                            : spec.baseDamageMult > 0
                              ? `다음: ${Math.round(nextDmg * 100)}% · ${nextCd.toFixed(1)}초`
                              : `다음: 치유 +${nextBuffHeal}% · ${nextCd.toFixed(1)}초`}
                        </span>
                        <button
                          type="button"
                          disabled={!canUpgrade}
                          onClick={() => onUpgradeSkill(spec.id)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                            isMax
                              ? 'bg-[#1f2936] text-[#86efac] cursor-default'
                              : canUpgrade
                                ? 'bg-[#e6b43c] hover:bg-[#f0c455] text-[#17130d] cursor-pointer'
                                : 'bg-[#202733] text-[#64748b] cursor-not-allowed'
                          }`}
                        >
                          {!isMax && <ArrowUpCircle className="w-3.5 h-3.5" />}
                          <span>{isMax ? 'MAX' : '마스터리 강화 (-1P)'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* SECTION 2: 4-BRANCH PROFICIENCY SYSTEM */}
            <section>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <h3 className="text-xs font-bold tracking-wider text-[#62e5ff]">
                  분야별 숙련도 (패시브 성장)
                </h3>
                <span className="text-[11px] text-[#94a3b8]">
                  등급: 입문 → 숙련(Lv.3) → 전문(Lv.6) → 장인(Lv.10) → 거장(Lv.15)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PROFICIENCY_CATALOG.map((spec) => {
                  const snap = hud.proficiencies.find((p) => p.id === spec.id);
                  const level = snap?.level ?? 1;
                  const exp = snap?.exp ?? 0;
                  const nextExp = snap?.nextExp ?? 60;
                  const pct = Math.min(100, Math.round((exp / Math.max(nextExp, 1)) * 100));

                  return (
                    <div
                      key={spec.id}
                      className="p-3.5 rounded-xl bg-[#19202a] border border-white/10 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {renderProficiencyIcon(spec.id)}
                          <span className="text-sm font-bold text-[#f7f3ea]">{spec.name}</span>
                          <span
                            className="text-[11px] font-semibold"
                            style={{ color: spec.accentHex }}
                          >
                            {snap?.rankTitle ?? '입문'}
                          </span>
                        </div>
                        <span className="text-xs font-bold font-mono-num text-[#f7f3ea] tabular-nums">
                          Lv.{level}
                        </span>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-[#242c37] overflow-hidden">
                        <div
                          className="h-full rounded-full origin-left transition-transform duration-150"
                          style={{
                            transform: `scaleX(${pct / 100})`,
                            backgroundColor: spec.accentHex,
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-mono-num tabular-nums">
                        <span className="text-[#cbd5e1] font-medium">
                          {snap?.bonusSummary ?? spec.bonusPerLevelLabel}
                        </span>
                        <span className="text-[#94a3b8]">
                          {exp} / {nextExp}
                        </span>
                      </div>

                      <p className="text-[11px] text-[#8a96a6]">{spec.description}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : (
          /* TAB 2: SKILL INVENTORY (CHOOSE WATER SKILLS + ASSIGN Q/E/R/T SLOTS) */
          <div className="p-5 space-y-5 overflow-y-auto">
            {/* Active 4-Slot Bar Preview */}
            <div className="p-3.5 rounded-xl bg-[#10161f] border border-white/10 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#f7f3ea]">
                  현재 단축키 슬롯 배치 (Q · E · R · T)
                </span>
                <span className="text-[11px] text-[#94a3b8]">
                  아래 보유 스킬에서 Q/E/R/T 버튼을 눌러 원하는 위치에 장착하세요
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {equippedSlots.map((slotSkillId, idx) => {
                  const slotSpec = getAnySkillSpec(hud.playerClass, slotSkillId);
                  return (
                    <div
                      key={`preview-slot-${idx}`}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#18212d] border border-white/10"
                    >
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-[#273242] font-mono-num text-xs font-bold text-[#fde68a] shrink-0">
                        {SLOT_KEYS[idx]}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#f7f3ea] truncate">
                          {slotSpec.name}
                        </div>
                        <div className="text-[10px] text-[#94a3b8] truncate">
                          {slotSpec.category === 'water' ? '수(水) 속성 스킬' : `${classSpec.name} 고유`}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Water & Summon Skills Section Highlight */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-xs font-bold text-[#38bdf8]">
                  전체 스킬 인벤토리 ({classSpec.name} 고유 4종 + 수 속성 2종
                  {hud.capturedMonsters.length > 0 ? ` + 포획 망령 ${hud.capturedMonsters.length}종` : ''})
                </h3>
                <span className="text-[11px] text-[#c084fc]">
                  소환사: 체력 50% 이하 몹·영혼에 F키로 포획 → 슬롯 장착·소환(최대 2마리) 시 몹 스킬로 자동 전환!
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {allCatalog.map((spec) => {
                  const snap = getSkillSnapshot(spec.id);
                  const rank = snap?.rank ?? 1;
                  const isMax = rank >= spec.maxRank;
                  const canUpgrade = !isMax && hud.skillMasteryPoints > 0;
                  const equippedIndex = equippedSlots.indexOf(spec.id);
                  const isWater = spec.category === 'water';
                  const summonSpecies = getSummonSpeciesFromSkillId(spec.id);
                  const summonSkills = summonSpecies ? MONSTER_SUMMON_SKILLS[summonSpecies] : null;

                  return (
                    <div
                      key={`inv-${spec.id}`}
                      className={`flex flex-col justify-between p-3.5 rounded-xl border ${
                        summonSkills
                          ? 'bg-[#1b1428] border-[#a855f7]/55'
                          : isWater
                            ? 'bg-[#10212e] border-[#38bdf8]/55'
                            : 'bg-[#19202a] border-white/10'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="w-10 h-10 rounded-lg bg-[#0d141c] border flex items-center justify-center shrink-0"
                              style={{ borderColor: `${spec.accentHex}66` }}
                            >
                              {renderSkillIcon(spec.id, spec.accentHex)}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-[#f7f3ea]">{spec.name}</span>
                                {equippedIndex >= 0 && (
                                  <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#6ee7b7] font-mono-num">
                                    <Check className="w-3 h-3" />
                                    <span>{SLOT_KEYS[equippedIndex]} 장착됨</span>
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#94a3b8] mt-0.5 font-mono-num">
                                {summonSkills
                                  ? '망령 소환 카드'
                                  : isWater
                                    ? '물 속성 추가 스킬'
                                    : `${classSpec.name} 고유`}{' '}
                                · Lv.{rank}/{spec.maxRank} · 기력 {spec.staminaCost}
                              </div>
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-[#aeb7c4] mt-2 leading-relaxed">
                          {spec.description}
                        </p>

                        {summonSkills && (
                          <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px]">
                            {summonSkills.map((ms, mIdx) => (
                              <div
                                key={`${spec.id}-ms-${mIdx}`}
                                className="px-2 py-1 rounded bg-[#120d1c] border border-[#a855f7]/35"
                              >
                                <div className="font-bold truncate" style={{ color: ms.accentHex }}>
                                  소환 스킬 {mIdx + 1} · {ms.shortName}
                                </div>
                                <div className="text-[#94a3b8] truncate">
                                  위력 {Math.round(ms.damageMult * 100)}% · 쿨 {ms.cooldown.toFixed(1)}초
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="mt-2 flex items-center gap-3 text-[11px] font-mono-num text-[#cbd5e1] tabular-nums">
                          {spec.baseDamageMult > 0 ? (
                            <span>
                              피해 {Math.round((snap?.damageMult ?? spec.baseDamageMult) * 100)}%
                            </span>
                          ) : (
                            <span className="text-[#86efac]">치유 +{snap?.healPct ?? 22}%</span>
                          )}
                          <span>·</span>
                          <span>쿨타임 {(snap?.cooldownTotal ?? spec.baseCooldown).toFixed(1)}초</span>
                          <span>·</span>
                          <span>범위 {(snap?.radius ?? spec.baseRadius).toFixed(1)}m</span>
                        </div>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-white/8 flex flex-wrap items-center justify-between gap-2">
                        {/* Slot Assign Buttons */}
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] text-[#94a3b8] mr-1 whitespace-nowrap">슬롯 장착:</span>
                          {SLOT_KEYS.map((keyLabel, slotIdx) => {
                            const isHere = equippedSlots[slotIdx] === spec.id;
                            return (
                              <button
                                key={`equip-${spec.id}-${slotIdx}`}
                                type="button"
                                onClick={() => onEquipSkillSlot?.(slotIdx, spec.id)}
                                className={`w-7 h-7 rounded-md font-mono-num text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                                  isHere
                                    ? 'bg-[#38bdf8] text-[#081724]'
                                    : 'bg-[#212a38] hover:bg-[#2c384b] text-[#dbe3ec]'
                                }`}
                              >
                                {keyLabel}
                              </button>
                            );
                          })}
                        </div>

                        {/* Upgrade Skill */}
                        <button
                          type="button"
                          disabled={!canUpgrade}
                          onClick={() => onUpgradeSkill(spec.id)}
                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
                            summonSkills
                              ? 'bg-[#261a3b] text-[#d8b4fe] cursor-default'
                              : isMax
                                ? 'bg-[#1f2936] text-[#86efac] cursor-default'
                                : canUpgrade
                                  ? 'bg-[#e6b43c] hover:bg-[#f0c455] text-[#17130d] cursor-pointer'
                                  : 'bg-[#202733] text-[#64748b] cursor-not-allowed'
                          }`}
                        >
                          {!isMax && <ArrowUpCircle className="w-3.5 h-3.5" />}
                          <span>{summonSkills ? '포획 망령' : isMax ? 'MAX' : '강화 (-1P)'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* Footer Tip */}
        <div className="px-5 py-3 border-t border-white/10 bg-[#10151c] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94a3b8]">
          <span>
            마스터리 포인트 획득: 캐릭터 레벨 업 (+1P) · 지역/폭포 보스 토벌 (+1P) · 숙련도 짝수 레벨 달성 (+1P)
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-[#232c38] hover:bg-[#313d4e] text-[#f7f3ea] font-semibold cursor-pointer whitespace-nowrap"
          >
            닫기 (K / ESC)
          </button>
        </div>
      </div>
    </div>
  );
};
