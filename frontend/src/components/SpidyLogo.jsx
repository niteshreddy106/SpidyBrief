import { motion } from 'framer-motion'

export function SpidyLogo({ size = 34 }) {
  return (
    <motion.div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      whileHover={{ scale: 1.06, rotate: 6 }}
      transition={{ type: 'spring', stiffness: 320, damping: 20 }}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_0_12px_rgba(56,189,248,0.45)]">
        {/* Outer web octagon */}
        <polygon
          points="32,5 51,13 59,32 51,51 32,59 13,51 5,32 13,13"
          fill="rgba(15,23,42,0.85)"
          stroke="rgba(56,189,248,0.75)"
          strokeWidth="1.6"
        />
        {/* Inner web rings */}
        <polygon
          points="32,14 45,19 50,32 45,45 32,50 19,45 14,32 19,19"
          fill="none"
          stroke="rgba(148,163,184,0.4)"
          strokeWidth="1.1"
        />
        <polygon
          points="32,23 39,26 41,32 39,39 32,41 25,39 23,32 25,26"
          fill="none"
          stroke="rgba(56,189,248,0.55)"
          strokeWidth="1.1"
        />
        {/* Radial spokes */}
        {[
          [32, 5, 32, 59],
          [5, 32, 59, 32],
          [13, 13, 51, 51],
          [51, 13, 13, 51],
        ].map(([x1, y1, x2, y2], i) => (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="rgba(148,163,184,0.35)"
            strokeWidth="1"
          />
        ))}
        {/* Pulsing central node */}
        <motion.circle
          cx="32"
          cy="32"
          r="5"
          fill="#38BDF8"
          animate={{ r: [4.2, 5.4, 4.2], opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Orbiting requirement nodes */}
        <circle cx="32" cy="5" r="2.2" fill="#34D399" />
        <circle cx="59" cy="32" r="2.2" fill="#FBBF24" />
        <circle cx="32" cy="59" r="2.2" fill="#FB7185" />
        <circle cx="5" cy="32" r="2.2" fill="#38BDF8" />
      </svg>
    </motion.div>
  )
}
