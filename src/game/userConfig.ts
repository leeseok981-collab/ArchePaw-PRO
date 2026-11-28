export type OptimizationPreset = 'ultra_low' | 'balanced' | 'high';
export type ShadowQuality = 'low' | 'medium' | 'high';
export type ViewDistanceLevel = 'near' | 'medium' | 'far';
export type ParticleDensityLevel = 'off' | 'low' | 'medium' | 'high';
export type MobileUiScale = 'compact' | 'normal';
export type AppLanguage = 'ko' | 'en' | 'ja';

export interface GameSettings {
  preset: OptimizationPreset;
  resolutionScale: number; // 0.6 .. 1.5
  shadowsEnabled: boolean;
  shadowQuality: ShadowQuality;
  viewDistance: ViewDistanceLevel;
  grassDensity: number; // 0 .. 1
  particlesLevel: ParticleDensityLevel;
  weatherEffects: boolean;
  fpsLimit: 0 | 30 | 60;
  distanceLod: boolean;
  cameraSensitivity: number; // 0.5 .. 2.0
  masterVolume: number; // 0 .. 1
  bgmVolume: number; // 0 .. 1
  sfxVolume: number; // 0 .. 1
  showFps: boolean;
  mobileUiScale: MobileUiScale;
  uiScale: number; // 0.70 .. 1.30
  language: AppLanguage;
}

export type AvatarKind = 'none' | 'preset' | 'google' | 'naver' | 'kakao' | 'discord' | 'upload';

export interface UserProfile {
  nickname: string;
  avatarData: string;
  avatarKind: AvatarKind;
}

export interface SavedServerEntry {
  id: string;
  name: string;
  code: string;
  lastPlayedAt: number;
}

export interface PlayHistoryEntry {
  id: string;
  code: string;
  serverName: string;
  directConnect: boolean;
  playedAt: number;
}

export const DEFAULT_SAVED_SERVERS: SavedServerEntry[] = [
  {
    id: 'srv_frontier_main',
    name: '아키포우 공용 광장',
    code: 'frontier-1',
    lastPlayedAt: 0,
  },
];

const SETTINGS_KEY = 'archepaw_settings_v2';
const LANGUAGE_KEY = 'archepaw_language_v1';
const PROFILE_KEY = 'archepaw_profile_v2';
const SERVERS_KEY = 'archepaw_saved_servers_v2';
const HISTORY_KEY = 'archepaw_play_history_v2';
const KEEP_LOGGED_IN_KEY = 'archepaw_keep_logged_in_v1';

export function normalizeAppLanguage(raw: unknown): AppLanguage {
  if (raw === 'en' || raw === 'ja' || raw === 'ko') return raw;
  return 'ko';
}

export function loadAppLanguage(): AppLanguage {
  try {
    const direct = localStorage.getItem(LANGUAGE_KEY);
    if (direct === 'ko' || direct === 'en' || direct === 'ja') return direct;
    const rawSettings = localStorage.getItem(SETTINGS_KEY);
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings) as Partial<GameSettings>;
      if (parsed.language === 'ko' || parsed.language === 'en' || parsed.language === 'ja') {
        return parsed.language;
      }
    }
  } catch {
    // ignore storage errors
  }
  return 'ko';
}

export function saveAppLanguage(lang: AppLanguage): void {
  try {
    localStorage.setItem(LANGUAGE_KEY, normalizeAppLanguage(lang));
  } catch {
    // ignore storage errors
  }
}

export function loadKeepLoggedIn(): boolean {
  try {
    return localStorage.getItem(KEEP_LOGGED_IN_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function saveKeepLoggedIn(keep: boolean): void {
  try {
    localStorage.setItem(KEEP_LOGGED_IN_KEY, keep ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export function createGuestProfile(nickname?: string): UserProfile {
  const lang = loadAppLanguage();
  const fallbackPrefix = lang === 'en' ? 'Adventurer' : lang === 'ja' ? '冒険者' : '모험가';
  return {
    nickname:
      nickname?.trim().slice(0, 20) ||
      `${fallbackPrefix}${Math.floor(100 + Math.random() * 899)}`,
    avatarData: '',
    avatarKind: 'none',
  };
}

export function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)')?.matches === true;
  const anyCoarse = window.matchMedia?.('(any-pointer: coarse)')?.matches === true;
  const noHover = window.matchMedia?.('(hover: none)')?.matches === true;
  const mobileUa = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  return coarse || (anyCoarse && noHover) || mobileUa;
}

export function detectCompactMobile(): boolean {
  if (typeof window === 'undefined') return false;
  return detectTouchDevice() || window.innerWidth <= 820;
}

export function getPresetSettings(preset: OptimizationPreset, isMobile = detectCompactMobile()): GameSettings {
  const currentLang = loadAppLanguage();
  if (preset === 'ultra_low') {
    return {
      preset: 'ultra_low',
      resolutionScale: isMobile ? 0.65 : 0.75,
      shadowsEnabled: false,
      shadowQuality: 'low',
      viewDistance: 'near',
      grassDensity: 0,
      particlesLevel: 'off',
      weatherEffects: false,
      fpsLimit: isMobile ? 30 : 60,
      distanceLod: true,
      cameraSensitivity: 1.0,
      masterVolume: 0.9,
      bgmVolume: 0.75,
      sfxVolume: 0.9,
      showFps: false,
      mobileUiScale: 'compact',
      uiScale: isMobile ? 0.92 : 1.0,
      language: currentLang,
    };
  }
  if (preset === 'high') {
    return {
      preset: 'high',
      resolutionScale: isMobile ? 1.0 : 1.25,
      shadowsEnabled: true,
      shadowQuality: isMobile ? 'medium' : 'high',
      viewDistance: 'far',
      grassDensity: 1.0,
      particlesLevel: 'high',
      weatherEffects: true,
      fpsLimit: 0,
      distanceLod: true,
      cameraSensitivity: 1.0,
      masterVolume: 0.9,
      bgmVolume: 0.75,
      sfxVolume: 0.9,
      showFps: false,
      mobileUiScale: isMobile ? 'compact' : 'normal',
      uiScale: isMobile ? 0.94 : 1.0,
      language: currentLang,
    };
  }
  // Balanced (optimized default — fast, crisp, low overhead)
  return {
    preset: 'balanced',
    resolutionScale: 1.0,
    shadowsEnabled: !isMobile,
    shadowQuality: isMobile ? 'low' : 'medium',
    viewDistance: isMobile ? 'near' : 'medium',
    grassDensity: isMobile ? 0.25 : 0.55,
    particlesLevel: isMobile ? 'low' : 'medium',
    weatherEffects: true,
    fpsLimit: isMobile ? 45 as unknown as 60 : 60,
    distanceLod: true,
    cameraSensitivity: 1.0,
    masterVolume: 0.9,
    bgmVolume: 0.75,
    sfxVolume: 0.9,
    showFps: false,
    mobileUiScale: 'compact',
    uiScale: isMobile ? 0.94 : 1.0,
    language: currentLang,
  };
}

export function getDefaultSettings(): GameSettings {
  const isMobile = detectCompactMobile();
  const base = getPresetSettings(isMobile ? 'ultra_low' : 'balanced', isMobile);
  if (isMobile) {
    base.fpsLimit = 60;
    base.weatherEffects = true;
    base.particlesLevel = 'low';
    base.grassDensity = 0.2;
  } else {
    base.fpsLimit = 60;
  }
  return base;
}

export function loadSettings(): GameSettings {
  const fallback = getDefaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const fpsLimit = parsed.fpsLimit === 30 || parsed.fpsLimit === 60 || parsed.fpsLimit === 0 ? parsed.fpsLimit : fallback.fpsLimit;
    const language = normalizeAppLanguage(parsed.language ?? loadAppLanguage());
    saveAppLanguage(language);
    return {
      ...fallback,
      ...parsed,
      fpsLimit,
      language,
      resolutionScale: Math.max(0.55, Math.min(1.5, Number(parsed.resolutionScale ?? fallback.resolutionScale))),
      grassDensity: Math.max(0, Math.min(1, Number(parsed.grassDensity ?? fallback.grassDensity))),
      cameraSensitivity: Math.max(0.4, Math.min(2.2, Number(parsed.cameraSensitivity ?? fallback.cameraSensitivity))),
      masterVolume: Math.max(0, Math.min(1, Number(parsed.masterVolume ?? fallback.masterVolume))),
      bgmVolume: Math.max(0, Math.min(1, Number(parsed.bgmVolume ?? fallback.bgmVolume))),
      sfxVolume: Math.max(0, Math.min(1, Number(parsed.sfxVolume ?? fallback.sfxVolume))),
      uiScale: Math.max(0.7, Math.min(1.3, Number(parsed.uiScale ?? fallback.uiScale))),
    };
  } catch {
    return fallback;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    const language = normalizeAppLanguage(settings.language);
    saveAppLanguage(language);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...settings, language }));
  } catch {
    // ignore storage quota
  }
}

export function loadLocalProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<UserProfile>;
      if (p.nickname && typeof p.nickname === 'string') {
        const validKind =
          p.avatarKind === 'google' || p.avatarKind === 'naver' || p.avatarKind === 'upload'
            ? p.avatarKind
            : 'none';
        return {
          nickname: p.nickname.trim().slice(0, 20) || '모험가',
          avatarData:
            validKind !== 'none' && typeof p.avatarData === 'string' ? p.avatarData : '',
          avatarKind: validKind,
        };
      }
    }
  } catch {
    // ignore
  }
  let legacyName = '';
  try {
    legacyName = localStorage.getItem('archepaw_player_name') || '';
  } catch {
    // ignore
  }
  return createGuestProfile(legacyName);
}

export function saveLocalProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    localStorage.setItem('archepaw_player_name', profile.nickname);
  } catch {
    // ignore
  }
}

export function sanitizeRoomCode(raw: string): string {
  let text = raw.trim();
  if (!text) return '';
  try {
    if (text.includes('room=')) {
      const url = new URL(text.startsWith('http') ? text : `https://archepaw.local/?${text.split('?').pop() || text}`);
      const r = url.searchParams.get('room');
      if (r) text = r;
    }
  } catch {
    // fallback to plain string cleaning
  }
  return text.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 28);
}

export function loadLocalSavedServers(): SavedServerEntry[] {
  try {
    const raw = localStorage.getItem(SERVERS_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        return list.filter(
          (item): item is SavedServerEntry =>
            !!item &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            typeof item.code === 'string',
        );
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_SAVED_SERVERS.map((s) => ({ ...s }));
}

export function saveLocalSavedServers(servers: SavedServerEntry[]): void {
  try {
    localStorage.setItem(SERVERS_KEY, JSON.stringify(servers.slice(0, 40)));
  } catch {
    // ignore
  }
}

export function loadLocalPlayHistory(): PlayHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        return list.filter(
          (item): item is PlayHistoryEntry =>
            !!item &&
            typeof item.id === 'string' &&
            typeof item.code === 'string' &&
            typeof item.playedAt === 'number',
        );
      }
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveLocalPlayHistory(history: PlayHistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 40)));
  } catch {
    // ignore
  }
}

export function makeSafeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 38);
}

/**
 * Center-crops and resizes an uploaded image file to a compact 160x160 JPEG data URL
 * so it works seamlessly offline (localStorage) and in Firestore (< 40KB).
 */
export function compressAvatarImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('이미지 파일만 업로드할 수 있습니다.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('이미지 파일을 읽지 못했습니다.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('지원되지 않는 이미지 형식입니다.'));
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('이미지 처리에 실패했습니다.'));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) * 0.5;
        const sy = (img.height - side) * 0.5;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        let dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        if (dataUrl.length > 140000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.58);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export interface PlayerStatistics {
  // 일반 · 이동
  playTimeSec: number;
  sessionsCount: number;
  walkDistanceM: number;
  sprintDistanceM: number;
  swimDistanceM: number;
  flyDistanceM: number;
  jumpsCount: number;
  deathsCount: number;
  highestLevel: number;
  // 채집 · 건축 (블록 / 자원)
  blocksMinedTotal: number;
  treesChopped: number;
  rocksMined: number;
  foragedTotal: number;
  housingPlaced: number;
  housingRemoved: number;
  housingRepaired: number;
  saplingsPlanted: number;
  // 전투 · 탐험
  monstersDefeated: number;
  spiritsDefeated: number;
  bossesDefeated: number;
  damageDealt: number;
  damageTaken: number;
  skillsCast: number;
  spiritsCaptured: number;
  trialTowerMaxFloor: number;
  highestWorldTier: number;
  // 제작 · 농사 · 요리
  weaponsCrafted: number;
  armorsCrafted: number;
  potionsCrafted: number;
  seedsPlanted: number;
  cropsWatered: number;
  cropsHarvested: number;
  dishesCooked: number;
  foodEaten: number;
  questsCompleted: number;
}

const STATS_KEY = 'archepaw_player_stats_v1';
const GUEST_FRIEND_KEY = 'archepaw_guest_friend_key_v1';

export function createEmptyPlayerStats(): PlayerStatistics {
  return {
    playTimeSec: 0,
    sessionsCount: 0,
    walkDistanceM: 0,
    sprintDistanceM: 0,
    swimDistanceM: 0,
    flyDistanceM: 0,
    jumpsCount: 0,
    deathsCount: 0,
    highestLevel: 1,
    blocksMinedTotal: 0,
    treesChopped: 0,
    rocksMined: 0,
    foragedTotal: 0,
    housingPlaced: 0,
    housingRemoved: 0,
    housingRepaired: 0,
    saplingsPlanted: 0,
    monstersDefeated: 0,
    spiritsDefeated: 0,
    bossesDefeated: 0,
    damageDealt: 0,
    damageTaken: 0,
    skillsCast: 0,
    spiritsCaptured: 0,
    trialTowerMaxFloor: 0,
    highestWorldTier: 1,
    weaponsCrafted: 0,
    armorsCrafted: 0,
    potionsCrafted: 0,
    seedsPlanted: 0,
    cropsWatered: 0,
    cropsHarvested: 0,
    dishesCooked: 0,
    foodEaten: 0,
    questsCompleted: 0,
  };
}

export function loadLocalPlayerStats(): PlayerStatistics {
  const base = createEmptyPlayerStats();
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<PlayerStatistics> | null;
    if (!parsed || typeof parsed !== 'object') return base;
    (Object.keys(base) as Array<keyof PlayerStatistics>).forEach((key) => {
      const val = parsed[key];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        base[key] = val;
      }
    });
    if (base.highestLevel < 1) base.highestLevel = 1;
    if (base.highestWorldTier < 1) base.highestWorldTier = 1;
  } catch {
    // ignore storage errors
  }
  return base;
}

export function saveLocalPlayerStats(stats: PlayerStatistics): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

export function getOrCreateGuestFriendKey(): string {
  try {
    const existing = localStorage.getItem(GUEST_FRIEND_KEY);
    if (existing && /^guest:[a-zA-Z0-9_-]{8,48}$/.test(existing)) {
      return existing;
    }
    const generated = `guest:${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem(GUEST_FRIEND_KEY, generated);
    return generated;
  } catch {
    return `guest:${Math.random().toString(36).slice(2, 14)}`;
  }
}

export interface StoredFriendBackup {
  playerKey: string;
  friendCode: string;
  nickname: string;
  avatarData?: string | null;
}

const FRIENDS_BACKUP_PREFIX = 'archepaw_friends_backup_v1:';

export function loadLocalFriendsBackup(accountKey: string): StoredFriendBackup[] {
  if (!accountKey || accountKey.startsWith('guest:')) return [];
  try {
    const raw = localStorage.getItem(`${FRIENDS_BACKUP_PREFIX}${accountKey}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is StoredFriendBackup =>
          !!item &&
          typeof item.playerKey === 'string' &&
          /^(fb|naver):[a-zA-Z0-9_-]{4,64}$/.test(item.playerKey) &&
          typeof item.nickname === 'string' &&
          item.nickname.trim().length > 0,
      )
      .slice(0, 100);
  } catch {
    return [];
  }
}

export function saveLocalFriendsBackup(accountKey: string, friends: StoredFriendBackup[]): void {
  if (!accountKey || accountKey.startsWith('guest:')) return;
  try {
    const sanitized = friends
      .filter(
        (f) =>
          /^(fb|naver):[a-zA-Z0-9_-]{4,64}$/.test(f.playerKey) &&
          f.playerKey !== accountKey &&
          f.nickname.trim().length > 0,
      )
      .slice(0, 100)
      .map((f) => ({
        playerKey: f.playerKey,
        friendCode: (f.friendCode || '').trim().toUpperCase(),
        nickname: f.nickname.trim().slice(0, 20),
        avatarData:
          typeof f.avatarData === 'string' && f.avatarData.startsWith('https://')
            ? f.avatarData.slice(0, 500)
            : null,
      }));
    localStorage.setItem(`${FRIENDS_BACKUP_PREFIX}${accountKey}`, JSON.stringify(sanitized));
  } catch {
    // ignore storage errors
  }
}


