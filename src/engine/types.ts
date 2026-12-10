export type AppStage = 'launch' | 'setup' | 'workspace';

export type WorkspaceMode = 'code' | 'agents' | 'site' | 'scam';

export type FixMode = 'auto' | 'turbo';

export type CodeStack = 'web-api' | 'firewall' | 'container' | 'secrets';

export type Severity = 'critical' | 'high' | 'medium' | 'low';

export type AgentProvider = 'claude-code' | 'codex' | 'opencode' | 'antigravity';

export interface LoopholeFinding {
  id: string;
  ruleId: string;
  title: string;
  summary: string;
  attackerRisk: string;
  severity: Severity;
  line: number;
  snippet: string;
  fixSnippet: string;
  fixLabel: string;
  source: 'local' | 'aim' | 'ai';
}

export interface PatchRecord {
  id: string;
  title: string;
  line: number;
  beforeCode: string;
  afterCode: string;
  mode: FixMode;
  timestamp: string;
}

export interface TerminalEntry {
  id: string;
  text: string;
  tone: 'muted' | 'green' | 'red' | 'cyan' | 'amber';
}

export interface SiteAuditFinding {
  id: string;
  title: string;
  severity: Severity;
  summary: string;
  attackerAbuse: string;
  remediation: string;
  copyFix: string;
}

export interface SiteAuditResult {
  url: string;
  finalUrl: string;
  statusCode: number;
  httpsEnabled: boolean;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  score: number;
  responseTimeMs: number;
  headersChecked: Record<string, string | null>;
  findings: SiteAuditFinding[];
  scannedAt: string;
}

export interface ScamSignal {
  id: string;
  label: string;
  severity: Severity;
  detail: string;
}

export interface ScamCheckResult {
  verdict: 'safe' | 'suspicious' | 'scam';
  confidence: number;
  headline: string;
  beginnerAdvice: string;
  signals: ScamSignal[];
  extractedUrls: string[];
  extractedPhonesOrHandles: string[];
  analyzedAt: string;
  aiSummary?: string;
}
