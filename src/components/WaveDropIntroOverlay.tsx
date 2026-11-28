import React, { useEffect, useState } from 'react';
import { Droplets, Waves } from 'lucide-react';

interface WaveDropIntroEvent {
  seq: number;
  title: string;
  name: string;
  subtitle: string;
}

interface WaveDropIntroOverlayProps {
  event: WaveDropIntroEvent | null;
}

export const WaveDropIntroOverlay: React.FC<WaveDropIntroOverlayProps> = ({ event }) => {
  const [activeEvent, setActiveEvent] = useState<WaveDropIntroEvent | null>(null);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!event) return;
    setActiveEvent(event);
    setExiting(false);

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 4350);

    const hideTimer = window.setTimeout(() => {
      setActiveEvent((cur) => (cur?.seq === event.seq ? null : cur));
      setExiting(false);
    }, 4850);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
    };
  }, [event]);

  if (!activeEvent) return null;

  const dismissNow = () => {
    setExiting(true);
    window.setTimeout(() => {
      setActiveEvent(null);
      setExiting(false);
    }, 260);
  };

  const dropletPositions = [
    { left: '12%', delay: '0.1s', dur: '2.4s', size: 10 },
    { left: '21%', delay: '0.45s', dur: '2.8s', size: 14 },
    { left: '31%', delay: '0.2s', dur: '2.2s', size: 8 },
    { left: '43%', delay: '0.6s', dur: '2.6s', size: 12 },
    { left: '57%', delay: '0.3s', dur: '2.5s', size: 13 },
    { left: '68%', delay: '0.5s', dur: '2.3s', size: 9 },
    { left: '79%', delay: '0.15s', dur: '2.7s', size: 14 },
    { left: '88%', delay: '0.4s', dur: '2.4s', size: 10 },
  ];

  return (
    <div
      key={activeEvent.seq}
      onClick={dismissNow}
      role="dialog"
      aria-label={`${activeEvent.title} ${activeEvent.name} 등장`}
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden select-none cursor-pointer transition-opacity duration-400 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 48%, rgba(14, 116, 144, 0.42) 0%, rgba(7, 36, 61, 0.84) 48%, rgba(3, 10, 20, 0.94) 100%)',
      }}
    >
      <style>{`
        @keyframes wdRingExpand {
          0% { transform: scale(0.35); opacity: 0; }
          25% { opacity: 0.92; }
          100% { transform: scale(2.15); opacity: 0; }
        }
        @keyframes wdHaloSpin {
          0% { transform: rotate(0deg) scale(0.86); opacity: 0; }
          20% { opacity: 0.95; }
          100% { transform: rotate(180deg) scale(1.06); opacity: 0.78; }
        }
        @keyframes wdCrestRise {
          0% { transform: translateY(28px) scale(0.6); opacity: 0; }
          35% { transform: translateY(-4px) scale(1.08); opacity: 1; }
          100% { transform: translateY(0px) scale(1); opacity: 1; }
        }
        @keyframes wdBeamSweep {
          0% { transform: scaleX(0); opacity: 0; }
          30% { transform: scaleX(1.05); opacity: 1; }
          100% { transform: scaleX(1); opacity: 0.85; }
        }
        @keyframes wdTitleReveal {
          0% { transform: translateY(22px) scale(0.92); opacity: 0; letter-spacing: 0.16em; }
          45% { transform: translateY(0px) scale(1.03); opacity: 1; letter-spacing: 0.04em; }
          100% { transform: translateY(0px) scale(1); opacity: 1; letter-spacing: 0.02em; }
        }
        @keyframes wdSubFade {
          0% { transform: translateY(14px); opacity: 0; }
          100% { transform: translateY(0px); opacity: 1; }
        }
        @keyframes wdDropletFloat {
          0% { transform: translateY(90px) scale(0.5); opacity: 0; }
          25% { opacity: 0.85; }
          100% { transform: translateY(-190px) scale(1.15); opacity: 0; }
        }
      `}</style>

      {/* Expanding Concentric Water Shockwave Rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[360px] h-[360px] sm:w-[460px] sm:h-[460px] rounded-full border-2 border-[#38bdf8]/75"
        style={{ animation: 'wdRingExpand 2.6s cubic-bezier(0.16,1,0.3,1) infinite' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[360px] h-[360px] sm:w-[460px] sm:h-[460px] rounded-full border border-[#a5f3fc]/65"
        style={{ animation: 'wdRingExpand 2.6s cubic-bezier(0.16,1,0.3,1) 0.7s infinite' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[360px] h-[360px] sm:w-[460px] sm:h-[460px] rounded-full border border-[#fde047]/45"
        style={{ animation: 'wdRingExpand 2.6s cubic-bezier(0.16,1,0.3,1) 1.4s infinite' }}
      />

      {/* Rising Water Droplets */}
      {dropletPositions.map((d, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[22%] rounded-full bg-[#7dd3fc]"
          style={{
            left: d.left,
            width: d.size,
            height: d.size,
            boxShadow: '0 0 18px rgba(56, 189, 248, 0.9)',
            animation: `wdDropletFloat ${d.dur} ease-out ${d.delay} infinite`,
          }}
        />
      ))}

      {/* Main Dramatic Boss Title Banner */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-[780px] w-full">
        {/* Rotating Sacred Water Crest */}
        <div
          className="relative flex items-center justify-center w-28 h-28 sm:w-32 sm:h-32 mb-4"
          style={{ animation: 'wdCrestRise 0.85s cubic-bezier(0.16,1,0.3,1) both' }}
        >
          <svg
            viewBox="0 0 140 140"
            className="absolute inset-0 w-full h-full"
            style={{ animation: 'wdHaloSpin 9s linear infinite' }}
            aria-hidden="true"
          >
            <circle
              cx="70"
              cy="70"
              r="60"
              fill="none"
              stroke="rgba(103,232,249,0.55)"
              strokeWidth="1.8"
              strokeDasharray="10 6"
            />
            <circle
              cx="70"
              cy="70"
              r="49"
              fill="none"
              stroke="rgba(253,224,71,0.48)"
              strokeWidth="1.4"
              strokeDasharray="4 8"
            />
            {[0, 60, 120, 180, 240, 300].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <circle
                  key={deg}
                  cx={70 + Math.cos(rad) * 60}
                  cy={70 + Math.sin(rad) * 60}
                  r="4"
                  fill="#a5f3fc"
                />
              );
            })}
          </svg>

          <svg viewBox="0 0 100 100" className="relative w-20 h-20 sm:w-24 sm:h-24" aria-hidden="true">
            <defs>
              <linearGradient id="wd-drop-grad" x1="25" y1="12" x2="75" y2="88" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ecfeff" />
                <stop offset="45%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#0369a1" />
              </linearGradient>
            </defs>
            <path
              d="M50 10 C50 10 80 44 80 64 C80 81 66.5 91 50 91 C33.5 91 20 81 20 64 C20 44 50 10 50 10 Z"
              fill="url(#wd-drop-grad)"
              stroke="#cffafe"
              strokeWidth="2.5"
            />
            <path
              d="M36 56 C36 66 42 74 50 76"
              stroke="#ffffff"
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.72"
            />
            <polygon points="50,31 56,43 50,51 44,43" fill="#fef08a" opacity="0.9" />
          </svg>
        </div>

        {/* Luminous Divider Beam */}
        <div
          aria-hidden="true"
          className="w-full max-w-[480px] h-[2px] mb-3 bg-gradient-to-r from-transparent via-[#67e8f9] to-transparent"
          style={{ animation: 'wdBeamSweep 0.75s cubic-bezier(0.16,1,0.3,1) both' }}
        />

        {/* Boss Title Kicker */}
        <div
          className="flex items-center gap-2 text-xs sm:text-sm font-bold tracking-[0.22em] text-[#7dd3fc] mb-2"
          style={{ animation: 'wdSubFade 0.65s ease-out 0.15s both' }}
        >
          <Waves className="w-4 h-4 text-[#38bdf8]" />
          <span>{activeEvent.title}</span>
          <Waves className="w-4 h-4 text-[#38bdf8]" />
        </div>

        {/* Main Boss Display Name */}
        <h1
          className="text-4xl sm:text-6xl font-extrabold tracking-tight text-[#f0fdfa] leading-none mb-3"
          style={{
            textWrap: 'balance',
            textShadow: '0 0 32px rgba(56, 189, 248, 0.75), 0 4px 18px rgba(0, 0, 0, 0.85)',
            animation: 'wdTitleReveal 0.8s cubic-bezier(0.16,1,0.3,1) 0.2s both',
          }}
        >
          {activeEvent.name}
        </h1>

        {/* Dramatic Flavor Subtitle */}
        <p
          className="text-sm sm:text-base font-medium text-[#e0f2fe] max-w-xl leading-relaxed mb-4"
          style={{
            textWrap: 'balance',
            animation: 'wdSubFade 0.75s ease-out 0.42s both',
          }}
        >
          {activeEvent.subtitle}
        </p>

        {/* Bottom Luminous Beam */}
        <div
          aria-hidden="true"
          className="w-full max-w-[480px] h-[2px] mb-4 bg-gradient-to-r from-transparent via-[#fde047]/80 to-transparent"
          style={{ animation: 'wdBeamSweep 0.85s cubic-bezier(0.16,1,0.3,1) 0.3s both' }}
        />

        {/* Clean Unboxed Metadata Line (Zero-Pill Discipline) */}
        <div
          className="flex flex-wrap items-center justify-center gap-2 text-xs text-[#bae6fd] font-mono-num mb-6"
          style={{ animation: 'wdSubFade 0.75s ease-out 0.58s both' }}
        >
          <span className="inline-flex items-center gap-1 text-[#67e8f9] font-semibold">
            <Droplets className="w-3.5 h-3.5" />
            <span>심해 수(水) 속성 수호자</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-[#fde68a] font-bold">총 27가지 파동 공격 패턴</span>
          <span aria-hidden="true">·</span>
          <span>처치 시 월륜 물 보석 획득</span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            dismissNow();
          }}
          className="px-6 py-2.5 rounded-xl bg-[#0e7490] hover:bg-[#0891b2] border border-[#67e8f9]/65 text-xs sm:text-sm font-bold text-[#f0fdfa] shadow-xl transition-colors cursor-pointer whitespace-nowrap"
          style={{ animation: 'wdSubFade 0.7s ease-out 0.75s both' }}
        >
          전투 시작
        </button>
      </div>
    </div>
  );
};
