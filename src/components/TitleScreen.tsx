import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Box,
  Crosshair,
  Flame,
  Globe,
  Heart,
  Image as ImageIcon,
  Infinity as InfinityIcon,
  LogIn,
  Mail,
  MessageCircle,
  Play,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  User,
  UserCog,
  UserPlus,
  Users,
  Wand2,
  Zap,
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  CLASS_CATALOG,
  GameMode,
  getClassSpec,
  PlayerClassId,
  WorldRecord,
} from '../game/types';
import { formatSavedDateTime, generateRandomRoomCode } from '../game/saveSystem';
import { UserProfile } from '../game/userConfig';
import { ClassModelPreview3D } from './ClassModelPreview3D';

export interface CreateWorldInput {
  name: string;
  gameMode: GameMode;
  isMultiplayer: boolean;
  roomCode: string;
  playerClass: PlayerClassId;
  nickname: string;
}

interface TitleScreenProps {
  worlds: WorldRecord[];
  selectedClass: PlayerClassId;
  isOnline: boolean;
  firebaseUser: FirebaseUser | null;
  isAuthenticated?: boolean;
  authBusy: boolean;
  profile: UserProfile;
  onPreviewClass: (classId: PlayerClassId) => void;
  onTitleCameraMode: (mode: 'scenic' | 'character') => void;
  onCreateWorld: (input: CreateWorldInput) => void;
  onEnterWorld: (world: WorldRecord) => void;
  onDeleteWorld: (worldId: string) => void;
  onOpenMultiplayer: () => void;
  onOpenSettings: () => void;
  onOpenProfile: () => void;
  onOpenLogin: (mode: 'login' | 'register') => void;
  onOpenInquiry: () => void;
  archiTalkAdded?: boolean;
  archiTalkUnreadCount?: number;
  archiTalkHasActiveCall?: boolean;
  onOpenArchiTalk?: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  worlds,
  selectedClass,
  isOnline,
  firebaseUser,
  isAuthenticated,
  authBusy,
  profile,
  onPreviewClass,
  onTitleCameraMode,
  onCreateWorld,
  onEnterWorld,
  onDeleteWorld,
  onOpenMultiplayer,
  onOpenSettings,
  onOpenProfile,
  onOpenLogin,
  onOpenInquiry,
  archiTalkAdded = false,
  archiTalkUnreadCount = 0,
  archiTalkHasActiveCall = false,
  onOpenArchiTalk,
}) => {
  const [step, setStep] = useState<'main' | 'worlds' | 'create'>('main');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Create World Form State
  const [worldName, setWorldName] = useState<string>('새로운 아키포우 월드');
  const [gameMode, setGameMode] = useState<GameMode>('survival');
  const [isMultiplayer, setIsMultiplayer] = useState<boolean>(false);
  const [roomCode, setRoomCode] = useState<string>(() => generateRandomRoomCode());
  const [previewTab, setPreviewTab] = useState<'3d' | 'sheet'>('3d');
  const activeClass = getClassSpec(selectedClass);
  const autoNickname = (profile.nickname || activeClass.defaultNickname).trim();

  useEffect(() => {
    onTitleCameraMode(step === 'create' ? 'character' : 'scenic');
  }, [step, onTitleCameraMode]);

  const openCreateScreen = () => {
    setConfirmDeleteId(null);
    setWorldName(`아키포우 월드 ${worlds.length + 1}`);
    setGameMode('survival');
    setIsMultiplayer(false);
    setRoomCode(generateRandomRoomCode());
    setPreviewTab('3d');
    setStep('create');
  };

  const handleOpenAuth = (mode: 'login' | 'register') => {
    onOpenLogin(mode);
  };

  const renderClassIcon = (id: PlayerClassId, accentHex: string) => {
    switch (id) {
      case 'warrior':
        return <Shield className="w-3.5 h-3.5 shrink-0" style={{ color: accentHex }} />;
      case 'archer':
        return <Crosshair className="w-3.5 h-3.5 shrink-0" style={{ color: accentHex }} />;
      case 'healer':
        return <Heart className="w-3.5 h-3.5 shrink-0" style={{ color: accentHex }} />;
      case 'mage':
        return <Wand2 className="w-3.5 h-3.5 shrink-0" style={{ color: accentHex }} />;
      case 'rogue':
        return <Zap className="w-3.5 h-3.5 shrink-0" style={{ color: accentHex }} />;
      case 'martial_artist':
        return <Flame className="w-3.5 h-3.5 shrink-0" style={{ color: accentHex }} />;
      case 'spellblade':
        return <Swords className="w-3.5 h-3.5 shrink-0" style={{ color: accentHex }} />;
      case 'summoner':
        return <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: accentHex }} />;
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedNick = autoNickname;
    const cleanedName = worldName.trim() || `아키포우 월드 ${worlds.length + 1}`;
    const cleanedCode = isMultiplayer
      ? roomCode.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || generateRandomRoomCode()
      : '';
    onCreateWorld({
      name: cleanedName,
      gameMode,
      isMultiplayer,
      roomCode: cleanedCode,
      playerClass: selectedClass,
      nickname: cleanedNick,
    });
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col overflow-hidden">
      {/* Atmospheric vignette keeping the live rotating waterfall & valley crystal clear */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            step === 'main'
              ? 'radial-gradient(ellipse at center, rgba(10, 15, 22, 0.44) 0%, rgba(10, 15, 22, 0.16) 52%, rgba(9, 13, 20, 0.56) 100%)'
              : step === 'worlds'
                ? 'radial-gradient(ellipse at center, rgba(10, 15, 22, 0.72) 0%, rgba(9, 13, 20, 0.84) 100%)'
                : 'linear-gradient(96deg, rgba(11, 15, 21, 0.95) 0%, rgba(11, 15, 21, 0.86) 46%, rgba(11, 15, 21, 0.34) 70%, rgba(11, 15, 21, 0.04) 100%)',
        }}
      />

      {step === 'main' && (
        /* ==================== STEP 1: MAIN MENU ==================== */
        <div
          className="relative z-10 flex-1 w-full flex flex-col justify-between p-4 sm:p-6 pointer-events-none animate-ui-step"
          style={{
            paddingTop: 'max(14px, env(safe-area-inset-top))',
            paddingBottom: 'max(14px, env(safe-area-inset-bottom))',
          }}
        >
          {/* TOP BAR: Left = Google Auth + Profile Settings | Top-Center = Offline Translucent Notice */}
          <div className="relative flex items-start justify-between gap-2 w-full">
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenProfile}
                className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-xl bg-[#0f151f]/88 hover:bg-[#172130]/94 border border-white/14 transition-colors cursor-pointer shadow-lg"
                title="프로필 사진 및 닉네임 설정"
              >
                <div className="w-8 h-8 rounded-full overflow-hidden border border-[#e6b43c]/80 bg-[#1a2433] shrink-0 flex items-center justify-center">
                  {profile.avatarData && profile.avatarKind !== 'none' && profile.avatarKind !== 'preset' ? (
                    <img
                      src={profile.avatarData}
                      alt={profile.nickname}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-4 h-4 text-[#94a3b8]" />
                  )}
                </div>
                <div className="text-left min-w-0 max-w-[130px] sm:max-w-[170px]">
                  <div className="text-xs font-bold text-[#f7f3ea] truncate leading-tight">
                    {profile.nickname}
                  </div>
                  <div className="text-[10px] text-[#94a3b8] truncate leading-tight">
                    {(isAuthenticated ?? Boolean(firebaseUser)) ? '계정 연동 · 프로필' : '프로필 설정'}
                  </div>
                </div>
                <UserCog className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
              </button>

              {!(isAuthenticated ?? Boolean(firebaseUser)) && isOnline && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => handleOpenAuth('login')}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#f8f5ee] hover:bg-white disabled:bg-[#222934] disabled:text-[#64748b] text-[#111827] text-xs font-bold shadow-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>{authBusy ? '연결 중...' : '로그인'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => handleOpenAuth('register')}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#facc15] hover:bg-[#fde047] disabled:bg-[#222934] disabled:text-[#64748b] text-[#171209] text-xs font-bold shadow-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>회원가입</span>
                  </button>
                </div>
              )}
            </div>

            {!isOnline && (
              <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-1 sm:top-1.5 text-center">
                <span className="text-xs sm:text-sm font-medium tracking-[0.22em] text-white/55 drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)] whitespace-nowrap">
                  오프라인 플레이
                </span>
              </div>
            )}

            <div className="pointer-events-auto flex items-center gap-2 shrink-0">
              {onOpenArchiTalk && (archiTalkAdded || archiTalkUnreadCount > 0 || archiTalkHasActiveCall) && (
                <button
                  type="button"
                  onClick={onOpenArchiTalk}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0f151f]/88 hover:bg-[#172130]/94 border border-[#facc15]/35 text-xs font-bold text-[#fde047] cursor-pointer shadow-lg transition-colors whitespace-nowrap"
                  title="아키톡 메신저 열기"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>아키톡</span>
                  {archiTalkUnreadCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#ef4444] text-white text-[10px] font-mono-num leading-none">
                      {archiTalkUnreadCount > 99 ? '99+' : archiTalkUnreadCount}
                    </span>
                  )}
                  {archiTalkHasActiveCall && (
                    <span className="w-2 h-2 rounded-full bg-[#4ade80] animate-pulse" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={onOpenInquiry}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0f151f]/88 hover:bg-[#172130]/94 border border-white/14 text-xs font-bold text-[#e2e8f0] cursor-pointer shadow-lg transition-colors whitespace-nowrap"
                title="개발자 1:1 문의하기 (monejo@naver.com)"
              >
                <Mail className="w-3.5 h-3.5 text-[#facc15]" />
                <span>1:1 문의</span>
              </button>
            </div>
          </div>

          {/* CENTER HERO: High-Craft Geometric Ornament + Centered Yellow English & Korean Title + Menu Stack */}
          <div className="my-auto flex flex-col items-center justify-center text-center pointer-events-none px-2 z-10">
            <div className="relative flex flex-col items-center justify-center px-10 sm:px-16 py-8 sm:py-10 mb-6 sm:mb-8 gpu-layer">
              {/* High-End RPG Master Emblem & Magic Rune Circle */}
              <svg
                viewBox="0 0 540 240"
                fill="none"
                aria-hidden="true"
                className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_10px_32px_rgba(0,0,0,0.78)]"
                preserveAspectRatio="xMidYMid meet"
              >
                <defs>
                  {/* Master Gold Foil Gradients */}
                  <linearGradient id="apMasterGold" x1="0" y1="0" x2="540" y2="240" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.95" />
                    <stop offset="25%" stopColor="#fef08a" stopOpacity="1" />
                    <stop offset="50%" stopColor="#facc15" stopOpacity="1" />
                    <stop offset="75%" stopColor="#d97706" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#78350f" stopOpacity="0.88" />
                  </linearGradient>

                  <linearGradient id="apInnerGold" x1="270" y1="20" x2="270" y2="220" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#fef08a" stopOpacity="0.85" />
                    <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.65" />
                    <stop offset="100%" stopColor="#b45309" stopOpacity="0.75" />
                  </linearGradient>

                  <radialGradient id="apCenterAura" cx="270" cy="120" r="160" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#facc15" stopOpacity="0.22" />
                    <stop offset="45%" stopColor="#0284c7" stopOpacity="0.12" />
                    <stop offset="75%" stopColor="#0f172a" stopOpacity="0.68" />
                    <stop offset="100%" stopColor="#070a0f" stopOpacity="0.88" />
                  </radialGradient>

                  <radialGradient id="apCoreGem" cx="270" cy="120" r="45" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.55" />
                    <stop offset="60%" stopColor="#0284c7" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="transparent" stopOpacity="0" />
                  </radialGradient>

                  <filter id="apGlowFilter" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3.5" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                </defs>

                {/* Ambient Center Aura Glow */}
                <ellipse cx="270" cy="120" rx="220" ry="95" fill="url(#apCenterAura)" />
                <ellipse cx="270" cy="120" rx="90" ry="70" fill="url(#apCoreGem)" />

                {/* Outer Grand Octagon / Crest Frame */}
                <polygon
                  points="270,8 395,35 500,120 395,205 270,232 145,205 40,120 145,35"
                  fill="rgba(10, 16, 26, 0.65)"
                  stroke="url(#apMasterGold)"
                  strokeWidth="1.8"
                  strokeOpacity="0.88"
                />

                {/* Inner Beveled Rim */}
                <polygon
                  points="270,18 385,42 480,120 385,198 270,222 155,198 60,120 155,42"
                  fill="none"
                  stroke="#fde047"
                  strokeWidth="0.8"
                  strokeOpacity="0.45"
                />

                {/* Fine Intricate Geometry & Sacred Rune Circles */}
                <circle
                  cx="270"
                  cy="120"
                  r="92"
                  stroke="url(#apInnerGold)"
                  strokeWidth="1.1"
                  strokeOpacity="0.55"
                  strokeDasharray="4 8 12 8"
                  className="animate-rune-slow"
                />
                <circle
                  cx="270"
                  cy="120"
                  r="78"
                  stroke="#38bdf8"
                  strokeWidth="0.9"
                  strokeOpacity="0.38"
                  strokeDasharray="8 6"
                  className="animate-rune-reverse"
                />
                <circle
                  cx="270"
                  cy="120"
                  r="62"
                  stroke="#fef08a"
                  strokeWidth="0.65"
                  strokeOpacity="0.3"
                />

                {/* Cardinal Rune Diamond Crests */}
                {/* Top North */}
                <g transform="translate(270, 8)" filter="url(#apGlowFilter)">
                  <polygon points="0,-7 6,0 0,7 -6,0" fill="#fef08a" />
                  <circle cx="0" cy="0" r="1.5" fill="#1e293b" />
                </g>
                {/* Bottom South */}
                <g transform="translate(270, 232)" filter="url(#apGlowFilter)">
                  <polygon points="0,-7 6,0 0,7 -6,0" fill="#fef08a" />
                  <circle cx="0" cy="0" r="1.5" fill="#1e293b" />
                </g>
                {/* West Side Wing Crest */}
                <g transform="translate(40, 120)" filter="url(#apGlowFilter)">
                  <path d="M-12 0 L6 -10 L14 0 L6 10 Z" fill="url(#apMasterGold)" />
                  <polygon points="0,-4 4,0 0,4 -4,0" fill="#0f172a" />
                </g>
                {/* East Side Wing Crest */}
                <g transform="translate(500, 120)" filter="url(#apGlowFilter)">
                  <path d="M12 0 L-6 -10 L-14 0 L-6 10 Z" fill="url(#apMasterGold)" />
                  <polygon points="0,-4 4,0 0,4 -4,0" fill="#0f172a" />
                </g>

                {/* Filigree Engraving & Rune Lines */}
                <line x1="56" y1="120" x2="165" y2="120" stroke="url(#apMasterGold)" strokeWidth="1.2" strokeOpacity="0.75" />
                <line x1="375" y1="120" x2="484" y2="120" stroke="url(#apMasterGold)" strokeWidth="1.2" strokeOpacity="0.75" />

                {/* Decorative Rune Corner Corners */}
                <path d="M138 31 L154 27 L150 43" stroke="#fef08a" strokeWidth="1.4" strokeOpacity="0.8" />
                <path d="M402 31 L386 27 L390 43" stroke="#fef08a" strokeWidth="1.4" strokeOpacity="0.8" />
                <path d="M138 209 L154 213 L150 197" stroke="#fef08a" strokeWidth="1.4" strokeOpacity="0.8" />
                <path d="M402 209 L386 213 L390 197" stroke="#fef08a" strokeWidth="1.4" strokeOpacity="0.8" />

                {/* Additional Sacred ArchePaw Pawprint Insignia Watermark in Background */}
                <g opacity="0.14" transform="translate(270, 120) scale(1.1)">
                  <ellipse cx="0" cy="8" rx="14" ry="11" fill="#facc15" />
                  <ellipse cx="-13" cy="-7" rx="5" ry="6.5" transform="rotate(-18 -13 -7)" fill="#facc15" />
                  <ellipse cx="-4.5" cy="-14" rx="4.8" ry="7" transform="rotate(-6 -4.5 -14)" fill="#facc15" />
                  <ellipse cx="4.5" cy="-14" rx="4.8" ry="7" transform="rotate(6 4.5 -14)" fill="#facc15" />
                  <ellipse cx="13" cy="-7" rx="5" ry="6.5" transform="rotate(18 13 -7)" fill="#facc15" />
                </g>
              </svg>

              {/* Title & Subtitle Typography Stack */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rotate-45 bg-[#fef08a] shadow-[0_0_8px_#fef08a]" />
                  <span className="font-display text-xs sm:text-sm tracking-[0.38em] text-[#fef08a] font-black drop-shadow-[0_2px_12px_rgba(250,204,21,0.55)]">
                    ARCHEPAW SANDBOX
                  </span>
                  <span className="w-1.5 h-1.5 rotate-45 bg-[#fef08a] shadow-[0_0_8px_#fef08a]" />
                </div>

                <span className="mt-0.5 font-display text-[11px] sm:text-xs tracking-[0.46em] text-[#fde047] font-extrabold drop-shadow-[0_2px_10px_rgba(250,204,21,0.45)]">
                  PRO 2
                </span>

                {/* Ornamental Splitter Bar */}
                <div className="my-2.5 flex items-center gap-3">
                  <span className="h-[1px] w-12 sm:w-20 bg-gradient-to-r from-transparent via-[#fde047]/60 to-[#facc15]" />
                  <div className="flex items-center gap-1">
                    <span className="w-1 h-1 rotate-45 bg-[#fde047]/70" />
                    <span className="w-2.5 h-2.5 rotate-45 bg-gradient-to-br from-[#fef08a] to-[#d97706] shadow-[0_0_10px_rgba(250,204,21,0.85)] ring-1 ring-[#fde047]" />
                    <span className="w-1 h-1 rotate-45 bg-[#fde047]/70" />
                  </div>
                  <span className="h-[1px] w-12 sm:w-20 bg-gradient-to-l from-transparent via-[#fde047]/60 to-[#facc15]" />
                </div>

                {/* Main Hero Game Title with Metallic Fantasy Depth */}
                <h1 className="font-hero-title text-[2.85rem] sm:text-[3.85rem] font-black tracking-[0.05em] leading-none whitespace-nowrap bg-gradient-to-b from-[#ffffff] via-[#fef08a] to-[#f59e0b] bg-clip-text text-transparent drop-shadow-[0_8px_28px_rgba(0,0,0,0.92)] select-none">
                  아키포우 2
                </h1>

                <div className="mt-1.5 flex items-center gap-2 opacity-85">
                  <span className="h-[1px] w-6 bg-gradient-to-r from-transparent to-[#38bdf8]/60" />
                  <span className="text-[10px] sm:text-[11px] tracking-[0.24em] font-medium text-[#bae6fd] drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                    NEXT GENERATION RPG
                  </span>
                  <span className="h-[1px] w-6 bg-gradient-to-l from-transparent to-[#38bdf8]/60" />
                </div>
              </div>
            </div>

            {/* Vertical Centered Button Stack: High Craft Stylized Buttons */}
            <div className="pointer-events-auto flex flex-col items-stretch w-full max-w-[256px] sm:max-w-[280px] gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteId(null);
                  setStep('worlds');
                }}
                className="min-h-[50px] px-6 py-3 rounded-xl title-play-button font-black text-base tracking-wider cursor-pointer flex items-center justify-center gap-2.5 whitespace-nowrap group"
              >
                <Play className="w-4 h-4 fill-current transition-transform group-hover:scale-110" />
                <span>플레이</span>
              </button>

              <button
                type="button"
                onClick={onOpenMultiplayer}
                className="min-h-[46px] px-6 py-2.5 rounded-xl title-glass-button text-[#f8fafc] font-bold text-sm tracking-wide cursor-pointer flex items-center justify-center gap-2.5 whitespace-nowrap group"
              >
                <Globe className="w-4 h-4 text-[#38bdf8] transition-transform group-hover:rotate-12" />
                <span>멀티플레이</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="min-h-[46px] px-6 py-2.5 rounded-xl title-glass-button text-[#e2e8f0] font-bold text-sm tracking-wide cursor-pointer flex items-center justify-center gap-2.5 whitespace-nowrap group"
              >
                <Settings className="w-4 h-4 text-[#facc15] transition-transform group-hover:rotate-45" />
                <span>설정</span>
              </button>
            </div>
          </div>

          {/* BOTTOM BAR: Left = Small Translucent Copyright | Right = Original Golden Paw Shield Logo */}
          <div className="flex items-end justify-between gap-4 w-full">
            <div className="pointer-events-none select-none text-[11px] font-medium text-white/45 tracking-wide drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)]">
              v1.0 @Monejo-studio 재 배포 금지
            </div>

            <div className="pointer-events-none flex items-center gap-2 opacity-92">
              <svg
                width="48"
                height="48"
                viewBox="0 0 64 64"
                fill="none"
                aria-label="ArchePaw Emblem"
                className="shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)]"
              >
                <circle cx="32" cy="32" r="29" fill="#4f321c" stroke="#9aa6b2" strokeWidth="3.5" />
                <circle
                  cx="32"
                  cy="32"
                  r="24"
                  fill="#6b4426"
                  stroke="#d4a238"
                  strokeWidth="1.5"
                  strokeOpacity="0.55"
                />
                <ellipse cx="32" cy="39" rx="9.5" ry="7.8" fill="#e6b43c" />
                <ellipse
                  cx="20.5"
                  cy="29.5"
                  rx="3.8"
                  ry="4.8"
                  transform="rotate(-18 20.5 29.5)"
                  fill="#e6b43c"
                />
                <ellipse
                  cx="28"
                  cy="23.2"
                  rx="3.6"
                  ry="5"
                  transform="rotate(-6 28 23.2)"
                  fill="#e6b43c"
                />
                <ellipse
                  cx="36"
                  cy="23.2"
                  rx="3.6"
                  ry="5"
                  transform="rotate(6 36 23.2)"
                  fill="#e6b43c"
                />
                <ellipse
                  cx="43.5"
                  cy="29.5"
                  rx="3.8"
                  ry="4.8"
                  transform="rotate(18 43.5 29.5)"
                  fill="#e6b43c"
                />
              </svg>
            </div>
          </div>
        </div>
      )}

      {step === 'worlds' && (
        /* ==================== STEP 2: WORLD LIST SCREEN + BOTTOM "맵 만들기" BUTTON ==================== */
        <div
          className="relative z-10 flex-1 w-full flex flex-col items-center justify-center p-4 sm:p-6 pointer-events-auto animate-ui-step"
          style={{
            paddingTop: 'max(16px, env(safe-area-inset-top))',
            paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
          }}
        >
          <div className="w-full max-w-[680px] max-h-[86dvh] flex flex-col rounded-2xl bg-[#101620]/95 border border-white/14 shadow-2xl overflow-hidden animate-ui-panel">
            {/* Top Header */}
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setStep('main')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#192332] hover:bg-[#223044] border border-white/12 text-xs font-semibold text-[#cbd5e1] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>메인 메뉴</span>
                </button>
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-bold text-[#f8fafc] tracking-tight truncate">
                    월드 선택
                  </h2>
                </div>
              </div>
              <span className="text-xs font-mono-num tabular-nums text-[#94a3b8] whitespace-nowrap">
                {worlds.length}개의 월드
              </span>
            </div>

            {/* Scrollable World List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
              {worlds.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-2">
                  <div className="text-base font-bold text-[#f1f5f9]">
                    아직 생성된 월드가 없습니다
                  </div>
                  <p className="text-xs text-[#94a3b8] leading-relaxed">
                    하단의 <strong className="text-[#facc15]">맵 만들기</strong> 버튼을 눌러 서바이벌 또는 크리에이티브 월드를 만들어보세요.
                  </p>
                </div>
              ) : (
                worlds.map((w) => {
                  const clsSpec = getClassSpec(w.playerClass || 'warrior');
                  const isCreative = w.gameMode === 'creative';
                  const confirming = confirmDeleteId === w.id;
                  return (
                    <div
                      key={w.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#161e2b] hover:bg-[#1b2535] border border-white/10 transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm sm:text-base font-bold text-[#f8fafc] truncate">
                            {w.name}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#94a3b8]">
                          <span
                            className={
                              isCreative
                                ? 'font-semibold text-[#38bdf8]'
                                : 'font-semibold text-[#86efac]'
                            }
                          >
                            {isCreative ? '크리에이티브' : '서바이벌'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={w.isMultiplayer ? 'text-[#5df7d4]' : 'text-[#94a3b8]'}>
                            {w.isMultiplayer && w.roomCode
                              ? `멀티 (${w.roomCode})`
                              : '싱글플레이'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span style={{ color: clsSpec.accentHex }} className="font-medium">
                            {clsSpec.name}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num tabular-nums">
                            Lv.{w.level} / Tier {w.worldTier}
                          </span>
                          {w.lastPlayedAt > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-num tabular-nums">
                                {formatSavedDateTime(w.lastPlayedAt)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 justify-end">
                        {confirming ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteWorld(w.id);
                                setConfirmDeleteId(null);
                              }}
                              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#ef4444] hover:bg-[#f87171] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                            >
                              삭제 확인
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#243044] hover:bg-[#2f3e57] text-[#cbd5e1] text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              취소
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(w.id)}
                              title="월드 삭제"
                              className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#1d2635] hover:bg-[#3a1f24] text-[#94a3b8] hover:text-[#fca5a5] border border-white/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEnterWorld(w)}
                              className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#e6b43c] hover:bg-[#f2c652] text-[#17120a] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>입장</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Bottom Fixed Footer with Prominent "맵 만들기" Button */}
            <div className="px-5 py-4 border-t border-white/10 bg-[#0d131d] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep('main')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#182130] hover:bg-[#223044] border border-white/12 text-xs font-semibold text-[#cbd5e1] cursor-pointer whitespace-nowrap"
              >
                뒤로
              </button>
              <button
                type="button"
                onClick={openCreateScreen}
                className="flex-1 sm:flex-none min-h-[46px] px-7 py-2.5 rounded-xl bg-[#e6b43c] hover:bg-[#f2c652] active:scale-[0.98] text-[#17120a] text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4 stroke-[2.6]" />
                <span>맵 만들기</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 'create' && (
        /* ==================== STEP 3: CREATE NEW WORLD (LEFT FORM + RIGHT 3D PREVIEW & TOP MODEL SHEET) ==================== */
        <div
          className="relative z-10 w-full h-full overflow-y-auto pointer-events-auto animate-ui-step"
          style={{
            paddingTop: 'max(14px, env(safe-area-inset-top))',
            paddingBottom: 'max(14px, env(safe-area-inset-bottom))',
          }}
        >
          <div className="w-full max-w-[1280px] min-h-full mx-auto px-4 sm:px-6 lg:px-8 py-4 grid grid-cols-1 lg:grid-cols-[minmax(0,500px)_1fr] gap-5 items-center">
            {/* LEFT COLUMN: World Setup & Class Picker */}
            <form
              onSubmit={handleCreateSubmit}
              className="w-full flex flex-col gap-3 rounded-2xl bg-[#0e141e]/94 border border-white/12 p-4 sm:p-5 shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setStep('worlds')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161e29] hover:bg-[#202c3d] border border-white/12 text-xs font-semibold text-[#cbd5e1] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>월드 리스트로</span>
                </button>
                <span className="text-xs font-semibold text-[#e6b43c] whitespace-nowrap">
                  새 맵 설정
                </span>
              </div>

              <div>
                <h2 className="text-xl font-bold text-[#f7f3ea] tracking-tight">
                  맵 만들기
                </h2>
                <p className="text-xs text-[#94a3b8] mt-0.5">
                  직업을 선택하면 오른쪽에서 3D 모델 미리보기 및 상단 전개도 이미지를 확인할 수 있습니다
                </p>
              </div>

              {/* 1. World Name */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#cbd5e1]">월드 이름</label>
                <input
                  type="text"
                  value={worldName}
                  maxLength={28}
                  onChange={(e) => setWorldName(e.target.value)}
                  placeholder="월드 이름을 입력하세요"
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-[#121923] border border-white/15 text-sm font-semibold text-[#f7f3ea] placeholder:text-[#64748b] focus:outline-none focus:border-[#e6b43c]"
                />
              </div>

              {/* 2. Game Mode Selection: Survival vs Creative */}
              <div className="space-y-1">
                <span className="block text-xs font-semibold text-[#cbd5e1]">게임 모드</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setGameMode('survival')}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer space-y-1 ${
                      gameMode === 'survival'
                        ? 'bg-[#172821] border-[#4ade80] shadow-md'
                        : 'bg-[#121923] hover:bg-[#192230] border-white/12'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Swords
                        className={`w-4 h-4 shrink-0 ${
                          gameMode === 'survival' ? 'text-[#4ade80]' : 'text-[#94a3b8]'
                        }`}
                      />
                      <span
                        className={`text-sm font-bold whitespace-nowrap ${
                          gameMode === 'survival' ? 'text-[#86efac]' : 'text-[#e2e8f0]'
                        }`}
                      >
                        서바이벌
                      </span>
                    </div>
                    <p className="text-[11px] text-[#94a3b8] leading-snug">
                      체력·배고픔·기력 생존 탐험 및 전투
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGameMode('creative')}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer space-y-1 ${
                      gameMode === 'creative'
                        ? 'bg-[#162335] border-[#38bdf8] shadow-md'
                        : 'bg-[#121923] hover:bg-[#192230] border-white/12'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <InfinityIcon
                        className={`w-4 h-4 shrink-0 ${
                          gameMode === 'creative' ? 'text-[#38bdf8]' : 'text-[#94a3b8]'
                        }`}
                      />
                      <span
                        className={`text-sm font-bold whitespace-nowrap ${
                          gameMode === 'creative' ? 'text-[#7dd3fc]' : 'text-[#e2e8f0]'
                        }`}
                      >
                        크리에이티브
                      </span>
                    </div>
                    <p className="text-[11px] text-[#94a3b8] leading-snug">
                      비행·자원 무한 · 모든 아이템 &amp; 생성알
                    </p>
                  </button>
                </div>
              </div>

              {/* 3. Multiplayer Toggle + Room Code */}
              <div className="rounded-xl bg-[#121923] border border-white/12 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#cbd5e1]">멀티플레이 설정</span>
                  {!isOnline && (
                    <span className="text-[11px] text-[#fbbf24]">현재 오프라인 상태</span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setIsMultiplayer(false)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      !isMultiplayer
                        ? 'bg-[#222d3e] border-[#facc15] text-[#fef08a]'
                        : 'bg-[#161e2a] hover:bg-[#1d2736] border-white/10 text-[#94a3b8]'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>싱글플레이</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsMultiplayer(true);
                      if (!roomCode.trim()) setRoomCode(generateRandomRoomCode());
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      isMultiplayer
                        ? 'bg-[#132c2a] border-[#38f2c8] text-[#5df7d4]'
                        : 'bg-[#161e2a] hover:bg-[#1d2736] border-white/10 text-[#94a3b8]'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>멀티플레이</span>
                  </button>
                </div>

                {isMultiplayer && (
                  <div className="space-y-1 pt-0.5">
                    <label className="block text-[11px] font-medium text-[#94a3b8]">
                      방 코드 (친구에게 공유)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={roomCode}
                        maxLength={24}
                        onChange={(e) =>
                          setRoomCode(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))
                        }
                        placeholder="예: PAW-1234"
                        className="flex-1 min-h-[38px] px-3 py-1 rounded-lg bg-[#0d131c] border border-[#38f2c8]/40 text-sm font-mono-num font-bold tracking-wider text-[#5df7d4] placeholder:text-[#64748b] focus:outline-none focus:border-[#38f2c8]"
                      />
                      <button
                        type="button"
                        onClick={() => setRoomCode(generateRandomRoomCode())}
                        className="min-h-[38px] px-3 py-1 rounded-lg bg-[#1c2736] hover:bg-[#263447] border border-white/12 text-xs font-semibold text-[#e2e8f0] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        title="새 코드 자동 생성"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>랜덤</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 4. Class Selection (8 Classes -> updates right 3D Model Preview & Sheet) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#cbd5e1]">시작 직업 선택</span>
                  <span style={{ color: activeClass.accentHex }} className="font-bold">
                    {activeClass.name} · {activeClass.catTitle}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {CLASS_CATALOG.map((cls) => {
                    const isSelected = cls.id === selectedClass;
                    return (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => onPreviewClass(cls.id)}
                        className={`group relative rounded-xl overflow-hidden border transition-all cursor-pointer flex flex-col text-left ${
                          isSelected
                            ? 'bg-[#1a2433] shadow-lg'
                            : 'bg-[#131a24] hover:bg-[#192230] border-white/10 opacity-82 hover:opacity-100'
                        }`}
                        style={
                          isSelected
                            ? {
                                borderColor: cls.accentHex,
                                boxShadow: `0 0 0 1px ${cls.accentHex}70`,
                              }
                            : undefined
                        }
                      >
                        <div className="relative w-full aspect-[4/4.4] bg-[#0e141d] overflow-hidden">
                          <img
                            src={cls.portraitUrl}
                            alt={`${cls.name} 초상화`}
                            className="absolute max-w-none transition-transform duration-200 group-hover:scale-105"
                            style={{
                              width: `${cls.portraitCrop.widthPct}%`,
                              height: 'auto',
                              left: `${cls.portraitCrop.leftPct}%`,
                              top: `${cls.portraitCrop.topPct}%`,
                            }}
                          />
                          <span
                            className="absolute top-1 right-1 w-5 h-5 rounded-md bg-[#0e141d]/90 border border-white/15 flex items-center justify-center"
                            aria-hidden="true"
                          >
                            {renderClassIcon(cls.id, cls.accentHex)}
                          </span>
                        </div>
                        <div className="px-1 py-1 text-center">
                          <span
                            className="text-[11px] font-bold whitespace-nowrap"
                            style={{ color: isSelected ? cls.accentHex : '#f3efe6' }}
                          >
                            {cls.name}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Auto-applied Logged-in Nickname & Submit ("만들기") */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                <div className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#121923] border border-white/12 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <User className="w-4 h-4 text-[#7dd3fc] shrink-0" />
                    <span className="text-xs text-[#94a3b8] shrink-0">플레이어 닉네임</span>
                  </div>
                  <span className="text-sm font-bold text-[#f7f3ea] truncate">
                    {autoNickname}
                  </span>
                </div>

                <button
                  type="submit"
                  className="min-h-[44px] px-7 py-2.5 rounded-xl bg-[#e6b43c] hover:bg-[#f2c652] active:scale-[0.98] text-[#17120a] font-extrabold text-sm tracking-wide transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>만들기</span>
                </button>
              </div>
            </form>

            {/* RIGHT COLUMN: 3D Model Preview + Top Model Sheet ("전개도 이미지") Selector */}
            <div className="w-full h-[540px] lg:h-[620px] flex flex-col rounded-2xl bg-[#0e141e]/94 border border-white/14 shadow-2xl overflow-hidden">
              {/* TOP BAR: View Switcher + Direct Model Sheet ("모델 전개도 이미지") Class Picker */}
              <div className="px-4 py-3 bg-[#131b28] border-b border-white/10 space-y-2.5 shrink-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewTab('3d')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        previewTab === '3d'
                          ? 'bg-[#e6b43c] text-[#17120a]'
                          : 'bg-[#1c2636] hover:bg-[#263449] text-[#cbd5e1] border border-white/10'
                      }`}
                    >
                      <Box className="w-3.5 h-3.5" />
                      <span>3D 모델 미리보기</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPreviewTab('sheet')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        previewTab === 'sheet'
                          ? 'bg-[#38bdf8] text-[#081724]'
                          : 'bg-[#1c2636] hover:bg-[#263449] text-[#cbd5e1] border border-white/10'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>모델 전개도 이미지</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <span style={{ color: activeClass.accentHex }} className="font-extrabold">
                      {activeClass.catTitle}
                    </span>
                    <span className="text-[#64748b]">·</span>
                    <span className="text-[#94a3b8] text-[11px]">{activeClass.roleLabel}</span>
                  </div>
                </div>

                {/* Top Model Turnaround Sheet ("전개도") Class Selector */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <span className="text-[11px] font-semibold text-[#94a3b8] shrink-0 mr-1">
                    전개도 선택:
                  </span>
                  {CLASS_CATALOG.map((cls) => {
                    const selected = cls.id === selectedClass;
                    return (
                      <button
                        key={`sheet-pick-${cls.id}`}
                        type="button"
                        onClick={() => {
                          onPreviewClass(cls.id);
                          setPreviewTab('sheet');
                        }}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                          selected && previewTab === 'sheet'
                            ? 'bg-[#162b3d] border-[#38bdf8] text-[#e0f2fe]'
                            : selected
                              ? 'bg-[#1b2433] border-white/30 text-[#f8fafc]'
                              : 'bg-[#151d29] hover:bg-[#1e293a] border-white/10 text-[#94a3b8]'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: cls.accentHex }}
                        />
                        <span>{cls.name} 전개도</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* MAIN PREVIEW STAGE */}
              <div className="relative flex-1 min-h-0 bg-[#0b1018]">
                {previewTab === '3d' ? (
                  <ClassModelPreview3D
                    classId={selectedClass}
                    accentHex={activeClass.accentHex}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-3 sm:p-4 bg-[#f5efe2]">
                    <img
                      src={activeClass.portraitUrl}
                      alt={`${activeClass.catTitle} 모델 전개도 이미지`}
                      className="max-w-full max-h-full object-contain rounded-lg shadow-md"
                    />
                  </div>
                )}

                {previewTab === '3d' && (
                  <div className="pointer-events-none absolute top-2.5 left-3 px-2.5 py-1 rounded-lg bg-[#0d131d]/86 border border-white/10 text-[11px] text-[#cbd5e1]">
                    마우스 드래그 회전 · 휠 확대/축소
                  </div>
                )}
              </div>

              {/* BOTTOM CLASS SUMMARY & STAT BARS */}
              <div className="px-4 py-3 bg-[#121925] border-t border-white/10 space-y-2 shrink-0">
                <p className="text-xs text-[#cbd5e1] leading-snug">{activeClass.tagline}</p>
                <div className="grid grid-cols-5 gap-2">
                  {(
                    [
                      { key: 'hp', label: '체력', val: activeClass.statBars.hp, color: '#4ade80' },
                      { key: 'atk', label: '공격', val: activeClass.statBars.atk, color: '#fb923c' },
                      { key: 'spd', label: '속도', val: activeClass.statBars.spd, color: '#38bdf8' },
                      { key: 'crit', label: '치명', val: activeClass.statBars.crit, color: '#facc15' },
                      { key: 'util', label: '지원', val: activeClass.statBars.util, color: '#c084fc' },
                    ] as const
                  ).map((st) => (
                    <div key={st.key} className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-mono-num">
                        <span className="text-[#94a3b8]">{st.label}</span>
                        <span className="font-bold text-[#e2e8f0]">{st.val}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#1e2736] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${st.val}%`, backgroundColor: st.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
