import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  GripHorizontal,
  Mic,
  MicOff,
  Minimize2,
  Phone,
  PhoneIncoming,
  PhoneOff,
  RefreshCw,
  Share2,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  ArchiTalkCallRecord,
  ArchiTalkTheme,
  FloatingBoxRect,
  VoiceConnectionPhase,
  VoiceParticipantState,
} from '../../architalk/types';

interface VoiceCallWindowProps {
  theme: ArchiTalkTheme;
  myPlayerKey: string | null;
  activeCall: ArchiTalkCallRecord | null;
  incomingCalls: ArchiTalkCallRecord[];
  voicePhase: VoiceConnectionPhase;
  voiceError: string | null;
  participants: VoiceParticipantState[];
  micMuted: boolean;
  peerVolume: number;
  callElapsedSec: number;
  rect: FloatingBoxRect;
  onChangeRect: (next: FloatingBoxRect) => void;
  onAcceptIncoming: (callId: string) => void;
  onDeclineIncoming: (callId: string) => void;
  onEndOrCancelCall: () => void;
  onToggleMicMute: () => void;
  onChangePeerVolume: (vol: number) => void;
  onRetryConnect: () => void;
  isScreenSharing?: boolean;
  screenShareTrack?: MediaStreamTrack | null;
  onOpenScreenShareModal: () => void;
  onStopScreenShare: () => void;
  callMinimized?: boolean;
  onToggleMinimizeCall?: () => void;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function AvatarBadge({
  avatarData,
  name,
  speaking,
  sizeClass = 'w-12 h-12',
}: {
  avatarData: string | null;
  name: string;
  speaking?: boolean;
  sizeClass?: string;
}) {
  const [imgErr, setImgErr] = useState(false);
  const showImg = Boolean(avatarData && avatarData.startsWith('https://') && !imgErr);
  const initial = (name || '모').trim().slice(0, 1).toUpperCase();

  return (
    <div
      className={`${sizeClass} rounded-full overflow-hidden flex items-center justify-center shrink-0 font-bold text-sm transition-shadow ${
        speaking
          ? 'ring-2 ring-[#22c55e] shadow-[0_0_14px_rgba(34,197,94,0.65)]'
          : 'ring-1 ring-white/15'
      } bg-[#223044] text-[#f8fafc]`}
    >
      {showImg ? (
        <img
          src={avatarData!}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgErr(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{initial}</span>
      )}
    </div>
  );
}

export const VoiceCallWindow: React.FC<VoiceCallWindowProps> = ({
  theme,
  myPlayerKey,
  activeCall,
  incomingCalls,
  voicePhase,
  voiceError,
  participants,
  micMuted,
  peerVolume,
  callElapsedSec,
  rect,
  onChangeRect,
  onAcceptIncoming,
  onDeclineIncoming,
  onEndOrCancelCall,
  onToggleMicMute,
  onChangePeerVolume,
  onRetryConnect,
  isScreenSharing = false,
  screenShareTrack = null,
  onOpenScreenShareModal,
  onStopScreenShare,
  callMinimized = false,
  onToggleMinimizeCall,
}) => {
  const isLight = theme === 'light';
  const videoRef = useRef<HTMLVideoElement | null>(null);

  React.useEffect(() => {
    if (videoRef.current && screenShareTrack) {
      const stream = new MediaStream([screenShareTrack]);
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(() => {});
    } else if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, [screenShareTrack]);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const resizeRef = useRef<{ startX: number; startY: number; origW: number; origH: number } | null>(null);

  if (!activeCall && incomingCalls.length === 0) return null;

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input')) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.x,
      origY: rect.y,
    };
  };

  const moveDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const x = Math.max(8, Math.min(vw - rect.w - 8, dragRef.current.origX + dx));
    const y = Math.max(8, Math.min(vh - rect.h - 8, dragRef.current.origY + dy));
    onChangeRect({ ...rect, x, y });
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const startResize = (e: React.PointerEvent<HTMLDivElement>) => {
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

  const moveResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeRef.current) return;
    const dx = e.clientX - resizeRef.current.startX;
    const dy = e.clientY - resizeRef.current.startY;
    const maxW = Math.max(260, window.innerWidth - rect.x - 10);
    const maxH = Math.max(240, window.innerHeight - rect.y - 10);
    const w = Math.max(258, Math.min(maxW, Math.min(480, resizeRef.current.origW + dx)));
    const h = Math.max(240, Math.min(maxH, Math.min(520, resizeRef.current.origH + dy)));
    onChangeRect({ ...rect, w, h });
  };

  const endResize = () => {
    resizeRef.current = null;
  };

  const peerIsCaller = Boolean(activeCall && myPlayerKey && activeCall.calleeKey === myPlayerKey);
  const peerKey = activeCall ? (peerIsCaller ? activeCall.callerKey : activeCall.calleeKey) : '';
  const peerName = activeCall
    ? peerIsCaller
      ? activeCall.callerNickname
      : activeCall.calleeNickname
    : '';
  const peerAvatar = activeCall
    ? peerIsCaller
      ? activeCall.callerAvatarData
      : activeCall.calleeAvatarData
    : null;
  const peerParticipant = participants.find((p) => p.identity === peerKey);
  const localParticipant = participants.find((p) => p.isLocal);

  const statusLabel =
    voicePhase === 'ringing_out'
      ? '연결 대기 · 호출 중...'
      : voicePhase === 'connecting'
        ? 'LiveKit 음성 채널 연결 중...'
        : voicePhase === 'reconnecting'
          ? '음성 연결 재연결 중...'
          : voicePhase === 'failed'
            ? '음성 연결 실패'
            : voicePhase === 'connected'
              ? '음성 통화 연결됨'
              : '준비 중';

  return (
    <>
      {/* Incoming Call Notifications Stack (Top-Center / Floating) */}
      {incomingCalls.length > 0 && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-[72] flex flex-col gap-2 w-[min(92vw,360px)] pointer-events-auto"
          style={{ top: 'max(14px, env(safe-area-inset-top, 0px))' }}
        >
          {incomingCalls.map((call) => (
            <div
              key={call.callId}
              className={`rounded-2xl border p-3.5 shadow-2xl backdrop-blur-md animate-ui-panel ${
                isLight
                  ? 'bg-white/95 border-slate-300 text-slate-900'
                  : 'bg-[#121925]/96 border-[#22c55e]/50 text-[#f8fafc]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="relative shrink-0">
                  <AvatarBadge
                    avatarData={call.callerAvatarData}
                    name={call.callerNickname}
                    speaking
                    sizeClass="w-11 h-11"
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#22c55e] text-white flex items-center justify-center shadow">
                    <PhoneIncoming className="w-2.5 h-2.5" />
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold truncate">{call.callerNickname}</div>
                  <div
                    className={`text-[11px] truncate ${
                      isLight ? 'text-emerald-700' : 'text-[#4ade80]'
                    }`}
                  >
                    아키톡 음성 통화가 걸려왔습니다
                  </div>
                  {activeCall && (
                    <div className="text-[10px] text-amber-400 mt-0.5">
                      현재 통화 중 — 수락 전 기존 통화를 종료하세요
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => onDeclineIncoming(call.callId)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ef4444]/15 hover:bg-[#ef4444]/25 border border-[#ef4444]/40 text-[#f87171] text-xs font-bold cursor-pointer"
                >
                  <PhoneOff className="w-3.5 h-3.5" />
                  <span>거절</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(activeCall)}
                  onClick={() => onAcceptIncoming(call.callId)}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] disabled:opacity-40 disabled:cursor-not-allowed text-[#052e16] text-xs font-extrabold cursor-pointer shadow"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>수락</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Discord-style Draggable & Resizable Active Voice Call Window */}
      {activeCall && !callMinimized && (
        <div
          className={`fixed z-[70] flex flex-col rounded-2xl border shadow-2xl overflow-hidden pointer-events-auto select-none ${
            isLight
              ? 'bg-white/97 border-slate-300 text-slate-900'
              : 'bg-[#0f1622]/96 border-white/14 text-[#f8fafc]'
          }`}
          style={{
            left: `${rect.x}px`,
            top: `${rect.y}px`,
            width: `${rect.w}px`,
            height: `${rect.h}px`,
            backdropFilter: 'blur(12px)',
          }}
        >
          {/* Draggable Header */}
          <div
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 border-b cursor-grab active:cursor-grabbing shrink-0 ${
              isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#161f2e] border-white/10'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <GripHorizontal className="w-4 h-4 opacity-60 shrink-0" />
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  voicePhase === 'connected'
                    ? 'bg-[#22c55e]'
                    : voicePhase === 'failed'
                      ? 'bg-[#ef4444]'
                      : 'bg-[#facc15] animate-pulse'
                }`}
              />
              <span className="text-xs font-bold truncate">아키톡 음성 통화</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded bg-black/20">
                {voicePhase === 'connected' || voicePhase === 'reconnecting'
                  ? formatTimer(callElapsedSec)
                  : voicePhase === 'ringing_out'
                    ? '호출 중'
                    : '연결'}
              </span>
              {onToggleMinimizeCall && (
                <button
                  type="button"
                  onClick={onToggleMinimizeCall}
                  title="통화 창 최소화 (하단 반투명 미니 HUD로 전환)"
                  className="p-1 rounded-md hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer transition-colors"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-3.5 flex flex-col justify-between gap-3">
            {/* Peer Hero */}
            <div className="flex items-center gap-3">
              <AvatarBadge
                avatarData={peerAvatar}
                name={peerName}
                speaking={Boolean(peerParticipant?.isSpeaking)}
                sizeClass="w-12 h-12"
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-extrabold truncate flex items-center gap-1.5">
                  <span>{peerName}</span>
                  {peerParticipant?.isSpeaking && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#22c55e]/20 text-[#22c55e]">
                      발언 중
                    </span>
                  )}
                </div>
                <div
                  className={`text-[11px] mt-0.5 ${
                    voicePhase === 'failed'
                      ? 'text-[#f87171] font-semibold'
                      : voicePhase === 'connected'
                        ? isLight
                          ? 'text-emerald-700'
                          : 'text-[#4ade80]'
                        : isLight
                          ? 'text-slate-500'
                          : 'text-[#94a3b8]'
                  }`}
                >
                  {statusLabel}
                </div>
              </div>
            </div>

            {voiceError && (
              <div className="p-2 rounded-xl bg-[#ef4444]/15 border border-[#ef4444]/35 text-[11px] text-[#fca5a5] flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#f87171]" />
                <div className="flex-1 leading-snug">{voiceError}</div>
              </div>
            )}

            {/* Screen Share Video Stream Viewport */}
            {screenShareTrack && (
              <div className="rounded-xl overflow-hidden bg-black border border-[#38f2c8]/40 relative aspect-video flex items-center justify-center shadow-inner">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-contain"
                />
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 backdrop-blur text-[10px] text-[#38f2c8] font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#38f2c8] animate-pulse" />
                  <span>실시간 화면 공유 중</span>
                </div>
              </div>
            )}

            {/* Participants List */}
            <div
              className={`rounded-xl border p-2 space-y-1.5 ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0b1018] border-white/8'
              }`}
            >
              <div
                className={`text-[10px] font-bold uppercase tracking-wider px-1 ${
                  isLight ? 'text-slate-500' : 'text-[#64748b]'
                }`}
              >
                통화 참가자 ({Math.max(participants.length, voicePhase === 'connected' ? 1 : 0)})
              </div>
              {participants.length === 0 ? (
                <div className="flex items-center justify-between px-1.5 py-1 text-[11px] opacity-75">
                  <span className="flex items-center gap-1.5">
                    <User className="w-3 h-3" />
                    <span>{voicePhase === 'ringing_out' ? `${peerName}님 응답 대기` : '연결 준비 중'}</span>
                  </span>
                </div>
              ) : (
                participants.map((p) => (
                  <div
                    key={p.identity}
                    className={`flex items-center justify-between gap-2 px-2 py-1 rounded-lg text-xs transition-colors ${
                      p.isSpeaking
                        ? isLight
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-[#122b22] text-[#86efac]'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          p.isSpeaking
                            ? 'bg-[#22c55e]'
                            : p.isMuted
                              ? 'bg-[#ef4444]'
                              : 'bg-[#64748b]'
                        }`}
                      />
                      <span className="truncate font-semibold">
                        {p.name}
                        {p.isLocal ? ' (나)' : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 text-[10px]">
                      {p.isSpeaking && <span className="font-bold text-[#22c55e]">발언</span>}
                      {p.isMuted ? (
                        <MicOff className="w-3.5 h-3.5 text-[#f87171]" />
                      ) : (
                        <Mic className="w-3.5 h-3.5 text-[#38f2c8]" />
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Remote Peer Volume Control */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 font-semibold">
                  {peerVolume === 0 ? (
                    <VolumeX className="w-3.5 h-3.5 text-[#f87171]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#38bdf8]" />
                  )}
                  <span>상대방 음량</span>
                </span>
                <span className="font-mono-num text-[11px] opacity-80">
                  {Math.round(peerVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={2}
                step={0.05}
                value={peerVolume}
                onChange={(e) => onChangePeerVolume(Number(e.target.value))}
                className="w-full accent-[#38bdf8] cursor-pointer h-1.5"
                aria-label="상대방 음량 조절"
              />
            </div>
          </div>

          {/* Action Controls Footer */}
          <div
            className={`px-3.5 py-2.5 border-t flex items-center justify-between gap-2 shrink-0 relative ${
              isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#141c29] border-white/10'
            }`}
          >
            <button
              type="button"
              disabled={voicePhase !== 'connected' && voicePhase !== 'reconnecting'}
              onClick={onToggleMicMute}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                micMuted || localParticipant?.isMuted
                  ? 'bg-[#ef4444]/20 border border-[#ef4444]/45 text-[#f87171]'
                  : isLight
                    ? 'bg-white border border-slate-300 text-slate-800 hover:bg-slate-50'
                    : 'bg-[#1e293b] border border-white/12 text-[#f8fafc] hover:bg-[#273549]'
              }`}
            >
              {micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{micMuted ? '마이크 꺼짐' : '마이크 켜짐'}</span>
            </button>

            <button
              type="button"
              disabled={voicePhase !== 'connected' && voicePhase !== 'reconnecting'}
              onClick={isScreenSharing ? onStopScreenShare : onOpenScreenShareModal}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isScreenSharing
                  ? 'bg-[#38f2c8]/25 border border-[#38f2c8]/50 text-[#38f2c8]'
                  : isLight
                    ? 'bg-white border border-slate-300 text-slate-800 hover:bg-slate-50'
                    : 'bg-[#1e293b] border border-white/12 text-[#f8fafc] hover:bg-[#273549]'
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isScreenSharing ? '공유 중지' : '화면 공유'}</span>
            </button>

            {voicePhase === 'failed' && (
              <button
                type="button"
                onClick={onRetryConnect}
                className="flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#082030] text-xs font-bold cursor-pointer"
                title="다시 연결"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>재시도</span>
              </button>
            )}

            <button
              type="button"
              onClick={onEndOrCancelCall}
              className="flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl bg-[#ef4444] hover:bg-[#dc2626] text-white text-xs font-extrabold cursor-pointer shadow"
            >
              <PhoneOff className="w-3.5 h-3.5" />
              <span>{activeCall.status === 'ringing' ? '취소' : '종료'}</span>
            </button>

            {/* Bottom-right resize grip */}
            <div
              onPointerDown={startResize}
              onPointerMove={moveResize}
              onPointerUp={endResize}
              onPointerCancel={endResize}
              title="통화 창 크기 조절"
              className="absolute right-0.5 bottom-0.5 w-3.5 h-3.5 cursor-nwse-resize opacity-55 hover:opacity-100 flex items-end justify-end p-0.5"
            >
              <span className="w-2 h-2 border-r-2 border-b-2 border-current rounded-[1px]" />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
