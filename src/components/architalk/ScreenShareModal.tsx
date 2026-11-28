import React, { useState } from 'react';
import {
  AppWindow,
  Globe,
  Monitor,
  Share2,
  X,
} from 'lucide-react';
import type { ArchiTalkTheme } from '../../architalk/types';

export type ScreenShareSourceType = 'screen' | 'window' | 'browser';

interface ScreenShareModalProps {
  open: boolean;
  theme: ArchiTalkTheme;
  onClose: () => void;
  onStartShare: (type: ScreenShareSourceType) => void;
}

export const ScreenShareModal: React.FC<ScreenShareModalProps> = ({
  open,
  theme,
  onClose,
  onStartShare,
}) => {
  const [activeTab, setActiveTab] = useState<ScreenShareSourceType>('screen');
  const [selectedCardIndex, setSelectedCardIndex] = useState<number>(0);

  if (!open) return null;

  const isLight = theme === 'light';

  // Discord style preview cards per tab
  const screenSources = [
    { id: 'disp_1', name: '전체 모니터 1 (Primary Display)', desc: '1920 × 1080 · 60fps 전체 화면', icon: Monitor },
    { id: 'disp_2', name: '모니터 2 (Extended Display)', desc: '보조 디스플레이 화면 공유', icon: Monitor },
  ];

  const windowSources = [
    { id: 'win_archepaw', name: 'Archepaw 3D Game Client', desc: '현재 실행 중인 브라우저 게임 창', icon: AppWindow },
    { id: 'win_browser', name: 'Google Chrome - 메인 브라우저', desc: '웹브라우저 애플리케이션 창', icon: AppWindow },
    { id: 'win_memo', name: '메모장 / 문서 편집기', desc: '텍스트 및 개발 노트 창', icon: AppWindow },
  ];

  const browserTabSources = [
    { id: 'tab_game', name: 'Archepaw — 오픈월드 액션 RPG', desc: '현재 게임 플레이 탭', icon: Globe },
    { id: 'tab_docs', name: 'LiveKit & WebRTC 문서', desc: '기술 참고 문서 탭', icon: Globe },
    { id: 'tab_chat', name: '아키톡 메신저 & 커뮤니티', desc: '소통 및 커뮤니티 탭', icon: Globe },
  ];

  const currentList =
    activeTab === 'screen'
      ? screenSources
      : activeTab === 'window'
        ? windowSources
        : browserTabSources;

  const handleConfirmShare = () => {
    onStartShare(activeTab);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/80 p-4 animate-ui-backdrop"
      onClick={onClose}
    >
      <div
        className={`w-[min(94vw,640px)] flex flex-col rounded-2xl border shadow-2xl overflow-hidden animate-ui-panel ${
          isLight
            ? 'bg-white border-slate-300 text-slate-900'
            : 'bg-[#121925] border-white/15 text-[#f8fafc]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`flex items-center justify-between px-5 py-4 border-b ${
          isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#182232] border-white/10'
        }`}>
          <div className="flex items-center gap-2.5">
            <Share2 className="w-5 h-5 text-[#38f2c8]" />
            <h2 className="text-base font-extrabold">화면 공유 대상을 선택하세요</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-black/10 cursor-pointer text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Discord Style Tabs */}
        <div className={`flex border-b px-5 pt-3 gap-2 ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#101722] border-white/10'
        }`}>
          <button
            type="button"
            onClick={() => {
              setActiveTab('screen');
              setSelectedCardIndex(0);
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold border-b-2 cursor-pointer transition-colors ${
              activeTab === 'screen'
                ? 'border-[#38f2c8] text-[#38f2c8] bg-white/5'
                : 'border-transparent opacity-70 hover:opacity-100'
            }`}
          >
            <Monitor className="w-4 h-4" />
            <span>전체 화면</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('window');
              setSelectedCardIndex(0);
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold border-b-2 cursor-pointer transition-colors ${
              activeTab === 'window'
                ? 'border-[#38f2c8] text-[#38f2c8] bg-white/5'
                : 'border-transparent opacity-70 hover:opacity-100'
            }`}
          >
            <AppWindow className="w-4 h-4" />
            <span>애플리케이션 창</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('browser');
              setSelectedCardIndex(0);
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold border-b-2 cursor-pointer transition-colors ${
              activeTab === 'browser'
                ? 'border-[#38f2c8] text-[#38f2c8] bg-white/5'
                : 'border-transparent opacity-70 hover:opacity-100'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>브라우저 탭</span>
          </button>
        </div>

        {/* Body: Cards Grid */}
        <div className="p-5 max-h-[380px] overflow-y-auto space-y-3">
          <p className="text-xs opacity-75 mb-2">
            {activeTab === 'screen'
              ? '공유할 모니터 디스플레이를 선택하세요. (브라우저 공유 창에서 최종 선택됩니다)'
              : activeTab === 'window'
                ? '공유할 특정 프로그램 창을 선택하세요. (게임, 브라우저, 문서 창 등)'
                : '공유할 브라우저 탭을 선택하세요.'}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentList.map((item, idx) => {
              const IconCmp = item.icon;
              const isSelected = selectedCardIndex === idx;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedCardIndex(idx)}
                  role="button"
                  tabIndex={0}
                  className={`group p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'border-[#38f2c8] bg-[#38f2c8]/10 shadow-[0_0_15px_rgba(56,242,200,0.25)] ring-2 ring-[#38f2c8]/50'
                      : isLight
                        ? 'bg-slate-50 border-slate-200 hover:border-slate-300'
                        : 'bg-[#172130] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      isSelected ? 'bg-[#38f2c8] text-[#0b1b17]' : 'bg-black/30 text-[#38f2c8]'
                    }`}>
                      <IconCmp className="w-5 h-5" />
                    </div>
                    {isSelected && (
                      <span className="px-2 py-0.5 rounded-full bg-[#38f2c8] text-[#0b1b17] text-[10px] font-bold">
                        선택됨
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-bold truncate">{item.name}</div>
                    <div className="text-[11px] opacity-75 truncate mt-0.5">{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className={`flex items-center justify-end gap-3 px-5 py-3.5 border-t ${
          isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#151d2a] border-white/10'
        }`}>
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              isLight ? 'bg-slate-200 hover:bg-slate-300 text-slate-800' : 'bg-white/10 hover:bg-white/20 text-slate-200'
            }`}
          >
            취소
          </button>
          <button
            type="button"
            onClick={handleConfirmShare}
            className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#38f2c8] hover:bg-[#5df7d4] text-[#0b1b17] text-xs font-extrabold cursor-pointer shadow-lg"
          >
            <Share2 className="w-4 h-4" />
            <span>화면 공유 시작</span>
          </button>
        </div>
      </div>
    </div>
  );
};
