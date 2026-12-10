import type { ScamCheckResult, ScamSignal } from './types';

export const SCAM_SAMPLES = [
  {
    id: 'whatsapp-kyc',
    label: 'WhatsApp Bank KYC',
    text: `URGENT NOTICE: Your HDFC Bank account will be BLOCKED tonight at 9:30 PM because your KYC is expired. Click immediately to verify PAN & OTP: http://hdfc-kyc-verify-now.xyz/login or call +91-98201-44910.`,
  },
  {
    id: 'parcel-scam',
    label: 'Customs Parcel Trap',
    text: `IndiaPost / FedEx: Your package #IN9921 is held at customs due to unpaid Rs.49 fee. Pay within 2 hours to avoid return: https://bit.ly/3xParcelFee99`,
  },
  {
    id: 'safe-msg',
    label: 'Normal Team Message',
    text: `Hey! I pushed the updated login fix to the staging branch. Can you check the pull request when you have 5 minutes?`,
  },
];

const SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'rb.gy',
  'is.gd',
  'cutt.ly',
  'shorturl.at',
]);

const RISKY_TLDS = ['.xyz', '.top', '.click', '.loan', '.work', '.gq', '.tk', '.ml', '.buzz', '.vip'];

export function analyzeScamMessage(messageText: string): ScamCheckResult {
  const trimmed = messageText.trim();
  const signals: ScamSignal[] = [];

  const urlMatches = trimmed.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/gi) ?? [];
  const extractedUrls = Array.from(new Set(urlMatches));

  const phoneMatches = trimmed.match(/(?:\+?\d[\d\s-]{8,15}\d)/g) ?? [];
  const upiMatches = trimmed.match(/\b[a-zA-Z0-9._-]+@[a-zA-Z]{3,}\b/g) ?? [];
  const extractedPhonesOrHandles = Array.from(
    new Set([...phoneMatches.map((s) => s.trim()), ...upiMatches])
  );

  let score = 0;

  // 1. Urgency / fear tactics
  if (/(urgent|immediately|blocked|suspended|within \d+ hours|tonight|last warning|act now|legal action|arrest|disconnect)/i.test(trimmed)) {
    score += 30;
    signals.push({
      id: 'scam-urgency',
      label: 'Artificial urgency or threat',
      severity: 'high',
      detail: 'Pressures the reader with immediate account blocking, arrest, or service cutoff.',
    });
  }

  // 2. Credential / OTP / KYC / Payment bait
  if (/(otp|pin|cvv|kyc|pan card|aadhaar|bank details|verify account|pay rs\.?|fee|reward|lottery|winner|refund)/i.test(trimmed)) {
    score += 28;
    signals.push({
      id: 'scam-bait',
      label: 'Sensitive credential or payment request',
      severity: 'critical',
      detail: 'Asks for OTP, KYC verification, fee payment, or banking credentials.',
    });
  }

  // 3. Brand impersonation + external link
  if (/(hdfc|sbi|icici|paypal|whatsapp|fedex|indias?post|amazon|netflix|instagram|apple|microsoft|income tax)/i.test(trimmed) && extractedUrls.length > 0) {
    score += 18;
    signals.push({
      id: 'scam-brand',
      label: 'Brand impersonation with external link',
      severity: 'high',
      detail: 'Claims to represent a major bank, courier, or service while linking outside official domains.',
    });
  }

  // 4. Inspect URLs
  for (const rawUrl of extractedUrls) {
    try {
      const parsed = new URL(rawUrl);
      const host = parsed.hostname.toLowerCase();
      if (parsed.protocol === 'http:') {
        score += 20;
        signals.push({
          id: `scam-http-${host}`,
          label: `Unencrypted HTTP link (${host})`,
          severity: 'high',
          detail: 'Legitimate banking and login portals never ask for credentials over unencrypted http://.',
        });
      }
      if (SHORTENER_DOMAINS.has(host)) {
        score += 22;
        signals.push({
          id: `scam-short-${host}`,
          label: `Hidden destination URL shortener (${host})`,
          severity: 'high',
          detail: 'Masks the real target website so users cannot verify where the link goes.',
        });
      }
      if (RISKY_TLDS.some((tld) => host.endsWith(tld))) {
        score += 25;
        signals.push({
          id: `scam-tld-${host}`,
          label: `High-risk disposable domain (${host})`,
          severity: 'critical',
          detail: 'Uses a low-cost TLD commonly abused in disposable phishing campaigns.',
        });
      }
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
        score += 30;
        signals.push({
          id: `scam-ip-${host}`,
          label: `Raw IP address link (${host})`,
          severity: 'critical',
          detail: 'Links directly to a numeric server IP rather than a verified domain name.',
        });
      }
    } catch {
      score += 15;
    }
  }

  const confidence = Math.min(99, Math.max(trimmed.length > 0 ? 12 : 0, score));
  const verdict: ScamCheckResult['verdict'] =
    score >= 50 ? 'scam' : score >= 25 ? 'suspicious' : 'safe';

  const headline =
    verdict === 'scam'
      ? 'Fake / Scam Message Detected'
      : verdict === 'suspicious'
        ? 'Suspicious Message — Verify Before Clicking'
        : 'No Scam Patterns Found';

  const beginnerAdvice =
    verdict === 'scam'
      ? 'Do NOT click the link, call the number, or share any OTP. Block the sender and report to cybercrime.'
      : verdict === 'suspicious'
        ? 'Check directly inside the official app or website instead of tapping links in this message.'
        : 'Message appears safe, though always confirm unexpected money or password requests directly.';

  return {
    verdict,
    confidence,
    headline,
    beginnerAdvice,
    signals,
    extractedUrls,
    extractedPhonesOrHandles,
    analyzedAt: new Date().toISOString(),
  };
}

export function formatCyberCrimeEvidenceReport(messageText: string, result: ScamCheckResult): string {
  const lines: string[] = [
    `# loopHole Cyber-Crime Scam Evidence Summary`,
    ``,
    `- **Analyzed At**: ${result.analyzedAt}`,
    `- **Verdict**: ${result.headline} (${result.confidence}% risk confidence)`,
    `- **Recommended Action**: ${result.beginnerAdvice}`,
    ``,
    `## Extracted Indicators of Compromise (IOCs)`,
    `- **URLs Found**: ${result.extractedUrls.length > 0 ? result.extractedUrls.join(', ') : 'None'}`,
    `- **Phones / Handles**: ${result.extractedPhonesOrHandles.length > 0 ? result.extractedPhonesOrHandles.join(', ') : 'None'}`,
    ``,
    `## Detected Fraud & Phishing Signals`,
  ];

  if (result.signals.length === 0) {
    lines.push(`- None detected.`);
  } else {
    for (const s of result.signals) {
      lines.push(`- **[${s.severity.toUpperCase()}] ${s.label}**: ${s.detail}`);
    }
  }

  if (result.aiSummary) {
    lines.push(``, `## AI Forensic Reasoning`, result.aiSummary);
  }

  lines.push(
    ``,
    `## Submitted Message Content`,
    '```text',
    messageText.trim() || '(Image screenshot submitted)',
    '```'
  );

  return lines.join('\n');
}
