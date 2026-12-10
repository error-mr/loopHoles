import type { ReactNode } from 'react';

interface WindowShellProps {
  children: ReactNode;
  onResetToLaunch?: () => void;
}

export function WindowShell({ children, onResetToLaunch }: WindowShellProps) {
  return (
    <div className="min-h-screen w-full bg-[#070B14] text-slate-100 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-5xl rounded-2xl bg-[#0B111E] border border-slate-800/90 shadow-[0_28px_80px_rgba(0,0,0,0.65)] overflow-hidden">
        {/* macOS-style desktop companion title bar matching reference screenshots */}
        <div className="flex items-center justify-between h-9 px-4 bg-[#171E2C] border-b border-slate-800/80 select-none">
          <div className="flex items-center gap-2 w-16">
            <button
              type="button"
              onClick={onResetToLaunch}
              aria-label="Return to launch screen"
              title="Return to launch screen"
              className="w-3 h-3 rounded-full bg-[#FF5F56] hover:brightness-110 transition cursor-pointer"
            />
            <span className="w-3 h-3 rounded-full bg-[#FFBD2E] inline-block" aria-hidden="true" />
            <span className="w-3 h-3 rounded-full bg-[#27C93F] inline-block" aria-hidden="true" />
          </div>

          <span className="text-xs font-medium text-slate-300 tracking-wide">
            loopHole v1.0
          </span>

          <div className="w-16" aria-hidden="true" />
        </div>

        {children}
      </div>
    </div>
  );
}
