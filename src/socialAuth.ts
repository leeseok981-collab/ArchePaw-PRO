import type { PlayHistoryEntry, SavedServerEntry, UserProfile } from './game/userConfig';
import { tx } from './i18n';
import type { NaverAuthBundle, NaverAuthUser, NaverPollResult } from './naverAuth';

export type SocialProvider = 'naver' | 'kakao' | 'discord';
export type SocialAuthUser = NaverAuthUser;
export type SocialAuthBundle = NaverAuthBundle;
export type SocialPollResult = NaverPollResult;

const CSRF_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  'X-Requested-With': 'XMLHttpRequest',
};

export async function startSocialOAuth(
  provider: SocialProvider,
  turnstileGrant: string,
  options?: { reauthenticate?: boolean; keepLoggedIn?: boolean },
): Promise<{ url: string; callbackUrl: string; pollId: string }> {
  const clientOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const res = await fetch(`/api/auth/${provider}/start`, {
    method: 'POST',
    credentials: 'include',
    headers: CSRF_HEADERS,
    body: JSON.stringify({
      turnstileGrant,
      clientOrigin,
      reauthenticate: Boolean(options?.reauthenticate),
      keepLoggedIn: options?.keepLoggedIn !== false,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    url?: string;
    callbackUrl?: string;
    pollId?: string;
    error?: string;
  };
  if (!res.ok || !data.success || !data.url || !data.pollId) {
    const providerName = provider === 'kakao' ? '카카오' : provider === 'discord' ? '디스코드' : '네이버';
    throw new Error(data.error || tx(`${providerName} 로그인 URL을 생성하지 못했습니다.`, `Failed to create ${providerName} sign-in URL.`, `${providerName}ログインURLを生成できませんでした。`));
  }
  return {
    url: data.url,
    callbackUrl: data.callbackUrl || '',
    pollId: data.pollId,
  };
}

export async function pollSocialOAuth(provider: SocialProvider, pollId: string): Promise<SocialPollResult> {
  const res = await fetch(`/api/auth/${provider}/poll?pollId=${encodeURIComponent(pollId)}`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
  });
  const data = (await res.json().catch(() => ({ status: 'pending' }))) as Partial<SocialPollResult>;
  return {
    status: data.status || 'pending',
    exchangeCode: data.exchangeCode,
    error: data.error,
    message: data.message,
  };
}

export async function exchangeSocialOAuthCode(provider: SocialProvider, exchangeCode: string): Promise<SocialAuthBundle> {
  const res = await fetch(`/api/auth/${provider}/exchange`, {
    method: 'POST',
    credentials: 'include',
    headers: CSRF_HEADERS,
    body: JSON.stringify({ exchangeCode }),
  });
  const data = (await res.json().catch(() => ({}))) as
    | ({ success?: boolean; error?: string } & Partial<SocialAuthBundle>)
    | null;
  if (!res.ok || !data?.success || !data.user) {
    const providerName = provider === 'kakao' ? '카카오' : provider === 'discord' ? '디스코드' : '네이버';
    throw new Error(data?.error || tx(`${providerName} 로그인 세션 확인에 실패했습니다.`, `Failed to verify ${providerName} login session.`, `${providerName}ログインセッションの確認に失敗しました。`));
  }
  return {
    user: data.user,
    profile: data.profile || null,
    savedServers: Array.isArray(data.savedServers) ? data.savedServers : [],
    playHistory: Array.isArray(data.playHistory) ? data.playHistory : [],
  };
}
