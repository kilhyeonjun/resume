import source from './content.json';

// "약"과 숫자가 다른 줄로 갈라지지 않게 묶는다.
export const content: typeof source = JSON.parse(
  JSON.stringify(source).replace(/약 (?=\d)/g, '약\u00a0'),
);

export type Case = (typeof content.cases)[number];
export type OtherWork = (typeof content.others)[number];

export const siteTitle = `${content.person.name} · ${content.person.role}`;
