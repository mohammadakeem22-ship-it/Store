import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { IndianRupee, Store } from 'lucide-react';

interface SplashLoaderProps {
  durationMs?: number;
  onComplete: () => void;
}

const FLOATING_BUBBLES = [
  { left: '10%', size: 14, delay: 0, dur: 4.4 },
  { left: '22%', size: 22, delay: 0.5, dur: 4.8 },
  { left: '36%', size: 12, delay: 0.9, dur: 4.1 },
  { left: '52%', size: 18, delay: 0.2, dur: 4.6 },
  { left: '66%', size: 26, delay: 0.7, dur: 5.0 },
  { left: '78%', size: 15, delay: 0.3, dur: 4.3 },
  { left: '88%', size: 20, delay: 1.0, dur: 4.7 },
];

const LOADING_PHASES = [
  'Opening Smart Store...',
  'Connecting real-time price sync...',
  'Preparing categories & live rates...',
  'Almost ready...',
];

export const SplashLoader: React.FC<SplashLoaderProps> = ({
  durationMs = 5000,
  onComplete,
}) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = performance.now();
    let rafId = 0;
    let finished = false;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      setProgress(pct);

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

  const phaseIndex = Math.min(
    LOADING_PHASES.length - 1,
    Math.floor((progress / 100) * LOADING_PHASES.length)
  );

  return (
    <motion.div
      key="splash-loader"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03, filter: 'blur(8px)' }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-sky-50 via-cyan-50 to-blue-100 dark:from-slate-950 dark:via-[#071a33] dark:to-[#082442] px-6 select-none"
    >
      {/* Ambient Drifting Aqua Currents */}
      <div
        aria-hidden="true"
        className="water-drift-slow absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-sky-400/25 dark:bg-sky-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="water-drift-reverse absolute -bottom-32 -right-24 w-[520px] h-[520px] rounded-full bg-cyan-400/25 dark:bg-cyan-400/15 blur-3xl"
      />

      {/* Sculpted 3D Puffy Clouds */}
      <div aria-hidden="true" className="clay-cloud-drift absolute top-14 left-[10%] w-28 h-10 rounded-full clay-cloud opacity-85 dark:opacity-40">
        <div className="absolute -top-4 left-4 w-11 h-11 rounded-full clay-cloud" />
        <div className="absolute -top-6 left-10 w-12 h-12 rounded-full clay-cloud" />
      </div>
      <div
        aria-hidden="true"
        className="clay-cloud-drift absolute top-20 right-[10%] w-32 h-11 rounded-full clay-cloud opacity-85 dark:opacity-40"
        style={{ animationDelay: '-5s' }}
      >
        <div className="absolute -top-5 left-5 w-12 h-12 rounded-full clay-cloud" />
        <div className="absolute -top-6 left-11 w-14 h-14 rounded-full clay-cloud" />
      </div>

      {/* Rising Water Droplets / Bubbles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {FLOATING_BUBBLES.map((b, idx) => (
          <motion.span
            key={idx}
            initial={{ y: '105vh', opacity: 0, scale: 0.7 }}
            animate={{
              y: '-15vh',
              opacity: [0, 0.55, 0.4, 0],
              scale: [0.7, 1, 1.08, 0.9],
            }}
            transition={{
              duration: b.dur,
              delay: b.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            style={{ left: b.left, width: b.size, height: b.size }}
            className="absolute rounded-full border border-white/60 dark:border-sky-300/30 bg-white/35 dark:bg-sky-400/15 backdrop-blur-xs shadow-sm"
          />
        ))}
      </div>

      {/* Center 3D Clay Stage Card & Brand Reveal */}
      <div className="relative z-10 clay-stage-card rounded-[2.5rem] px-7 py-9 sm:px-10 sm:py-10 flex flex-col items-center text-center max-w-sm w-full">
        <div className="relative flex items-center justify-center mb-7">
          {/* Expanding Water Ripple Rings */}
          {[0, 1, 2].map((ring) => (
            <motion.span
              key={ring}
              initial={{ scale: 0.85, opacity: 0.6 }}
              animate={{ scale: 2.05, opacity: 0 }}
              transition={{
                duration: 2.6,
                delay: ring * 0.85,
                repeat: Infinity,
                ease: 'easeOut',
              }}
              className="absolute w-24 h-24 rounded-full border-2 border-sky-400/45 dark:border-sky-400/35"
            />
          ))}

          {/* Rotating Liquid Halo */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
            className="absolute w-28 h-28 rounded-[2rem] border-2 border-dashed border-sky-400/50 dark:border-cyan-400/40"
          />

          {/* Main Floating 3D Clay Store Emblem */}
          <motion.div
            initial={{ scale: 0.6, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: [0, -6, 0] }}
            transition={{
              scale: { duration: 0.65, ease: [0.16, 1, 0.3, 1] },
              opacity: { duration: 0.5 },
              y: { duration: 2.8, repeat: Infinity, ease: 'easeInOut', delay: 0.5 },
            }}
            className="relative w-24 h-24 rounded-3xl clay-puck-blue flex items-center justify-center"
          >
            <Store className="w-11 h-11 text-white" />
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.45, type: 'spring', stiffness: 320, damping: 18 }}
              className="absolute -bottom-2 -right-2 w-9 h-9 rounded-2xl clay-puck-amber text-white flex items-center justify-center border-2 border-white dark:border-slate-900"
            >
              <IndianRupee className="w-4 h-4 stroke-[2.6]" />
            </motion.span>
          </motion.div>
        </div>

        {/* Title Reveal */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-1.5"
        >
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#2563EB] dark:text-sky-300">
            Smart Store
          </h1>
          <p className="font-display text-base sm:text-lg font-bold text-slate-700 dark:text-sky-200">
            Price Manager
          </p>
        </motion.div>

        {/* Liquid 3D Progress Bar */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.45 }}
          className="w-full mt-7 space-y-2.5"
        >
          <div className="clay-inset h-3.5 w-full rounded-full p-0.5 overflow-hidden">
            <div
              style={{ width: `${progress}%` }}
              className="h-full rounded-full btn-flow-water transition-[width] duration-75 ease-linear"
            />
          </div>

          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-sky-200/85">
            <span>{LOADING_PHASES[phaseIndex]}</span>
            <span className="font-mono-num font-bold text-[#2563EB] dark:text-sky-300">
              {Math.round(progress)}%
            </span>
          </div>
        </motion.div>
      </div>

      {/* Bottom Rising & Flowing Water Waves */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-36 sm:h-44 overflow-hidden"
      >
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
          className="absolute inset-0"
        >
          <svg
            viewBox="0 0 1440 220"
            preserveAspectRatio="none"
            className="water-wave-slide w-[128%] h-full text-sky-400/30 dark:text-sky-500/20"
          >
            <path
              fill="currentColor"
              d="M0,96 C220,170 420,25 720,95 C1020,165 1220,30 1440,95 L1440,220 L0,220 Z"
            />
          </svg>
        </motion.div>

        <motion.div
          initial={{ y: 55, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1.3, delay: 0.15, ease: 'easeOut' }}
          className="absolute inset-0"
        >
          <svg
            viewBox="0 0 1440 220"
            preserveAspectRatio="none"
            className="water-drift-reverse w-[132%] h-full text-cyan-500/25 dark:text-cyan-400/15"
          >
            <path
              fill="currentColor"
              d="M0,128 C260,55 510,185 780,120 C1050,55 1250,170 1440,115 L1440,220 L0,220 Z"
            />
          </svg>
        </motion.div>
      </div>
    </motion.div>
  );
};
