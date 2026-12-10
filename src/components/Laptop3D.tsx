import { motion } from 'motion/react';

interface Laptop3DProps {
  isOpen: boolean;
}

export function Laptop3D({ isOpen }: Laptop3DProps) {
  return (
    <div className="relative flex items-center justify-center w-64 h-48 sm:w-72 sm:h-52 select-none" aria-hidden="true">
      {/* Subtle cyan ambient glow behind laptop */}
      <div
        className={`absolute inset-6 rounded-full blur-2xl transition-opacity duration-500 ${
          isOpen ? 'bg-cyan-400/20 opacity-100' : 'bg-cyan-500/15 opacity-75'
        }`}
      />

      {!isOpen ? (
        /* Closed isometric cyan-rimmed laptop matching launch reference */
        <motion.svg
          key="closed-laptop"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          viewBox="0 0 280 200"
          className="relative w-full h-full drop-shadow-[0_18px_35px_rgba(6,182,212,0.22)]"
        >
          <defs>
            <linearGradient id="lidGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="55%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#0b1322" />
            </linearGradient>
            <linearGradient id="rimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#0891b2" />
            </linearGradient>
          </defs>

          {/* Bottom chassis */}
          <path
            d="M42 108 L142 52 L238 106 L138 164 Z"
            fill="#0b1322"
            stroke="#0e7490"
            strokeWidth="2"
          />
          <path
            d="M42 108 L138 164 L138 173 L42 117 Z"
            fill="#09101d"
            stroke="#0e7490"
            strokeWidth="1.5"
          />
          <path
            d="M138 164 L238 106 L238 115 L138 173 Z"
            fill="#0d172a"
            stroke="#0e7490"
            strokeWidth="1.5"
          />

          {/* Top closed lid */}
          <path
            d="M42 99 L142 43 L238 97 L138 155 Z"
            fill="url(#lidGrad)"
            stroke="url(#rimGrad)"
            strokeWidth="2.5"
          />
          {/* Subtle loopHole monogram on lid */}
          <g transform="translate(132, 92) rotate(-28) skewX(24)">
            <rect x="0" y="0" width="16" height="16" rx="4" fill="none" stroke="#22d3ee" strokeWidth="2.2" opacity="0.85" />
            <circle cx="8" cy="8" r="2.6" fill="#22d3ee" opacity="0.9" />
          </g>
        </motion.svg>
      ) : (
        /* Opened laptop with glowing code lines + red vulnerability line + warning icon */
        <motion.svg
          key="open-laptop"
          initial={{ opacity: 0.7, scale: 0.94, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          viewBox="0 0 300 215"
          className="relative w-full h-full drop-shadow-[0_20px_38px_rgba(34,211,238,0.25)]"
        >
          <defs>
            <linearGradient id="screenBg" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#08101d" />
            </linearGradient>
            <linearGradient id="baseCyan" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>

          {/* Subtle floating gears top-left */}
          <g opacity="0.55" stroke="#64748b" fill="none" strokeWidth="1.5">
            <circle cx="52" cy="48" r="10" />
            <circle cx="52" cy="48" r="4" />
            <circle cx="38" cy="144" r="6" />
          </g>

          {/* Open Screen Panel */}
          <path
            d="M54 58 L178 20 L196 112 L72 150 Z"
            fill="#0b1322"
            stroke="#22d3ee"
            strokeWidth="2.5"
          />
          <path
            d="M61 63 L173 28 L189 107 L77 142 Z"
            fill="url(#screenBg)"
          />

          {/* Glowing code lines inside screen */}
          <g transform="translate(76, 70) rotate(-17) skewX(-10)">
            <rect x="0" y="0" width="44" height="4" rx="2" fill="#38bdf8" opacity="0.85" />
            <rect x="0" y="10" width="66" height="4" rx="2" fill="#94a3b8" opacity="0.6" />
            <rect x="0" y="20" width="54" height="4" rx="2" fill="#fbbf24" opacity="0.75" />
            {/* Red vulnerability line */}
            <rect x="-4" y="28" width="84" height="10" rx="3" fill="#ef4444" opacity="0.22" />
            <rect x="0" y="31" width="72" height="4" rx="2" fill="#f87171" />
            <rect x="0" y="43" width="48" height="4" rx="2" fill="#34d399" opacity="0.85" />
            <rect x="0" y="53" width="60" height="4" rx="2" fill="#38bdf8" opacity="0.7" />
          </g>

          {/* Floating code chip */}
          <g transform="translate(30, 102)">
            <rect x="0" y="0" width="38" height="24" rx="5" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.5" />
            <text x="19" y="16" textAnchor="middle" fill="#22d3ee" fontSize="11" fontFamily="monospace" fontWeight="bold">
              {'</>'}
            </text>
          </g>

          {/* Red warning triangle floating right */}
          <motion.g
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.15, duration: 0.3 }}
            transform="translate(216, 66)"
          >
            <path d="M18 0 L36 30 L0 30 Z" fill="#ef4444" />
            <rect x="16.5" y="10" width="3" height="10" rx="1.5" fill="#ffffff" />
            <circle cx="18" cy="24.5" r="1.8" fill="#ffffff" />
          </motion.g>

          {/* Cyan Keyboard Base */}
          <path
            d="M72 150 L196 112 L262 148 L138 192 Z"
            fill="url(#baseCyan)"
            stroke="#67e8f9"
            strokeWidth="1.8"
          />
          {/* Keyboard dark inset */}
          <path
            d="M95 148 L192 119 L236 143 L139 175 Z"
            fill="#0f172a"
            opacity="0.88"
          />
          {/* Trackpad */}
          <path
            d="M158 172 L196 159 L212 168 L174 181 Z"
            fill="#0c4a6e"
            opacity="0.75"
          />
        </motion.svg>
      )}
    </div>
  );
}
