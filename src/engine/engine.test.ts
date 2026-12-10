import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeCodeAndAim,
  applyLoopholePatch,
  buildProgressiveOutput,
  createUnifiedDiff,
  STACK_PRESETS,
} from './codeAnalyzer';
import { analyzeScamMessage, formatCyberCrimeEvidenceReport, SCAM_SAMPLES } from './scamAnalyzer';
import { buildZipBlob } from './zipBuilder';

test('codeAnalyzer detects SQL injection, hardcoded secret, and patches cleanly', () => {
  const sample = STACK_PRESETS['web-api'].sampleCode;
  const findings = analyzeCodeAndAim(sample, STACK_PRESETS['web-api'].defaultAim);
  assert.ok(findings.length >= 4, 'Should detect multiple loopholes in web-api sample');

  const sqlFinding = findings.find((f) => f.ruleId === 'LH-SQL-INJ');
  assert.ok(sqlFinding, 'Should find SQL injection loophole');

  const { nextCode, applied } = applyLoopholePatch(sample, sqlFinding);
  assert.equal(applied, true);
  assert.ok(nextCode.includes('$1'), 'Patched SQL query should use parameterized placeholder');

  const diff = createUnifiedDiff('server/auth.ts', sample, nextCode);
  assert.ok(diff.includes('--- a/server/auth.ts'));
  assert.ok(diff.includes('+$1') || diff.includes('+$') || diff.includes('+  const user = await db.query'));
});

test('codeAnalyzer flags Aim mismatch when HTTPS is required but only port 80 is configured', () => {
  const nginxSnippet = `server {\n  listen 80;\n  server_name demo.local;\n}`;
  const findings = analyzeCodeAndAim(nginxSnippet, 'Serve HTTPS on port 443 only');
  const aimFinding = findings.find((f) => f.source === 'aim');
  assert.ok(aimFinding, 'Should detect Aim mismatch for missing HTTPS 443');
});

test('progressive output updates dynamically based on remaining findings', () => {
  const cleanCode = `const JWT_SECRET = process.env.JWT_SECRET ?? '';`;
  const findings = analyzeCodeAndAim(cleanCode, 'Keep secrets out of code');
  const lines = buildProgressiveOutput(cleanCode, 'Keep secrets out of code', findings);
  assert.ok(lines.some((l) => l.tone === 'green' && l.text.includes('passed')));
});

test('scamAnalyzer detects WhatsApp KYC scam and passes normal team message', () => {
  const scamRes = analyzeScamMessage(SCAM_SAMPLES[0].text);
  assert.equal(scamRes.verdict, 'scam');
  assert.ok(scamRes.extractedUrls.length === 1);
  assert.ok(scamRes.signals.length >= 3);

  const report = formatCyberCrimeEvidenceReport(SCAM_SAMPLES[0].text, scamRes);
  assert.ok(report.includes('Cyber-Crime Scam Evidence Summary'));
  assert.ok(report.includes('hdfc-kyc-verify-now.xyz'));

  const safeRes = analyzeScamMessage(SCAM_SAMPLES[2].text);
  assert.equal(safeRes.verdict, 'safe');
});

test('zipBuilder creates a valid PKZIP archive blob', async () => {
  const blob = buildZipBlob([
    { name: 'manifest.json', content: '{"name":"test"}' },
    { name: 'README.md', content: '# hello' },
  ]);
  const buf = new Uint8Array(await blob.arrayBuffer());
  assert.equal(buf[0], 0x50); // 'P'
  assert.equal(buf[1], 0x4b); // 'K'
});
