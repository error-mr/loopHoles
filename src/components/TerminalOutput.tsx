import type { TerminalEntry } from '../engine/types';

interface TerminalOutputProps {
  lines: TerminalEntry[];
  title?: string;
}

const TONE_CLASS: Record<TerminalEntry['tone'], string> = {
  muted: 'text-slate-400',
  green: 'text-emerald-400',
  red: 'text-red-400',
  cyan: 'text-cyan-300',
  amber: 'text-amber-300',
};

export function TerminalOutput({ lines, title = 'Live Output' }: TerminalOutputProps) {
  return (
    <div className="flex flex-col h-full rounded-xl bg-[#060A13] border border-slate-800/90 overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800/70 bg-[#090F1D]">
        <span className="text-[11px] font-medium text-slate-400">{title}</span>
        <span className="text-[11px] font-mono tabular-nums text-slate-500">
          {lines.length} lines
        </span>
      </div>
      <div
        className="flex-1 p-3.5 font-mono text-xs sm:text-[13px] leading-relaxed space-y-1.5 overflow-y-auto min-h-[190px] max-h-[260px]"
        data-testid="live-terminal"
      >
        {lines.map((entry) => (
          <div key={entry.id} className={`${TONE_CLASS[entry.tone]} break-words`}>
            {entry.text}
          </div>
        ))}
      </div>
    </div>
  );
}
