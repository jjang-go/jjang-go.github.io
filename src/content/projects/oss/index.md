---
title: oss
summary: 개발이 진행 중인 Object Storage 관리 도구입니다. AWS S3와 S3 호환 스토리지, Azure Blob, GCS, OCI, IBM COS를 하나의 Go 패키지 위에서 CLI, TUI, 웹 UI, 데스크톱 앱, WebDAV 마운트로 다룹니다.
category: infra
tags:
  - Object Storage
  - 멀티 클라우드
  - Go
  - CLI
  - TUI
  - 마이그레이션
date: 2027-01-01
featured: false
draft: false
cover: ./cover.png
screenshots:
  - src: ./screenshot-1.png
    caption: 저장소 main 브랜치의 웹 UI를 이 글을 쓴 컴퓨터의 127.0.0.1에서 잠시 띄우고 한국어로 바꾼 대시보드 화면입니다. 프로파일 두 개는 자격 증명이 필요 없는 인메모리(memory) 드라이버이고, 최근 작업의 한 줄은 캡처하면서 드라이 런으로 실행한 마이그레이션입니다. 프로파일 이름과 데이터는 모두 캡처용으로 만든 데모입니다.
  - src: ./screenshot-2.png
    caption: 같은 웹 UI의 탐색기에서 데모 객체 reports/2026-q4.csv를 고르고 메타데이터 탭을 연 화면입니다. Content-Type과 Cache-Control 같은 시스템 메타데이터와 사용자 메타데이터를 나누어 편집합니다. 객체와 메타데이터 값은 캡처용으로 넣은 데모 데이터입니다.
  - src: ./screenshot-3.png
    caption: 탐색기의 마이그레이션 버튼으로 연 대화 상자입니다. 원본 프리픽스, 대상 프로파일, 전략(auto, server-side, url-pull, managed, stream), 메타데이터 모드, 포함 필터를 고르며 드라이 런이 기본으로 켜져 있습니다. 두 프로파일은 모두 인메모리 데모 저장소입니다.
  - src: ./screenshot-4.png
    caption: oss tui 명령을 가상 터미널(120x34)에서 실제로 실행하고, 캡처한 터미널 화면의 글자와 색을 칸 단위로 다시 그린 그림입니다. reports/ 프리픽스로 들어가 i 키로 2026-q4.csv의 상세 정보를 조회한 상태이며, 객체는 캡처용으로 넣은 데모 데이터입니다.
github: https://github.com/jjang-go/oss
aiTools:
  - Claude Code
  - Antigravity(agy)
---

> **개발 진행 중인 프로젝트입니다.** 제작자에 따르면 oss는 아직 개발이 이어지고 있습니다. 2027년 1월 1일 `main` 브랜치의 README와 [로드맵](https://github.com/jjang-go/oss/blob/main/docs/ROADMAP.md)을 기준으로 Phase 1부터 18까지가 구현되어 있고, Phase 19(OpenStack Swift 드라이버)는 계획 단계입니다.

## 소개

oss는 여러 클라우드의 Object Storage를 한 가지 방식으로 다루기 위한 Go 모노레포입니다. 클라우드마다 CLI와 콘솔, 인증 방식, 메타데이터 규칙이 달라서 버킷을 옮기거나 동기화할 때마다 도구를 바꿔야 하는 문제를, 공용 패키지 하나와 그 위의 얇은 인터페이스 여러 개로 풉니다.

중심은 `pkg/ossfs` 패키지입니다. 저장소 문서에 따르면 이 패키지는 CLI, 웹, GUI, 로거 의존성 없이 Go 표준 라이브러리만 쓰며, `Store` 인터페이스와 드라이버 레지스트리, 선택 기능(서버사이드 복사, 일괄 삭제, 사전 서명 URL), 로깅·재시도·진행률 미들웨어를 제공합니다. 다른 Go 프로젝트에서 이 패키지만 가져다 쓸 수도 있습니다.

그 위에 다섯 가지 인터페이스가 올라갑니다.

| 인터페이스 | 위치 | 설명 |
| --- | --- | --- |
| CLI | `cmd/oss` | Cobra와 Viper로 만든 `oss` 명령입니다 |
| TUI | `internal/tui` | `oss tui`로 여는 Bubbletea 탐색기입니다 |
| 웹 UI | `cmd/oss-server`, `web/` | Echo v5 REST·SSE 서버와 React 프론트엔드입니다 |
| 데스크톱 앱 | `desktop/` | Wails로 웹 UI와 같은 프론트엔드를 재사용합니다 |
| 마운트 | `cmd/oss-mount` | WebDAV 브리지로 OS 파일 탐색기에 연결합니다 |

로드맵은 각 인터페이스가 기능을 따로 구현하지 않고 `pkg/ossfs`와 공용 서비스 계층(`internal/app`)을 부르는 얇은 어댑터여야 한다는 원칙을 적어 두고 있습니다. 모듈별 책임은 [ARCHITECTURE.md](https://github.com/jjang-go/oss/blob/main/ARCHITECTURE.md)에 정리되어 있습니다.

## 주요 기능

아래 기능은 저장소의 문서와 소스 코드에 따른 설명입니다. 이 글을 쓰면서 직접 실행한 범위는 "알아 둘 점"에 적었고, 실제 클라우드 계정에는 한 번도 연결하지 않았습니다.

### 지원하는 스토리지

| 드라이버 이름 | 대상 | 기반 SDK |
| --- | --- | --- |
| `s3`, `s3-compat` | AWS S3와 S3 호환 스토리지(README는 MinIO, Cloudflare R2, Garage, RustFS를 예로 듭니다) | AWS SDK for Go v2 |
| `azblob` | Microsoft Azure Blob Storage | Azure SDK for Go |
| `gcs` | Google Cloud Storage | Google Cloud Go SDK |
| `oci` | Oracle Cloud Object Storage | `oci-go-sdk/v65` |
| `ibmcos` | IBM Cloud Object Storage | `ibm-cos-sdk-go-v2` |
| `memory` | 테스트와 로컬 시뮬레이션용 인메모리 저장소 | 없음 |

OpenStack Swift 드라이버는 로드맵에 Phase 19 "계획"으로만 올라 있고 코드에는 없습니다.

### 동기화, 델타 업로드, 이어받기

- **바뀐 파일만 전송**: `oss sync`의 기본 비교 전략 `auto`는 크기, SHA-256, MD5/ETag, 멀티파트 ETag, 크기와 수정 시각 순으로 비교합니다. `--strategy`로 `etag`나 `size-mtime`만 쓰게 할 수 있습니다.
- **공용 필터**: `--include-prefix`, `--exclude-prefix`, `--include-suffix`, `--exclude-suffix`, `--include`, `--exclude`, `--key`, `--keys-file`을 `oss sync`와 `oss migrate`가 함께 씁니다. 저장소 문서에 따르면 `--delete`를 줘도 필터 범위 밖의 파일과 객체는 지우지 않습니다.
- **델타 업로드**: `oss cp --delta`와 `oss sync --delta`는 바뀐 블록이나 파트만 올리고 나머지는 서버 안에서 재사용합니다. `--chunking cdc`를 주면 FastCDC 가변 청크로 나누어, 파일 앞부분에 내용이 끼어들어 오프셋이 밀려도 재사용할 수 있게 합니다. 조건이 맞지 않으면 일반 전체 업로드로 돌아갑니다.
- **이어받기와 이어올리기**: `--resume`을 주면 다운로드는 `.oss.part` 파일과 Range 요청으로, 업로드는 체크포인트와 이미 올라간 파트 목록으로 이어 갑니다. 끝나지 않은 멀티파트 세션은 `oss multipart list`와 `oss multipart clean`으로 조회하고 정리합니다.

### 메타데이터

메타데이터를 세 층으로 나눕니다. HTTP 시스템 헤더(Content-Type, Cache-Control 등), 읽기 전용 운영 메타데이터(버전 ID, 암호화, 스토리지 클래스), 사용자 지정 메타데이터입니다. `oss meta get`으로 세 층을 나누어 보고, `oss meta set`으로 본문을 다시 올리지 않고 고칩니다. 클라우드 사이를 옮길 때는 `oss migrate --metadata-mode best-effort|strict|skip`으로 크기 한도를 넘는 메타데이터를 어떻게 다룰지 정합니다.

### 마이그레이션 전략 순서

`oss migrate`는 데이터를 로컬로 거치지 않는 방법부터 차례로 고릅니다.

1. 같은 클라우드 안이면 서버사이드 복사를 씁니다.
2. 대상 스토리지가 원본 URL에서 직접 끌어오는 URL Pull을 씁니다.
3. 클라우드가 제공하는 매니지드 전송 서비스에 맡깁니다. 목적지가 끌어오는 방식을 먼저, 출발지가 밀어 주는 방식을 그다음으로 고릅니다. 로드맵에 따르면 GCP Storage Transfer Service, AWS DataSync, Cloudflare R2 Super Slurper, Azure Storage Mover 어댑터가 있습니다.
4. 마지막으로 디스크를 쓰지 않는 스트리밍 워커가 병렬 Range 멀티파트로 옮깁니다.

`--strategy auto|server-side|url-pull|managed|stream`으로 전략을 고정할 수 있고, `--dry-run`으로 계획만 볼 수 있습니다.

### 인증과 비밀값

- 설정 파일에 평문 `secret_key`나 `session_token`을 적으면 기본적으로 불러오기를 거부합니다. `OSS_ALLOW_PLAINTEXT_SECRETS=1`을 줬을 때만 허용합니다.
- `s3`, `azblob`, `gcs`, `oci`, `ibmcos` 프로파일은 따로 참조를 적지 않으면 각 클라우드의 네이티브 자격 증명 체인(`auth_mode: native`)을 씁니다.
- S3 호환 스토리지의 비밀키는 환경 변수 참조(`secret_key_env` 등)나 OS 키체인 참조(`secret_ref: keyring://oss/<프로파일>`)로 넘깁니다. 키체인 저장과 삭제는 `oss auth set-secret`, `oss auth delete-secret`이 맡습니다.
- `oss-server`는 시작할 때 Bearer 토큰을 만들어 `/api/health`를 뺀 모든 API에 요구합니다. 캡처용 서버를 띄웠을 때 토큰 없는 `/api/profiles` 요청이 401로 거부되는 것을 확인했습니다.

### 언어

기본 표시 언어는 영어이고 한국어를 함께 제공합니다. CLI는 `--lang ko`, 환경 변수 `OSS_LANG`, 설정 파일의 `language`로, TUI는 실행 중 `L` 키로, 웹 UI는 사이드바 아래의 언어 버튼으로 바꿉니다. 오류와 로그는 영어로 통일되어 있습니다.

## 요구 사항

- Go 1.27.5 이상이 필요합니다.
- 웹 UI를 빌드하려면 Node.js와 npm이 필요합니다. README에 버전은 적혀 있지 않으며, 이 글에서는 Node.js 24.20.0으로 빌드했습니다.
- 데스크톱 앱을 빌드하려면 `wails` CLI가 필요합니다.
- 통합 테스트(`make test-integration`)는 Docker로 MinIO, RustFS, Azurite, fake-gcs-server를 띄웁니다.
- 실제 스토리지에 연결하려면 각 클라우드의 접속 정보가 필요합니다. 네이티브 인증을 쓰는 경우 `aws sso login`, `az login`, `gcloud auth application-default login`처럼 해당 클라우드의 로그인이 먼저 되어 있어야 합니다.

## 설치

2027년 1월 1일에 GitHub API로 확인했을 때 이 저장소에는 게시된 릴리스와 태그가 없습니다. 내려받을 수 있는 바이너리가 없으므로 소스를 받아 직접 빌드합니다.

```bash
git clone https://github.com/jjang-go/oss.git
cd oss
make build            # bin/oss
make build-server     # bin/oss-server (웹 UI용 서버)
make build-mount      # bin/oss-mount (WebDAV 마운트)
```

웹 UI는 프론트엔드를 따로 빌드한 뒤 서버에 그 폴더를 알려 줍니다.

```bash
cd web && npm install && npm run build && cd ..
./bin/oss-server --web-dir web/dist
```

데스크톱 앱은 `cd desktop && wails build -tags wails`로 빌드한다고 README에 적혀 있습니다. 이 글에서는 데스크톱 앱과 `oss-mount`를 빌드하거나 실행하지 않았습니다.

## 사용법

### 설정 파일

설정은 `--config`로 준 경로, 환경 변수 `OSS_CONFIG`, 현재 폴더의 `oss.yaml`, `~/.config/oss/config.yaml` 순으로 찾습니다. 아래는 README의 예시를 줄인 것이며 꺾쇠 안의 값은 자리 표시입니다.

```yaml
default_profile: aws-prod
profiles:
  aws-prod:
    driver: s3
    bucket: <버킷 이름>
    region: ap-northeast-2
    auth_mode: native
    aws_profile: <AWS 프로파일 이름>
  r2-prod:
    driver: s3-compat
    bucket: <버킷 이름>
    endpoint: https://<account-id>.r2.cloudflarestorage.com
    auth_mode: keyring
    access_key: <ACCESS_KEY>
    secret_ref: keyring://oss/r2-prod
```

### 주요 명령

`oss --help`가 보여 주는 서브커맨드는 다음과 같습니다. 이 목록은 빌드한 바이너리의 실제 출력에서 옮겼으며, 셸 자동 완성용 `completion`과 `help`는 뺐습니다.

| 명령 | 하는 일 |
| --- | --- |
| `oss profile list`, `oss profile show <이름>` | 설정된 프로파일을 보여 줍니다. 비밀키는 가려서 출력합니다 |
| `oss auth check`, `set-secret`, `delete-secret` | 인증 설정을 점검하고 OS 키체인의 비밀값을 관리합니다 |
| `oss ls [프리픽스]` | 객체와 가상 디렉터리를 나열합니다. `--recursive`를 쓸 수 있습니다 |
| `oss stat <키>`, `oss meta get\|set <키>` | 객체 정보와 체크섬, 세 층의 메타데이터를 보고 고칩니다 |
| `oss cp <원본> <대상>` | 로컬과 원격 사이, 또는 원격 안에서 파일 하나를 복사합니다. 원격은 `remote:<키>`나 `oss://<키>`로 적습니다 |
| `oss sync <원본> <대상>` | 로컬 폴더와 원격 프리픽스 사이에서 바뀐 파일만 옮깁니다 |
| `oss rm <키...>`, `oss rm --prefix <프리픽스>` | 객체를 지우거나 프리픽스 아래를 한꺼번에 지웁니다 |
| `oss multipart list\|clean` | 끝나지 않은 멀티파트 업로드를 조회하고 정리합니다 |
| `oss migrate <프로파일>:<프리픽스> <프로파일>:<프리픽스>` | 프로파일 사이에서 객체를 옮깁니다 |
| `oss tui [프리픽스]` | 터미널 탐색기를 엽니다 |

모든 명령에 `--config`, `--profile`, `--lang`, `--json`, `--verbose`(`-v`)를 줄 수 있습니다.

```bash
./bin/oss sync ./local-dir remote:backup --dry-run
./bin/oss cp ./big.iso remote:backups/big.iso --resume
./bin/oss migrate aws-prod:src/ r2-prod:dst/ --dry-run
```

### TUI

```bash
./bin/oss tui
```

왼쪽에 목록, 오른쪽에 상세 정보가 나옵니다. `j`/`k`로 이동하고 `enter`로 프리픽스에 들어가며 `backspace`로 위로 올라갑니다. `i`는 상세 정보 조회, `/`는 필터, `p`는 프로파일 전환, `r`은 새로 고침, `d`는 확인을 거치는 삭제, `L`은 언어 전환, `q`는 종료입니다. 네 번째 스크린샷이 이 화면입니다.

### 웹 UI

`oss-server`는 기본으로 `127.0.0.1:8080`에서 듣고, 시작할 때 만든 API 토큰을 표준 오류로 출력합니다. 저장소 코드에 따르면 브라우저에서 처음 열 때 이 토큰을 연결 창에 붙여 넣습니다. 플래그는 `--addr`, `--config`, `--token`, `--no-auth`, `--web-dir`, `--verbose`가 있습니다. `--no-auth`는 토큰 검사를 끄는 플래그이고, 도움말이 공개 인터페이스에서는 안전하지 않다고 경고합니다.

화면은 대시보드, 탐색기, 작업 센터로 나뉩니다. 탐색기에서는 객체 미리 보기와 상세 정보, 메타데이터 편집, 업로드, 여러 객체의 복사와 삭제, 미완료 멀티파트 정리, 마이그레이션 시작을 할 수 있습니다.

### 마운트

```bash
./bin/oss-mount --profile aws-prod --addr 127.0.0.1:9090 --cache-mode writes
```

저장소 문서에 따르면 커널 확장 없이 WebDAV 주소를 열어 주므로, macOS Finder의 서버 연결이나 Linux의 `gio mount`, Windows의 `net use`로 붙입니다. `--cache-mode`는 `writes`, `read-only`, `full` 가운데 하나이고 `--read-only` 플래그도 있습니다.

## 만든 과정

제작자에 따르면 개발 하네스는 Claude Code로 먼저 구성했고, agy가 그 하네스를 그대로 지키도록 별도의 하네스를 만든 다음, 프로젝트 자체는 agy로 개발했습니다.

저장소에서 볼 수 있는 하네스 파일은 [`CLAUDE.md`](https://github.com/jjang-go/oss/blob/main/CLAUDE.md), [`.claude/rules/`](https://github.com/jjang-go/oss/tree/main/.claude/rules)의 규칙 여섯 개(아키텍처 문서, 브랜치 전략, 커밋 메시지, PR·이슈, README, 비밀값 검사), `.claude/settings.json`, [`.githooks/`](https://github.com/jjang-go/oss/tree/main/.githooks)의 `pre-commit`과 `commit-msg` 훅, [`.gitmessage`](https://github.com/jjang-go/oss/blob/main/.gitmessage)입니다. 첫 커밋의 제목도 "저장소 초기 하네스 및 템플릿 구성"입니다. agy 쪽 하네스에 해당하는 파일은 2027년 1월 1일 `main` 브랜치와 커밋 22개의 파일 목록에서 찾지 못했습니다.

## 알아 둘 점

- **개발 중이라 바뀔 수 있습니다.** 명령과 플래그, 설정 형식, API가 앞으로 달라질 수 있습니다. 게시된 릴리스가 없으므로 버전을 고정하려면 커밋을 기준으로 삼아야 합니다. 이 글은 2027년 1월 1일의 `main` 브랜치(커밋 `6667a9c`)를 기준으로 썼습니다.
- **저장소에 LICENSE 파일이 없습니다.**
- **서드파티 고지가 있습니다.** `CLAUDE.md`에 MIT 라이선스로 공개된 코딩 지침이 들어 있고, 그 고지가 [THIRD_PARTY_NOTICES.md](https://github.com/jjang-go/oss/blob/main/THIRD_PARTY_NOTICES.md)에 있습니다.
- **실제 클라우드에서의 검증은 사용자 몫으로 남아 있습니다.** [Phase 16 명세](https://github.com/jjang-go/oss/blob/main/docs/specs/phase16-cloud-e2e.md)는 MinIO, RustFS, Azurite, `fake-gcs-server` 에뮬레이터 통합 테스트는 통과했지만 실제 AWS, Azure, GCP API와의 차이는 사용자가 자기 계정으로 확인해야 한다고 적고, 그 절차를 [실 클라우드 계정 E2E 검증 체크리스트](https://github.com/jjang-go/oss/blob/main/docs/guides/cloud-e2e-checklist.md)로 제공합니다. OCI와 IBM COS 명세는 실제 계정으로 하는 통합 실행을 범위에서 제외했다고 밝힙니다. 실제 계정으로 검증한 결과를 적은 문서는 저장소에서 찾지 못했습니다.
- **이 글에서 직접 실행한 범위는 좁습니다.** `main`을 Go 1.27.5로 빌드해 `oss --help`와 각 서브커맨드의 도움말, 인메모리 프로파일에 대한 `oss profile list`와 `oss ls`를 실행했고, 웹 프론트엔드를 빌드했습니다. 아래의 캡처용 실행 파일로는 `ls`, `stat`, `meta get`, `migrate --dry-run`, `tui`와 웹 서버를 인메모리 데모 저장소에 대해 실행했습니다. 클라우드 계정, OS 키체인, `oss auth check`, `oss-mount`, 데스크톱 앱, Docker 통합 테스트는 실행하지 않았습니다.
- **스크린샷은 캡처용 진입점으로 찍었습니다.** `memory` 드라이버는 설정 파일에서 고를 수 있지만 명령이나 요청마다 빈 저장소를 새로 만들기 때문에, 저장소의 바이너리를 그대로 쓰면 목록이 항상 비어 있습니다. 그래서 저장소의 명령 패키지(`cmd/oss/cmd`)와 서버·서비스 패키지(`internal/server`, `internal/app`)를 고치지 않고 그대로 부르되, 저장소가 테스트용으로 열어 둔 주입 지점(`StoreOpener`)에 데모 객체 열 개를 미리 넣은 인메모리 저장소를 연결하는 작은 실행 파일을 따로 만들어 썼습니다. 화면과 동작은 저장소의 코드이고, 프로파일 이름과 객체, 메타데이터 값은 모두 지어낸 데모입니다.
