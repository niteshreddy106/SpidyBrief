import { motion } from 'framer-motion'

/**
 * Centerpiece SpidyBrief AI Engine combining the custom-generated 3D holographic
 * neural crystal (/ai-engine-crystal.png with mix-blend-screen) and solid,
 * luminous curved Bezier light ribbons physically connecting Left -> Crystal -> Right.
 */
export function AIEngineCore({ analyzing, onAnalyze, statusCounts }) {
  return (
    <div className="relative flex flex-col items-center justify-center py-2 lg:py-0 select-none w-full">
      {/* Subtle neutral brushed-metal ambient halo behind the core */}
      <div className="pointer-events-none absolute h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.06)_0%,rgba(161,161,170,0.02)_45%,transparent_72%)] blur-xl" />

      {/* Solid luminous glowing Bezier light ribbons (desktop 3-column flow) */}
      <svg
        viewBox="0 0 360 440"
        className="pointer-events-none absolute inset-0 hidden lg:block h-full w-full overflow-visible"
        preserveAspectRatio="none"
      >
        <defs>
          <filter id="ribbonGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="leftGreenGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#22D3EE" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#818CF8" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id="leftAmberGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#818CF8" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id="rightGreenGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.25" />
            <stop offset="45%" stopColor="#34D399" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#34D399" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="rightAmberGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.25" />
            <stop offset="45%" stopColor="#FBBF24" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#FBBF24" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="rightCoralGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#818CF8" stopOpacity="0.25" />
            <stop offset="45%" stopColor="#FB7185" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#FB7185" stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Secondary silky background fiber wisps */}
        <path d="M -26 274 C 48 274, 68 232, 145 215" fill="none" stroke="rgba(56,189,248,0.22)" strokeWidth="1.2" />
        <path d="M -26 308 C 52 308, 72 246, 148 228" fill="none" stroke="rgba(251,191,36,0.18)" strokeWidth="1.2" />
        <path d="M 218 205 C 292 186, 318 112, 386 78" fill="none" stroke="rgba(52,211,153,0.18)" strokeWidth="1.2" />
        <path d="M 222 222 C 295 220, 322 216, 386 212" fill="none" stroke="rgba(251,191,36,0.18)" strokeWidth="1.2" />
        <path d="M 218 240 C 292 268, 318 332, 386 356" fill="none" stroke="rgba(251,113,133,0.18)" strokeWidth="1.2" />

        {/* Primary solid glowing incoming ribbons from Left Raw Input */}
        <motion.path
          d="M -26 258 C 46 258, 72 216, 148 206"
          fill="none"
          stroke="url(#leftGreenGrad)"
          strokeWidth="2.6"
          strokeLinecap="round"
          filter="url(#ribbonGlow)"
          animate={{ opacity: [0.75, 1, 0.75] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.path
          d="M -26 318 C 52 318, 78 244, 152 226"
          fill="none"
          stroke="url(#leftAmberGrad)"
          strokeWidth="2.5"
          strokeLinecap="round"
          filter="url(#ribbonGlow)"
          animate={{ opacity: [0.72, 1, 0.72] }}
          transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
        />

        {/* Primary solid glowing outgoing ribbons to Right Structured Brief */}
        <motion.path
          d="M 214 198 C 288 176, 312 88, 386 64"
          fill="none"
          stroke="url(#rightGreenGrad)"
          strokeWidth="2.6"
          strokeLinecap="round"
          filter="url(#ribbonGlow)"
          animate={{ opacity: [0.78, 1, 0.78] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.path
          d="M 222 216 C 292 216, 316 196, 386 192"
          fill="none"
          stroke="url(#rightAmberGrad)"
          strokeWidth="2.6"
          strokeLinecap="round"
          filter="url(#ribbonGlow)"
          animate={{ opacity: [0.75, 1, 0.75] }}
          transition={{ duration: 2.9, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
        />
        <motion.path
          d="M 216 234 C 286 258, 312 328, 386 346"
          fill="none"
          stroke="url(#rightCoralGrad)"
          strokeWidth="2.6"
          strokeLinecap="round"
          filter="url(#ribbonGlow)"
          animate={{ opacity: [0.75, 1, 0.75] }}
          transition={{ duration: 3.3, repeat: Infinity, ease: 'easeInOut', delay: 0.7 }}
        />

        {/* Animated glowing data packets traveling along incoming ribbons */}
        {[
          { d: 'M -26 258 C 46 258, 72 216, 148 206', color: '#6EE7B7', delay: 0 },
          { d: 'M -26 318 C 52 318, 78 244, 152 226', color: '#FDE68A', delay: 0.9 },
          { d: 'M 214 198 C 288 176, 312 88, 386 64', color: '#6EE7B7', delay: 0.4 },
          { d: 'M 222 216 C 292 216, 316 196, 386 192', color: '#FDE68A', delay: 1.2 },
          { d: 'M 216 234 C 286 258, 312 328, 386 346', color: '#FDA4AF', delay: 1.8 },
        ].map((pkt, i) => (
          <circle key={i} r="3.4" fill={pkt.color} opacity="0" filter="url(#ribbonGlow)">
            <animateMotion dur="2.6s" begin={`${pkt.delay}s`} repeatCount="indefinite" path={pkt.d} />
            <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.85;1" dur="2.6s" begin={`${pkt.delay}s`} repeatCount="indefinite" />
          </circle>
        ))}

        {/* Glowing node plugs on left & right card edges */}
        <circle cx="-26" cy="258" r="4.5" fill="#34D399" filter="url(#ribbonGlow)" />
        <circle cx="-26" cy="318" r="4.5" fill="#FBBF24" filter="url(#ribbonGlow)" />
        <circle cx="386" cy="64" r="4.5" fill="#34D399" filter="url(#ribbonGlow)" />
        <circle cx="386" cy="192" r="4.5" fill="#FBBF24" filter="url(#ribbonGlow)" />
        <circle cx="386" cy="346" r="4.5" fill="#FB7185" filter="url(#ribbonGlow)" />
      </svg>

      {/* Interactive 3D Holographic Crystal Image — radially masked for seamless blend */}
      <motion.button
        type="button"
        onClick={onAnalyze}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.96 }}
        title="Click to re-run SpidyBrief AI Analyzer"
        className="relative w-72 h-72 sm:w-80 sm:h-80 cursor-pointer focus:outline-none flex items-center justify-center bg-transparent mix-blend-screen"
      >
        <motion.img
          src="/ai-engine-crystal.jpg"
          alt="SpidyBrief AI Engine Holographic Neural Crystal"
          style={{
            WebkitMaskImage: 'radial-gradient(circle at center, rgba(0,0,0,1) 38%, rgba(0,0,0,0.8) 54%, rgba(0,0,0,0) 74%)',
            maskImage: 'radial-gradient(circle at center, rgba(0,0,0,1) 38%, rgba(0,0,0,0.8) 54%, rgba(0,0,0,0) 74%)',
          }}
          className="h-full w-full object-contain select-none pointer-events-none contrast-125 brightness-125 saturate-110"
          animate={
            analyzing
              ? { rotate: 360, scale: [1, 1.06, 1] }
              : { y: [0, -6, 0], scale: [1, 1.025, 1] }
          }
          transition={
            analyzing
              ? { rotate: { duration: 4, repeat: Infinity, ease: 'linear' }, scale: { duration: 1.2, repeat: Infinity } }
              : { duration: 5.5, repeat: Infinity, ease: 'easeInOut' }
          }
        />
      </motion.button>

      {/* Crisp Engine Caption */}
      <div className="relative z-10 -mt-3 text-center">
        <div className="text-[12.5px] font-bold tracking-[0.22em] text-white uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
          {analyzing ? 'Analyzing Brief…' : 'SpidyBrief AI Engine'}
        </div>
        <div className="mt-1 font-mono text-[9.5px] tracking-[0.14em] text-slate-400 uppercase">
          SpidyBrief AI Analyzer • No Silent Assumptions
        </div>
        <div className="mt-2.5 flex items-center justify-center gap-2 font-mono text-[10px]">
          <span className="rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-emerald-300">
            {statusCounts.confirmed} Verified
          </span>
          <span className="rounded-full border border-amber-500/35 bg-amber-500/12 px-2.5 py-0.5 text-amber-300">
            {statusCounts.unclear} Unclear
          </span>
          <span className="rounded-full border border-rose-500/35 bg-rose-500/12 px-2.5 py-0.5 text-rose-300">
            {statusCounts.missing} Gaps
          </span>
        </div>
      </div>
    </div>
  )
}
