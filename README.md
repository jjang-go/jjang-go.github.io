# AI 쇼케이스

AI와 함께 만든 것들을 한곳에 모아 보여 주는 정적 웹사이트입니다.

- 사이트 주소: <https://jjang-go.github.io/>
- 저장소: <https://github.com/jjang-go/jjang-go.github.io>

이 사이트는 다음과 같이 구성되어 있습니다.

- **게임**은 상세 페이지에서 "플레이 시작"을 누르면 그 자리에서 바로 플레이할 수 있습니다.
- **게임이 아닌 프로젝트**는 GitHub 주소, 캡처본, 설치·사용법을 함께 소개합니다.
- 프로젝트는 게임, 웹 앱, AI 에이전트, 자동화, CLI·개발 도구, 데이터·ML, 크리에이티브, 인프라·클라우드, 기타 **카테고리**로 나뉩니다. 카테고리는 파일 한 곳만 고쳐서 추가할 수 있습니다.

[Astro](https://astro.build)로 만든 정적 사이트이므로 서버가 필요 없습니다. `main` 브랜치에 푸시하면 GitHub Pages 로 자동 배포됩니다.

## 목차

- [빠른 시작](#빠른-시작)
- [폴더 구조](#폴더-구조)
- [하려는 일별 문서 안내](#하려는-일별-문서-안내)
- [글 하나를 올리는 흐름](#글-하나를-올리는-흐름)
- [배포 요약](#배포-요약)

## 빠른 시작

Node.js 22.23.4 이상이 필요합니다. 배포 워크플로는 Node.js 24 를 사용하므로 로컬에서도 24 를 권장합니다.

```bash
npm install

npm run dev      # 개발 서버 (http://localhost:4321)
npm run build    # 배포용 빌드 → dist/
npm run preview  # 빌드 결과를 로컬에서 확인
npm run check    # 타입과 콘텐츠 검사
npm run new -- --help   # 새 글 뼈대 만들기 사용법
```

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버를 띄웁니다. 파일을 고치면 바로 반영되고, `draft: true` 인 글도 보입니다. |
| `npm run build` | `dist/` 에 정적 사이트를 만듭니다. `draft: true` 인 글은 빠집니다. |
| `npm run preview` | 빌드한 `dist/` 를 로컬에서 띄웁니다. 주소는 터미널에 출력됩니다. 개발 서버가 켜져 있으면 4321 이 아닌 다른 포트로 뜨므로, 개발 서버를 먼저 끄거나 출력된 주소를 엽니다. |
| `npm run check` | TypeScript 와 콘텐츠 머리말(frontmatter)을 검사합니다. |
| `npm run new -- <slug> --category <id> [--title "제목"] [--game]` | 새 프로젝트의 폴더와 `index.md` 뼈대를 만듭니다. |

## 폴더 구조

```text
├── src/
│   ├── content/projects/<slug>/   프로젝트 한 개 = 폴더 한 개
│   │   ├── index.md               머리말 + 본문(소개, 설치, 사용법)
│   │   ├── cover.svg              표지 이미지 (png, jpg 등도 가능)
│   │   └── screenshot-1.png       스크린샷 (선택)
│   ├── data/categories.ts         카테고리 목록
│   ├── content.config.ts          머리말 스키마
│   ├── pages/                     홈, 카테고리, 상세, 소개, 404
│   ├── components/ · layouts/     화면 구성 요소
│   ├── scripts/                   게임 플레이어, 필터, 확대 보기
│   └── styles/                    디자인 토큰과 전역 스타일
├── public/
│   └── games/<slug>/index.html    플레이 가능한 게임 빌드
├── scripts/new-project.mjs        새 프로젝트 생성 스크립트 (npm run new)
├── docs/                          문서 모음 (아래 표 참고)
├── astro.config.mjs               사이트 주소(SITE_URL, BASE_PATH) 설정
└── .github/workflows/deploy.yml   GitHub Pages 배포 워크플로
```

이 사이트에는 샘플 콘텐츠가 들어 있지 않습니다. `src/content/projects/` 와 `public/games/` 에는 실제로 공개하는 프로젝트만 두며, 프로젝트는 하나씩 직접 추가합니다. 글이 하나도 없어도 빌드는 통과하고, 홈 화면에는 "아직 등록된 프로젝트가 없습니다."라는 안내가 표시됩니다.

참고할 예시가 필요하면 `npm run new` 로 뼈대를 만들어 봅니다. 게임이 아닌 글의 전체 예시는 [docs/writing-guide.md](docs/writing-guide.md#전체-예시)에, 게임의 코드 예시는 [docs/adding-games.md](docs/adding-games.md)에 문서 안에 그대로 실려 있습니다.

## 하려는 일별 문서 안내

| 하려는 일 | 문서 |
| --- | --- |
| 문서 전체 목록과 읽는 순서를 확인합니다. | [docs/README.md](docs/README.md) |
| 게임이 아닌 프로젝트 글을 처음부터 끝까지 작성합니다. | [docs/writing-guide.md](docs/writing-guide.md) |
| 플레이할 수 있는 게임을 올립니다. | [docs/adding-games.md](docs/adding-games.md) |
| 머리말 항목의 형식, 기본값, 검증 규칙을 찾아봅니다. | [docs/frontmatter-reference.md](docs/frontmatter-reference.md) |
| 카테고리를 추가하거나 이름을 바꾸거나 지웁니다. | [docs/categories.md](docs/categories.md) |
| 배포 설정을 하거나 도메인·호스팅을 바꿉니다. | [docs/deployment.md](docs/deployment.md) |
| 빌드 오류가 났거나 게임이 뜨지 않습니다. | [docs/troubleshooting.md](docs/troubleshooting.md) |

## 글 하나를 올리는 흐름

자세한 설명은 [docs/writing-guide.md](docs/writing-guide.md)에 있습니다. 전체 흐름은 다음과 같습니다.

```bash
# 1. 뼈대를 만듭니다.
npm run new -- my-cool-app --category web-app --title "나의 멋진 앱"

# 2. src/content/projects/my-cool-app/index.md 를 채우고, 표지와 스크린샷을 같은 폴더에 넣습니다.

# 3. 로컬에서 확인합니다. (http://localhost:4321/projects/my-cool-app/)
npm run dev

# 4. index.md 의 draft: true 를 draft: false 로 바꾼 뒤 검사합니다.
npm run check
npm run build

# 5. 커밋하고 main 에 푸시하면 배포됩니다.
git add src/content/projects/my-cool-app
git commit -m "나의 멋진 앱 추가"
git push origin main
```

게임은 `--game` 옵션을 붙여 만들고 게임 파일을 `public/games/<slug>/` 에 넣습니다. 이 절차는 [docs/adding-games.md](docs/adding-games.md)에 있습니다.

## 배포 요약

이 저장소는 GitHub Pages 사용자 사이트(`jjang-go/jjang-go.github.io`)로 배포되며, 사이트는 도메인 최상위인 <https://jjang-go.github.io/> 에서 열립니다.

- `.github/workflows/deploy.yml` 이 `main` 브랜치에 푸시될 때마다 검사(`npm run check`), 빌드(`npm run build`), 배포를 차례로 실행합니다.
- 직접 해야 하는 설정은 한 번뿐입니다. 저장소의 **Settings → Pages → Build and deployment → Source** 를 **GitHub Actions** 로 바꿉니다.
- 사이트 주소는 환경 변수 `SITE_URL` 과 `BASE_PATH` 로 정해지며, 워크플로가 저장소 정보에서 자동으로 구합니다. 사용자 사이트이므로 `SITE_URL` 은 `https://jjang-go.github.io` 이고 `BASE_PATH` 는 비어 있습니다.
- 배포 결과는 저장소의 **Actions** 탭에서 *Deploy to GitHub Pages* 실행 기록으로 확인합니다.

처음 설정하는 방법, 커스텀 도메인 연결, Vercel·Netlify·Cloudflare Pages 로 옮기는 방법은 [docs/deployment.md](docs/deployment.md)에 있습니다.
