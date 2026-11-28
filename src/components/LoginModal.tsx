import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Lock,
  LogIn,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import {
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import {
  auth,
  getFirebaseAuthErrorKorean,
  sendFirebaseVerificationEmail,
} from '../firebase';
import {
  exchangeNaverOAuthCode,
  type NaverAuthBundle,
  type NaverAuthUser,
  pollNaverOAuth,
  startNaverOAuth,
} from '../naverAuth';
import {
  type SocialProvider,
  exchangeSocialOAuthCode,
  pollSocialOAuth,
  startSocialOAuth,
} from '../socialAuth';
import { TurnstileWidget } from './TurnstileWidget';

interface LoginModalProps {
  open: boolean;
  initialMode?: 'login' | 'register';
  switchMode?: boolean;
  onClose: () => void;
  isOnline: boolean;
  firebaseUser: User | null;
  naverUser: NaverAuthUser | null;
  keepLoggedIn: boolean;
  onToggleKeepLoggedIn: (next: boolean) => void;
  onSignInGoogle: (intent: 'login' | 'register' | 'switch') => void;
  onNaverAuthenticated: (bundle: NaverAuthBundle) => void;
  onSwitchAccount: () => void;
  onSignOut: () => void;
  onShowToast: (msg: string) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  open,
  initialMode = 'login',
  switchMode = false,
  onClose,
  isOnline,
  firebaseUser,
  naverUser,
  keepLoggedIn,
  onToggleKeepLoggedIn,
  onSignInGoogle,
  onNaverAuthenticated,
  onSwitchAccount,
  onSignOut,
  onShowToast,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [naverBusy, setNaverBusy] = useState(false);
  const [kakaoBusy, setKakaoBusy] = useState(false);
  const [discordBusy, setDiscordBusy] = useState(false);
  const socialActiveProviderRef = useRef<SocialProvider>('naver');

  const [turnstileVerified, setTurnstileVerified] = useState(false);
  const [turnstileGrant, setTurnstileGrant] = useState<string | null>(null);
  const [turnstileVerifying, setTurnstileVerifying] = useState(false);
  const [turnstileError, setTurnstileError] = useState<string | null>(null);
  const [widgetKey, setWidgetKey] = useState(0);

  const [naverPrefetchNonce, setNaverPrefetchNonce] = useState(0);

  const naverPopupRef = useRef<Window | null>(null);
  const naverClosePollRef = useRef<number | null>(null);
  const naverServerPollRef = useRef<number | null>(null);
  const naverCompletedRef = useRef(false);
  const naverActivePollIdRef = useRef<string | null>(null);
  const prefetchedNaverRef = useRef<{
    url: string;
    pollId: string;
    grant: string;
    reauth: boolean;
    keepLoggedIn: boolean;
  } | null>(null);

  const clearNaverPopupMonitor = () => {
    if (naverClosePollRef.current !== null) {
      window.clearInterval(naverClosePollRef.current);
      naverClosePollRef.current = null;
    }
    if (naverServerPollRef.current !== null) {
      window.clearInterval(naverServerPollRef.current);
      naverServerPollRef.current = null;
    }
    naverPopupRef.current = null;
    naverActivePollIdRef.current = null;
  };

  const handleNaverPayloadRef = useRef<
    (
      data:
        | { type?: string; exchangeCode?: string; message?: string; error?: string }
        | undefined,
    ) => void
  >(() => {});

  handleNaverPayloadRef.current = (data) => {
    if (!data || typeof data.type !== 'string') return;
    if (naverCompletedRef.current) return;

    const isSuccess =
      data.type === 'NAVER_OAUTH_SUCCESS' ||
      data.type === 'KAKAO_OAUTH_SUCCESS' ||
      data.type === 'DISCORD_OAUTH_SUCCESS';
    const isError =
      data.type === 'NAVER_OAUTH_ERROR' ||
      data.type === 'KAKAO_OAUTH_ERROR' ||
      data.type === 'DISCORD_OAUTH_ERROR';

    let provider: SocialProvider = 'naver';
    if (data.type.startsWith('KAKAO_')) provider = 'kakao';
    else if (data.type.startsWith('DISCORD_')) provider = 'discord';

    const providerName = provider === 'kakao' ? '카카오' : provider === 'discord' ? '디스코드' : '네이버';

    if (isSuccess && typeof data.exchangeCode === 'string') {
      naverCompletedRef.current = true;
      const popupToClose = naverPopupRef.current;
      clearNaverPopupMonitor();
      if (popupToClose && !popupToClose.closed) {
        try {
          popupToClose.close();
        } catch {
          // ignore
        }
      }
      setNaverBusy(true);
      setErrorMsg(null);
      void exchangeSocialOAuthCode(provider, data.exchangeCode)
        .then((bundle) => {
          onNaverAuthenticated(bundle);
          const displayLabel =
            bundle.user.nickname || bundle.user.email || `${providerName} 회원`;
          setSuccessMsg(`${displayLabel}님, ${providerName} 로그인이 완료되었습니다!`);
          onShowToast(`${displayLabel}님으로 ${providerName} 로그인되었습니다.`);
          window.setTimeout(() => {
            onClose();
          }, 450);
        })
        .catch((err) => {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : `${providerName} 로그인 세션 생성 중 오류가 발생했습니다.`,
          );
          setNaverPrefetchNonce((n) => n + 1);
        })
        .finally(() => {
          setNaverBusy(false);
          setKakaoBusy(false);
          setDiscordBusy(false);
        });
    } else if (isError) {
      naverCompletedRef.current = true;
      const popupToClose = naverPopupRef.current;
      clearNaverPopupMonitor();
      if (popupToClose && !popupToClose.closed) {
        try {
          popupToClose.close();
        } catch {
          // ignore
        }
      }
      setNaverBusy(false);
      setKakaoBusy(false);
      setDiscordBusy(false);
      setSuccessMsg(null);
      setErrorMsg(data.message || `${providerName} 로그인이 취소되었거나 오류가 발생했습니다.`);
      setNaverPrefetchNonce((n) => n + 1);
    }
  };

  useEffect(() => {
    if (open) {
      setMode(initialMode);
    } else {
      setErrorMsg(null);
      setSuccessMsg(null);
      setTurnstileVerified(false);
      setTurnstileGrant(null);
      setTurnstileVerifying(false);
      setTurnstileError(null);
      setNaverBusy(false);
      prefetchedNaverRef.current = null;
      clearNaverPopupMonitor();
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (!open || !turnstileVerified || !turnstileGrant || !isOnline || firebaseUser || naverUser) {
      prefetchedNaverRef.current = null;
      return;
    }
    if (
      prefetchedNaverRef.current &&
      prefetchedNaverRef.current.grant === turnstileGrant &&
      prefetchedNaverRef.current.reauth === Boolean(switchMode) &&
      prefetchedNaverRef.current.keepLoggedIn === keepLoggedIn
    ) {
      return;
    }
    let cancelled = false;
    void startNaverOAuth(turnstileGrant, {
      reauthenticate: Boolean(switchMode),
      keepLoggedIn,
    })
      .then(({ url, pollId }) => {
        if (!cancelled) {
          prefetchedNaverRef.current = {
            url,
            pollId,
            grant: turnstileGrant,
            reauth: Boolean(switchMode),
            keepLoggedIn,
          };
        }
      })
      .catch(() => {
        if (!cancelled) {
          prefetchedNaverRef.current = null;
        }
      });
    return () => {
      cancelled = true;
    };
  }, [
    open,
    turnstileVerified,
    turnstileGrant,
    isOnline,
    firebaseUser,
    naverUser,
    switchMode,
    keepLoggedIn,
    naverPrefetchNonce,
  ]);

  useEffect(() => {
    if (!open) return;

    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin || '';
      let trusted = origin === window.location.origin;
      if (!trusted && origin) {
        try {
          const parsedOrigin = new URL(origin);
          const host = parsedOrigin.hostname.toLowerCase();
          trusted =
            host === 'archepaw-pro.ai.studio' ||
            host.endsWith('.ai.studio') ||
            host.endsWith('.run.app') ||
            host.endsWith('.web.app') ||
            host.endsWith('.firebaseapp.com') ||
            host.endsWith('.googleusercontent.com') ||
            host.endsWith('.usercontent.goog') ||
            host === 'localhost' ||
            host === '127.0.0.1';
        } catch {
          trusted = false;
        }
      }
      if (!trusted) return;

      const data = event.data as
        | { type?: string; exchangeCode?: string; message?: string; error?: string }
        | undefined;
      handleNaverPayloadRef.current(data);
    };

    window.addEventListener('message', handleMessage);

    const channels: BroadcastChannel[] = [];
    if (typeof BroadcastChannel !== 'undefined') {
      for (const chName of ['archepaw_naver_oauth', 'archepaw_social_oauth']) {
        try {
          const ch = new BroadcastChannel(chName);
          ch.onmessage = (event: MessageEvent) => {
            const data = event.data as
              | { type?: string; exchangeCode?: string; message?: string; error?: string }
              | undefined;
            handleNaverPayloadRef.current(data);
          };
          channels.push(ch);
        } catch {
          // ignore
        }
      }
    }

    return () => {
      window.removeEventListener('message', handleMessage);
      channels.forEach((ch) => {
        try {
          ch.close();
        } catch {
          // ignore
        }
      });
    };
  }, [open]);

  useEffect(() => {
    return () => {
      clearNaverPopupMonitor();
    };
  }, []);

  if (!open) return null;

  const handleTurnstileVerify = async (token: string) => {
    setTurnstileVerifying(true);
    setTurnstileError(null);
    try {
      const res = await fetch('/api/verify-turnstile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        grant?: string;
        error?: string;
      };
      if (res.ok && data?.success) {
        setTurnstileVerified(true);
        setTurnstileGrant(typeof data.grant === 'string' ? data.grant : null);
      } else {
        setTurnstileVerified(false);
        setTurnstileGrant(null);
        setTurnstileError(
          data?.error || '로그인 보안 인증 검증에 실패했습니다. 다시 시도해 주세요.',
        );
      }
    } catch {
      setTurnstileVerified(false);
      setTurnstileGrant(null);
      setTurnstileError(
        '보안 인증 서버와 통신할 수 없습니다. 네트워크를 확인한 뒤 다시 시도해 주세요.',
      );
    } finally {
      setTurnstileVerifying(false);
    }
  };

  const handleTurnstileExpire = () => {
    setTurnstileVerified(false);
    setTurnstileGrant(null);
    setTurnstileError('보안 인증이 만료되었습니다. 다시 인증해 주세요.');
  };

  const handleTurnstileError = () => {
    setTurnstileVerified(false);
    setTurnstileGrant(null);
    setTurnstileError('보안 인증 위젯 오류가 발생했습니다. 새로고침 후 다시 시도해 주세요.');
  };

  const handleResetTurnstile = () => {
    setTurnstileVerified(false);
    setTurnstileGrant(null);
    setTurnstileError(null);
    setWidgetKey((k) => k + 1);
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!turnstileVerified) {
      setErrorMsg('로그인·회원가입 전 아래 Cloudflare 보안 인증을 완료해 주세요.');
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg('이메일과 비밀번호를 모두 입력해 주세요.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('비밀번호는 6자 이상으로 입력해 주세요.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        if (isOnline) {
          await signInWithEmailAndPassword(auth, cleanEmail, password);
        } else {
          localStorage.setItem('archepaw_local_user', cleanEmail);
        }
        setSuccessMsg('로그인 보안 확인이 완료되었습니다!');
        onShowToast('이메일 로그인 완료!');
      } else {
        if (isOnline) {
          const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
          void sendFirebaseVerificationEmail(cred.user).catch(() => {
            // Verification modal also allows re-sending
          });
        } else {
          localStorage.setItem('archepaw_local_user', cleanEmail);
        }
        setSuccessMsg('회원가입 완료! 이어서 이메일 본인 인증을 진행해 주세요.');
        onShowToast('회원가입 완료! 이메일 인증창을 확인해 주세요.');
      }
      window.setTimeout(() => {
        onClose();
      }, 450);
    } catch (err) {
      setErrorMsg(getFirebaseAuthErrorKorean(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleClick = () => {
    setErrorMsg(null);
    if (!turnstileVerified) {
      setErrorMsg('Google 로그인 전 먼저 Cloudflare 보안 인증을 완료해 주세요.');
      return;
    }
    try {
      onSignInGoogle(switchMode ? 'switch' : mode);
      setSuccessMsg('Google 로그인 창을 여는 중입니다...');
    } catch (err) {
      setErrorMsg(getFirebaseAuthErrorKorean(err));
    }
  };

  const startMonitoringSocialPopup = (provider: SocialProvider, popup: Window, pollId: string) => {
    socialActiveProviderRef.current = provider;
    naverActivePollIdRef.current = pollId;

    const checkServerPoll = async () => {
      if (naverCompletedRef.current || naverActivePollIdRef.current !== pollId) return null;
      try {
        const result = await pollSocialOAuth(provider, pollId);
        if (naverCompletedRef.current || naverActivePollIdRef.current !== pollId) return null;
        if (result.status === 'success' && result.exchangeCode) {
          const successType =
            provider === 'kakao'
              ? 'KAKAO_OAUTH_SUCCESS'
              : provider === 'discord'
                ? 'DISCORD_OAUTH_SUCCESS'
                : 'NAVER_OAUTH_SUCCESS';
          handleNaverPayloadRef.current({
            type: successType,
            exchangeCode: result.exchangeCode,
          });
          return 'done' as const;
        }
        if (result.status === 'error') {
          const errorType =
            provider === 'kakao'
              ? 'KAKAO_OAUTH_ERROR'
              : provider === 'discord'
                ? 'DISCORD_OAUTH_ERROR'
                : 'NAVER_OAUTH_ERROR';
          handleNaverPayloadRef.current({
            type: errorType,
            error: result.error,
            message: result.message,
          });
          return 'done' as const;
        }
        return result.status;
      } catch {
        return null;
      }
    };

    naverServerPollRef.current = window.setInterval(() => {
      void checkServerPoll();
    }, 1300);

    const providerName = provider === 'kakao' ? '카카오' : provider === 'discord' ? '디스코드' : '네이버';

    naverClosePollRef.current = window.setInterval(() => {
      if (!popup || popup.closed) {
        if (naverClosePollRef.current !== null) {
          window.clearInterval(naverClosePollRef.current);
          naverClosePollRef.current = null;
        }
        if (naverServerPollRef.current !== null) {
          window.clearInterval(naverServerPollRef.current);
          naverServerPollRef.current = null;
        }
        if (!naverCompletedRef.current) {
          void checkServerPoll().then((outcome) => {
            if (outcome !== 'done' && !naverCompletedRef.current) {
              clearNaverPopupMonitor();
              setNaverBusy(false);
              setKakaoBusy(false);
              setDiscordBusy(false);
              setSuccessMsg(null);
              setErrorMsg(`${providerName} 로그인 창이 닫혔습니다. 다시 시도해 주세요.`);
              setNaverPrefetchNonce((n) => n + 1);
            }
          });
        }
      }
    }, 350);
  };

  const handleSocialClick = (provider: SocialProvider) => {
    socialActiveProviderRef.current = provider;
    setErrorMsg(null);
    setSuccessMsg(null);

    const providerName = provider === 'kakao' ? '카카오' : provider === 'discord' ? '디스코드' : '네이버';

    if (!isOnline) {
      setErrorMsg(`오프라인 상태에서는 ${providerName} 로그인을 사용할 수 없습니다.`);
      return;
    }
    if (!turnstileVerified || !turnstileGrant) {
      setErrorMsg(`${providerName} 로그인 전 먼저 Cloudflare 보안 인증을 완료해 주세요.`);
      return;
    }

    const prefetched =
      provider === 'naver' &&
      prefetchedNaverRef.current &&
      prefetchedNaverRef.current.grant === turnstileGrant &&
      prefetchedNaverRef.current.reauth === Boolean(switchMode) &&
      prefetchedNaverRef.current.keepLoggedIn === keepLoggedIn
        ? prefetchedNaverRef.current
        : null;
    if (provider === 'naver') {
      prefetchedNaverRef.current = null;
    }

    const width = 500;
    const height = 660;
    const screenCompat = window.screen as (Screen & { availLeft?: number; availTop?: number }) | undefined;
    const availW = window.outerWidth > 0 ? window.outerWidth : screenCompat?.availWidth || 1280;
    const availH = window.outerHeight > 0 ? window.outerHeight : screenCompat?.availHeight || 800;
    const baseX = window.outerWidth > 0 ? window.screenX : screenCompat?.availLeft || 0;
    const baseY = window.outerHeight > 0 ? window.screenY : screenCompat?.availTop || 0;
    const left = Math.max(0, Math.round(baseX + (availW - width) / 2));
    const top = Math.max(0, Math.round(baseY + (availH - height) / 2));
    const popupFeatures = `popup=yes,width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,location=yes,status=no,resizable=yes,scrollbars=yes`;

    const popup = window.open(
      prefetched ? prefetched.url : 'about:blank',
      'archepaw_social_oauth',
      popupFeatures,
    );

    if (!popup) {
      if (prefetched) {
        setNaverPrefetchNonce((n) => n + 1);
      }
      setErrorMsg('브라우저 팝업이 차단되었습니다. 팝업 차단을 해제한 뒤 다시 시도해 주세요.');
      return;
    }

    try {
      popup.focus();
    } catch {
      // ignore
    }

    clearNaverPopupMonitor();
    naverCompletedRef.current = false;
    naverPopupRef.current = popup;
    if (provider === 'kakao') setKakaoBusy(true);
    else if (provider === 'discord') setDiscordBusy(true);
    else setNaverBusy(true);

    setSuccessMsg(`${providerName} 로그인 팝업 창을 여는 중입니다...`);

    if (prefetched) {
      startMonitoringSocialPopup('naver', popup, prefetched.pollId);
      return;
    }

    try {
      popup.document.title = `${providerName} 로그인 연결 중...`;
      popup.document.body.style.background = '#0b111a';
      popup.document.body.style.color = '#f8fafc';
      popup.document.body.style.fontFamily = 'system-ui, sans-serif';
      popup.document.body.style.display = 'flex';
      popup.document.body.style.alignItems = 'center';
      popup.document.body.style.justifyContent = 'center';
      popup.document.body.style.height = '100vh';
      popup.document.body.style.margin = '0';
      const msgEl = popup.document.createElement('p');
      msgEl.textContent = `${providerName} 로그인 페이지로 이동 중...`;
      popup.document.body.replaceChildren(msgEl);
    } catch {
      // Ignore
    }

    void startSocialOAuth(provider, turnstileGrant, {
      reauthenticate: Boolean(switchMode),
      keepLoggedIn,
    })
      .then(({ url, pollId }) => {
        if (popup.closed) {
          clearNaverPopupMonitor();
          setNaverBusy(false);
          setKakaoBusy(false);
          setDiscordBusy(false);
          setSuccessMsg(null);
          setErrorMsg(`${providerName} 로그인 창이 닫혔습니다.`);
          setNaverPrefetchNonce((n) => n + 1);
          return;
        }
        popup.location.href = url;
        startMonitoringSocialPopup(provider, popup, pollId);
      })
      .catch((err) => {
        clearNaverPopupMonitor();
        setNaverBusy(false);
        setKakaoBusy(false);
        setDiscordBusy(false);
        setSuccessMsg(null);
        try {
          popup.close();
        } catch {
          // ignore
        }
        setErrorMsg(
          err instanceof Error ? err.message : `${providerName} 로그인을 시작하지 못했습니다.`,
        );
        setNaverPrefetchNonce((n) => n + 1);
      });
  };

  const handleNaverClick = () => handleSocialClick('naver');
  const handleKakaoClick = () => handleSocialClick('kakao');
  const handleDiscordClick = () => handleSocialClick('discord');

  const activeAccount = firebaseUser || naverUser;
  const activeAccountTitle = firebaseUser
    ? firebaseUser.email || firebaseUser.displayName || 'Google / 이메일 계정'
    : naverUser
      ? naverUser.nickname || naverUser.email || '네이버 회원'
      : '';
  const activeAccountSubtitle = firebaseUser
    ? '보안 인증 완료 · 로그인 상태 유지 중'
    : naverUser
      ? `네이버 계정 연동됨${naverUser.email ? ` · ${naverUser.email}` : ''} · 로그인 상태 유지 중`
      : '';

  const actionsBlocked = busy || naverBusy || kakaoBusy || discordBusy || turnstileVerifying || !turnstileVerified;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-ui-backdrop"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] max-h-[92dvh] rounded-2xl bg-[#0f1722] border border-[#38bdf8]/35 shadow-2xl overflow-hidden flex flex-col animate-ui-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#141f2e] shrink-0">
          <div className="flex items-center gap-2.5">
            {switchMode ? (
              <ArrowLeftRight className="w-5 h-5 text-[#38bdf8]" />
            ) : (
              <LogIn className="w-5 h-5 text-[#38bdf8]" />
            )}
            <h2 className="text-base font-bold text-[#f8fafc]">
              {activeAccount
                ? '아키포우 계정 관리'
                : switchMode
                  ? '다른 계정으로 전환'
                  : mode === 'login'
                    ? '아키포우 로그인'
                    : '아키포우 회원가입'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-8 h-8 rounded-lg bg-[#1a2738] hover:bg-[#23354c] text-[#cbd5e1] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          {activeAccount ? (
            <div className="space-y-4 text-center py-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#142338] border-2 border-[#38bdf8] flex items-center justify-center text-[#38bdf8] shadow-lg overflow-hidden">
                {naverUser?.profileImage ? (
                  <img
                    src={naverUser.profileImage}
                    alt="네이버 프로필"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <UserCheck className="w-8 h-8" />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#f8fafc]">{activeAccountTitle}</p>
                <p className="text-xs text-[#34d399] font-semibold">
                  {keepLoggedIn
                    ? activeAccountSubtitle
                    : '보안 인증 완료 · 현재 세션만 로그인 유지 중'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setTurnstileVerified(false);
                    setTurnstileGrant(null);
                    setWidgetKey((k) => k + 1);
                    onSwitchAccount();
                  }}
                  className="py-3 rounded-xl bg-[#0284c7]/20 hover:bg-[#0284c7]/35 border border-[#38bdf8]/45 text-[#7dd3fc] font-bold text-xs sm:text-sm transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                  <span>계정 전환</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTurnstileVerified(false);
                    setTurnstileGrant(null);
                    setWidgetKey((k) => k + 1);
                    onSignOut();
                    onClose();
                  }}
                  className="py-3 rounded-xl bg-[#dc2626]/20 hover:bg-[#dc2626]/30 border border-[#dc2626]/50 text-[#fca5a5] font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  로그아웃
                </button>
              </div>
            </div>
          ) : (
            <>
              {switchMode && (
                <div className="p-3 rounded-xl bg-[#102438] border border-[#38bdf8]/35 flex items-center gap-2 text-xs text-[#bae6fd]">
                  <ArrowLeftRight className="w-4 h-4 shrink-0 text-[#38bdf8]" />
                  <span>
                    계정 전환 모드입니다. Google·네이버·이메일 중 사용할 새 계정을 선택해 로그인하세요.
                  </span>
                </div>
              )}
              {/* Tab selector */}
              <div className="grid grid-cols-2 p-1 rounded-xl bg-[#141f2e] border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg(null);
                  }}
                  className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[#38bdf8] text-[#070b12] shadow'
                      : 'text-[#94a3b8] hover:text-white'
                  }`}
                >
                  로그인
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg(null);
                  }}
                  className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    mode === 'register'
                      ? 'bg-[#38bdf8] text-[#070b12] shadow'
                      : 'text-[#94a3b8] hover:text-white'
                  }`}
                >
                  회원가입
                </button>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-[#3b1515] border border-[#ef4444]/40 flex items-center gap-2 text-xs text-[#fca5a5]">
                  <AlertCircle className="w-4 h-4 shrink-0 text-[#ef4444]" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-3 rounded-xl bg-[#133123] border border-[#34d399]/40 flex items-center gap-2 text-xs text-[#6ee7b7]">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#34d399]" />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* Cloudflare Turnstile Security Verification Box (Required for Login & Signup) */}
              <div className="rounded-xl bg-[#0a1019] border border-white/10 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[#e2e8f0]">
                    <ShieldCheck
                      className={`w-4 h-4 ${
                        turnstileVerified ? 'text-[#34d399]' : 'text-[#38bdf8]'
                      }`}
                    />
                    <span>로그인 · 회원가입 보안 인증 (필수)</span>
                  </span>
                  {turnstileVerified ? (
                    <span className="text-[11px] font-bold text-[#34d399]">인증 완료</span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResetTurnstile}
                      className="flex items-center gap-1 text-[11px] text-[#94a3b8] hover:text-white cursor-pointer"
                      title="보안 위젯 새로고침"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>새로고침</span>
                    </button>
                  )}
                </div>

                <TurnstileWidget
                  key={widgetKey}
                  siteKey="0x4AAAAAAGVhDFeoBm-VYx_T"
                  onVerify={(tkn) => void handleTurnstileVerify(tkn)}
                  onExpire={handleTurnstileExpire}
                  onError={handleTurnstileError}
                />

                {turnstileVerifying && (
                  <p className="text-[11px] text-center text-[#7dd3fc] animate-pulse">
                    서버에서 보안 인증 토큰을 검증하는 중...
                  </p>
                )}
                {!turnstileVerified && !turnstileVerifying && !turnstileError && (
                  <p className="text-[11px] text-center text-[#94a3b8]">
                    위 보안 인증을 완료해야 로그인 및 회원가입이 활성화됩니다.
                  </p>
                )}
                {turnstileError && (
                  <p className="text-[11px] text-center text-[#fca5a5]">{turnstileError}</p>
                )}
              </div>

              {/* Email & Password Form */}
              <form onSubmit={handleEmailAuth} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#cbd5e1] block">
                    이메일 주소 (모든 이메일 가능)
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748b]" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="example@gmail.com 등 모든 이메일"
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#141f2e] border border-white/10 text-xs sm:text-sm text-[#f8fafc] placeholder-[#64748b] focus:outline-none focus:border-[#38bdf8]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#cbd5e1] block">
                    비밀번호 (6자 이상)
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748b]" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      minLength={6}
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#141f2e] border border-white/10 text-xs sm:text-sm text-[#f8fafc] placeholder-[#64748b] focus:outline-none focus:border-[#38bdf8]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={actionsBlocked}
                  className={`w-full py-3 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 ${
                    actionsBlocked
                      ? 'bg-[#1e293b] text-[#64748b] border border-white/5 cursor-not-allowed'
                      : 'bg-gradient-to-r from-[#0284c7] to-[#38bdf8] hover:brightness-110 text-white shadow-lg shadow-[#0284c7]/25 cursor-pointer'
                  }`}
                >
                  <LogIn className="w-4 h-4" />
                  <span>
                    {mode === 'login' ? '이메일로 로그인하기' : '이메일로 회원가입 후 인증하기'}
                  </span>
                </button>
              </form>

              <div className="relative flex py-0.5 items-center">
                <div className="flex-grow border-t border-white/10" />
                <span className="flex-shrink mx-3 text-[11px] text-[#64748b]">
                  간편 계정 로그인 / 회원가입
                </span>
                <div className="flex-grow border-t border-white/10" />
              </div>

              {/* Social Login Buttons: Row 1 [Google / Naver], Row 2 [Kakao / Discord] */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleGoogleClick}
                  disabled={actionsBlocked}
                  className={`w-full h-10 py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow whitespace-nowrap ${
                    actionsBlocked
                      ? 'bg-[#1e293b] text-[#64748b] cursor-not-allowed'
                      : 'bg-white hover:bg-slate-100 text-slate-800 cursor-pointer'
                  }`}
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.19v3.15C3.17 21.3 7.21 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.27c-.25-.72-.38-1.5-.38-2.27s.13-1.55.38-2.27V6.58H1.19C.43 8.12 0 9.87 0 12s.43 3.88 1.19 5.42l4.09-3.15z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.21 0 3.17 2.7 1.19 6.58l4.09 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                    />
                  </svg>
                  <span>구글 로그인</span>
                </button>

                <button
                  type="button"
                  onClick={handleNaverClick}
                  disabled={actionsBlocked}
                  className={`w-full h-10 py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow whitespace-nowrap ${
                    actionsBlocked
                      ? 'bg-[#1e293b] text-[#64748b] cursor-not-allowed'
                      : 'bg-[#03C75A] hover:bg-[#02b351] text-white cursor-pointer'
                  }`}
                >
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M16.273 12.845 7.376 0H0v24h7.727V11.155L16.624 24H24V0h-7.727z"
                    />
                  </svg>
                  <span>{naverBusy ? '연결 중...' : '네이버 로그인'}</span>
                </button>

                {/* Kakao (Under Google) */}
                <button
                  type="button"
                  onClick={handleKakaoClick}
                  disabled={actionsBlocked}
                  className={`w-full h-10 py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow whitespace-nowrap ${
                    actionsBlocked
                      ? 'bg-[#1e293b] text-[#64748b] cursor-not-allowed'
                      : 'bg-[#FEE500] hover:bg-[#fedd00] text-[#191919] cursor-pointer'
                  }`}
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 3c-5.523 0-10 3.582-10 8 0 2.868 1.905 5.38 4.779 6.758l-1.22 4.492c-.114.417.346.753.693.504l5.228-3.48c.17.014.346.026.52.026 5.523 0 10-3.582 10-8s-4.477-8-10-8z" />
                  </svg>
                  <span>{kakaoBusy ? '연결 중...' : '카카오 로그인'}</span>
                </button>

                {/* Discord (Under Naver) */}
                <button
                  type="button"
                  onClick={handleDiscordClick}
                  disabled={actionsBlocked}
                  className={`w-full h-10 py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow whitespace-nowrap ${
                    actionsBlocked
                      ? 'bg-[#1e293b] text-[#64748b] cursor-not-allowed'
                      : 'bg-[#5865F2] hover:bg-[#4752c4] text-white cursor-pointer'
                  }`}
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
                  </svg>
                  <span>{discordBusy ? '연결 중...' : '디스코드 로그인'}</span>
                </button>
              </div>

              {/* Keep Logged In Switch */}
              <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-[#0a1019] border border-white/8">
                <div className="flex items-center gap-2 text-xs text-[#cbd5e1]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                  <span className="font-semibold">로그인 유지</span>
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
                <button
                  type="button"
                  role="switch"
                  aria-checked={keepLoggedIn}
                  aria-label="로그인 유지 스위치"
                  onClick={() => onToggleKeepLoggedIn(!keepLoggedIn)}
                  className={`relative inline-flex h-5 w-10 shrink-0 items-center rounded-full border transition-colors duration-200 cursor-pointer ${
                    keepLoggedIn
                      ? 'bg-[#10b981] border-[#34d399]/70'
                      : 'bg-[#1f2937] border-white/15'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-200 ${
                      keepLoggedIn ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
