import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));

// 개편 전 사이트맵, 인쇄 화면, PDF로 공개했던 주소
const experience = ['gameduo', 'jnpmedi', 'medgo', 'personal', 'simplehan'].map((slug) => `/experience/${slug}/`);
const portfolio = [
  'ai-agent-control-platform', 'ai-coding-harness', 'concert-reservation', 'daesin-logistics-bot', 'family-budget-demo',
  'flex-work-schedule', 'rds-saturation-rca', 'realtime-game-chat', 'shared-package-ci-platform',
].map((slug) => `/portfolio/${slug}/`);
const pages = ['/', '/portfolio/', '/resume-print/', '/resume-ats/', '/experience-print/', '/portfolio-print/', ...experience, ...portfolio];
const published = [
  ...pages, ...pages.map((path) => `/en${path}`), '/og-image/', '/og-image.png',
  ...['resume-hr', 'resume-ats', 'career-detail', 'portfolio'].flatMap((name) => [`/pdf/${name}-ko.pdf`, `/pdf/${name}-en.pdf`]),
];

const fileOf = (path) => join(dist, path.endsWith('/') ? `${path}index.html` : path);

async function assertReachable(href, from) {
  const { pathname, hash } = new URL(href, 'https://site.invalid');
  const file = fileOf(pathname);
  assert.ok(existsSync(file), `${from} → ${href}`);
  if (!file.endsWith('.html')) return;
  const html = await readFile(file, 'utf8');
  assert.doesNotMatch(html, /http-equiv="refresh"/, `${from} → ${href} 두 번 이동`);
  if (hash) assert.ok(html.includes(`id="${hash.slice(1)}"`), `${from} → ${href}`);
}

test('공개했던 주소는 모두 새 화면이나 새 이력서로 이어진다', async () => {
  for (const path of published) {
    assert.ok(existsSync(fileOf(path)), path);
    if (!path.endsWith('/')) continue;
    const target = (await readFile(fileOf(path), 'utf8')).match(/http-equiv="refresh" content="0;url=([^"]+)"/)?.[1];
    if (target) await assertReachable(target, path);
  }
});

test('화면 안의 링크와 자료는 모두 있다', async () => {
  const files = (await readdir(dist, { recursive: true })).filter((name) => name.endsWith('.html'));
  for (const name of files) {
    const html = await readFile(join(dist, name), 'utf8');
    if (html.includes('http-equiv="refresh"')) continue;
    for (const [, href] of html.matchAll(/(?:href|src)="([/#][^"]*)"/g)) {
      const here = `/${name.replace(/index\.html$/, '')}`;
      await assertReachable(href.startsWith('#') ? here + href : href, here);
    }
  }
});
