import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Inbox,
  Mail,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { apiUrl } from '../apiBase';

export interface InquiryItem {
  id: string;
  senderNickname: string;
  senderUid: string | null;
  senderProvider: string;
  senderEmail: string | null;
  category: string;
  subject: string;
  message: string;
  recipientEmail: string;
  status: 'unread' | 'read' | 'resolved' | string;
  createdAt: number;
}

interface InquiryModalProps {
  open: boolean;
  initialMode: 'compose' | 'inbox';
  onClose: () => void;
  defaultNickname: string;
  defaultEmail: string;
  isInquiryAdmin: boolean;
  getFirebaseIdToken: () => Promise<string | null>;
  onUnreadCountChange?: (count: number) => void;
}

const CATEGORIES = ['건의사항', '버그 신고', '계정/로그인', '결제/기타'] as const;

export const InquiryModal: React.FC<InquiryModalProps> = ({
  open,
  initialMode,
  onClose,
  defaultNickname,
  defaultEmail,
  isInquiryAdmin,
  getFirebaseIdToken,
  onUnreadCountChange,
}) => {
  const [mode, setMode] = useState<'compose' | 'inbox' | 'ai_chat'>(initialMode);
  const [aiMessages, setAiMessages] = useState<Array<{ role: 'user' | 'model'; content: string }>>([
    {
      role: 'model',
      content: '안녕하세요 모험가님! 아키포우(Archepaw) 공식 AI 가이드입니다. 채집, 제작법, 클래스, 몬스터, 하우징, 퀘스트 등 게임에 대해 궁금한 점을 무엇이든 물어보세요!',
    },
  ]);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const aiChatScrollRef = React.useRef<HTMLDivElement | null>(null);

  const handleSendAiMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = aiInput.trim();
    if (!prompt || aiLoading) return;

    setAiInput('');
    setAiMessages((prev) => [...prev, { role: 'user', content: prompt }]);
    setAiLoading(true);

    try {
      const res = await fetch(apiUrl('/api/archepaw-ai/chat'), {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          history: aiMessages,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        reply?: string;
        error?: string;
      };

      if (!res.ok || !data.success) {
        setAiMessages((prev) => [
          ...prev,
          { role: 'model', content: data.error || 'AI 응답을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.' },
        ]);
      } else {
        setAiMessages((prev) => [
          ...prev,
          { role: 'model', content: data.reply || '답변을 생성했습니다.' },
        ]);
      }
    } catch {
      setAiMessages((prev) => [
        ...prev,
        { role: 'model', content: '서버와 통신하는 중 오류가 발생했습니다.' },
      ]);
    } finally {
      setAiLoading(false);
      setTimeout(() => {
        aiChatScrollRef.current?.scrollTo({ top: aiChatScrollRef.current.scrollHeight, behavior: 'smooth' });
      }, 100);
    }
  };

  // Compose form state
  const [nickname, setNickname] = useState(defaultNickname);
  const [replyEmail, setReplyEmail] = useState(defaultEmail);
  const [category, setCategory] = useState<string>('건의사항');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendSuccess, setSendSuccess] = useState<string | null>(null);

  // Inbox state (monejo@naver.com only)
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [loadingInbox, setLoadingInbox] = useState(false);
  const [inboxError, setInboxError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'unread' | 'resolved'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!open) return;
    setMode(initialMode === 'inbox' && isInquiryAdmin ? 'inbox' : initialMode);
    setNickname(defaultNickname || '모험가');
    setReplyEmail(defaultEmail || '');
    setSendError(null);
    setSendSuccess(null);
    setInboxError(null);
  }, [open, initialMode, defaultNickname, defaultEmail, isInquiryAdmin]);

  const buildHeaders = useCallback(
    async (withJsonContentType: boolean): Promise<Record<string, string>> => {
      const headers: Record<string, string> = {
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (withJsonContentType) {
        headers['Content-Type'] = 'application/json';
      }
      const token = await getFirebaseIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      return headers;
    },
    [getFirebaseIdToken],
  );

  const loadInbox = useCallback(async () => {
    if (!isInquiryAdmin) return;
    setLoadingInbox(true);
    setInboxError(null);
    try {
      const headers = await buildHeaders(false);
      const res = await fetch(apiUrl('/api/inquiries'), {
        method: 'GET',
        credentials: 'same-origin',
        headers,
      });
      const data = (await res.json()) as {
        success?: boolean;
        error?: string;
        unreadCount?: number;
        inquiries?: InquiryItem[];
      };
      if (!res.ok || !data.success) {
        setInboxError(data.error || '문의 내역을 불러오지 못했습니다.');
        return;
      }
      const list = Array.isArray(data.inquiries) ? data.inquiries : [];
      setInquiries(list);
      onUnreadCountChange?.(Number(data.unreadCount || 0));
    } catch {
      setInboxError('서버와 통신하지 못했습니다.');
    } finally {
      setLoadingInbox(false);
    }
  }, [buildHeaders, isInquiryAdmin, onUnreadCountChange]);

  useEffect(() => {
    if (open && mode === 'inbox' && isInquiryAdmin) {
      void loadInbox();
    }
  }, [open, mode, isInquiryAdmin, loadInbox]);

  const filteredInquiries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return inquiries.filter((item) => {
      if (statusFilter === 'unread' && item.status !== 'unread') return false;
      if (statusFilter === 'resolved' && item.status !== 'resolved') return false;
      if (!q) return true;
      return (
        item.senderNickname.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        (item.senderEmail || '').toLowerCase().includes(q)
      );
    });
  }, [inquiries, statusFilter, searchTerm]);

  if (!open) return null;

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendError(null);
    setSendSuccess(null);

    const cleanNick = nickname.trim();
    const cleanSub = subject.trim();
    const cleanMsg = message.trim();
    if (!cleanNick) {
      setSendError('보내시는 분의 닉네임을 입력해 주세요.');
      return;
    }
    if (cleanSub.length < 2) {
      setSendError('문의 제목을 2자 이상 입력해 주세요.');
      return;
    }
    if (cleanMsg.length < 5) {
      setSendError('문의 내용을 5자 이상 자세히 입력해 주세요.');
      return;
    }

    setSending(true);
    try {
      const headers = await buildHeaders(true);
      const res = await fetch(apiUrl('/api/inquiries'), {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          nickname: cleanNick,
          replyEmail: replyEmail.trim(),
          category,
          subject: cleanSub,
          message: cleanMsg,
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        error?: string;
        recipientEmail?: string;
      };
      if (!res.ok || !data.success) {
        setSendError(data.error || '문의 접수에 실패했습니다.');
        return;
      }
      setSendSuccess(
        `문의가 ${data.recipientEmail || 'monejo@naver.com'} 계정으로 접수되었습니다. 빠른 시일 내 확인하겠습니다.`,
      );
      setSubject('');
      setMessage('');
      if (isInquiryAdmin) {
        void loadInbox();
      }
    } catch {
      setSendError('서버와 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setSending(false);
    }
  };

  const handleUpdateStatus = async (id: string, nextStatus: 'read' | 'resolved' | 'unread') => {
    try {
      const headers = await buildHeaders(true);
      const res = await fetch(apiUrl(`/api/inquiries/${encodeURIComponent(id)}`), {
        method: 'PATCH',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setInquiries((prev) => {
          const next = prev.map((it) => (it.id === id ? { ...it, status: nextStatus } : it));
          onUnreadCountChange?.(next.filter((it) => it.status === 'unread').length);
          return next;
        });
      }
    } catch {
      // ignore transient error
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    try {
      const headers = await buildHeaders(false);
      const res = await fetch(apiUrl(`/api/inquiries/${encodeURIComponent(id)}`), {
        method: 'DELETE',
        credentials: 'same-origin',
        headers,
      });
      if (res.ok) {
        setInquiries((prev) => {
          const next = prev.filter((it) => it.id !== id);
          onUnreadCountChange?.(next.filter((it) => it.status === 'unread').length);
          return next;
        });
      }
    } catch {
      // ignore transient error
    }
  };

  const providerBadgeLabel = (p: string) => {
    if (p === 'naver') return '네이버';
    if (p === 'firebase') return 'Google/이메일';
    return '게스트';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5 animate-ui-backdrop"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[640px] max-h-[90dvh] flex flex-col rounded-2xl bg-[#10161f]/98 border border-white/14 shadow-2xl overflow-hidden animate-ui-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#141c27]">
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-[#facc15]" />
            <div>
              <h2 className="text-base font-bold text-[#f8f5ee]">
                {mode === 'inbox'
                  ? '문의함 확인 (monejo@naver.com)'
                  : mode === 'ai_chat'
                    ? '아키포우 AI 가이드 (Gemini)'
                    : '개발자 1:1 문의하기'}
              </h2>
              <p className="text-[11px] text-[#94a3b8]">
                {mode === 'inbox'
                  ? '플레이어들이 보낸 문의를 닉네임·내용과 함께 확인합니다'
                  : mode === 'ai_chat'
                    ? '아키포우 게임 규칙, 제작, 클래스에 대해 AI 가이드와 즉시 대화하세요'
                    : '보낸 문의는 monejo@naver.com 계정으로 안전하게 전달됩니다'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="문의 창 닫기"
            className="w-8 h-8 rounded-lg bg-[#1c2635] hover:bg-[#273448] text-[#cbd5e1] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className={`grid ${isInquiryAdmin ? 'grid-cols-3' : 'grid-cols-2'} border-b border-white/10 bg-[#0d131c]`}>
          <button
            type="button"
            onClick={() => setMode('compose')}
            className={`py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 cursor-pointer transition-colors ${
              mode === 'compose'
                ? 'border-[#facc15] text-[#fde047] bg-[#131d2b]'
                : 'border-transparent text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>새 문의 작성</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('ai_chat')}
            className={`py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 cursor-pointer transition-colors ${
              mode === 'ai_chat'
                ? 'border-[#38f2c8] text-[#5df7d4] bg-[#131d2b]'
                : 'border-transparent text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>아키포우 AI 가이드</span>
          </button>
          {isInquiryAdmin && (
            <button
              type="button"
              onClick={() => setMode('inbox')}
              className={`py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 cursor-pointer transition-colors ${
                mode === 'inbox'
                  ? 'border-[#38bdf8] text-[#bae6fd] bg-[#131d2b]'
                  : 'border-transparent text-[#94a3b8] hover:text-[#e2e8f0]'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>문의함 ({inquiries.length})</span>
            </button>
          )}
        </div>

        {mode === 'ai_chat' ? (
          <div className="flex-1 flex flex-col min-h-0 bg-[#0f151f]">
            <div className="px-4 py-2.5 bg-[#142624] border-b border-[#38f2c8]/30 flex items-center gap-2 text-xs text-[#5df7d4]">
              <Sparkles className="w-4 h-4 shrink-0 text-[#38f2c8]" />
              <span>Gemini 기반 아키포우 전용 가이드 AI (클래스, 제작, 퀘스트, 몬스터 질문 환영!)</span>
            </div>

            <div ref={aiChatScrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {aiMessages.map((msg, i) => {
                const isUser = msg.role === 'user';
                return (
                  <div key={i} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed shadow ${
                        isUser
                          ? 'bg-[#e6b43c] text-[#17120a] rounded-br-sm font-medium'
                          : 'bg-[#182333] text-[#f1f5f9] border border-white/10 rounded-bl-sm'
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                );
              })}
              {aiLoading && (
                <div className="flex justify-start">
                  <div className="px-4 py-2 rounded-2xl bg-[#182333] border border-white/10 text-xs text-[#94a3b8] flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#38f2c8] animate-ping" />
                    <span>가이드 AI가 답변을 작성 중입니다...</span>
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleSendAiMessage} className="p-3 bg-[#131a24] border-t border-white/10 flex items-center gap-2">
              <input
                type="text"
                value={aiInput}
                maxLength={300}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="예: 초보자 추천 클래스와 장비 제작법을 알려주세요!"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#0b1017] border border-white/14 text-xs text-[#f8f5ee] focus:outline-none focus:border-[#38f2c8]"
              />
              <button
                type="submit"
                disabled={aiLoading || !aiInput.trim()}
                className="px-4 py-2.5 rounded-xl bg-[#38f2c8] hover:bg-[#5df7d4] disabled:opacity-40 text-[#0b1b17] text-xs font-extrabold cursor-pointer transition-colors shrink-0"
              >
                전송
              </button>
            </form>
          </div>
        ) : mode === 'compose' ? (
          <form onSubmit={handleSendInquiry} className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="px-3.5 py-2.5 rounded-xl bg-[#141f2d] border border-[#38bdf8]/25 text-xs text-[#bae6fd] flex items-center justify-between gap-2">
              <span>수신 계정</span>
              <span className="font-mono font-bold text-[#f8f5ee]">monejo@naver.com</span>
            </div>

            {sendError && (
              <div className="px-3.5 py-2.5 rounded-xl bg-[#2a171c] border border-[#f87171]/40 text-xs text-[#fecaca] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-[#f87171]" />
                <span>{sendError}</span>
              </div>
            )}

            {sendSuccess && (
              <div className="px-3.5 py-2.5 rounded-xl bg-[#112c24] border border-[#34d399]/40 text-xs text-[#a7f3d0] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#34d399]" />
                <span>{sendSuccess}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#e2e8f0]">보내는 닉네임</label>
                <input
                  type="text"
                  maxLength={24}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="게임 닉네임"
                  className="w-full px-3 py-2 rounded-lg bg-[#0d121a] border border-white/12 text-xs text-[#f8f5ee] focus:outline-none focus:border-[#e6b43c]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#e2e8f0]">회신받을 이메일 (선택)</label>
                <input
                  type="email"
                  maxLength={120}
                  value={replyEmail}
                  onChange={(e) => setReplyEmail(e.target.value)}
                  placeholder="example@email.com"
                  className="w-full px-3 py-2 rounded-lg bg-[#0d121a] border border-white/12 text-xs text-[#f8f5ee] focus:outline-none focus:border-[#e6b43c]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#e2e8f0]">문의 분류</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      category === cat
                        ? 'bg-[#e6b43c] text-[#17120a]'
                        : 'bg-[#17202e] text-[#cbd5e1] hover:bg-[#1f2b3d]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#e2e8f0]">제목</label>
              <input
                type="text"
                maxLength={80}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="문의 제목을 간단히 적어주세요"
                className="w-full px-3 py-2.5 rounded-lg bg-[#0d121a] border border-white/12 text-xs text-[#f8f5ee] focus:outline-none focus:border-[#e6b43c]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#e2e8f0]">상세 내용</label>
              <textarea
                rows={5}
                maxLength={1500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="발생한 현상이나 건의 내용을 자세히 적어주세요 (최대 1500자)"
                className="w-full px-3 py-2.5 rounded-lg bg-[#0d121a] border border-white/12 text-xs text-[#f8f5ee] leading-relaxed resize-y focus:outline-none focus:border-[#e6b43c]"
              />
              <div className="text-[11px] text-right text-[#64748b]">{message.length} / 1500</div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-[#1b2433] hover:bg-[#243044] text-xs font-semibold text-[#cbd5e1] cursor-pointer"
              >
                닫기
              </button>
              <button
                type="submit"
                disabled={sending}
                className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#e6b43c] hover:bg-[#f2c652] disabled:bg-[#334155] disabled:text-[#94a3b8] text-[#17120a] text-xs font-bold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sending ? '전송 중...' : '문의 보내기'}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
            {/* Inbox Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: '전체' },
                    { id: 'unread', label: '안읽음' },
                    { id: 'resolved', label: '처리완료' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      statusFilter === f.id
                        ? 'bg-[#38f2c8] text-[#091817]'
                        : 'bg-[#17202e] text-[#cbd5e1] hover:bg-[#1f2b3d]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="닉네임 · 제목 검색"
                className="w-full sm:w-48 px-3 py-1.5 rounded-lg bg-[#0d121a] border border-white/12 text-xs text-[#f8f5ee] focus:outline-none focus:border-[#38f2c8]"
              />
            </div>

            {inboxError && (
              <div className="p-3 rounded-xl bg-[#2a171c] border border-[#f87171]/40 text-xs text-[#fecaca]">
                {inboxError}
              </div>
            )}

            {loadingInbox ? (
              <div className="py-12 text-center text-xs text-[#94a3b8]">문의 내역을 불러오는 중입니다...</div>
            ) : filteredInquiries.length === 0 ? (
              <div className="py-12 text-center rounded-xl bg-[#141c27] border border-white/8 text-xs text-[#94a3b8]">
                접수된 문의가 없습니다.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredInquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className={`p-3.5 rounded-xl border space-y-2 ${
                      inq.status === 'unread'
                        ? 'bg-[#162131] border-[#38f2c8]/40'
                        : 'bg-[#141c27] border-white/10'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#e6b43c]/20 text-[#fde047] text-xs font-bold">
                          <UserIcon className="w-3 h-3" />
                          <span>{inq.senderNickname}</span>
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#1f2c3e] text-[10px] font-semibold text-[#cbd5e1]">
                          {inq.category}
                        </span>
                        <span className="text-[10px] text-[#94a3b8]">
                          {providerBadgeLabel(inq.senderProvider)}
                        </span>
                        {inq.senderEmail && (
                          <span className="text-[10px] text-[#7dd3fc] truncate max-w-[180px]">
                            {inq.senderEmail}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-[#94a3b8]">
                        <Clock className="w-3 h-3" />
                        <span>{new Date(inq.createdAt).toLocaleString('ko-KR')}</span>
                      </div>
                    </div>

                    <div className="text-sm font-bold text-[#f8f5ee]">{inq.subject}</div>
                    <p className="text-xs text-[#cbd5e1] whitespace-pre-wrap leading-relaxed bg-[#0d131c] p-2.5 rounded-lg border border-white/6">
                      {inq.message}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span
                        className={`text-[11px] font-bold ${
                          inq.status === 'unread'
                            ? 'text-[#5df7d4]'
                            : inq.status === 'resolved'
                              ? 'text-[#34d399]'
                              : 'text-[#94a3b8]'
                        }`}
                      >
                        상태:{' '}
                        {inq.status === 'unread'
                          ? '새 문의 (안읽음)'
                          : inq.status === 'resolved'
                            ? '처리 완료'
                            : '확인함'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {inq.status === 'unread' && (
                          <button
                            type="button"
                            onClick={() => void handleUpdateStatus(inq.id, 'read')}
                            className="px-2.5 py-1 rounded bg-[#1e2d40] hover:bg-[#2a3d56] text-[11px] font-semibold text-[#bae6fd] cursor-pointer"
                          >
                            읽음
                          </button>
                        )}
                        {inq.status !== 'resolved' && (
                          <button
                            type="button"
                            onClick={() => void handleUpdateStatus(inq.id, 'resolved')}
                            className="px-2.5 py-1 rounded bg-[#15352c] hover:bg-[#1c463a] text-[11px] font-semibold text-[#6ee7b7] cursor-pointer"
                          >
                            처리완료
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDeleteInquiry(inq.id)}
                          aria-label="문의 삭제"
                          className="p-1.5 rounded bg-[#281a20] hover:bg-[#3a242d] text-[#fca5a5] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
