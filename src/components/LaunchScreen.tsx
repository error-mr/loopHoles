import { ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Laptop3D } from './Laptop3D';
import { Wordmark } from './Wordmark';
import type { FixMode } from '../engine/types';

interface LaunchScreenProps {
  isLaptopOpen: boolean;
  fixMode: FixMode;
  onLaunchClick: () => void;
  onCancelWatch: () => void;
  onAllowWatch: () => void;
  onToggleFixMode: (mode: FixMode) => void;
}

export function LaunchScreen({
  isLaptopOpen,
  fixMode,
  onLaunchClick,
  onCancelWatch,
  onAllowWatch,
  onToggleFixMode,
}: LaunchScreenProps) {
  return (
    <div className="relative flex flex-col items-center justify-center min-h-[500px] sm:min-h-[540px] px-6 py-10 overflow-hidden">
      {/* Subtle radial depth */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(6,182,212,0.08),transparent_65%)]" />

      <div className="relative z-10 flex flex-col items-center text-center">
        <Laptop3D isOpen={isLaptopOpen} />

        <div className="mt-3">
          <Wordmark size="lg" />
        </div>

        <div className="mt-6 h-11 flex items-center justify-center">
          {!isLaptopOpen && (
            <button
              type="button"
              onClick={onLaunchClick}
              className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-cyan-400 hover:bg-cyan-300 active:scale-[0.98] text-slate-950 font-semibold text-sm shadow-[0_0_24px_rgba(34,211,238,0.35)] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              <span>Launch</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Bottom-right permission prompt card matching reference image 2 */}
      <AnimatePresence>
        {isLaptopOpen && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label="Start Live Watch permission"
            className="relative sm:absolute sm:bottom-6 sm:right-6 mt-6 sm:mt-0 w-full max-w-[300px] rounded-xl bg-[#131C2E]/95 border border-slate-700/80 p-4 shadow-2xl backdrop-blur-md z-20"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-white leading-tight">
                  Start Live Watch?
                </h2>
                <p className="text-xs text-slate-400 mt-1 leading-snug">
                  Scan code, AI agents, sites & firewall as you build.
                </p>
              </div>
            </div>

            <div className="mt-3.5 flex items-center gap-2">
              <button
                type="button"
                onClick={onAllowWatch}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Allow</span>
              </button>
              <button
                type="button"
                onClick={onCancelWatch}
                className="flex-1 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-800/90 flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Patch mode</span>
              <div className="inline-flex items-center rounded-md bg-slate-900 p-0.5 border border-slate-800">
                <button
                  type="button"
                  onClick={() => onToggleFixMode('auto')}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                    fixMode === 'auto'
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Ask First
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFixMode('turbo')}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                    fixMode === 'turbo'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Turbo Auto
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
