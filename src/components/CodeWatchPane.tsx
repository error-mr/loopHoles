import { useRef } from 'react';
import { Download, FileDiff, Sparkles, Target } from 'lucide-react';
import { STACK_PRESETS } from '../engine/codeAnalyzer';
import type { CodeStack, LoopholeFinding, TerminalEntry } from '../engine/types';
import { TerminalOutput } from './TerminalOutput';

interface CodeWatchPaneProps {
  stack: CodeStack;
  aimText: string;
  code: string;
  findings: LoopholeFinding[];
  terminalLines: TerminalEntry[];
  aiLoading: boolean;
  aiError: string | null;
  onSelectStack: (stack: CodeStack) => void;
  onAimChange: (aim: string) => void;
  onCodeChange: (code: string) => void;
  onRunAiAudit: () => void;
  onDownloadPatch: () => void;
  onDownloadHardenedFile: () => void;
}

const STACK_KEYS: CodeStack[] = ['web-api', 'firewall', 'container', 'secrets'];

export function CodeWatchPane({
  stack,
  aimText,
  code,
  findings,
  terminalLines,
  aiLoading,
  aiError,
  onSelectStack,
  onAimChange,
  onCodeChange,
  onRunAiAudit,
  onDownloadPatch,
  onDownloadHardenedFile,
}: CodeWatchPaneProps) {
  const gutterRef = useRef<HTMLDivElement>(null);
  const flaggedLines = new Set(findings.map((f) => f.line));
  const lines = code.split('\n');

  return (
    <div className="space-y-3">
      {/* Row 1: Stack Presets + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#060A13] border border-slate-800/90 overflow-x-auto">
          {STACK_KEYS.map((key) => {
            const preset = STACK_PRESETS[key];
            const active = stack === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectStack(key)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-cyan-400/15 text-cyan-300 border border-cyan-400/30'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onRunAiAudit}
            disabled={aiLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-cyan-300 text-xs font-medium border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{aiLoading ? 'Checking...' : 'AI Deep Check'}</span>
          </button>
          <button
            type="button"
            onClick={onDownloadPatch}
            title="Download unified .patch diff"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700/80 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileDiff className="w-3.5 h-3.5" />
            <span>.patch</span>
          </button>
          <button
            type="button"
            onClick={onDownloadHardenedFile}
            title="Download hardened file"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700/80 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
        </div>
      </div>

      {/* Row 2: Full-width Pre-Code Aim Bar */}
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#060A13] border border-slate-800/90 focus-within:border-cyan-400/50">
        <Target className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
        <label htmlFor="aim-input" className="text-xs font-medium text-slate-400 whitespace-nowrap shrink-0">
          Aim:
        </label>
        <input
          id="aim-input"
          type="text"
          value={aimText}
          onChange={(e) => onAimChange(e.target.value)}
          placeholder="Describe your security goal before coding..."
          className="w-full bg-transparent text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
        />
      </div>

      {aiError && (
        <div className="px-3 py-2 rounded-lg bg-red-950/30 border border-red-500/40 text-xs text-red-300">
          {aiError}
        </div>
      )}

      {/* Split Live Code Editor + Progressive Output Terminal */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="flex flex-col rounded-xl bg-[#060A13] border border-slate-800/90 overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800/70 bg-[#090F1D]">
            <span className="text-[11px] font-mono text-slate-300 truncate">
              {STACK_PRESETS[stack].filename}
            </span>
            <span className="text-[11px] text-slate-500 whitespace-nowrap">
              {flaggedLines.size > 0
                ? `${flaggedLines.size} flagged line${flaggedLines.size > 1 ? 's' : ''}`
                : 'Clean'}
            </span>
          </div>
          <div className="flex flex-1 min-h-[190px] max-h-[260px] overflow-hidden">
            {/* Scroll-synced line gutter highlighting red lines */}
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="py-3 px-2 bg-[#070B15] border-r border-slate-800/70 font-mono text-xs sm:text-[13px] leading-relaxed text-right select-none overflow-hidden shrink-0"
            >
              {lines.map((_, idx) => {
                const ln = idx + 1;
                const isFlagged = flaggedLines.has(ln);
                return (
                  <div
                    key={ln}
                    className={`px-1 rounded ${
                      isFlagged ? 'bg-red-500/20 text-red-400 font-semibold' : 'text-slate-600'
                    }`}
                  >
                    {ln}
                  </div>
                );
              })}
            </div>
            <textarea
              aria-label="Live code and configuration editor"
              value={code}
              onChange={(e) => onCodeChange(e.target.value)}
              onScroll={(e) => {
                if (gutterRef.current) {
                  gutterRef.current.scrollTop = e.currentTarget.scrollTop;
                }
              }}
              wrap="off"
              spellCheck={false}
              className="flex-1 w-full p-3 bg-transparent font-mono text-xs sm:text-[13px] leading-relaxed text-slate-100 whitespace-pre resize-none focus:outline-none overflow-auto"
            />
          </div>
        </div>

        <TerminalOutput lines={terminalLines} title="Progressive Build & Security Output" />
      </div>
    </div>
  );
}
