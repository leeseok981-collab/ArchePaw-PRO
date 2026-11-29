import React, { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { GameEngine } from './game/engine';
import {
  AnySkillId,
  ArmorId,
  computeJewelBonusSummary,
  CookingRecipeId,
  DailyQuestId,
  DEFAULT_HOTBAR_SLOTS,
  EmoteId,
  FloatingFeedback,
  FoodId,
  HotbarItemId,
  HousingColorId,
  HousingKind,
  HousingMaterial,
  HousingStageId,
  HudSnapshot,
  JewelId,
  MapPingKind,
  PlayerClassId,
  QuestId,
  SeedId,
  SpawnEggId,
  TimePreset,
  WeaponId,
  WeatherKind,
  WORLD_TIERS,
  WorldRecord,
} from './game/types';
import {
  createWorldRecord,
  deleteWorldEntry,
  getTodayDateKey,
  loadWorldList,
} from './game/saveSystem';
import {
  createGuestProfile,
  DEFAULT_SAVED_SERVERS,
  detectTouchDevice,
  GameSettings,
  getOrCreateGuestFriendKey,
  loadKeepLoggedIn,
  loadLocalFriendsBackup,
  loadLocalPlayHistory,
  loadLocalPlayerStats,
  loadLocalProfile,
  loadLocalSavedServers,
  loadSettings,
  makeSafeDocId,
  PlayHistoryEntry,
  sanitizeRoomCode,
  SavedServerEntry,
  saveKeepLoggedIn,
  saveLocalFriendsBackup,
  saveLocalPlayHistory,
  saveLocalProfile,
  saveLocalSavedServers,
  saveSettings,
  StoredFriendBackup,
  UserProfile,
} from './game/userConfig';
import {
  addCloudPlayHistory,
  deleteCloudFriendRequest,
  deleteCloudPlayHistoryEntry,
  deleteCloudSavedServer,
  fallbackFriendCodeForKey,
  fetchAcceptedOutgoingCloudFriendRequests,
  fetchCloudFriends,
  fetchCloudPlayHistory,
  fetchCloudSavedServers,
  fetchCloudUserProfile,
  getFirebaseAuthErrorKorean,
  resolveGoogleRedirectResult,
  saveCloudUserProfile,
  setFirebasePersistence,
  signInWithGooglePopup,
  signOutAccount,
  subscribeAuth,
  testConnection,
  upsertCloudFriend,
  upsertCloudSavedServer,
  upsertPublicFriendProfile,
} from './firebase';
import {
  addNaverPlayHistory,
  deleteNaverPlayHistoryEntry,
  deleteNaverSavedServer,
  fetchNaverSession,
  type NaverAuthBundle,
  type NaverAuthUser,
  saveNaverCloudProfile,
  signOutNaverAccount,
  updateNaverSessionPersistence,
  upsertNaverSavedServer,
} from './naverAuth';
import { CreateWorldInput, TitleScreen } from './components/TitleScreen';
import { WorldLoadingScreen } from './components/WorldLoadingScreen';
import { GameHud } from './components/GameHud';
import type { WorkshopTab } from './components/WorkshopModal';
import { MobileControls } from './components/MobileControls';
import { SettingsModal } from './components/SettingsModal';
import { JoinCharacterConfig, MultiplayerModal } from './components/MultiplayerModal';
import { ProfileModal } from './components/ProfileModal';
import { WaveDropIntroOverlay } from './components/WaveDropIntroOverlay';
import { SecurityGatewayModal } from './components/SecurityGatewayModal';
import { LoginModal } from './components/LoginModal';
import { AdminSecurityDashboard } from './components/AdminSecurityDashboard';
import { EmailVerificationModal } from './components/EmailVerificationModal';
import { InquiryModal } from './components/InquiryModal';
import { apiUrl } from './apiBase';
import { useArchiTalk } from './architalk/useArchiTalk';
import { ArchiTalkWorkspace } from './components/architalk/ArchiTalkWorkspace';
import { VoiceCallWindow } from './components/architalk/VoiceCallWindow';
import { ScreenShareModal } from './components/architalk/ScreenShareModal';

const WorkshopModal = lazy(() =>
  import('./components/WorkshopModal').then((m) => ({ default: m.WorkshopModal })),
);
const MasteryModal = lazy(() =>
  import('./components/MasteryModal').then((m) => ({ default: m.MasteryModal })),
);
const TrialTowerModal = lazy(() =>
  import('./components/TrialTowerModal').then((m) => ({ default: m.TrialTowerModal })),
);
const CookingModal = lazy(() =>
  import('./components/CookingModal').then((m) => ({ default: m.CookingModal })),
);
const WorldMapModal = lazy(() =>
  import('./components/WorldMapModal').then((m) => ({ default: m.WorldMapModal })),
);

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || '알 수 없는 오류가 발생했습니다.' };
  }

  componentDidCatch(error: Error) {
    console.error('ArchePaw UI ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-[100dvh] flex items-center justify-center bg-[#0f141c] text-[#f7f3ea] p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#161e2a] border border-white/12 p-6 text-center space-y-4">
            <h2 className="text-lg font-bold text-[#fde047]">화면을 불러오는 중 문제가 발생했습니다</h2>
            <p className="text-xs text-[#94a3b8] leading-relaxed break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#facc15] hover:bg-[#fde047] text-[#171209] text-sm font-bold cursor-pointer"
            >
              다시 불러오기
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  gameMode: 'survival',
  worldId: null,
  worldName: '아키포우 월드',
  playerClass: 'warrior',
  worldTier: 1,
  zoneName: '시작 마을 · 중앙 광장',
  worldRadius: WORLD_TIERS[0].radius,
  playerX: 0,
  playerZ: 6.2,
  playerYaw: Math.PI,
  cameraYaw: 0,
  hp: 100,
  maxHp: 100,
  stamina: 100,
  maxStamina: 100,
  hunger: 100,
  maxHunger: 100,
  selectedFood: 'apple',
  cameraMode: 'third_back',
  cameraLocked: false,
  isFullscreen: false,
  isSprinting: false,
  isGrounded: true,
  isFlying: false,
  isSwimming: false,
  breath: 100,
  maxBreath: 100,
  level: 1,
  exp: 0,
  nextExp: 40,
  inventory: {
    wood: 3,
    stone: 2,
    iron: 0,
    crystal: 0,
    leather: 0,
    fang: 0,
    essence: 0,
    water_jewel: 0,
    flame_stone: 0,
    potion: 1,
    apple: 2,
    berry: 2,
    mushroom: 0,
    honey: 0,
    coconut: 0,
    cactus_fruit: 0,
    carrot: 0,
    meat: 0,
    wheat: 0,
    carrot_soup: 0,
    berry_jam: 0,
    honey_wheat_bread: 0,
    grilled_skewer: 0,
    royal_steak: 0,
    carrot_seed: 1,
    berry_seed: 0,
    wheat_seed: 1,
    workbench: 0,
    cooking_counter: 0,
  },
  upgrades: { toolLevel: 1, bootsLevel: 1, armorLevel: 1 },
  ownedWeapons: ['crystal_sword'],
  equippedWeapon: 'crystal_sword',
  ownedArmors: ['pioneer_denim'],
  equippedArmor: 'pioneer_denim',
  autoEquipTool: true,
  hotbarSlots: [...DEFAULT_HOTBAR_SLOTS],
  quests: [],
  dailyQuests: {
    dateKey: getTodayDateKey(),
    quests: [],
    coopSynced: false,
    completedCount: 0,
    totalCount: 6,
    allClearClaimed: false,
  },
  activeEmote: null,
  nearbyHint: null,
  gatherProgress: 0,
  isGathering: false,
  placedLanterns: 0,
  plantedSaplings: 0,
  harvestedTotal: 0,
  monstersDefeated: 0,
  bossesDefeated: 0,
  activeBoss: null,
  warriorSkills: [],
  allSkills: [],
  equippedSkillSlots: ['whirlwind', 'vanguard_dash', 'earthbreaker', 'warcry'],
  effectiveSkillSlots: [],
  advancementTier: 0,
  capturedMonsters: [],
  activeSummons: [],
  skillMasteryPoints: 1,
  warcryBuffRemaining: 0,
  warcryBuffDuration: 8,
  proficiencies: [],
  equippedJewels: [null, null, null, null, null, null],
  jewelBonuses: computeJewelBonusSummary([null, null, null, null, null, null]),
  inWaterfallCavern: false,
  inVolcanoCavern: false,
  waveDropIntroEvent: null,
  minimapEntities: [],
  bannerMessage: null,
  webglError: null,
  timeOfDay: 9.5,
  timeClockText: '09:30',
  timePhaseLabel: '아침',
  timePaused: false,
  weather: 'clear',
  weatherLabel: '맑음',
  autoWeather: true,
  rainGrowthBoost: false,
  windStrength: 0.25,
  nightCreaturesActive: false,
  bgmEnabled: true,
  bgmThemeLabel: '낮 테마 · 여명의 초원',
  housing: {
    mode: 'off',
    activeStage: 2,
    selectedBlueprint: 'floor',
    selectedMaterial: 'wood',
    selectedColor: 'natural',
    previewValid: false,
    previewReason: null,
    previewSnapped: false,
    previewRotationDeg: 0,
    previewLevel: 0,
    placingFromInventory: null,
    gridSnap: true,
    freeRotate: false,
    heightOffset: 0,
    claimedPlotsCount: 0,
    inClaimedPlot: false,
    canClaimPlotHere: false,
    claimPlotReason: null,
    selectedHouse: null,
    placedCount: 0,
    inCompletedHouse: false,
    completedHouseRoomCount: 0,
    damagedPieceCount: 0,
  },
  multiplayer: {
    connected: false,
    roomId: 'main',
    playerId: '',
    playerName: '냥기사',
    onlineCount: 1,
    remotePlayers: [],
  },
  trialTower: {
    activeFloor: null,
    highestClearedFloor: 0,
    lastClearedFloor: null,
    nearTower: false,
    inDungeon: false,
    activeFilterHex: null,
    activeBossTitle: null,
  },
  nearbyMonsters: [],
  mapPings: [],
  lastSavedAt: null,
  hasSavedGame: false,
  saveSummary: null,
  playerStats: typeof window !== 'undefined' ? loadLocalPlayerStats() : undefined,
  fps: 60,
};

function mergeSavedServers(
  cloud: SavedServerEntry[],
  local: SavedServerEntry[],
): SavedServerEntry[] {
  const byCode = new Map<string, SavedServerEntry>();
  for (const s of [...local, ...cloud]) {
    const code = sanitizeRoomCode(s.code);
    if (!code) continue;
    const prev = byCode.get(code);
    if (!prev || (s.lastPlayedAt || 0) >= (prev.lastPlayedAt || 0)) {
      byCode.set(code, { ...s, code });
    }
  }
  return Array.from(byCode.values())
    .sort((a, b) => (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0))
    .slice(0, 40);
}

function mergePlayHistory(
  cloud: PlayHistoryEntry[],
  local: PlayHistoryEntry[],
): PlayHistoryEntry[] {
  const byId = new Map<string, PlayHistoryEntry>();
  for (const h of [...local, ...cloud]) {
    if (!h.id || !h.code) continue;
    const prev = byId.get(h.id);
    if (!prev || h.playedAt > prev.playedAt) {
      byId.set(h.id, h);
    }
  }
  return Array.from(byId.values())
    .sort((a, b) => b.playedAt - a.playedAt)
    .slice(0, 40);
}

function ArchePawApp() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [feedbacks, setFeedbacks] = useState<FloatingFeedback[]>([]);
  const [muted, setMuted] = useState(false);

  // Network Online / Offline Dual-Mode Status
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  // Detailed Settings & Performance Optimization State
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());

  // Firebase + Naver Auth + Profile + Minecraft-style Multiplayer Server List & Play History
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [naverUser, setNaverUser] = useState<NaverAuthUser | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [noticeToast, setNoticeToast] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile>(() => loadLocalProfile());
  const [savedServers, setSavedServers] = useState<SavedServerEntry[]>(() =>
    loadLocalSavedServers(),
  );
  const [playHistory, setPlayHistory] = useState<PlayHistoryEntry[]>(() =>
    loadLocalPlayHistory(),
  );

  const [mobileTouchEnabled, setMobileTouchEnabled] = useState<boolean>(() =>
    detectTouchDevice(),
  );
  const manualTouchOverrideRef = useRef(false);
  const [questLogOpen, setQuestLogOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth >= 820;
  });
  const [minimapOpen, setMinimapOpen] = useState<boolean>(true);
  const [emoteWheelOpen, setEmoteWheelOpen] = useState(false);
  const [masteryOpen, setMasteryOpen] = useState(false);
  const [trialTowerOpen, setTrialTowerOpen] = useState(false);
  const [workshopOpen, setWorkshopOpen] = useState(false);
  const [workshopTab, setWorkshopTab] = useState<WorkshopTab>('inventory');
  const [cookingModalOpen, setCookingModalOpen] = useState(false);
  const [worldMapOpen, setWorldMapOpen] = useState(false);

  // World List & Loading Screen State
  const [worlds, setWorlds] = useState<WorldRecord[]>(() => loadWorldList());
  const [loadingWorld, setLoadingWorld] = useState<{
    world: WorldRecord;
    progress: number;
    stageLabel: string;
  } | null>(null);
  const loadingTimersRef = useRef<number[]>([]);

  // New Top-Level Modals (Accessible from Main Menu & In-Game)
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [multiplayerOpen, setMultiplayerOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [securityVerified, setSecurityVerified] = useState<boolean>(false);
  const [keepLoggedIn, setKeepLoggedIn] = useState<boolean>(() => loadKeepLoggedIn());
  const [verifiedGoogleUids, setVerifiedGoogleUids] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const storage = loadKeepLoggedIn() ? localStorage : sessionStorage;
      const raw = storage.getItem('archepaw_verified_google_uids_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
    } catch {
      return [];
    }
  });
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginModalMode, setLoginModalMode] = useState<'login' | 'register'>('login');
  const [loginSwitchMode, setLoginSwitchMode] = useState(false);
  const [adminDashboardOpen, setAdminDashboardOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryMode, setInquiryMode] = useState<'compose' | 'inbox'>('compose');
  const [unreadInquiryCount, setUnreadInquiryCount] = useState(0);
  const [isScreenShareModalOpen, setIsScreenShareModalOpen] = useState(false);
  const [mobileDockCollapsed, setMobileDockCollapsed] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth < 820,
  );
  const activeAccountKeyRef = useRef<string | null>(null);
  const archiTalkRefreshRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('archepaw_security_verified');
      } catch {
        // ignore
      }
    }
  }, []);

  const handleSecurityVerified = useCallback(() => {
    setSecurityVerified(true);
  }, []);

  const clearLoadingTimers = useCallback(() => {
    for (const id of loadingTimersRef.current) {
      window.clearTimeout(id);
    }
    loadingTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearLoadingTimers();
    };
  }, [clearLoadingTimers]);

  const showToast = useCallback((msg: string) => {
    setNoticeToast(msg);
    window.setTimeout(() => {
      setNoticeToast((cur) => (cur === msg ? null : cur));
    }, 3200);
  }, []);

  // Track browser online / offline status seamlessly
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      engineRef.current?.setOfflineMode(false);
    };
    const onOffline = () => {
      setIsOnline(false);
      engineRef.current?.setOfflineMode(true);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Auto-switch touch joystick/buttons vs PC mouse controls on pointer interaction
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (manualTouchOverrideRef.current) return;
      if (e.pointerType === 'touch') {
        setMobileTouchEnabled(true);
      } else if (e.pointerType === 'mouse' && window.innerWidth >= 768) {
        setMobileTouchEnabled(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, []);

  const resetAccountScopedState = useCallback((nextNickname?: string) => {
    const freshProfile = createGuestProfile(nextNickname);
    const freshServers = DEFAULT_SAVED_SERVERS.map((s) => ({ ...s }));
    setProfile(freshProfile);
    saveLocalProfile(freshProfile);
    engineRef.current?.setMultiplayerName(freshProfile.nickname);
    setSavedServers(freshServers);
    saveLocalSavedServers(freshServers);
    setPlayHistory([]);
    saveLocalPlayHistory([]);
  }, []);

  const persistVerifiedGoogleUids = useCallback((uids: string[], keep: boolean) => {
    try {
      if (keep) {
        localStorage.setItem('archepaw_verified_google_uids_v1', JSON.stringify(uids));
        sessionStorage.removeItem('archepaw_verified_google_uids_v1');
      } else {
        sessionStorage.setItem('archepaw_verified_google_uids_v1', JSON.stringify(uids));
        localStorage.removeItem('archepaw_verified_google_uids_v1');
      }
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const hydrateAccountFriends = useCallback(
    async (info: {
      accountKey: string;
      nickname: string;
      avatarData?: string | null;
      fbUser?: User | null;
    }) => {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          'X-Guest-Friend-Key': getOrCreateGuestFriendKey(),
        };
        if (info.fbUser) {
          const token = await info.fbUser.getIdToken().catch(() => null);
          if (token) headers.Authorization = `Bearer ${token}`;
        }
        const hbRes = await fetch(apiUrl('/api/friends/heartbeat'), {
          method: 'POST',
          credentials: 'same-origin',
          headers,
          body: JSON.stringify({
            nickname: info.nickname,
            avatarData:
              typeof info.avatarData === 'string' && info.avatarData.startsWith('https://')
                ? info.avatarData
                : undefined,
          }),
        }).catch(() => null);
        const hbData =
          hbRes && hbRes.ok
            ? ((await hbRes.json().catch(() => null)) as { myFriendCode?: string } | null)
            : null;

        const mergedMap = new Map<string, StoredFriendBackup>();
        for (const lf of loadLocalFriendsBackup(info.accountKey)) {
          mergedMap.set(lf.playerKey, lf);
        }

        if (info.fbUser) {
          const uid = info.fbUser.uid;
          void upsertPublicFriendProfile(uid, {
            friendCode: hbData?.myFriendCode || fallbackFriendCodeForKey(`fb:${uid}`),
            nickname: info.nickname,
            avatarUrl: info.avatarData || null,
          });
          const [cloudFriends, acceptedOutgoing] = await Promise.all([
            fetchCloudFriends(uid),
            fetchAcceptedOutgoingCloudFriendRequests(uid),
          ]);
          if (cloudFriends) {
            for (const cf of cloudFriends) {
              mergedMap.set(cf.playerKey, {
                playerKey: cf.playerKey,
                friendCode: cf.friendCode,
                nickname: cf.nickname,
                avatarData: cf.avatarData || null,
              });
            }
          }
          for (const acc of acceptedOutgoing) {
            if (acc.toKey && acc.toKey !== `fb:${uid}`) {
              const promoted: StoredFriendBackup = {
                playerKey: acc.toKey,
                friendCode: acc.toCode,
                nickname: acc.toNickname,
                avatarData: null,
              };
              mergedMap.set(acc.toKey, promoted);
              void upsertCloudFriend(uid, promoted);
            }
            void deleteCloudFriendRequest(acc.id);
          }
        }

        const toSync = Array.from(mergedMap.values());
        if (toSync.length > 0) {
          await fetch(apiUrl('/api/friends/sync'), {
            method: 'POST',
            credentials: 'same-origin',
            headers,
            body: JSON.stringify({ friends: toSync }),
          }).catch(() => {});
        }

        const friendsRes = await fetch(apiUrl('/api/friends'), {
          method: 'GET',
          credentials: 'same-origin',
          headers,
        }).catch(() => null);
        if (friendsRes && friendsRes.ok) {
          const friendsData = (await friendsRes.json().catch(() => null)) as {
            success?: boolean;
            friends?: Array<{
              playerKey: string;
              friendCode: string;
              nickname: string;
              avatarData?: string | null;
            }>;
          } | null;
          if (friendsData?.success && Array.isArray(friendsData.friends)) {
            const accountFriends = friendsData.friends
              .filter((f) => !f.playerKey.startsWith('guest:'))
              .map((f) => ({
                playerKey: f.playerKey,
                friendCode: f.friendCode,
                nickname: f.nickname,
                avatarData: f.avatarData || null,
              }));
            saveLocalFriendsBackup(info.accountKey, accountFriends);
            if (info.fbUser) {
              for (const f of accountFriends) {
                if (!mergedMap.has(f.playerKey)) {
                  void upsertCloudFriend(info.fbUser.uid, f);
                }
              }
            }
          }
        }
        await archiTalkRefreshRef.current?.();
      } catch {
        // ignore transient friend hydration failure
      }
    },
    [],
  );

  const applyNaverBundle = useCallback((bundle: NaverAuthBundle) => {
    const nextKey = `naver:${bundle.user.uid}`;
    const isAccountChange =
      activeAccountKeyRef.current !== null && activeAccountKeyRef.current !== nextKey;
    activeAccountKeyRef.current = nextKey;

    setNaverUser(bundle.user);

    const localProf = loadLocalProfile();
    let resolvedProfile: UserProfile;
    if (bundle.profile && bundle.profile.nickname) {
      const resolvedKind =
        bundle.profile.avatarKind === 'naver' || bundle.profile.avatarKind === 'upload'
          ? bundle.profile.avatarKind
          : 'none';
      const resolved: UserProfile = {
        nickname: bundle.profile.nickname,
        avatarData:
          resolvedKind !== 'none'
            ? bundle.profile.avatarData || bundle.user.profileImage || ''
            : '',
        avatarKind: resolvedKind,
      };
      resolvedProfile = resolved;
      setProfile(resolved);
      saveLocalProfile(resolved);
      engineRef.current?.setMultiplayerName(resolved.nickname);
    } else {
      const hasCustomLocalName =
        !isAccountChange &&
        localProf.nickname &&
        !localProf.nickname.startsWith('모험가') &&
        !localProf.nickname.startsWith('냥기사');
      const resolvedName = (
        bundle.user.nickname ||
        (hasCustomLocalName ? localProf.nickname : '모험가')
      ).slice(0, 20);
      const keepLocalUpload = !isAccountChange && localProf.avatarKind === 'upload';
      const resolved: UserProfile = {
        nickname: resolvedName,
        avatarData: keepLocalUpload ? localProf.avatarData : bundle.user.profileImage || '',
        avatarKind: keepLocalUpload
          ? 'upload'
          : bundle.user.profileImage
            ? 'naver'
            : 'none',
      };
      resolvedProfile = resolved;
      setProfile(resolved);
      saveLocalProfile(resolved);
      engineRef.current?.setMultiplayerName(resolved.nickname);
      void saveNaverCloudProfile(resolved);
    }

    if (isAccountChange) {
      const nextServers =
        bundle.savedServers.length > 0
          ? bundle.savedServers
          : DEFAULT_SAVED_SERVERS.map((s) => ({ ...s }));
      setSavedServers(nextServers);
      saveLocalSavedServers(nextServers);
      setPlayHistory(bundle.playHistory);
      saveLocalPlayHistory(bundle.playHistory);
    } else {
      if (bundle.savedServers.length > 0) {
        const mergedServers = mergeSavedServers(bundle.savedServers, loadLocalSavedServers());
        setSavedServers(mergedServers);
        saveLocalSavedServers(mergedServers);
      }
      if (bundle.playHistory.length > 0) {
        const mergedHistory = mergePlayHistory(bundle.playHistory, loadLocalPlayHistory());
        setPlayHistory(mergedHistory);
        saveLocalPlayHistory(mergedHistory);
      }
    }

    void hydrateAccountFriends({
      accountKey: nextKey,
      nickname: resolvedProfile.nickname,
      avatarData:
        resolvedProfile.avatarKind === 'naver' ? resolvedProfile.avatarData : null,
    });
  }, [hydrateAccountFriends]);

  const handleNaverAuthenticated = useCallback(
    (bundle: NaverAuthBundle) => {
      if (firebaseUser) {
        void signOutAccount().catch(() => {});
      }
      setLoginSwitchMode(false);
      applyNaverBundle(bundle);
    },
    [applyNaverBundle, firebaseUser],
  );

  const openLoginWithMode = useCallback((mode: 'login' | 'register') => {
    setLoginSwitchMode(false);
    setLoginModalMode(mode);
    setLoginModalOpen(true);
  }, []);

  // Restore Naver server session on load / return visit
  useEffect(() => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    let cancelled = false;
    void fetchNaverSession().then((bundle) => {
      if (!cancelled && bundle) {
        applyNaverBundle(bundle);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [applyNaverBundle]);

  // Firebase connectivity probe + Auth subscription + Cloud Sync
  useEffect(() => {
    void testConnection();
    void resolveGoogleRedirectResult();
    const unsub = subscribeAuth((user) => {
      setFirebaseUser(user);
      if (user) {
        setNaverUser(null);
      }
      if (!user || !navigator.onLine) return;

      const nextKey = `fb:${user.uid}`;
      const isAccountChange =
        activeAccountKeyRef.current !== null && activeAccountKeyRef.current !== nextKey;
      activeAccountKeyRef.current = nextKey;

      void (async () => {
        const [cloudProfile, cloudServers, cloudHistory] = await Promise.all([
          fetchCloudUserProfile(user.uid),
          fetchCloudSavedServers(user.uid),
          fetchCloudPlayHistory(user.uid),
        ]);

        const localProf = loadLocalProfile();
        let resolvedProfile: UserProfile;
        if (cloudProfile && cloudProfile.nickname) {
          const resolvedKind =
            cloudProfile.avatarKind === 'google' || cloudProfile.avatarKind === 'upload'
              ? cloudProfile.avatarKind
              : 'none';
          const resolved: UserProfile = {
            nickname: cloudProfile.nickname,
            avatarData:
              resolvedKind !== 'none' ? cloudProfile.avatarData || user.photoURL || '' : '',
            avatarKind: resolvedKind,
          };
          resolvedProfile = resolved;
          setProfile(resolved);
          saveLocalProfile(resolved);
          engineRef.current?.setMultiplayerName(resolved.nickname);
        } else {
          // Initialize cloud profile from Google account or clean default
          const hasCustomLocalName =
            !isAccountChange &&
            localProf.nickname &&
            !localProf.nickname.startsWith('모험가') &&
            !localProf.nickname.startsWith('냥기사');
          const fallbackName = hasCustomLocalName
            ? localProf.nickname
            : (user.displayName || '모험가').slice(0, 20);
          const keepLocalUpload = !isAccountChange && localProf.avatarKind === 'upload';
          const resolved: UserProfile = {
            nickname: fallbackName,
            avatarData: keepLocalUpload ? localProf.avatarData : user.photoURL || '',
            avatarKind: keepLocalUpload ? 'upload' : user.photoURL ? 'google' : 'none',
          };
          resolvedProfile = resolved;
          setProfile(resolved);
          saveLocalProfile(resolved);
          engineRef.current?.setMultiplayerName(resolved.nickname);
          void saveCloudUserProfile(user.uid, resolved);
        }

        if (isAccountChange) {
          const nextServers =
            cloudServers && cloudServers.length > 0
              ? cloudServers
              : DEFAULT_SAVED_SERVERS.map((s) => ({ ...s }));
          setSavedServers(nextServers);
          saveLocalSavedServers(nextServers);
          const nextHistory = cloudHistory || [];
          setPlayHistory(nextHistory);
          saveLocalPlayHistory(nextHistory);
        } else {
          if (cloudServers) {
            const mergedServers = mergeSavedServers(cloudServers, loadLocalSavedServers());
            setSavedServers(mergedServers);
            saveLocalSavedServers(mergedServers);
          }
          if (cloudHistory) {
            const mergedHistory = mergePlayHistory(cloudHistory, loadLocalPlayHistory());
            setPlayHistory(mergedHistory);
            saveLocalPlayHistory(mergedHistory);
          }
        }

        void hydrateAccountFriends({
          accountKey: nextKey,
          nickname: resolvedProfile.nickname,
          avatarData:
            resolvedProfile.avatarKind === 'google'
              ? resolvedProfile.avatarData
              : user.photoURL || null,
          fbUser: user,
        });
      })();
    });
    return () => unsub();
  }, [hydrateAccountFriends]);

  const pushFeedback = useCallback((item: FloatingFeedback) => {
    setFeedbacks((prev) => [...prev.slice(-6), item]);
    window.setTimeout(() => {
      setFeedbacks((prev) => prev.filter((f) => f.id !== item.id));
    }, 1250);
  }, []);

  const openWorkshop = useCallback((tab: WorkshopTab) => {
    setEmoteWheelOpen(false);
    setMasteryOpen(false);
    setTrialTowerOpen(false);
    setCookingModalOpen(false);
    setWorldMapOpen(false);
    setSettingsOpen(false);
    setMultiplayerOpen(false);
    setProfileOpen(false);
    setWorkshopTab(tab);
    setWorkshopOpen(true);
    engineRef.current?.setPhase('paused');
  }, []);

  const openCooking = useCallback(() => {
    setEmoteWheelOpen(false);
    setMasteryOpen(false);
    setTrialTowerOpen(false);
    setWorkshopOpen(false);
    setWorldMapOpen(false);
    setSettingsOpen(false);
    setMultiplayerOpen(false);
    setProfileOpen(false);
    setCookingModalOpen(true);
    engineRef.current?.setPhase('paused');
  }, []);

  const openTrialTower = useCallback(() => {
    setEmoteWheelOpen(false);
    setMasteryOpen(false);
    setWorkshopOpen(false);
    setCookingModalOpen(false);
    setWorldMapOpen(false);
    setTrialTowerOpen(true);
  }, []);

  const closeModals = useCallback(() => {
    setWorkshopOpen(false);
    setCookingModalOpen(false);
    setMasteryOpen(false);
    setTrialTowerOpen(false);
    setWorldMapOpen(false);
    setSettingsOpen(false);
    setMultiplayerOpen(false);
    setProfileOpen(false);
    engineRef.current?.setPhase('playing');
  }, []);

  const toggleQuestLog = useCallback(() => {
    setQuestLogOpen((v) => !v);
  }, []);

  const toggleEmoteWheel = useCallback(() => {
    setMasteryOpen(false);
    setTrialTowerOpen(false);
    setWorldMapOpen(false);
    setEmoteWheelOpen((v) => !v);
  }, []);

  const toggleMastery = useCallback(() => {
    setEmoteWheelOpen(false);
    setTrialTowerOpen(false);
    setWorldMapOpen(false);
    setMasteryOpen((v) => !v);
  }, []);

  const toggleWorldMap = useCallback(() => {
    setEmoteWheelOpen(false);
    setMasteryOpen(false);
    setTrialTowerOpen(false);
    setWorldMapOpen((v) => !v);
  }, []);

  useEffect(() => {
    if (
      !emoteWheelOpen &&
      !masteryOpen &&
      !trialTowerOpen &&
      !cookingModalOpen &&
      !worldMapOpen &&
      !settingsOpen &&
      !multiplayerOpen &&
      !profileOpen
    ) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopImmediatePropagation();
        e.preventDefault();
        const wasCooking = cookingModalOpen;
        setEmoteWheelOpen(false);
        setMasteryOpen(false);
        setTrialTowerOpen(false);
        setCookingModalOpen(false);
        setWorldMapOpen(false);
        setSettingsOpen(false);
        setMultiplayerOpen(false);
        setProfileOpen(false);
        if (wasCooking) {
          engineRef.current?.setPhase('playing');
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [
    emoteWheelOpen,
    masteryOpen,
    trialTowerOpen,
    cookingModalOpen,
    worldMapOpen,
    settingsOpen,
    multiplayerOpen,
    profileOpen,
  ]);

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const engine = new GameEngine(mountEl, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onFloatingFeedback: pushFeedback,
      onOpenWorkshop: openWorkshop,
      onOpenCooking: openCooking,
      onOpenTrialTower: openTrialTower,
      onToggleQuestLog: toggleQuestLog,
      onToggleEmoteWheel: toggleEmoteWheel,
      onToggleMastery: toggleMastery,
      onToggleWorldMap: toggleWorldMap,
    });
    engineRef.current = engine;

    // Immediately apply initial settings, offline state, and profile nickname
    const initialSettings = loadSettings();
    engine.applySettings(initialSettings);
    engine.setOfflineMode(!navigator.onLine);
    const initialProfile = loadLocalProfile();
    if (initialProfile.nickname) {
      engine.setMultiplayerName(initialProfile.nickname);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [
    pushFeedback,
    openWorkshop,
    openCooking,
    openTrialTower,
    toggleQuestLog,
    toggleEmoteWheel,
    toggleMastery,
    toggleWorldMap,
  ]);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    engineRef.current?.applySettings(next);
  }, []);

  const handleReturnToTitle = useCallback(() => {
    setWorkshopOpen(false);
    setCookingModalOpen(false);
    setWorldMapOpen(false);
    setSettingsOpen(false);
    setMultiplayerOpen(false);
    setProfileOpen(false);
    setEmoteWheelOpen(false);
    setMasteryOpen(false);
    setTrialTowerOpen(false);
    setQuestLogOpen(false);
    engineRef.current?.returnToTitle();
    setWorlds(loadWorldList());
  }, []);

  const handleToggleKeepLoggedIn = useCallback(
    (next: boolean) => {
      setKeepLoggedIn(next);
      saveKeepLoggedIn(next);
      void setFirebasePersistence(next);
      if (naverUser && isOnline) {
        void updateNaverSessionPersistence(next);
      }
      persistVerifiedGoogleUids(verifiedGoogleUids, next);
      showToast(
        next
          ? '로그인 유지가 켜졌습니다. 나갔다 와도 로그인 상태가 유지됩니다.'
          : '로그인 유지가 꺼졌습니다. 창을 닫으면 자동으로 로그아웃됩니다.',
      );
    },
    [naverUser, isOnline, verifiedGoogleUids, persistVerifiedGoogleUids, showToast],
  );

  const handleSignInGoogle = useCallback(
    async (intent: 'login' | 'register' | 'switch' = 'login') => {
      if (!isOnline) {
        showToast('오프라인 상태에서는 Google 로그인을 사용할 수 없습니다.');
        return;
      }
      setAuthBusy(true);
      try {
        const { user } = await signInWithGooglePopup(intent);
        if (user) {
          setLoginSwitchMode(false);
          setLoginModalOpen(false);
          showToast(`${user.displayName || user.email || '계정'}으로 Google 로그인되었습니다.`);
        }
      } catch (err) {
        const msg =
          err instanceof Error && err.message.includes('popup-closed')
            ? 'Google 로그인 창이 닫혔습니다.'
            : getFirebaseAuthErrorKorean(err);
        showToast(msg);
      } finally {
        setAuthBusy(false);
      }
    },
    [isOnline, showToast, verifiedGoogleUids],
  );

  const handleSignOutAll = useCallback(
    async (options?: { silent?: boolean }) => {
      setAuthBusy(true);
      try {
        const prevUid = firebaseUser?.uid;
        if (firebaseUser) {
          await signOutAccount();
        }
        if (naverUser) {
          await signOutNaverAccount().catch(() => {});
          setNaverUser(null);
        }
        if (prevUid) {
          setVerifiedGoogleUids((prev) => {
            const next = prev.filter((id) => id !== prevUid);
            persistVerifiedGoogleUids(next, keepLoggedIn);
            return next;
          });
        }
        activeAccountKeyRef.current = null;
        resetAccountScopedState();
        if (!options?.silent) {
          showToast('로그아웃되었습니다. 로컬 게스트 프로필로 전환되었습니다.');
        }
      } catch {
        if (!options?.silent) {
          showToast('로그아웃 처리 중 오류가 발생했습니다.');
        }
      } finally {
        setAuthBusy(false);
      }
    },
    [
      firebaseUser,
      naverUser,
      keepLoggedIn,
      persistVerifiedGoogleUids,
      resetAccountScopedState,
      showToast,
    ],
  );

  const handleSwitchAccount = useCallback(() => {
    setProfileOpen(false);
    void handleSignOutAll({ silent: true });
    setLoginModalMode('login');
    setLoginSwitchMode(true);
    setLoginModalOpen(true);
    showToast('이전 계정을 정리했습니다. 새로 로그인할 계정을 선택해 주세요.');
  }, [handleSignOutAll, showToast]);

  const handleSaveProfile = useCallback(
    (next: UserProfile) => {
      setProfile(next);
      saveLocalProfile(next);
      engineRef.current?.setMultiplayerName(next.nickname);
      if (firebaseUser && isOnline) {
        void saveCloudUserProfile(firebaseUser.uid, next);
      } else if (naverUser && isOnline) {
        void saveNaverCloudProfile(next);
      }
      showToast('프로필이 저장되었습니다.');
    },
    [firebaseUser, naverUser, isOnline, showToast],
  );

  // Minecraft-style Server List: Add Server (saved to list)
  const handleAddServer = useCallback(
    (name: string, code: string) => {
      const cleanCode = sanitizeRoomCode(code);
      const cleanName = name.trim().slice(0, 32) || cleanCode;
      if (!cleanCode) return;

      setSavedServers((prev) => {
        const existing = prev.find((s) => s.code.toLowerCase() === cleanCode.toLowerCase());
        let entry: SavedServerEntry;
        let nextList: SavedServerEntry[];
        if (existing) {
          entry = { ...existing, name: cleanName, code: cleanCode };
          nextList = [entry, ...prev.filter((s) => s.id !== existing.id)];
        } else {
          entry = {
            id: makeSafeDocId('srv'),
            name: cleanName,
            code: cleanCode,
            lastPlayedAt: 0,
          };
          nextList = [entry, ...prev].slice(0, 40);
        }
        saveLocalSavedServers(nextList);
        if (firebaseUser && isOnline) {
          void upsertCloudSavedServer(firebaseUser.uid, entry);
        } else if (naverUser && isOnline) {
          void upsertNaverSavedServer(entry);
        }
        return nextList;
      });
      showToast(`서버 "${cleanName}" 목록에 저장됨`);
    },
    [firebaseUser, naverUser, isOnline, showToast],
  );

  const handleDeleteServer = useCallback(
    (serverId: string) => {
      setSavedServers((prev) => {
        const nextList = prev.filter((s) => s.id !== serverId);
        saveLocalSavedServers(nextList);
        return nextList;
      });
      if (firebaseUser && isOnline) {
        void deleteCloudSavedServer(firebaseUser.uid, serverId);
      } else if (naverUser && isOnline) {
        void deleteNaverSavedServer(serverId);
      }
    },
    [firebaseUser, naverUser, isOnline],
  );

  const launchWorldWithLoading = useCallback(
    (world: WorldRecord, customNickname?: string) => {
      clearLoadingTimers();
      setLoadingWorld({
        world,
        progress: 14,
        stageLabel: '월드 지형과 수변을 준비하는 중...',
      });

      const t1 = window.setTimeout(() => {
        setLoadingWorld((cur) =>
          cur ? { ...cur, progress: 46, stageLabel: '자원·생태계·건축 데이터를 불러오는 중...' } : null,
        );
      }, 170);

      const t2 = window.setTimeout(() => {
        engineRef.current?.startWorld(world, customNickname || profile.nickname);
        setLoadingWorld((cur) =>
          cur
            ? {
                ...cur,
                progress: 82,
                stageLabel: world.isMultiplayer
                  ? `멀티플레이 코드 ${world.roomCode} 연결 중...`
                  : '모험 입장 준비를 마무리하는 중...',
              }
            : null,
        );
      }, 390);

      const t3 = window.setTimeout(() => {
        setWorlds(loadWorldList());
        setLoadingWorld((cur) => (cur ? { ...cur, progress: 100, stageLabel: '입장 완료!' } : null));
      }, 760);

      const t4 = window.setTimeout(() => {
        setLoadingWorld(null);
      }, 1020);

      loadingTimersRef.current = [t1, t2, t3, t4];
    },
    [clearLoadingTimers, profile.nickname],
  );

  const handleCreateWorld = useCallback(
    (input: CreateWorldInput) => {
      const cleanName = input.nickname.trim().slice(0, 20) || profile.nickname;
      if (cleanName && cleanName !== profile.nickname) {
        const nextProf: UserProfile = { ...profile, nickname: cleanName };
        setProfile(nextProf);
        saveLocalProfile(nextProf);
        if (firebaseUser && isOnline) {
          void saveCloudUserProfile(firebaseUser.uid, nextProf);
        } else if (naverUser && isOnline) {
          void saveNaverCloudProfile(nextProf);
        }
      }
      const record = createWorldRecord({
        name: input.name,
        gameMode: input.gameMode,
        playerClass: input.playerClass,
        isMultiplayer: input.isMultiplayer,
        roomCode: input.roomCode,
      });
      setWorlds(loadWorldList());
      launchWorldWithLoading(record, cleanName);
    },
    [profile, firebaseUser, naverUser, isOnline, launchWorldWithLoading],
  );

  const handleEnterWorld = useCallback(
    (world: WorldRecord) => {
      launchWorldWithLoading(world, profile.nickname);
    },
    [launchWorldWithLoading, profile.nickname],
  );

  const handleDeleteWorld = useCallback(
    (worldId: string) => {
      const remaining = deleteWorldEntry(worldId);
      setWorlds(remaining);
      showToast('월드가 삭제되었습니다.');
    },
    [showToast],
  );

  const handleSpawnEgg = useCallback((eggId: SpawnEggId) => {
    engineRef.current?.spawnMonsterFromEgg(eggId);
  }, []);

  const enterWorldAfterServerConnect = useCallback(
    (roomCode?: string, charCfg?: JoinCharacterConfig) => {
      setMultiplayerOpen(false);
      const chosenNick = charCfg?.nickname?.trim().slice(0, 20) || profile.nickname;
      if (charCfg?.nickname && chosenNick !== profile.nickname) {
        const nextProf: UserProfile = { ...profile, nickname: chosenNick };
        setProfile(nextProf);
        saveLocalProfile(nextProf);
        if (firebaseUser && isOnline) {
          void saveCloudUserProfile(firebaseUser.uid, nextProf);
        } else if (naverUser && isOnline) {
          void saveNaverCloudProfile(nextProf);
        }
      }
      if (hud.phase === 'title') {
        const existingWorlds = loadWorldList();
        let targetWorld: WorldRecord;
        if (charCfg?.freshStart || existingWorlds.length === 0) {
          targetWorld = createWorldRecord({
            name: roomCode ? `멀티 월드 (${roomCode})` : '멀티플레이 월드',
            gameMode: charCfg?.gameMode || 'survival',
            playerClass: charCfg?.playerClass || hud.playerClass,
            isMultiplayer: true,
            roomCode: roomCode || 'main',
          });
          setWorlds(loadWorldList());
        } else {
          targetWorld = {
            ...existingWorlds[0],
            playerClass: charCfg?.playerClass || existingWorlds[0].playerClass,
            gameMode: charCfg?.gameMode || existingWorlds[0].gameMode,
            isMultiplayer: true,
            roomCode: roomCode || existingWorlds[0].roomCode || 'main',
          };
        }
        launchWorldWithLoading(targetWorld, chosenNick);
      } else if (hud.phase === 'paused') {
        setWorkshopOpen(false);
        engineRef.current?.setPhase('playing');
      }
    },
    [
      hud.phase,
      hud.playerClass,
      profile,
      firebaseUser,
      naverUser,
      isOnline,
      launchWorldWithLoading,
    ],
  );

  const recordPlayHistory = useCallback(
    (code: string, serverName: string, directConnect: boolean) => {
      const entry: PlayHistoryEntry = {
        id: makeSafeDocId('hist'),
        code,
        serverName,
        directConnect,
        playedAt: Date.now(),
      };
      setPlayHistory((prev) => {
        const nextList = [entry, ...prev].slice(0, 40);
        saveLocalPlayHistory(nextList);
        return nextList;
      });
      if (firebaseUser && isOnline) {
        void addCloudPlayHistory(firebaseUser.uid, entry);
      } else if (naverUser && isOnline) {
        void addNaverPlayHistory(entry);
      }
    },
    [firebaseUser, naverUser, isOnline],
  );

  // Join Saved Server (updates lastPlayedAt + records play history)
  const handleJoinSavedServer = useCallback(
    (server: SavedServerEntry, charCfg?: JoinCharacterConfig) => {
      if (!isOnline) {
        showToast('오프라인 상태에서는 멀티플레이 서버에 접속할 수 없습니다.');
        return;
      }
      const cleanCode = sanitizeRoomCode(server.code);
      if (!cleanCode) return;

      const updated: SavedServerEntry = { ...server, code: cleanCode, lastPlayedAt: Date.now() };
      setSavedServers((prev) => {
        const nextList = [updated, ...prev.filter((s) => s.id !== server.id)];
        saveLocalSavedServers(nextList);
        return nextList;
      });
      if (firebaseUser && isOnline) {
        void upsertCloudSavedServer(firebaseUser.uid, updated);
      } else if (naverUser && isOnline) {
        void upsertNaverSavedServer(updated);
      }

      const nick = charCfg?.nickname?.trim().slice(0, 20) || profile.nickname;
      recordPlayHistory(cleanCode, server.name, false);
      engineRef.current?.setMultiplayerName(nick);
      engineRef.current?.joinMultiplayerRoom(cleanCode);
      enterWorldAfterServerConnect(cleanCode, charCfg);
      showToast(`"${server.name}" 서버(${cleanCode})에 접속했습니다.`);
    },
    [
      isOnline,
      firebaseUser,
      naverUser,
      profile.nickname,
      recordPlayHistory,
      enterWorldAfterServerConnect,
      showToast,
    ],
  );

  // Direct Connect / Friend World Join (DOES NOT save to server list — saves ONLY to play history!)
  const handleDirectConnect = useCallback(
    (rawCode: string, charCfg?: JoinCharacterConfig) => {
      if (!isOnline) {
        showToast('오프라인 상태에서는 직접 연결을 사용할 수 없습니다.');
        return;
      }
      const cleanCode = sanitizeRoomCode(rawCode);
      if (!cleanCode) return;

      const nick = charCfg?.nickname?.trim().slice(0, 20) || profile.nickname;
      recordPlayHistory(cleanCode, '', true);
      engineRef.current?.setMultiplayerName(nick);
      engineRef.current?.joinMultiplayerRoom(cleanCode);
      enterWorldAfterServerConnect(cleanCode, charCfg);
      showToast(`코드 "${cleanCode}" 멀티플레이 월드에 입장했습니다.`);
    },
    [isOnline, profile.nickname, recordPlayHistory, enterWorldAfterServerConnect, showToast],
  );

  const handleDeleteHistoryEntry = useCallback(
    (entryId: string) => {
      setPlayHistory((prev) => {
        const nextList = prev.filter((h) => h.id !== entryId);
        saveLocalPlayHistory(nextList);
        return nextList;
      });
      if (firebaseUser && isOnline) {
        void deleteCloudPlayHistoryEntry(firebaseUser.uid, entryId);
      } else if (naverUser && isOnline) {
        void deleteNaverPlayHistoryEntry(entryId);
      }
    },
    [firebaseUser, naverUser, isOnline],
  );

  const handlePreviewClass = useCallback((classId: PlayerClassId) => {
    engineRef.current?.previewClass(classId);
  }, []);

  const handleTitleCameraMode = useCallback((mode: 'scenic' | 'character') => {
    engineRef.current?.setTitleCameraMode(mode);
  }, []);

  const handleToggleMute = useCallback(() => {
    if (!engineRef.current) return;
    setMuted(engineRef.current.toggleMute());
  }, []);

  const handleToggleBgm = useCallback(() => {
    engineRef.current?.toggleBgm();
  }, []);

  const handleClaimQuest = useCallback((id: QuestId) => {
    engineRef.current?.claimQuestReward(id);
  }, []);

  const handleClaimDailyQuest = useCallback((id: DailyQuestId) => {
    engineRef.current?.claimDailyQuestReward(id);
  }, []);

  const handleClaimDailyAllClear = useCallback(() => {
    engineRef.current?.claimDailyAllClearBonus();
  }, []);

  const handlePause = useCallback(() => {
    setEmoteWheelOpen(false);
    setMasteryOpen(false);
    setTrialTowerOpen(false);
    setWorkshopOpen(false);
    setCookingModalOpen(false);
    setWorldMapOpen(false);
    setSettingsOpen(false);
    setMultiplayerOpen(false);
    setProfileOpen(false);
    engineRef.current?.setPhase('paused');
  }, []);

  const handleStartTrialFloor = useCallback((floor: number) => {
    engineRef.current?.startTrialTowerFloor(floor);
  }, []);

  const handleExitTrialTower = useCallback(() => {
    engineRef.current?.exitTrialTower(false);
  }, []);

  const handleCastSkill = useCallback((skillId: AnySkillId) => {
    engineRef.current?.castWarriorSkill(skillId);
  }, []);

  const handleTriggerSkillSlot = useCallback((slotIndex: number) => {
    engineRef.current?.activateSkillSlot(slotIndex);
  }, []);

  const handleDismissSummon = useCallback((index?: number) => {
    engineRef.current?.dismissSummon(index);
  }, []);

  const handlePromoteClass = useCallback(() => {
    engineRef.current?.promoteClass();
  }, []);

  const handleChangeClass = useCallback((classId: PlayerClassId) => {
    engineRef.current?.changeClass(classId);
  }, []);

  const handleUpgradeSkill = useCallback((skillId: AnySkillId) => {
    engineRef.current?.upgradeWarriorSkill(skillId);
  }, []);

  const handleEquipSkillSlot = useCallback((slotIndex: number, skillId: AnySkillId) => {
    engineRef.current?.setEquippedSkillSlot(slotIndex, skillId);
  }, []);

  const handleEquipJewel = useCallback((socketIndex: number, jewelId: JewelId) => {
    engineRef.current?.equipJewelSocket(socketIndex, jewelId);
  }, []);

  const handleUnequipJewel = useCallback((socketIndex: number) => {
    engineRef.current?.unequipJewelSocket(socketIndex);
  }, []);

  const handleExitWaterfallCavern = useCallback(() => {
    engineRef.current?.exitWaterfallCavern(false);
  }, []);

  const handleTriggerEmote = useCallback((id: EmoteId) => {
    engineRef.current?.triggerEmote(id);
  }, []);

  const handleCancelEmote = useCallback(() => {
    engineRef.current?.cancelEmote();
  }, []);

  const handleSetTimePreset = useCallback((preset: TimePreset) => {
    engineRef.current?.setTimePreset(preset);
  }, []);

  const handleSetTimeOfDay = useCallback((hours: number) => {
    engineRef.current?.setTimeOfDay(hours);
  }, []);

  const handleToggleTimePaused = useCallback(() => {
    engineRef.current?.toggleTimePaused();
  }, []);

  const handleSetWeather = useCallback((weather: WeatherKind) => {
    engineRef.current?.setWeather(weather);
  }, []);

  const handleToggleAutoWeather = useCallback(() => {
    engineRef.current?.toggleAutoWeather();
  }, []);

  const handleForgeWeapon = useCallback((id: WeaponId) => {
    engineRef.current?.forgeWeapon(id);
  }, []);

  const handleEquipWeapon = useCallback((id: WeaponId) => {
    engineRef.current?.equipWeapon(id);
  }, []);

  const handleCraftArmor = useCallback((id: ArmorId) => {
    engineRef.current?.craftArmor(id);
  }, []);

  const handleEquipArmor = useCallback((id: ArmorId) => {
    engineRef.current?.equipArmor(id);
  }, []);

  const handleActivateHotbarSlot = useCallback((slotIndex: number) => {
    engineRef.current?.activateHotbarSlot(slotIndex);
  }, []);

  const handleSetHotbarSlot = useCallback((slotIndex: number, itemId: HotbarItemId) => {
    engineRef.current?.setHotbarSlot(slotIndex, itemId);
  }, []);

  const handleToggleAutoEquip = useCallback(() => {
    engineRef.current?.toggleAutoEquipTool();
  }, []);

  const handleEatFood = useCallback((foodId?: FoodId) => {
    engineRef.current?.eatFood(foodId);
  }, []);

  const handleSelectFood = useCallback((foodId: FoodId) => {
    engineRef.current?.selectFood(foodId);
  }, []);

  const handleCycleCameraMode = useCallback(() => {
    engineRef.current?.cycleCameraMode();
  }, []);

  const handleToggleCameraLock = useCallback(() => {
    engineRef.current?.toggleCameraLock();
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    engineRef.current?.toggleFullscreen();
  }, []);

  // Housing handlers
  const handleToggleHousing = useCallback(() => {
    setEmoteWheelOpen(false);
    engineRef.current?.toggleHousingMode();
  }, []);

  const handleExitHousing = useCallback(() => {
    engineRef.current?.exitHousingMode();
  }, []);

  const handleSelectBlueprint = useCallback((kind: HousingKind) => {
    engineRef.current?.setHousingBlueprint(kind);
  }, []);

  const handleSelectHousingMaterial = useCallback((material: HousingMaterial) => {
    engineRef.current?.setHousingMaterial(material);
  }, []);

  const handleSelectHousingColor = useCallback((color: HousingColorId) => {
    engineRef.current?.setHousingColor(color);
  }, []);

  const handlePaintConnectedStructure = useCallback((color: HousingColorId) => {
    engineRef.current?.paintConnectedStructure(color);
  }, []);

  const handleToggleDoor = useCallback(() => {
    engineRef.current?.toggleDoorTile();
  }, []);

  const handleEnterHousingEdit = useCallback(() => {
    engineRef.current?.enterHousingEditMode();
  }, []);

  const handleRotateHousing = useCallback((deltaSteps: number) => {
    engineRef.current?.rotateHousingPreview(deltaSteps);
  }, []);

  const handleSwapTileKind = useCallback((kind: HousingKind) => {
    engineRef.current?.swapSelectedTileKind(kind);
  }, []);

  const handleConfirmHousing = useCallback(() => {
    engineRef.current?.confirmHousingPlacement();
  }, []);

  const handleStartMovingHouse = useCallback(() => {
    engineRef.current?.startMovingSelectedHouse();
  }, []);

  const handleCancelMovingHouse = useCallback(() => {
    engineRef.current?.cancelMovingSelectedHouse();
  }, []);

  const handleDemolishHouse = useCallback(() => {
    engineRef.current?.demolishSelectedHouse();
  }, []);

  const handleSetHousingStage = useCallback((stage: HousingStageId) => {
    engineRef.current?.setHousingStage(stage);
  }, []);

  const handleClaimLandPlot = useCallback(() => {
    engineRef.current?.claimLandPlot();
  }, []);

  const handleToggleGridSnap = useCallback(() => {
    engineRef.current?.toggleGridSnap();
  }, []);

  const handleToggleFreeRotate = useCallback(() => {
    engineRef.current?.toggleFreeRotate();
  }, []);

  const handleAdjustHousingHeight = useCallback((delta: number) => {
    engineRef.current?.adjustHousingHeight(delta);
  }, []);

  const handleResetHousingHeight = useCallback(() => {
    engineRef.current?.resetHousingHeight();
  }, []);

  const handleDuplicateHouse = useCallback(() => {
    engineRef.current?.duplicateSelectedHouse();
  }, []);

  const handleRepairHouse = useCallback(() => {
    engineRef.current?.repairSelectedHouse();
  }, []);

  const handleGetShareUrl = useCallback(() => {
    return engineRef.current?.getMultiplayerShareUrl() || window.location.href;
  }, []);

  const handleSetPlayerName = useCallback(
    (name: string) => {
      const clean = name.trim().slice(0, 20);
      if (!clean) return;
      engineRef.current?.setMultiplayerName(clean);
      const nextProf: UserProfile = { ...profile, nickname: clean };
      setProfile(nextProf);
      saveLocalProfile(nextProf);
      if (firebaseUser && isOnline) {
        void saveCloudUserProfile(firebaseUser.uid, nextProf);
      } else if (naverUser && isOnline) {
        void saveNaverCloudProfile(nextProf);
      }
    },
    [profile, firebaseUser, naverUser, isOnline],
  );

  const handleJoinRoom = useCallback((roomId: string) => {
    engineRef.current?.joinMultiplayerRoom(roomId);
  }, []);

  const handleToggleMobileTouch = useCallback(() => {
    manualTouchOverrideRef.current = true;
    setMobileTouchEnabled((v) => !v);
  }, []);

  const handlePlaceMapPing = useCallback((kind: MapPingKind, x?: number, z?: number) => {
    engineRef.current?.placeMapPing(kind, x, z);
  }, []);

  const handleMobileMoveInput = useCallback((right: number, forward: number, sprint: boolean) => {
    engineRef.current?.setMobileMoveInput(right, forward, sprint);
  }, []);

  const handleMobileJump = useCallback(() => {
    engineRef.current?.triggerMobileJump();
  }, []);

  const handleMobileFlyDir = useCallback((dir: -1 | 0 | 1) => {
    engineRef.current?.setMobileFlyDir(dir);
  }, []);

  const handleMobileAction = useCallback(() => {
    engineRef.current?.triggerMobileAction();
  }, []);

  // Save / Load / Export / Import handlers
  const handleSaveGame = useCallback(() => {
    engineRef.current?.saveGame(false);
    setWorlds(loadWorldList());
  }, []);

  const handleLoadGame = useCallback(() => {
    engineRef.current?.loadSavedGame(false);
  }, []);

  const handleResetWorld = useCallback(() => {
    engineRef.current?.resetWorldAndClearSave();
  }, []);

  const handleExportSaveDownload = useCallback(() => {
    const json = engineRef.current?.exportSaveJson();
    if (!json) return;
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `archepaw-world-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  const handleExportSaveRaw = useCallback(() => {
    return engineRef.current?.exportSaveJson() || '';
  }, []);

  const handleImportSave = useCallback((jsonText: string) => {
    return Boolean(engineRef.current?.importSaveJson(jsonText));
  }, []);

  const nextWorldTier = hud.worldTier < WORLD_TIERS.length ? WORLD_TIERS[hud.worldTier] : null;
  const canExpandWorld =
    Boolean(nextWorldTier) &&
    hud.inventory.wood >= nextWorldTier!.unlockCost.wood &&
    hud.inventory.stone >= nextWorldTier!.unlockCost.stone &&
    hud.inventory.iron >= nextWorldTier!.unlockCost.iron &&
    hud.inventory.crystal >= nextWorldTier!.unlockCost.crystal;

  const isGoogleAccount = Boolean(
    firebaseUser?.providerData.some((p) => p.providerId === 'google.com'),
  );

  const needsEmailVerification = Boolean(
    firebaseUser &&
      isOnline &&
      firebaseUser.email &&
      !firebaseUser.emailVerified &&
      !verifiedGoogleUids.includes(firebaseUser.uid),
  );

  useEffect(() => {
    if (needsEmailVerification && loginModalOpen) {
      setLoginModalOpen(false);
    }
  }, [needsEmailVerification, loginModalOpen]);

  const handleMarkEmailVerified = useCallback(() => {
    if (!firebaseUser) return;
    setVerifiedGoogleUids((prev) => {
      if (prev.includes(firebaseUser.uid)) return prev;
      const next = [...prev, firebaseUser.uid];
      persistVerifiedGoogleUids(next, keepLoggedIn);
      return next;
    });
    showToast('이메일 본인 보안 인증이 완료되었습니다!');
  }, [firebaseUser, keepLoggedIn, persistVerifiedGoogleUids, showToast]);

  const handleCookRecipe = useCallback((recipeId: CookingRecipeId) => {
    engineRef.current?.cookRecipe(recipeId);
  }, []);

  const handlePlantFarmSeed = useCallback((tileId: string, seedId: SeedId) => {
    engineRef.current?.plantSeedOnFarm(tileId, seedId);
  }, []);

  const handleWaterFarmTile = useCallback((tileId: string) => {
    engineRef.current?.waterFarmTile(tileId);
  }, []);

  const handleHarvestFarmTile = useCallback((tileId: string) => {
    engineRef.current?.harvestFarmTile(tileId);
  }, []);

  const getFirebaseIdToken = useCallback(async (): Promise<string | null> => {
    if (!firebaseUser) return null;
    try {
      return await firebaseUser.getIdToken();
    } catch {
      return null;
    }
  }, [firebaseUser]);

  const isInquiryAdmin = Boolean(
    (firebaseUser?.email?.toLowerCase() === 'monejo@naver.com' &&
      (firebaseUser.emailVerified || isGoogleAccount)) ||
      naverUser?.email?.toLowerCase() === 'monejo@naver.com',
  );

  const openInquiryWithMode = useCallback(
    (mode: 'compose' | 'inbox') => {
      setInquiryMode(mode === 'inbox' && isInquiryAdmin ? 'inbox' : 'compose');
      setInquiryOpen(true);
    },
    [isInquiryAdmin],
  );

  // Refresh unread inquiry badge count when monejo@naver.com signs in or opens Profile
  useEffect(() => {
    if (!isOnline || !isInquiryAdmin) {
      setUnreadInquiryCount(0);
      return;
    }
    let cancelled = false;
    const checkAccess = async () => {
      try {
        const headers: Record<string, string> = {};
        const token = await getFirebaseIdToken();
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch(apiUrl('/api/inquiries/access'), {
          method: 'GET',
          credentials: 'same-origin',
          headers,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { allowed?: boolean; unreadCount?: number };
        if (!cancelled && data.allowed) {
          setUnreadInquiryCount(Number(data.unreadCount || 0));
        }
      } catch {
        // ignore transient errors
      }
    };
    void checkAccess();
    return () => {
      cancelled = true;
    };
  }, [isOnline, isInquiryAdmin, profileOpen, getFirebaseIdToken]);

  // Live friend presence & multiplayer room broadcast heartbeat
  useEffect(() => {
    if (!isOnline) return;
    let cancelled = false;
    const sendHeartbeat = async () => {
      if (cancelled) return;
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          'X-Guest-Friend-Key': getOrCreateGuestFriendKey(),
        };
        const token = await getFirebaseIdToken();
        if (token) headers.Authorization = `Bearer ${token}`;
        const isJoinable =
          hud.phase !== 'title' &&
          Boolean(hud.multiplayer.roomId) &&
          (hud.multiplayer.connected || hud.multiplayer.roomId !== 'main');
        await fetch(apiUrl('/api/friends/heartbeat'), {
          method: 'POST',
          credentials: 'same-origin',
          headers,
          body: JSON.stringify({
            nickname: profile.nickname,
            avatarData:
              profile.avatarKind === 'google' || profile.avatarKind === 'naver'
                ? profile.avatarData
                : undefined,
            currentRoomId: isJoinable ? hud.multiplayer.roomId : null,
            currentWorldName: isJoinable ? hud.worldName : null,
            currentGameMode: isJoinable ? hud.gameMode : null,
            isMultiplayerJoinable: isJoinable,
          }),
        });
      } catch {
        // ignore offline / transient network errors
      }
    };
    void sendHeartbeat();
    const timer = window.setInterval(() => {
      void sendHeartbeat();
    }, 18000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [
    isOnline,
    profile.nickname,
    profile.avatarKind,
    profile.avatarData,
    hud.phase,
    hud.multiplayer.connected,
    hud.multiplayer.roomId,
    hud.worldName,
    hud.gameMode,
    firebaseUser?.uid,
    naverUser?.uid,
    getFirebaseIdToken,
  ]);

  const archiTalk = useArchiTalk({
    isAuthenticated: Boolean(firebaseUser || naverUser),
    isOnline,
    firebaseUid: firebaseUser?.uid ?? null,
    getFirebaseIdToken,
    onToast: showToast,
  });
  archiTalkRefreshRef.current = archiTalk.refreshBootstrap;

  const anyOverlayOpen =
    masteryOpen ||
    trialTowerOpen ||
    workshopOpen ||
    cookingModalOpen ||
    worldMapOpen ||
    settingsOpen ||
    multiplayerOpen ||
    profileOpen ||
    inquiryOpen ||
    archiTalk.windowMode === 'maximized';

  useEffect(() => {
    if (anyOverlayOpen || questLogOpen || emoteWheelOpen || hud.phase !== 'playing') {
      engineRef.current?.setCameraLocked(false, true);
    }
  }, [anyOverlayOpen, questLogOpen, emoteWheelOpen, hud.phase]);

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-[#12161c] touch-none-game">
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {noticeToast && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-xl bg-[#101722]/96 border border-[#facc15]/45 text-xs font-semibold text-[#f8f5ec] shadow-2xl pointer-events-none whitespace-nowrap max-w-[92vw] truncate animate-ui-toast"
          style={{ top: 'max(14px, env(safe-area-inset-top, 0px))' }}
        >
          {noticeToast}
        </div>
      )}

      {hud.webglError && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#12161c] p-6">
          <div className="max-w-md rounded-2xl bg-[#1a2029] border border-white/10 p-6 text-center space-y-3">
            <h2 className="text-lg font-bold text-[#f7f3ea]">3D 렌더링을 시작할 수 없습니다</h2>
            <p className="text-sm text-[#aeb7c4]">{hud.webglError}</p>
          </div>
        </div>
      )}

      {hud.phase === 'title' && !hud.webglError && !loadingWorld && (
        <TitleScreen
          worlds={worlds}
          selectedClass={hud.playerClass}
          isOnline={isOnline}
          firebaseUser={firebaseUser}
          isAuthenticated={Boolean(firebaseUser || naverUser)}
          authBusy={authBusy}
          profile={profile}
          onPreviewClass={handlePreviewClass}
          onTitleCameraMode={handleTitleCameraMode}
          onCreateWorld={handleCreateWorld}
          onEnterWorld={handleEnterWorld}
          onDeleteWorld={handleDeleteWorld}
          onOpenMultiplayer={() => setMultiplayerOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenProfile={() => setProfileOpen(true)}
          onOpenLogin={openLoginWithMode}
          onOpenInquiry={() => openInquiryWithMode('compose')}
          archiTalkAdded={archiTalk.archiTalkAdded}
          archiTalkUnreadCount={archiTalk.totalUnreadCount}
          archiTalkHasActiveCall={Boolean(archiTalk.activeCall)}
          onOpenArchiTalk={() => archiTalk.openFromServerMenu()}
        />
      )}

      {loadingWorld && (
        <WorldLoadingScreen
          world={loadingWorld.world}
          progress={loadingWorld.progress}
          stageLabel={loadingWorld.stageLabel}
        />
      )}

      {(() => {
        const uiScale = Math.max(0.7, Math.min(1.3, settings.uiScale ?? 1));
        const isDefaultScale = Math.abs(uiScale - 1) < 0.005;
        return (
          <div
            className="fixed top-0 left-0 z-10 pointer-events-none"
            style={
              isDefaultScale
                ? { width: '100%', height: '100%' }
                : {
                    width: `${100 / uiScale}%`,
                    height: `${100 / uiScale}%`,
                    transform: `scale(${uiScale})`,
                    transformOrigin: 'top left',
                  }
            }
          >
            {hud.phase !== 'title' && !hud.webglError && (
              <GameHud
                hud={hud}
                feedbacks={feedbacks}
                muted={muted}
                questLogOpen={questLogOpen}
                emoteWheelOpen={emoteWheelOpen}
                masteryOpen={masteryOpen}
                onToggleQuestLog={toggleQuestLog}
                onToggleEmoteWheel={toggleEmoteWheel}
                onToggleMastery={toggleMastery}
                onCastSkill={handleCastSkill}
                onTriggerSkillSlot={handleTriggerSkillSlot}
                onDismissSummon={handleDismissSummon}
                onTriggerEmote={handleTriggerEmote}
                onCancelEmote={handleCancelEmote}
                onClaimQuest={handleClaimQuest}
                onClaimDailyQuest={handleClaimDailyQuest}
                onClaimDailyAllClear={handleClaimDailyAllClear}
                onToggleBgm={handleToggleBgm}
                onPause={handlePause}
                onInteract={() => engineRef.current?.triggerPrimaryInteract()}
                onActivateHotbarSlot={handleActivateHotbarSlot}
                onSetHotbarSlot={handleSetHotbarSlot}
                onToggleAutoEquip={handleToggleAutoEquip}
                onOpenWorkshop={openWorkshop}
                onSetTimePreset={handleSetTimePreset}
                onSetTimeOfDay={handleSetTimeOfDay}
                onToggleTimePaused={handleToggleTimePaused}
                onSetWeather={handleSetWeather}
                onToggleAutoWeather={handleToggleAutoWeather}
                onToggleHousing={handleToggleHousing}
                onExitHousing={handleExitHousing}
                onSelectBlueprint={handleSelectBlueprint}
                onSelectHousingMaterial={handleSelectHousingMaterial}
                onSelectHousingColor={handleSelectHousingColor}
                onPaintConnectedStructure={handlePaintConnectedStructure}
                onToggleDoor={handleToggleDoor}
                onEnterHousingEdit={handleEnterHousingEdit}
                onRotateHousing={handleRotateHousing}
                onSwapTileKind={handleSwapTileKind}
                onConfirmHousing={handleConfirmHousing}
                onStartMovingHouse={handleStartMovingHouse}
                onCancelMovingHouse={handleCancelMovingHouse}
                onDemolishHouse={handleDemolishHouse}
                onSetHousingStage={handleSetHousingStage}
                onClaimLandPlot={handleClaimLandPlot}
                onToggleGridSnap={handleToggleGridSnap}
                onToggleFreeRotate={handleToggleFreeRotate}
                onAdjustHousingHeight={handleAdjustHousingHeight}
                onResetHousingHeight={handleResetHousingHeight}
                onDuplicateHouse={handleDuplicateHouse}
                onRepairHouse={handleRepairHouse}
                onSetPlayerName={handleSetPlayerName}
                onJoinRoom={handleJoinRoom}
                mobileTouchEnabled={mobileTouchEnabled}
                minimapOpen={minimapOpen}
                onToggleMinimap={() => setMinimapOpen((v) => !v)}
                onSaveGame={handleSaveGame}
                onOpenTrialTower={openTrialTower}
                onStartTrialFloor={handleStartTrialFloor}
                onExitTrialTower={handleExitTrialTower}
                onExitWaterfallCavern={handleExitWaterfallCavern}
                showFps={settings.showFps}
                mobileUiScale={settings.mobileUiScale}
                profileAvatarUrl={profile.avatarData}
                profileAvatarKind={profile.avatarKind}
                onOpenSettings={() => setSettingsOpen(true)}
                onOpenProfile={() => setProfileOpen(true)}
                onEatFood={handleEatFood}
                onSelectFood={handleSelectFood}
                onToggleFullscreen={handleToggleFullscreen}
                onToggleCameraLock={handleToggleCameraLock}
                worldMapOpen={worldMapOpen}
                onToggleWorldMap={toggleWorldMap}
                onToggleMount={(type) => engineRef.current?.toggleMount(type)}
                onSelectMount={(type) => engineRef.current?.mount(type)}
                onStopSpectating={() => engineRef.current?.stopSpectating()}
                onAcceptTeleport={() => engineRef.current?.acceptTeleportRequest()}
                onDeclineTeleport={() => engineRef.current?.declineTeleportRequest()}
                onPlaceMapPing={handlePlaceMapPing}
                onPlantFarmSeed={handlePlantFarmSeed}
                onWaterFarmTile={handleWaterFarmTile}
                onHarvestFarmTile={handleHarvestFarmTile}
                onOpenMultiplayer={() => setMultiplayerOpen(true)}
                archiTalkAdded={archiTalk.archiTalkAdded}
                archiTalkUnreadCount={archiTalk.totalUnreadCount}
                archiTalkHasActiveCall={Boolean(archiTalk.activeCall)}
                onOpenArchiTalk={() => archiTalk.openFromServerMenu()}
                onDockCollapsedChange={setMobileDockCollapsed}
              />
            )}

            {hud.phase === 'playing' &&
              mobileTouchEnabled &&
              !hud.webglError &&
              !anyOverlayOpen && (
                <MobileControls
                  hud={hud}
                  uiScale={settings.mobileUiScale}
                  dockCollapsed={mobileDockCollapsed}
                  onMoveInput={handleMobileMoveInput}
                  onJump={handleMobileJump}
                  onFlyDirChange={handleMobileFlyDir}
                  onAction={handleMobileAction}
                  onCastSkill={handleCastSkill}
                  onTriggerSkillSlot={handleTriggerSkillSlot}
                  onToggleHousing={handleToggleHousing}
                  onToggleMount={() => engineRef.current?.toggleMount()}
                  onConfirmHousing={handleConfirmHousing}
                  onRotateHousing={() => handleRotateHousing(1)}
                  onExitHousing={handleExitHousing}
                />
              )}
          </div>
        );
      })()}

      {hud.phase === 'playing' && !hud.webglError && (
        <WaveDropIntroOverlay event={hud.waveDropIntroEvent} />
      )}

      {/* Categorized Settings & Performance Optimization Modal */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        muted={muted}
        bgmEnabled={hud.bgmEnabled}
        onToggleMute={handleToggleMute}
        onToggleBgm={handleToggleBgm}
        mobileTouchEnabled={mobileTouchEnabled}
        onToggleMobileTouch={handleToggleMobileTouch}
        autoEquipTool={hud.autoEquipTool}
        onToggleAutoEquip={handleToggleAutoEquip}
        isInGame={hud.phase !== 'title'}
        isOnline={isOnline}
        multiplayerInfo={{
          roomId: hud.multiplayer.roomId,
          onlineCount: hud.multiplayer.onlineCount,
          connected: hud.multiplayer.connected,
        }}
        onOpenMultiplayer={() => {
          setSettingsOpen(false);
          setMultiplayerOpen(true);
        }}
        onOpenArchiTalk={() => {
          setSettingsOpen(false);
          archiTalk.openFromServerMenu();
        }}
        onOpenAdminDashboard={() => {
          setSettingsOpen(false);
          setAdminDashboardOpen(true);
        }}
        onGetShareUrl={handleGetShareUrl}
        cameraMode={hud.cameraMode}
        onCycleCameraMode={handleCycleCameraMode}
        minimapOpen={minimapOpen}
        onToggleMinimap={() => setMinimapOpen((v) => !v)}
        canExpandWorld={canExpandWorld}
        onOpenWorldExpand={() => {
          setSettingsOpen(false);
          openWorkshop('expand');
        }}
        saveSummary={hud.saveSummary}
        onSaveGame={handleSaveGame}
        onExportSave={handleExportSaveRaw}
        onImportSave={handleImportSave}
        onResetSave={handleResetWorld}
        onReturnToTitle={handleReturnToTitle}
        onOpenInquiry={() => openInquiryWithMode('compose')}
        currentFps={hud.fps}
      />

      {/* Minecraft-style Multiplayer Server List, Friends, Direct Connect & Play History Modal */}
      <MultiplayerModal
        open={multiplayerOpen}
        onClose={() => setMultiplayerOpen(false)}
        isOnline={isOnline}
        isInGame={hud.phase !== 'title'}
        selectedClass={hud.playerClass}
        onPreviewClass={handlePreviewClass}
        currentRoomId={hud.multiplayer.roomId}
        savedServers={savedServers}
        playHistory={playHistory}
        onAddServer={handleAddServer}
        onDeleteServer={handleDeleteServer}
        onJoinSavedServer={handleJoinSavedServer}
        onDirectConnect={handleDirectConnect}
        onDeleteHistoryEntry={handleDeleteHistoryEntry}
        playerNickname={profile.nickname}
        playerAvatarData={
          profile.avatarKind === 'google' || profile.avatarKind === 'naver'
            ? profile.avatarData
            : null
        }
        firebaseUid={firebaseUser?.uid ?? null}
        naverUid={naverUser?.uid ?? null}
        getFirebaseIdToken={getFirebaseIdToken}
        archiTalkAdded={archiTalk.archiTalkAdded}
        archiTalkUnreadCount={archiTalk.totalUnreadCount}
        archiTalkHasActiveCall={Boolean(archiTalk.activeCall)}
        onOpenArchiTalk={() => archiTalk.openFromServerMenu()}
        onOpenArchiTalkChat={(friendKey) => archiTalk.openConversationWith(friendKey)}
        onStartArchiTalkCall={(friendKey) => {
          archiTalk.openConversationWith(friendKey);
          void archiTalk.startCall(friendKey);
        }}
        onRequestTeleport={(pid) => engineRef.current?.requestTeleportToPlayer(pid)}
        onFriendsUpdated={() => void archiTalk.refreshBootstrap()}
      />

      {/* Security Gateway Modal (Pre-verification screen - shows on initial launch) */}
      <SecurityGatewayModal
        open={!securityVerified}
        signedInEmail={
          firebaseUser?.email ||
          firebaseUser?.displayName ||
          (naverUser ? naverUser.nickname || naverUser.email || '네이버 회원' : null)
        }
        onVerified={handleSecurityVerified}
        onOpenLogin={openLoginWithMode}
      />

      {/* Center Login & Signup Modal */}
      <LoginModal
        open={loginModalOpen}
        initialMode={loginModalMode}
        switchMode={loginSwitchMode}
        onClose={() => {
          setLoginModalOpen(false);
          setLoginSwitchMode(false);
        }}
        isOnline={isOnline}
        firebaseUser={firebaseUser}
        naverUser={naverUser}
        keepLoggedIn={keepLoggedIn}
        onToggleKeepLoggedIn={handleToggleKeepLoggedIn}
        onSignInGoogle={(intent) => {
          void handleSignInGoogle(intent);
        }}
        onNaverAuthenticated={handleNaverAuthenticated}
        onSwitchAccount={handleSwitchAccount}
        onSignOut={() => {
          void handleSignOutAll();
        }}
        onShowToast={showToast}
      />

      {/* Admin Security Dashboard */}
      <AdminSecurityDashboard
        open={adminDashboardOpen}
        onClose={() => setAdminDashboardOpen(false)}
        hud={hud}
      />

      {/* Top-Left Account, Profile Customization & Statistics Modal */}
      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        isOnline={isOnline}
        firebaseUser={firebaseUser}
        naverUser={naverUser}
        authBusy={authBusy}
        keepLoggedIn={keepLoggedIn}
        onToggleKeepLoggedIn={handleToggleKeepLoggedIn}
        profile={profile}
        onSaveProfile={handleSaveProfile}
        onOpenLogin={openLoginWithMode}
        onSwitchAccount={handleSwitchAccount}
        onSignOut={() => {
          void handleSignOutAll();
        }}
        isInquiryAdmin={isInquiryAdmin}
        unreadInquiryCount={unreadInquiryCount}
        onOpenInquiry={openInquiryWithMode}
        playerStats={hud.playerStats}
      />

      {/* 1:1 Inquiry Composer & Admin Inbox Modal (monejo@naver.com) */}
      <InquiryModal
        open={inquiryOpen}
        initialMode={inquiryMode}
        onClose={() => setInquiryOpen(false)}
        defaultNickname={profile.nickname}
        defaultEmail={firebaseUser?.email || naverUser?.email || ''}
        isInquiryAdmin={isInquiryAdmin}
        getFirebaseIdToken={getFirebaseIdToken}
        onUnreadCountChange={setUnreadInquiryCount}
      />

      {/* Universal Email Security Verification Modal (Google & Any Email Account) */}
      <EmailVerificationModal
        open={needsEmailVerification}
        email={firebaseUser?.email || ''}
        isGoogleAccount={isGoogleAccount}
        isFirebaseEmailVerified={Boolean(firebaseUser?.emailVerified)}
        authBusy={authBusy}
        onVerified={() => handleMarkEmailVerified()}
        onReauthGoogle={() => {
          void handleSignInGoogle('switch');
        }}
        onCancelAndSignOut={() => {
          void handleSignOutAll();
        }}
      />

      <Suspense fallback={null}>
        {masteryOpen && hud.phase === 'playing' && !hud.webglError && (
          <MasteryModal
            hud={hud}
            onClose={() => setMasteryOpen(false)}
            onUpgradeSkill={handleUpgradeSkill}
            onEquipSkillSlot={handleEquipSkillSlot}
            onPromoteClass={handlePromoteClass}
            onChangeClass={handleChangeClass}
          />
        )}

        {trialTowerOpen && hud.phase === 'playing' && !hud.webglError && (
          <TrialTowerModal
            hud={hud}
            onClose={() => setTrialTowerOpen(false)}
            onStartFloor={handleStartTrialFloor}
            onExitTower={handleExitTrialTower}
          />
        )}

        {cookingModalOpen && !hud.webglError && (
          <CookingModal
            hud={hud}
            onClose={closeModals}
            onCookRecipe={handleCookRecipe}
            onEatFood={handleEatFood}
          />
        )}

        {worldMapOpen && hud.phase === 'playing' && !hud.webglError && (
          <WorldMapModal
            open={worldMapOpen}
            hud={hud}
            onClose={() => setWorldMapOpen(false)}
            onPlaceMapPing={handlePlaceMapPing}
            onSpectatePlayer={(pid) => engineRef.current?.spectatePlayer(pid)}
            onRequestTeleport={(pid) => engineRef.current?.requestTeleportToPlayer(pid)}
            onAcceptTeleport={() => engineRef.current?.acceptTeleportRequest()}
            onDeclineTeleport={() => engineRef.current?.declineTeleportRequest()}
          />
        )}

        {hud.phase === 'paused' &&
          !hud.webglError &&
          !cookingModalOpen &&
          !settingsOpen &&
          !multiplayerOpen &&
          !profileOpen && (
            <WorkshopModal
              mode={workshopOpen ? 'workshop' : 'pause'}
              initialTab={workshopTab}
              hud={hud}
              onClose={closeModals}
              onSwitchTab={setWorkshopTab}
              onForgeWeapon={handleForgeWeapon}
              onEquipWeapon={handleEquipWeapon}
              onCraftArmor={handleCraftArmor}
              onEquipArmor={handleEquipArmor}
              onCraftPotion={() => engineRef.current?.craftPotion()}
              onCraftMount={(mountType) => engineRef.current?.unlockMount(mountType)}
              onUsePotion={() => engineRef.current?.usePotion()}
              onEatFood={handleEatFood}
              onSetHotbarSlot={handleSetHotbarSlot}
              onSpawnEgg={handleSpawnEgg}
              onUpgradeBoots={() => engineRef.current?.upgradeBoots()}
              onExpandWorld={() => engineRef.current?.expandWorld()}
              onSaveGame={handleSaveGame}
              onLoadGame={handleLoadGame}
              onResetWorld={handleResetWorld}
              onExportSave={handleExportSaveDownload}
              onImportSave={(raw) => {
                handleImportSave(raw);
              }}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenMultiplayer={() => setMultiplayerOpen(true)}
              onReturnToTitle={handleReturnToTitle}
              onEquipJewel={handleEquipJewel}
              onUnequipJewel={handleUnequipJewel}
              onStartPlaceInventoryHousing={(kind) => {
                setWorkshopOpen(false);
                engineRef.current?.startInventoryHousingPlacement(kind);
              }}
            />
          )}
      </Suspense>
      {/* ArchiTalk Messenger & Discord-style Voice Call Windows (persist across all game views) */}
      <ArchiTalkWorkspace
        isAuthenticated={Boolean(firebaseUser || naverUser)}
        isOnline={isOnline}
        theme={archiTalk.theme}
        onChangeTheme={archiTalk.setTheme}
        windowMode={archiTalk.windowMode}
        onChangeWindowMode={archiTalk.setWindowMode}
        rect={archiTalk.chatRect}
        onChangeRect={archiTalk.setChatRect}
        me={archiTalk.me}
        livekitConfigured={archiTalk.livekitConfigured}
        wsConnected={archiTalk.wsConnected}
        conversations={archiTalk.conversations}
        incomingFriendRequests={archiTalk.incomingFriendRequests}
        activeFriendKey={archiTalk.activeFriendKey}
        onSelectFriend={archiTalk.selectFriend}
        messagesByFriend={archiTalk.messagesByFriend}
        hasMoreByFriend={archiTalk.hasMoreByFriend}
        loadingMessagesKey={archiTalk.loadingMessagesKey}
        typingByFriend={archiTalk.typingByFriend}
        totalUnreadCount={archiTalk.totalUnreadCount}
        activeCall={archiTalk.activeCall}
        voicePhase={archiTalk.voicePhase}
        callElapsedSec={archiTalk.callElapsedSec}
        onSendMessage={archiTalk.sendMessage}
        onSendTyping={archiTalk.sendTyping}
        onLoadOlderMessages={archiTalk.loadOlderMessages}
        onStartCall={(friendKey) => void archiTalk.startCall(friendKey)}
        onRespondFriendRequest={(req, action) => void archiTalk.respondFriendRequest(req, action)}
        onOpenFriendsManager={() => setMultiplayerOpen(true)}
        onOpenLogin={() => openLoginWithMode('login')}
        onJoinFriendWorld={(roomId, label) => {
          handleDirectConnect(roomId);
          showToast(`${label}로 입장합니다.`);
        }}
        onDeleteMessage={(friendKey, messageId) => void archiTalk.deleteMessage(friendKey, messageId)}
      />

      {/* Bottom Translucent Minimal HUD during voice call (Shows Player, Mic On/Off & Quick Maximize) */}
      {archiTalk.activeCall && archiTalk.voicePhase !== 'idle' && (archiTalk.callMinimized || archiTalk.windowMode === 'minimized' || archiTalk.windowMode === 'closed') && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-black/40 border border-white/15 text-white shadow-lg backdrop-blur-md pointer-events-auto select-none transition-all">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                archiTalk.voicePhase === 'connected'
                  ? 'bg-emerald-400 animate-pulse'
                  : 'bg-amber-400 animate-ping'
              }`}
            />
            <span className="text-[11px] font-medium text-white/80">
              {archiTalk.activeCall.callerKey === archiTalk.me?.playerKey
                ? archiTalk.activeCall.calleeNickname
                : archiTalk.activeCall.callerNickname}
            </span>
            <span className="text-white/30 text-xs">·</span>
            <button
              type="button"
              onClick={() => void archiTalk.toggleMicMute()}
              className={`text-[11px] font-semibold cursor-pointer px-1.5 py-0.5 rounded transition-colors ${
                archiTalk.micMuted
                  ? 'text-rose-400 hover:text-rose-300'
                  : 'text-emerald-400 hover:text-emerald-300'
              }`}
              title="클릭하여 마이크 켜기/끄기 전환"
            >
              {archiTalk.micMuted ? '마이크 끄기' : '마이크 켜기'}
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              archiTalk.setCallMinimized(false);
              archiTalk.setWindowMode('split');
            }}
            className="text-[10px] text-white/50 hover:text-white px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            title="통화 창 확대하기"
          >
            창 열기
          </button>
        </div>
      )}

      <VoiceCallWindow
        theme={archiTalk.theme}
        myPlayerKey={archiTalk.me?.playerKey || null}
        activeCall={archiTalk.activeCall}
        incomingCalls={archiTalk.incomingCalls}
        voicePhase={archiTalk.voicePhase}
        voiceError={archiTalk.voiceError}
        participants={archiTalk.participants}
        micMuted={archiTalk.micMuted}
        peerVolume={archiTalk.peerVolume}
        callElapsedSec={archiTalk.callElapsedSec}
        rect={archiTalk.callRect}
        onChangeRect={archiTalk.setCallRect}
        onAcceptIncoming={(callId) => void archiTalk.acceptIncomingCall(callId)}
        onDeclineIncoming={(callId) => void archiTalk.declineIncomingCall(callId)}
        onEndOrCancelCall={() => void archiTalk.endOrCancelCall()}
        onToggleMicMute={() => void archiTalk.toggleMicMute()}
        onChangePeerVolume={archiTalk.setPeerVolume}
        onRetryConnect={archiTalk.retryVoiceConnect}
        isScreenSharing={archiTalk.isScreenSharing}
        screenShareTrack={archiTalk.screenShareTrack}
        onOpenScreenShareModal={() => setIsScreenShareModalOpen(true)}
        onStopScreenShare={() => void archiTalk.stopScreenShare()}
        callMinimized={archiTalk.callMinimized}
        onToggleMinimizeCall={() => archiTalk.setCallMinimized((v) => !v)}
      />

      <ScreenShareModal
        open={isScreenShareModalOpen}
        theme={archiTalk.theme}
        onClose={() => setIsScreenShareModalOpen(false)}
        onStartShare={async () => {
          setIsScreenShareModalOpen(false);
          await archiTalk.startScreenShare();
        }}
      />
    </main>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <ArchePawApp />
    </AppErrorBoundary>
  );
}
