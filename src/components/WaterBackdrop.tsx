import React from 'react';

export const WaterBackdrop: React.FC = React.memo(() => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-gradient-to-br from-[#DCEBFF] via-[#EEF5FF] to-[#CFE6FF] dark:from-[#061121] dark:via-[#0B1C34] dark:to-[#07162B]"
      style={{ contain: 'strict' }}
    >
      {/* Pre-softened radial atmospheric glow (zero CSS blur pass) */}
      <div
        className="absolute -top-28 -left-24 w-[65vw] h-[65vw] max-w-[680px] max-h-[680px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(96,165,250,0.24) 0%, rgba(56,189,248,0.12) 45%, transparent 72%)',
        }}
      />
      <div
        className="absolute top-1/3 -right-24 w-[60vw] h-[60vw] max-w-[640px] max-h-[640px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(34,211,238,0.22) 0%, rgba(59,130,246,0.1) 45%, transparent 72%)',
        }}
      />

      {/* Sculpted 3D Puffy Clouds */}
      <div className="hidden sm:block absolute top-14 right-[8%] w-36 h-12 rounded-full clay-cloud opacity-85 dark:opacity-45">
        <div className="absolute -top-5 left-5 w-14 h-14 rounded-full clay-cloud" />
        <div className="absolute -top-7 left-12 w-16 h-16 rounded-full clay-cloud" />
      </div>

      <div className="hidden lg:block absolute top-32 left-[6%] w-28 h-10 rounded-full clay-cloud opacity-80 dark:opacity-40">
        <div className="absolute -top-4 left-4 w-11 h-11 rounded-full clay-cloud" />
        <div className="absolute -top-6 left-10 w-12 h-12 rounded-full clay-cloud" />
      </div>

      {/* Static bottom water wave ribbon */}
      <svg
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full h-36 sm:h-48 opacity-45 dark:opacity-20 text-sky-200 dark:text-sky-900"
      >
        <path
          fill="currentColor"
          d="M0,128L60,138.7C120,149,240,171,360,165.3C480,160,600,128,720,117.3C840,107,960,117,1080,133.3C1200,149,1320,171,1380,181.3L1440,192L1440,220L1380,220C1320,220,1200,220,1080,220C960,220,840,220,720,220C600,220,480,220,360,220C240,220,120,220,60,220L0,220Z"
        />
      </svg>
    </div>
  );
});
