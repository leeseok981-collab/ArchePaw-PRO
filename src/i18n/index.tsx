import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppLanguage, loadAppLanguage, normalizeAppLanguage, saveAppLanguage } from '../game/userConfig';
import { CATALOG_TRANSLATIONS } from './catalogTranslations';

export type { AppLanguage };

export const LANGUAGE_OPTIONS: Array<{
  id: AppLanguage;
  nativeLabel: string;
  shortLabel: string;
}> = [
  { id: 'ko', nativeLabel: '한국어', shortLabel: 'KO' },
  { id: 'en', nativeLabel: 'English', shortLabel: 'EN' },
  { id: 'ja', nativeLabel: '日本語', shortLabel: 'JA' },
];

let currentLanguage: AppLanguage = typeof window !== 'undefined' ? loadAppLanguage() : 'ko';
const listeners = new Set<(lang: AppLanguage) => void>();

function applyDocumentLanguageMeta(lang: AppLanguage): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.title =
    lang === 'en'
      ? 'ArchePaw — Open World 3D Action RPG'
      : lang === 'ja'
        ? 'ArchePaw — アキポウ オープンワールドRPG'
        : 'ArchePaw — 아키포우 오픈월드 프로토타입';
}

if (typeof window !== 'undefined') {
  applyDocumentLanguageMeta(currentLanguage);
}

export function getAppLanguage(): AppLanguage {
  return currentLanguage;
}

export function setAppLanguage(next: AppLanguage): void {
  const normalized = normalizeAppLanguage(next);
  if (normalized === currentLanguage) {
    saveAppLanguage(normalized);
    applyDocumentLanguageMeta(normalized);
    return;
  }
  currentLanguage = normalized;
  saveAppLanguage(normalized);
  applyDocumentLanguageMeta(normalized);
  listeners.forEach((cb) => {
    try {
      cb(normalized);
    } catch {
      // ignore subscriber errors
    }
  });
}

export function subscribeLanguage(cb: (lang: AppLanguage) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function getLocaleCode(lang: AppLanguage = currentLanguage): string {
  if (lang === 'en') return 'en-US';
  if (lang === 'ja') return 'ja-JP';
  return 'ko-KR';
}

export function tx(ko: string, en: string, ja: string, lang: AppLanguage = currentLanguage): string {
  if (lang === 'en') return en;
  if (lang === 'ja') return ja;
  return ko;
}

const RANK_PREFIX_MAP: Record<string, { en: string; ja: string }> = {
  '최하급 아기': { en: 'Baby', ja: '最下級幼' },
  '하급': { en: 'Lesser', ja: '下級' },
  '중급': { en: 'Mid', ja: '中級' },
  '상급': { en: 'High', ja: '上級' },
  '최상급': { en: 'Grand', ja: '最上級' },
};

const ELEM_NOUN_MAP: Record<string, { en: string; ja: string }> = {
  '물': { en: 'Water', ja: '水' },
  '바람': { en: 'Wind', ja: '風' },
  '불': { en: 'Fire', ja: '火' },
  '대지': { en: 'Earth', ja: '土' },
};

/**
 * Translates any Korean catalog string, generated monster/floor/reward label,
 * or dynamic phrase into the target language. Returns the input unchanged if `lang === 'ko'`
 * or if no translation entry/pattern matches.
 */
export function tr(text: string, lang: AppLanguage = currentLanguage): string {
  if (!text || lang === 'ko') return text;

  const exact = CATALOG_TRANSLATIONS[text];
  if (exact) return lang === 'en' ? exact.en : exact.ja;

  // Dynamic Trial Tower floor boss name: e.g. "12층 · 하급 바람 정령 수호자"
  const floorMatch = text.match(/^(\d+)층\s*·\s*(.+)$/);
  if (floorMatch) {
    const floor = floorMatch[1];
    const inner = tr(floorMatch[2].trim(), lang);
    return lang === 'en' ? `${floor}F · ${inner}` : `${floor}階 · ${inner}`;
  }

  // Dynamic Summon skill title: e.g. "초원 멧돼지 망령 소환"
  const summonTitleMatch = text.match(/^(.+?)\s*망령 소환$/);
  if (summonTitleMatch) {
    const mob = tr(summonTitleMatch[1].trim(), lang);
    return lang === 'en' ? `Summon ${mob}` : `${mob} 召喚`;
  }

  // Dynamic Summon skill description
  const summonDescMatch = text.match(/^포획한\s+(.+?)\s+망령을 소환합니다\.\s*소환 시 스킬 칸이\s*\[(.+?)\]·\[(.+?)\]\s*고유 스킬로 자동 배분됩니다\.$/);
  if (summonDescMatch) {
    const mob = tr(summonDescMatch[1].trim(), lang);
    const s1 = tr(summonDescMatch[2].trim(), lang);
    const s2 = tr(summonDescMatch[3].trim(), lang);
    return lang === 'en'
      ? `Summons your captured ${mob} spirit. Skill slots auto-map to [${s1}] & [${s2}].`
      : `捕獲した${mob}の亡霊を召喚します。召喚時、スキルスロットが[${s1}]・[${s2}]に自動配分されます。`;
  }

  // Dynamic Spirit King & Elemental Spirit names
  const spiritKingMatch = text.match(/^(물|바람|불|대지)의 정령왕$/);
  if (spiritKingMatch) {
    const e = ELEM_NOUN_MAP[spiritKingMatch[1]];
    return lang === 'en' ? `${e.en} Spirit King` : `${e.ja}の精霊王`;
  }
  const rankedSpiritMatch = text.match(/^(최하급 아기|하급|중급|상급|최상급)\s+(물|바람|불|대지)\s+정령$/);
  if (rankedSpiritMatch) {
    const r = RANK_PREFIX_MAP[rankedSpiritMatch[1]];
    const e = ELEM_NOUN_MAP[rankedSpiritMatch[2]];
    return lang === 'en' ? `${r.en} ${e.en} Spirit` : `${r.ja}${e.ja}精霊`;
  }

  // Dynamic Spirit King boss title
  const kingTitleMatch = text.match(/^(물|바람|불|대지)\s+원소의 절대 지배자\s*·\s*정령왕$/);
  if (kingTitleMatch) {
    const e = ELEM_NOUN_MAP[kingTitleMatch[1]];
    return lang === 'en'
      ? `Supreme Sovereign of ${e.en} · Spirit King`
      : `${e.ja}元素の絶対支配者 · 精霊王`;
  }

  // Dynamic World Object door label: e.g. "... 문"
  const doorMatch = text.match(/^(.+?)\s+문$/);
  if (doorMatch && CATALOG_TRANSLATIONS[doorMatch[1]]) {
    const base = tr(doorMatch[1], lang);
    return lang === 'en' ? `${base} Door` : `${base}の扉`;
  }

  // Dynamic Sapling label: e.g. "참나무 묘목"
  const saplingMatch = text.match(/^(.+?)\s+묘목$/);
  if (saplingMatch && CATALOG_TRANSLATIONS[saplingMatch[1]]) {
    const base = tr(saplingMatch[1], lang);
    return lang === 'en' ? `${base} Sapling` : `${base}の苗木`;
  }

  // Dynamic Wraith label: e.g. "초원 멧돼지 망령"
  const wraithMatch = text.match(/^(.+?)\s+망령$/);
  if (wraithMatch && CATALOG_TRANSLATIONS[wraithMatch[1]]) {
    const base = tr(wraithMatch[1], lang);
    return lang === 'en' ? `${base} Spirit` : `${base}の亡霊`;
  }

  // Dynamic Damaged housing label: e.g. "벽 타일 (파손됨)"
  const damagedMatch = text.match(/^(.+?)\s*\(파손됨\)$/);
  if (damagedMatch) {
    const base = tr(damagedMatch[1].trim(), lang);
    return lang === 'en' ? `${base} (Damaged)` : `${base} (破損)`;
  }

  // Dynamic Pattern label: e.g. "[패턴 5/27] 심연의 와류 (흡인 소용돌이)"
  const patMatch = text.match(/^\[패턴\s*(\d+\/\d+)\]\s*(.+)$/);
  if (patMatch) {
    const patName = tr(patMatch[2].trim(), lang);
    return lang === 'en' ? `[Pattern ${patMatch[1]}] ${patName}` : `[パターン ${patMatch[1]}] ${patName}`;
  }

  // Dynamic armor hotbar hint: e.g. "전사 판금 갑주 · HP +90"
  const armorHintMatch = text.match(/^(.+?)\s*·\s*HP \+(\d+)$/);
  if (armorHintMatch) {
    const tier = tr(armorHintMatch[1].trim(), lang);
    return `${tier} · HP +${armorHintMatch[2]}`;
  }

  // Dynamic food hotbar hint: e.g. "배고픔 +22 · 사과 나무 채집"
  const foodHintMatch = text.match(/^배고픔 \+(\d+)\s*·\s*(.+)$/);
  if (foodHintMatch) {
    const src = tr(foodHintMatch[2].trim(), lang);
    return lang === 'en'
      ? `Hunger +${foodHintMatch[1]} · ${src}`
      : `空腹 +${foodHintMatch[1]} · ${src}`;
  }

  // Dynamic reward strings containing common tokens: EXP, 원목, 석재, 철광석, 마력 수정, 수정, 정수, 물약, 사과, 벌꿀, 당근, 스킬, 마스터리
  if (/(EXP|정수|수정|물약|마스터리|스킬|원목|석재|철광석|사과|벌꿀|당근)/.test(text) && text.includes('·')) {
    return text
      .split('·')
      .map((part) => {
        const p = part.trim();
        if (CATALOG_TRANSLATIONS[p]) return tr(p, lang);
        return p
          .replace(/마스터리\s*\+?(\d+)P/g, lang === 'en' ? 'Mastery +$1P' : 'マスタリー +$1P')
          .replace(/스킬\s*\+?(\d+)P/g, lang === 'en' ? 'Skill +$1P' : 'スキル +$1P')
          .replace(/치유 물약/g, lang === 'en' ? 'Potion' : '回復薬')
          .replace(/물약/g, lang === 'en' ? 'Potion' : '回復薬')
          .replace(/마력 수정/g, lang === 'en' ? 'Crystal' : '魔力水晶')
          .replace(/수정/g, lang === 'en' ? 'Crystal' : '水晶')
          .replace(/정수/g, lang === 'en' ? 'Essence' : '精髄')
          .replace(/철광석/g, lang === 'en' ? 'Iron' : '鉄鉱石')
          .replace(/석재/g, lang === 'en' ? 'Stone' : '石材')
          .replace(/원목/g, lang === 'en' ? 'Timber' : '原木')
          .replace(/사과/g, lang === 'en' ? 'Apple' : 'リンゴ')
          .replace(/벌꿀/g, lang === 'en' ? 'Honey' : '蜂蜜')
          .replace(/당근/g, lang === 'en' ? 'Carrot' : 'ニンジン');
      })
      .join(' · ');
  }

  return text;
}

interface I18nContextValue {
  lang: AppLanguage;
  setLang: (next: AppLanguage) => void;
  locale: string;
  tx: (ko: string, en: string, ja: string) => string;
  tr: (text: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'ko',
  setLang: setAppLanguage,
  locale: 'ko-KR',
  tx: (ko, en, ja) => tx(ko, en, ja),
  tr: (text) => tr(text),
});

export const LanguageProvider: React.FC<{
  language?: AppLanguage;
  onChangeLanguage?: (next: AppLanguage) => void;
  children: React.ReactNode;
}> = ({ language, onChangeLanguage, children }) => {
  const [lang, setInternalLang] = useState<AppLanguage>(() => language ?? getAppLanguage());

  useEffect(() => {
    if (language && language !== currentLanguage) {
      setAppLanguage(language);
      setInternalLang(language);
    }
  }, [language]);

  useEffect(() => {
    return subscribeLanguage((next) => {
      setInternalLang(next);
    });
  }, []);

  const handleSetLang = (next: AppLanguage) => {
    setAppLanguage(next);
    setInternalLang(next);
    onChangeLanguage?.(next);
  };

  return (
    <I18nContext.Provider
      value={{
        lang,
        setLang: handleSetLang,
        locale: getLocaleCode(lang),
        tx: (ko, en, ja) => tx(ko, en, ja, lang),
        tr: (text) => tr(text, lang),
      }}
    >
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
