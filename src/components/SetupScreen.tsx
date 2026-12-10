import { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { Wordmark } from './Wordmark';

interface SetupScreenProps {
  onComplete: () => void;
}

const CHECKLIST_ITEMS = [
  { id: 'core', label: 'Core Engine', readyAt: 32 },
  { id: 'detect', label: 'Language Auto-Detect', readyAt: 65 },
  { id: 'firewall', label: 'Firewall Guard', readyAt: 95 },
];

export function SetupScreen({ onComplete }: SetupScreenProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          window.clearInterval(timer);
          return 100;
        }
        return Math.min(100, prev + 4);
      });
    }, 45);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (progress === 100) {
      const nextTimer = window.setTimeout(() => {
        onComplete();
      }, 550);
      return () => window.clearTimeout(nextTimer);
    }
  }, [progress, onComplete]);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="flex flex-col min-h-[500px] sm:min-h-[540px]">
      {/* Top Bar matching reference image 5 */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80">
        <Wordmark />
        <span className="px-3 py-1 rounded-md bg-slate-900 border border-slate-800 text-xs text-slate-300 font-medium whitespace-nowrap shrink-0">
          {progress < 100 ? 'Setting up...' : 'Ready'}
        </span>
      </div>

      {/* Centered Circular Ring + 3-Item Checklist */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        <div className="relative w-36 h-36 flex items-center justify-center">
          <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="rgba(30, 41, 59, 0.9)"
              strokeWidth="9"
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="#22d3ee"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-[stroke-dashoffset] duration-75 drop-shadow-[0_0_12px_rgba(34,211,238,0.45)]"
            />
          </svg>
          <span className="absolute text-3xl font-bold font-mono tabular-nums text-white">
            {progress}%
          </span>
        </div>

        <p className="mt-4 text-sm text-slate-400">
          Installing tools &amp; security rules...
        </p>

        <div className="mt-6 w-full max-w-sm space-y-2.5">
          {CHECKLIST_ITEMS.map((item) => {
            const isReady = progress >= item.readyAt;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-[#0D1526] border border-slate-800/90"
              >
                <div className="flex items-center gap-3">
                  {isReady ? (
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Loader2 className="w-4 h-4 text-cyan-400 animate-spin shrink-0" />
                  )}
                  <span className="text-sm text-slate-200 font-medium">{item.label}</span>
                </div>
                <span
                  className={`text-xs font-medium ${
                    isReady ? 'text-emerald-400' : 'text-cyan-400'
                  }`}
                >
                  {isReady ? 'Ready' : 'Setting up...'}
                </span>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onComplete}
          disabled={progress < 100}
          className={`mt-6 px-6 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
            progress === 100
              ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 cursor-pointer'
              : 'bg-slate-800/80 text-slate-500 border border-slate-800 cursor-not-allowed'
          }`}
        >
          Next
        </button>
      </div>
    </div>
  );
}
