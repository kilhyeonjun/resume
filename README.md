# 길현준 이력서, 경력기술서, 포트폴리오

https://career.kilpenguin.com/ 의 소스입니다. Astro로 만든 정적 사이트이며 `main`에 올리면 GitHub Pages로 배포됩니다.

## 구조

- `src/content.json`: 모든 화면과 PDF가 함께 쓰는 원고. 문구는 여기서만 고칩니다.
  - 업무는 `jobs[].works[]`에 하나씩 있습니다. `id`는 바꾸지 않습니다.
  - `short`와 `line`은 이력서, `career`는 경력기술서, `case`와 `change`는 포트폴리오에 싣습니다. 같은 문장을 되풀이하지 않습니다.
  - 수치는 업무의 `metric`에만 적고, 글에서는 `{value}`처럼 이름으로 가져다 씁니다.
- `src/pages/index.astro`: 소개, 세 사례 비교, 경력 요약. 이 화면을 인쇄하면 두 쪽 이력서가 나옵니다.
- `src/pages/career/index.astro`: 경력기술서. 회사마다 맡은 일을 모두 싣고, 인쇄하면 경력기술서가 나옵니다.
- `src/pages/portfolio/index.astro`: 전체 사례 표, 대표 사례, 회사에서 한 일, 개인 작업
- `src/styles/theme.css`, `src/components/SiteHeader.astro`: 블로그와 똑같이 쓰는 테마, 머리글, 목차. 고치면 블로그 저장소의 같은 파일도 바꿉니다.
- `src/styles/site.css`, `src/styles/print.css`: 이 사이트에서만 쓰는 모양과 인쇄용 문서
- `src/components/`: 사례, 그림, 체험 두 가지, 인쇄용 이력서와 경력기술서
- `src/figures/draw.mjs`: 원고의 `figure`로 전후 그림을 그립니다. 이름 앞의 `!`는 막힌 곳, `*`는 바꾼 곳입니다. 같은 폴더의 SVG는 직접 그린 그림입니다.
- `scripts/build-documents.ts`: 빌드한 화면에서 `resume.pdf`, `career.pdf`, 미리 보기 그림, 공유 그림을 만듭니다.
- `astro.config.mjs`: 예전 주소를 새 화면으로 보내는 표

## 원고 원칙

- 이 저장소는 공개입니다. 회사 내부 이름, 고객, 동료, 저장소 주소, 절대 수치를 원고, 주석, 커밋 기록에 적지 않습니다. 회사 성과는 승인받은 비율로만 씁니다.
- 수치 옆에는 어느 환경에서 무엇을 쟀는지 함께 적습니다.
- 영어판은 새 한국어 원고로 다시 쓸 때까지 내리고, `/en/` 주소는 같은 내용의 한국어 화면으로 보냅니다.

## 명령

| 명령 | 하는 일 |
|---|---|
| `npm ci` | 의존성 설치 |
| `npm run dev` | 개발 서버. PDF와 미리 보기 그림은 빌드한 뒤에만 나옵니다. |
| `npm run check` | 형식 검사 |
| `npm run check:structure` | `src`·`scripts`의 새 의존 방향 위반을 경고합니다. PR에서도 병합을 막지 않습니다. |
| `npm run build` | 사이트, 이력서와 경력기술서 PDF, 공유 그림 생성 |
| `npm test` | 빌드한 뒤 주소, 링크, 필수 항목, 공개 금지 표현 검사 |

이력서가 두 쪽이 아니거나 원고 일부가 PDF에서 빠지면 빌드가 실패합니다.

사이트 코드는 빌드 스크립트를, 원고는 화면을, PDF 검증은 빌드 진입점을 가져오지 않습니다. 기존 위반은 `.dependency-cruiser-known-violations.json`에 기록합니다. 해결한 항목은 `npx depcruise src scripts --baseline --baseline-mode shrink-only`로만 지웁니다.

## 로컬 문서

Git에서 제외된 `.jd-custom/<이름>/`에 입력 파일을 둡니다. 각 명령은 같은 폴더에 PDF 하나만 만들며 공개 원고와 `dist/`는 바꾸지 않습니다.

- `npm run pdf:resume -- <이름>`: `resume.json` → `resume.pdf` (최대 두 쪽)
- `npm run pdf:letter -- <이름>`: `cover-letter.md` → `cover-letter.pdf`

`resume.json`에는 업무 `id`를 인쇄할 순서대로 적습니다. 같은 회사 업무를 이어 적으면 제목을 한 번만 표시합니다. `summary`를 생략하면 공개 요약을 씁니다. 업무별로 문구를 바꿀 때만 문자열 대신 `id`와 `line` 또는 `short`를 담은 객체를 씁니다.

```json
{
  "summary": "문제를 재현하고 개선 결과를 확인합니다.",
  "works": ["agg", "chat", { "id": "mail", "line": "메일 전송 과정을 개선했습니다." }]
}
```

## 글꼴

[Wanted Sans](https://github.com/wanteddev/wanted-sans)와 [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono)를 직접 제공합니다. 상용 한글 2,350자와 라틴 문자, 기호만 담았고 여기 없는 글자는 기기 글꼴로 나옵니다. 라이선스는 [Wanted Sans OFL](public/fonts/OFL-wantedsans.txt), [JetBrains Mono OFL](public/fonts/OFL-jetbrainsmono.txt)입니다.
