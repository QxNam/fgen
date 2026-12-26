import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const rules: ReadonlyArray<[string, RegExp]> = [
  ['private-key', /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/],
  ['github-token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b/],
  ['google-api-key', /\bAIza[A-Za-z0-9_-]{35}\b/],
  ['supabase-secret', /\bsb_secret_[A-Za-z0-9_-]{20,}\b/],
  ['aws-access-key', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['jwt-like-token', /\beyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/],
];

export function inspectFile(path: string, content: Buffer): string[] {
  const name = basename(path);
  const findings: string[] = [];
  if (name.startsWith('.env') && name !== '.env.example') {
    findings.push('environment-file');
  }
  if (content.includes(0)) return findings;
  const text = content.toString('utf8');
  if (name === '.env.example' && /^[ \t]*(?:export[ \t]+)?[A-Za-z_][A-Za-z0-9_]*[ \t]*=[ \t]*[^\s#]/m.test(text)) {
    findings.push('nonempty-env-example');
  }
  for (const [label, pattern] of rules) {
    if (pattern.test(text)) findings.push(label);
  }
  return findings;
}

function main(): void {
  const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  const paths = new Set(execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  }).split('\0').filter(Boolean));
  let count = 0;
  let failed = false;
  for (const path of paths) {
    const absolute = resolve(root, path);
    // Ignore deleted files and do not follow symlinks outside the checkout.
    let stat;
    try { stat = lstatSync(absolute); } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue;
      throw error;
    }
    if (!stat.isFile()) continue;
    count++;
    for (const rule of inspectFile(path, readFileSync(absolute))) {
      failed = true;
      console.error(`Secret check: ${JSON.stringify(path)} (${rule})`);
    }
  }
  if (failed) {
    console.error('Secret check failed; no matched values were printed.');
    process.exitCode = 1;
  } else {
    console.log(`Secret check passed: ${count} files checked (heuristic, not a full security scan).`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
