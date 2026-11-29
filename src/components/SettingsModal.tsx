import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Compass,
  Cpu,
  Database,
  Download,
  Gamepad2,
  Gauge,
  Globe,
  LayoutGrid,
  Link2,
  LogOut,
  Mail,
  Map as MapIcon,
  MessageCircle,
  Music,
  RotateCcw,
  Save,
  ShieldAlert,
  Sliders,
  Trash2,
  Upload,
  Users,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import {
  GameSettings,
  OptimizationPreset,
  ParticleDensityLevel,
  ShadowQuality,
  ViewDistanceLevel,
  detectCompactMobile,
  getPresetSettings,
} from '../game/userConfig';
import { CameraPerspectiveMode, SaveMetaSummary } from '../game/types';
import { LANGUAGE_OPTIONS, useI18n } from '../i18n';

export type SettingsTab = 'ingame' | 'performance' | 'audio' | 'controls' | 'data';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  muted: boolean;
  bgmEnabled: boolean;
  onToggleMute: () => void;
  onToggleBgm: () => void;
  mobileTouchEnabled: boolean;
  onToggleMobileTouch: () => void;
  autoEquipTool?: boolean;
  onToggleAutoEquip?: () => void;
  isInGame: boolean;
  isOnline?: boolean;
  multiplayerInfo?: {
    roomId: string;
    onlineCount: number;
    connected: boolean;
  };
  onOpenMultiplayer?: () => void;
  onOpenArchiTalk?: () => void;
  onOpenAdminDashboard?: () => void;
  onGetShareUrl?: () => string;
  cameraMode?: CameraPerspectiveMode;
  onCycleCameraMode?: () => void;
  minimapOpen?: boolean;
  onToggleMinimap?: () => void;
  canExpandWorld?: boolean;
  onOpenWorldExpand?: () => void;
  saveSummary: SaveMetaSummary | null;
  onSaveGame?: () => void;
  onExportSave?: () => string;
  onImportSave?: (raw: string) => boolean;
  onResetSave?: () => void;
  onReturnToTitle?: () => void;
  onOpenInquiry?: () => void;
  currentFps?: number;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  settings,
  onUpdateSettings,
  muted,
  bgmEnabled,
  onToggleMute,
  onToggleBgm,
  mobileTouchEnabled,
  onToggleMobileTouch,
  autoEquipTool,
  onToggleAutoEquip,
  isInGame,
  isOnline = true,
  multiplayerInfo,
  onOpenMultiplayer,
  onOpenArchiTalk,
  onOpenAdminDashboard,
  onGetShareUrl,
  cameraMode = 'third_back',
  onCycleCameraMode,
  minimapOpen = true,
  onToggleMinimap,
  canExpandWorld = false,
  onOpenWorldExpand,
  saveSummary,
  onSaveGame,
  onExportSave,
  onImportSave,
  onResetSave,
  onReturnToTitle,
  onOpenInquiry,
  currentFps,
}) => {
  const { lang, setLang, locale, tx } = useI18n();
  const [tab, setTab] = useState<SettingsTab>('ingame');
  const [confirmReset, setConfirmReset] = useState(false);
  const [dataNotice, setDataNotice] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const cameraModeLabel =
    cameraMode === 'first'
      ? tx('1인칭 시점', 'First-Person View', '1人称視点')
      : cameraMode === 'third_front'
        ? tx('3인칭 전면 시점', 'Third-Person Front', '3人称前面視点')
        : tx('3인칭 후면 시점', 'Third-Person Back', '3人称背面視点');

  const handleCopyLink = () => {
    if (!onGetShareUrl) return;
    const shareUrl = onGetShareUrl();
    const markCopied = () => {
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2200);
    };
    const fallbackCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        markCopied();
      } catch {
        // ignore clipboard restrictions
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(markCopied).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  };

  const patch = (partial: Partial<GameSettings>) => {
    if (partial.language) {
      setLang(partial.language);
    }
    onUpdateSettings({ ...settings, ...partial });
  };

  const applyPreset = (preset: OptimizationPreset) => {
    const base = getPresetSettings(preset, detectCompactMobile());
    onUpdateSettings({
      ...base,
      cameraSensitivity: settings.cameraSensitivity,
      masterVolume: settings.masterVolume,
      bgmVolume: settings.bgmVolume,
      sfxVolume: settings.sfxVolume,
      showFps: settings.showFps,
      mobileUiScale: settings.mobileUiScale,
      uiScale: settings.uiScale,
      language: settings.language ?? lang,
    });
  };

  const handleExport = () => {
    if (!onExportSave) return;
    const raw = onExportSave();
    const blob = new Blob([raw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `archepaw-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setDataNotice(
      tx(
        '월드 백업 파일(.json)을 다운로드했습니다.',
        'Downloaded world backup file (.json).',
        'ワールドバックアップ(.json)をダウンロードしました。',
      ),
    );
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImportSave) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportSave(String(reader.result || ''));
      setDataNotice(
        ok
          ? tx(
              '백업 데이터를 성공적으로 복원했습니다.',
              'Successfully restored backup data.',
              'バックアップデータを復元しました。',
            )
          : tx(
              '유효하지 않은 백업 파일입니다.',
              'Invalid backup file.',
              '無効なバックアップファイルです。',
            ),
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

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
        className="w-[min(94vw,680px)] max-h-[88dvh] flex flex-col rounded-2xl title-glass-card border border-[#facc15]/35 shadow-[0_20px_60px_rgba(0,0,0,0.85)] overflow-hidden animate-ui-panel gpu-layer"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#facc15]/20 bg-gradient-to-r from-[#172232]/90 via-[#101724]/95 to-[#172232]/90">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sliders className="w-5 h-5 text-[#facc15] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#f8f5ee] leading-tight truncate">
                {tx('환경 설정 · 최적화', 'Settings & Optimization', '設定・最適化')}
              </h2>
              <p className="text-[11px] text-[#94a3b8] truncate">
                {tx(
                  '언어, 그래픽·성능 최적화, 사운드, 조작 및 저장 데이터를 조정합니다',
                  'Customize language, graphics performance, audio, controls, and save data',
                  '言語・グラフィック性能・サウンド・操作・セーブデータを調整します',
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {typeof currentFps === 'number' && (
              <span className="px-2 py-0.5 rounded bg-[#182230] border border-white/10 text-[11px] font-mono-num text-[#7dd3fc]">
                {currentFps} FPS
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={tx('설정 닫기', 'Close settings', '設定を閉じる')}
              className="w-8 h-8 rounded-lg bg-[#1c2635] hover:bg-[#273448] text-[#cbd5e1] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-5 gap-1 px-2.5 sm:px-3 py-2 bg-[#0d121a] border-b border-white/8">
          {(
            [
              { id: 'ingame', label: tx('인게임', 'General', '一般'), icon: LayoutGrid },
              { id: 'performance', label: tx('최적화', 'Graphics', '最適化'), icon: Gauge },
              { id: 'audio', label: tx('오디오', 'Audio', 'オーディオ'), icon: Music },
              { id: 'controls', label: tx('조작', 'Controls', '操作'), icon: Gamepad2 },
              { id: 'data', label: tx('데이터', 'Data', 'データ'), icon: Database },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-center gap-1 py-2 px-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap overflow-hidden ${
                  active
                    ? 'bg-[#e6b43c] text-[#17120a]'
                    : 'bg-[#151d28] hover:bg-[#1e2938] text-[#b8c4d4]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {tab === 'ingame' && (
            <div className="space-y-3">
              {/* Language Selector */}
              <div className="p-3.5 rounded-xl bg-[#141c27] border border-[#e6b43c]/30 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#facc15] shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-[#f8f5ee]">
                        {tx('언어 설정 (Language / 言語)', 'Language (언어 / 言語)', '言語設定 (Language / 언어)')}
                      </div>
                      <div className="text-[11px] text-[#94a3b8]">
                        {tx(
                          '버튼, 메뉴, 아이템, 스킬, 퀘스트, 아키톡 전체에 즉시 적용됩니다',
                          'Applies instantly to every button, menu, item, skill, quest, and ArchiTalk',
                          'ボタン・メニュー・アイテム・スキル・クエスト・アキトーク全体に即時反映されます',
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {LANGUAGE_OPTIONS.map((opt) => {
                    const active = (settings.language ?? lang) === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => patch({ language: opt.id })}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#e6b43c] border-[#fde047] text-[#17120a] shadow'
                            : 'bg-[#1a2433] hover:bg-[#233145] border-white/10 text-[#cbd5e1]'
                        }`}
                      >
                        <span className="text-[10px] font-mono-num opacity-75">{opt.shortLabel}</span>
                        <span>{opt.nativeLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Multiplayer & Invite Link */}
              <div className="p-3.5 rounded-xl bg-[#141c27] border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isOnline ? (
                      <Users className="w-4 h-4 text-[#38bdf8]" />
                    ) : (
                      <WifiOff className="w-4 h-4 text-amber-300" />
                    )}
                    <div>
                      <div className="text-xs font-bold text-[#f8f5ee]">
                        {tx('멀티플레이 · 서버 연결', 'Multiplayer & Server', 'マルチプレイ・サーバー接続')}
                      </div>
                      <div className="text-[11px] text-[#94a3b8]">
                        {!isOnline
                          ? tx(
                              '오프라인 모드 — 저장된 서버·플레이 기록 조회 가능',
                              'Offline mode — view saved servers & play history',
                              'オフラインモード — 保存済みサーバー・プレイ履歴を確認可能',
                            )
                          : multiplayerInfo
                            ? tx(
                                `현재 방: ${multiplayerInfo.roomId} · 접속 ${multiplayerInfo.onlineCount}명`,
                                `Current Room: ${multiplayerInfo.roomId} · ${multiplayerInfo.onlineCount} online`,
                                `現在の部屋: ${multiplayerInfo.roomId} · ${multiplayerInfo.onlineCount}人接続中`,
                              )
                            : tx(
                                '멀티플레이 서버 목록 및 직접 연결',
                                'Multiplayer server list & direct join',
                                'マルチプレイサーバー一覧＆直接接続',
                              )}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {onOpenMultiplayer && (
                    <button
                      type="button"
                      onClick={onOpenMultiplayer}
                      className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#1a2b3c] hover:bg-[#233a50] border border-[#38bdf8]/40 text-xs font-semibold text-[#bae6fd] cursor-pointer whitespace-nowrap"
                    >
                      <Users className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {tx('멀티플레이 방 관리', 'Multiplayer Rooms', 'マルチ部屋管理')}
                      </span>
                    </button>
                  )}
                  {onOpenArchiTalk && (
                    <button
                      type="button"
                      onClick={onOpenArchiTalk}
                      className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#1b2b4a] hover:bg-[#243b66] border border-[#60a5fa]/45 text-xs font-semibold text-[#bfdbfe] cursor-pointer whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {tx('아키톡 메신저', 'ArchiTalk Chat', 'アキトーク')}
                      </span>
                    </button>
                  )}
                  {onOpenAdminDashboard && (
                    <button
                      type="button"
                      onClick={onOpenAdminDashboard}
                      className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#2b1616] hover:bg-[#3d1e1e] border border-[#ef4444]/40 text-xs font-semibold text-[#fca5a5] cursor-pointer whitespace-nowrap"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {tx('보안 관리자 대시보드', 'Security Admin', 'セキュリティ管理')}
                      </span>
                    </button>
                  )}
                  {isInGame && isOnline && onGetShareUrl && (
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        linkCopied
                          ? 'bg-[#15352d] border-[#38f2c8] text-[#5df7d4]'
                          : 'bg-[#1f2633] hover:bg-[#2a3345] border-[#e6b43c]/40 text-[#fde68a]'
                      }`}
                    >
                      {linkCopied ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Link2 className="w-3.5 h-3.5 shrink-0" />}
                      <span className="truncate">
                        {linkCopied
                          ? tx('접속 링크 복사됨!', 'Invite Link Copied!', '招待リンクをコピーしました！')
                          : tx('월드 접속 링크 복사', 'Copy World Invite Link', 'ワールド招待リンクをコピー')}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Camera Perspective & Minimap & Touch */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {onCycleCameraMode && (
                  <button
                    type="button"
                    disabled={!isInGame}
                    onClick={onCycleCameraMode}
                    className={`flex items-center justify-between px-3.5 py-3 rounded-xl border text-left transition-colors ${
                      isInGame
                        ? 'bg-[#141c27] hover:bg-[#1c2838] border-white/10 cursor-pointer'
                        : 'bg-[#12171e] border-white/6 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Camera className="w-4 h-4 text-[#7dd3fc] shrink-0" />
                      <div>
                        <div className="text-xs font-semibold text-[#f8f5ee]">
                          {tx('시점 전환 (F5)', 'Camera View (F5)', '視点切替 (F5)')}
                        </div>
                        <div className="text-[11px] text-[#94a3b8]">{cameraModeLabel}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-[#7dd3fc] shrink-0">
                      {tx('전환', 'Switch', '切替')}
                    </span>
                  </button>
                )}

                {onToggleMinimap && (
                  <button
                    type="button"
                    onClick={onToggleMinimap}
                    className={`flex items-center justify-between px-3.5 py-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      minimapOpen
                        ? 'bg-[#152834] border-[#62e5ff]/45'
                        : 'bg-[#141c27] hover:bg-[#1c2633] border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <MapIcon className="w-4 h-4 text-[#62e5ff] shrink-0" />
                      <div>
                        <div className="text-xs font-semibold text-[#f8f5ee]">
                          {tx('미니맵 레이더', 'Minimap Radar', 'ミニマップレーダー')}
                        </div>
                        <div className="text-[11px] text-[#94a3b8]">
                          {tx('우측 상단 미니맵 표시', 'Show top-right minimap', '右上にミニマップを表示')}
                        </div>
                      </div>
                    </div>
                    <span className={`text-xs font-bold shrink-0 ${minimapOpen ? 'text-[#7dd3fc]' : 'text-[#64748b]'}`}>
                      {minimapOpen ? 'ON' : 'OFF'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onToggleMobileTouch}
                  className={`flex items-center justify-between px-3.5 py-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    mobileTouchEnabled
                      ? 'bg-[#142c2a] border-[#38f2c8]/45'
                      : 'bg-[#141c27] hover:bg-[#1c2633] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Gamepad2 className="w-4 h-4 text-[#38f2c8] shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-[#f8f5ee]">
                        {tx('터치 조작 패드', 'Touch Controls Pad', 'タッチ操作パッド')}
                      </div>
                      <div className="text-[11px] text-[#94a3b8]">
                        {tx('모바일 조이스틱·버튼', 'Virtual joystick & buttons', '仮想ジョイスティック・ボタン')}
                      </div>
                    </div>
                  </div>
                  <span className={`text-xs font-bold shrink-0 ${mobileTouchEnabled ? 'text-[#5df7d4]' : 'text-[#64748b]'}`}>
                    {mobileTouchEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`flex items-center justify-between px-3.5 py-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    muted
                      ? 'bg-[#2a181d] border-[#f87171]/45'
                      : 'bg-[#142826] border-[#38f2c8]/35'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {muted ? (
                      <VolumeX className="w-4 h-4 text-[#fca5a5] shrink-0" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-[#5df7d4] shrink-0" />
                    )}
                    <div>
                      <div className="text-xs font-semibold text-[#f8f5ee]">
                        {tx('전체 사운드', 'Master Audio', '全体サウンド')}
                      </div>
                      <div className="text-[11px] text-[#94a3b8]">
                        {tx('효과음 및 환경음', 'SFX & ambient audio', '効果音・環境音')}
                      </div>
                    </div>
                  </div>
                  <span className={`text-xs font-bold shrink-0 ${muted ? 'text-[#fca5a5]' : 'text-[#5df7d4]'}`}>
                    {muted ? tx('음소거', 'Muted', 'ミュート') : tx('켜짐', 'ON', 'ON')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleBgm}
                  className={`flex items-center justify-between px-3.5 py-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    bgmEnabled && !muted
                      ? 'bg-[#162838] border-[#62e5ff]/45'
                      : 'bg-[#141c27] hover:bg-[#1c2633] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Music className="w-4 h-4 text-[#7dd3fc] shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-[#f8f5ee]">
                        {tx('배경음악 (BGM)', 'Background Music (BGM)', 'BGM')}
                      </div>
                      <div className="text-[11px] text-[#94a3b8]">
                        {tx('시간대별 낮·밤 테마', 'Adaptive day/night themes', '時間帯別 昼・夜テーマ')}
                      </div>
                    </div>
                  </div>
                  <span className={`text-xs font-bold shrink-0 ${bgmEnabled ? 'text-[#7dd3fc]' : 'text-[#64748b]'}`}>
                    {bgmEnabled ? tx('켜짐', 'ON', 'ON') : tx('꺼짐', 'OFF', 'OFF')}
                  </span>
                </button>

                {isInGame && onSaveGame && (
                  <button
                    type="button"
                    onClick={() => {
                      onSaveGame();
                      setDataNotice(tx('월드를 저장했습니다.', 'World saved.', 'ワールドを保存しました。'));
                    }}
                    className="flex items-center justify-between px-3.5 py-3 rounded-xl border bg-[#152d28] hover:bg-[#1c3b34] border-[#38f2c8]/40 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Save className="w-4 h-4 text-[#5df7d4] shrink-0" />
                      <div>
                        <div className="text-xs font-semibold text-[#f8f5ee]">
                          {tx('월드 저장 (Ctrl+S)', 'Save World (Ctrl+S)', 'ワールド保存 (Ctrl+S)')}
                        </div>
                        <div className="text-[11px] text-[#94a3b8]">
                          {saveSummary
                            ? new Date(saveSummary.savedAt).toLocaleTimeString(locale)
                            : tx('로컬 즉시 저장', 'Instant local save', 'ローカル即時保存')}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#5df7d4] shrink-0">
                      {tx('저장', 'Save', '保存')}
                    </span>
                  </button>
                )}
              </div>

              {/* UI Scale Slider (70% - 130%) */}
              <div className="p-3.5 rounded-xl bg-[#141c27] border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-[#f8f5ee]">
                      {tx('인게임 UI 크기 조절', 'In-Game HUD Scale', 'インゲームUIサイズ')}
                    </div>
                    <div className="text-[11px] text-[#94a3b8]">
                      {tx(
                        '상태바 · 미니맵 · 단축바 · 터치 패드 크기를 줄이거나 키웁니다',
                        'Scale status bars, minimap, hotbar, and touch buttons',
                        'ステータス・ミニマップ・ショートカット・タッチUIの倍率を調整します',
                      )}
                    </div>
                  </div>
                  <span className="font-mono-num font-bold text-[#fde68a] tabular-nums shrink-0">
                    {Math.round((settings.uiScale ?? 1) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.3}
                  step={0.02}
                  value={settings.uiScale ?? 1}
                  onChange={(e) => patch({ uiScale: parseFloat(e.target.value) })}
                  aria-label={tx('인게임 UI 크기', 'In-game UI scale', 'インゲームUIサイズ')}
                  className="w-full accent-[#e6b43c] cursor-pointer"
                />
                <div className="flex items-center justify-between gap-1.5 pt-0.5">
                  {[0.75, 0.85, 1.0, 1.15, 1.3].map((presetVal) => {
                    const active = Math.abs((settings.uiScale ?? 1) - presetVal) < 0.015;
                    return (
                      <button
                        key={presetVal}
                        type="button"
                        onClick={() => patch({ uiScale: presetVal })}
                        className={`flex-1 py-1 rounded-md text-[11px] font-mono-num font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#e6b43c] text-[#17120a]'
                            : 'bg-[#1c2635] hover:bg-[#263447] text-[#cbd5e1]'
                        }`}
                      >
                        {Math.round(presetVal * 100)}%
                      </button>
                    );
                  })}
                </div>
              </div>

              {isInGame && canExpandWorld && onOpenWorldExpand && (
                <button
                  type="button"
                  onClick={onOpenWorldExpand}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#1a3444] hover:bg-[#224459] border border-[#62e5ff]/55 text-xs font-bold text-[#c8f5ff] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-[#62e5ff]" />
                    <span>
                      {tx(
                        '월드 확장 가능 · 새 지역 개방하기',
                        'World Expansion Ready · Unlock New Biome',
                        'ワールド拡張可能 · 新エリアを開放',
                      )}
                    </span>
                  </span>
                  <span>{tx('열기 →', 'Open →', '開く →')}</span>
                </button>
              )}
            </div>
          )}

          {tab === 'performance' && (
            <>
              {/* Quick Optimization Presets */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#e2e8f0] flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-[#38f2c8]" />
                    {tx('원클릭 최적화 프리셋', 'One-Click Optimization Presets', 'ワンクリック最適化プリセット')}
                  </span>
                  <span className="text-[11px] text-[#94a3b8]">
                    {tx('렉이 심하면 초경량 추천', 'Choose Ultra Low if lagging', '重い場合は超軽量を推奨')}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      {
                        id: 'ultra_low',
                        title: tx('초경량 (최대 FPS)', 'Ultra Low (Max FPS)', '超軽量 (最高FPS)'),
                        desc: tx(
                          '그림자·입자 OFF · 해상도 65~75%',
                          'Shadows & particles OFF · 65–75% res',
                          '影・粒子OFF · 解像度65〜75%',
                        ),
                      },
                      {
                        id: 'balanced',
                        title: tx('쾌적 균형 (추천)', 'Balanced (Recommended)', '快適バランス (推奨)'),
                        desc: tx(
                          '적정 시야·가벼운 효과 · 안정 60FPS',
                          'Crisp view · light FX · steady 60 FPS',
                          '標準視界・軽量エフェクト · 安定60FPS',
                        ),
                      },
                      {
                        id: 'high',
                        title: tx('고화질', 'High Quality', '高画質'),
                        desc: tx(
                          '선명한 그림자·풍부한 식생·원거리',
                          'Sharp shadows · dense foliage · far view',
                          '鮮明な影・豊かな植生・遠距離描画',
                        ),
                      },
                    ] as Array<{ id: OptimizationPreset; title: string; desc: string }>
                  ).map((p) => {
                    const active = settings.preset === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => applyPreset(p.id)}
                        className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1c2b3a] border-[#facc15] text-[#fef08a]'
                            : 'bg-[#151d28] hover:bg-[#1b2534] border-white/10 text-[#cbd5e1]'
                        }`}
                      >
                        <div className="text-xs font-bold leading-snug">{p.title}</div>
                        <div className="text-[10px] text-[#94a3b8] mt-0.5 leading-snug">{p.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Resolution Scale */}
              <div className="p-3.5 rounded-xl bg-[#141c27] border border-white/8 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#e2e8f0]">
                    {tx('렌더 해상도 배율 (GPU 부하 감소)', 'Render Resolution Scale', 'レンダー解像度倍率 (GPU負荷軽減)')}
                  </span>
                  <span className="font-mono-num font-bold text-[#7dd3fc]">
                    {Math.round(settings.resolutionScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.55}
                  max={1.5}
                  step={0.05}
                  value={settings.resolutionScale}
                  onChange={(e) => patch({ resolutionScale: parseFloat(e.target.value) })}
                  className="w-full accent-[#e6b43c] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-[#64748b]">
                  <span>{tx('55% (초경량)', '55% (Ultra Low)', '55% (超軽量)')}</span>
                  <span>{tx('100% (표준)', '100% (Native)', '100% (標準)')}</span>
                  <span>{tx('150% (선명)', '150% (Sharp)', '150% (高精細)')}</span>
                </div>
              </div>

              {/* Shadows & View Distance */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#141c27] border border-white/8 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#e2e8f0]">
                      {tx('실시간 그림자', 'Real-time Shadows', 'リアルタイム影')}
                    </span>
                    <button
                      type="button"
                      onClick={() => patch({ shadowsEnabled: !settings.shadowsEnabled })}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                        settings.shadowsEnabled
                          ? 'bg-[#183834] text-[#5df7d4] border border-[#38f2c8]/50'
                          : 'bg-[#222a36] text-[#94a3b8]'
                      }`}
                    >
                      {settings.shadowsEnabled
                        ? tx('켜짐', 'ON', 'ON')
                        : tx('꺼짐 (빠름)', 'OFF (Fast)', 'OFF (高速)')}
                    </button>
                  </div>
                  {settings.shadowsEnabled && (
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'low', label: tx('낮음', 'Low', '低') },
                          { id: 'medium', label: tx('중간', 'Med', '中') },
                          { id: 'high', label: tx('높음', 'High', '高') },
                        ] as Array<{ id: ShadowQuality; label: string }>
                      ).map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => patch({ shadowQuality: q.id })}
                          className={`py-1 rounded text-[11px] font-semibold cursor-pointer ${
                            settings.shadowQuality === q.id
                              ? 'bg-[#e6b43c] text-[#17120a]'
                              : 'bg-[#1e2736] text-[#cbd5e1] hover:bg-[#283447]'
                          }`}
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-[#141c27] border border-white/8 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#e2e8f0]">
                      {tx('시야 · 렌더 거리', 'View & Render Distance', '視界・描画距離')}
                    </span>
                    <span className="text-[10px] text-[#94a3b8]">
                      {tx('원거리 자동 컬링', 'Auto far culling', '遠距離カリング')}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'near', label: tx('근거리', 'Near', '近距離') },
                        { id: 'medium', label: tx('중거리', 'Medium', '中距離') },
                        { id: 'far', label: tx('원거리', 'Far', '遠距離') },
                      ] as Array<{ id: ViewDistanceLevel; label: string }>
                    ).map((vd) => (
                      <button
                        key={vd.id}
                        type="button"
                        onClick={() => patch({ viewDistance: vd.id })}
                        className={`py-1.5 rounded text-[11px] font-semibold cursor-pointer ${
                          settings.viewDistance === vd.id
                            ? 'bg-[#e6b43c] text-[#17120a]'
                            : 'bg-[#1e2736] text-[#cbd5e1] hover:bg-[#283447]'
                        }`}
                      >
                        {vd.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Grass & Particles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#141c27] border border-white/8 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#e2e8f0]">
                      {tx('초원 풀 · 식생 밀도', 'Grass & Foliage Density', '草原・植生密度')}
                    </span>
                    <span className="font-mono-num text-[#86efac]">
                      {Math.round(settings.grassDensity * 100)}%
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {[
                      { v: 0, label: tx('끄기', 'Off', 'OFF') },
                      { v: 0.25, label: tx('낮음', 'Low', '低') },
                      { v: 0.6, label: tx('보통', 'Med', '中') },
                      { v: 1, label: tx('풍부', 'High', '高') },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => patch({ grassDensity: opt.v })}
                        className={`py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          Math.abs(settings.grassDensity - opt.v) < 0.12
                            ? 'bg-[#e6b43c] text-[#17120a]'
                            : 'bg-[#1e2736] text-[#cbd5e1] hover:bg-[#283447]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#141c27] border border-white/8 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#e2e8f0]">
                      {tx('날씨 · 입자 밀도', 'Weather & Particle Density', '天候・パーティクル密度')}
                    </span>
                    <span className="text-[10px] text-[#94a3b8]">
                      {tx('비·눈·낙엽·안개', 'Rain · Snow · Leaves', '雨・雪・落葉・霧')}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'off', label: tx('끄기', 'Off', 'OFF') },
                        { id: 'low', label: tx('낮음', 'Low', '低') },
                        { id: 'medium', label: tx('보통', 'Med', '中') },
                        { id: 'high', label: tx('높음', 'High', '高') },
                      ] as Array<{ id: ParticleDensityLevel; label: string }>
                    ).map((lv) => (
                      <button
                        key={lv.id}
                        type="button"
                        onClick={() => patch({ particlesLevel: lv.id })}
                        className={`py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          settings.particlesLevel === lv.id
                            ? 'bg-[#e6b43c] text-[#17120a]'
                            : 'bg-[#1e2736] text-[#cbd5e1] hover:bg-[#283447]'
                        }`}
                      >
                        {lv.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* FPS Limit & Toggles */}
              <div className="p-3.5 rounded-xl bg-[#141c27] border border-white/8 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#e2e8f0]">
                    {tx('목표 프레임 제한 (발열·렉 방지)', 'Frame Rate Cap (Reduce Heat/Lag)', 'FPS上限 (発熱・ラグ防止)')}
                  </span>
                  <div className="flex items-center gap-1">
                    {([30, 60, 0] as const).map((cap) => (
                      <button
                        key={cap}
                        type="button"
                        onClick={() => patch({ fpsLimit: cap })}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                          settings.fpsLimit === cap
                            ? 'bg-[#e6b43c] text-[#17120a]'
                            : 'bg-[#1e2736] text-[#cbd5e1] hover:bg-[#283447]'
                        }`}
                      >
                        {cap === 0 ? tx('무제한', 'Unlimited', '無制限') : `${cap} FPS`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-white/8">
                  <button
                    type="button"
                    onClick={() => patch({ distanceLod: !settings.distanceLod })}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                      settings.distanceLod
                        ? 'bg-[#152d2a] border-[#38f2c8]/45 text-[#5df7d4]'
                        : 'bg-[#1a222d] border-white/10 text-[#94a3b8]'
                    }`}
                  >
                    <span>{tx('원거리 AI 절전', 'Distant AI Saver', '遠距離AI節電')}</span>
                    <span className="font-bold">{settings.distanceLod ? 'ON' : 'OFF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => patch({ weatherEffects: !settings.weatherEffects })}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                      settings.weatherEffects
                        ? 'bg-[#152d2a] border-[#38f2c8]/45 text-[#5df7d4]'
                        : 'bg-[#1a222d] border-white/10 text-[#94a3b8]'
                    }`}
                  >
                    <span>{tx('바람·날씨 효과', 'Wind & Weather FX', '風・天候効果')}</span>
                    <span className="font-bold">{settings.weatherEffects ? 'ON' : 'OFF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => patch({ showFps: !settings.showFps })}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                      settings.showFps
                        ? 'bg-[#1a2c3c] border-[#62e5ff]/45 text-[#7dd3fc]'
                        : 'bg-[#1a222d] border-white/10 text-[#94a3b8]'
                    }`}
                  >
                    <span>{tx('FPS 표시', 'Show FPS', 'FPS表示')}</span>
                    <span className="font-bold">{settings.showFps ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === 'audio' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                    muted
                      ? 'bg-[#2c191e] border-[#f87171]/45 text-[#fca5a5]'
                      : 'bg-[#142a28] border-[#38f2c8]/40 text-[#5df7d4]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    <span>{tx('전체 사운드', 'Master Audio', '全体サウンド')}</span>
                  </span>
                  <span>{muted ? tx('음소거됨', 'Muted', 'ミュート') : tx('켜짐', 'ON', 'ON')}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleBgm}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                    bgmEnabled && !muted
                      ? 'bg-[#172838] border-[#62e5ff]/45 text-[#7dd3fc]'
                      : 'bg-[#1a222d] border-white/10 text-[#94a3b8]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Music className="w-4 h-4" />
                    <span>{tx('배경음악 (BGM)', 'BGM', 'BGM')}</span>
                  </span>
                  <span>{bgmEnabled ? tx('켜짐', 'ON', 'ON') : tx('꺼짐', 'OFF', 'OFF')}</span>
                </button>
              </div>

              {(
                [
                  { key: 'masterVolume', label: tx('마스터 볼륨', 'Master Volume', 'マスター音量'), value: settings.masterVolume },
                  { key: 'bgmVolume', label: tx('배경음악 (BGM) 크기', 'Music (BGM) Volume', 'BGM音量'), value: settings.bgmVolume },
                  { key: 'sfxVolume', label: tx('효과음 · 환경음 크기', 'SFX & Ambient Volume', '効果音・環境音量'), value: settings.sfxVolume },
                ] as const
              ).map((row) => (
                <div
                  key={row.key}
                  className="p-3.5 rounded-xl bg-[#141c27] border border-white/8 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#e2e8f0]">{row.label}</span>
                    <span className="font-mono-num font-bold text-[#fde68a]">
                      {Math.round(row.value * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={row.value}
                    onChange={(e) => patch({ [row.key]: parseFloat(e.target.value) })}
                    className="w-full accent-[#e6b43c] cursor-pointer"
                  />
                </div>
              ))}
            </div>
          )}

          {tab === 'controls' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#141c27] border border-white/8 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#e2e8f0]">
                    {tx('카메라 회전 감도', 'Camera Rotation Sensitivity', 'カメラ回転感度')}
                  </span>
                  <span className="font-mono-num font-bold text-[#7dd3fc]">
                    {settings.cameraSensitivity.toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.05}
                  value={settings.cameraSensitivity}
                  onChange={(e) => patch({ cameraSensitivity: parseFloat(e.target.value) })}
                  className="w-full accent-[#e6b43c] cursor-pointer"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#141c27] border border-white/8 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#e2e8f0]">
                    {tx('모바일 터치 조작 패드', 'Mobile Touch Pad', 'モバイルタッチパッド')}
                  </div>
                  <div className="text-[11px] text-[#94a3b8]">
                    {tx(
                      '가상 조이스틱과 우측 스킬·액션 버튼을 표시합니다',
                      'Shows virtual joystick and right-side skill/action buttons',
                      '仮想ジョイスティックと右側のスキル・アクションボタンを表示します',
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleMobileTouch}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                    mobileTouchEnabled
                      ? 'bg-[#173634] border border-[#38f2c8]/50 text-[#5df7d4]'
                      : 'bg-[#1e2736] text-[#94a3b8]'
                  }`}
                >
                  {mobileTouchEnabled ? tx('켜짐', 'ON', 'ON') : tx('꺼짐', 'OFF', 'OFF')}
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-[#141c27] border border-white/8 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#e2e8f0]">
                    {tx('모바일 HUD 크기 · 여백 최적화', 'Mobile HUD Scale & Spacing', 'モバイルHUDサイズ最適化')}
                  </div>
                  <div className="text-[11px] text-[#94a3b8]">
                    {tx(
                      '작은 화면에서 하단 잘림과 버튼 겹침을 방지합니다',
                      'Prevents edge clipping and button overlap on small screens',
                      '小さな画面での下部見切れやボタン重なりを防止します',
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {(
                    [
                      { id: 'compact', label: tx('컴팩트', 'Compact', 'コンパクト') },
                      { id: 'normal', label: tx('표준', 'Standard', '標準') },
                    ] as const
                  ).map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => patch({ mobileUiScale: sz.id })}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        settings.mobileUiScale === sz.id
                          ? 'bg-[#e6b43c] text-[#17120a]'
                          : 'bg-[#1e2736] text-[#cbd5e1]'
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>

              {typeof autoEquipTool === 'boolean' && onToggleAutoEquip && (
                <div className="p-3.5 rounded-xl bg-[#141c27] border border-white/8 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#e2e8f0]">
                      {tx('상황별 최적 도구 자동 장착', 'Auto-Equip Best Tool', '状況別ツール自動装備')}
                    </div>
                    <div className="text-[11px] text-[#94a3b8]">
                      {tx(
                        '나무·바위·몬스터 접근 시 보유한 알맞은 무기로 자동 전환합니다',
                        'Automatically switches to your best axe, pickaxe, or weapon on approach',
                        '木・岩・モンスター接近時に所持している最適な道具・武器へ自動切替します',
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleAutoEquip}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                      autoEquipTool
                        ? 'bg-[#1a3342] border border-[#62e5ff]/50 text-[#7dd3fc]'
                        : 'bg-[#1e2736] text-[#94a3b8]'
                    }`}
                  >
                    {autoEquipTool ? tx('켜짐', 'ON', 'ON') : tx('꺼짐', 'OFF', 'OFF')}
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'data' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#141c27] border border-white/8 space-y-1.5">
                <div className="text-xs font-semibold text-[#e2e8f0]">
                  {tx('로컬 월드 저장 상태 (오프라인 지원)', 'Local World Save Status (Offline Ready)', 'ローカルセーブ状況 (オフライン対応)')}
                </div>
                {saveSummary ? (
                  <p className="text-xs text-[#94a3b8]">
                    {tx(
                      `Lv.${saveSummary.level} · Tier ${saveSummary.worldTier} · 건축 타일 ${saveSummary.housingCount}개 · 최근 저장 ${new Date(saveSummary.savedAt).toLocaleString(locale)}`,
                      `Lv.${saveSummary.level} · Tier ${saveSummary.worldTier} · ${saveSummary.housingCount} tiles · Saved ${new Date(saveSummary.savedAt).toLocaleString(locale)}`,
                      `Lv.${saveSummary.level} · Tier ${saveSummary.worldTier} · 建築タイル ${saveSummary.housingCount}個 · 最終保存 ${new Date(saveSummary.savedAt).toLocaleString(locale)}`,
                    )}
                  </p>
                ) : (
                  <p className="text-xs text-[#64748b]">
                    {tx('저장된 월드 기록이 아직 없습니다.', 'No saved world data yet.', '保存されたワールド記録はまだありません。')}
                  </p>
                )}
              </div>

              {dataNotice && (
                <div className="px-3 py-2 rounded-lg bg-[#152d2a] border border-[#38f2c8]/40 text-xs text-[#5df7d4]">
                  {dataNotice}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {isInGame && onSaveGame && (
                  <button
                    type="button"
                    onClick={() => {
                      onSaveGame();
                      setDataNotice(
                        tx(
                          '현재 월드와 하우징 상태를 로컬에 저장했습니다.',
                          'Saved current world & housing state locally.',
                          '現在のワールドとハウジング状態をローカル保存しました。',
                        ),
                      );
                    }}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#183834] hover:bg-[#1f4944] border border-[#38f2c8]/45 text-xs font-bold text-[#5df7d4] cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{tx('지금 월드 저장하기', 'Save World Now', '今すぐワールド保存')}</span>
                  </button>
                )}

                {onExportSave && (
                  <button
                    type="button"
                    onClick={handleExport}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#1a2433] hover:bg-[#233145] border border-white/12 text-xs font-semibold text-[#e2e8f0] cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-[#7dd3fc]" />
                    <span>{tx('백업 내보내기 (.json)', 'Export Backup (.json)', 'バックアップ出力 (.json)')}</span>
                  </button>
                )}

                {onImportSave && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={handleImport}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#1a2433] hover:bg-[#233145] border border-white/12 text-xs font-semibold text-[#e2e8f0] cursor-pointer"
                    >
                      <Upload className="w-4 h-4 text-[#fde68a]" />
                      <span>{tx('백업 불러오기 (.json)', 'Import Backup (.json)', 'バックアップ読込 (.json)')}</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => applyPreset(detectCompactMobile() ? 'ultra_low' : 'balanced')}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#1a2433] hover:bg-[#233145] border border-white/12 text-xs font-semibold text-[#cbd5e1] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{tx('설정 기본값 복원', 'Restore Default Settings', '設定を初期化')}</span>
                </button>
              </div>

              {onResetSave && (
                <div className="pt-2 border-t border-white/10">
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2a171c] hover:bg-[#3a1f26] border border-[#f87171]/35 text-xs font-semibold text-[#fca5a5] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{tx('저장된 월드 초기화', 'Reset Saved World', '保存ワールド初期化')}</span>
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#2a171c] border border-[#f87171]/45">
                      <span className="text-xs text-[#fecaca]">
                        {tx(
                          '정말 저장된 월드 데이터를 모두 초기화할까요?',
                          'Reset all saved world data permanently?',
                          '保存されたワールドデータを本当にすべて初期化しますか？',
                        )}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onResetSave();
                            setConfirmReset(false);
                            setDataNotice(
                              tx('월드 데이터를 초기화했습니다.', 'World data has been reset.', 'ワールドデータを初期化しました。'),
                            );
                          }}
                          className="px-3 py-1 rounded bg-[#ef4444] text-white text-xs font-bold cursor-pointer"
                        >
                          {tx('초기화 확인', 'Confirm Reset', '初期化確認')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="px-3 py-1 rounded bg-[#1f2937] text-[#cbd5e1] text-xs cursor-pointer"
                        >
                          {tx('취소', 'Cancel', 'キャンセル')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-white/10 bg-[#0d121a] flex items-center justify-between gap-2">
          {isInGame && onReturnToTitle ? (
            <button
              type="button"
              onClick={onReturnToTitle}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2a1d24] hover:bg-[#3b2630] border border-[#f87171]/40 text-[#fecaca] text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 text-[#f87171]" />
              <span>{tx('메인 메뉴로 나가기', 'Return to Title', 'タイトルへ戻る')}</span>
            </button>
          ) : (
            <span className="text-[11px] text-[#64748b] truncate">
              {tx('모든 설정은 즉시 적용 및 자동 저장됩니다', 'All changes apply & save automatically', 'すべての設定は即時反映・自動保存されます')}
            </span>
          )}
          <div className="flex items-center gap-2 shrink-0">
            {onOpenInquiry && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenInquiry();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16202d] hover:bg-[#1e2c3e] border border-white/12 text-[#cbd5e1] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5 text-[#facc15]" />
                <span>{tx('1:1 문의', 'Support', '1:1お問い合わせ')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-[#e6b43c] hover:bg-[#f0c451] text-[#17120a] text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              {tx('확인', 'Done', '確認')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
