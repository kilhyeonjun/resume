// @ts-check
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

const moved = {
  '/experience/gameduo': '/#career',
  '/experience/jnpmedi': '/#career',
  '/experience/medgo': '/#career',
  '/experience/simplehan': '/#career',
  '/experience/personal': '/portfolio/#others',
  '/portfolio/realtime-game-chat': '/#chat',
  '/portfolio/rds-saturation-rca': '/#agg',
  '/portfolio/shared-package-ci-platform': '/portfolio/#company',
  '/portfolio/ai-agent-control-platform': '/portfolio/#company',
  '/portfolio/daesin-logistics-bot': '/portfolio/#dispatch-ledger',
  // 개인 작업의 상세 화면은 포트폴리오 한 화면으로 합쳤다.
  '/portfolio/ai-coding-harness': '/portfolio/#ai-coding-harness',
  '/portfolio/concert-reservation': '/portfolio/#concert-reservation',
  '/portfolio/dispatch-ledger': '/portfolio/#dispatch-ledger',
  '/portfolio/family-budget-demo': '/portfolio/#family-budget-demo',
  '/portfolio/flex-work-schedule': '/portfolio/#flex-work-schedule',
  '/resume-print': '/resume.pdf',
  '/resume-ats': '/resume.pdf',
  '/experience-print': '/#career',
  '/portfolio-print': '/portfolio/',
};

// 영어판은 새 한국어 원고로 다시 쓸 때까지 같은 내용의 한국어 화면으로 보낸다.
const english = Object.fromEntries([
  ['/en', '/'],
  ['/en/portfolio', '/portfolio/'],
  ...Object.entries(moved).map(([from, to]) => [`/en${from}`, to]),
]);

export default defineConfig({
  site: 'https://career.kilpenguin.com',
  integrations: [sitemap()],
  redirects: { ...moved, ...english, '/og-image': '/' },
});
