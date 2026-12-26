import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inspectFile } from '../scripts/check-secrets';

test('secret check permits the empty environment template and flags populated env files', () => {
  assert.deepEqual(inspectFile('.env.example', Buffer.from('GEMINI_API_KEY=\nAPP_URL=\n# DISABLE_HMR=true\n')), []);
  assert.ok(inspectFile('.env.example', Buffer.from('TOKEN=not-empty\n')).includes('nonempty-env-example'));
  assert.ok(inspectFile('config/.env.local', Buffer.from('TOKEN=\n')).includes('environment-file'));
});

test('secret check flags constructed synthetic credential patterns without logging values', () => {
  const token = ['ghp_', 'x'.repeat(36)].join('');
  const marker = ['-----BEGIN ', 'PRIVATE KEY-----'].join('');
  assert.deepEqual(inspectFile('fixture.txt', Buffer.from(token)), ['github-token']);
  assert.deepEqual(inspectFile('fixture.txt', Buffer.from(marker)), ['private-key']);
  assert.deepEqual(inspectFile('fixture.txt', Buffer.from('ordinary prose')), []);
});
