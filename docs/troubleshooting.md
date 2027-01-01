# 문제 해결

빌드·검증 오류의 실제 메시지와 해결 방법, 게임이 뜨지 않을 때와 배포가 실패했을 때 확인할 것을 모았습니다. 터미널에 나온 메시지의 일부를 이 문서에서 검색하면 해당 항목을 찾을 수 있습니다.

## 목차

- [먼저 해 볼 것](#먼저-해-볼-것)
- [오류 메시지 읽는 법](#오류-메시지-읽는-법)
- [머리말 검증 오류](#머리말-검증-오류)
- [YAML 문법 오류](#yaml-문법-오류)
- [이미지 오류](#이미지-오류)
- [npm run new 오류](#npm-run-new-오류)
- [오류는 없는데 화면이 이상할 때](#오류는-없는데-화면이-이상할-때)
- [게임이 뜨지 않을 때](#게임이-뜨지-않을-때)
- [카테고리를 바꾼 뒤의 오류](#카테고리를-바꾼-뒤의-오류)
- [배포](#배포)

## 먼저 해 볼 것

```bash
npm run check    # 타입과 머리말 검사
npm run build    # 실제 배포와 같은 빌드
```

두 명령이 모두 통과하면 배포 워크플로도 같은 단계를 통과합니다. `npm run check` 는 머리말 오류와 타입 오류를 찾고, `npm run build` 는 없는 이미지 파일까지 찾습니다. 머리말 오류는 글 하나씩 보고되므로, 고친 뒤 다시 실행해 다른 글에 남은 오류가 없는지 확인합니다.

## 오류 메시지 읽는 법

머리말이 스키마와 맞지 않으면 다음과 같은 메시지가 나옵니다.

```text
[InvalidContentEntryDataError] projects → todo-cli data does not match collection schema.

  play: category 'game' requires the `play` field

  Location:
    /.../src/content/projects/todo-cli/index.md:0:0
```

- `projects → todo-cli` 의 `todo-cli` 가 문제가 있는 글의 slug(폴더 이름)입니다.
- 그 아래 줄의 `play:` 가 문제가 있는 항목 이름이고, 콜론 뒤가 이유입니다.
- `Location` 이 고쳐야 할 파일입니다.
- 한 글에 틀린 항목이 여러 개면 항목마다 한 줄씩 함께 나옵니다.

항목 이름이 `title**: **title: Required` 처럼 별표와 함께 두 번 나오기도 합니다. 같은 뜻이며 `title` 항목의 문제입니다.

## 머리말 검증 오류

항목별 정확한 규칙은 [frontmatter-reference.md](frontmatter-reference.md)에 있습니다.

| 메시지 | 원인 | 해결 |
| --- | --- | --- |
| ``play: category 'game' requires the `play` field`` | `category: game` 인데 `play` 가 없습니다. | `play.src` 를 추가합니다. 게임이 아니라면 `category` 를 다른 값으로 바꿉니다. |
| `category: Invalid option: expected one of "game"\|"web-app"\|...` | `src/data/categories.ts` 에 없는 카테고리 id 입니다. | 메시지에 나열된 값 중 하나로 바꿉니다. 철자와 하이픈을 확인합니다. |
| `github: must be an http(s) URL` | `github` 값이 `http://` 나 `https://` 로 시작하는 전체 주소가 아닙니다. 값을 비워 둔 경우에도 나옵니다. | `https://github.com/...` 형태로 적습니다. 주소가 없으면 줄을 지웁니다. |
| `demo: must be an http(s) URL` | `demo` 값이 같은 규칙에 맞지 않습니다. | 위와 같습니다. |
| `play.src: play.src must be a path like "/games/<slug>/index.html" under public/` | `play.src` 가 `/games/<slug>/...html` 형식이 아닙니다. `/` 로 시작하지 않거나, 다른 사이트의 주소이거나, slug 에 대문자가 있거나, `.html` 로 끝나지 않습니다. | `/games/<slug>/index.html` 로 적습니다. |
| `play.src: Required` | `play` 는 있는데 `src` 가 없습니다. | `play.src` 를 추가합니다. |
| `title: Required`, `summary: Required`, `cover: Required` | 필수 항목이 없습니다. | 항목을 추가합니다. |
| `summary: Too small: expected string to have >=1 characters` | 값이 빈 문자열(`""`)입니다. `title` 도 같은 메시지가 나옵니다. | 내용을 적습니다. |
| ``date: Expected type `"date"`, received `"object"` `` | `date` 가 없거나 날짜로 읽을 수 없는 값입니다. | `date: 2027-01-01` 처럼 `YYYY-MM-DD` 로 적습니다. |
| ``tags: Expected type `"array"`, received `"string"` `` | 목록이어야 하는 항목에 목록이 아닌 값(예: `tags: CLI`)을 적었습니다. `aiTools`, `screenshots` 도 같습니다. | `tags: [CLI]` 또는 줄마다 `- CLI` 로 적습니다. |
| ``featured: Expected type `"boolean"`, received `"string"` `` | `true`/`false` 가 아닌 값(`yes`, `no` 등)을 적었습니다. `draft`, `play.touch` 도 같습니다. | `true` 또는 `false` 로 적습니다. |

## YAML 문법 오류

머리말의 YAML 자체가 잘못되면 스키마 검증보다 먼저 다음과 같은 오류가 나옵니다. 메시지에 줄 번호와 해당 줄이 함께 표시됩니다.

| 메시지 | 원인 | 해결 |
| --- | --- | --- |
| `Nested mappings are not allowed in compact mappings` | 값 안에 `: `(콜론과 공백)이 들어 있습니다. 예: `title: AI: 새로운 시작` | 값을 따옴표로 감쌉니다. `title: "AI: 새로운 시작"` |
| `Tabs are not allowed as indentation` | 들여쓰기에 탭 문자를 썼습니다. | 공백 두 칸으로 바꿉니다. |

값 안에서 공백 뒤에 `#` 이 오면 오류 없이 그 뒤가 주석으로 잘려 나갑니다. `summary: 도구 #1 입니다` 는 `도구` 만 남으므로, 이런 값도 따옴표로 감쌉니다.

## 이미지 오류

```text
[ImageNotFound] Could not find requested image `./cover.png`. Does it exist?
```

`cover`, `screenshots[].src`, 본문의 `![설명](./파일)` 이 가리키는 파일을 찾지 못했다는 뜻입니다. 이 오류는 `npm run check` 에서는 나오지 않고 `npm run build` 에서 나옵니다.

- 파일이 `index.md` 와 **같은 폴더**에 있는지 확인합니다.
- 파일 이름과 확장자가 정확히 같은지 확인합니다. `Cover.png` 와 `cover.png`, `.jpg` 와 `.jpeg` 는 다릅니다. macOS 에서는 대소문자가 달라도 통과하지만 배포 서버(Linux)에서는 실패할 수 있으므로 대소문자까지 맞춥니다.
- 자리 표시용 `cover.svg` 를 지우고 `cover.png` 를 넣었다면 머리말의 `cover` 값도 `./cover.png` 로 바꿨는지 확인합니다.
- 메시지에는 어느 글인지 나오지 않습니다. 메시지에 표시된 파일 이름으로 찾습니다.

  ```bash
  grep -rn "cover.png" src/content/projects
  ```

## npm run new 오류

| 메시지 | 원인 | 해결 |
| --- | --- | --- |
| `오류: slug 를 입력해 주세요.` | slug 를 적지 않았습니다. | `npm run new -- <slug> --category <id>` 형태로 실행합니다. |
| `오류: slug 형식이 올바르지 않습니다: "..."` | slug 에 대문자, 밑줄, 공백, 한글이 있거나, 하이픈으로 끝나거나, 하이픈이 두 개 이상 이어져 있습니다. 60자를 넘어도 나옵니다. | 영문 소문자, 숫자, 하이픈만 씁니다. 예: `my-cool-app` |
| `오류: --category 를 지정해 주세요.` | `--category` 도 `--game` 도 없습니다. `npm run new` 와 인자 사이의 `--` 를 빼먹고 `npm run new <slug> --game` 으로 실행해도 나옵니다. npm 이 `--game` 을 가져가 스크립트에 넘기지 않기 때문이며, 이때 `npm warn Unknown cli config "--game"` 경고가 함께 보입니다. | 메시지에 나온 목록에서 id 를 골라 `--category <id>` 를 붙입니다. `--` 를 빼먹었다면 `npm run new -- <slug> --game` 처럼 `--` 를 넣습니다. |
| `오류: 알 수 없는 카테고리입니다: "..."` | `src/data/categories.ts` 에 없는 id 입니다. | 메시지에 나온 목록의 id 를 씁니다. |
| `오류: --category 뒤에 값이 필요합니다.` | `--category` 나 `--title` 뒤에 값이 없습니다. | 값을 적습니다. |
| `오류: --title 값이 비어 있습니다.` | `--title ""` 처럼 빈 제목을 주었습니다. | 제목을 적거나 `--title` 을 뺍니다. |
| `오류: 인자가 너무 많습니다: ... (제목에 공백이 있으면 따옴표로 감싸 주세요)` | 제목을 따옴표 없이 적어 단어가 따로 전달되었습니다. `npm run new` 와 인자 사이의 `--` 를 빼먹고 `npm run new <slug> --category <id>` 로 실행해도 나옵니다. npm 이 옵션 이름 `--category` 를 가져가고 값만 스크립트에 넘기기 때문이며, 이때 `npm warn Unknown cli config "--category"` 경고가 함께 보입니다. | `--title "나의 멋진 앱"` 처럼 따옴표로 감쌉니다. `--` 를 빼먹었다면 `npm run new -- <slug> --category <id>` 처럼 `--` 를 넣습니다. |
| `오류: 알 수 없는 옵션입니다: ...` | 지원하지 않는 옵션입니다. slug 가 `-todo` 처럼 하이픈으로 시작해도 옵션으로 읽혀 이 메시지가 나옵니다. | `npm run new -- --help` 로 옵션을 확인합니다. slug 는 영문 소문자나 숫자로 시작하게 적습니다. |
| `오류: 이미 있는 프로젝트입니다: src/content/projects/<slug>` | 같은 slug 의 글이 이미 있습니다. | 다른 slug 를 쓰거나 기존 폴더를 먼저 정리합니다. |
| `오류: 게임 폴더가 이미 있습니다: public/games/<slug>` | 같은 slug 의 게임 폴더가 이미 있습니다. | 다른 slug 를 쓰거나 기존 폴더를 먼저 정리합니다. |

오류가 나면 스크립트는 아무 파일도 만들지 않습니다.

## 오류는 없는데 화면이 이상할 때

| 증상 | 원인 | 해결 |
| --- | --- | --- |
| 글이 개발 서버에서는 보이는데 배포된 사이트에는 없습니다. | `draft: true` 입니다. | `draft: false` 로 바꾸고 푸시합니다. |
| GitHub 버튼이나 태그가 나타나지 않습니다. | 항목 이름의 철자가 틀렸습니다(예: `githb`, `tag`). 스키마에 없는 이름은 오류 없이 무시됩니다. | [frontmatter-reference.md](frontmatter-reference.md)의 항목 이름과 비교합니다. |
| 홈 화면의 추천 영역에 글이 없습니다. | `featured: true` 가 아닙니다. | `featured: true` 로 바꿉니다. |
| 같은 태그가 두 개로 나뉘어 보입니다. | `TypeScript` 와 `typescript` 처럼 표기가 다릅니다. | 한쪽으로 통일합니다. |
| 페이지에 큰 제목이 두 개입니다. | 본문에 `#` 제목을 썼습니다. | 본문의 제목은 `##` 부터 씁니다. |
| 링크를 공유했을 때 내 표지가 아닌 기본 이미지가 보입니다. | 표지가 SVG 입니다. SVG 표지는 공유 미리 보기에 쓰이지 않습니다. | 표지를 PNG 나 JPG 로 바꿉니다. |
| 글의 순서가 의도와 다릅니다. | 목록은 `date` 의 최신순이고, 날짜가 같으면 제목의 가나다순입니다. | `date` 를 조정합니다. |
| 게임 화면의 위아래나 좌우에 빈 공간이 있습니다. | `play.aspect` 가 게임의 화면 비율과 다릅니다. `16:9` 처럼 읽을 수 없는 값은 오류 없이 `16 / 9` 로 처리됩니다. | `"4 / 3"` 처럼 `가로 / 세로` 형식으로 게임의 비율을 적습니다. |

## 게임이 뜨지 않을 때

먼저 상세 페이지에서 "플레이 시작"을 누른 상태로 브라우저의 개발자 도구(F12)를 열어 콘솔과 네트워크 탭을 확인합니다.

| 증상 | 원인 | 해결 |
| --- | --- | --- |
| 플레이어 안에 사이트의 404 페이지가 보이거나 빈 화면입니다. | `play.src` 가 가리키는 파일이 `public/` 아래에 없습니다. 검증은 경로의 형식만 확인합니다. | `public/games/<slug>/index.html` 이 실제로 있는지, `play.src` 의 slug 와 폴더 이름이 같은지 확인합니다. |
| 게임 화면은 뜨는데 이미지나 소리가 없습니다. 네트워크 탭에 404 가 보입니다. | 게임이 `/assets/...` 처럼 `/` 로 시작하는 절대 경로로 파일을 찾습니다. | 게임 안의 모든 경로를 `assets/...` 같은 상대 경로로 바꿉니다. |
| 콘솔에 `SecurityError` 가 나오고 게임이 멈춥니다. | 게임이 `localStorage`, 쿠키, IndexedDB 에 접근했습니다. 격리된 iframe 에서는 쓸 수 없습니다. | 저장 코드를 `try/catch` 로 감싸고, 실패해도 게임이 진행되게 합니다. |
| 콘솔에 `CORS` 오류가 나옵니다. | 게임이 `fetch`, `XMLHttpRequest`, ES 모듈로 파일을 불러오는데 서버가 `Access-Control-Allow-Origin` 헤더를 보내지 않습니다. | GitHub Pages 와 로컬 서버에서는 발생하지 않습니다. 다른 호스팅이라면 [deployment.md](deployment.md#게임-에셋용-헤더)를 따라 헤더를 추가합니다. |
| 로딩 화면에서 멈춥니다 (Unity). | 압축된 빌드를 GitHub Pages 가 풀어 주지 못합니다. | Compression Format 을 Disabled 로 하거나 Decompression Fallback 을 켜고 다시 빌드합니다. |
| 로딩 화면에서 멈춥니다 (Godot). | 스레드를 쓰는 빌드입니다. | Thread Support 를 끄고 다시 내보냅니다. |
| 키를 눌러도 반응이 없습니다. | 키보드 포커스가 게임 밖에 있습니다. 플레이어의 상태 표시가 "게임 화면을 클릭하면 조작할 수 있습니다"로 바뀌어 있습니다. | 게임 화면을 한 번 누릅니다. 게임이 `window` 나 `document` 에서 키 이벤트를 받는지도 확인합니다. |
| 방향키를 누르면 페이지가 함께 스크롤됩니다. | 게임이 키의 기본 동작을 막지 않았습니다. | 게임의 `keydown` 처리기에서 `event.preventDefault()` 를 호출합니다. |
| 게임 안의 전체 화면 버튼, `alert`, 새 창 열기가 동작하지 않습니다. | 격리 실행 제약입니다. | 플레이어의 전체 화면 버튼을 쓰고, 알림은 게임 화면 안에 직접 그립니다. |
| 최고 기록이 "다시 시작"이나 새로 고침 뒤에 사라집니다. | 격리된 iframe 에서는 브라우저 저장 공간(`localStorage` 등)을 쓸 수 없습니다. | 의도된 동작입니다. 저장 없이도 즐길 수 있게 만듭니다. |
| `http://localhost:4321/games/<slug>/index.html` 을 직접 열면 되는데 플레이어에서는 안 됩니다. | 직접 열면 격리되지 않은 상태로 실행됩니다. | 플레이어에서 콘솔 오류를 확인하고 위 항목에 따라 고칩니다. |
| 로컬에서는 되는데 배포 후 깨집니다. | 절대 경로를 쓰고 있거나, 파일 이름의 대소문자가 다르거나, 게임 폴더를 커밋하지 않았습니다. | `git status` 로 `public/games/<slug>/` 가 커밋되었는지 확인하고, 경로와 대소문자를 맞춥니다. |
| 글은 `draft: true` 인데 게임 파일이 `/games/<slug>/index.html` 로 열립니다. | `public/` 의 파일은 `draft` 와 상관없이 항상 배포됩니다. | 공개하면 안 되는 빌드는 커밋하지 않습니다. |

제약의 전체 목록은 [adding-games.md](adding-games.md#3단계-격리-실행sandbox-제약-이해하기)에 있습니다. 제약을 지킨 코드 예시는 같은 문서의 3단계와 [4단계](adding-games.md#4단계-키-입력과-터치-처리하기)에 있습니다.

## 카테고리를 바꾼 뒤의 오류

| 메시지 | 원인 | 해결 |
| --- | --- | --- |
| `category: Invalid option: expected one of ...` | 카테고리의 `id` 를 바꾸거나 지웠는데, 그 id 를 쓰는 글이 남아 있습니다. | 해당 글의 `category` 를 고칩니다. |
| `Unknown category id: <id>` | 위와 같은 원인입니다. 로컬에 이전 검증 결과가 캐시로 남아 있을 때 이 메시지로 나타납니다. | 해당 글의 `category` 를 고칩니다. |
| `npm run check` 의 `ts(2322)` 오류 (`Icon` 의 `name`) | `icon` 에 `src/lib/icons.ts` 의 `ICONS` 에 없는 이름을 적었습니다. | 있는 이름으로 바꾸거나 `ICONS` 에 아이콘을 추가합니다. |
| `npm run check` 의 `ts(2367)` 오류 (`src/content.config.ts`) | `game` 카테고리의 `id` 를 바꾸거나 지웠습니다. | [categories.md](categories.md#game-카테고리는-특별합니다)의 세 곳을 함께 고칩니다. |
| `npm run new` 가 새 카테고리를 모릅니다. | `categories.ts` 에서 `id: '...'` 바로 다음에 `label: '...'` 이 오지 않습니다. | [categories.md](categories.md#카테고리-항목의-구성)의 형태로 적습니다. |

## 배포

| 증상 | 원인 | 해결 |
| --- | --- | --- |
| 푸시했는데 **Actions** 탭에 실행이 없습니다. | `main` 이 아닌 브랜치에 푸시했거나 `.github/workflows/deploy.yml` 이 커밋되지 않았습니다. 파일을 커밋하지 않고 푸시만 한 경우에도 그렇습니다. | `git branch --show-current` 로 브랜치를 확인하고, `git ls-files .github` 가 `.github/workflows/deploy.yml` 을 출력하는지 확인합니다. 출력이 없으면 [deployment.md의 "처음 한 번 하는 설정"](deployment.md#처음-한-번-하는-설정) 2번대로 커밋한 뒤 푸시합니다. |
| *Configure Pages* 또는 *Deploy to GitHub Pages* 단계가 실패합니다. | **Settings → Pages → Source** 가 **GitHub Actions** 가 아닙니다. | 설정을 바꾼 뒤 실행을 다시 돌립니다. |
| *Install dependencies* 단계가 실패합니다. | `package-lock.json` 이 커밋되지 않았거나 `package.json` 과 맞지 않습니다. | 로컬에서 `npm install` 을 실행하고 `package-lock.json` 을 커밋합니다. |
| *Type check* 단계가 실패합니다. | 타입 오류나 머리말 오류입니다. | 로컬에서 `npm run check` 를 실행해 같은 오류를 보고 고칩니다. |
| *Build* 단계가 실패합니다. | 대부분 이미지 파일 누락(`[ImageNotFound]`)입니다. 이미지 파일을 커밋하지 않았을 수 있습니다. | `git status` 로 커밋되지 않은 이미지가 없는지 확인합니다. |
| 배포는 성공했는데 사이트가 이전 내용입니다. | 브라우저 캐시이거나 반영에 시간이 걸리고 있습니다. | 1~2분 기다린 뒤 강력 새로 고침(`Ctrl+Shift+R`, macOS 는 `Cmd+Shift+R`)을 합니다. |
| 사이트가 열리지만 스타일이 없고 링크가 모두 404 입니다. | `BASE_PATH` 가 실제 배포 경로와 다릅니다. 저장소 변수에 `BASE_PATH` 를 잘못 넣었을 수 있습니다. | **Settings → Secrets and variables → Actions → Variables** 에서 `BASE_PATH` 를 확인합니다. `jjang-go.github.io` 에서는 이 변수가 없어야 합니다. |
| 사이트맵이나 공유 미리 보기의 주소가 `http://localhost:4321` 입니다. | `SITE_URL` 없이 빌드한 결과가 배포되었습니다. | 워크플로로 배포하면 자동으로 설정됩니다. 다른 호스팅이라면 환경 변수 `SITE_URL` 을 설정합니다. |

배포 설정의 자세한 내용은 [deployment.md](deployment.md)에 있습니다.
