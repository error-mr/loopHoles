import { useState } from 'react';
import { Bot, Check, Chrome, Copy, Download, Sparkles } from 'lucide-react';
import { AGENT_PROFILES, createChromeExtensionZip } from '../engine/chromeExtensionBundle';
import type { AgentProvider, LoopholeFinding, TerminalEntry } from '../engine/types';
import { TerminalOutput } from './TerminalOutput';

interface AgentsPaneProps {
  activeAgent: AgentProvider;
  agentCode: string;
  findings: LoopholeFinding[];
  terminalLines: TerminalEntry[];
  aiLoading: boolean;
  aiError: string | null;
  onSelectAgent: (agent: AgentProvider) => void;
  onAgentCodeChange: (code: string) => void;
  onRunAgentAiCheck: () => void;
}

export function AgentsPane({
  activeAgent,
  agentCode,
  findings,
  terminalLines,
  aiLoading,
  aiError,
  onSelectAgent,
  onAgentCodeChange,
  onRunAgentAiCheck,
}: AgentsPaneProps) {
  const [copiedCli, setCopiedCli] = useState(false);
  const currentMeta = AGENT_PROFILES.find((a) => a.id === activeAgent) ?? AGENT_PROFILES[0];

  const handleCopyCli = async () => {
    try {
      await navigator.clipboard.writeText(currentMeta.cliCommand);
      setCopiedCli(true);
      window.setTimeout(() => setCopiedCli(false), 1600);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleDownloadExtension = () => {
    const blob = createChromeExtensionZip(window.location.origin);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'loophole-chrome-extension.zip';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      {/* Agent Selector + Chrome Extension Download */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#060A13] border border-slate-800/90 overflow-x-auto">
          {AGENT_PROFILES.map((agent) => {
            const active = agent.id === activeAgent;
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => onSelectAgent(agent.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-cyan-400/15 text-cyan-300 border border-cyan-400/30'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                <span>{agent.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRunAgentAiCheck}
            disabled={aiLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-cyan-300 text-xs font-medium border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{aiLoading ? 'Reasoning...' : 'AI Smart Fix'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadExtension}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-400/15 hover:bg-cyan-400/25 text-cyan-300 text-xs font-medium border border-cyan-400/30 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Chrome className="w-3.5 h-3.5" />
            <span>Chrome Extension</span>
            <Download className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* 1-Line CLI Watch Bridge */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#060A13] border border-slate-800/90">
        <code className="text-xs font-mono text-cyan-300 truncate">
          $ {currentMeta.cliCommand}
        </code>
        <button
          type="button"
          onClick={handleCopyCli}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {copiedCli ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copiedCli ? 'Copied' : 'Copy CLI'}</span>
        </button>
      </div>

      {aiError && (
        <div className="px-3 py-2 rounded-lg bg-red-950/30 border border-red-500/40 text-xs text-red-300">
          {aiError}
        </div>
      )}

      {/* Split Agent Output Diff + Live Terminal */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="flex flex-col rounded-xl bg-[#060A13] border border-slate-800/90 overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800/70 bg-[#090F1D]">
            <span className="text-[11px] font-medium text-slate-300">
              {currentMeta.name} Live Diff / Output
            </span>
            <span className="text-[11px] text-slate-500">
              {findings.length > 0 ? `${findings.length} flagged` : 'Clean'}
            </span>
          </div>
          <textarea
            aria-label="AI coding agent output"
            value={agentCode}
            onChange={(e) => onAgentCodeChange(e.target.value)}
            spellCheck={false}
            className="w-full min-h-[190px] max-h-[260px] p-3.5 bg-transparent font-mono text-xs sm:text-[13px] leading-relaxed text-slate-100 resize-none focus:outline-none overflow-auto"
          />
        </div>

        <TerminalOutput lines={terminalLines} title="Agent & Extension Watch Stream" />
      </div>
    </div>
  );
}
