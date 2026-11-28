import React, { useState } from 'react';
import { ShieldCheck, Lock, Play, LogIn, UserPlus, Sparkles, AlertCircle } from 'lucide-react';
import { TurnstileWidget } from './TurnstileWidget';

interface SecurityGatewayModalProps {
  open: boolean;
  signedInEmail?: string | null;
  onVerified: () => void;
  onOpenLogin: (mode: 'login' | 'register') => void;
}

export const SecurityGatewayModal: React.FC<SecurityGatewayModalProps> = ({
  open,
  signedInEmail = null,
  onVerified,
  onOpenLogin,
}) => {
  const [verified, setVerified] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  if (!open) return null;

  const handleVerifySuccess = async (tkn: string) => {
    setToken(tkn);
    setVerifying(true);
    setVerifyError(null);
    try {
      const res = await fetch('/api/verify-turnstile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tkn }),
      });
      const data = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string };
      if (res.ok && data && data.success) {
        setVerified(true);
      } else {
        setVerified(false);
        setVerifyError(data?.error || '보안 인증 검증에 실패했습니다. 다시 시도해 주세요.');
      }
    } catch {
      setVerified(false);
      setVerifyError('보안 인증 서버에 연결할 수 없습니다. 네트워크를 확인 후 다시 시도해 주세요.');
    } finally {
      setVerifying(false);
    }
  };

  const handleVerifyError = () => {
    setVerifyError('보안 인증 중 오류가 발생했습니다. 체크박스를 다시 시도해 주세요.');
    setVerified(false);
    setVerifying(false);
  };

  const handleVerifyExpired = () => {
    setVerifyError('보안 인증이 만료되었습니다. 다시 인증해 주세요.');
    setVerified(false);
    setVerifying(false);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#070b12]/95 backdrop-blur-md p-4 animate-ui-backdrop">
      <div className="w-full max-w-[480px] rounded-2xl bg-[#0f1722] border border-[#38bdf8]/40 shadow-2xl p-6 sm:p-8 flex flex-col items-center text-center space-y-6 relative overflow-hidden animate-ui-panel">
        {/* Glow backdrop accent */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-[#38bdf8]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-[#f59e0b]/15 rounded-full blur-3xl pointer-events-none" />

        <div className="w-14 h-14 rounded-2xl bg-[#142338] border border-[#38bdf8]/50 flex items-center justify-center shadow-lg text-[#38bdf8]">
          <ShieldCheck className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1e293b] border border-[#38bdf8]/30 text-xs font-semibold text-[#7dd3fc]">
            <Lock className="w-3.5 h-3.5" />
            <span>Cloudflare Turnstile 보안 인증</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-[#f8fafc] tracking-tight">
            아키포우 (Archepaw) 보안 게이트웨이
          </h1>
          <p className="text-xs sm:text-sm text-[#94a3b8] leading-relaxed">
            안전한 게임 환경과 서버 보호를 위해 아래 보안 인증을 완료해 주세요. 인증 완료 후 게임 메뉴로 입장할 수 있습니다.
          </p>
        </div>

        {/* Turnstile Widget Container */}
        <div className="w-full bg-[#0b111a] border border-white/10 rounded-xl p-4 flex flex-col items-center justify-center min-h-[90px] shadow-inner">
          <TurnstileWidget
            siteKey="0x4AAAAAAGVhDFeoBm-VYx_T"
            onVerify={handleVerifySuccess}
            onError={handleVerifyError}
            onExpire={handleVerifyExpired}
          />
          {verifying && (
            <p className="text-xs text-[#7dd3fc] animate-pulse mt-2">서버에서 보안 토큰을 검증하는 중...</p>
          )}
          {verifyError && (
            <div className="flex items-center gap-1.5 text-xs text-[#f87171] mt-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{verifyError}</span>
            </div>
          )}
        </div>

        <div className="w-full space-y-3 pt-2">
          <button
            type="button"
            disabled={!verified}
            onClick={onVerified}
            className={`w-full py-3.5 px-6 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer ${
              verified
                ? 'bg-gradient-to-r from-[#0284c7] to-[#38bdf8] text-white hover:brightness-110 shadow-[#0284c7]/30 scale-[1.01]'
                : 'bg-[#1e293b] text-[#64748b] border border-white/5 cursor-not-allowed opacity-65'
            }`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>아키포우 메뉴로 입장하기</span>
          </button>

          {signedInEmail && (
            <div className="w-full px-3.5 py-2 rounded-xl bg-[#0e2420] border border-[#34d399]/35 text-xs text-[#a7f3d0] flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#34d399] shrink-0" />
              <span className="truncate">로그인 유지 중: {signedInEmail}</span>
            </div>
          )}

          {signedInEmail ? (
            <button
              type="button"
              onClick={() => onOpenLogin('login')}
              className="w-full py-2.5 px-4 rounded-xl bg-[#16202e] hover:bg-[#1e2d42] border border-white/10 text-xs font-semibold text-[#f1f5f9] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-[#f59e0b]" />
              <span>계정 관리 · 로그아웃</span>
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onOpenLogin('login')}
                className="py-2.5 px-4 rounded-xl bg-[#16202e] hover:bg-[#1e2d42] border border-white/10 text-xs font-semibold text-[#f1f5f9] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-[#38bdf8]" />
                <span>로그인</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenLogin('register')}
                className="py-2.5 px-4 rounded-xl bg-[#16202e] hover:bg-[#1e2d42] border border-[#facc15]/30 text-xs font-semibold text-[#fde047] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#facc15]" />
                <span>회원가입</span>
              </button>
            </div>
          )}
        </div>

        <div className="text-[11px] text-[#64748b] flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-[#f59e0b]" />
          <span>Archepaw Secure Protected · All Rights Reserved</span>
        </div>
      </div>
    </div>
  );
};
