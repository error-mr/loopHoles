import type { SiteAuditResult } from './types';

export function formatWebsiteOwnerReport(result: SiteAuditResult): string {
  const lines: string[] = [
    `# loopHole Responsible Security Audit Report`,
    ``,
    `- **Target URL**: ${result.finalUrl}`,
    `- **Scanned At**: ${result.scannedAt}`,
    `- **HTTP Status**: ${result.statusCode} (${result.responseTimeMs}ms)`,
    `- **Safety Grade**: ${result.grade} (${result.score}/100)`,
    `- **HTTPS Enforced**: ${result.httpsEnabled ? 'Yes' : 'No'}`,
    ``,
    `## Findings & Remediation Steps`,
  ];

  if (result.findings.length === 0) {
    lines.push(`No passive security header, cookie, or mixed-content loopholes detected.`);
  } else {
    result.findings.forEach((f, idx) => {
      lines.push(
        ``,
        `### ${idx + 1}. [${f.severity.toUpperCase()}] ${f.title}`,
        `- **What was found**: ${f.summary}`,
        `- **Why it matters (Attacker Risk)**: ${f.attackerAbuse}`,
        `- **How to fix**: ${f.remediation}`,
        '',
        '```nginx',
        f.copyFix,
        '```'
      );
    });
  }

  return lines.join('\n');
}
