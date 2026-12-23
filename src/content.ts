import source from './content.json';

export interface FlowNode {
  name: string;
  text: string;
  /** 왼쪽 칸에서 이 칸으로 넘어오는 조건이나 동작 */
  via?: string;
  /** 오른쪽 칸으로 가는 화살표 */
  right?: boolean;
  /** 아래 칸으로 가는 화살표 */
  down?: boolean;
}
export interface Flow {
  title: string;
  first: string;
  second: string;
  rows: FlowNode[][];
}
/** 전후 구조 그림. 자료 형식은 figures/draw.mjs를 따른다. */
export interface Graph {
  alt: string;
  cap?: string;
  before: { title: string; layers: string[][]; edges: string[][] };
  after: { title: string; layers: string[][]; edges: string[][] };
}
export interface CaseStudy {
  figure: Graph;
  /** 목차에 쓰는 짧은 이름과 옆에 붙는 결과 */
  tab: string;
  mark: string;
  title: string;
  struck?: { before: string; wrong: string; right: string; after: string };
  result: string;
  metricName: string;
  env: string;
  role: string;
  situation: string;
  musts: string[];
  /** 문장에서 그림과 같은 번호를 붙일 구절. 순서가 번호다. */
  numbered: string[];
  /** 직접 그린 그림(figures/<id>-wide.svg, <id>-tall.svg)의 제목과 설명 */
  drawing?: { title: string; alt: string; cap?: string };
  options: { name: string; note: string; chosen: boolean }[];
  why: string;
  fixes?: { before: string; after: string }[];
  results: string[];
  cost: string;
  limit: string;
  redo: string;
  posts: { label: string; url: string }[];
}
/** 전체 사례 표에 싣는 말 */
interface Row {
  changed: string;
  proof: string;
}
/** 대표 사례보다 짧게, 그림과 함께 포트폴리오에 싣는 글 */
interface Change {
  figure: Graph;
  row: Row;
  title: string;
  text: string;
  options?: CaseStudy['options'];
  result: string;
  cost?: string;
  limit: string;
}
/** 경력기술서에 싣는 글. 제목, 역할, 수치는 업무의 것을 쓴다. */
interface Career {
  when: string;
  situation: string;
  did: string;
  decision?: string;
  result: string;
  stack?: string;
}
interface Work {
  /** 바꾸지 않는다. 화면 안 주소와 다른 도구가 이 이름으로 업무를 찾는다. */
  id: string;
  title: string;
  role?: string;
  career: Career;
  /** 공개한 수치와 잰 환경. 같은 업무의 글은 `{value}`처럼 이름으로 가져다 쓴다. */
  metric?: Record<string, string>;
  /** 이력서에 제목과 함께 싣는 글 */
  short?: { label?: string; text: string }[];
  /** 이력서에 한 줄로 싣는 글 */
  line?: string;
  link?: { label: string; url: string };
  home?: { title: string; how: string; result: string; env: string; measure: string; outcomes?: { when: string; then: string; changed?: boolean }[] };
  point?: { label: string; text: string };
  case?: CaseStudy;
  change?: Change;
}
interface Job {
  id: string;
  company: string;
  title: string;
  when: string;
  note?: string;
  business: string;
  brief: string;
  works: Work[];
  /** 경력기술서에 기간과 한 줄로만 싣는 나머지 업무 */
  more?: { when: string; text: string }[];
}
export interface OtherWork {
  slug: string;
  title: string;
  name: string;
  role: string;
  summary: string;
  situation: string;
  choices: string[];
  checked: string;
  limit: string;
  stack: string;
  links: { label: string; url: string }[];
  figure: Graph;
  flow?: Flow;
  shots?: { src: string; alt: string; text: string }[];
}
interface Content extends Omit<typeof source, 'jobs' | 'others' | 'activities'> {
  jobs: Job[];
  /** screenOnly는 두 쪽짜리 이력서 PDF에는 싣지 않는다. */
  activities: { kind: string; text: string; url: string; screenOnly?: boolean }[];
  others: OtherWork[];
}

const fillMetric = (work: Work): Work =>
  JSON.parse(
    JSON.stringify(work).replace(/\{(\w+)\}/g, (_, name: string) => {
      const value = work.metric?.[name];
      if (!value) throw new Error(`${work.id} 업무의 metric에 ${name} 값이 없습니다.`);
      return value;
    }),
  );
const filled = { ...source, jobs: (source.jobs as Job[]).map((job) => ({ ...job, works: job.works.map(fillMetric) })) };

// "약"과 숫자가 다른 줄로 갈라지지 않게 묶는다.
export const content: Content = JSON.parse(JSON.stringify(filled).replace(/약 (?=\d)/g, '약\u00a0'));

const works = content.jobs.flatMap((job) => job.works);
const pick = <Key extends keyof Work>(ids: string[], key: Key) =>
  ids.map((id) => {
    const part = works.find((work) => work.id === id)?.[key];
    if (!part) throw new Error(`${id} 업무에 ${key} 원고가 없습니다.`);
    return { id, ...(part as NonNullable<Work[Key]> & object) };
  });

/** 줄어든 비율은 metric에서만 읽어, 고치기 전을 100으로 놓았을 때 남은 양으로 바꾼다. */
function bars({ id, metric }: Work) {
  const left = (cut: string) => 100 - Number(cut.match(/\d+/)![0]);
  if (id === 'chat') {
    return {
      title: '남은 접수 응답 시간(p95)',
      rows: [{ label: '노드를 나누기 전', left: 100 }, { label: '나눈 뒤', left: left(metric!.value), done: true }],
      note: '고치기 전을 100으로 놓은 비율입니다.',
    };
  }
  if (id === 'agg') {
    return {
      title: '남은 실행 시간(중앙값)',
      rows: [
        { label: '고치기 전', left: 100 },
        { label: '쓰기를 나눈 뒤', left: left(metric!.firstTry) },
        { label: '조회를 고친 뒤', left: left(metric!.median), done: true },
      ],
      note: '고치기 전을 100으로 놓은 비율입니다. 조회를 고칠 때 행 생성의 병렬 처리도 함께 넣었습니다.',
    };
  }
}

/** 문단에서 구절을 차례로 찾아 번호를 붙인다. 문장을 고쳐 구절이 사라지면 빌드를 멈춘다. */
export function numbered(paragraphs: string[], phrases: string[]) {
  let n = 0;
  const parts = paragraphs.map((text) => {
    const out: { text: string; n?: number }[] = [];
    for (let at; n < phrases.length && (at = text.indexOf(phrases[n])) >= 0; ) {
      const phrase = phrases[n++];
      out.push({ text: text.slice(0, at) }, { text: phrase, n });
      text = text.slice(at + phrase.length);
    }
    out.push({ text });
    return out;
  });
  if (n < phrases.length) throw new Error(`문장에 없는 구절입니다: ${phrases[n]}`);
  return parts;
}

export const points = pick(content.points, 'point');
const homes = pick(content.featured.works, 'home');
export const cases = pick(content.featured.works, 'case').map((item, i) => {
  const work = works.find(({ id }) => id === item.id)!;
  return { ...item, home: homes[i], metric: work.metric, bars: bars(work), short: work.short! };
});
export type Case = (typeof cases)[number];
export const changes = content.jobs.flatMap((job) =>
  job.works.flatMap(({ id, role, change }) => (change ? [{ ...change, id, role: role ? `${job.company}, ${role}` : job.company }] : [])),
);

/** 경력기술서의 한 항목. 이력서와 경력기술서가 같은 이름표를 쓴다. */
export const careerRows = ({ career }: Work) =>
  [
    ['상황', career.situation],
    ['한 일', career.did],
    ['판단', career.decision],
    ['결과', career.result],
    ['기술', career.stack],
  ].filter((row): row is [string, string] => Boolean(row[1]));

// 왼쪽 목차. 세 화면이 함께 쓰고, 아래 단계는 지금 보는 화면에서만 펼친다.
export const resumeToc = [
  { href: '/#top', label: '세 사례 비교' },
  { href: '/#career', label: '경력' },
  { href: '/#skills', label: '기술과 학력' },
  { href: '/#pub', label: '공개 활동' },
];
export const careerToc = content.jobs.map((job) => ({
  href: `/career/#${job.id}`,
  label: job.company,
  note: job.works.length,
  items: job.works.map((work) => ({ href: `/career/#${work.id}`, label: work.title })),
}));
export const portfolioToc = [
  { href: '/portfolio/#top', label: '전체 표' },
  {
    href: '/portfolio/#cases',
    label: content.featured.title,
    note: cases.length,
    items: cases.map((item) => ({ href: `/portfolio/#c-${item.id}`, label: item.tab })),
  },
  { href: '/portfolio/#company', label: '회사에서 한 일', note: changes.length },
  {
    href: '/portfolio/#others',
    label: '그 밖의 작업',
    note: content.others.length,
    items: content.others.map((work) => ({ href: `/portfolio/#${work.slug}`, label: work.name })),
  },
];

export const siteTitle = `${content.person.name} · ${content.person.role}`;
