import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronUp,
  Gamepad2,
  GripHorizontal,
  LogIn,
  Maximize2,
  MessageCircle,
  Minimize2,
  Minus,
  Moon,
  Phone,
  PhoneCall,
  PhoneMissed,
  Search,
  Send,
  Sun,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  ArchiTalkCallRecord,
  ArchiTalkConversation,
  ArchiTalkIncomingFriendRequest,
  ArchiTalkMe,
  ArchiTalkMessage,
  ArchiTalkTheme,
  ArchiTalkWindowMode,
  FloatingBoxRect,
  VoiceConnectionPhase,
} from '../../architalk/types';
import { tx } from '../../i18n';

interface ArchiTalkWorkspaceProps {
  isAuthenticated: boolean;
  isOnline: boolean;
  theme: ArchiTalkTheme;
  onChangeTheme: (next: ArchiTalkTheme) => void;
  windowMode: ArchiTalkWindowMode;
  onChangeWindowMode: (mode: ArchiTalkWindowMode) => void;
  rect: FloatingBoxRect;
  onChangeRect: (next: FloatingBoxRect) => void;
  me: ArchiTalkMe | null;
  livekitConfigured: boolean;
  wsConnected: boolean;
  conversations: ArchiTalkConversation[];
  incomingFriendRequests?: ArchiTalkIncomingFriendRequest[];
  activeFriendKey: string | null;
  onSelectFriend: (friendKey: string) => void;
  messagesByFriend: Record<string, ArchiTalkMessage[]>;
  hasMoreByFriend: Record<string, boolean>;
  loadingMessagesKey: string | null;
  typingByFriend: Record<string, boolean>;
  totalUnreadCount: number;
  activeCall: ArchiTalkCallRecord | null;
  voicePhase: VoiceConnectionPhase;
  callElapsedSec: number;
  onSendMessage: (friendKey: string, body: string) => Promise<boolean>;
  onSendTyping: (friendKey: string, isTyping: boolean) => void;
  onLoadOlderMessages: (friendKey: string) => void;
  onStartCall: (friendKey: string) => void;
  onRespondFriendRequest?: (req: ArchiTalkIncomingFriendRequest, action: 'accept' | 'decline') => void;
  onOpenFriendsManager: () => void;
  onOpenLogin: () => void;
  onJoinFriendWorld?: (roomId: string, label: string) => void;
  onDeleteMessage: (friendKey: string, messageId: string) => void;
}

function formatMsgTime(ts: number): string {
  const d = new Date(ts);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const period = h < 12 ? '오전' : '오후';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${period} ${h12}:${m}`;
}

function formatDateDivider(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
}

function formatShortRelative(ts: number | null): string {
  if (!ts) return '';
  const diffMin = Math.floor((Date.now() - ts) / 60_000);
  if (diffMin < 1) return '방금';
  if (diffMin < 60) return `${diffMin}분`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return formatMsgTime(ts);
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function UserAvatar({
  avatarData,
  name,
  online,
  size = 'md',
}: {
  avatarData: string | null;
  name: string;
  online?: boolean;
  size?: 'sm' | 'md';
}) {
  const [failed, setFailed] = useState(false);
  const showImg = Boolean(avatarData && avatarData.startsWith('https://') && !failed);
  const initial = (name || '모').trim().slice(0, 1).toUpperCase();
  const dim = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm';

  return (
    <div className="relative shrink-0">
      <div
        className={`${dim} rounded-2xl overflow-hidden flex items-center justify-center font-bold bg-[#253349] text-[#f8fafc] border border-white/10`}
      >
        {showImg ? (
          <img
            src={avatarData!}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{initial}</span>
        )}
      </div>
      {typeof online === 'boolean' && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#131b26] ${
            online ? 'bg-[#22c55e]' : 'bg-[#64748b]'
          }`}
        />
      )}
    </div>
  );
}

export const ArchiTalkWorkspace: React.FC<ArchiTalkWorkspaceProps> = ({
  isAuthenticated,
  isOnline,
  theme,
  onChangeTheme,
  windowMode,
  onChangeWindowMode,
  rect,
  onChangeRect,
  me,
  livekitConfigured,
  wsConnected,
  conversations,
  incomingFriendRequests = [],
  activeFriendKey,
  onSelectFriend,
  messagesByFriend,
  hasMoreByFriend,
  loadingMessagesKey,
  typingByFriend,
  totalUnreadCount,
  activeCall,
  voicePhase,
  callElapsedSec,
  onSendMessage,
  onSendTyping,
  onLoadOlderMessages,
  onStartCall,
  onRespondFriendRequest,
  onOpenFriendsManager,
  onOpenLogin,
  onJoinFriendWorld,
  onDeleteMessage,
}) => {
  const [sidebarTab, setSidebarTab] = useState<'friends' | 'recent'>('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [mobileShowChat, setMobileShowChat] = useState(false);

  const msgListRef = useRef<HTMLDivElement | null>(null);
  const prevMsgCountRef = useRef<number>(0);
  const prevFriendRef = useRef<string | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const resizeRef = useRef<{ startX: number; startY: number; origW: number; origH: number } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  const handleTouchStart = (msgId: string, isMineMsg: boolean) => {
    if (!isMineMsg || !activeConversation) return;
    const timer = window.setTimeout(() => {
      if (window.confirm(tx('이 메시지를 삭제하시겠습니까?', 'Delete this message?', 'このメッセージを削除しますか？'))) {
        onDeleteMessage(activeConversation.friendKey, msgId);
      }
    }, 500);
    longPressTimerRef.current = timer;
  };

  const handleTouchEnd = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const isLight = theme === 'light';
  const activeConversation = useMemo(
    () => conversations.find((c) => c.friendKey === activeFriendKey) || null,
    [conversations, activeFriendKey],
  );

  const activeMessages = activeFriendKey ? messagesByFriend[activeFriendKey] || [] : [];
  const hasMore = activeFriendKey ? Boolean(hasMoreByFriend[activeFriendKey]) : false;
  const isLoadingOlder = Boolean(activeFriendKey && loadingMessagesKey === activeFriendKey);
  const peerTyping = Boolean(activeFriendKey && typingByFriend[activeFriendKey]);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let base = [...conversations];
    if (sidebarTab === 'recent') {
      base = base
        .filter((c) => c.lastMessageAt !== null || c.unreadCount > 0)
        .sort((a, b) => (b.lastMessageAt || 0) - (a.lastMessageAt || 0));
    } else {
      base.sort((a, b) => {
        if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
        return a.nickname.localeCompare(b.nickname, 'ko');
      });
    }
    if (!q) return base;
    return base.filter(
      (c) =>
        c.nickname.toLowerCase().includes(q) || c.friendCode.toLowerCase().includes(q),
    );
  }, [conversations, sidebarTab, searchQuery]);

  // Smooth auto-scroll when opening a chat or receiving a new bottom message
  useEffect(() => {
    const el = msgListRef.current;
    if (!el) return;
    const friendChanged = prevFriendRef.current !== activeFriendKey;
    const countGrew = activeMessages.length > prevMsgCountRef.current;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 140;

    if (friendChanged || (countGrew && nearBottom)) {
      requestAnimationFrame(() => {
        if (msgListRef.current) {
          msgListRef.current.scrollTop = msgListRef.current.scrollHeight;
        }
      });
    }
    prevFriendRef.current = activeFriendKey;
    prevMsgCountRef.current = activeMessages.length;
  }, [activeFriendKey, activeMessages.length, peerTyping]);

  useEffect(() => {
    if (activeFriendKey) {
      setMobileShowChat(true);
    }
  }, [activeFriendKey]);

  if (windowMode === 'closed') return null;

  // ==================== MODE 2: MINIMIZED PILL (Game Only, Live Badge & Restore) ====================
  if (windowMode === 'minimized') {
    const mins = Math.floor(callElapsedSec / 60);
    const secs = callElapsedSec % 60;
    const callTimeText = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    return (
      <div
        className="fixed z-[65] flex items-center gap-1.5 pointer-events-auto animate-ui-panel"
        style={{
          bottom: 'max(14px, env(safe-area-inset-bottom, 0px))',
          left: 'max(14px, env(safe-area-inset-left, 0px))',
        }}
      >
        <button
          type="button"
          onClick={() => onChangeWindowMode('split')}
          className={`flex items-center gap-2 pl-3 pr-3.5 py-2 rounded-2xl border shadow-2xl cursor-pointer transition-transform hover:scale-[1.02] ${
            isLight
              ? 'bg-white/95 border-slate-300 text-slate-900'
              : 'bg-[#101826]/95 border-[#38bdf8]/45 text-[#f8fafc]'
          }`}
          title="아키톡 창 다시 열기"
        >
          <span className="relative flex items-center justify-center w-6 h-6 rounded-xl bg-[#facc15] text-[#171209]">
            <MessageCircle className="w-3.5 h-3.5" />
          </span>
          <span className="text-xs font-extrabold whitespace-nowrap">아키톡</span>
          {totalUnreadCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#ef4444] text-white text-[10px] font-bold font-mono-num leading-none">
              {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
            </span>
          )}
          {activeCall && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#22c55e]/20 text-[#22c55e] text-[10px] font-bold font-mono-num">
              <PhoneCall className="w-3 h-3" />
              <span>{voicePhase === 'connected' ? callTimeText : '통화'}</span>
            </span>
          )}
          <ChevronUp className="w-3.5 h-3.5 opacity-60" />
        </button>
      </div>
    );
  }

  // Drag & Resize handlers for split floating mode
  const isSplit = windowMode === 'split';
  const compactSinglePane = isSplit && rect.w < 540;

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSplit || (e.target as HTMLElement).closest('button, input')) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.x,
      origY: rect.y,
    };
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    onChangeRect({
      ...rect,
      x: Math.max(8, Math.min(vw - rect.w - 8, dragRef.current.origX + dx)),
      y: Math.max(8, Math.min(vh - rect.h - 8, dragRef.current.origY + dy)),
    });
  };

  const handleDragEnd = () => {
    dragRef.current = null;
  };

  const handleResizeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSplit) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    resizeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origW: rect.w,
      origH: rect.h,
    };
  };

  const handleResizeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeRef.current) return;
    const dx = e.clientX - resizeRef.current.startX;
    const dy = e.clientY - resizeRef.current.startY;
    const maxW = Math.max(320, window.innerWidth - rect.x - 10);
    const maxH = Math.max(340, window.innerHeight - rect.y - 10);
    onChangeRect({
      ...rect,
      w: Math.max(320, Math.min(maxW, Math.min(980, resizeRef.current.origW + dx))),
      h: Math.max(360, Math.min(maxH, Math.min(780, resizeRef.current.origH + dy))),
    });
  };

  const handleResizeEnd = () => {
    resizeRef.current = null;
  };

  const handleSubmitDraft = async () => {
    if (!activeFriendKey || sending) return;
    const trimmed = draft.trim();
    if (!trimmed) return;
    setSending(true);
    const ok = await onSendMessage(activeFriendKey, trimmed);
    if (ok) {
      setDraft('');
    }
    setSending(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void handleSubmitDraft();
    }
  };

  // Surface tokens scoped cleanly to Dark / Light theme
  const shellBg = isLight
    ? 'bg-[#f8fafc] border-slate-300 text-slate-900'
    : 'bg-[#0f1622] border-white/14 text-[#f1f5f9]';
  const headerBg = isLight
    ? 'bg-[#eef2f7] border-slate-200'
    : 'bg-[#151f2e] border-white/10';
  const sidebarBg = isLight
    ? 'bg-[#f1f5f9] border-slate-200'
    : 'bg-[#111926] border-white/10';
  const chatBg = isLight ? 'bg-[#e7eff8]' : 'bg-[#0b111b]';
  const mutedText = isLight ? 'text-slate-500' : 'text-[#94a3b8]';
  const inputBg = isLight
    ? 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
    : 'bg-[#161f2e] border-white/12 text-[#f8fafc] placeholder:text-[#64748b]';

  const containerStyle: React.CSSProperties | undefined = isSplit
    ? {
        left: `${rect.x}px`,
        top: `${rect.y}px`,
        width: `${rect.w}px`,
        height: `${rect.h}px`,
      }
    : undefined;

  return (
    <div
      className={
        windowMode === 'maximized'
          ? 'fixed inset-0 z-[65] flex items-center justify-center bg-[#06090f]/82 backdrop-blur-md p-[clamp(8px,2vw,20px)] pointer-events-auto animate-ui-backdrop'
          : 'fixed inset-0 z-[65] pointer-events-none'
      }
    >
      <div
        className={`${
          windowMode === 'maximized'
            ? 'w-[min(96vw,1080px)] h-[min(90dvh,760px)] relative'
            : 'fixed'
        } flex flex-col rounded-2xl border shadow-2xl overflow-hidden pointer-events-auto animate-ui-panel ${shellBg}`}
        style={containerStyle}
      >
        {/* Top Titlebar & Window Management Controls */}
        <div
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          className={`flex items-center justify-between gap-2 px-3.5 py-2.5 border-b shrink-0 ${headerBg} ${
            isSplit ? 'cursor-grab active:cursor-grabbing' : ''
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {isSplit && <GripHorizontal className="w-4 h-4 opacity-50 shrink-0" />}
            <span className="w-7 h-7 rounded-xl bg-[#facc15] text-[#171209] flex items-center justify-center shrink-0 shadow">
              <MessageCircle className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs sm:text-sm font-extrabold tracking-tight truncate">
                  아키톡 ArchiTalk
                </span>
                {isAuthenticated && (
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      wsConnected ? 'bg-[#22c55e]' : 'bg-[#f59e0b] animate-pulse'
                    }`}
                    title={wsConnected ? '실시간 연결됨' : '연결 중...'}
                  />
                )}
              </div>
              <div className={`text-[10px] truncate ${mutedText}`}>
                {windowMode === 'maximized'
                  ? '아키톡 집중 모드 (게임 화면 최소화 · 백그라운드 연결 유지)'
                  : '게임 + 아키톡 동시 표시 · 드래그 및 크기 조절 가능'}
              </div>
            </div>
          </div>

          {/* Right Controls: Theme + Window Mode Switchers */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onChangeTheme(isLight ? 'dark' : 'light')}
              title={isLight ? '다크 모드로 전환' : '라이트 모드로 전환'}
              className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                isLight ? 'hover:bg-slate-200 text-slate-700' : 'hover:bg-white/10 text-[#fde68a]'
              }`}
            >
              {isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            </button>

            {windowMode === 'split' ? (
              <button
                type="button"
                onClick={() => onChangeWindowMode('maximized')}
                title="게임 최소화 → 아키톡만 크게 표시"
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                  isLight
                    ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                    : 'bg-white/8 hover:bg-white/15 text-[#e2e8f0]'
                }`}
              >
                <Maximize2 className="w-3 h-3" />
                <span className="hidden sm:inline">아키톡만</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onChangeWindowMode('split')}
                title="게임 복원 → 게임 + 아키톡 동시 표시"
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#38f2c8] hover:bg-[#5df7d4] text-[#081c17] text-[10px] font-extrabold cursor-pointer"
              >
                <Gamepad2 className="w-3 h-3" />
                <span>게임+아키톡</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onChangeWindowMode('minimized')}
              title="아키톡 최소화 (게임만 표시 · 메시지/통화 유지)"
              className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                isLight ? 'hover:bg-slate-200 text-slate-700' : 'hover:bg-white/10 text-[#cbd5e1]'
              }`}
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onChangeWindowMode('closed')}
              title="아키톡 창 닫기"
              className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                isLight
                  ? 'hover:bg-rose-100 text-rose-600'
                  : 'hover:bg-[#ef4444]/20 text-[#fca5a5]'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Auth Required Gate */}
        {!isAuthenticated ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#facc15]/15 border border-[#facc15]/40 flex items-center justify-center text-[#facc15]">
              <MessageCircle className="w-7 h-7" />
            </div>
            <div className="space-y-1.5 max-w-sm">
              <h3 className="text-base font-extrabold">로그인이 필요한 서비스입니다</h3>
              <p className={`text-xs leading-relaxed ${mutedText}`}>
                아키톡 1:1 메신저와 LiveKit 실시간 음성 통화는 계정 보안 및 친구 인증을 위해
                Google 또는 네이버 로그인 후 이용할 수 있습니다.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenLogin}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#facc15] hover:bg-[#fde047] text-[#171209] text-xs font-extrabold cursor-pointer shadow-lg"
            >
              <LogIn className="w-4 h-4" />
              <span>로그인하고 아키톡 시작하기</span>
            </button>
          </div>
        ) : (
          /* Main Split Messenger Body */
          <div className="flex-1 min-h-0 flex overflow-hidden">
            {/* LEFT SIDEBAR: Friends & Recent Conversations */}
            {(!compactSinglePane || !mobileShowChat || !activeConversation) && (
              <aside
                className={`${
                  compactSinglePane ? 'w-full' : 'w-[250px] sm:w-[274px]'
                } shrink-0 border-r flex flex-col min-h-0 ${sidebarBg}`}
              >
                {/* My Mini Profile + Tabs */}
                <div className="p-3 space-y-2.5 border-b border-inherit">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <UserAvatar
                        avatarData={me?.avatarData || null}
                        name={me?.nickname || '내 계정'}
                        online={isOnline && wsConnected}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                          {me?.nickname || '모험가'}
                        </div>
                        <div className={`text-[10px] font-mono-num truncate ${mutedText}`}>
                          {me?.friendCode || '코드 확인 중'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenFriendsManager}
                      title="친구 검색 및 추가"
                      className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer shrink-0 ${
                        isLight
                          ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                          : 'bg-[#1d2838] hover:bg-[#27364b] text-[#e2e8f0]'
                      }`}
                    >
                      <UserPlus className="w-3 h-3" />
                      <span>친구 추가</span>
                    </button>
                  </div>

                  {/* Friends vs Recent Chats Toggle */}
                  <div
                    className={`grid grid-cols-2 gap-1 p-0.5 rounded-xl ${
                      isLight ? 'bg-slate-200/80' : 'bg-[#0b1018]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSidebarTab('friends')}
                      className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                        sidebarTab === 'friends'
                          ? isLight
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'bg-[#223044] text-[#f8fafc]'
                          : mutedText
                      }`}
                    >
                      <Users className="w-3 h-3" />
                      <span>친구 ({conversations.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSidebarTab('recent')}
                      className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                        sidebarTab === 'recent'
                          ? isLight
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'bg-[#223044] text-[#f8fafc]'
                          : mutedText
                      }`}
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>대화</span>
                      {totalUnreadCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-[#ef4444] text-white text-[9px] font-mono-num">
                          {totalUnreadCount}
                        </span>
                      )}
                    </button>
                  </div>

                  {/* Friend Search Box */}
                  <div className="relative">
                    <Search
                      className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${mutedText}`}
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="친구 닉네임 또는 코드 검색"
                      className={`w-full pl-8 pr-3 py-1.5 rounded-xl border text-xs focus:outline-none focus:border-[#38bdf8] ${inputBg}`}
                    />
                  </div>
                </div>

                {/* Friend / Conversation Rows */}
                <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
                  {incomingFriendRequests.length > 0 && onRespondFriendRequest && (
                    <div
                      className={`mb-1.5 p-2 rounded-xl border space-y-1.5 ${
                        isLight
                          ? 'bg-amber-50 border-amber-300 text-slate-900'
                          : 'bg-[#1f1c12] border-[#facc15]/40 text-[#f8fafc]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-extrabold text-[#facc15]">
                        <span>받은 친구 요청 ({incomingFriendRequests.length})</span>
                        <span className="opacity-80">수락 시 바로 대화</span>
                      </div>
                      {incomingFriendRequests.map((req) => (
                        <div
                          key={req.requestId}
                          className={`flex items-center justify-between gap-1.5 p-1.5 rounded-lg ${
                            isLight ? 'bg-white/90' : 'bg-black/25'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold truncate">{req.nickname}</div>
                            <div className={`text-[9px] font-mono-num truncate ${mutedText}`}>
                              {req.friendCode}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onRespondFriendRequest(req, 'accept')}
                              className="px-2 py-1 rounded bg-[#10b981] hover:bg-[#34d399] text-[#051a12] text-[10px] font-extrabold cursor-pointer"
                            >
                              수락
                            </button>
                            <button
                              type="button"
                              onClick={() => onRespondFriendRequest(req, 'decline')}
                              className={`px-1.5 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                                isLight
                                  ? 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                                  : 'bg-white/10 hover:bg-white/20 text-[#fca5a5]'
                              }`}
                            >
                              거절
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {filteredConversations.length === 0 ? (
                    <div className={`px-3 py-8 text-center text-xs space-y-2 ${mutedText}`}>
                      <p>
                        {conversations.length === 0
                          ? '등록된 계정 친구가 없습니다. 친구 추가 후 대화를 시작하세요.'
                          : '검색 조건과 일치하는 친구가 없습니다.'}
                      </p>
                      {conversations.length === 0 && (
                        <button
                          type="button"
                          onClick={onOpenFriendsManager}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#a855f7] hover:bg-[#9333ea] text-white text-[11px] font-bold cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>닉네임으로 친구 추가</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    filteredConversations.map((conv) => {
                      const selected = conv.friendKey === activeFriendKey;
                      const isTypingNow = Boolean(typingByFriend[conv.friendKey]);
                      return (
                        <div
                          key={conv.friendKey}
                          onClick={() => {
                            onSelectFriend(conv.friendKey);
                            setMobileShowChat(true);
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectFriend(conv.friendKey);
                              setMobileShowChat(true);
                            }
                          }}
                          className={`group flex items-center gap-2.5 p-2 rounded-xl cursor-pointer transition-colors ${
                            selected
                              ? isLight
                                ? 'bg-[#dbeafe] text-slate-900'
                                : 'bg-[#1c2b3f] text-[#f8fafc]'
                              : isLight
                                ? 'hover:bg-slate-200/70'
                                : 'hover:bg-white/[0.05]'
                          }`}
                        >
                          <UserAvatar
                            avatarData={conv.avatarData}
                            name={conv.nickname}
                            online={conv.isOnline}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold truncate">{conv.nickname}</span>
                              {conv.lastMessageAt && (
                                <span className={`text-[10px] shrink-0 ${mutedText}`}>
                                  {formatShortRelative(conv.lastMessageAt)}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center justify-between gap-1 mt-0.5">
                              <span
                                className={`text-[11px] truncate ${
                                  isTypingNow ? 'text-[#38bdf8] font-semibold' : mutedText
                                }`}
                              >
                                {isTypingNow
                                  ? '입력 중...'
                                  : conv.lastMessagePreview ||
                                    (conv.currentWorldName
                                      ? `월드 접속 중 · ${conv.currentWorldName}`
                                      : conv.isOnline
                                        ? '온라인'
                                        : '오프라인')}
                              </span>
                              {conv.unreadCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-[#ef4444] text-white text-[10px] font-bold font-mono-num leading-none shrink-0">
                                  {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                                </span>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onStartCall(conv.friendKey);
                            }}
                            disabled={!livekitConfigured || Boolean(activeCall)}
                            title="음성 통화 걸기"
                            className={`opacity-80 group-hover:opacity-100 p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-30 shrink-0 ${
                              isLight
                                ? 'hover:bg-emerald-100 text-emerald-700'
                                : 'hover:bg-[#22c55e]/20 text-[#4ade80]'
                            }`}
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </aside>
            )}

            {/* RIGHT CHAT PANE */}
            {(!compactSinglePane || (mobileShowChat && Boolean(activeConversation))) && (
              <section className={`flex-1 min-w-0 flex flex-col min-h-0 ${chatBg}`}>
                {!activeConversation ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                        isLight ? 'bg-white text-slate-400 shadow-sm' : 'bg-[#151f2e] text-[#64748b]'
                      }`}
                    >
                      <MessageCircle className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <div className="text-sm font-bold">대화할 친구를 선택해 주세요</div>
                      <p className={`text-xs ${mutedText}`}>
                        왼쪽 친구 목록에서 1:1 메시지나 실시간 음성 통화를 바로 시작할 수 있습니다.
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Chat Room Header */}
                    <div
                      className={`flex items-center justify-between gap-2 px-3.5 py-2.5 border-b shrink-0 ${headerBg}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {compactSinglePane && (
                          <button
                            type="button"
                            onClick={() => setMobileShowChat(false)}
                            className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer shrink-0"
                            aria-label="친구 목록으로"
                          >
                            <ArrowLeft className="w-4 h-4" />
                          </button>
                        )}
                        <UserAvatar
                          avatarData={activeConversation.avatarData}
                          name={activeConversation.nickname}
                          online={activeConversation.isOnline}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-extrabold truncate">
                            {activeConversation.nickname}
                          </div>
                          <div className={`text-[10px] truncate ${mutedText}`}>
                            {peerTyping ? (
                              <span className="text-[#38bdf8] font-bold">입력 중...</span>
                            ) : activeConversation.currentWorldName ? (
                              `온라인 · ${activeConversation.currentWorldName}`
                            ) : activeConversation.isOnline ? (
                              '온라인'
                            ) : (
                              '오프라인'
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {activeConversation.currentRoomId && onJoinFriendWorld && (
                          <button
                            type="button"
                            onClick={() =>
                              onJoinFriendWorld(
                                activeConversation.currentRoomId!,
                                `${activeConversation.nickname}님의 월드`,
                              )
                            }
                            className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#38f2c8]/18 hover:bg-[#38f2c8]/30 text-[#38f2c8] text-[11px] font-bold cursor-pointer"
                            title="친구의 멀티플레이 월드로 합류"
                          >
                            <Gamepad2 className="w-3.5 h-3.5" />
                            <span>월드 참가</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={!livekitConfigured || Boolean(activeCall)}
                          onClick={() => onStartCall(activeConversation.friendKey)}
                          title={
                            !livekitConfigured
                              ? 'LiveKit 서버 환경 변수 미설정'
                              : activeCall
                                ? '다른 통화가 진행 중입니다'
                                : '음성 통화 걸기'
                          }
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] disabled:opacity-45 disabled:cursor-not-allowed text-[#052e16] text-xs font-extrabold cursor-pointer shadow-sm"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>음성통화</span>
                        </button>
                      </div>
                    </div>

                    {!livekitConfigured && (
                      <div className="px-3 py-1.5 bg-amber-500/15 border-b border-amber-500/30 text-[11px] text-amber-300">
                        음성 통화(LiveKit) 서버 키가 아직 설정되지 않아 메시지만 이용 가능합니다.
                      </div>
                    )}

                    {/* Message Feed */}
                    <div
                      ref={msgListRef}
                      className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5 select-text"
                    >
                      {hasMore && (
                        <div className="flex justify-center">
                          <button
                            type="button"
                            disabled={isLoadingOlder}
                            onClick={() => onLoadOlderMessages(activeConversation.friendKey)}
                            className={`px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer disabled:opacity-50 ${
                              isLight
                                ? 'bg-white/90 hover:bg-white text-slate-600 shadow-sm'
                                : 'bg-[#172130] hover:bg-[#1f2d42] text-[#cbd5e1]'
                            }`}
                          >
                            {isLoadingOlder ? '불러오는 중...' : '이전 대화 불러오기'}
                          </button>
                        </div>
                      )}

                      {activeMessages.length === 0 ? (
                        <div className={`py-12 text-center text-xs ${mutedText}`}>
                          {activeConversation.nickname}님과의 첫 대화를 시작해 보세요!
                        </div>
                      ) : (
                        activeMessages.map((msg, idx) => {
                          const prev = idx > 0 ? activeMessages[idx - 1] : null;
                          const prevDate = prev ? new Date(prev.createdAt).toDateString() : '';
                          const curDate = new Date(msg.createdAt).toDateString();
                          const showDate = idx === 0 || prevDate !== curDate;
                          const isMine = msg.senderKey === me?.playerKey;

                          return (
                            <React.Fragment key={msg.id}>
                              {showDate && (
                                <div className="flex justify-center my-2">
                                  <span
                                    className={`px-3 py-0.5 rounded-full text-[10px] font-semibold ${
                                      isLight
                                        ? 'bg-slate-300/65 text-slate-700'
                                        : 'bg-[#172131] text-[#94a3b8]'
                                    }`}
                                  >
                                    {formatDateDivider(msg.createdAt)}
                                  </span>
                                </div>
                              )}

                              {msg.kind === 'call_log' ? (
                                <div className="flex justify-center my-1">
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border ${
                                      isLight
                                        ? 'bg-white/85 border-slate-200 text-slate-600'
                                        : 'bg-[#151e2c] border-white/10 text-[#cbd5e1]'
                                    }`}
                                  >
                                    {msg.body.includes('부재') ||
                                    msg.body.includes('거절') ||
                                    msg.body.includes('취소') ? (
                                      <PhoneMissed className="w-3 h-3 text-[#f87171]" />
                                    ) : (
                                      <PhoneCall className="w-3 h-3 text-[#4ade80]" />
                                    )}
                                    <span>{msg.body}</span>
                                    <span className="opacity-60 text-[10px]">
                                      · {formatMsgTime(msg.createdAt)}
                                    </span>
                                  </span>
                                </div>
                              ) : (
                                <div
                                  className={`flex items-end gap-1.5 ${
                                    isMine ? 'justify-end' : 'justify-start'
                                  }`}
                                >
                                  {!isMine && (
                                    <UserAvatar
                                      avatarData={activeConversation.avatarData}
                                      name={activeConversation.nickname}
                                      size="sm"
                                    />
                                  )}

                                  {isMine && (
                                    <div
                                     onContextMenu={(e) => {
                                       if (!isMine || !activeConversation) return;
                                       e.preventDefault();
                                       if (window.confirm(tx('이 메시지를 삭제하시겠습니까?', 'Delete this message?', 'このメッセージを削除しますか？'))) {
                                         onDeleteMessage(activeConversation.friendKey, msg.id);
                                       }
                                     }}
                                     onTouchStart={() => handleTouchStart(msg.id, isMine)}
                                     onTouchEnd={handleTouchEnd}
                                     onTouchMove={handleTouchEnd}
                                     title={isMine ? tx('우클릭 또는 꾹 눌러서 삭제', 'Right-click or long-press to delete', '右クリックまたは長押しで削除') : undefined} className="flex flex-col items-end text-[10px] leading-tight shrink-0 pb-0.5">
                                      {msg.readAt === null && (
                                        <span className="font-bold text-[#facc15]">1</span>
                                      )}
                                      <span className={mutedText}>
                                        {formatMsgTime(msg.createdAt)}
                                      </span>
                                    </div>
                                  )}

                                  <div
                                    className={`max-w-[74%] px-3 py-2 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap break-words shadow-sm ${
                                      isMine
                                        ? isLight
                                          ? 'bg-[#fde047] text-[#171209] rounded-br-sm font-medium'
                                          : 'bg-[#e6b43c] text-[#171209] rounded-br-sm font-medium'
                                        : isLight
                                          ? 'bg-white text-slate-900 rounded-bl-sm'
                                          : 'bg-[#1c2636] text-[#f1f5f9] rounded-bl-sm border border-white/8'
                                    }`}
                                  >
                                    {msg.body}
                                  </div>

                                  {!isMine && (
                                    <span className={`text-[10px] shrink-0 pb-0.5 ${mutedText}`}>
                                      {formatMsgTime(msg.createdAt)}
                                    </span>
                                  )}
                                </div>
                              )}
                            </React.Fragment>
                          );
                        })
                      )}

                      {peerTyping && (
                        <div className="flex items-center gap-2 pt-1">
                          <span
                            className={`px-3 py-1.5 rounded-2xl text-[11px] font-semibold ${
                              isLight
                                ? 'bg-white/90 text-slate-600'
                                : 'bg-[#172130] text-[#7dd3fc]'
                            }`}
                          >
                            {activeConversation.nickname}님이 입력 중...
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Composer */}
                    <div
                      className={`p-2.5 border-t shrink-0 ${
                        isLight
                          ? 'bg-white border-slate-200'
                          : 'bg-[#121a26] border-white/10'
                      }`}
                    >
                      <div className="flex items-end gap-2">
                        <textarea
                          rows={2}
                          value={draft}
                          maxLength={2000}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraft(val);
                            onSendTyping(activeConversation.friendKey, val.trim().length > 0);
                          }}
                          onKeyDown={handleKeyDown}
                          onBlur={() => onSendTyping(activeConversation.friendKey, false)}
                          placeholder="메시지 입력 (Enter 전송 · Shift+Enter 줄바꿈)"
                          className={`flex-1 resize-none px-3 py-2 rounded-xl border text-xs leading-snug focus:outline-none focus:border-[#38bdf8] ${inputBg}`}
                        />
                        <button
                          type="button"
                          disabled={sending || !draft.trim() || !isOnline}
                          onClick={() => void handleSubmitDraft()}
                          className="h-10 px-3.5 rounded-xl bg-[#facc15] hover:bg-[#fde047] disabled:opacity-40 disabled:cursor-not-allowed text-[#171209] text-xs font-extrabold flex items-center gap-1 cursor-pointer shrink-0 shadow"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>전송</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </section>
            )}
          </div>
        )}

        {/* Bottom-right resize handle in split mode */}
        {isSplit && (
          <div
            onPointerDown={handleResizeStart}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeEnd}
            onPointerCancel={handleResizeEnd}
            title="아키톡 창 크기 조절"
            className="absolute right-0.5 bottom-0.5 w-4 h-4 cursor-nwse-resize opacity-55 hover:opacity-100 flex items-end justify-end p-0.5 z-10"
          >
            <span className="w-2.5 h-2.5 border-r-2 border-b-2 border-current rounded-[1px]" />
          </div>
        )}
      </div>
    </div>
  );
};
