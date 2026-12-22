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
/** 세 줄 도식. 가운데 줄은 두 색면이 겹치는 자리라 양쪽이 함께 쓰는 것을 둔다. */
export interface Flow {
  title: string;
  first: string;
  second: string;
  rows: FlowNode[][];
}
interface CaseStudy {
  tab: string;
  title: string;
  struck?: { before: string; wrong: string; right: string; after: string };
  result: string;
  metric: string;
  env: string;
  role: string;
  situation: string;
  musts: string[];
  flow?: Flow;
  options: { name: string; note: string; chosen: boolean }[];
  why: string;
  fixes?: { before: string; after: string }[];
  results: string[];
  cost: string;
  limit: string;
  redo: string;
  guesses?: { label: string; kind: string; left: number; bar: string; say: string }[];
}
interface Change {
  title: string;
  when: string;
  before: string[];
  after: string[][];
  text: string;
  result: string;
  limit: string;
}
interface Work {
  /** 바꾸지 않는다. 화면 안 주소와 다른 도구가 이 이름으로 업무를 찾는다. */
  id: string;
  title?: string;
  role?: string;
  /** 공개한 수치와 잰 환경. 같은 업무의 글은 `{value}`처럼 이름으로 가져다 쓴다. */
  metric?: Record<string, string>;
  /** 이력서에 제목과 함께 싣는 글 */
  short?: { label?: string; text: string }[];
  /** 이력서에 한 줄로 싣는 글 */
  line?: string;
  link?: { label: string; url: string };
  home?: { title: string; how: string; result: string; env: string };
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
  flow?: Flow;
  shots?: { src: string; alt: string; text: string }[];
}
interface Content extends Omit<typeof source, 'jobs' | 'others'> {
  jobs: Job[];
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

export const soloWorks = pick(content.solo.works, 'home');
export const points = pick(content.points, 'point');
export const cases = pick(content.solo.works, 'case');
export const [lead] = pick(['lead'], 'change');
export type Case = (typeof cases)[number];

export const siteTitle = `${content.person.name} · ${content.person.role}`;
