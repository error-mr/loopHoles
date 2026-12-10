import { useState } from 'react';
import { Check, Copy, Download, Globe, Search } from 'lucide-react';
import { formatWebsiteOwnerReport } from '../engine/siteReport';
import type { SiteAuditResult, TerminalEntry } from '../engine/types';
import { TerminalOutput } from './TerminalOutput';

interface SiteCheckPaneProps {
  urlInput: string;
  loading: boolean;
  error: string | null;
  result: SiteAuditResult | null;
  terminalLines: TerminalEntry[];
  onUrlChange: (url: string) => void;
  onScanSite: (targetUrl?: string) => void;
}

export function SiteCheckPane({
  urlInput,
  loading,
  error,
  result,
  terminalLines,
  onUrlChange,
  onScanSite,
}: SiteCheckPaneProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyFix = async (id: string, snippet: string) => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadOwnerReport = () => {
    if (!result) return;
    const md = formatWebsiteOwnerReport(result);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `loophole-site-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      {/* URL Bar + Quick Examples */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onScanSite();
        }}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
      >
        <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg bg-[#060A13] border border-slate-800/90 focus-within:border-cyan-400/60">
          <Globe className="w-4 h-4 text-cyan-400 shrink-0" />
          <input
            aria-label="Website URL to inspect"
            type="text"
            value={urlInput}
            onChange={(e) => onUrlChange(e.target.value)}
            placeholder="https://example.com"
            className="w-full bg-transparent text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onUrlChange('https://example.com');
              onScanSite('https://example.com');
            }}
            className="px-2.5 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700/80 transition-colors cursor-pointer whitespace-nowrap"
          >
            example.com
          </button>
          <button
            type="button"
            onClick={() => {
              onUrlChange('https://httpbin.org');
              onScanSite('https://httpbin.org');
            }}
            className="px-2.5 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700/80 transition-colors cursor-pointer whitespace-nowrap"
          >
            httpbin.org
          </button>
          <button
            type="button"
            onClick={() => {
              onUrlChange('http://neverssl.com');
              onScanSite('http://neverssl.com');
            }}
            className="px-2.5 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700/80 transition-colors cursor-pointer whitespace-nowrap"
          >
            neverssl.com
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 disabled:opacity-60 text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{loading ? 'Scanning...' : 'Scan Site'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="px-3 py-2 rounded-lg bg-red-950/30 border border-red-500/40 text-xs text-red-300">
          {error}
        </div>
      )}

      {/* Split Passive Findings + Terminal */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="flex flex-col rounded-xl bg-[#060A13] border border-slate-800/90 overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800/70 bg-[#090F1D]">
            <span className="text-[11px] font-medium text-slate-300">
              {result ? `Safety Grade: ${result.grade} (${result.score}/100)` : 'Ethical Passive Audit'}
            </span>
            {result && (
              <button
                type="button"
                onClick={handleDownloadOwnerReport}
                className="inline-flex items-center gap-1 text-[11px] text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>Owner Report</span>
              </button>
            )}
          </div>

          <div className="p-3 space-y-2.5 min-h-[190px] max-h-[260px] overflow-y-auto">
            {!result && !loading && (
              <p className="text-xs text-slate-400 py-6 text-center">
                Enter any public website URL to check HTTPS, headers, cookies, and copy-pasteable fixes.
              </p>
            )}

            {loading && (
              <p className="text-xs text-cyan-300 py-6 text-center">
                Inspecting public TLS, headers, and HTML safely...
              </p>
            )}

            {result && result.findings.length === 0 && (
              <p className="text-xs text-emerald-400 py-6 text-center">
                Strong passive posture — all core security headers and HTTPS checks passed.
              </p>
            )}

            {result?.findings.map((f) => (
              <div
                key={f.id}
                className="p-2.5 rounded-lg bg-[#0B1221] border border-slate-800/80 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white truncate">
                    {f.title}
                  </span>
                  <span
                    className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                      f.severity === 'critical'
                        ? 'bg-red-500/20 text-red-300'
                        : f.severity === 'high'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {f.severity}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">{f.attackerAbuse}</p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <code className="text-[11px] font-mono text-cyan-300 truncate">
                    {f.copyFix.split('\n')[0]}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopyFix(f.id, f.copyFix)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 shrink-0 cursor-pointer"
                  >
                    {copiedId === f.id ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedId === f.id ? 'Copied' : 'Fix'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <TerminalOutput lines={terminalLines} title="Passive Site Check Stream" />
      </div>
    </div>
  );
}
