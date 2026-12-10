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
      title: 'Site runs on plain HTTP without encryption',
      severity: 'critical',
      summary: 'Traffic between the browser and server is sent in cleartext.',
      attackerAbuse:
        'Anyone on the same Wi-Fi or network path can read login passwords, session cookies, and page data.',
      remediation: 'Install a TLS certificate and redirect all port 80 traffic to HTTPS.',
      copyFix: `server {\n  listen 80;\n  return 301 https://$host$request_uri;\n}`,
    });
  }

  if (httpsEnabled && !headersChecked['strict-transport-security']) {
    findings.push({
      id: 'site-missing-hsts',
      title: 'Missing Strict-Transport-Security (HSTS) header',
      severity: 'high',
      summary: 'Browsers are not told to force HTTPS on future visits.',
      attackerAbuse:
        'If someone types the domain without https://, an attacker on the network can intercept the first request before it redirects.',
      remediation: 'Add a Strict-Transport-Security header with a 1-year max-age.',
      copyFix: `add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;`,
    });
  }

  if (!headersChecked['content-security-policy']) {
    findings.push({
      id: 'site-missing-csp',
      title: 'Missing Content-Security-Policy (CSP) header',
      severity: 'high',
      summary: 'The browser has no rule limiting which scripts or frames can run.',
      attackerAbuse:
        'If an attacker finds any place to inject HTML or script on the page, nothing stops that script from reading tokens or running actions.',
      remediation: 'Send a Content-Security-Policy header restricting script-src and frame-ancestors.',
      copyFix: `add_header Content-Security-Policy "default-src 'self'; object-src 'none'; frame-ancestors 'self';" always;`,
    });
  }

  const csp = headersChecked['content-security-policy'] || '';
  if (!headersChecked['x-frame-options'] && !csp.toLowerCase().includes('frame-ancestors')) {
    findings.push({
      id: 'site-clickjacking',
      title: 'Missing clickjacking header (X-Frame-Options)',
      severity: 'medium',
      summary: 'Other websites can embed this page inside a hidden iframe.',
      attackerAbuse:
        'A decoy page can sit over invisible buttons from your site and trick signed-in users into clicking them.',
      remediation: 'Set X-Frame-Options: SAMEORIGIN or use CSP frame-ancestors.',
      copyFix: `add_header X-Frame-Options "SAMEORIGIN" always;`,
    });
  }

  if (headersChecked['x-content-type-options']?.toLowerCase() !== 'nosniff') {
    findings.push({
      id: 'site-nosniff',
      title: 'Missing X-Content-Type-Options: nosniff',
      severity: 'low',
      summary: 'Browsers may guess file types instead of trusting Content-Type.',
      attackerAbuse:
        'Uploaded text or image files could be executed as scripts if a browser misreads their format.',
      remediation: 'Add X-Content-Type-Options: nosniff to every response.',
      copyFix: `add_header X-Content-Type-Options "nosniff" always;`,
    });
  }

  if (!headersChecked['referrer-policy']) {
    findings.push({
      id: 'site-referrer-policy',
      title: 'Missing Referrer-Policy header',
      severity: 'low',
      summary: 'Full page URLs can leak in the Referer header when users click outbound links.',
      attackerAbuse:
        'If a URL holds a reset token or private ID, external sites linked from that page receive it in their logs.',
      remediation: 'Set Referrer-Policy to strict-origin-when-cross-origin.',
      copyFix: `add_header Referrer-Policy "strict-origin-when-cross-origin" always;`,
    });
  }

  if (headersChecked['access-control-allow-origin'] === '*') {
    findings.push({
      id: 'site-wildcard-cors',
      title: 'Wildcard CORS policy (Access-Control-Allow-Origin: *)',
      severity: 'medium',
      summary: 'Any external website can read responses from this URL.',
      attackerAbuse:
        'If this endpoint ever returns user-specific data, third-party scripts on other sites can fetch and read it.',
      remediation: 'Limit Access-Control-Allow-Origin to your own frontend domain.',
      copyFix: `res.setHeader('Access-Control-Allow-Origin', 'https://app.yourdomain.com');`,
    });
  }

  if (headersChecked['server'] && /\/\d+\.\d+/.test(headersChecked['server'])) {
    findings.push({
      id: 'site-server-version',
      title: `Server header exposes software version (${headersChecked['server']})`,
      severity: 'low',
      summary: 'Responses include the exact web server version number.',
      attackerAbuse:
        'Automated scanners look for version strings to quickly match known exploits for that release.',
      remediation: 'Hide version numbers in your web server config.',
      copyFix: `server_tokens off;`,
    });
  }

  if (headersChecked['x-powered-by']) {
    findings.push({
      id: 'site-powered-by',
      title: `X-Powered-By leaks backend framework (${headersChecked['x-powered-by']})`,
      severity: 'low',
      summary: 'Every response advertises the backend framework name.',
      attackerAbuse:
        'Gives scanners an easy shortcut to test framework-specific issues.',
      remediation: 'Disable the X-Powered-By header in Express.',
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
