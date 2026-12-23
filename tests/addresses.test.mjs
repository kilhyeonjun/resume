import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));

// 개편 전 사이트맵, 인쇄 화면, PDF로 공개했던 주소
const experience = ['gameduo', 'jnpmedi', 'medgo', 'personal', 'simplehan'].map((slug) => `/experience/${slug}/`);
const portfolio = [
  'ai-agent-control-platform', 'ai-coding-harness', 'concert-reservation', 'daesin-logistics-bot', 'family-budget-demo',
  'flex-work-schedule', 'rds-saturation-rca', 'realtime-game-chat', 'shared-package-ci-platform',
].map((slug) => `/portfolio/${slug}/`);
const pages = ['/', '/portfolio/', '/resume-print/', '/resume-ats/', '/experience-print/', '/portfolio-print/', ...experience, ...portfolio];
const published = [
  '/career/', '/career.pdf',
  ...pages, ...pages.map((path) => `/en${path}`), '/og-image/', '/og-image.png',
  ...['resume-hr', 'resume-ats', 'career-detail', 'portfolio'].flatMap((name) => [`/pdf/${name}-ko.pdf`, `/pdf/${name}-en.pdf`]),
];

const { person, jobs, skills, education, certificates, activities, others } = JSON.parse(await readFile(new URL('../src/content.json', import.meta.url), 'utf8'));
const required = [
  person.name, person.location, person.email, education, certificates,
  ...skills.map((skill) => skill.text),
  ...jobs.flatMap((job) => [job.company, job.title, job.when]),
  ...activities.map((item) => item.text),
];
const squash = (text) => text.normalize('NFKC').replace(/\s+/g, '');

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

test('첫 화면에 회사, 직책, 기간, 기술, 학력, 자격, 공개 활동이 보인다', async () => {
  // 인쇄용 이력서는 화면에서 숨겨져 있어 뺀다.
  const [screen] = (await readFile(fileOf('/'), 'utf8')).split('<div class="print"');
  const text = squash(screen.slice(screen.indexOf('<body')).replace(/<(script|style)[\s\S]*?<\/\1>|<[^>]+>/g, ''));
  for (const item of required) assert.ok(text.includes(squash(item)), item);
  for (const { url } of activities) assert.ok(screen.includes(`href="${url}"`), url);
});

test('개인 작업의 옛 상세 주소는 같은 내용이 모두 있는 자리로 이어진다', async () => {
  const html = await readFile(fileOf('/portfolio/'), 'utf8');
  for (const work of others) {
    assert.match(await readFile(fileOf(`/portfolio/${work.slug}/`), 'utf8'), new RegExp(`url=/portfolio/#${work.slug}"`));
    const part = html.slice(html.indexOf(`id="${work.slug}"`)).split('</article>')[0];
    const text = squash(part.replace(/<[^>]+>/g, ''));
    const flow = work.flow ? [work.flow.title, work.flow.first, work.flow.second, ...work.flow.rows.flat().flatMap((node) => [node.name, node.text, node.via ?? ''])] : [];
    const { title, name, role, summary, situation, choices, checked, limit, stack, links, shots = [] } = work;
    for (const item of [title, name, role, summary, situation, ...choices, checked, limit, stack, ...flow, ...shots.map((shot) => shot.text)]) {
      assert.ok(text.includes(squash(item)), `${name}: ${item}`);
    }
    for (const src of [...links.map((link) => link.url), ...shots.map((shot) => shot.src)]) assert.ok(part.includes(`"${src}"`), `${name}: ${src}`);
  }
});

async function readPDF(path) {
  const loading = getDocument({ data: new Uint8Array(await readFile(fileOf(path))), disableFontFace: true });
  const pdf = await loading.promise;
  let text = '';
  for (let number = 1; number <= pdf.numPages; number++) {
    text += (await (await pdf.getPage(number)).getTextContent()).items.map((item) => item.str).join('');
  }
  await loading.destroy();
  return squash(text);
}

test('경력기술서는 화면과 PDF에 맡은 일을 모두 싣는다', async () => {
  const html = await readFile(fileOf('/career/'), 'utf8');
  const pdf = await readPDF('/career.pdf');
  for (const job of jobs) {
    assert.ok(pdf.includes(squash(job.company + job.title + job.when)), job.company);
    for (const work of job.works) {
      assert.ok(html.includes(`id="${work.id}"`), work.id);
      assert.ok(pdf.includes(squash(work.title + work.career.when)), work.title);
    }
  }
});

test('이력서 PDF에서 회사, 직책, 기간이 이 순서로 이어 읽힌다', async () => {
  const text = await readPDF('/resume.pdf');
  const screenOnly = activities.filter((item) => item.screenOnly).map((item) => item.text);
  for (const item of required) assert.equal(text.includes(squash(item)), !screenOnly.includes(item), item);
  for (const job of jobs) assert.ok(text.includes(squash(job.company + job.title + job.when)), job.company);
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
