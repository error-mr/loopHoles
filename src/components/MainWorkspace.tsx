import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  analyzeCodeAndAim,
  applyLoopholePatch,
  buildProgressiveOutput,
  createUnifiedDiff,
  detectCodeStack,
  STACK_PRESETS,
} from '../engine/codeAnalyzer';
import { AGENT_PROFILES } from '../engine/chromeExtensionBundle';
import { analyzeScamMessage, formatCyberCrimeEvidenceReport, SCAM_SAMPLES } from '../engine/scamAnalyzer';
import { formatWebsiteOwnerReport } from '../engine/siteReport';
import type {
  AgentProvider,
  CodeStack,
  FixMode,
  LoopholeFinding,
  PatchRecord,
  ScamCheckResult,
  SiteAuditResult,
  TerminalEntry,
  WorkspaceMode,
} from '../engine/types';
import { AgentsPane } from './AgentsPane';
import { BottomAlertBanner } from './BottomAlertBanner';
import { CodeWatchPane } from './CodeWatchPane';
import { ScamShieldPane } from './ScamShieldPane';
import { SiteCheckPane } from './SiteCheckPane';
import { Wordmark } from './Wordmark';

interface MainWorkspaceProps {
  fixMode: FixMode;
  onChangeFixMode: (mode: FixMode) => void;
}

const STORAGE_KEY = 'loophole_workspace_v1';

const MODE_ITEMS: { id: WorkspaceMode; label: string }[] = [
  { id: 'code', label: 'Code' },
  { id: 'agents', label: 'AI Agents' },
  { id: 'site', label: 'Site Check' },
  { id: 'scam', label: 'Scam Shield' },
];

export function MainWorkspace({ fixMode, onChangeFixMode }: MainWorkspaceProps) {
  const [mode, setMode] = useState<WorkspaceMode>('code');

  // Code Watch state
  const [stack, setStack] = useState<CodeStack>('web-api');
  const [aimText, setAimText] = useState<string>(STACK_PRESETS['web-api'].defaultAim);
  const [code, setCode] = useState<string>(STACK_PRESETS['web-api'].sampleCode);
  const [baselineCode, setBaselineCode] = useState<string>(STACK_PRESETS['web-api'].sampleCode);
  const [ignoredIds, setIgnoredIds] = useState<string[]>([]);
  const [patchHistory, setPatchHistory] = useState<PatchRecord[]>([]);
  const [lastActionMsg, setLastActionMsg] = useState<string | undefined>(undefined);
  const [aiFindings, setAiFindings] = useState<LoopholeFinding[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // AI Agents state
  const [activeAgent, setActiveAgent] = useState<AgentProvider>('claude-code');
  const [agentCode, setAgentCode] = useState<string>(AGENT_PROFILES[0].sampleDiff);
  const [agentIgnoredIds, setAgentIgnoredIds] = useState<string[]>([]);
  const [agentLastMsg, setAgentLastMsg] = useState<string | undefined>(undefined);

  // Site Check state
  const [siteUrl, setSiteUrl] = useState<string>('https://example.com');
  const [siteLoading, setSiteLoading] = useState(false);
  const [siteError, setSiteError] = useState<string | null>(null);
  const [siteResult, setSiteResult] = useState<SiteAuditResult | null>(null);
  const [siteBannerDismissed, setSiteBannerDismissed] = useState(false);

  // Scam Shield state
  const [scamText, setScamText] = useState<string>(SCAM_SAMPLES[0].text);
  const [scamScreenshot, setScamScreenshot] = useState<{ name: string; base64: string; mimeType: string } | null>(null);
  const [scamAiResult, setScamAiResult] = useState<ScamCheckResult | null>(null);
  const [scamLoading, setScamLoading] = useState(false);
  const [scamError, setScamError] = useState<string | null>(null);
  const [scamDismissed, setScamDismissed] = useState(false);

  // Load persisted code draft if available
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.stack && STACK_PRESETS[parsed.stack as CodeStack]) {
          setStack(parsed.stack);
        }
        if (typeof parsed.aimText === 'string') setAimText(parsed.aimText);
        if (typeof parsed.code === 'string') setCode(parsed.code);
      }
    } catch {
      // ignore invalid storage
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ stack, aimText, code }));
    } catch {
      // ignore storage quota
    }
  }, [stack, aimText, code]);

  // Code Watch active findings
  const detectedStack = useMemo(() => detectCodeStack(code, stack), [code, stack]);

  const codeFindings = useMemo(() => {
    const local = analyzeCodeAndAim(code, aimText);
    const merged = [...local, ...aiFindings];
    return merged.filter((f) => !ignoredIds.includes(f.id));
  }, [code, aimText, aiFindings, ignoredIds]);

  const codeTerminalLines = useMemo(
    () => buildProgressiveOutput(code, aimText, codeFindings, lastActionMsg),
    [code, aimText, codeFindings, lastActionMsg]
  );

  // AI Agent findings
  const currentAgentMeta = AGENT_PROFILES.find((a) => a.id === activeAgent) ?? AGENT_PROFILES[0];
  const agentFindings = useMemo(() => {
    return analyzeCodeAndAim(agentCode, currentAgentMeta.aim).filter(
      (f) => !agentIgnoredIds.includes(f.id)
    );
  }, [agentCode, currentAgentMeta.aim, agentIgnoredIds]);

  const agentTerminalLines = useMemo(
    () => buildProgressiveOutput(agentCode, currentAgentMeta.aim, agentFindings, agentLastMsg),
    [agentCode, currentAgentMeta.aim, agentFindings, agentLastMsg]
  );

  // Turbo Mode auto-healing for Code mode
  useEffect(() => {
    if (fixMode !== 'turbo' || mode !== 'code' || codeFindings.length === 0) return;
    const timer = window.setTimeout(() => {
      const first = codeFindings[0];
      const { nextCode, applied } = applyLoopholePatch(code, first);
      if (applied) {
        setPatchHistory((prev) => [
          {
            id: `${first.id}-${Date.now()}`,
            title: first.title,
            line: first.line,
            beforeCode: code,
            afterCode: nextCode,
            mode: 'turbo',
            timestamp: new Date().toISOString(),
          },
          ...prev,
        ]);
        setCode(nextCode);
        setLastActionMsg(`Turbo mode auto-patched: ${first.fixLabel}.`);
      }
    }, 750);
    return () => window.clearTimeout(timer);
  }, [fixMode, mode, codeFindings, code]);

  // Turbo Mode auto-healing for AI Agents mode
  useEffect(() => {
    if (fixMode !== 'turbo' || mode !== 'agents' || agentFindings.length === 0) return;
    const timer = window.setTimeout(() => {
      const first = agentFindings[0];
      const { nextCode, applied } = applyLoopholePatch(agentCode, first);
      if (applied) {
        setAgentCode(nextCode);
        setAgentLastMsg(`Turbo mode auto-patched ${currentAgentMeta.name} output: ${first.fixLabel}.`);
      }
    }, 750);
    return () => window.clearTimeout(timer);
  }, [fixMode, mode, agentFindings, agentCode, currentAgentMeta.name]);

  const handleSelectStack = (nextStack: CodeStack) => {
    setStack(nextStack);
    setAimText(STACK_PRESETS[nextStack].defaultAim);
    setCode(STACK_PRESETS[nextStack].sampleCode);
    setBaselineCode(STACK_PRESETS[nextStack].sampleCode);
    setIgnoredIds([]);
    setAiFindings([]);
    setAiError(null);
    setLastActionMsg(undefined);
  };

  const handleAllowCodeFix = useCallback(() => {
    if (codeFindings.length === 0) return;
    const target = codeFindings[0];
    const { nextCode, applied } = applyLoopholePatch(code, target);
    if (applied) {
      setPatchHistory((prev) => [
        {
          id: `${target.id}-${Date.now()}`,
          title: target.title,
          line: target.line,
          beforeCode: code,
          afterCode: nextCode,
          mode: 'auto',
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ]);
      setCode(nextCode);
      setLastActionMsg('Permission granted. Loophole patched automatically.');
    }
    if (target.source === 'ai') {
      setAiFindings((prev) => prev.filter((f) => f.id !== target.id));
    }
  }, [code, codeFindings]);

  const handleIgnoreCodeFix = () => {
    if (codeFindings.length === 0) return;
    const target = codeFindings[0];
    setIgnoredIds((prev) => [...prev, target.id]);
    setLastActionMsg(`Ignored finding on line ${target.line}.`);
  };

  const handleUndoLastPatch = () => {
    if (patchHistory.length === 0) return;
    const [latest, ...rest] = patchHistory;
    setCode(latest.beforeCode);
    setPatchHistory(rest);
    setLastActionMsg(`Reverted patch: ${latest.title}.`);
  };

  const handleRunAiAudit = async (targetCode: string, targetAim: string, agentName?: string) => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: targetCode,
          aim: targetAim,
          stack: detectedStack,
          agent: agentName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI audit failed');
      }
      const codeLines = targetCode.split('\n');
      const mapped: LoopholeFinding[] = (data.findings || []).map(
        (f: Record<string, unknown>, idx: number) => {
          const ln = Math.min(Math.max(1, Number(f.line) || 1), codeLines.length);
          return {
            id: `AI-${idx}-${ln}`,
            ruleId: 'LH-AI',
            title: String(f.title || 'AI Security Finding'),
            summary: String(f.summary || ''),
            attackerRisk: String(f.attackerRisk || ''),
            severity: (['critical', 'high', 'medium', 'low'].includes(String(f.severity))
              ? String(f.severity)
              : 'high') as LoopholeFinding['severity'],
            line: ln,
            snippet: codeLines[ln - 1] ?? '',
            fixSnippet: String(f.fixSnippet || codeLines[ln - 1] || ''),
            fixLabel: String(f.fixLabel || 'Apply AI fix'),
            source: 'ai',
          };
        }
      );
      if (!agentName) {
        setAiFindings(mapped);
        setLastActionMsg(
          mapped.length > 0
            ? `AI Deep Check found ${mapped.length} insight(s).`
            : 'AI Deep Check confirmed no extra loopholes.'
        );
      } else {
        setAgentLastMsg(
          mapped.length > 0
            ? `AI brain analyzed ${agentName}: ${mapped[0].title}`
            : `AI brain verified ${agentName} output.`
        );
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI audit service.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleDownloadPatch = () => {
    const filename = STACK_PRESETS[stack].filename;
    const diff = createUnifiedDiff(filename, baselineCode, code);
    const blob = new Blob([diff], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'loophole-fix.patch';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadHardenedFile = () => {
    const filename = STACK_PRESETS[stack].filename.split('/').pop() || 'hardened.txt';
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hardened-${filename}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Site Check handlers
  const handleScanSite = async (overrideUrl?: string) => {
    const target = (overrideUrl ?? siteUrl).trim();
    if (!target) return;
    setSiteLoading(true);
    setSiteError(null);
    setSiteBannerDismissed(false);
    try {
      const res = await fetch('/api/site', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: target }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to inspect website');
      }
      setSiteResult(data);
    } catch (err) {
      setSiteError(err instanceof Error ? err.message : 'Website check failed');
    } finally {
      setSiteLoading(false);
    }
  };

  const siteTerminalLines = useMemo<TerminalEntry[]>(() => {
    if (siteLoading) {
      return [
        { id: 's-1', text: `> Connecting safely to ${siteUrl}...`, tone: 'muted' },
        { id: 's-2', text: `> Checking HTTPS, TLS, headers, and cookie flags...`, tone: 'cyan' },
      ];
    }
    if (!siteResult) {
      return [
        { id: 's-idle-1', text: `> Passive Website Safety Auditor ready.`, tone: 'muted' },
        { id: 's-idle-2', text: `> Enter any public URL to uncover misconfigurations safely.`, tone: 'cyan' },
      ];
    }
    const lines: TerminalEntry[] = [
      {
        id: 's-res-1',
        text: `> Audited ${siteResult.finalUrl} (${siteResult.statusCode} in ${siteResult.responseTimeMs}ms)`,
        tone: 'muted',
      },
      {
        id: 's-res-2',
        text: `> Safety Grade: ${siteResult.grade} (${siteResult.score}/100) · HTTPS: ${
          siteResult.httpsEnabled ? 'ON' : 'OFF'
        }`,
        tone: siteResult.score >= 80 ? 'green' : 'amber',
      },
    ];
    if (siteResult.findings.length === 0) {
      lines.push({
        id: 's-ok',
        text: `> [OK] Zero passive header or cookie loopholes detected.`,
        tone: 'green',
      });
    } else {
      siteResult.findings.slice(0, 4).forEach((f, i) => {
        lines.push({
          id: `s-find-${i}`,
          text: `> [${f.severity.toUpperCase()}] ${f.title}`,
          tone: f.severity === 'critical' || f.severity === 'high' ? 'red' : 'amber',
        });
      });
    }
    return lines;
  }, [siteLoading, siteResult, siteUrl]);

  // Scam Shield derived result
  const localScamResult = useMemo(() => analyzeScamMessage(scamText), [scamText]);
  const activeScamResult = scamAiResult ?? localScamResult;

  const scamTerminalLines = useMemo<TerminalEntry[]>(() => {
    const lines: TerminalEntry[] = [
      { id: 'sc-1', text: `> Scam Shield active — checking links, urgency & impersonation...`, tone: 'muted' },
    ];
    if (activeScamResult.extractedUrls.length > 0) {
      lines.push({
        id: 'sc-url',
        text: `> Extracted URL: ${activeScamResult.extractedUrls[0]}`,
        tone: 'cyan',
      });
    }
    if (activeScamResult.signals.length === 0) {
      lines.push({
        id: 'sc-ok',
        text: `> [OK] No phishing or urgency trap patterns found.`,
        tone: 'green',
      });
    } else {
      activeScamResult.signals.slice(0, 4).forEach((sig, idx) => {
        lines.push({
          id: `sc-sig-${idx}`,
          text: `> [!] ${sig.label}`,
          tone: sig.severity === 'critical' || sig.severity === 'high' ? 'red' : 'amber',
        });
      });
    }
    return lines;
  }, [activeScamResult]);

  const handleScreenshotSelect = (file: File | null) => {
    if (!file) {
      setScamScreenshot(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setScamScreenshot({
          name: file.name,
          base64: reader.result,
          mimeType: file.type || 'image/png',
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRunAiScamCheck = async () => {
    setScamLoading(true);
    setScamError(null);
    setScamDismissed(false);
    try {
      const res = await fetch('/api/scam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: scamText,
          imageBase64: scamScreenshot?.base64,
          mimeType: scamScreenshot?.mimeType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI scam check failed');
      }
      setScamAiResult({
        verdict: (['safe', 'suspicious', 'scam'].includes(data.verdict) ? data.verdict : 'suspicious') as ScamCheckResult['verdict'],
        confidence: Number(data.confidence) || 75,
        headline: String(data.headline || 'Scam Analysis Complete'),
        beginnerAdvice: String(data.beginnerAdvice || ''),
        aiSummary: String(data.aiSummary || ''),
        extractedUrls: Array.isArray(data.extractedUrls) ? data.extractedUrls : [],
        extractedPhonesOrHandles: localScamResult.extractedPhonesOrHandles,
        signals: Array.isArray(data.signals)
          ? data.signals.map((s: Record<string, unknown>, i: number) => ({
              id: `ai-scam-${i}`,
              label: String(s.label || 'Signal'),
              severity: (['critical', 'high', 'medium', 'low'].includes(String(s.severity))
                ? String(s.severity)
                : 'high') as ScamCheckResult['signals'][0]['severity'],
              detail: String(s.detail || ''),
            }))
          : localScamResult.signals,
        analyzedAt: new Date().toISOString(),
      });
    } catch (err) {
      setScamError(err instanceof Error ? err.message : 'Unable to reach AI scam service.');
    } finally {
      setScamLoading(false);
    }
  };

  // Bottom Banner Resolver per Mode
  const renderBottomBanner = () => {
    if (mode === 'code') {
      if (codeFindings.length === 0) {
        return (
          <BottomAlertBanner
            variant="protected"
            title="Protected — No Active Loopholes"
            subtitle="loopHole is watching your next code changes."
            undoLabel={patchHistory.length > 0 ? 'Undo Last Fix' : undefined}
            onUndoAction={patchHistory.length > 0 ? handleUndoLastPatch : undefined}
          />
        );
      }
      const top = codeFindings[0];
      return (
        <BottomAlertBanner
          variant="alert"
          title={`${codeFindings.length} Security Loophole${codeFindings.length > 1 ? 's' : ''} Found`}
          subtitle={`Line ${top.line}: ${top.title} — ${top.fixLabel}?`}
          primaryLabel="Allow Fix"
          onPrimaryAction={handleAllowCodeFix}
          secondaryLabel="Ignore"
          onSecondaryAction={handleIgnoreCodeFix}
        />
      );
    }

    if (mode === 'agents') {
      if (agentFindings.length === 0) {
        return (
          <BottomAlertBanner
            variant="protected"
            title={`Protected — ${currentAgentMeta.name} Output Verified`}
            subtitle="No active loopholes detected in AI-generated code."
          />
        );
      }
      const top = agentFindings[0];
      return (
        <BottomAlertBanner
          variant="alert"
          title={`${agentFindings.length} Loophole${agentFindings.length > 1 ? 's' : ''} in ${currentAgentMeta.name} Output`}
          subtitle={`Line ${top.line}: ${top.title} — ${top.fixLabel}?`}
          primaryLabel="Allow Fix"
          onPrimaryAction={() => {
            const { nextCode, applied } = applyLoopholePatch(agentCode, top);
            if (applied) {
              setAgentCode(nextCode);
              setAgentLastMsg(`Permission granted. Patched ${currentAgentMeta.name} line ${top.line}.`);
            }
          }}
          secondaryLabel="Ignore"
          onSecondaryAction={() => setAgentIgnoredIds((prev) => [...prev, top.id])}
        />
      );
    }

    if (mode === 'site') {
      if (!siteResult || siteBannerDismissed || siteResult.findings.length === 0) {
        return (
          <BottomAlertBanner
            variant="protected"
            title={
              siteResult && siteResult.findings.length === 0
                ? 'Protected — Strong Website Posture'
                : 'Website Safety Auditor Ready'
            }
            subtitle={
              siteResult
                ? `${siteResult.finalUrl} graded ${siteResult.grade} (${siteResult.score}/100).`
                : 'Run a passive check above to inspect HTTPS, headers, and cookie safety.'
            }
          />
        );
      }
      const top = siteResult.findings[0];
      return (
        <BottomAlertBanner
          variant={siteResult.score < 70 ? 'alert' : 'warning'}
          title={`${siteResult.findings.length} Website Loophole${siteResult.findings.length > 1 ? 's' : ''} Found`}
          subtitle={`${top.title} — download report for website owners.`}
          primaryLabel="Owner Report"
          onPrimaryAction={() => {
            const md = formatWebsiteOwnerReport(siteResult);
            const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'loophole-site-report.md';
            a.click();
            URL.revokeObjectURL(url);
          }}
          secondaryLabel="Dismiss"
          onSecondaryAction={() => setSiteBannerDismissed(true)}
        />
      );
    }

    // Scam Shield banner
    if (scamDismissed || activeScamResult.verdict === 'safe') {
      return (
        <BottomAlertBanner
          variant="protected"
          title="Protected — No Scam Patterns Found"
          subtitle={activeScamResult.beginnerAdvice}
        />
      );
    }
    return (
      <BottomAlertBanner
        variant={activeScamResult.verdict === 'scam' ? 'alert' : 'warning'}
        title={activeScamResult.headline}
        subtitle={activeScamResult.beginnerAdvice}
        primaryLabel="Download Evidence"
        onPrimaryAction={() => {
          const report = formatCyberCrimeEvidenceReport(scamText, activeScamResult);
          const blob = new Blob([report], { type: 'text/markdown;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'loophole-cybercrime-evidence.md';
          a.click();
          URL.revokeObjectURL(url);
        }}
        secondaryLabel="Ignore"
        onSecondaryAction={() => setScamDismissed(true)}
      />
    );
  };

  return (
    <div className="flex flex-col">
      {/* Top Bar matching Reference Images 4 & 6 with compact 4-mode switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 sm:px-6 py-3.5 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <Wordmark />
        </div>

        {/* Center 4-Mode Switcher */}
        <nav
          aria-label="loopHole security modes"
          className="flex items-center gap-1 p-1 rounded-full bg-[#090F1D] border border-slate-800/90"
        >
          {MODE_ITEMS.map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-cyan-400/15 text-cyan-300 border border-cyan-400/30'
                    : 'text-slate-400 hover:text-slate-100 border border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Live Watch ON + Auto / Turbo Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onChangeFixMode(fixMode === 'auto' ? 'turbo' : 'auto')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              fixMode === 'turbo'
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:text-white'
            }`}
            title="Switch between Ask-First Auto mode and Automatic Turbo patching"
          >
            {fixMode === 'turbo' ? 'Turbo: ON' : 'Auto: Ask'}
          </button>

          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            <span>Live Watch ON</span>
          </div>
        </div>
      </div>

      {/* Middle Interactive Area */}
      <div className="p-4 sm:p-5 space-y-4">
        {mode === 'code' && (
          <CodeWatchPane
            stack={stack}
            aimText={aimText}
            code={code}
            findings={codeFindings}
            terminalLines={codeTerminalLines}
            aiLoading={aiLoading}
            aiError={aiError}
            onSelectStack={handleSelectStack}
            onAimChange={(nextAim) => {
              setAimText(nextAim);
              setIgnoredIds([]);
            }}
            onCodeChange={(nextCode) => {
              setCode(nextCode);
              setLastActionMsg(undefined);
            }}
            onRunAiAudit={() => handleRunAiAudit(code, aimText)}
            onDownloadPatch={handleDownloadPatch}
            onDownloadHardenedFile={handleDownloadHardenedFile}
          />
        )}

        {mode === 'agents' && (
          <AgentsPane
            activeAgent={activeAgent}
            agentCode={agentCode}
            findings={agentFindings}
            terminalLines={agentTerminalLines}
            aiLoading={aiLoading}
            aiError={aiError}
            onSelectAgent={(nextAgent) => {
              setActiveAgent(nextAgent);
              const meta = AGENT_PROFILES.find((a) => a.id === nextAgent) ?? AGENT_PROFILES[0];
              setAgentCode(meta.sampleDiff);
              setAgentIgnoredIds([]);
              setAgentLastMsg(undefined);
            }}
            onAgentCodeChange={(val) => {
              setAgentCode(val);
              setAgentLastMsg(undefined);
            }}
            onRunAgentAiCheck={() =>
              handleRunAiAudit(agentCode, currentAgentMeta.aim, currentAgentMeta.name)
            }
          />
        )}

        {mode === 'site' && (
          <SiteCheckPane
            urlInput={siteUrl}
            loading={siteLoading}
            error={siteError}
            result={siteResult}
            terminalLines={siteTerminalLines}
            onUrlChange={setSiteUrl}
            onScanSite={handleScanSite}
          />
        )}

        {mode === 'scam' && (
          <ScamShieldPane
            messageText={scamText}
            screenshotName={scamScreenshot?.name ?? null}
            result={activeScamResult}
            terminalLines={scamTerminalLines}
            aiLoading={scamLoading}
            aiError={scamError}
            onMessageChange={(val) => {
              setScamText(val);
              setScamAiResult(null);
              setScamDismissed(false);
            }}
            onScreenshotSelect={handleScreenshotSelect}
            onRunAiScamCheck={handleRunAiScamCheck}
          />
        )}

        {/* Bottom Alert / Protected Banner */}
        {renderBottomBanner()}
      </div>
    </div>
  );
}
