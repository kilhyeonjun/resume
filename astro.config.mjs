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
  '/portfolio/daesin-logistics-bot': '/portfolio/dispatch-ledger/',
  '/resume-print': '/resume.pdf',
  '/resume-ats': '/resume.pdf',
  '/experience-print': '/#career',
  '/portfolio-print': '/portfolio/',
};
const kept = ['ai-coding-harness', 'concert-reservation', 'family-budget-demo', 'flex-work-schedule'];

// 영어판은 새 한국어 원고로 다시 쓸 때까지 같은 내용의 한국어 화면으로 보낸다.
const english = Object.fromEntries([
  ['/en', '/'],
  ['/en/portfolio', '/portfolio/'],
  ...kept.map((slug) => [`/en/portfolio/${slug}`, `/portfolio/${slug}/`]),
  ...Object.entries(moved).map(([from, to]) => [`/en${from}`, to]),
]);

export default defineConfig({
  site: 'https://career.kilpenguin.com',
  integrations: [sitemap()],
  redirects: { ...moved, ...english, '/og-image': '/' },
});
