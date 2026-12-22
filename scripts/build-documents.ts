/** 빌드한 화면에서 이력서와 경력기술서 PDF, 이력서 미리 보기 그림, 공유 그림을 만든다. */
import { createServer } from 'node:http';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer, { type Page } from 'puppeteer';
import { validatePDF } from './pdf-contract';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const types: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

// 이미 배포한 PDF 주소도 새 문서를 연다.
const oldPDFs = { 'resume-hr': 'resume', 'resume-ats': 'resume', portfolio: 'resume', 'career-detail': 'career' };

const server = createServer(async (request, response) => {
  const path = new URL(request.url!, 'http://localhost').pathname;
  const file = path.startsWith('/pdfjs/')
    ? join(root, 'node_modules/pdfjs-dist/build', path.slice('/pdfjs/'.length))
    : join(dist, path.endsWith('/') ? `${path}index.html` : path);
  try {
    const body = await readFile(file);
    response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
const address = server.address();
if (!address || typeof address === 'string') throw new Error('빌드 서버 주소를 얻지 못했습니다.');
const home = `http://127.0.0.1:${address.port}/`;
const browser = await puppeteer.launch({ args: ['--no-sandbox', '--font-render-hinting=none'] });

async function open(path: string): Promise<Page> {
  const page = await browser.newPage();
  await page.goto(home + path, { waitUntil: 'load' });
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return (await document.fonts.load('700 16px "Wanted KH"', '길')).length > 0;
  });
  if (!loaded) throw new Error('화면 글꼴을 불러오지 못했습니다.');
  return page;
}

async function makePDF(path: string, title: string, length?: number): Promise<Uint8Array> {
  const page = await open(path);
  await page.emulateMediaType('print');
  const expected = await page.evaluate((title) => {
    document.title = `${document.querySelector('.rs h1')!.textContent} ${title}`;
    const walker = document.createTreeWalker(document.querySelector('.rs')!, NodeFilter.SHOW_TEXT);
    const texts: string[] = [];
    while (walker.nextNode()) texts.push(walker.currentNode.textContent!);
    return texts;
  }, title);
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  const pages = await validatePDF(pdf, expected, length);
  if (length && pages !== length) throw new Error(`${title}는 ${length}쪽이어야 합니다. 지금은 ${pages}쪽입니다.`);
  await page.close();
  return pdf;
}

async function makePreviews(pdf: Uint8Array): Promise<void> {
  const page = await browser.newPage();
  await page.goto(`${home}favicon.svg`);
  const images = await page.evaluate(async (base64, library) => {
    const pdfjs = await import(`${library}pdf.min.mjs`);
    pdfjs.GlobalWorkerOptions.workerSrc = `${library}pdf.worker.min.mjs`;
    const document_ = await pdfjs.getDocument({ data: Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)) }).promise;
    const urls: string[] = [];
    for (let number = 1; number <= document_.numPages; number++) {
      const sheet = await document_.getPage(number);
      const canvas = document.createElementNS('http://www.w3.org/1999/xhtml', 'canvas') as HTMLCanvasElement;
      const viewport = sheet.getViewport({ scale: 910 / sheet.getViewport({ scale: 1 }).width });
      canvas.width = 910;
      canvas.height = 1287;
      await sheet.render({ canvas, viewport }).promise;
      urls.push(canvas.toDataURL('image/webp', 0.7));
    }
    return urls;
  }, Buffer.from(pdf).toString('base64'), `${home}pdfjs/`);
  await Promise.all(images.map((url, i) => writeFile(join(dist, `resume-${i + 1}.webp`), Buffer.from(url.split(',')[1], 'base64'))));
  await page.close();
}

async function makeShareImage(): Promise<void> {
  const page = await open('');
  await page.setViewport({ width: 1200, height: 630 });
  await page.addStyleTag({
    content: `.site, .side, .toc-m, .intro > div:last-child, .mx-r ~ .mx-r, .case, .block, .foot { display: none !important; }
      .shell { display: block !important; }
      .intro { display: block !important; padding: 64px 64px 44px !important; }
      .intro h1 { font-size: 88px !important; gap: 28px !important; }
      .intro h1 small { font-size: 36px !important; }
      .say { font-size: 41px !important; margin-top: 22px !important; }
      .mx { height: 300px; }
      .mx-h, .mx-r { padding-inline: 64px !important; grid-template-columns: 250px 1fr 1fr !important; }
      .mx-h { display: grid !important; height: 56px !important; font-size: 20px !important; }
      .mx svg { max-height: none !important; }
      .mx .lb, .mx-m, .mx-h > :last-child { display: none !important; }
      .mx-c, .mx-h > * { grid-column: auto !important; }`,
  });
  await page.screenshot({ path: join(dist, 'og-image.png') });
  await page.close();
}

try {
  const resume = await makePDF('', '이력서', 2);
  await writeFile(join(dist, 'resume.pdf'), resume);
  await writeFile(join(dist, 'career.pdf'), await makePDF('career/', '경력기술서'));
  await mkdir(join(dist, 'pdf'), { recursive: true });
  await Promise.all(
    Object.entries(oldPDFs).flatMap(([name, now]) => ['ko', 'en'].map((lang) => copyFile(join(dist, `${now}.pdf`), join(dist, 'pdf', `${name}-${lang}.pdf`)))),
  );
  await makePreviews(resume);
  await makeShareImage();
} finally {
  await browser.close();
  server.close();
}
