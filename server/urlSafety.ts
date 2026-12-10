import dns from 'node:dns/promises';
import net from 'node:net';
import type { SiteAuditFinding, SiteAuditResult } from '../src/engine/types';

export function isBlockedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();
  if (!normalized) return true;

  // Handle IPv4-mapped IPv6 (e.g., ::ffff:127.0.0.1)
  if (normalized.startsWith('::ffff:')) {
    const v4 = normalized.slice(7);
    if (net.isIPv4(v4)) {
      return isBlockedIpv4(v4);
    }
  }

  if (net.isIPv4(normalized)) {
    return isBlockedIpv4(normalized);
  }

  if (net.isIPv6(normalized)) {
    if (
      normalized === '::' ||
      normalized === '::1' ||
      normalized.startsWith('fe80:') ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('ff')
    ) {
      return true;
    }
    return false;
  }

  return true;
}

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a === 127) return true; // Loopback 127.0.0.0/8
  if (a === 169 && b === 254) return true; // Link-local / cloud metadata 169.254.0.0/16
  if (a === 172 && b >= 16 && b <= 31) return true; // Private 172.16.0.0/12
  if (a === 192 && b === 168) return true; // Private 192.168.0.0/16
  if (a === 192 && b === 0 && parts[2] === 0) return true;
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

export async function validateSafePublicUrl(rawInput: string): Promise<URL> {
  const trimmed = rawInput.trim();
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withProto);
  } catch {
    throw new Error('Please enter a valid website URL (e.g., https://example.com).');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// website URLs are supported.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not allowed.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new Error('Local and internal hostnames cannot be scanned remotely.');
  }

  if (net.isIP(host)) {
    if (isBlockedIp(host)) {
      throw new Error('Private or loopback IP addresses are blocked for safety.');
    }
    return parsed;
  }

  const records = await dns.lookup(host, { all: true });
  if (!records || records.length === 0) {
    throw new Error(`Could not resolve DNS for ${host}.`);
  }
  for (const rec of records) {
    if (isBlockedIp(rec.address)) {
      throw new Error(`Resolved address for ${host} is a private or restricted network range.`);
    }
  }

  return parsed;
}

export async function runPassiveSiteAudit(rawUrl: string): Promise<SiteAuditResult> {
  const start = Date.now();
  let currentUrl = await validateSafePublicUrl(rawUrl);
  let response: Response | null = null;

  for (let hop = 0; hop < 4; hop++) {
    const res = await fetch(currentUrl.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
      headers: {
        'User-Agent': 'loopHole-Passive-Safety-Auditor/1.0',
        Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) {
        response = res;
        break;
      }
      const nextRaw = new URL(location, currentUrl).toString();
      currentUrl = await validateSafePublicUrl(nextRaw);
      continue;
    }

    response = res;
    break;
  }

  if (!response) {
    throw new Error('Too many redirects while inspecting target URL.');
  }

  const responseTimeMs = Date.now() - start;
  const finalUrl = currentUrl.toString();
  const httpsEnabled = currentUrl.protocol === 'https:';

  const h = response.headers;
  const headersChecked: Record<string, string | null> = {
    'strict-transport-security': h.get('strict-transport-security'),
    'content-security-policy': h.get('content-security-policy'),
    'x-frame-options': h.get('x-frame-options'),
    'x-content-type-options': h.get('x-content-type-options'),
    'referrer-policy': h.get('referrer-policy'),
    'permissions-policy': h.get('permissions-policy'),
    'access-control-allow-origin': h.get('access-control-allow-origin'),
    'x-powered-by': h.get('x-powered-by'),
    server: h.get('server'),
  };

  // Read bounded HTML sample (max 128KB)
  const contentType = (h.get('content-type') || '').toLowerCase();
  let htmlSample = '';
  if (contentType.includes('text/html') || contentType.includes('xhtml')) {
    const text = await response.text();
    htmlSample = text.slice(0, 128 * 1024);
  }

  const findings: SiteAuditFinding[] = [];

  if (!httpsEnabled) {
    findings.push({
      id: 'site-no-https',
      title: 'Site served over unencrypted HTTP',
      severity: 'critical',
      summary: 'Final destination does not enforce HTTPS encryption.',
      attackerAbuse:
        'An attacker on shared Wi-Fi or an upstream network can read login passwords, session cookies, and modify pages in transit.',
      remediation: 'Enable TLS 1.2/1.3 certificates and redirect all HTTP port 80 requests to HTTPS 443.',
      copyFix: `server {\n  listen 80;\n  return 301 https://$host$request_uri;\n}`,
    });
  }

  if (httpsEnabled && !headersChecked['strict-transport-security']) {
    findings.push({
      id: 'site-missing-hsts',
      title: 'Missing Strict-Transport-Security (HSTS) header',
      severity: 'high',
      summary: 'Browsers are not instructed to remember HTTPS-only access.',
      attackerAbuse:
        'First-time visitors typing the domain without https:// can be exposed to SSL-stripping downgrade attempts.',
      remediation: 'Send a Strict-Transport-Security header with at least 1 year max-age.',
      copyFix: `add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;`,
    });
  }

  if (!headersChecked['content-security-policy']) {
    findings.push({
      id: 'site-missing-csp',
      title: 'Missing Content-Security-Policy (CSP) header',
      severity: 'high',
      summary: 'No browser policy restricts where scripts, frames, or forms can load/submit.',
      attackerAbuse:
        'If any page input reflects unescaped text, an attacker can chain it with injected scripts to steal tokens or hijack sessions.',
      remediation: 'Define a strict CSP restricting script-src and frame-ancestors.',
      copyFix: `add_header Content-Security-Policy "default-src 'self'; object-src 'none'; frame-ancestors 'self';" always;`,
    });
  }

  const csp = headersChecked['content-security-policy'] || '';
  if (!headersChecked['x-frame-options'] && !csp.toLowerCase().includes('frame-ancestors')) {
    findings.push({
      id: 'site-clickjacking',
      title: 'Missing clickjacking defense (X-Frame-Options / frame-ancestors)',
      severity: 'medium',
      summary: 'Pages can be embedded inside hidden third-party iframes.',
      attackerAbuse:
        'An attacker can overlay invisible buttons from your site over a decoy page to trick logged-in users into clicking sensitive actions.',
      remediation: 'Add X-Frame-Options: SAMEORIGIN or CSP frame-ancestors.',
      copyFix: `add_header X-Frame-Options "SAMEORIGIN" always;`,
    });
  }

  if (headersChecked['x-content-type-options']?.toLowerCase() !== 'nosniff') {
    findings.push({
      id: 'site-nosniff',
      title: 'Missing X-Content-Type-Options: nosniff',
      severity: 'low',
      summary: 'Browsers may MIME-sniff uploaded or static files as executable scripts.',
      attackerAbuse:
        'Disguised files could be interpreted as JavaScript in legacy or misconfigured browsers.',
      remediation: 'Add X-Content-Type-Options: nosniff on all responses.',
      copyFix: `add_header X-Content-Type-Options "nosniff" always;`,
    });
  }

  if (headersChecked['access-control-allow-origin'] === '*') {
    findings.push({
      id: 'site-wildcard-cors',
      title: 'Wildcard CORS header (Access-Control-Allow-Origin: *)',
      severity: 'medium',
      summary: 'Public cross-origin reads are permitted from any domain.',
      attackerAbuse:
        'If applied to user-specific or semi-private endpoints, third-party websites can read returned responses.',
      remediation: 'Restrict Access-Control-Allow-Origin to trusted frontend domains.',
      copyFix: `res.setHeader('Access-Control-Allow-Origin', 'https://app.yourdomain.com');`,
    });
  }

  if (headersChecked['x-powered-by']) {
    findings.push({
      id: 'site-powered-by',
      title: `Tech stack exposed via X-Powered-By (${headersChecked['x-powered-by']})`,
      severity: 'low',
      summary: 'Server advertises exact framework version in every HTTP response.',
      attackerAbuse:
        'Speeds up reconnaissance so attackers immediately target known CVEs for that framework.',
      remediation: 'Disable X-Powered-By in Express/server configuration.',
      copyFix: `app.disable('x-powered-by');`,
    });
  }

  // Cookie flag inspection
  const setCookies = typeof h.getSetCookie === 'function' ? h.getSetCookie() : [];
  for (const cookieStr of setCookies) {
    const lower = cookieStr.toLowerCase();
    const cookieName = cookieStr.split('=')[0] || 'cookie';
    if (!lower.includes('httponly') || (httpsEnabled && !lower.includes('secure'))) {
      findings.push({
        id: `site-cookie-${cookieName}`,
        title: `Cookie "${cookieName}" missing HttpOnly or Secure flag`,
        severity: 'high',
        summary: 'Session or tracking cookie lacks full browser protection flags.',
        attackerAbuse:
          'Missing HttpOnly lets injected scripts read the cookie; missing Secure risks leakage over plain HTTP.',
        remediation: 'Mark sensitive cookies with HttpOnly; Secure; SameSite=Lax.',
        copyFix: `res.cookie('${cookieName}', value, { httpOnly: true, secure: true, sameSite: 'lax' });`,
      });
      break;
    }
  }

  // Passive HTML checks
  if (htmlSample) {
    if (/<form[^>]+action\s*=\s*["']http:\/\//i.test(htmlSample)) {
      findings.push({
        id: 'site-insecure-form',
        title: 'HTML form submits over unencrypted http://',
        severity: 'critical',
        summary: 'Detected a form action pointing to an http:// endpoint.',
        attackerAbuse:
          'User inputs or credentials submitted in that form travel in cleartext across the network.',
        remediation: 'Update the form action URL to https:// or a relative path on an HTTPS site.',
        copyFix: `<form action="/login" method="POST">`,
      });
    }
    if (httpsEnabled && /<(script|iframe)[^>]+src\s*=\s*["']http:\/\//i.test(htmlSample)) {
      findings.push({
        id: 'site-mixed-script',
        title: 'Mixed active content (http:// script/iframe on HTTPS page)',
        severity: 'high',
        summary: 'HTTPS page references scripts or frames over plain HTTP.',
        attackerAbuse:
          'Active scripts fetched over HTTP can be tampered with on the network, compromising the HTTPS page.',
        remediation: 'Switch all script and iframe URLs to https://.',
        copyFix: `<script src="https://cdn.example.com/app.js"></script>`,
      });
    }
  }

  const penalty = findings.reduce((sum, f) => {
    if (f.severity === 'critical') return sum + 30;
    if (f.severity === 'high') return sum + 18;
    if (f.severity === 'medium') return sum + 10;
    return sum + 5;
  }, 0);
  const score = Math.max(0, 100 - penalty);
  const grade: SiteAuditResult['grade'] =
    score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';

  return {
    url: rawUrl,
    finalUrl,
    statusCode: response.status,
    httpsEnabled,
    grade,
    score,
    responseTimeMs,
    headersChecked,
    findings,
    scannedAt: new Date().toISOString(),
  };
}
