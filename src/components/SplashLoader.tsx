import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

interface SplashLoaderProps {
  durationMs?: number;
  onComplete: () => void;
}

const APP_LOGO_SRC =
  '/assets/aistudio/all-brandy-store-logo-online-ecommerce-website-logo-template_463091-2_70fa7689.jpg';

const LOADING_PHASES = [
  'Opening Smart Store...',
  'Connecting real-time price sync...',
  'Preparing categories & live rates...',
  'Almost ready...',
];

export const SplashLoader: React.FC<SplashLoaderProps> = ({
  durationMs = 3000,
  onComplete,
}) => {
  const [phaseIndex, setPhaseIndex] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const start = performance.now();
    let rafId = 0;
    let finished = false;
    let lastPct = -1;
    let lastPhase = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / durationMs);
      const pctInt = Math.round(ratio * 100);

      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${ratio})`;
      }
      if (pctRef.current && pctInt !== lastPct) {
        lastPct = pctInt;
        pctRef.current.textContent = `${pctInt}%`;
      }

      const nextPhase = Math.min(
        LOADING_PHASES.length - 1,
        Math.floor(ratio * LOADING_PHASES.length)
      );
      if (nextPhase !== lastPhase) {
        lastPhase = nextPhase;
        setPhaseIndex(nextPhase);
      }

      if (elapsed >= durationMs) {
        if (!finished) {
          finished = true;
          onComplete();
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [durationMs, onComplete]);

  return (
    <motion.div
      key="splash-loader"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-sky-50 via-cyan-50 to-blue-100 dark:from-slate-950 dark:via-[#071a33] dark:to-[#082442] px-6 select-none"
    >
      {/* Pre-softened radial ambient glow (no blur filter cost) */}
      <div
        aria-hidden="true"
        className="absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, transparent 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-32 -right-24 w-[520px] h-[520px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(34,211,238,0.22) 0%, transparent 70%)',
        }}
      />

      {/* Sculpted 3D Puffy Clouds */}
      <div aria-hidden="true" className="absolute top-14 left-[10%] w-28 h-10 rounded-full clay-cloud opacity-85 dark:opacity-40">
        <div className="absolute -top-4 left-4 w-11 h-11 rounded-full clay-cloud" />
        <div className="absolute -top-6 left-10 w-12 h-12 rounded-full clay-cloud" />
      </div>
      <div aria-hidden="true" className="absolute top-20 right-[10%] w-32 h-11 rounded-full clay-cloud opacity-85 dark:opacity-40">
        <div className="absolute -top-5 left-5 w-12 h-12 rounded-full clay-cloud" />
        <div className="absolute -top-6 left-11 w-14 h-14 rounded-full clay-cloud" />
      </div>

      {/* Center 3D Clay Stage Card & Brand Reveal */}
      <div className="relative z-10 clay-stage-card rounded-[2.5rem] px-7 py-9 sm:px-10 sm:py-10 flex flex-col items-center text-center max-w-sm w-full">
        <div className="relative flex items-center justify-center mb-7">
          {/* GPU-only Halo Ring */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
            className="absolute w-28 h-28 rounded-[2rem] border-2 border-dashed border-sky-400/50 dark:border-cyan-400/40 will-change-transform"
          />

          {/* Main Floating 3D Clay Store Logo */}
          <motion.div
            initial={{ scale: 0.82, opacity: 0 }}
            animate={{ scale: 1, opacity: 1, y: [0, -5, 0] }}
            transition={{
              scale: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
              opacity: { duration: 0.35 },
              y: { duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: 0.4 },
            }}
            className="relative w-24 h-24 rounded-3xl overflow-hidden bg-[#F2F2F2] border-4 border-white dark:border-slate-800 shadow-[0_12px_24px_-8px_rgba(37,99,235,0.38)] flex items-center justify-center will-change-transform"
          >
            <img
              src={APP_LOGO_SRC}
              alt="Smart Store Logo"
              className="w-full h-full object-cover"
            />
          </motion.div>
        </div>

        {/* Title Reveal */}
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#2563EB] dark:text-sky-300">
            Smart Store
          </h1>
          <p className="font-display text-base sm:text-lg font-bold text-slate-700 dark:text-sky-200">
            Price Manager
          </p>
        </div>

        {/* GPU-composited Progress Bar (zero React re-renders per frame) */}
        <div className="w-full mt-7 space-y-2.5">
          <div className="clay-inset h-3.5 w-full rounded-full p-0.5 overflow-hidden">
            <div
              ref={barRef}
              style={{ transform: 'scaleX(0)', transformOrigin: 'left center' }}
              className="w-full h-full rounded-full btn-flow-water will-change-transform"
            />
          </div>

          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-sky-200/85">
            <span>{LOADING_PHASES[phaseIndex]}</span>
            <span
              ref={pctRef}
              className="font-mono-num font-bold text-[#2563EB] dark:text-sky-300"
            >
              0%
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Water Wave Ribbon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 sm:h-40 overflow-hidden"
      >
        <svg
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          className="w-full h-full text-sky-400/25 dark:text-sky-500/20"
        >
          <path
            fill="currentColor"
            d="M0,96 C220,170 420,25 720,95 C1020,165 1220,30 1440,95 L1440,220 L0,220 Z"
          />
        </svg>
      </div>
    </motion.div>
  );
};
