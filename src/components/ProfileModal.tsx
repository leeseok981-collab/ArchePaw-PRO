import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  Check,
  Compass,
  Hammer,
  Inbox,
  LogIn,
  LogOut,
  Mail,
  Pickaxe,
  ShieldCheck,
  Swords,
  Trash2,
  Upload,
  User as UserIcon,
  UserPlus,
  WifiOff,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { NaverAuthUser } from '../naverAuth';
import {
  PlayerStatistics,
  UserProfile,
  compressAvatarImageFile,
  createEmptyPlayerStats,
} from '../game/userConfig';

type ProfileTab = 'profile' | 'stats';
type StatsCategory = 'all' | 'movement' | 'mining' | 'combat' | 'crafting';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  isOnline: boolean;
  firebaseUser: User | null;
  naverUser: NaverAuthUser | null;
  authBusy: boolean;
  keepLoggedIn: boolean;
  onToggleKeepLoggedIn: (next: boolean) => void;
  profile: UserProfile;
  onSaveProfile: (next: UserProfile) => void;
  onOpenLogin: (mode: 'login' | 'register') => void;
  onSwitchAccount: () => void;
  onSignOut: () => void;
  isInquiryAdmin: boolean;
  unreadInquiryCount: number;
  onOpenInquiry: (mode: 'compose' | 'inbox') => void;
  playerStats?: PlayerStatistics;
}

function formatDurationKr(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}시간 ${m}분 ${s}초`;
  if (m > 0) return `${m}분 ${s}초`;
  return `${s}초`;
}

function formatDistanceKr(meters: number): string {
  const m = Math.max(0, meters);
  if (m >= 1000) return `${(m / 1000).toFixed(2)} km`;
  return `${Math.round(m).toLocaleString('ko-KR')} m`;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  open,
  onClose,
  isOnline,
  firebaseUser,
  naverUser,
  authBusy,
  keepLoggedIn,
  onToggleKeepLoggedIn,
  profile,
  onSaveProfile,
  onOpenLogin,
  onSwitchAccount,
  onSignOut,
  isInquiryAdmin,
  unreadInquiryCount,
  onOpenInquiry,
  playerStats,
}) => {
  const [activeTab, setActiveTab] = useState<ProfileTab>('profile');
  const [statsCategory, setStatsCategory] = useState<StatsCategory>('all');
  const [nickname, setNickname] = useState(profile.nickname);
  const [avatarData, setAvatarData] = useState(
    profile.avatarKind === 'preset' ? '' : profile.avatarData,
  );
  const [avatarKind, setAvatarKind] = useState(
    profile.avatarKind === 'preset' ? 'none' : profile.avatarKind,
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setActiveTab('profile');
      setStatsCategory('all');
      setNickname(profile.nickname);
      const nextKind = profile.avatarKind === 'preset' ? 'none' : profile.avatarKind;
      setAvatarKind(nextKind);
      setAvatarData(nextKind === 'none' ? '' : profile.avatarData);
      setUploadError(null);
      setSavedNotice(false);
    }
  }, [open, profile]);

  if (!open) return null;

  const stats = playerStats || createEmptyPlayerStats();
  const totalDistanceM =
    stats.walkDistanceM + stats.sprintDistanceM + stats.swimDistanceM + stats.flyDistanceM;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setUploadError(null);
      const compressed = await compressAvatarImageFile(file);
      setAvatarData(compressed);
      setAvatarKind('upload');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : '이미지 처리 중 오류가 발생했습니다.');
    }
  };

  const handleOpenAuth = (mode: 'login' | 'register') => {
    onClose();
    onOpenLogin(mode);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nickname.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 20);
    if (!cleanName) {
      setUploadError('닉네임을 1자 이상 입력해 주세요.');
      return;
    }
    const cleanAvatar = avatarData && avatarKind !== 'none' ? avatarData : '';
    const cleanKind = cleanAvatar ? avatarKind : 'none';
    onSaveProfile({
      nickname: cleanName,
      avatarData: cleanAvatar,
      avatarKind: cleanKind,
    });
    setSavedNotice(true);
    window.setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 550);
  };

  const accountLabel = firebaseUser
    ? firebaseUser.email || firebaseUser.displayName || 'Google / 이메일 계정'
    : naverUser?.email || naverUser?.nickname || (naverUser?.provider === 'kakao' ? '카카오 회원' : naverUser?.provider === 'discord' ? '디스코드 회원' : '네이버 회원');

  const accountProviderBadge = naverUser
    ? (naverUser.provider === 'kakao' ? '카카오' : naverUser.provider === 'discord' ? '디스코드' : '네이버')
    : firebaseUser?.providerData?.some((p) => p.providerId === 'google.com')
      ? 'Google'
      : '이메일';

  const statSections: Array<{
    id: Exclude<StatsCategory, 'all'>;
    title: string;
    accent: string;
    icon: React.ReactNode;
    items: Array<{ label: string; value: string; sub?: string }>;
  }> = [
    {
      id: 'movement',
      title: '일반 · 이동',
      accent: 'text-[#7dd3fc]',
      icon: <Compass className="w-4 h-4 text-[#7dd3fc]" />,
      items: [
        { label: '총 플레이 시간', value: formatDurationKr(stats.playTimeSec) },
        { label: '월드 접속 횟수', value: `${Math.round(stats.sessionsCount).toLocaleString('ko-KR')}회` },
        { label: '총 이동 거리', value: formatDistanceKr(totalDistanceM) },
        { label: '걸은 거리', value: formatDistanceKr(stats.walkDistanceM) },
        { label: '달린 거리', value: formatDistanceKr(stats.sprintDistanceM) },
        { label: '수영한 거리', value: formatDistanceKr(stats.swimDistanceM) },
        { label: '비행 · 활공 거리', value: formatDistanceKr(stats.flyDistanceM) },
        { label: '점프 횟수', value: `${Math.round(stats.jumpsCount).toLocaleString('ko-KR')}회` },
        { label: '사망 횟수', value: `${Math.round(stats.deathsCount).toLocaleString('ko-KR')}회` },
        { label: '최고 달성 레벨', value: `Lv.${Math.max(1, Math.round(stats.highestLevel))}` },
      ],
    },
    {
      id: 'mining',
      title: '채집 · 건축 (블록/자원)',
      accent: 'text-[#fde047]',
      icon: <Pickaxe className="w-4 h-4 text-[#fde047]" />,
      items: [
        { label: '블록 · 자원 캔 횟수', value: `${Math.round(stats.blocksMinedTotal).toLocaleString('ko-KR')}회` },
        { label: '나무 벌목 횟수', value: `${Math.round(stats.treesChopped).toLocaleString('ko-KR')}회` },
        { label: '바위 · 광석 채굴', value: `${Math.round(stats.rocksMined).toLocaleString('ko-KR')}회` },
        { label: '채집 (열매/버섯 등)', value: `${Math.round(stats.foragedTotal).toLocaleString('ko-KR')}회` },
        { label: '하우징 블록 설치', value: `${Math.round(stats.housingPlaced).toLocaleString('ko-KR')}개` },
        { label: '하우징 블록 철거', value: `${Math.round(stats.housingRemoved).toLocaleString('ko-KR')}개` },
        { label: '하우징 수리 횟수', value: `${Math.round(stats.housingRepaired).toLocaleString('ko-KR')}회` },
        { label: '묘목 심기', value: `${Math.round(stats.saplingsPlanted).toLocaleString('ko-KR')}그루` },
      ],
    },
    {
      id: 'combat',
      title: '전투 · 탐험',
      accent: 'text-[#fca5a5]',
      icon: <Swords className="w-4 h-4 text-[#fca5a5]" />,
      items: [
        { label: '일반 몬스터 처치', value: `${Math.round(stats.monstersDefeated).toLocaleString('ko-KR')}마리` },
        { label: '원소 정령 처치', value: `${Math.round(stats.spiritsDefeated).toLocaleString('ko-KR')}마리` },
        { label: '보스 처치', value: `${Math.round(stats.bossesDefeated).toLocaleString('ko-KR')}마리` },
        { label: '가한 총 피해량', value: Math.round(stats.damageDealt).toLocaleString('ko-KR') },
        { label: '받은 총 피해량', value: Math.round(stats.damageTaken).toLocaleString('ko-KR') },
        { label: '스킬 시전 횟수', value: `${Math.round(stats.skillsCast).toLocaleString('ko-KR')}회` },
        { label: '몬스터 · 정령 포획', value: `${Math.round(stats.spiritsCaptured).toLocaleString('ko-KR')}마리` },
        { label: '시련의 탑 최고 층', value: `${Math.round(stats.trialTowerMaxFloor)}층` },
        { label: '도달 최고 월드 티어', value: `Tier ${Math.max(1, Math.round(stats.highestWorldTier))}` },
      ],
    },
    {
      id: 'crafting',
      title: '제작 · 농사 · 요리',
      accent: 'text-[#5df7d4]',
      icon: <Hammer className="w-4 h-4 text-[#5df7d4]" />,
      items: [
        { label: '무기 제작', value: `${Math.round(stats.weaponsCrafted).toLocaleString('ko-KR')}개` },
        { label: '방어구 제작', value: `${Math.round(stats.armorsCrafted).toLocaleString('ko-KR')}개` },
        { label: '물약 제조', value: `${Math.round(stats.potionsCrafted).toLocaleString('ko-KR')}개` },
        { label: '농작물 씨앗 심기', value: `${Math.round(stats.seedsPlanted).toLocaleString('ko-KR')}회` },
        { label: '작물 물주기', value: `${Math.round(stats.cropsWatered).toLocaleString('ko-KR')}회` },
        { label: '작물 수확', value: `${Math.round(stats.cropsHarvested).toLocaleString('ko-KR')}회` },
        { label: '요리 완성', value: `${Math.round(stats.dishesCooked).toLocaleString('ko-KR')}회` },
        { label: '음식 섭취', value: `${Math.round(stats.foodEaten).toLocaleString('ko-KR')}회` },
        { label: '퀘스트 완료', value: `${Math.round(stats.questsCompleted).toLocaleString('ko-KR')}개` },
      ],
    },
  ];

  const visibleSections =
    statsCategory === 'all'
      ? statSections
      : statSections.filter((s) => s.id === statsCategory);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-[clamp(8px,2vw,18px)] animate-ui-backdrop"
      style={{
        paddingTop: 'max(clamp(8px,2vw,18px), env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(clamp(8px,2vw,18px), env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'max(clamp(8px,2vw,18px), env(safe-area-inset-left, 0px))',
        paddingRight: 'max(clamp(8px,2vw,18px), env(safe-area-inset-right, 0px))',
      }}
      onClick={onClose}
    >
      <div
        className="w-[min(94vw,600px)] max-h-[88dvh] flex flex-col rounded-2xl bg-[#10161f]/98 border border-white/14 shadow-2xl overflow-hidden animate-ui-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#141c27]">
          <div className="flex items-center gap-2">
            {activeTab === 'profile' ? (
              <UserIcon className="w-5 h-5 text-[#facc15]" />
            ) : (
              <BarChart3 className="w-5 h-5 text-[#38f2c8]" />
            )}
            <h2 className="text-base font-bold text-[#f8f5ee]">
              {activeTab === 'profile' ? '프로필 · 계정 설정' : '게임 통계 (모험 기록)'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="프로필 창 닫기"
            className="w-8 h-8 rounded-lg bg-[#1c2635] hover:bg-[#273448] text-[#cbd5e1] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Top Tab Navigation: 프로필 설정 | 게임 통계 */}
        <div className="grid grid-cols-2 gap-1.5 px-3 py-2 bg-[#0d121a] border-b border-white/8">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'profile'
                ? 'bg-[#e6b43c] text-[#17120a]'
                : 'bg-[#151d28] hover:bg-[#1e2938] text-[#b8c4d4]'
            }`}
          >
            <UserIcon className="w-3.5 h-3.5" />
            <span>프로필 설정</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('stats')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'stats'
                ? 'bg-[#38f2c8] text-[#0b1b17]'
                : 'bg-[#151d28] hover:bg-[#1e2938] text-[#b8c4d4]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>게임 통계</span>
          </button>
        </div>

        {activeTab === 'profile' ? (
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Account Sync & Switching Section */}
            <div className="p-3.5 rounded-xl bg-[#141c27] border border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {firebaseUser || naverUser ? (
                  <>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#5df7d4]">
                          {accountProviderBadge} 계정 연동됨
                        </span>
                      </div>
                      <div className="text-[11px] text-[#94a3b8] truncate mt-0.5">{accountLabel}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!isOnline || authBusy}
                        onClick={onSwitchAccount}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16273b] hover:bg-[#1e3550] disabled:opacity-50 border border-[#38bdf8]/40 text-xs font-semibold text-[#7dd3fc] cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        <span>계정 전환</span>
                      </button>
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={onSignOut}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#281b21] hover:bg-[#38232d] disabled:opacity-50 border border-[#f87171]/35 text-xs font-semibold text-[#fca5a5] cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>로그아웃</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#f8f5ee]">
                        계정 연동 (Google · 네이버 · 이메일)
                      </div>
                      <div className="text-[11px] text-[#94a3b8] mt-0.5">
                        {isOnline
                          ? '계정에 로그인하면 프로필과 서버 목록이 클라우드에 동기화됩니다'
                          : '오프라인 상태입니다'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!isOnline || authBusy}
                        onClick={() => handleOpenAuth('login')}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#f8f5ee] hover:bg-white disabled:bg-[#26303d] disabled:text-[#64748b] text-[#111827] text-xs font-bold cursor-pointer whitespace-nowrap transition-colors"
                      >
                        {isOnline ? <LogIn className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                        <span>{authBusy ? '연결 중...' : '로그인'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!isOnline || authBusy}
                        onClick={() => handleOpenAuth('register')}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#facc15] hover:bg-[#fde047] disabled:bg-[#26303d] disabled:text-[#64748b] text-[#171209] text-xs font-bold cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>회원가입</span>
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Keep Logged In ON/OFF Switch */}
              <div className="pt-2.5 border-t border-white/8 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#e2e8f0]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                    <span>로그인 유지</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        keepLoggedIn
                          ? 'bg-[#10b981]/20 text-[#34d399]'
                          : 'bg-[#334155]/60 text-[#94a3b8]'
                      }`}
                    >
                      {keepLoggedIn ? 'ON' : 'OFF'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#94a3b8] mt-0.5 leading-snug">
                    {keepLoggedIn
                      ? '나갔다가 다시 들어와도 로그인 상태가 유지됩니다.'
                      : '브라우저를 닫으면 다음 접속 시 자동으로 로그아웃됩니다.'}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={keepLoggedIn}
                  aria-label="로그인 유지 토글"
                  onClick={() => onToggleKeepLoggedIn(!keepLoggedIn)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 cursor-pointer ${
                    keepLoggedIn
                      ? 'bg-[#10b981] border-[#34d399]/70'
                      : 'bg-[#1f2937] border-white/15'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                      keepLoggedIn ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Avatar Preview & File Upload */}
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-[#e6b43c] bg-[#182230] shrink-0 shadow-lg flex items-center justify-center">
                {avatarData ? (
                  <img
                    src={avatarData}
                    alt="프로필 사진 미리보기"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-[#64748b] gap-1">
                    <UserIcon className="w-8 h-8" />
                  </div>
                )}
              </div>

              <div className="flex-1 w-full space-y-2.5 text-center sm:text-left">
                <div className="text-xs font-semibold text-[#e2e8f0]">프로필 사진</div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#e6b43c] hover:bg-[#f2c652] text-[#17120a] text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>이미지 선택</span>
                  </button>

                  {firebaseUser?.photoURL && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarData(firebaseUser.photoURL || '');
                        setAvatarKind(firebaseUser.photoURL ? 'google' : 'none');
                      }}
                      className="px-3 py-2 rounded-lg bg-[#1c2838] hover:bg-[#26354a] border border-white/12 text-xs text-[#dbe3ec] cursor-pointer transition-colors"
                    >
                      Google 프사 사용
                    </button>
                  )}

                  {naverUser?.profileImage && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarData(naverUser.profileImage || '');
                        setAvatarKind(naverUser.profileImage ? (naverUser.provider || 'naver') : 'none');
                      }}
                      className={`px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                        naverUser.provider === 'kakao'
                          ? 'bg-[#fee500]/15 hover:bg-[#fee500]/25 border-[#fee500]/50 text-[#fde047]'
                          : naverUser.provider === 'discord'
                            ? 'bg-[#5865F2]/15 hover:bg-[#5865F2]/25 border-[#5865F2]/50 text-[#a5b4fc]'
                            : 'bg-[#03C75A]/15 hover:bg-[#03C75A]/25 border-[#03C75A]/45 text-[#86efac]'
                      }`}
                    >
                      {naverUser.provider === 'kakao' ? '카카오' : naverUser.provider === 'discord' ? '디스코드' : '네이버'} 프사 사용
                    </button>
                  )}

                  {avatarData && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarData('');
                        setAvatarKind('none');
                      }}
                      className="flex items-center gap-1 px-2.5 py-2 rounded-lg bg-[#2a1920] hover:bg-[#3b212b] text-xs text-[#fca5a5] cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>사진 제거</span>
                    </button>
                  )}
                </div>
                {uploadError && <p className="text-[11px] text-[#fca5a5]">{uploadError}</p>}
              </div>
            </div>

            {/* Nickname */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#e2e8f0]">
                닉네임 (최대 20자)
              </label>
              <input
                type="text"
                value={nickname}
                maxLength={20}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="모험가 이름을 입력하세요"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0d121a] border border-white/14 text-sm text-[#f8f5ee] focus:outline-none focus:border-[#e6b43c]"
              />
              <p className="text-[11px] text-[#64748b]">
                월드 생성 시 기본 닉네임과 멀티플레이 표시 이름으로 사용됩니다.
              </p>
            </div>

            {/* Inquiry Actions Directly Below Nickname */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {isInquiryAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenInquiry('inbox');
                  }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#12332e] hover:bg-[#19443e] border border-[#38f2c8]/50 text-xs font-bold text-[#5df7d4] cursor-pointer transition-colors"
                >
                  <Inbox className="w-4 h-4" />
                  <span>문의 확인</span>
                  {unreadInquiryCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-[#ef4444] text-white text-[10px] font-extrabold leading-none">
                      {unreadInquiryCount}
                    </span>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenInquiry('compose');
                }}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#16202d] hover:bg-[#1e2c3e] border border-white/12 text-xs font-semibold text-[#cbd5e1] cursor-pointer transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-[#facc15]" />
                <span>개발자 1:1 문의 (monejo@naver.com)</span>
              </button>
            </div>

            {/* Save */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              {savedNotice && (
                <span className="flex items-center gap-1 text-xs font-semibold text-[#5df7d4] mr-auto">
                  <Check className="w-4 h-4" />
                  프로필이 저장되었습니다
                </span>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-[#1d2735] hover:bg-[#273549] text-xs font-semibold text-[#cbd5e1] cursor-pointer transition-colors"
              >
                취소
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#e6b43c] hover:bg-[#f1c450] text-[#17120a] text-xs font-bold cursor-pointer transition-colors"
              >
                저장하기
              </button>
            </div>
          </form>
        ) : (
          /* ==================== GAME STATISTICS TAB (Minecraft-Style Categories) ==================== */
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {/* Summary Highlight Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="p-3 rounded-xl bg-[#141c27] border border-white/10">
                <div className="text-[10px] text-[#94a3b8]">총 플레이 시간</div>
                <div className="text-sm font-bold text-[#f8f5ee] mt-0.5 tabular-nums">
                  {formatDurationKr(stats.playTimeSec)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#141c27] border border-white/10">
                <div className="text-[10px] text-[#94a3b8]">블록 · 자원 채굴</div>
                <div className="text-sm font-bold text-[#fde047] mt-0.5 tabular-nums">
                  {Math.round(stats.blocksMinedTotal).toLocaleString('ko-KR')}회
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#141c27] border border-white/10">
                <div className="text-[10px] text-[#94a3b8]">총 이동 거리</div>
                <div className="text-sm font-bold text-[#7dd3fc] mt-0.5 tabular-nums">
                  {formatDistanceKr(totalDistanceM)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#141c27] border border-white/10">
                <div className="text-[10px] text-[#94a3b8]">처치한 적 합계</div>
                <div className="text-sm font-bold text-[#fca5a5] mt-0.5 tabular-nums">
                  {Math.round(
                    stats.monstersDefeated + stats.spiritsDefeated + stats.bossesDefeated,
                  ).toLocaleString('ko-KR')}
                  마리
                </div>
              </div>
            </div>

            {/* Category Sub-Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: '전체 보기' },
                  { id: 'movement', label: '일반 · 이동' },
                  { id: 'mining', label: '채집 · 건축' },
                  { id: 'combat', label: '전투 · 탐험' },
                  { id: 'crafting', label: '제작 · 농사 · 요리' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setStatsCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    statsCategory === cat.id
                      ? 'bg-[#38f2c8] text-[#091817]'
                      : 'bg-[#17202e] text-[#cbd5e1] hover:bg-[#1f2c3d]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Categorized Minecraft-Style Metric Lists */}
            <div className="space-y-3">
              {visibleSections.map((sec) => (
                <div
                  key={sec.id}
                  className="p-3.5 rounded-xl bg-[#141c27] border border-white/10 space-y-2.5"
                >
                  <div className="flex items-center gap-2 border-b border-white/8 pb-2">
                    {sec.icon}
                    <h3 className={`text-xs font-bold ${sec.accent}`}>{sec.title}</h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {sec.items.map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0d131c] border border-white/6"
                      >
                        <span className="text-xs text-[#cbd5e1]">{item.label}</span>
                        <span className="text-xs font-bold text-[#f8f5ee] tabular-nums">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-1 text-[11px] text-[#64748b]">
              <span className="flex items-center gap-1">
                <Activity className="w-3.5 h-3.5 text-[#38f2c8]" />
                플레이 중 실시간으로 자동 기록됩니다.
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-lg bg-[#e6b43c] hover:bg-[#f1c450] text-[#17120a] text-xs font-bold cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
