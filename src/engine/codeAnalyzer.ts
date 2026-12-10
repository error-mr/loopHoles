import type {
  CodeStack,
  LoopholeFinding,
  TerminalEntry,
} from './types';

export interface StackPreset {
  id: CodeStack;
  label: string;
  projectLabel: string;
  filename: string;
  defaultAim: string;
  sampleCode: string;
}

export const STACK_PRESETS: Record<CodeStack, StackPreset> = {
  'web-api': {
    id: 'web-api',
    label: 'Web App & API',
    projectLabel: 'Auto-Detected: Node.js API',
    filename: 'server/auth.ts',
    defaultAim: 'Protect login and admin endpoints with JWT env secret, parameterized SQL, and auth middleware',
    sampleCode: `import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors({ origin: '*' }));
const JWT_SECRET = "hardcoded-dev-secret-991";

app.post('/api/login', async (req, res) => {
  const { email } = req.body;
  const user = await db.query(\`SELECT * FROM users WHERE email = '\${email}'\`);
  res.cookie('session', 'tok_123', { httpOnly: false });
  res.json({ ok: true, user });
});

app.get('/api/admin/users', async (req, res) => {
  const users = await db.query('SELECT id, email FROM users');
  res.json(users);
});`,
  },
  firewall: {
    id: 'firewall',
    label: 'Firewall & Nginx',
    projectLabel: 'Auto-Detected: Firewall / Nginx',
    filename: 'infra/firewall.conf',
    defaultAim: 'Allow HTTPS 443 only via TLS 1.2+, restrict SSH to bastion CIDR, and block public DB ports',
    sampleCode: `# Edge Nginx & UFW Security Policy
ufw default allow incoming
ufw allow 22/tcp comment 'SSH open everywhere'
ufw allow 5432/tcp comment 'Postgres DB port'

server {
  listen 80;
  server_name app.example.com;
  autoindex on;
  ssl_protocols TLSv1 TLSv1.1 TLSv1.2;
  proxy_pass http://127.0.0.1:8080;
}`,
  },
  container: {
    id: 'container',
    label: 'Docker & K8s',
    projectLabel: 'Auto-Detected: Container Manifest',
    filename: 'Dockerfile',
    defaultAim: 'Run pinned Node LTS image as non-root user without privileged escalation or secrets',
    sampleCode: `FROM node:latest
WORKDIR /app
ENV API_MASTER_KEY="sk_live_demo_exposed_key_4482"
COPY . .
RUN npm install
USER root
EXPOSE 22 3000
CMD ["node", "server.js"]`,
  },
  secrets: {
    id: 'secrets',
    label: 'Secrets & Env',
    projectLabel: 'Auto-Detected: Env Config',
    filename: '.env.production',
    defaultAim: 'Keep production credentials referenced safely without live tokens or TLS bypass',
    sampleCode: `NODE_ENV=production
NODE_TLS_REJECT_UNAUTHORIZED=0
STRIPE_SECRET_KEY=sk_live_51N9xDemoSecretKeyDoNotCommit
GITHUB_TOKEN=ghp_DemoExposedToken991234567890abcd
DATABASE_URL=postgres://admin:SuperPass123@db.internal:5432/prod
DEBUG=true`,
  },
};

export function detectCodeStack(code: string, fallback: CodeStack = 'web-api'): CodeStack {
  const lower = code.toLowerCase();
  if (/(^|\n)\s*(from |workdir |expose |cmd |apiversion:\s*apps|kind:\s*deployment)/i.test(code)) {
    return 'container';
  }
  if (/(ufw |iptables|server\s*\{|listen\s+80|proxy_pass|ssl_protocols|ingress)/i.test(lower)) {
    return 'firewall';
  }
  if (/^\s*[A-Z0-9_]{3,}\s*=/m.test(code) && !/(const |let |import |def |func )/.test(lower)) {
    return 'secrets';
  }
  if (/(express|app\.(get|post)|flask|fastapi|http\.listen|db\.query|select\s+.*from)/i.test(lower)) {
    return 'web-api';
  }
  return fallback;
}

interface RuleDef {
  ruleId: string;
  title: string;
  summary: string;
  attackerRisk: string;
  severity: LoopholeFinding['severity'];
  pattern: RegExp;
  fixLabel: string;
  buildFix: (lineText: string) => string;
}

const RULES: RuleDef[] = [
  {
    ruleId: 'LH-SQL-INJ',
    title: 'Unsanitized SQL query interpolation',
    summary: 'User input is concatenated directly into a SQL string.',
    attackerRisk: 'Attackers can inject SQL clauses to dump tables or bypass login checks.',
    severity: 'critical',
    pattern: /db\.query\s*\(\s*`[^`]*\$\{[^}]+\}[^`]*`\s*\)/,
    fixLabel: 'Use parameterized SQL query',
    buildFix: () => `  const user = await db.query('SELECT * FROM users WHERE email = $1', [email]);`,
  },
  {
    ruleId: 'LH-HARDCODED-SECRET',
    title: 'Hardcoded JWT or API signing secret',
    summary: 'Signing secret is embedded directly in source code.',
    attackerRisk: 'Anyone reading the repo can forge valid user or admin session tokens.',
    severity: 'critical',
    pattern: /(JWT_SECRET|SECRET_KEY|API_MASTER_KEY)\s*=\s*["'][^"']{4,}["']/,
    fixLabel: 'Move secret to process.env',
    buildFix: (lineText) => {
      if (lineText.trim().startsWith('ENV ')) {
        return `# Set API_MASTER_KEY via runtime secret manager, never bake into image`;
      }
      return `const JWT_SECRET = process.env.JWT_SECRET ?? '';`;
    },
  },
  {
    ruleId: 'LH-WILDCARD-CORS',
    title: 'Wildcard CORS policy exposes API',
    summary: 'Any external website can make cross-origin requests to this API.',
    attackerRisk: 'Malicious third-party pages can probe or read API responses from logged-in users.',
    severity: 'high',
    pattern: /cors\s*\(\s*\{\s*origin\s*:\s*['"]\*['"]\s*\}\s*\)/,
    fixLabel: 'Restrict CORS origin to APP_URL',
    buildFix: () => `app.use(cors({ origin: process.env.ALLOWED_ORIGIN || 'https://app.example.com', credentials: true }));`,
  },
  {
    ruleId: 'LH-INSECURE-COOKIE',
    title: 'Session cookie accessible to JavaScript',
    summary: 'Cookie sets httpOnly: false, exposing session tokens to scripts.',
    attackerRisk: 'Any cross-site script can steal the session cookie directly via document.cookie.',
    severity: 'high',
    pattern: /res\.cookie\s*\([^)]*httpOnly\s*:\s*false[^)]*\)/,
    fixLabel: 'Enable httpOnly, secure, and sameSite',
    buildFix: () => `  res.cookie('session', 'tok_123', { httpOnly: true, secure: true, sameSite: 'strict' });`,
  },
  {
    ruleId: 'LH-UNAUTH-ADMIN',
    title: 'Unprotected admin route handler',
    summary: 'Sensitive /admin endpoint has no authentication middleware.',
    attackerRisk: 'Visitors can reach admin data directly without signing in.',
    severity: 'critical',
    pattern: /app\.(get|post|put|delete)\s*\(\s*['"][^'"]*admin[^'"]*['"]\s*,\s*async\s*\(/,
    fixLabel: 'Attach requireAuth middleware',
    buildFix: (lineText) => lineText.replace(/,\s*async\s*\(/, ', requireAuth, requireAdmin, async ('),
  },
  {
    ruleId: 'LH-EVAL-EXEC',
    title: 'Dangerous dynamic code or shell execution',
    summary: 'Detected eval() or shell exec call that can run arbitrary payloads.',
    attackerRisk: 'Untrusted input reaching eval/exec grants full server command execution.',
    severity: 'critical',
    pattern: /\b(eval|execSync|exec)\s*\(/,
    fixLabel: 'Replace dynamic eval/exec with safe call',
    buildFix: (lineText) => `// SAFE: ${lineText.trim()} replaced with explicit validated handler`,
  },
  {
    ruleId: 'LH-UFW-DEFAULT-ALLOW',
    title: 'Firewall defaults to allowing all incoming traffic',
    summary: 'ufw default allow incoming exposes every listening port.',
    attackerRisk: 'Internal services and admin ports become reachable from the public internet.',
    severity: 'critical',
    pattern: /ufw\s+default\s+allow\s+incoming/,
    fixLabel: 'Set default incoming policy to deny',
    buildFix: () => `ufw default deny incoming`,
  },
  {
    ruleId: 'LH-OPEN-SSH',
    title: 'SSH port 22 open to all networks',
    summary: 'SSH is exposed without restricting to a trusted bastion CIDR.',
    attackerRisk: 'Automated bots continuously brute-force exposed SSH ports.',
    severity: 'high',
    pattern: /ufw\s+allow\s+22(\/tcp)?(\s+comment\s+.*)?$/,
    fixLabel: 'Restrict SSH to bastion subnet',
    buildFix: () => `ufw allow from 10.0.0.0/8 to any port 22 proto tcp comment 'Bastion SSH only'`,
  },
  {
    ruleId: 'LH-OPEN-DB-PORT',
    title: 'Database port exposed through firewall',
    summary: 'Database port (5432/3306/6379/27017) is allowed publicly.',
    attackerRisk: 'Attackers can probe credentials or exploit database services directly.',
    severity: 'critical',
    pattern: /ufw\s+allow\s+(5432|3306|6379|27017)(\/tcp)?/,
    fixLabel: 'Deny external database port',
    buildFix: () => `ufw deny 5432/tcp comment 'Keep Postgres internal only'`,
  },
  {
    ruleId: 'LH-NGINX-AUTOINDEX',
    title: 'Directory listing enabled in Nginx',
    summary: 'autoindex on exposes raw server folder contents.',
    attackerRisk: 'Visitors can browse sensitive backups, configs, and hidden files.',
    severity: 'medium',
    pattern: /autoindex\s+on\s*;/,
    fixLabel: 'Disable autoindex',
    buildFix: () => `  autoindex off;`,
  },
  {
    ruleId: 'LH-WEAK-TLS',
    title: 'Deprecated TLS 1.0 / 1.1 protocols enabled',
    summary: 'Legacy SSL/TLS versions allow downgrade attacks.',
    attackerRisk: 'Attackers can intercept or downgrade encrypted traffic.',
    severity: 'high',
    pattern: /ssl_protocols\s+[^;]*(TLSv1(\.0)?\s|TLSv1\.1|SSLv3)/,
    fixLabel: 'Enforce TLSv1.2 and TLSv1.3 only',
    buildFix: () => `  ssl_protocols TLSv1.2 TLSv1.3;`,
  },
  {
    ruleId: 'LH-DOCKER-LATEST',
    title: 'Unpinned :latest container base image',
    summary: 'Using :latest causes unpredictable and unverified builds.',
    attackerRisk: 'Breaking or compromised upstream image updates ship silently.',
    severity: 'medium',
    pattern: /^FROM\s+([a-zA-Z0-9._/-]+):latest/i,
    fixLabel: 'Pin explicit LTS digest/tag',
    buildFix: (lineText) => lineText.replace(/:latest/i, ':22-alpine'),
  },
  {
    ruleId: 'LH-DOCKER-ROOT',
    title: 'Container executes as privileged root user',
    summary: 'Running as USER root increases container breakout blast radius.',
    attackerRisk: 'An app vulnerability inside the container grants root privileges.',
    severity: 'high',
    pattern: /^USER\s+root\s*$/i,
    fixLabel: 'Switch to non-root user',
    buildFix: () => `USER node`,
  },
  {
    ruleId: 'LH-DOCKER-SSH-EXPOSE',
    title: 'Unnecessary SSH port exposed in container',
    summary: 'Port 22 should not be exposed in production app containers.',
    attackerRisk: 'Increases attack surface inside orchestration clusters.',
    severity: 'medium',
    pattern: /^EXPOSE\s+22\b(.*)$/i,
    fixLabel: 'Expose app port only',
    buildFix: () => `EXPOSE 3000`,
  },
  {
    ruleId: 'LH-K8S-PRIVILEGED',
    title: 'Kubernetes container runs in privileged mode',
    summary: 'privileged: true disables container isolation boundaries.',
    attackerRisk: 'Container processes can access host devices and kernel.',
    severity: 'critical',
    pattern: /privileged\s*:\s*true/i,
    fixLabel: 'Disable privileged mode',
    buildFix: (lineText) => lineText.replace(/true/i, 'false'),
  },
  {
    ruleId: 'LH-TLS-BYPASS',
    title: 'TLS certificate verification disabled',
    summary: 'NODE_TLS_REJECT_UNAUTHORIZED=0 disables HTTPS validation.',
    attackerRisk: 'Man-in-the-middle attackers can intercept every outbound request.',
    severity: 'critical',
    pattern: /NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*0/,
    fixLabel: 'Re-enable strict TLS verification',
    buildFix: () => `NODE_TLS_REJECT_UNAUTHORIZED=1`,
  },
  {
    ruleId: 'LH-LEAKED-KEY',
    title: 'Live API key or credential committed in config',
    summary: 'Plaintext Stripe, GitHub, AWS, or DB password detected.',
    attackerRisk: 'Anyone with file access gains immediate production account access.',
    severity: 'critical',
    pattern: /(sk_live_[A-Za-z0-9_]+|ghp_[A-Za-z0-9_]+|AKIA[0-9A-Z]{16}|postgres:\/\/[^:]+:[^@\s]+@)/,
    fixLabel: 'Replace literal credential with secret placeholder',
    buildFix: (lineText) => {
      const keyName = lineText.split('=')[0]?.trim() || 'SECRET_VALUE';
      return `${keyName}=\${${keyName}}`;
    },
  },
  {
    ruleId: 'LH-DEBUG-PROD',
    title: 'Verbose debug mode enabled in production config',
    summary: 'DEBUG=true leaks stack traces and internal paths.',
    attackerRisk: 'Attackers use error dumps to map database tables and dependencies.',
    severity: 'medium',
    pattern: /^DEBUG\s*=\s*(true|1)\s*$/i,
    fixLabel: 'Disable debug logging',
    buildFix: () => `DEBUG=false`,
  },
];

export function analyzeCodeAndAim(code: string, aimText: string): LoopholeFinding[] {
  const lines = code.split('\n');
  const findings: LoopholeFinding[] = [];

  lines.forEach((lineText, idx) => {
    const lineNum = idx + 1;
    for (const rule of RULES) {
      if (rule.pattern.test(lineText)) {
        findings.push({
          id: `${rule.ruleId}-L${lineNum}`,
          ruleId: rule.ruleId,
          title: rule.title,
          summary: rule.summary,
          attackerRisk: rule.attackerRisk,
          severity: rule.severity,
          line: lineNum,
          snippet: lineText,
          fixSnippet: rule.buildFix(lineText),
          fixLabel: rule.fixLabel,
          source: 'local',
        });
      }
    }
  });

  // Aim-alignment checks
  const aimLower = aimText.toLowerCase();
  const codeLower = code.toLowerCase();
  if (
    (aimLower.includes('https') || aimLower.includes('443')) &&
    /listen\s+80\s*;/.test(codeLower) &&
    !/listen\s+443/.test(codeLower)
  ) {
    const lineIdx = lines.findIndex((l) => /listen\s+80\s*;/.test(l.toLowerCase()));
    if (lineIdx >= 0) {
      findings.push({
        id: `LH-AIM-HTTPS-L${lineIdx + 1}`,
        ruleId: 'LH-AIM-HTTPS',
        title: 'Aim mismatch: Missing HTTPS 443 listener',
        summary: 'Your declared Aim requires HTTPS 443, but Nginx only listens on unencrypted port 80.',
        attackerRisk: 'Traffic stays unencrypted in transit contrary to your pre-code Aim.',
        severity: 'high',
        line: lineIdx + 1,
        snippet: lines[lineIdx],
        fixSnippet: `  listen 443 ssl http2;`,
        fixLabel: 'Switch listener to HTTPS 443 SSL',
        source: 'aim',
      });
    }
  }

  return findings;
}

export function applyLoopholePatch(code: string, finding: LoopholeFinding): { nextCode: string; applied: boolean } {
  const lines = code.split('\n');
  const idx = finding.line - 1;
  if (idx < 0 || idx >= lines.length) {
    return { nextCode: code, applied: false };
  }
  if (lines[idx] === finding.fixSnippet) {
    return { nextCode: code, applied: false };
  }
  lines[idx] = finding.fixSnippet;
  return { nextCode: lines.join('\n'), applied: true };
}

export function buildProgressiveOutput(
  code: string,
  aimText: string,
  findings: LoopholeFinding[],
  lastAction?: string
): TerminalEntry[] {
  const stack = detectCodeStack(code);
  const lineCount = code.split('\n').filter((l) => l.trim().length > 0).length;
  const entries: TerminalEntry[] = [
    {
      id: 't-watch',
      text: `> Watching active ${stack === 'firewall' ? 'firewall & Nginx' : stack === 'container' ? 'container' : stack === 'secrets' ? 'environment' : 'project'} files (${lineCount} lines)...`,
      tone: 'muted',
    },
    {
      id: 't-aim',
      text: `> Aim locked: "${aimText.trim() || 'Default pre-deployment safety'}"`,
      tone: 'cyan',
    },
    {
      id: 't-sync',
      text: `> Live output synced — simulating pre-deployment checks.`,
      tone: 'green',
    },
  ];

  if (findings.length === 0) {
    entries.push({
      id: 't-probe-pass',
      text: `> [OK] All input, auth, port, and secret probes passed.`,
      tone: 'green',
    });
    if (lastAction) {
      entries.push({
        id: 't-last',
        text: `> ${lastAction}`,
        tone: 'green',
      });
    } else {
      entries.push({
        id: 't-ready',
        text: `> Ready for safe deployment.`,
        tone: 'green',
      });
    }
    return entries;
  }

  findings.slice(0, 4).forEach((f, idx) => {
    entries.push({
      id: `t-find-${idx}-${f.id}`,
      text: `> [!] Loophole detected on line ${f.line}: ${f.title}`,
      tone: 'red',
    });
  });

  if (findings.length > 4) {
    entries.push({
      id: 't-more',
      text: `> [!] +${findings.length - 4} more loopholes queued for patching.`,
      tone: 'amber',
    });
  }

  if (lastAction) {
    entries.push({
      id: 't-action',
      text: `> ${lastAction}`,
      tone: 'green',
    });
  } else {
    entries.push({
      id: 't-wait',
      text: `> Waiting for resolution...`,
      tone: 'muted',
    });
  }

  return entries;
}

export function createUnifiedDiff(filename: string, original: string, updated: string): string {
  const oldLines = original.split('\n');
  const newLines = updated.split('\n');
  const out: string[] = [
    `--- a/${filename}`,
    `+++ b/${filename}`,
    `@@ -1,${oldLines.length} +1,${newLines.length} @@`,
  ];

  const maxLen = Math.max(oldLines.length, newLines.length);
  for (let i = 0; i < maxLen; i++) {
    const o = oldLines[i];
    const n = newLines[i];
    if (o === n && o !== undefined) {
      out.push(` ${o}`);
    } else {
      if (o !== undefined) out.push(`-${o}`);
      if (n !== undefined) out.push(`+${n}`);
    }
  }
  return out.join('\n');
}
