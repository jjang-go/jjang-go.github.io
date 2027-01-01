# 카테고리 관리

카테고리를 추가하고, 이름을 바꾸고, 지우는 방법과 그때 함께 바뀌는 곳을 설명합니다.

카테고리는 `src/data/categories.ts` 의 `CATEGORIES` 배열 **한 곳**에서 관리합니다. 이 배열이 사이트 전체의 기준이므로, 대부분의 변경은 이 파일만 고치면 끝납니다.

## 목차

- [현재 카테고리](#현재-카테고리)
- [카테고리 항목의 구성](#카테고리-항목의-구성)
- [카테고리 추가하기](#카테고리-추가하기)
- [이름이나 설명, 순서 바꾸기](#이름이나-설명-순서-바꾸기)
- [id 바꾸기](#id-바꾸기)
- [카테고리 지우기](#카테고리-지우기)
- [game 카테고리는 특별합니다](#game-카테고리는-특별합니다)
- [새 아이콘 추가하기](#새-아이콘-추가하기)
- [바꾼 뒤 확인하기](#바꾼-뒤-확인하기)

## 현재 카테고리

| id | 이름(`label`) | 설명(`description`) | 아이콘(`icon`) |
| --- | --- | --- | --- |
| `game` | 게임 | 브라우저에서 바로 플레이할 수 있는 게임 | `gamepad` |
| `web-app` | 웹 앱 | 브라우저에서 동작하는 서비스와 도구 | `window` |
| `agent` | AI 에이전트 | 스스로 계획하고 도구를 사용하는 에이전트와 워크플로 | `bot` |
| `automation` | 자동화 | 반복 작업을 대신 처리하는 스크립트와 봇 | `workflow` |
| `cli-tool` | CLI·개발 도구 | 터미널 도구, 라이브러리, 개발 생산성 도구 | `terminal` |
| `data-ml` | 데이터·ML | 데이터 분석, 시각화, 머신러닝 실험 | `chart` |
| `creative` | 크리에이티브 | 그림, 음악, 글 등 창작 실험 | `palette` |
| `infra` | 인프라·클라우드 | 쿠버네티스, 클라우드, 서버 운영에 쓰는 드라이버와 도구 | `server` |
| `etc` | 기타 | 어느 분류에도 속하지 않는 프로젝트 | `box` |

## 카테고리 항목의 구성

```ts
{
  id: 'mobile-app',
  label: '모바일 앱',
  description: '휴대폰과 태블릿에서 쓰는 앱',
  icon: 'window',
},
```

| 속성 | 설명 |
| --- | --- |
| `id` | 주소(`/category/<id>/`)와 글의 머리말(`category: <id>`)에 쓰는 값입니다. 영문 소문자, 숫자, 하이픈으로 적습니다. |
| `label` | 화면에 표시되는 한국어 이름입니다. |
| `description` | 카테고리 페이지와 소개 페이지에 표시되는 한 줄 설명입니다. 카테고리 페이지의 검색 엔진 설명에도 쓰입니다. |
| `icon` | `src/lib/icons.ts` 의 `ICONS` 에 있는 아이콘 이름입니다. |

**`id` 와 `label` 은 위 예시처럼 `id: '...'` 바로 다음에 `label: '...'` 이 오도록 적어야 합니다.** `npm run new` 는 TypeScript 를 실행하지 않고 이 파일을 텍스트로 읽어 `id` 와 `label` 을 찾아내기 때문입니다. 순서를 바꾸거나 값을 변수로 빼면 스크립트가 그 카테고리를 찾지 못합니다.

## 카테고리 추가하기

1. `src/data/categories.ts` 의 `CATEGORIES` 배열에서 원하는 위치에 항목을 추가합니다.

   ```ts
   export const CATEGORIES = [
     // ...
     {
       id: 'mobile-app',
       label: '모바일 앱',
       description: '휴대폰과 태블릿에서 쓰는 앱',
       icon: 'window',
     },
     {
       id: 'etc',
       label: '기타',
       description: '어느 분류에도 속하지 않는 프로젝트',
       icon: 'box',
     },
   ] as const satisfies readonly {
     // ...
   }[];
   ```

2. 확인합니다.

   ```bash
   npm run new -- --help   # 카테고리 목록에 mobile-app 이 보입니다
   npm run check
   npm run build           # 출력에 /category/mobile-app/index.html 이 보입니다
   ```

3. 문서의 카테고리 목록을 고칩니다. 문서에는 카테고리가 직접 적혀 있어서 자동으로 바뀌지 않습니다. 고칠 곳은 네 군데입니다.

   | 문서 | 고칠 곳 |
   | --- | --- |
   | 이 문서 | ["현재 카테고리"](#현재-카테고리) 표에 행을 추가합니다. |
   | [writing-guide.md](writing-guide.md#2단계-카테고리-고르기) | "2단계: 카테고리 고르기"의 표에 행을 추가합니다. "7단계: 본문 쓰기"의 카테고리별 표에도 필요하면 행을 추가합니다. |
   | [frontmatter-reference.md](frontmatter-reference.md#category) | `category` 절의 사용할 수 있는 값 목록과 오류 메시지 예시에 id 를 추가합니다. |
   | [README](../README.md) | 소개 문단의 카테고리 이름 목록에 이름을 추가합니다. |

항목 하나를 추가하면 다음이 자동으로 따라옵니다.

| 반영되는 곳 | 내용 |
| --- | --- |
| 머리말 검증 | `category: mobile-app` 을 쓸 수 있게 됩니다. |
| 카테고리 페이지 | `/category/mobile-app/` 페이지가 만들어집니다. 글이 하나도 없어도 만들어집니다. |
| 페이지 맨 위 메뉴(헤더), 페이지 맨 아래(푸터), 404 페이지 | 카테고리 링크가 추가됩니다. |
| 홈 화면의 필터 | 카테고리 필터에 추가됩니다. |
| 소개 페이지(`/about/`) | 카테고리 목록과 글 개수에 추가됩니다. |
| `npm run new` | `--category mobile-app` 을 쓸 수 있고, 도움말의 목록에 나타납니다. |

배열의 순서가 화면에 표시되는 순서입니다. "기타"가 마지막에 오도록 새 항목은 그 앞에 넣는 것을 권장합니다.

## 이름이나 설명, 순서 바꾸기

`label`, `description`, `icon` 을 고치거나 배열 안에서 항목의 순서를 바꾸는 것은 안전합니다. 글을 고칠 필요가 없고 주소도 바뀌지 않습니다.

문서에는 카테고리 이름이 직접 적혀 있으므로 함께 고칩니다. 고칠 곳은 이 문서의 ["현재 카테고리"](#현재-카테고리) 표, [writing-guide.md](writing-guide.md#2단계-카테고리-고르기)의 2단계 표와 7단계의 카테고리별 표, [README](../README.md) 소개 문단의 카테고리 이름 목록입니다.

## id 바꾸기

`id` 는 주소와 글의 머리말에 쓰이므로, 바꾸면 다음을 모두 함께 고쳐야 합니다.

1. `src/data/categories.ts` 에서 `id` 를 바꿉니다.
2. 그 카테고리를 쓰는 모든 글의 `category` 값을 바꿉니다. 어떤 글이 쓰고 있는지는 다음 명령으로 찾습니다.

   ```bash
   grep -rn "^category: web-app" src/content/projects
   ```

3. `src/pages/about.astro` 의 예시 글과 안내 문장에는 `cli-tool` 이 코드에 직접 적혀 있습니다. `cli-tool` 을 바꾸는 경우 이 부분도 고칩니다.
4. 문서에 적힌 id 를 고칩니다. 고칠 곳은 이 문서의 ["현재 카테고리"](#현재-카테고리) 표, [writing-guide.md](writing-guide.md#2단계-카테고리-고르기)의 2단계 표, [frontmatter-reference.md](frontmatter-reference.md#category)의 `category` 값 목록과 오류 메시지 예시입니다. 명령 예시에 그 id 가 쓰였다면 함께 고칩니다.
5. `game` 의 id 를 바꾸는 경우에는 아래 ["game 카테고리는 특별합니다"](#game-카테고리는-특별합니다)의 세 곳도 함께 고칩니다.

2번을 빠뜨려 글을 고치지 않으면 빌드가 멈춥니다. 예를 들어 `game` 을 `games` 로 바꾸고 `category: game` 인 글 `my-game` 을 그대로 두면 다음 오류가 나옵니다. `my-game` 은 설명을 위해 지어낸 slug 이고, 실제로는 이전 id 를 쓰는 글의 slug 가 그 자리에 나옵니다. 다른 id 를 바꿨다면 `expected one of` 뒤의 목록에 새 id 가 나타납니다.

```text
[InvalidContentEntryDataError] projects → my-game data does not match collection schema.

  category: Invalid option: expected one of "games"|"web-app"|"agent"|"automation"|"cli-tool"|"data-ml"|"creative"|"infra"|"etc"
```

로컬에서는 이전에 검증한 글의 결과가 캐시에 남아 있어서, 같은 문제가 `Unknown category id: game` 처럼 이전 id 를 알려 주는 다른 메시지로 나타날 수 있습니다. 원인과 해결 방법은 같습니다.

`id` 를 바꾸면 `/category/<이전 id>/` 주소는 더 이상 열리지 않습니다. 이미 공유된 링크가 있다면 바꾸지 않는 것이 좋습니다.

## 카테고리 지우기

1. 그 카테고리를 쓰는 글이 없는지 확인합니다.

   ```bash
   grep -rn "^category: data-ml" src/content/projects
   ```

2. 쓰는 글이 있으면 다른 카테고리로 옮기거나 글을 지웁니다.
3. `src/data/categories.ts` 에서 항목을 지웁니다.
4. `npm run check` 와 `npm run build` 로 확인합니다.

글이 남아 있는 채로 지우면 [id 바꾸기](#id-바꾸기)와 같은 오류로 빌드가 멈춥니다. 지운 카테고리의 `/category/<id>/` 주소는 404 가 됩니다.

글이 없는 카테고리를 그대로 두어도 문제는 없습니다. 카테고리 페이지에 글이 없다는 안내가 표시될 뿐입니다.

## game 카테고리는 특별합니다

`game` 이라는 id 는 `categories.ts` 밖의 세 곳에도 코드에 직접 적혀 있습니다. `game` 의 `id` 를 바꾸거나 지우려면 이 세 곳도 함께 고쳐야 합니다.

| 파일 | 내용 |
| --- | --- |
| `src/content.config.ts` | `category` 가 `game` 이면 `play` 가 필수라는 검증 규칙입니다. |
| `scripts/new-project.mjs` | `GAME_CATEGORY` 상수입니다. `--game` 옵션이 이 id 로 글을 만듭니다. |
| `src/pages/index.astro` | 홈 화면의 "게임 플레이하기" 버튼이 `/category/game/` 으로 연결됩니다. |

`id` 만 바꾸고 이 세 곳을 그대로 두면 `npm run check` 가 `src/content.config.ts` 에서 타입 오류(`ts(2367)`)를 내고, `npm run new -- <slug> --game` 은 `오류: 알 수 없는 카테고리입니다: "game"` 으로 멈춥니다.

`label`(게임)이나 `description` 을 바꾸는 것은 다른 카테고리와 마찬가지로 안전합니다.

## 새 아이콘 추가하기

`icon` 에는 `src/lib/icons.ts` 의 `ICONS` 에 있는 이름만 쓸 수 있습니다. 카테고리용으로 준비된 아이콘은 `gamepad`, `window`, `bot`, `workflow`, `terminal`, `chart`, `palette`, `server`, `box` 입니다.

새 아이콘이 필요하면 `ICONS` 에 항목을 추가합니다. 값은 24×24 `viewBox` 안에 그리는 SVG 의 안쪽 마크업이고, 선 색은 `stroke="currentColor"` 로 자동 지정됩니다.

```ts
export const ICONS = {
  // Category icons
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
  // ...
};
```

`ICONS` 에 없는 이름을 `icon` 에 적으면 `npm run build` 는 통과하지만 아이콘 자리가 비어 보입니다. `npm run check` 는 이 문제를 타입 오류(`ts(2322)`)로 잡아내고, 배포 워크플로는 빌드 전에 `npm run check` 를 실행하므로 배포가 실패합니다.

## 바꾼 뒤 확인하기

```bash
npm run check
npm run build
npm run new -- --help
```

- `npm run check` 가 `0 errors` 로 끝납니다.
- `npm run build` 의 출력에 모든 카테고리의 `/category/<id>/index.html` 이 보입니다.
- `npm run new -- --help` 의 카테고리 목록이 의도한 대로 나옵니다.
- `npm run dev` 로 페이지 맨 위 메뉴(헤더), 홈 화면의 필터, 소개 페이지에서 이름과 순서, 아이콘을 눈으로 확인합니다.
