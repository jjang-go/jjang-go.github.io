# 게임 올리기

브라우저에서 바로 플레이할 수 있는 게임을 쇼케이스에 올리는 방법입니다. 게임은 상세 페이지 맨 위의 플레이어에서 실행되고, 방문자가 "플레이 시작"을 누르기 전에는 게임 파일을 내려받지 않습니다.

게임을 올릴 때는 이 문서를 1단계부터 차례로 따라 하면 됩니다. 글의 제목, 요약, 표지, 스크린샷, 본문을 쓰는 방법은 게임이 아닌 글과 같으므로, [6단계](#6단계-글-내용-채우기)에서 [writing-guide.md](writing-guide.md)의 해당 단계를 찾아 읽도록 안내합니다. writing-guide.md 를 처음부터 따라 할 필요는 없습니다.

## 목차

- [동작하는 예시](#동작하는-예시)
- [1단계: 글 뼈대 만들기](#1단계-글-뼈대-만들기)
- [2단계: 게임 파일 넣기](#2단계-게임-파일-넣기)
- [3단계: 격리 실행(sandbox) 제약 이해하기](#3단계-격리-실행sandbox-제약-이해하기)
- [4단계: 키 입력과 터치 처리하기](#4단계-키-입력과-터치-처리하기)
- [5단계: play 항목 채우기](#5단계-play-항목-채우기)
- [6단계: 글 내용 채우기](#6단계-글-내용-채우기)
- [7단계: 로컬에서 확인하기](#7단계-로컬에서-확인하기)
- [8단계: 공개하기](#8단계-공개하기)
- [다른 저장소의 게임 가져오기](#다른-저장소의-게임-가져오기)
- [게임 엔진별 내보내기 참고](#게임-엔진별-내보내기-참고)
- [공개 전 점검 목록](#공개-전-점검-목록)

## 동작하는 예시

이 사이트에는 샘플 게임이 들어 있지 않습니다. `src/content/projects/` 와 `public/games/` 에는 실제로 공개하는 프로젝트만 있으므로, 이 문서는 저장소의 특정 게임에 기대지 않고 필요한 코드를 문서 안에 그대로 싣습니다.

동작하는 예시가 필요하면 [1단계](#1단계-글-뼈대-만들기)의 명령으로 뼈대를 만듭니다. 이때 생기는 `public/games/<slug>/index.html` 은 한 파일로 된 자리 표시용 캔버스 게임이며, 다음 내용을 그대로 참고할 수 있습니다.

- 캔버스를 iframe 크기에 맞추고 `resize` 이벤트에 대응하는 방법
- 방향키 입력에서 `event.preventDefault()` 를 호출하는 방법
- `pointerdown`, `pointermove`, `pointerup` 으로 마우스와 터치를 함께 처리하고 캔버스에 `touch-action: none` 을 지정하는 방법
- 창이 포커스를 잃었을 때(`blur`) 눌린 키 상태를 초기화하는 방법

실제로 공개된 게임 글을 보고 싶으면 `src/content/projects/cloud-dash/index.md` 와 `public/games/cloud-dash/index.html` 을 참고합니다. 다른 저장소에서 가져온 한 파일짜리 빌드를 등록한 예입니다. 다만 공개 프로젝트는 언제든 바뀔 수 있으므로, 이 문서의 설명은 그 글에 기대지 않습니다.

이 문서의 명령과 경로에 나오는 `space-runner`, `my-game` 은 설명을 위해 지어낸 slug 이며 저장소에 들어 있지 않습니다.

## 1단계: 글 뼈대 만들기

```bash
npm run new -- space-runner --game --title "스페이스 러너"
```

`--game` 을 붙이면 `--category` 를 생략할 수 있고, 이때 카테고리는 `game` 이 됩니다. `--category game` 이라고만 적어도 똑같이 게임으로 만들어집니다.

실행하면 다음과 같이 시작하는 출력이 나옵니다. 그 아래에는 `다음 단계:` 안내 다섯 줄과 글의 주소(`주소: /projects/space-runner/`)가 이어집니다.

```text
"스페이스 러너" 프로젝트를 만들었습니다. (카테고리: 게임)

생성된 파일:
  src/content/projects/space-runner/index.md
  src/content/projects/space-runner/cover.svg
  public/games/space-runner/index.html
```

- `index.md` 에는 `play` 항목이 채워진 머리말과 `## 소개`, `## 사용법`, `## 만든 과정` 본문 뼈대가 들어 있습니다. 새 글은 `draft: true` 로 만들어지므로 개발 서버에서만 보입니다.
- `public/games/space-runner/index.html` 은 바로 동작하는 자리 표시용 캔버스 페이지입니다. 방향키나 터치·드래그로 사각형을 움직일 수 있어서, 입력이 플레이어를 거쳐 게임까지 전달되는지 먼저 확인할 수 있습니다.
- 같은 slug 의 게임 폴더가 이미 있으면 `오류: 게임 폴더가 이미 있습니다: public/games/<slug>` 를 출력하고 아무것도 만들지 않습니다.

slug 규칙은 [writing-guide.md의 1단계](writing-guide.md#1단계-slug-정하기)와 같습니다.

뼈대를 만들었으면 개발 서버를 띄우고 `http://localhost:4321/projects/space-runner/` 를 열어 둡니다. 이후 단계에서 파일을 저장할 때마다 화면이 바로 바뀝니다. 개발 서버는 `Ctrl+C` 로 끕니다.

```bash
npm run dev
```

## 2단계: 게임 파일 넣기

`public/games/space-runner/` 안의 자리 표시용 `index.html` 을 지우고 실제 HTML5 빌드를 통째로 복사합니다.

```text
public/games/space-runner/
├── index.html        ← 진입 파일
├── game.js
└── assets/
    ├── player.png
    └── jump.mp3
```

게임 파일은 `src/` 가 아니라 `public/games/<slug>/` 에 둡니다. 이 폴더의 파일은 가공 없이 그대로 배포되어 `https://jjang-go.github.io/games/<slug>/...` 주소로 열립니다.

지켜야 할 규칙은 다음과 같습니다.

1. **진입 파일은 `index.html` 로 둡니다.** 머리말의 `play.src` 가 이 파일을 가리켜야 합니다. 엔진이 다른 이름으로 내보냈다면 이름을 바꾸거나 `play.src` 를 그 파일로 맞춥니다. `play.src` 는 `/games/<slug>/` 아래의 `.html` 파일이면 됩니다.
2. **모든 경로는 상대 경로로 적습니다.** 게임은 `/games/<slug>/` 아래에 놓이므로 `/assets/player.png` 처럼 `/` 로 시작하는 경로는 사이트 최상위를 가리켜 파일을 찾지 못합니다. `assets/player.png` 또는 `./assets/player.png` 로 적습니다.
3. **외부 요청 없이 동작해야 합니다.** 엔진 라이브러리, 폰트, 이미지를 CDN 에서 불러오지 말고 폴더 안에 함께 넣습니다.
4. **파일 크기를 확인합니다.** GitHub 는 100MB 가 넘는 파일을 받지 않고, GitHub Pages 사이트 전체는 1GB 이하여야 합니다. 큰 소리·영상 파일은 압축합니다.
5. **공개하면 안 되는 파일은 넣지 않습니다.** 이 폴더의 파일은 글이 `draft: true` 여도 항상 배포됩니다. 소스 맵, 원본 에셋, 키가 든 설정 파일이 섞여 있지 않은지 확인합니다.

검색 엔진이 게임 파일만 따로 색인하지 않게 하려면 `index.html` 의 `<head>` 에 다음 줄을 넣습니다. 1단계에서 만들어지는 자리 표시용 `index.html` 에는 이 줄이 들어 있지 않으므로 직접 넣어야 합니다.

```html
<meta name="robots" content="noindex" />
```

## 3단계: 격리 실행(sandbox) 제약 이해하기

게임은 보안을 위해 `sandbox="allow-scripts allow-pointer-lock"` 이 지정된 iframe 안에서 실행됩니다(`src/scripts/game-player.ts`). `allow-same-origin` 이 없으므로 게임은 사이트와 다른 출처로 취급되고, 쇼케이스 페이지나 다른 게임의 데이터에 접근할 수 없습니다. iframe 에는 `allow="autoplay; gamepad; fullscreen"` 도 지정되어 있어 소리 자동 재생, 게임패드 입력, 게임 자체의 전체 화면 전환은 허용됩니다.

그 대가로 다음 제약이 있습니다.

| 기능 | 동작 | 대응 방법 |
| --- | --- | --- |
| `localStorage`, `sessionStorage` | 접근하면 예외가 발생합니다. | `try/catch` 로 감싸고, 실패하면 메모리에만 저장합니다. |
| 쿠키, IndexedDB, Cache API | 사용할 수 없습니다. | 저장이 안 되어도 게임이 진행되게 만듭니다. |
| `alert`, `confirm`, `prompt` | 무시됩니다. | 게임 화면 안에 직접 그립니다. |
| 새 창·팝업, 외부 링크 이동 | 차단됩니다. | 링크는 머리말의 `github`, `demo` 로 제공합니다. |
| 폼 제출, 파일 다운로드 | 차단됩니다. | 사용하지 않습니다. |
| 게임 내부의 전체 화면 버튼 | 동작합니다. 플레이어가 이미 전체 화면인 상태에서 누르면 플레이어의 전체 화면으로 되돌아갑니다. | 그대로 두어도 되며, 플레이어의 전체 화면 버튼과 함께 쓸 수 있습니다. |
| 소리 자동 재생 | 브라우저가 막을 수 있습니다. | 게임 안에서 첫 클릭·키 입력 뒤에 오디오를 시작합니다. |
| `fetch`, `XMLHttpRequest`, `<script type="module">` | 교차 출처 요청으로 처리됩니다. | 아래 설명을 참고합니다. |

저장 기능은 다음처럼 읽기와 쓰기를 모두 감싸 두면 어디서 실행하든 안전합니다. 저장 키(`my-game-best`)에는 게임마다 다른 이름을 씁니다.

```js
var BEST_KEY = 'my-game-best';
var memoryBest = 0;

function loadBest() {
  try {
    var stored = Number(window.localStorage.getItem(BEST_KEY));
    if (Number.isFinite(stored) && stored > memoryBest) memoryBest = stored;
  } catch (err) {
    // 격리된 iframe 에서는 localStorage 를 읽을 수 없으므로 메모리 값을 그대로 씁니다.
  }
  return memoryBest;
}

function saveBest(value) {
  memoryBest = value;
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch (err) {
    // 격리된 iframe 에서는 localStorage 에 쓸 수 없으므로 메모리 값만 유지합니다.
  }
}
```

격리된 iframe 에서는 저장이 항상 실패하므로, 플레이어의 "다시 시작"을 누르거나 페이지를 새로 고치면 기록이 사라집니다. "다시 시작"은 iframe 을 새로 만들어 게임을 처음부터 다시 불러옵니다.

### `fetch` 와 모듈 스크립트

게임이 다른 출처로 취급되기 때문에, 게임이 자기 폴더의 파일을 `fetch`·`XMLHttpRequest`·ES 모듈(`<script type="module">`, `import`)로 불러오는 요청도 교차 출처(CORS) 요청이 됩니다. 서버가 `Access-Control-Allow-Origin` 헤더를 보내야 성공합니다.

- GitHub Pages 는 모든 파일에 `Access-Control-Allow-Origin: *` 를 붙여 주므로 배포된 사이트에서는 동작합니다.
- 로컬 서버(`npm run dev`, `npm run preview`)도 `astro.config.mjs` 의 `server.headers` 설정으로 같은 헤더를 보내므로 그대로 확인할 수 있습니다. 또한 개발 서버(`npm run dev`)는 원래 다른 출처에서 오는 파일 요청을 403 으로 막지만, `astro.config.mjs` 의 `allowSandboxedGameAssets` 설정이 `public/games/` 아래 파일에 한해 이 검사를 건너뛰게 합니다. 이 설정을 지우면 개발 서버에서 게임의 스타일과 스크립트가 적용되지 않습니다.
- Vercel·Netlify·Cloudflare Pages 등 다른 호스팅은 `/games/*` 경로에 헤더를 직접 추가해야 합니다. 방법은 [deployment.md](deployment.md#게임-에셋용-헤더)에 있습니다.
- 일반 `<script src>`, `<img>`, `<audio>`, CSS 는 이 제약을 받지 않습니다. 한 파일짜리 게임이나 일반 스크립트만 쓰는 게임은 신경 쓰지 않아도 됩니다.

## 4단계: 키 입력과 터치 처리하기

**키보드**

- "플레이 시작"을 누르면 키보드 포커스가 게임으로 넘어갑니다. 게임은 `window` 나 `document` 에서 키 이벤트를 받도록 만듭니다.
- 방향키와 스페이스 바는 게임 안에서 `event.preventDefault()` 를 호출합니다. 플레이어도 플레이 중에는 방향키, 스페이스, Page Up/Down, Home, End 로 바깥 페이지가 스크롤되지 않게 막지만, 게임 쪽에서도 막아 두는 것이 안전합니다.
- `Ctrl`, `Alt`, `Cmd` 와 함께 누른 키는 브라우저 단축키이므로 게임이 가로채지 않게 합니다.
- `Esc` 는 브라우저가 전체 화면을 해제하는 데 씁니다. 일시정지 같은 기능에는 다른 키(`P` 등)도 함께 배정합니다.
- 방문자가 게임 바깥을 누르면 플레이어의 상태 표시가 "게임 화면을 클릭하면 조작할 수 있습니다"로 바뀌고, 게임 화면을 다시 누르면 입력이 돌아옵니다. 창이 포커스를 잃었을 때(`blur`) 눌린 키 상태를 초기화하거나 게임을 일시정지하면 키가 눌린 채로 남는 문제를 막을 수 있습니다.

위 규칙을 모두 지킨 키 입력 처리는 다음과 같습니다.

```js
var GAME_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '];
var pressed = {};

window.addEventListener('keydown', function (event) {
  // Ctrl, Alt, Cmd 와 함께 누른 키는 브라우저 단축키이므로 건드리지 않습니다.
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  if (GAME_KEYS.indexOf(event.key) === -1) return;
  event.preventDefault(); // 바깥 페이지가 스크롤되지 않게 합니다.
  pressed[event.key] = true;
});

window.addEventListener('keyup', function (event) {
  pressed[event.key] = false;
});

// 포커스를 잃으면 keyup 을 받지 못하므로 눌린 키를 모두 해제합니다.
window.addEventListener('blur', function () {
  pressed = {};
});
```

**터치**

- 터치로 플레이할 수 있다면 머리말에 `play.touch: true` 를 적습니다. 이 값은 플레이어 아래의 안내 문장만 바꾸며, 터치 입력 자체는 게임이 직접 처리해야 합니다.
- 캔버스에는 CSS 로 `touch-action: none` 을 지정해 화면이 함께 스크롤되거나 확대되지 않게 합니다. 캔버스 없이 버튼으로 조작하는 게임이라면 버튼에 `touch-action: manipulation` 을 지정해 두 번 눌러 확대되는 동작만 막습니다.
- 마우스와 터치를 한 번에 다루려면 `pointerdown`, `pointermove`, `pointerup` 이벤트를 씁니다.

```css
/* 캔버스 게임: 드래그해도 화면이 스크롤되거나 확대되지 않습니다. */
canvas {
  touch-action: none;
}

/* 버튼으로 조작하는 게임: 누르기는 그대로 두고 두 번 눌러 확대되는 동작만 막습니다. */
button {
  touch-action: manipulation;
}
```

**화면 크기**

- 게임 화면은 iframe 크기에 맞춰 늘어나야 합니다. 캔버스를 `width: 100%; height: 100%` 로 두고 `resize` 이벤트에 대응합니다.
- 전체 화면으로 바뀌면 iframe 크기가 달라지므로 그때도 `resize` 가 발생합니다.
- `play.aspect` 는 게임의 화면 비율과 맞춥니다. 비율이 다르면 게임 위아래나 좌우에 빈 공간이 생깁니다.

## 5단계: play 항목 채우기

```yaml
category: game
play:
  src: /games/space-runner/index.html
  aspect: "16 / 9"
  controls: "방향키로 이동, 스페이스 바로 점프, R 키로 다시 시작"
  touch: false
```

| 항목 | 필수 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `play.src` | 예 | — | `public/` 을 뺀 경로를 `/` 로 시작해서 적습니다. `/games/<slug>/...html` 형식이어야 합니다. |
| `play.aspect` | 아니요 | `"16 / 9"` | 게임 화면 비율입니다. 세로형 게임이면 `"9 / 16"` 으로 적습니다. |
| `play.controls` | 아니요 | — | 조작법 안내입니다. 플레이어 아래의 "조작법" 줄에 표시됩니다. |
| `play.touch` | 아니요 | `false` | 터치로 플레이할 수 있으면 `true` 로 적습니다. |

- `category: game` 인데 `play` 가 없으면 ``play: category 'game' requires the `play` field`` 오류로 빌드가 멈춥니다.
- `play.src` 의 형식이 틀리면 `play.src must be a path like "/games/<slug>/index.html" under public/` 오류가 납니다.
- `play.aspect` 는 `16 / 9`, `4/3`, `1.5` 형태만 읽습니다. `16:9` 처럼 읽을 수 없는 값은 오류 없이 `16 / 9` 로 처리됩니다.
- 검증은 `play.src` 의 형식만 확인합니다. 파일이 실제로 있는지는 7단계에서 직접 확인해야 합니다.
- 폭 600px 이하의 휴대전화를 세로로 들고 플레이어를 전체 화면으로 바꾸면, 가로형 게임(`play.aspect` 가 1보다 큰 게임)은 `play.aspect` 를 유지하지 않고 화면 전체를 채웁니다. 게임이 `resize` 에 맞춰 화면을 다시 그리면 문제가 없지만, 고정 크기 캔버스를 늘려서 표시하는 게임은 이 상태에서 화면이 찌그러질 수 있습니다.

항목별 정확한 규칙은 [frontmatter-reference.md의 play](frontmatter-reference.md#play)에 있습니다.

## 6단계: 글 내용 채우기

`play` 를 뺀 나머지는 게임이 아닌 글과 똑같이 씁니다. `src/content/projects/space-runner/index.md` 를 열고 다음 순서로 채웁니다. 자세한 방법은 [writing-guide.md](writing-guide.md)의 해당 단계에 있습니다.

| 순서 | 할 일 | 읽을 곳 |
| --- | --- | --- |
| 1 | `summary` 의 안내 문구를 실제 요약으로 바꾸고 `tags`, `aiTools` 를 채웁니다. `github` 와 `demo` 는 있을 때만 적습니다. | [writing-guide.md의 4단계](writing-guide.md#4단계-머리말-채우기), [5단계](writing-guide.md#5단계-github-주소와-데모-주소-적기) |
| 2 | 자리 표시용 `cover.svg` 를 실제 게임 화면으로 바꾸고, 스크린샷을 넣습니다. | [writing-guide.md의 6단계](writing-guide.md#6단계-표지와-스크린샷-넣기) |
| 3 | 본문을 씁니다. | [writing-guide.md의 7단계](writing-guide.md#7단계-본문-쓰기) |

게임 글에서 다른 점은 두 가지입니다.

- **표지**: `play` 가 있는 글은 표지가 플레이어의 대기 화면으로 쓰입니다. 표지에는 실제 게임 화면을 넣는 것이 좋습니다.
- **본문 제목**: 스크립트가 만든 뼈대의 두 번째 제목은 `## 사용법` 입니다. 이 제목을 `## 조작법` 으로 바꿔 `## 소개`, `## 조작법`, `## 만든 과정` 으로 구성하는 것을 권장합니다. 조작법은 키보드와 터치를 나눈 표로 적으면 읽기 쉽습니다.

다음은 이 구성으로 쓴 본문의 예시입니다. 게임 내용은 설명을 위해 지어낸 것입니다.

```md
## 소개

우주선을 몰아 운석을 피하며 가장 멀리 날아가는 게임입니다. 한 판이 1분 안팎으로 끝나서 짧게 즐기기 좋습니다.

## 조작법

| 동작 | 키보드 | 터치 |
| --- | --- | --- |
| 이동 | 방향키 | 화면을 누른 채 끌기 |
| 점프 | 스페이스 바 | 화면을 짧게 누르기 |
| 다시 시작 | R | 결과 화면의 "다시 하기" 버튼 |

## 만든 과정

1. 규칙과 조작을 문장으로 정리한 뒤 AI 도구에 캔버스 게임의 뼈대를 맡겼습니다.
2. 운석이 나오는 간격과 속도는 직접 플레이하면서 값을 조정했습니다.
```

## 7단계: 로컬에서 확인하기

1단계에서 띄운 개발 서버를 그대로 씁니다. 꺼 두었다면 다시 띄웁니다.

```bash
npm run dev
```

`http://localhost:4321/projects/space-runner/` 를 열고 "플레이 시작"을 누른 뒤 다음을 확인합니다.

1. 게임이 뜨고 상태 표시가 "불러오는 중…"에서 "플레이 중"으로 바뀝니다.
2. 키 입력이 게임에 전달됩니다.
3. 방향키와 스페이스를 눌러도 바깥 페이지가 스크롤되지 않습니다.
4. "다시 시작"을 누르면 게임이 처음부터 다시 시작됩니다.
5. "전체 화면"을 누르면 화면이 커지고 게임이 그 크기에 맞춰집니다.
6. 브라우저 개발자 도구의 콘솔에 오류가 없습니다.
7. 브라우저 창을 좁히거나 휴대폰에서 열어 작은 화면에서도 플레이할 수 있는지 봅니다.

**반드시 상세 페이지의 플레이어에서 확인합니다.** `http://localhost:4321/games/space-runner/index.html` 을 직접 열면 격리되지 않은 상태로 실행되므로, `localStorage` 접근이나 팝업처럼 플레이어 안에서는 막히는 기능이 동작하는 것처럼 보입니다.

배포와 같은 조건으로 확인하려면 빌드한 결과를 띄웁니다.

```bash
npm run build
npm run preview
```

- `draft: true` 인 글은 빌드에서 빠지므로, 이 방법으로 확인하려면 먼저 `draft: false` 로 바꿉니다.
- 개발 서버가 켜져 있으면 먼저 `Ctrl+C` 로 끕니다. 켜 둔 채로 `npm run preview` 를 실행하면 미리보기 서버가 4321 이 아닌 다른 포트로 뜹니다.
- 미리보기 서버의 주소는 터미널에 출력됩니다(보통 `http://localhost:4321`). 그 주소 뒤에 `/projects/space-runner/` 를 붙여 엽니다.

## 8단계: 공개하기

1. `index.md` 의 `draft: true` 를 `draft: false` 로 바꿉니다.
2. `npm run check` 와 `npm run build` 를 실행합니다.
3. 글 폴더와 게임 폴더를 **둘 다** 커밋하고 `main` 에 푸시합니다.

   ```bash
   git add src/content/projects/space-runner public/games/space-runner
   git commit -m "스페이스 러너 추가"
   git push origin main
   ```

4. 배포가 끝나면 `https://jjang-go.github.io/projects/space-runner/` 에서 직접 플레이해 봅니다.

`draft: true` 는 글을 상세 페이지와 목록에서만 빼 줍니다. `public/games/<slug>/` 의 게임 파일은 `draft` 와 상관없이 항상 배포되어 `/games/<slug>/index.html` 주소로 열립니다. 공개하면 안 되는 빌드는 그 폴더에 커밋하지 마십시오.

게임을 지울 때도 두 폴더를 함께 지웁니다.

```bash
git rm -r src/content/projects/space-runner public/games/space-runner
```

## 다른 저장소의 게임 가져오기

게임을 별도의 저장소에서 개발하고 있다면, 그 저장소의 **정적 빌드 결과물**만 이 저장소로 복사합니다. 소스 코드, 빌드 도구, 서버 코드는 가져오지 않습니다.

1. 게임 저장소에서 브라우저로 바로 열 수 있는 빌드를 만들거나, 저장소에 이미 들어 있는 빌드 파일을 찾습니다.
2. [1단계](#1단계-글-뼈대-만들기)의 명령으로 뼈대를 만든 뒤, 빌드 결과물을 `public/games/<slug>/` 에 복사합니다. 진입 파일의 이름은 `index.html` 로 둡니다. 빌드의 진입 파일 이름이 다르면 복사하면서 이름을 바꿉니다.

   ```bash
   cp <게임 저장소>/build/MyGame.html public/games/my-game/index.html
   ```

3. HTML 한 파일에 스크립트, 스타일, 에셋이 모두 들어 있는 단일 파일 빌드는 고치지 않고 그대로 쓸 수 있습니다. 파일이 여러 개인 빌드는 폴더 구조를 유지한 채 통째로 복사하고, [2단계](#2단계-게임-파일-넣기)의 규칙(상대 경로, 외부 요청 없음)을 지키는지 확인합니다.
4. 글의 머리말 `github` 에 게임 저장소의 주소를 적습니다. 상세 페이지에 저장소로 가는 버튼이 생기고, 이 빌드가 어디에서 왔는지도 기록으로 남습니다.

   ```yaml
   github: https://github.com/<사용자명>/<게임 저장소명>
   ```

5. [7단계](#7단계-로컬에서-확인하기)대로 상세 페이지의 플레이어에서 확인합니다. 게임이 자체 서버를 필요로 하는 기능(온라인 대전 등)을 갖고 있다면 그 기능은 이 사이트에서 동작하지 않으므로, 서버 없이 되는 범위를 본문에 적어 둡니다.

복사한 파일은 게임 저장소와 자동으로 연결되지 않습니다. **게임 저장소에서 새 버전을 내면 빌드 결과물을 다시 복사해 커밋해야** 사이트에 반영됩니다. 어느 버전을 올렸는지 나중에 알 수 있도록 글의 본문이나 커밋 메시지에 버전을 적어 두는 것이 좋습니다.

## 게임 엔진별 내보내기 참고

엔진이 만든 빌드는 구조가 복잡하므로, 넣은 뒤 상세 페이지의 플레이어에서 반드시 직접 실행해 확인하십시오. 아래는 자주 걸리는 지점입니다.

| 엔진 | 내보낼 때 확인할 것 |
| --- | --- |
| Unity (WebGL) | `index.html`, `Build/`, `TemplateData/` 를 모두 복사합니다. Compression Format 을 **Disabled** 로 하거나 **Decompression Fallback** 을 켭니다. `PlayerPrefs` 저장은 유지되지 않습니다. |
| Godot | Web 프리셋으로 내보내고 파일 이름을 `index.html` 로 지정한 뒤 생성된 파일을 모두 복사합니다. **Thread Support 를 끕니다**(Godot 4.3 이상). `user://` 저장은 유지되지 않습니다. |
| Phaser 등 JavaScript 게임 | 엔진 파일을 CDN 대신 폴더에 포함합니다. Vite 로 번들하면 `base: './'` 를 지정합니다. 에셋 경로는 상대 경로로 적고 `localStorage` 는 `try/catch` 로 감쌉니다. |

### Unity (WebGL)

- **Build Settings → WebGL** 로 빌드하면 `index.html`, `Build/`, `TemplateData/` 가 나옵니다. 이 셋을 모두 `public/games/<slug>/` 에 복사합니다.
- **압축 설정**: GitHub Pages 는 `Content-Encoding` 헤더를 설정할 수 없습니다. *Player Settings → Publishing Settings* 에서 **Compression Format 을 Disabled** 로 하거나, Gzip/Brotli 를 쓰려면 **Decompression Fallback** 을 켭니다. 그러지 않으면 로딩 단계에서 멈춥니다.
- **저장**: `PlayerPrefs` 와 Unity 의 데이터 캐시는 IndexedDB 를 사용합니다. 격리된 iframe 에서는 IndexedDB 를 쓸 수 없으므로 저장 내용이 유지되지 않습니다. 저장에 실패해도 게임이 진행되는지 확인합니다.
- **전체 화면**: 기본 템플릿의 전체 화면 버튼과 플레이어의 전체 화면 버튼을 모두 쓸 수 있습니다.
- **에셋 로딩**: Unity 로더는 `fetch` 로 `.data`, `.wasm` 파일을 받습니다. 위의 ["`fetch` 와 모듈 스크립트"](#fetch-와-모듈-스크립트) 설명이 그대로 적용됩니다.
- `play.aspect` 는 빌드 해상도에 맞춥니다. 예를 들어 960×600 이면 `"16 / 10"` 으로 적습니다.

### Godot

- **Project → Export → Web** 프리셋으로 내보냅니다. 내보낼 파일 이름을 **`index.html`** 로 지정하고, 함께 생성된 모든 파일(`index.js`, `index.wasm`, `index.pck` 등)을 `public/games/<slug>/` 에 복사합니다.
- **스레드 끄기**: 스레드를 쓰는 빌드는 `SharedArrayBuffer` 가 필요한데, 이를 위한 응답 헤더(COOP/COEP)를 GitHub Pages 에서 설정할 수 없습니다. Godot 4.3 이상에서는 내보내기 옵션의 **Thread Support 를 끄고** 내보냅니다. 그 이전 버전의 Godot 4 는 스레드가 필수라서 이 환경에서 실행하기 어렵습니다.
- **저장**: `user://` 경로는 IndexedDB 에 저장되므로 격리된 iframe 에서는 유지되지 않습니다.
- **에셋 로딩**: `.wasm`, `.pck` 를 `fetch` 로 받으므로 위의 CORS 설명이 적용됩니다.

### Phaser 및 그 밖의 JavaScript 게임

- `phaser.min.js` 를 CDN 에서 불러오지 말고 폴더에 넣거나 번들에 포함합니다.
- Vite 로 번들한다면 `vite.config.js` 에 `base: './'` 를 지정해 결과물의 경로가 상대 경로가 되게 합니다. 빌드 결과(`dist/`)의 내용물을 `public/games/<slug>/` 에 복사합니다.
- `this.load.image('player', 'assets/player.png')` 처럼 에셋 경로를 상대 경로로 적습니다. `this.load.setBaseURL()` 에 절대 주소를 넣지 않습니다.
- Phaser 의 로더는 `XMLHttpRequest` 로 에셋을 받고, 번들러의 결과물은 보통 ES 모듈입니다. 둘 다 위의 CORS 설명이 적용됩니다.
- 점수 저장에 `localStorage` 를 쓴다면 `try/catch` 로 감쌉니다.

## 공개 전 점검 목록

- [ ] `public/games/<slug>/index.html` 이 자리 표시용 페이지가 아니라 실제 게임입니다.
- [ ] 모든 경로가 상대 경로이고 외부 요청이 없습니다. 개발자 도구의 네트워크 탭에서 다른 도메인으로 나가는 요청이 없는지 확인했습니다.
- [ ] 상세 페이지의 플레이어에서 "플레이 시작" 후 정상 동작하고 콘솔에 오류가 없습니다.
- [ ] 저장에 실패해도 게임이 멈추지 않습니다.
- [ ] 방향키와 스페이스를 눌러도 바깥 페이지가 스크롤되지 않습니다.
- [ ] "다시 시작"과 "전체 화면"이 동작합니다.
- [ ] `play.aspect` 가 게임 화면 비율과 같고, `play.controls` 에 조작법이 적혀 있습니다.
- [ ] 터치로 플레이할 수 있을 때만 `play.touch: true` 입니다.
- [ ] 표지와 스크린샷이 실제 게임 화면입니다.
- [ ] 게임 폴더에 공개하면 안 되는 파일이 없고, 100MB 가 넘는 파일이 없습니다.
- [ ] `draft: false` 로 바꿨고 `npm run check`, `npm run build` 가 통과합니다.

오류가 나거나 게임이 뜨지 않으면 [troubleshooting.md](troubleshooting.md#게임이-뜨지-않을-때)를 확인하십시오.
