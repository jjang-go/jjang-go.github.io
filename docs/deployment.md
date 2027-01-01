# 배포

이 사이트는 GitHub Pages 로 배포됩니다.

| 구분 | 값 |
| --- | --- |
| 저장소 | <https://github.com/jjang-go/jjang-go.github.io> |
| 사이트 주소 | <https://jjang-go.github.io/> |
| 사이트 종류 | GitHub Pages 사용자 사이트 (도메인 최상위에서 열립니다) |
| 배포 방법 | `main` 브랜치에 푸시하면 `.github/workflows/deploy.yml` 이 자동으로 배포합니다 |
| 직접 해야 하는 설정 | **Settings → Pages → Source** 를 **GitHub Actions** 로 바꾸는 것 한 가지입니다 |

## 목차

- [처음 한 번 하는 설정](#처음-한-번-하는-설정)
- [평소의 배포 흐름](#평소의-배포-흐름)
- [워크플로가 하는 일](#워크플로가-하는-일)
- [배포 확인하기](#배포-확인하기)
- [SITE_URL 과 BASE_PATH](#site_url-과-base_path)
- [커스텀 도메인 연결하기](#커스텀-도메인-연결하기)
- [다른 저장소 이름으로 배포하기 (하위 경로)](#다른-저장소-이름으로-배포하기-하위-경로)
- [Vercel · Netlify · Cloudflare Pages 로 옮기기](#vercel--netlify--cloudflare-pages-로-옮기기)
- [게임 에셋용 헤더](#게임-에셋용-헤더)

## 처음 한 번 하는 설정

1. **GitHub 에 저장소를 준비합니다.** `jjang-go` 계정에 `jjang-go.github.io` 라는 이름의 공개(public) 저장소가 있어야 합니다. 아직 없다면 GitHub 에서 새로 만듭니다. 이때 README, `.gitignore`, 라이선스 파일을 자동으로 추가하는 옵션은 모두 끄고 빈 저장소로 만듭니다. 파일이 미리 들어 있으면 아래의 첫 푸시가 거부됩니다.

2. **사이트 파일을 커밋하고 푸시합니다.** 이 폴더에서 다음 명령을 차례로 실행합니다.

   ```bash
   git status                                   # 올라갈 파일 목록을 확인합니다
   git add -A
   git commit -m "AI 쇼케이스 사이트 추가"
   git remote add origin https://github.com/jjang-go/jjang-go.github.io.git
   git push -u origin main
   ```

   - `git add -A` 는 목록에 보이는 파일을 모두 올립니다. 그 전에 `git status` 의 목록에 `dist/`, `node_modules/` 가 없는지, `.env` 처럼 공개하면 안 되는 파일이나 폴더가 없는지 확인합니다. `dist/`, `node_modules/`, `.astro/`, `.env` 는 `.gitignore` 에 들어 있어서 목록에 나오지 않는 것이 정상입니다. 올리면 안 되는 것이 보이면 `.gitignore` 에 추가한 뒤 진행합니다.
   - `.github/workflows/deploy.yml` 과 `package-lock.json` 이 반드시 함께 커밋되어야 합니다. 워크플로 파일이 없으면 배포가 시작되지 않고, 워크플로가 의존성을 설치할 때 쓰는 `npm ci` 는 `package-lock.json` 이 없으면 실패합니다.
   - 이미 커밋했다면 `git add` 와 `git commit` 을, 원격 저장소를 이미 연결했다면 `git remote add` 를 건너뜁니다. 연결 여부는 `git remote -v` 로 확인합니다.

3. **Pages 의 배포 방식을 바꿉니다.** GitHub 에서 저장소를 열고 **Settings → Pages → Build and deployment → Source** 를 **GitHub Actions** 로 선택합니다. 기본값인 "Deploy from a branch"로 두면 이 저장소의 워크플로가 배포하지 못합니다.

4. **워크플로를 실행합니다.** 2번의 푸시로 시작된 첫 실행은 3번 설정보다 먼저 돌았으므로 실패했을 수 있습니다. **Actions** 탭에서 *Deploy to GitHub Pages* 를 열고 **Run workflow** 를 누르거나, 실패한 실행에서 **Re-run all jobs** 를 누릅니다. 첫 실행이 이미 성공했다면 이 단계는 건너뜁니다.

5. **사이트를 확인합니다.** 실행이 끝나면 <https://jjang-go.github.io/> 가 열립니다.

참고할 점은 다음과 같습니다.

- 저장소 이름이 `<사용자명>.github.io` 형식이면 GitHub 는 이 저장소를 사용자 사이트로 취급하고 `https://<사용자명>.github.io/` 최상위에 배포합니다. 그래서 이 사이트에는 하위 경로(`BASE_PATH`)가 없습니다.
- GitHub 무료 요금제에서는 공개(public) 저장소여야 GitHub Pages 를 쓸 수 있습니다.

## 평소의 배포 흐름

```bash
npm run check     # 타입과 머리말 검사
npm run build     # 실제 배포와 같은 빌드

git add <바꾼 파일>
git commit -m "<무엇을 바꿨는지>"
git push origin main
```

`main` 에 푸시하면 몇 분 안에 사이트에 반영됩니다. 푸시 전에 `npm run check` 와 `npm run build` 를 로컬에서 먼저 실행하면, 워크플로가 같은 이유로 실패하는 일을 미리 막을 수 있습니다.

`main` 이 아닌 브랜치에 푸시하면 배포되지 않습니다. 코드를 바꾸지 않고 다시 배포하려면 **Actions** 탭에서 *Deploy to GitHub Pages* → **Run workflow** 를 누릅니다.

## 워크플로가 하는 일

`.github/workflows/deploy.yml` 은 `main` 브랜치에 푸시될 때와 **Actions** 탭에서 직접 실행할 때 동작합니다. 작업은 `build` 와 `deploy` 두 개입니다.

**build**

| 순서 | 단계 | 내용 |
| --- | --- | --- |
| 1 | Checkout | 저장소를 내려받습니다. |
| 2 | Setup Node | Node.js 24 를 설치하고 npm 캐시를 사용합니다. |
| 3 | Configure Pages | 저장소의 Pages 설정에서 사이트 주소(`origin`)와 하위 경로(`base_path`)를 알아냅니다. |
| 4 | Install dependencies | `npm ci` 를 실행합니다. |
| 5 | Type check | `npm run check` 를 실행합니다. 타입 오류나 머리말 오류가 있으면 여기서 멈춥니다. |
| 6 | Build | `SITE_URL` 과 `BASE_PATH` 를 넣어 `npm run build` 를 실행합니다. |
| 7 | Upload Pages artifact | `dist/` 폴더를 배포용 묶음으로 올립니다. |

**deploy**

`build` 가 성공하면 올려 둔 묶음을 GitHub Pages(`github-pages` 환경)에 배포합니다.

- 검사나 빌드가 실패하면 배포되지 않고, 사이트는 마지막으로 성공한 상태로 남습니다.
- 배포가 진행 중일 때 다시 푸시하면, 진행 중인 배포를 끝까지 마친 뒤 가장 최근의 푸시만 이어서 배포합니다.
- `draft: true` 인 글은 빌드에서 빠집니다. `public/` 아래의 파일은 모두 그대로 배포됩니다.

## 배포 확인하기

1. 저장소의 **Actions** 탭을 엽니다.
2. 목록 맨 위의 *Deploy to GitHub Pages* 실행이 초록색 체크 표시로 끝났는지 확인합니다.
3. 실행을 열면 `deploy` 작업에 배포된 주소가 표시됩니다.
4. 사이트를 열어 바꾼 내용을 확인합니다. 이전 화면이 보이면 브라우저에서 강력 새로 고침(`Ctrl+Shift+R`, macOS 는 `Cmd+Shift+R`)을 합니다.

GitHub CLI(`gh`)를 쓴다면 터미널에서도 확인할 수 있습니다.

```bash
gh run list --workflow deploy.yml --limit 5   # 최근 실행 목록
gh run watch                                  # 진행 중인 실행 지켜보기
gh run view --log-failed                      # 실패한 단계의 로그 보기
```

실패했다면 실행을 열어 빨간색으로 표시된 단계를 확인합니다.

| 실패한 단계 | 흔한 원인 | 해결 |
| --- | --- | --- |
| Configure Pages | Pages 의 Source 가 GitHub Actions 로 설정되지 않았습니다. | [처음 한 번 하는 설정](#처음-한-번-하는-설정)의 3번을 한 뒤 실행을 다시 돌립니다. |
| Install dependencies | `package-lock.json` 이 없거나 `package.json` 과 맞지 않습니다. | 로컬에서 `npm install` 을 실행하고 `package-lock.json` 을 커밋합니다. |
| Type check | 타입 오류나 머리말 오류입니다. | 로컬에서 `npm run check` 를 실행해 같은 오류를 확인합니다. |
| Build | 이미지 파일 누락 등입니다. | 로컬에서 `npm run build` 를 실행합니다. |

오류 메시지별 해결 방법은 [troubleshooting.md](troubleshooting.md)에 있습니다.

## SITE_URL 과 BASE_PATH

사이트 주소는 두 환경 변수로 정해집니다. `astro.config.mjs` 가 빌드할 때 이 값을 읽습니다.

| 환경 변수 | 설정하지 않았을 때 | 이 사이트의 값 | 설명 |
| --- | --- | --- | --- |
| `SITE_URL` | `http://localhost:4321` | `https://jjang-go.github.io` | 사이트의 주소(도메인까지)입니다. 대표 주소(canonical), 공유 미리 보기, `sitemap-index.xml`, `robots.txt` 에 쓰입니다. |
| `BASE_PATH` | `/` (최상위) | 비어 있음 | 사이트가 놓이는 하위 경로입니다. 모든 내부 링크와 에셋 주소 앞에 붙습니다. |

- **이 사이트에서는 두 변수를 직접 설정할 필요가 없습니다.** 워크플로의 Configure Pages 단계가 저장소 정보에서 값을 구해 Build 단계에 넘겨줍니다. 사용자 사이트이므로 `SITE_URL` 은 `https://jjang-go.github.io`, `BASE_PATH` 는 빈 값이 됩니다.
- `BASE_PATH` 는 앞뒤의 `/` 가 있든 없든 똑같이 처리됩니다. `/show-case`, `show-case`, `/show-case/` 는 모두 `/show-case/` 가 됩니다.
- 로컬에서 `npm run build` 만 실행하면 `SITE_URL` 이 `http://localhost:4321` 로 들어갑니다. 화면을 확인하는 데는 문제가 없지만, 이렇게 만든 `dist/` 를 그대로 배포하면 대표 주소와 사이트맵의 주소가 틀리게 됩니다.

**자동으로 구한 값 대신 다른 값을 쓰려면** 저장소의 **Settings → Secrets and variables → Actions → Variables** 탭에서 **New repository variable** 로 `SITE_URL` 이나 `BASE_PATH` 를 추가합니다. 저장소 변수가 있으면 워크플로가 자동으로 구한 값보다 그 값을 먼저 씁니다. (Secrets 가 아니라 Variables 탭입니다.)

## 커스텀 도메인 연결하기

`jjang-go.github.io` 대신 내 도메인으로 사이트를 열 수 있습니다.

1. 도메인을 구입한 곳의 DNS 설정에서 레코드를 추가합니다.

   | 쓰려는 주소 | 레코드 |
   | --- | --- |
   | 하위 도메인 (예: `showcase.example.com`) | `CNAME` 레코드로 `jjang-go.github.io` 를 가리킵니다. |
   | 최상위 도메인 (예: `example.com`) | GitHub Pages 문서에 안내된 IP 주소들을 `A` 레코드로 추가합니다. |

2. 저장소의 **Settings → Pages → Custom domain** 에 도메인을 입력하고 저장합니다.
3. DNS 확인이 끝나면 **Enforce HTTPS** 를 켭니다.
4. **Actions** 탭에서 *Deploy to GitHub Pages* 를 다시 실행합니다. 사이트 안의 대표 주소와 사이트맵 주소는 빌드할 때 정해지므로, 다시 빌드해야 새 도메인이 반영됩니다.

워크플로의 Configure Pages 단계는 Pages 에 설정된 커스텀 도메인을 사이트 주소로 알려 주므로, 보통은 `SITE_URL` 을 따로 지정하지 않아도 됩니다. 다시 배포한 뒤 사이트의 `robots.txt` 를 열어 `Sitemap:` 줄이 새 도메인으로 시작하는지 확인하고, 그렇지 않으면 저장소 변수 `SITE_URL` 에 `https://showcase.example.com` 처럼 새 주소를 직접 넣습니다.

GitHub Actions 로 배포하는 경우에는 저장소에 `CNAME` 파일을 둘 필요가 없습니다.

## 다른 저장소 이름으로 배포하기 (하위 경로)

이 코드를 `<사용자명>.github.io` 가 아닌 이름의 저장소에 올리면 프로젝트 사이트가 되어 하위 경로에 배포됩니다. 워크플로는 이 경우에도 값을 자동으로 구합니다.

| 저장소 | 배포 주소 | `SITE_URL` | `BASE_PATH` |
| --- | --- | --- | --- |
| `<사용자명>/<사용자명>.github.io` | `https://<사용자명>.github.io/` | `https://<사용자명>.github.io` | (없음) |
| `<사용자명>/<저장소명>` | `https://<사용자명>.github.io/<저장소명>/` | `https://<사용자명>.github.io` | `/<저장소명>` |

사이트의 모든 내부 링크와 게임 주소는 `BASE_PATH` 를 자동으로 앞에 붙이므로 코드를 고칠 필요는 없습니다. 하위 경로 빌드를 로컬에서 미리 확인하려면 다음처럼 실행합니다.

```bash
SITE_URL=https://<사용자명>.github.io BASE_PATH=/<저장소명> npm run build
SITE_URL=https://<사용자명>.github.io BASE_PATH=/<저장소명> npm run preview
```

미리보기 서버도 같은 환경 변수를 읽으므로 두 명령에 똑같이 붙여야 합니다. 사이트는 `http://localhost:4321/<저장소명>/` 에서 열립니다. 개발 서버가 켜져 있으면 미리보기 서버가 다른 포트로 뜨므로, 개발 서버를 먼저 끄거나 터미널에 출력된 주소를 씁니다. 변수를 빼고 `npm run preview` 만 실행하면 스타일이 빠지고 모든 링크가 404 가 됩니다.

## Vercel · Netlify · Cloudflare Pages 로 옮기기

정적 사이트이므로 어떤 정적 호스팅에도 올릴 수 있습니다. 호스팅의 프로젝트 설정에 다음 값을 넣습니다.

| 설정 | 값 |
| --- | --- |
| 빌드 명령 | `npm run build` |
| 출력 폴더 | `dist` |
| Node.js 버전 | 24 (22.23.4 이상이면 됩니다) |
| 환경 변수 `SITE_URL` | 실제 주소입니다. 예: `https://showcase.example.com` |
| 환경 변수 `BASE_PATH` | 도메인 최상위에 올린다면 설정하지 않습니다. |

옮길 때 확인할 것은 다음과 같습니다.

1. **`SITE_URL` 을 반드시 설정합니다.** 설정하지 않으면 대표 주소와 사이트맵이 `http://localhost:4321` 로 만들어집니다.
2. **게임 에셋용 헤더를 추가합니다.** 아래 [게임 에셋용 헤더](#게임-에셋용-헤더)를 따릅니다.
3. **빌드 전에 검사를 실행하게 합니다.** GitHub 워크플로는 빌드 전에 `npm run check` 를 실행합니다. 같은 보호를 유지하려면 빌드 명령을 `npm run check && npm run build` 로 지정합니다.
4. **GitHub Pages 배포를 끕니다.** 두 곳에 동시에 배포되지 않도록 `.github/workflows/deploy.yml` 을 지우거나, 저장소의 **Actions** 탭에서 *Deploy to GitHub Pages* 워크플로를 비활성화합니다.
5. **문서와 링크의 주소를 바꿉니다.** [README](../README.md)와 이 문서들에 적힌 `https://jjang-go.github.io/` 를 새 주소로 고칩니다.

## 게임 에셋용 헤더

게임은 격리된 iframe 에서 실행되기 때문에, `fetch`·`XMLHttpRequest`·ES 모듈로 자기 파일을 불러오는 게임(Unity, Godot, Phaser 등)은 서버가 `Access-Control-Allow-Origin` 헤더를 보내야 동작합니다. 자세한 배경은 [adding-games.md](adding-games.md#fetch-와-모듈-스크립트)에 있습니다.

| 환경 | 상태 |
| --- | --- |
| GitHub Pages | 기본으로 헤더를 보냅니다. 할 일이 없습니다. |
| 로컬 (`npm run dev`, `npm run preview`) | `astro.config.mjs` 의 `server.headers` 가 모든 응답에 `Access-Control-Allow-Origin: *` 를 붙입니다. 할 일이 없습니다. 이 설정은 로컬 서버에만 적용되며 배포 결과에는 영향이 없습니다. |
| Vercel, Netlify, Cloudflare Pages 등 | 직접 추가해야 합니다. |

일반 `<script src>` 와 이미지 태그만 쓰는 게임은 이 헤더가 필요 없습니다. 모든 코드와 에셋을 `index.html` 한 파일에 넣은 게임도 마찬가지입니다.

**Netlify, Cloudflare Pages** — `public/_headers` 파일을 만듭니다.

```text
/games/*
  Access-Control-Allow-Origin: *
```

**Vercel** — 저장소 최상위에 `vercel.json` 파일을 만듭니다.

```json
{
  "headers": [
    {
      "source": "/games/(.*)",
      "headers": [{ "key": "Access-Control-Allow-Origin", "value": "*" }]
    }
  ]
}
```
