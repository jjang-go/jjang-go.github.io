# 머리말(frontmatter) 참조

`src/content/projects/<slug>/index.md` 맨 위의 `---` 와 `---` 사이에 YAML 로 적는 항목을 모두 정리한 문서입니다. 스키마는 `src/content.config.ts` 에 정의되어 있고, 규칙에 맞지 않으면 `npm run check` 와 `npm run build` 가 어느 항목이 틀렸는지 알려 주며 멈춥니다.

글을 쓰는 순서는 [writing-guide.md](writing-guide.md)와 [adding-games.md](adding-games.md)에 있습니다. 오류 메시지별 해결 방법은 [troubleshooting.md](troubleshooting.md)에 있습니다.

## 목차

- [항목 한눈에 보기](#항목-한눈에-보기)
- [항목별 설명](#항목별-설명)
- [play](#play)
- [여러 항목에 걸친 규칙](#여러-항목에-걸친-규칙)
- [전체 예시](#전체-예시)
- [YAML 작성 규칙](#yaml-작성-규칙)

## 항목 한눈에 보기

| 항목 | 형식 | 필수 | 기본값 | 쓰이는 곳 |
| --- | --- | --- | --- | --- |
| [`title`](#title) | 문자열 (1자 이상) | 예 | — | 제목 |
| [`summary`](#summary) | 문자열 (1자 이상) | 예 | — | 카드, 상세 페이지, 검색 엔진 설명 |
| [`category`](#category) | 카테고리 id | 예 | — | 분류, 카테고리 페이지 |
| [`tags`](#tags) | 문자열 목록 | 아니요 | `[]` | 태그 필터, 검색 |
| [`date`](#date) | 날짜 (`YYYY-MM-DD`) | 예 | — | 최신순 정렬, 날짜 표시 |
| [`featured`](#featured) | 참/거짓 | 아니요 | `false` | 홈 화면 추천 영역 |
| [`draft`](#draft) | 참/거짓 | 아니요 | `false` | 배포 빌드에서 제외 |
| [`cover`](#cover) | 이미지 경로 | 예 | — | 카드, 상세 페이지, 공유 미리 보기 |
| [`screenshots`](#screenshots) | `{ src, caption? }` 목록 | 아니요 | `[]` | 스크린샷 갤러리 |
| [`github`](#github) | `http(s)` 주소 | 아니요 | — | GitHub 저장소 버튼 |
| [`demo`](#demo) | `http(s)` 주소 | 아니요 | — | 라이브 데모 버튼 |
| [`stack`](#stack) | 문자열 목록 | 아니요 | `[]` | 사용 기술 표시, 검색 |
| [`aiTools`](#aitools) | 문자열 목록 | 아니요 | `[]` | 사용한 AI 도구 표시, 검색 |
| [`play`](#play) | 객체 | `category: game` 이면 예 | — | 게임 플레이어 |
| [`play.src`](#playsrc) | 문자열 (정해진 경로 형식) | `play` 를 쓰면 예 | — | 게임 진입 파일 |
| [`play.aspect`](#playaspect) | 문자열 | 아니요 | `"16 / 9"` | 게임 화면 비율 |
| [`play.controls`](#playcontrols) | 문자열 | 아니요 | — | 조작법 안내 |
| [`play.touch`](#playtouch) | 참/거짓 | 아니요 | `false` | 입력 방식 안내 |

표에 없는 이름의 항목은 오류 없이 무시됩니다. 철자가 틀린 항목(예: `githb`)도 마찬가지이므로, 값이 화면에 나타나지 않으면 항목 이름을 먼저 확인하십시오.

## 항목별 설명

### `title`

- **형식**: 문자열. 비어 있으면 안 됩니다.
- **필수**: 예.
- **쓰이는 곳**: 상세 페이지의 큰 제목(`h1`), 카드 제목, 브라우저 탭 제목(`<제목> | AI 쇼케이스`), 이미지의 대체 텍스트.
- **검증 오류**: 항목이 없으면 `title: Required`, 빈 문자열이면 `title: Too small: expected string to have >=1 characters` 가 나옵니다.

```yaml
title: "할 일 정리 CLI"
```

`:` 나 `#` 이 들어간 제목은 반드시 따옴표로 감쌉니다.

### `summary`

- **형식**: 문자열. 비어 있으면 안 됩니다.
- **필수**: 예.
- **쓰이는 곳**: 카드의 설명, 상세 페이지 제목 아래의 문장, `<meta name="description">` 과 공유 미리 보기의 설명.
- **권장**: 한두 문장으로 적습니다.

```yaml
summary: "터미널에 할 일을 한 줄로 적으면 마감일과 우선순위를 읽어 목록으로 정리해 주는 명령줄 도구입니다."
```

### `category`

- **형식**: `src/data/categories.ts` 의 `CATEGORIES` 에 있는 id 중 하나.
- **필수**: 예.
- **현재 사용할 수 있는 값**: `game`, `web-app`, `agent`, `automation`, `cli-tool`, `data-ml`, `creative`, `infra`, `etc`.
- **검증 오류**: 목록에 없는 값을 적으면 다음 메시지가 나옵니다.

  ```text
  category: Invalid option: expected one of "game"|"web-app"|"agent"|"automation"|"cli-tool"|"data-ml"|"creative"|"infra"|"etc"
  ```

- **연관 규칙**: `game` 이면 [`play`](#play) 가 반드시 있어야 합니다.

```yaml
category: cli-tool
```

카테고리를 추가하는 방법은 [categories.md](categories.md)에 있습니다.

### `tags`

- **형식**: 문자열 목록.
- **필수**: 아니요. **기본값**: `[]`.
- **쓰이는 곳**: 홈 화면의 태그 필터와 검색, 카드(앞에서부터 세 개만 표시하고 나머지는 `+2` 처럼 개수로 표시), 상세 페이지.
- **주의**: 글자가 완전히 같아야 같은 태그로 묶입니다. `TypeScript` 와 `typescript` 는 서로 다른 태그입니다.

```yaml
tags:
  - CLI
  - Node.js
  - 생산성
```

한 줄로 `tags: [CLI, Node.js, 생산성]` 이라고 적어도 됩니다. `tags: CLI` 처럼 목록이 아닌 값을 적으면 ``tags: Expected type `"array"`, received `"string"` `` 오류가 납니다.

### `date`

- **형식**: 날짜. `YYYY-MM-DD` 로 적습니다. 따옴표는 있어도 되고 없어도 됩니다.
- **필수**: 예.
- **쓰이는 곳**: 목록의 정렬 기준(최신 글이 먼저, 날짜가 같으면 제목의 가나다순), 카드와 상세 페이지의 날짜 표시(`2027년 1월 1일` 형식).
- **검증 오류**: 항목이 없거나 날짜로 읽을 수 없는 값(예: `2027년 1월 1일`)이면 ``date: Expected type `"date"`, received `"object"` `` 가 나옵니다.

```yaml
date: 2027-01-01
```

### `featured`

- **형식**: `true` 또는 `false`.
- **필수**: 아니요. **기본값**: `false`.
- **쓰이는 곳**: `true` 인 글은 홈 화면의 추천 영역에 최신순으로 노출됩니다. `featured: true` 인 글이 하나도 없으면 추천 영역 자체가 표시되지 않습니다.

```yaml
featured: true
```

`yes`, `no` 는 쓸 수 없습니다. ``featured: Expected type `"boolean"`, received `"string"` `` 오류가 납니다.

### `draft`

- **형식**: `true` 또는 `false`.
- **필수**: 아니요. **기본값**: `false`.
- **동작**: `true` 인 글은 개발 서버(`npm run dev`)에서만 보이고, 배포 빌드(`npm run build`)에서는 목록, 상세 페이지, 카테고리별 개수, 태그 목록에서 모두 빠집니다.
- **`npm run new` 가 만든 글은 `draft: true` 로 시작합니다.** 항목을 지우면 기본값이 `false` 이므로 바로 공개됩니다.
- **주의**: `draft` 는 글만 숨깁니다. `public/games/<slug>/` 의 게임 파일은 `draft` 와 상관없이 항상 배포되어 `/games/<slug>/index.html` 주소로 열립니다.

```yaml
draft: true
```

### `cover`

- **형식**: `index.md` 와 같은 폴더에 있는 이미지 파일의 상대 경로.
- **필수**: 예.
- **쓰이는 곳**: 카드 이미지(16:10 으로 잘려 표시), 게임이 아닌 글의 상세 페이지 상단 이미지, 게임 글의 플레이어 대기 화면, 공유 미리 보기 이미지.
- **권장**: 1600×1000(16:10). PNG, JPG, WebP, SVG.
- **공유 미리 보기**: 표지가 SVG 이면 공유 미리 보기(Open Graph 이미지)에는 `public/og-default.png` 가 대신 쓰입니다.
- **검증 오류**: 항목이 없으면 `cover: Required` 가 나옵니다. 파일이 없으면 다음 메시지로 빌드가 멈춥니다.

  ```text
  [ImageNotFound] Could not find requested image `./cover.png`. Does it exist?
  ```

```yaml
cover: ./cover.png
```

경로는 `./` 로 시작해 적는 것을 규칙으로 합니다.

### `screenshots`

- **형식**: 객체의 목록. 각 객체는 `src`(필수, 이미지 경로)와 `caption`(선택, 문자열)을 가집니다.
- **필수**: 아니요. **기본값**: `[]`.
- **쓰이는 곳**: 상세 페이지의 스크린샷 갤러리와 확대 보기. 목록에 적은 순서대로 표시됩니다.
- **`caption`**: 갤러리와 확대 보기의 설명으로 표시되고 이미지의 대체 텍스트로 쓰입니다. 생략하면 대체 텍스트는 `<제목> 스크린샷 <번호>` 가 됩니다.
- **`src`**: `cover` 와 같은 규칙을 따릅니다. 파일이 없으면 `[ImageNotFound]` 오류로 빌드가 멈춥니다.

```yaml
screenshots:
  - src: ./screenshot-1.png
    caption: 오늘 할 일을 우선순위 순서로 보여 주는 목록 화면
  - src: ./screenshot-2.png
```

### `github`

- **형식**: `http://` 또는 `https://` 로 시작하는 전체 주소.
- **필수**: 아니요. 기본값은 없습니다.
- **쓰이는 곳**: 상세 페이지의 **GitHub 저장소** 버튼(새 탭으로 열림).
- **검증 규칙**: 주소의 프로토콜이 `http` 또는 `https` 여야 합니다. `javascript:`, `data:`, `mailto:` 같은 주소와 프로토콜이 없는 주소(`github.com/...`), 빈 값은 모두 거부됩니다.
- **검증 오류**: `github: must be an http(s) URL`

```yaml
github: https://github.com/<사용자명>/<저장소명>
```

주소가 없으면 항목을 지웁니다. `github:` 처럼 값을 비워 두면 위 오류가 납니다.

### `demo`

- **형식과 검증 규칙**: [`github`](#github) 와 같습니다.
- **필수**: 아니요. 기본값은 없습니다.
- **쓰이는 곳**: 상세 페이지의 **라이브 데모** 버튼(새 탭으로 열림).
- **검증 오류**: `demo: must be an http(s) URL`

```yaml
demo: https://<배포된 주소>/
```

### `stack`

- **형식**: 문자열 목록.
- **필수**: 아니요. **기본값**: `[]`.
- **쓰이는 곳**: 상세 페이지 정보 영역의 "사용 기술", 홈 화면 검색. 카드와 태그 거르기에는 쓰이지 않습니다.

프로젝트를 이루는 기술을 적습니다. 언어, 프레임워크, 주요 라이브러리, 프로토콜, 배포 도구가 해당하며 6~10개가 적당합니다. 저장소의 의존성 파일이나 코드에서 확인되는 것만 적습니다. 제작에 사용한 AI 도구는 여기가 아니라 `aiTools` 에 적습니다.

```yaml
stack:
  - TypeScript
  - React
  - LangGraph
  - A2A
```

### `aiTools`

- **형식**: 문자열 목록.
- **필수**: 아니요. **기본값**: `[]`.
- **쓰이는 곳**: 상세 페이지의 정보 영역, 홈 화면 검색.

```yaml
aiTools:
  - Claude Code
```

## `play`

브라우저에서 바로 실행되는 HTML5 빌드를 상세 페이지의 플레이어로 보여 주는 설정입니다. 게임 파일을 넣는 방법은 [adding-games.md](adding-games.md)에 있습니다.

- **형식**: 객체.
- **필수**: `category: game` 이면 필수입니다. 다른 카테고리에서는 선택입니다.
- **효과**: `play` 가 있으면 상세 페이지 맨 위에 플레이어가 놓이고, 카드에 "바로 플레이" 표시가 붙으며, 홈 화면의 "바로 플레이" 개수에 포함됩니다. 이때 표지는 페이지 상단에 따로 표시되지 않고 플레이어의 대기 화면으로 쓰입니다.

```yaml
play:
  src: /games/my-game/index.html
  aspect: 16 / 9
  controls: 방향키로 이동, 스페이스 바로 점프, P 키로 일시정지
  touch: true
```

### `play.src`

- **형식**: 문자열. `public/` 을 뺀 경로를 `/` 로 시작해서 적습니다.
- **필수**: `play` 를 쓰면 필수입니다. 없으면 `play.src: Required` 가 나옵니다.
- **검증 규칙**: 다음 형식과 정확히 맞아야 합니다.

  ```text
  /games/<slug>/[하위 폴더/...]<파일 이름>.html
  ```

  - 반드시 `/games/` 로 시작합니다. 다른 사이트의 주소(`https://...`)는 쓸 수 없습니다.
  - `<slug>` 는 영문 소문자나 숫자로 시작하고, 영문 소문자, 숫자, 하이픈만 쓸 수 있습니다.
  - 하위 폴더와 파일 이름에는 영문 대소문자, 숫자, `_`, `-`, `.` 을 쓸 수 있고 `.` 으로 시작할 수 없습니다. 따라서 `..` 으로 상위 폴더를 가리킬 수 없습니다.
  - 반드시 `.html` 로 끝납니다. `?v=2` 같은 쿼리 문자열이나 `#` 은 붙일 수 없습니다.

- **검증 오류**:

  ```text
  play.src: play.src must be a path like "/games/<slug>/index.html" under public/
  ```

| 값 | 결과 |
| --- | --- |
| `/games/my-game/index.html` | 통과합니다. |
| `/games/my-game/Build/web/game.html` | 통과합니다. |
| `games/my-game/index.html` | 거부됩니다. `/` 로 시작하지 않습니다. |
| `/games/My-Game/index.html` | 거부됩니다. slug 에 대문자가 있습니다. |
| `/games/my-game/index.html?v=2` | 거부됩니다. `.html` 로 끝나지 않습니다. |
| `https://example.com/game/index.html` | 거부됩니다. 다른 사이트의 주소입니다. |

- **주의**: 검증은 경로의 형식만 확인합니다. 그 파일이 `public/` 아래에 실제로 있는지는 확인하지 않으므로, 형식은 맞지만 없는 파일을 적으면 빌드는 통과하고 플레이어에는 빈 화면이나 404 페이지가 나타납니다.
- 사이트가 하위 경로에 배포될 때 필요한 접두어는 사이트가 자동으로 붙입니다. 직접 붙이지 않습니다.

### `play.aspect`

- **형식**: 문자열. 게임 화면의 가로세로 비율입니다.
- **필수**: 아니요. **기본값**: `"16 / 9"`.
- **읽을 수 있는 형태**: `16 / 9`, `4/3` 처럼 `가로 / 세로` 로 적거나 `1.5` 처럼 숫자 하나로 적습니다.
- **주의**: 읽을 수 없는 값은 오류 없이 `16 / 9` 로 처리됩니다. `16:9` 라고 적으면 오류는 나지 않지만 의도와 다르게 항상 16:9 가 됩니다.

```yaml
aspect: "9 / 16"   # 세로형 게임
```

| 값 | 읽은 결과 |
| --- | --- |
| `16 / 9` | 가로 16, 세로 9 입니다. |
| `4/3` | 가로 4, 세로 3 입니다. |
| `1.5` | 가로 1.5, 세로 1 입니다. |
| `16:9` | 읽을 수 없으므로 `16 / 9` 로 처리됩니다. |

### `play.controls`

- **형식**: 문자열.
- **필수**: 아니요. 기본값은 없습니다.
- **쓰이는 곳**: 플레이어 아래의 "조작법" 줄. 생략하면 그 줄이 표시되지 않습니다.

```yaml
controls: "방향키로 이동, 스페이스 바로 점프, R 키로 다시 시작"
```

### `play.touch`

- **형식**: `true` 또는 `false`.
- **필수**: 아니요. **기본값**: `false`.
- **쓰이는 곳**: 플레이어 아래의 "입력" 줄에 표시되는 문장이 달라집니다.

| 값 | 표시되는 문장 |
| --- | --- |
| `true` | 키보드와 터치 모두 지원합니다. |
| `false` | 키보드 전용입니다. 모바일에서는 플레이가 어려울 수 있습니다. |

이 값은 안내 문장만 바꿉니다. 터치 입력 자체는 게임이 직접 처리해야 합니다.

## 여러 항목에 걸친 규칙

### `category: game` 이면 `play` 가 필수입니다

`category` 가 `game` 인데 `play` 가 없으면 다음 오류로 빌드가 멈춥니다.

```text
play: category 'game' requires the `play` field
```

반대 방향의 제한은 없습니다. `play` 는 게임 카테고리가 아니어도 쓸 수 있으므로, 브라우저에서 바로 실행되는 데모가 있는 크리에이티브 작업 등에 활용할 수 있습니다.

### 주소는 웹 주소만 받습니다

`github` 와 `demo` 는 `http` 또는 `https` 주소만 받습니다. 방문자가 누르는 버튼에 그대로 들어가는 값이어서, 스크립트를 실행하는 `javascript:` 주소나 `data:` 주소를 막기 위한 규칙입니다.

### 게임은 이 사이트의 파일만 실행합니다

`play.src` 는 `public/games/` 아래의 파일만 가리킬 수 있습니다. 다른 사이트에 올려 둔 게임을 플레이어에 띄울 수는 없습니다. 외부에 배포된 게임은 `demo` 에 주소를 적어 링크로 제공합니다.

## 전체 예시

### 게임이 아닌 글

```yaml
---
title: "할 일 정리 CLI"
summary: "터미널에 할 일을 한 줄로 적으면 마감일과 우선순위를 읽어 목록으로 정리해 주는 명령줄 도구입니다."
category: cli-tool
tags:
  - CLI
  - Node.js
  - 생산성
date: 2027-01-01
featured: false
draft: false
cover: ./cover.png
screenshots:
  - src: ./screenshot-1.png
    caption: 오늘 할 일을 우선순위 순서로 보여 주는 목록 화면
  - src: ./screenshot-2.png
    caption: 자연어로 적은 문장에서 마감일을 읽어 낸 결과
github: https://github.com/<사용자명>/<저장소명>
demo: https://<배포된 주소>/
aiTools:
  - Claude Code
---
```

### 게임 글

설명을 위해 지어낸 게임(`space-runner`)의 머리말이며, 이 게임은 저장소에 들어 있지 않습니다. 글은 `src/content/projects/space-runner/index.md` 에, 게임 파일은 `public/games/space-runner/` 에 있다고 가정합니다.

```yaml
---
title: 스페이스 러너
summary: 우주선을 몰아 운석을 피하며 가장 멀리 날아가는 캔버스 액션 게임입니다. 한 판이 1분 안팎으로 끝납니다.
category: game
tags:
  - 액션
  - 캔버스
  - HTML5
  - 키보드
  - 터치
date: 2027-01-01
featured: true
draft: false
cover: ./cover.png
screenshots:
  - src: ./screenshot-1.png
    caption: 운석 사이를 빠져나가는 장면. 오른쪽 위에 지금까지 날아간 거리가 표시됩니다.
  - src: ./screenshot-2.png
    caption: 한 판이 끝난 뒤의 결과 화면. 이번 기록과 최고 기록을 함께 보여 줍니다.
github: https://github.com/<사용자명>/<저장소명>
aiTools:
  - Claude Code
play:
  src: /games/space-runner/index.html
  aspect: 16 / 9
  controls: 방향키로 이동, 스페이스 바로 점프, R 키로 다시 시작. 터치에서는 화면을 누른 채 끌어 이동합니다.
  touch: true
---
```

### 필수 항목만 적은 가장 짧은 글

```yaml
---
title: 내 프로젝트
summary: 이 프로젝트가 무엇을 하는지 한 문장으로 적습니다.
category: etc
date: 2027-01-01
cover: ./cover.svg
---
```

`draft` 를 적지 않았으므로 이 글은 바로 공개됩니다.

## YAML 작성 규칙

| 상황 | 올바른 작성 | 틀린 작성과 결과 |
| --- | --- | --- |
| 값에 `:` 나 `#` 이 들어갑니다. | `title: "AI: 새로운 시작"` | `title: AI: 새로운 시작` → `Nested mappings are not allowed in compact mappings` |
| 들여쓰기 | 공백 두 칸 | 탭 문자 → `Tabs are not allowed as indentation` |
| 목록 | `tags: [a, b]` 또는 줄마다 `- a` | `tags: a` → ``Expected type `"array"`, received `"string"` `` |
| 참/거짓 | `true`, `false` | `yes`, `no` → ``Expected type `"boolean"`, received `"string"` `` |
| 선택 항목을 쓰지 않습니다. | 줄을 지우거나 `#` 으로 주석 처리합니다. | `github:` 처럼 값만 비워 둠 → `github: must be an http(s) URL` |
| 주석 | `# 설명` | — |

머리말은 파일의 첫 줄에서 `---` 로 시작하고, `---` 만 있는 줄로 끝나야 합니다.
