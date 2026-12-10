import test from 'node:test';
import assert from 'node:assert/strict';
import { isBlockedIp, validateSafePublicUrl } from './urlSafety';

test('isBlockedIp blocks loopback, private, and cloud metadata IPs', () => {
  assert.equal(isBlockedIp('127.0.0.1'), true);
  assert.equal(isBlockedIp('10.0.0.5'), true);
  assert.equal(isBlockedIp('172.16.10.1'), true);
  assert.equal(isBlockedIp('192.168.1.1'), true);
  assert.equal(isBlockedIp('169.254.169.254'), true);
  assert.equal(isBlockedIp('::1'), true);
  assert.equal(isBlockedIp('::ffff:127.0.0.1'), true);
  assert.equal(isBlockedIp('8.8.8.8'), false);
});

test('validateSafePublicUrl rejects localhost and non-http schemes', async () => {
  await assert.rejects(() => validateSafePublicUrl('http://localhost:3000'));
  await assert.rejects(() => validateSafePublicUrl('http://127.0.0.1:8080'));
  await assert.rejects(() => validateSafePublicUrl('file:///etc/passwd'));
  await assert.rejects(() => validateSafePublicUrl('http://169.254.169.254/latest/meta-data'));
});
