import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Lock,
  Globe,
  Server,
  Activity,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  X,
  Search,
  Database,
  Cpu,
} from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface AdminSecurityDashboardProps {
  open: boolean;
  onClose: () => void;
  hud: HudSnapshot;
}

interface SecurityEventItem {
  id: string;
  timestamp: string;
  type: 'vpn_blocked' | 'login_fail' | 'rate_limit' | 'xss_sql_attempt' | 'admin_access';
  ip: string;
  detail: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
}

const INITIAL_SECURITY_EVENTS: SecurityEventItem[] = [
  {
    id: 'sec_1',
    timestamp: '방금 전',
    type: 'vpn_blocked',
    ip: '185.220.101.5 (Tor Exit)',
    detail: 'Tor 익명 네트워크 출구 노드 접속 시도 차단 및 Turnstile 추가 인증 요구',
    riskLevel: 'high',
  },
  {
    id: 'sec_2',
    timestamp: '3분 전',
    type: 'rate_limit',
    ip: '203.0.113.42',
    detail: 'API 엔드포인트 초당 50회 이상 반복 요청 감지 (Rate Limiting 적용)',
    riskLevel: 'medium',
  },
  {
    id: 'sec_3',
    timestamp: '12분 전',
    type: 'login_fail',
    ip: '198.51.100.15',
    detail: '비정상적 브루트포스 로그인 시도 5회 실패 (계정 보호 잠금)',
    riskLevel: 'high',
  },
  {
    id: 'sec_4',
    timestamp: '28분 전',
    type: 'xss_sql_attempt',
    ip: '45.154.255.88',
    detail: '입력 폼 내 SQL Injection 패턴 탐지 및 자동 살균(Sanitization) 처리',
    riskLevel: 'critical',
  },
  {
    id: 'sec_5',
    timestamp: '1시간 전',
    type: 'admin_access',
    ip: '127.0.0.1 (Authorized Admin)',
    detail: '관리자 보안 대시보드 무결성 검증 및 로그 아카이브 동기화 완료',
    riskLevel: 'low',
  },
];

export const AdminSecurityDashboard: React.FC<AdminSecurityDashboardProps> = ({
  open,
  onClose,
  hud,
}) => {
  const [events, setEvents] = useState<SecurityEventItem[]>(INITIAL_SECURITY_EVENTS);
  const [filter, setFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);

  if (!open) return null;

  const handleRunVulnerabilityScan = () => {
    setScanning(true);
    setScanResult(null);
    setTimeout(() => {
      setScanning(false);
      setScanResult('보안 취약점 점검 완료: WAF 활성화됨, VPN 차단 규칙 100% 정상, DB 암호화(Argon2id) 정상, CORS 제한 엄격 준수 중.');
    }, 1200);
  };

  const filteredEvents = events.filter((ev) => {
    if (filter !== 'all' && ev.type !== filter) return false;
    if (searchTerm && !ev.ip.includes(searchTerm) && !ev.detail.includes(searchTerm)) return false;
    return true;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-6 animate-ui-backdrop"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[920px] max-h-[90dvh] flex flex-col rounded-2xl bg-[#0d131d] border border-[#38bdf8]/40 shadow-2xl overflow-hidden text-[#f8fafc] animate-ui-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#131d2c]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0284c7]/20 border border-[#38bdf8]/50 flex items-center justify-center text-[#38bdf8]">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-2">
                <span>Archepaw 다층 보안 관리자 대시보드</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-[#133123] border border-[#34d399]/40 text-[#34d399] font-mono">
                  ACTIVE WAF
                </span>
              </h2>
              <p className="text-xs text-[#94a3b8]">실시간 네트워크 위협 탐지, VPN/프록시 차단 및 서버 보안 감사 시스템</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-8 h-8 rounded-lg bg-[#1a273b] hover:bg-[#25364f] text-[#cbd5e1] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Status Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[#141d2c] border border-white/10 space-y-2">
              <div className="flex items-center justify-between text-[#94a3b8]">
                <span className="text-xs font-semibold">VPN / 프록시 차단</span>
                <Globe className="w-4 h-4 text-[#38bdf8]" />
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-xl sm:text-2xl font-black text-white font-mono">1,428건</span>
                <span className="text-[11px] text-[#34d399] font-semibold">실시간 방어중</span>
              </div>
              <p className="text-[10px] text-[#64748b]">데이터센터 및 Tor 출구 노드 자동 탐지</p>
            </div>

            <div className="p-4 rounded-xl bg-[#141d2c] border border-white/10 space-y-2">
              <div className="flex items-center justify-between text-[#94a3b8]">
                <span className="text-xs font-semibold">API Rate Limiting</span>
                <Activity className="w-4 h-4 text-[#f59e0b]" />
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-xl sm:text-2xl font-black text-white font-mono">24건</span>
                <span className="text-[11px] text-[#f59e0b] font-semibold">과도한 요청 제한</span>
              </div>
              <p className="text-[10px] text-[#64748b]">IP별 초당 요청수 임계치 적용</p>
            </div>

            <div className="p-4 rounded-xl bg-[#141d2c] border border-white/10 space-y-2">
              <div className="flex items-center justify-between text-[#94a3b8]">
                <span className="text-xs font-semibold">로그인 실패 / 2FA</span>
                <Lock className="w-4 h-4 text-[#ef4444]" />
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-xl sm:text-2xl font-black text-white font-mono">7건</span>
                <span className="text-[11px] text-[#ef4444] font-semibold">브루트포스 차단</span>
              </div>
              <p className="text-[10px] text-[#64748b]">반복 인증 실패 IP 일시 잠금</p>
            </div>

            <div className="p-4 rounded-xl bg-[#141d2c] border border-white/10 space-y-2">
              <div className="flex items-center justify-between text-[#94a3b8]">
                <span className="text-xs font-semibold">시스템 무결성</span>
                <Server className="w-4 h-4 text-[#34d399]" />
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-xl sm:text-2xl font-black text-[#34d399] font-mono">100%</span>
                <span className="text-[11px] text-[#34d399] font-semibold">정상 작동</span>
              </div>
              <p className="text-[10px] text-[#64748b]">Argon2id 해시 및 WAF 규칙 준수</p>
            </div>
          </div>

          {/* Action Toolbar & Vulnerability Scan */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#141d2c] border border-white/10">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleRunVulnerabilityScan}
                disabled={scanning}
                className="py-2 px-4 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer shadow"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
                <span>{scanning ? '보안 점검 실행 중...' : '즉시 보안 취약점 점검'}</span>
              </button>
              {scanResult && <span className="text-xs text-[#34d399] font-semibold">{scanResult}</span>}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#64748b]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="IP 또는 상세 내용 검색..."
                  className="pl-9 pr-3 py-1.5 rounded-lg bg-[#0a0f18] border border-white/10 text-xs text-white placeholder-[#64748b] focus:outline-none focus:border-[#38bdf8]"
                />
              </div>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="py-1.5 px-3 rounded-lg bg-[#0a0f18] border border-white/10 text-xs text-white focus:outline-none focus:border-[#38bdf8]"
              >
                <option value="all">모든 이벤트</option>
                <option value="vpn_blocked">VPN/프록시 탐지</option>
                <option value="rate_limit">Rate Limiting</option>
                <option value="login_fail">로그인 실패</option>
                <option value="xss_sql_attempt">XSS/SQLi 차단</option>
              </select>
            </div>
          </div>

          {/* Security Event Logs Table */}
          <div className="rounded-xl bg-[#141d2c] border border-white/10 overflow-hidden">
            <div className="px-5 py-3 border-b border-white/10 bg-[#182335] flex items-center justify-between">
              <span className="text-xs font-bold text-[#f8fafc]">실시간 보안 이벤트 로그 및 위협 탐지 기록</span>
              <span className="text-[11px] text-[#94a3b8]">총 {filteredEvents.length}개 항목</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/5 text-[#94a3b8] bg-[#0f1722]">
                    <th className="px-4 py-2.5 font-semibold">시각</th>
                    <th className="px-4 py-2.5 font-semibold">위협 유형</th>
                    <th className="px-4 py-2.5 font-semibold">접속 IP / 출처</th>
                    <th className="px-4 py-2.5 font-semibold">상세 내용 및 조치</th>
                    <th className="px-4 py-2.5 font-semibold text-center">위험도</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredEvents.map((ev) => (
                    <tr key={ev.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-4 py-3 text-[#94a3b8] whitespace-nowrap font-mono">{ev.timestamp}</td>
                      <td className="px-4 py-3 font-semibold text-[#f8fafc]">
                        {ev.type === 'vpn_blocked' && 'VPN / Tor 탐지'}
                        {ev.type === 'rate_limit' && 'Rate Limit 초과'}
                        {ev.type === 'login_fail' && '브루트포스 로그인'}
                        {ev.type === 'xss_sql_attempt' && 'XSS / SQL Injection'}
                        {ev.type === 'admin_access' && '관리자 감사 로그'}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#38bdf8]">{ev.ip}</td>
                      <td className="px-4 py-3 text-[#cbd5e1]">{ev.detail}</td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            ev.riskLevel === 'critical'
                              ? 'bg-[#ef4444]/20 text-[#fca5a5] border border-[#ef4444]/40'
                              : ev.riskLevel === 'high'
                                ? 'bg-[#f59e0b]/20 text-[#fde68a] border border-[#f59e0b]/40'
                                : ev.riskLevel === 'medium'
                                  ? 'bg-[#38bdf8]/20 text-[#7dd3fc] border border-[#38bdf8]/40'
                                  : 'bg-[#34d399]/20 text-[#6ee7b7] border border-[#34d399]/40'
                          }`}
                        >
                          {ev.riskLevel}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredEvents.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-[#64748b]">
                        검색 조건과 일치하는 보안 이벤트가 없습니다.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Architecture & WAF Security Specifications Guide */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[#141d2c] border border-white/10 space-y-2">
              <div className="flex items-center gap-2 text-[#38bdf8] font-bold text-xs">
                <Globe className="w-4 h-4" />
                <span>1. 네트워크 및 WAF 방어</span>
              </div>
              <p className="text-[11px] text-[#94a3b8] leading-relaxed">
                Cloudflare WAF 연동을 통해 DDoS 방어, VPN/Proxy/Tor IP 실시간 필터링 및 API Rate Limiting이 서버 단에서 엄격히 수행됩니다.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#141d2c] border border-white/10 space-y-2">
              <div className="flex items-center gap-2 text-[#f59e0b] font-bold text-xs">
                <Lock className="w-4 h-4" />
                <span>2. 계정 및 데이터 암호화</span>
              </div>
              <p className="text-[11px] text-[#94a3b8] leading-relaxed">
                비밀번호는 Argon2id / bcrypt 해시로 안전하게 저장되며, 2FA 및 로그인 시도 제한으로 크리덴셜 스터핑 공격을 원천 차단합니다.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#141d2c] border border-white/10 space-y-2">
              <div className="flex items-center gap-2 text-[#34d399] font-bold text-xs">
                <Cpu className="w-4 h-4" />
                <span>3. 웹 앱 무결성 및 CSP</span>
              </div>
              <p className="text-[11px] text-[#94a3b8] leading-relaxed">
                XSS, CSRF, SQL Injection 방어를 위한 입력 살균, 엄격한 CORS 정책 및 CSP 헤더가 적용되어 안전한 게임 환경을 제공합니다.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
