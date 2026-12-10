import { AlertTriangle, RotateCcw, ShieldCheck, Wand2 } from 'lucide-react';

interface BottomAlertBannerProps {
  variant: 'alert' | 'warning' | 'protected';
  title: string;
  subtitle: string;
  primaryLabel?: string;
  onPrimaryAction?: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
  undoLabel?: string;
  onUndoAction?: () => void;
}

export function BottomAlertBanner({
  variant,
  title,
  subtitle,
  primaryLabel,
  onPrimaryAction,
  secondaryLabel,
  onSecondaryAction,
  undoLabel,
  onUndoAction,
}: BottomAlertBannerProps) {
  const isProtected = variant === 'protected';
  const isWarning = variant === 'warning';

  const containerStyle = isProtected
    ? 'border-emerald-500/45 bg-emerald-950/20 shadow-[0_0_26px_rgba(16,185,129,0.12)]'
    : isWarning
      ? 'border-amber-500/45 bg-amber-950/20 shadow-[0_0_26px_rgba(245,158,11,0.12)]'
      : 'border-red-500/45 bg-red-950/20 shadow-[0_0_26px_rgba(239,68,68,0.14)]';

  return (
    <div
      data-testid="bottom-status-banner"
      data-status={variant}
      className={`rounded-xl border px-4 py-3.5 transition-colors duration-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${containerStyle}`}
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        {isProtected ? (
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
        ) : (
          <AlertTriangle
            className={`w-5 h-5 shrink-0 mt-0.5 sm:mt-0 ${
              isWarning ? 'text-amber-400' : 'text-red-400'
            }`}
          />
        )}
        <div className="min-w-0">
          <div className="text-sm font-semibold text-white leading-tight truncate">
            {title}
          </div>
          <p className="text-xs text-slate-300/90 mt-0.5 leading-snug">
            {subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {undoLabel && onUndoAction && (
          <button
            type="button"
            onClick={onUndoAction}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{undoLabel}</span>
          </button>
        )}
        {primaryLabel && onPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-[0_0_16px_rgba(34,211,238,0.28)]"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>{primaryLabel}</span>
          </button>
        )}
        {secondaryLabel && onSecondaryAction && (
          <button
            type="button"
            onClick={onSecondaryAction}
            className="px-3.5 py-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            {secondaryLabel}
          </button>
        )}
      </div>
    </div>
  );
}
