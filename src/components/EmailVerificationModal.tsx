import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  getFirebaseAuthErrorKorean,
  getGmailAccessToken,
  reloadCurrentUser,
  sendFirebaseVerificationEmail,
} from '../firebase';
import { apiUrl } from '../apiBase';

interface EmailVerificationModalProps {
  open: boolean;
  email: string;
  isGoogleAccount?: boolean;
  isFirebaseEmailVerified?: boolean;
  authBusy: boolean;
  onVerified: (verifiedEmail: string) => void;
  onReauthGoogle: () => void;
  onCancelAndSignOut: () => void;
}

const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export const EmailVerificationModal: React.FC<EmailVerificationModalProps> = ({
  open,
  email,
  isGoogleAccount = false,
  isFirebaseEmailVerified = false,
  authBusy,
  onVerified,
  onReauthGoogle,
  onCancelAndSignOut,
}) => {
  const [targetEmail, setTargetEmail] = useState(email);
  const [serverMailerReady, setServerMailerReady] = useState(false);

  const [confirmSendOpen, setConfirmSendOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [resendWaitSeconds, setResendWaitSeconds] = useState(0);

  const [firebaseMailSending, setFirebaseMailSending] = useState(false);
  const [firebaseMailSent, setFirebaseMailSent] = useState(false);
  const [firebaseChecking, setFirebaseChecking] = useState(false);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [needsGmailReauth, setNeedsGmailReauth] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmSendOpen(false);
      setSending(false);
      setVerifying(false);
      setCodeSent(false);
      setCodeInput('');
      setRemainingSeconds(0);
      setResendWaitSeconds(0);
      setFirebaseMailSending(false);
      setFirebaseMailSent(false);
      setFirebaseChecking(false);
      setStatusMessage(null);
      setErrorMessage(null);
      setNeedsGmailReauth(false);
      return;
    }

    setTargetEmail(email);
    let cancelled = false;
    void fetch(apiUrl('/api/auth/email-capabilities'))
      .then((res) => res.json())
      .then((data: { serverMailerReady?: boolean }) => {
        if (!cancelled) {
          setServerMailerReady(Boolean(data?.serverMailerReady));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setServerMailerReady(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, email]);

  useEffect(() => {
    if (!open || (remainingSeconds <= 0 && resendWaitSeconds <= 0)) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      setResendWaitSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, remainingSeconds, resendWaitSeconds]);

  if (!open) return null;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const gmailToken = getGmailAccessToken();
  const canUse6DigitCode = serverMailerReady || Boolean(gmailToken);
  const cleanTargetEmail = targetEmail.trim().toLowerCase();

  const handleRequestSend = () => {
    setErrorMessage(null);
    setStatusMessage(null);

    if (!cleanTargetEmail || !EMAIL_RE.test(cleanTargetEmail)) {
      setErrorMessage('인증 코드를 받을 올바른 이메일 주소를 입력해 주세요.');
      return;
    }

    if (!canUse6DigitCode) {
      setErrorMessage(
        '현재 서버 SMTP 메일 설정이 연결되지 않았습니다. 아래 "모든 이메일 인증 메일 보내기" 버튼으로 바로 인증할 수 있습니다.',
      );
      return;
    }

    setNeedsGmailReauth(false);
    setConfirmSendOpen(true);
  };

  const handleConfirmSend = async () => {
    setConfirmSendOpen(false);
    const currentToken = getGmailAccessToken();
    if (!serverMailerReady && !currentToken) {
      setNeedsGmailReauth(isGoogleAccount);
      setErrorMessage('인증 메일 발송 권한이 만료되었습니다. 다시 연결해 주세요.');
      return;
    }

    setSending(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (currentToken) {
        headers.Authorization = `Bearer ${currentToken}`;
      }

      const res = await fetch(apiUrl('/api/auth/send-email-code'), {
        method: 'POST',
        headers,
        body: JSON.stringify({ email: cleanTargetEmail }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        email?: string;
        expiresInSeconds?: number;
        error?: string;
      };

      if (!res.ok || !data.success) {
        if (isGoogleAccount && (res.status === 401 || res.status === 403)) {
          setNeedsGmailReauth(true);
        }
        setErrorMessage(data.error || '인증 코드 메일 발송에 실패했습니다.');
        return;
      }

      setCodeSent(true);
      setCodeInput('');
      setRemainingSeconds(data.expiresInSeconds ?? 300);
      setResendWaitSeconds(20);
      setStatusMessage(
        `${data.email || cleanTargetEmail} 주소로 6자리 인증 코드를 발송했습니다. 메일함을 확인해 주세요.`,
      );
    } catch {
      setErrorMessage('서버와 통신 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setSending(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.replace(/\D/g, '').slice(0, 6);
    if (cleaned.length !== 6) {
      setErrorMessage('6자리 숫자 인증 코드를 모두 입력해 주세요.');
      return;
    }

    setVerifying(true);
    setErrorMessage(null);

    try {
      const res = await fetch(apiUrl('/api/auth/verify-email-code'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanTargetEmail, code: cleaned }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        email?: string;
        error?: string;
      };

      if (!res.ok || !data.success) {
        setErrorMessage(data.error || '인증 코드 확인에 실패했습니다.');
        return;
      }

      onVerified(data.email || cleanTargetEmail);
    } catch {
      setErrorMessage('인증 확인 서버 통신 중 오류가 발생했습니다.');
    } finally {
      setVerifying(false);
    }
  };

  const handleSendFirebaseVerification = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setFirebaseMailSending(true);
    try {
      await sendFirebaseVerificationEmail();
      setFirebaseMailSent(true);
      setStatusMessage(
        `${email} 메일함으로 인증 링크 메일을 발송했습니다. 메일 안의 링크를 클릭한 뒤 "인증 완료 확인"을 눌러주세요.`,
      );
    } catch (err) {
      setErrorMessage(getFirebaseAuthErrorKorean(err));
    } finally {
      setFirebaseMailSending(false);
    }
  };

  const handleCheckFirebaseVerification = async () => {
    setErrorMessage(null);
    setFirebaseChecking(true);
    try {
      const reloaded = await reloadCurrentUser();
      if (reloaded?.emailVerified) {
        onVerified(reloaded.email || email);
      } else {
        setErrorMessage(
          '아직 이메일 인증 링크 확인이 완료되지 않았습니다. 받은편지함 또는 스팸함에서 링크를 클릭한 뒤 다시 눌러주세요.',
        );
      }
    } catch (err) {
      setErrorMessage(getFirebaseAuthErrorKorean(err));
    } finally {
      setFirebaseChecking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-ui-backdrop">
      <div
        className="w-full max-w-[460px] max-h-[92dvh] rounded-2xl bg-[#111824] border border-white/15 shadow-2xl overflow-hidden flex flex-col animate-ui-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#151e2c] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#1d3147] border border-[#38bdf8]/35 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-[#38f2c8]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#f8f5ee]">이메일 본인 보안 인증</h2>
              <p className="text-[11px] text-[#94a3b8]">
                모든 이메일 주소(구글·다음·카카오 등) 인증 지원
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancelAndSignOut}
            aria-label="이메일 인증 취소"
            className="w-8 h-8 rounded-lg bg-[#1d2736] hover:bg-[#2a384d] text-[#cbd5e1] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Signed-in Account Email Input (Editable when sending 6-digit code to any email) */}
          <div className="p-3.5 rounded-xl bg-[#0c121b] border border-white/10 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#94a3b8]">
                인증할 이메일 주소 (누구든 입력 가능)
              </span>
              <span className="text-[10px] text-[#38bdf8] font-semibold">
                현재 계정: {email}
              </span>
            </div>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#62e5ff]" />
              <input
                type="email"
                value={targetEmail}
                onChange={(e) => setTargetEmail(e.target.value)}
                disabled={!canUse6DigitCode && !isGoogleAccount}
                placeholder="인증 코드를 받을 이메일 입력"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#141d2b] border border-white/10 text-xs sm:text-sm font-semibold text-[#f8f5ee] focus:outline-none focus:border-[#38f2c8] disabled:opacity-75"
              />
            </div>
          </div>

          {/* 6-Digit Verification Code Section */}
          <div className="space-y-3 rounded-xl bg-[#0d1420] border border-white/10 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#e2e8f0]">방법 1 · 6자리 인증 코드 받기</span>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  canUse6DigitCode
                    ? 'bg-[#123328] text-[#5ef7d4]'
                    : 'bg-[#262c38] text-[#94a3b8]'
                }`}
              >
                {canUse6DigitCode ? '사용 가능' : '메일 서버/구글 연동 필요'}
              </span>
            </div>

            {!confirmSendOpen ? (
              <button
                type="button"
                disabled={sending || authBusy || resendWaitSeconds > 0}
                onClick={handleRequestSend}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#38f2c8] hover:bg-[#5ef7d4] disabled:bg-[#222f3c] disabled:text-[#64748b] text-[#091815] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>
                  {sending
                    ? '인증 코드 메일 발송 중...'
                    : resendWaitSeconds > 0
                      ? `인증 코드 재발송 대기 (${resendWaitSeconds}초)`
                      : codeSent
                        ? '이메일에 인증 코드 다시 보내기'
                        : '이메일에 인증 코드 보내기'}
                </span>
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-[#172334] border border-[#38bdf8]/45 space-y-2.5">
                <div className="text-xs leading-relaxed text-[#e2e8f0]">
                  <span className="font-bold text-[#67e8f9]">{cleanTargetEmail}</span> 주소로
                  6자리 랜덤 인증 코드를 발송하시겠습니까?
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmSendOpen(false)}
                    className="px-3 py-1.5 rounded-lg bg-[#202c3d] hover:bg-[#2a394e] text-xs font-semibold text-[#cbd5e1] cursor-pointer"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleConfirmSend()}
                    className="px-3.5 py-1.5 rounded-lg bg-[#38bdf8] hover:bg-[#67d2ff] text-[#081722] text-xs font-bold cursor-pointer"
                  >
                    발송 확인
                  </button>
                </div>
              </div>
            )}

            {needsGmailReauth && isGoogleAccount && (
              <button
                type="button"
                disabled={authBusy}
                onClick={onReauthGoogle}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#f8f5ee] hover:bg-white disabled:opacity-50 text-[#111827] text-xs font-bold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{authBusy ? '재연결 중...' : 'Google 재인증으로 메일 권한 연결'}</span>
              </button>
            )}

            <form onSubmit={(e) => void handleVerifySubmit(e)} className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="email-verify-code"
                  className="text-xs font-bold text-[#e2e8f0] flex items-center gap-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#facc15]" />
                  <span>6자리 인증 코드 입력</span>
                </label>
                {remainingSeconds > 0 && (
                  <span className="text-[11px] font-mono-num font-bold text-[#fbbf24]">
                    남은 시간 {formatTimer(remainingSeconds)}
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  id="email-verify-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6자리 숫자"
                  className="flex-1 px-3 py-2.5 rounded-xl bg-[#0a0f17] border border-white/15 text-center text-base font-mono-num font-bold tracking-[0.3em] text-[#f8f5ee] placeholder:text-xs placeholder:tracking-normal placeholder:font-sans placeholder:text-[#64748b] focus:outline-none focus:border-[#38f2c8]"
                />
                <button
                  type="submit"
                  disabled={verifying || !codeSent || codeInput.length !== 6}
                  className="px-4 py-2.5 rounded-xl bg-[#facc15] hover:bg-[#fde047] disabled:bg-[#252e3c] disabled:text-[#64748b] text-[#171209] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  {verifying ? '확인 중...' : '코드 인증'}
                </button>
              </div>
            </form>
          </div>

          {/* Universal Firebase Email Verification Link Fallback (Always works for ANY email domain without SMTP config) */}
          {!isFirebaseEmailVerified && (
            <div className="space-y-2.5 rounded-xl bg-[#0d1420] border border-[#38bdf8]/25 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#7dd3fc]">
                  방법 2 · 모든 이메일 즉시 인증 (구글·다음·기타 모든 이메일)
                </span>
              </div>
              <p className="text-[11px] text-[#94a3b8] leading-relaxed">
                가입하신 <span className="text-[#e2e8f0] font-semibold">{email}</span> 주소로
                공식 인증 메일을 바로 발송합니다. 메일 내 링크를 클릭한 뒤 확인을 눌러주세요.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={firebaseMailSending || authBusy}
                  onClick={() => void handleSendFirebaseVerification()}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#1d354d] hover:bg-[#264564] border border-[#38bdf8]/40 text-xs font-bold text-[#bae6fd] cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>
                    {firebaseMailSending
                      ? '발송 중...'
                      : firebaseMailSent
                        ? '인증 메일 재발송'
                        : '모든 이메일 인증 메일 보내기'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={firebaseChecking || authBusy}
                  onClick={() => void handleCheckFirebaseVerification()}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0284c7] hover:bg-[#0ea5e9] text-xs font-bold text-white cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{firebaseChecking ? '확인 중...' : '메일 인증 완료 확인'}</span>
                </button>
              </div>
            </div>
          )}

          {statusMessage && (
            <div className="p-3 rounded-xl bg-[#102922] border border-[#34d399]/35 text-xs text-[#a7f3d0] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#34d399] shrink-0 mt-0.5" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <p className="text-xs text-[#fca5a5] bg-[#2a151b] border border-[#f87171]/35 rounded-lg px-3 py-2">
              {errorMessage}
            </p>
          )}

          <button
            type="button"
            onClick={onCancelAndSignOut}
            className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#1c2432] hover:bg-[#273245] text-xs font-semibold text-[#cbd5e1] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>취소 · 로그아웃</span>
          </button>
        </div>
      </div>
    </div>
  );
};
