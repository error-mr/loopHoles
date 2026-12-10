import { useRef } from 'react';
import { Download, ImagePlus, ShieldAlert, Sparkles } from 'lucide-react';
import { formatCyberCrimeEvidenceReport, SCAM_SAMPLES } from '../engine/scamAnalyzer';
import type { ScamCheckResult, TerminalEntry } from '../engine/types';
import { TerminalOutput } from './TerminalOutput';

interface ScamShieldPaneProps {
  messageText: string;
  screenshotName: string | null;
  result: ScamCheckResult;
  terminalLines: TerminalEntry[];
  aiLoading: boolean;
  aiError: string | null;
  onMessageChange: (text: string) => void;
  onScreenshotSelect: (file: File | null) => void;
  onRunAiScamCheck: () => void;
}

export function ScamShieldPane({
  messageText,
  screenshotName,
  result,
  terminalLines,
  aiLoading,
  aiError,
  onMessageChange,
  onScreenshotSelect,
  onRunAiScamCheck,
}: ScamShieldPaneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadEvidence = () => {
    const report = formatCyberCrimeEvidenceReport(messageText, result);
    const blob = new Blob([report], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'loophole-cybercrime-evidence.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      {/* Sample Chips + Screenshot Upload + AI Check */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {SCAM_SAMPLES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onMessageChange(sample.text)}
              className="px-2.5 py-1.5 rounded-lg bg-[#060A13] hover:bg-slate-800 text-slate-300 text-xs border border-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {sample.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => onScreenshotSelect(e.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ImagePlus className="w-3.5 h-3.5 text-cyan-400" />
            <span>{screenshotName ? screenshotName.slice(0, 14) : 'Upload Screenshot'}</span>
          </button>

          <button
            type="button"
            onClick={onRunAiScamCheck}
            disabled={aiLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-cyan-300 text-xs font-medium border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{aiLoading ? 'Checking...' : 'AI Deep Check'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadEvidence}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-400/15 hover:bg-cyan-400/25 text-cyan-300 text-xs font-medium border border-cyan-400/30 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Evidence</span>
          </button>
        </div>
      </div>

      {aiError && (
        <div className="px-3 py-2 rounded-lg bg-red-950/30 border border-red-500/40 text-xs text-red-300">
          {aiError}
        </div>
      )}

      {/* Split Message Input + Live Scam Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="flex flex-col rounded-xl bg-[#060A13] border border-slate-800/90 overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800/70 bg-[#090F1D]">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
              <ShieldAlert className="w-3.5 h-3.5 text-cyan-400" />
              <span>WhatsApp / SMS Message</span>
            </span>
            <span className="text-[11px] font-mono tabular-nums text-slate-400">
              Risk: {result.confidence}%
            </span>
          </div>
          <textarea
            aria-label="Suspicious WhatsApp or SMS message text"
            value={messageText}
            onChange={(e) => onMessageChange(e.target.value)}
            placeholder="Paste any suspicious WhatsApp, SMS, or phishing message here..."
            className="w-full min-h-[190px] max-h-[260px] p-3.5 bg-transparent text-xs sm:text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 resize-none focus:outline-none overflow-auto"
          />
        </div>

        <TerminalOutput lines={terminalLines} title="Scam Shield & Evidence Stream" />
      </div>
    </div>
  );
}
