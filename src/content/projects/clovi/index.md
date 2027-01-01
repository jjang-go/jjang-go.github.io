---
title: clovi
summary: 회사에서 Claude Code를 쓸 때 필요한 정책 강제, 전사 지침, 명령 감사, 사용량 텔레메트리를 한 저장소에 묶은 하네스입니다. 관리형 정책을 배포하는 설치 CLI와 로컬 Grafana 대시보드 데모가 들어 있습니다.
category: cli-tool
tags:
  - Claude Code
  - 거버넌스
  - OpenTelemetry
  - Grafana
  - Node.js
date: 2026-12-27
featured: false
draft: false
cover: ./cover.png
screenshots:
  - src: ./screenshot-1.png
    caption: Loki에 쌓인 Claude Code 이벤트 로그와, 수집된 claude_code 메트릭을 원본 그대로 보여 주는 표입니다. 표의 host_name 열에 호스트 이름이 라벨로 붙어 있습니다.
  - src: ./screenshot-2.png
    caption: 명령 감사 패널입니다. 실패 기록(error), 응답의 길이와 해시만 남긴 기록(response), 실행 전 기록(pre)이 최신순으로 보이고, 아래에는 접어 둔 비용 거버넌스, 효율·품질, 채택·사용 섹션이 있습니다.
  - src: ./screenshot-3.png
    caption: 감사·보안 섹션의 최근 사용자 프롬프트와 파일 변경 이력입니다. 프롬프트에 들어 있던 AWS 키는 ***AWS_KEY***로 가려지고 sensitive=aws_key 표시가 남습니다.
  - src: ./screenshot-4.png
    caption: 도구 사용 분포, 보안 레드플래그, 실패(추정) 명령 패널입니다. 가드 훅이 막은 sudo apt-get update 명령이 kind=blocked로 기록되어 있습니다.
github: https://github.com/jjang-go/clovi
aiTools: []
---

## 소개

clovi는 회사 단위로 Claude Code를 운영할 때 쓰는 하네스입니다. "무엇을 막을지"와 "무엇을 안내할지"를 나누어 배포하고, 누가 어떤 명령을 실행했고 비용이 얼마나 들었는지를 볼 수 있게 하는 것이 목적입니다. 개발자 개인보다는 여러 사람의 Claude Code 환경을 관리하는 IT·플랫폼 담당자에게 맞는 도구입니다.

저장소는 통제를 두 축으로 나눕니다.

- **강제(enforcement)**: `managed-settings.json`에 둡니다. 권한 deny 규칙, MCP 서버 허용 목록, 텔레메트리 환경 변수, 명령 감사 훅이 들어갑니다.
- **유도(guidance)**: 관리형 `CLAUDE.md`에 둡니다. 전사 코딩·보안 지침이며, 모델이 따르려고 하지만 강제는 아닙니다.

설정은 세 스코프로 다룹니다.

| 스코프 | 파일 | 설정하는 쪽 |
| --- | --- | --- |
| 관리형 정책 | OS별 `managed-settings.json` | IT 또는 MDM |
| 유저 | `~/.claude/settings.json` | 개발자 (`install`) |
| 프로젝트 | `<repo>/.claude/settings.json` | 저장소 (`init`) |

에이전트·스킬·커맨드 묶음은 외부 플러그인 [ECC](https://github.com/affaan-m/ECC)를 그대로 가져다 씁니다. ECC 소스를 저장소에 복사해 두지 않고 마켓플레이스 항목으로 다시 내보내는 방식입니다. 전체 구성은 [01 · 개요](https://github.com/jjang-go/clovi/blob/main/docs/01-overview.md)에 정리되어 있습니다.

## 주요 기능

- **설치 CLI**: `clovi-harness`가 유저 스코프와 프로젝트 스코프 설정을 기존 키를 보존하며 병합하고, 세 스코프의 상태를 진단합니다.
- **관리형 정책 배포**: 베이스 템플릿과 회사 설정 파일을 합쳐 `managed-settings.json`을 만들고 OS별 경로에 씁니다. 베이스 템플릿은 `sudo`, `rm -rf /*` 같은 명령과 `~/.ssh`, `~/.aws`, `.env`, `*.pem` 같은 경로의 읽기를 거부합니다. 기존 파일은 `.bak`으로 백업합니다.
- **정책 서명**: Node.js 내장 Ed25519로 정책을 서명하고 검증합니다. 신뢰 공개키가 설정된 머신에서는 서명된 번들만 적용되고, 서명이 맞지 않으면 거부한 뒤 감사 기록을 남깁니다.
- **전사 지침 배포**: `policy/company-claude.md`를 관리형 `CLAUDE.md` 경로에 함께 배포합니다.
- **드리프트 탐지와 재적용**: 배포된 정책의 버전을 기대 버전과 비교합니다. 검증 결과는 `~/.claude/clovi/policy-audit.jsonl`에 기록하고, 버전이 다르면 종료 코드 2로 끝납니다. `--reapply` 옵션을 주고 관리자 권한으로 실행하면 정책을 다시 적용합니다.
- **명령·상호작용 감사**: `policy/audit-forward.mjs` 훅이 사용자 프롬프트, Bash·Write·Edit 도구 행위, 실패한 도구 호출을 기록합니다. Claude의 응답은 길이와 해시만 남기고 원문은 저장하지 않습니다. 기록은 로컬 JSONL 파일에 남고, 엔드포인트를 설정하면 OTLP로도 전송됩니다.
- **위험 명령 차단**: `policy/guard.mjs` 훅이 `sudo`, `rm -rf`, `curl ... | sh` 같은 패턴의 Bash 명령을 실행 전에 막고 차단 시도를 기록합니다.
- **민감 정보 가리기와 알림**: 감사 기록에서 AWS 키, GitHub 토큰, JWT, 주민등록번호, 휴대전화 번호, 이메일 등을 `***종류***` 표시로 가립니다. 데모 스택의 Grafana 알림 규칙은 이런 기록이 생기면 Slack으로 알리며, 이를 위해서는 `demo/otel/.env`에 `CLOVI_SLACK_WEBHOOK_URL`을 설정해야 합니다.
- **런치 래퍼**: `installer/bin/claude-clovi`(bash)는 텔레메트리 환경 변수와 호스트·사용자 라벨을 넣은 뒤 `claude`를 실행합니다. `claude-clovi.ps1`(PowerShell)은 호스트·사용자 라벨만 넣고 `claude`를 실행합니다.
- **플러그인 커맨드**: `/clovi:update`, `/clovi:doctor`, `/clovi:init-project`가 있고, 세션을 시작할 때 플러그인과 관리형 정책의 상태를 하루에 한 번까지만 알려 주는 읽기 전용 훅이 있습니다.
- **공유 인증 보조 스크립트**: `policy/inject-claude-token.mjs`가 `claude setup-token`으로 발급한 토큰을 시스템 환경 파일에 넣습니다. 한 계정을 여러 사람이 쓰는 방식이므로, 약관 준수 여부는 조직이 판단하고 책임져야 한다고 [09 · 공유 인증](https://github.com/jjang-go/clovi/blob/main/docs/09-shared-auth.md)이 밝히고 있습니다.
- **데모 두 가지**: OTEL Collector, Prometheus, Loki, Grafana로 이루어진 텔레메트리 스택과, 비-root 사용자 환경에서 정책이 지켜지는지 확인하는 Ubuntu 컨테이너가 있습니다.

`proposals/`의 [팀 단위 VM 중심 운영 모델](https://github.com/jjang-go/clovi/blob/main/proposals/vm-centric-deployment.md)은 **검토 중인 제안**이며 구현된 기능이 아닙니다. 팀별 Ubuntu VM을 비-root 계정으로 제공하고 설치와 정책 배포를 IaC로 처리하자는 방향을 적은 문서입니다.

## 설치

Node.js 18 이상이 필요합니다. README의 빠른 시작은 `npx @clovi/harness ...` 형태로 적혀 있지만, 2027년 1월 1일에 확인했을 때 `@clovi/harness` 패키지는 npm에 게시되어 있지 않았습니다. 따라서 지금은 저장소를 내려받아 CLI 파일을 직접 실행해야 합니다. 저장소의 [데모 문서](https://github.com/jjang-go/clovi/blob/main/demo/otel/README.md)도 `node src/cli.mjs` 형태로 실행합니다. CLI는 Node.js 내장 모듈만 사용하므로 `npm install`은 필요하지 않습니다.

```bash
git clone https://github.com/jjang-go/clovi.git
cd clovi
node installer/src/cli.mjs --help
```

아래 명령은 저장소의 문서와 소스 코드를 읽고 정리한 것이며, 이 글을 쓰면서 직접 실행해 보지는 않았습니다. 저장소 문서의 `npx @clovi/harness <명령>`은 `node installer/src/cli.mjs <명령>`으로 바꿔 읽으면 됩니다.

### 개발자 (관리자 권한 불필요)

```bash
# 유저 스코프: ~/.claude/settings.json 에 마켓플레이스와 플러그인 설정을 병합합니다
node installer/src/cli.mjs install

# 프로젝트 스코프: 설정을 넣을 저장소의 루트에서 실행합니다
node /path/to/clovi/installer/src/cli.mjs init --with-ecc

# 세 스코프의 상태를 확인합니다
node /path/to/clovi/installer/src/cli.mjs doctor
```

- `install`은 `clovi` 마켓플레이스를 등록하고 `clovi@clovi`, `ecc@clovi` 플러그인을 켭니다. 실행한 뒤 Claude Code를 다시 시작합니다.
- `init`은 현재 폴더의 `.claude/settings.json`에 팀 공유 설정을 병합합니다. `--with-ecc`를 붙이면 `npx`로 ECC의 rules 계층도 설치하므로 네트워크가 필요합니다.
- 저장소 문서에 따르면 로컬 경로의 플러그인은 `claude plugin marketplace add <경로>`와 `claude plugin install clovi@clovi`로 불러옵니다.

자세한 순서는 [02 · 개발자 설치](https://github.com/jjang-go/clovi/blob/main/docs/02-developer-setup.md)에 있습니다.

### IT·관리자

```bash
cp policy/company.config.example.json policy/company.config.json   # 값을 편집합니다
node installer/src/cli.mjs policy install --dry-run                # 적용하지 않고 결과만 출력합니다
node installer/src/cli.mjs policy install                          # OS 경로에 정책과 CLAUDE.md 를 배포합니다
```

- `company.config.json`에서 `policyVersion`, `otelEndpoint`, `mcpAllowlist`, `auditCommand`를 정합니다. `otelEndpoint`를 비우면 텔레메트리 환경 변수가 모두 빠집니다. `auditCommand`에는 `audit-forward.mjs`가 실제로 놓인 경로를 적어야 합니다.
- 정책은 Linux·WSL에서 `/etc/claude-code/`, macOS에서 `/Library/Application Support/ClaudeCode/`, Windows에서 `C:\ProgramData\ClaudeCode\`에 쓰입니다. macOS와 Linux에서 권한이 없으면 CLI가 `sudo`로 자신을 다시 실행하고, Windows에서는 관리자 PowerShell에서 실행해야 합니다.
- `policy install`은 `--dry-run`을 붙이지 않으면 바로 적용합니다. 적용하면 그 머신의 Claude Code에 deny 규칙이 걸리므로 먼저 `--dry-run`으로 결과를 확인하는 것이 좋습니다.

배포 방법은 [03 · 관리형 정책 배포](https://github.com/jjang-go/clovi/blob/main/docs/03-managed-policy.md)에, Intune·Jamf·WSL별 절차는 [07 · MDM 배포 프로파일](https://github.com/jjang-go/clovi/blob/main/docs/07-mdm-deployment.md)에 있습니다.

## 사용법

### CLI 명령

`installer/src/cli.mjs`에 구현된 명령은 다음과 같습니다.

| 명령 | 하는 일 |
| --- | --- |
| `install` | 유저 스코프에 마켓플레이스를 등록하고 플러그인을 켭니다 |
| `init [--with-ecc]` | 현재 저장소에 프로젝트 스코프 설정을 씁니다 |
| `update [--check]` | `claude plugin` 명령으로 clovi와 ecc 플러그인을 갱신합니다. `--check`는 실행할 명령만 보여 줍니다 |
| `doctor [--json]` | 유저·프로젝트·관리형 스코프의 상태를 출력합니다 |
| `policy install` | 관리형 정책과 전사 `CLAUDE.md`를 배포합니다 |
| `policy keygen` | 서명용 Ed25519 키 쌍을 만듭니다 |
| `policy sign` | 정책을 렌더링하고 서명해 번들 파일로 만듭니다 |
| `policy verify [--reapply]` | 드리프트를 검사하고 기록합니다. 드리프트가 있으면 종료 코드 2로 끝납니다 |
| `policy status` | 배포된 정책 버전과 기대 버전을 비교해 보여 줍니다 |
| `policy uninstall` | `.bak` 백업을 복원하거나 정책 파일을 지웁니다 |

`policy install`에는 단계마다 확인을 받는 `-i`, 텔레메트리 환경 변수를 빼는 `--no-telemetry`, 전사 `CLAUDE.md` 배포를 건너뛰는 `--no-claude-md`, 시험용 경로에 쓰는 `--path <경로>` 옵션이 있습니다.

### 정책 서명

```bash
node installer/src/cli.mjs policy keygen --out-dir policy/keys
node installer/src/cli.mjs policy sign --key policy/keys/policy-private.pem
node installer/src/cli.mjs policy install --bundle policy/managed-settings.signed.json
```

개인키는 IT만 보관하고 공개키를 CLI와 함께 배포합니다. 신뢰 공개키는 `--pubkey` 옵션, `CLOVI_POLICY_PUBKEY` 환경 변수, `policy/keys/policy-public.pem`의 순서로 찾습니다. 서명된 번들에는 `--no-telemetry` 같은 적용 시점의 수정이 반영되지 않습니다. 설명은 [04 · 정책 서명](https://github.com/jjang-go/clovi/blob/main/docs/04-policy-signing.md)에 있습니다.

### 텔레메트리 데모

Docker와 Docker Compose, Node.js 18 이상, Claude Code가 필요합니다. 아래는 [demo/otel/README.md](https://github.com/jjang-go/clovi/blob/main/demo/otel/README.md)의 순서를 줄인 것입니다.

1. 스택을 띄웁니다.

   ```bash
   cd demo/otel
   docker compose up -d
   ```

2. `claude` 대신 런치 래퍼로 Claude Code를 실행합니다. 래퍼가 텔레메트리 설정과 호스트·사용자 라벨을 넣어 주며, 기본 전송 대상이 데모 Collector(`localhost:4318`)입니다.

   ```bash
   ../../installer/bin/claude-clovi
   ```

3. 감사 패널까지 채우려면 `~/.claude/settings.json`의 `hooks`에 `policy/audit-forward.mjs`를 `UserPromptSubmit`, `PreToolUse`, `PostToolUse`, `Stop` 훅으로 등록합니다. 위험 명령 차단도 보려면 `PreToolUse`에 `policy/guard.mjs`를 추가합니다. 등록할 JSON은 데모 문서에 있습니다.
4. `http://localhost:3000`을 열고 `clovi` 폴더의 **Claude Code — clovi 하네스 텔레메트리** 대시보드를 봅니다.
5. 끝나면 정리합니다.

   ```bash
   docker compose down       # 컨테이너만 내립니다
   docker compose down -v    # 저장된 데이터까지 지웁니다
   ```

대시보드는 비용 거버넌스, 효율·품질, 채택·사용, 감사·보안, 신뢰성의 다섯 섹션을 접었다 펼 수 있게 되어 있습니다. 이 글의 이미지는 저장소에 들어 있는 대시보드 캡처에서 잘라 낸 것입니다. 저장소 README에 따르면 비-root 데모 컨테이너의 사용자 `dev`로 실제 Claude Code 세션을 실행한 화면이며, 감사·보안 섹션만 펼쳐져 있습니다.

데모의 Grafana는 로그인 없이 관리자 권한으로 열리도록 설정되어 있습니다. 저장소는 이 스택이 시연 전용이며 운영 환경에 그대로 쓰면 안 된다고 밝히고 있습니다.

## 알아 둘 점

- **강제가 성립하는 조건이 있습니다.** 저장소는 "사용자가 바꿀 수 없다"가 개발자가 관리자 권한이 없는 표준 사용자이고, MDM이 root 경로에 정책을 배포하며, 주기적으로 다시 적용할 때에만 성립한다고 밝힙니다. 개발자가 관리자이면 정책 파일을 직접 고치거나 지울 수 있으므로, 그 환경에서는 적용, 드리프트 탐지, 감사 보고, 재적용으로 운영합니다. 내용은 [06 · MDM 없는 환경](https://github.com/jjang-go/clovi/blob/main/docs/06-no-mdm-fallback.md)에 있습니다.
- **원격관리 대상 머신은 로컬 정책 파일을 읽지 않습니다.** 저장소의 실측 기록에 따르면 머신이 Anthropic Console의 원격관리 정책을 받는 경우 로컬 `managed-settings.json`이 무시되어, `policy install`만으로는 텔레메트리와 감사가 동작하지 않습니다. 이때는 OS 환경 변수나 런치 래퍼를 쓰고, 전사 강제는 원격 정책으로 해야 한다는 것이 저장소의 결론입니다. [08 · 텔레메트리·감사·거버넌스](https://github.com/jjang-go/clovi/blob/main/docs/08-telemetry-audit-governance.md)와 [10 · 원격관리 정책](https://github.com/jjang-go/clovi/blob/main/docs/10-remote-managed-policy.md)에 확인 방법과 남은 확인 사항이 적혀 있습니다.
- **차단과 가리기는 완전하지 않습니다.** deny 규칙과 가드 훅의 정규식은 셸 난독화로 피할 수 있어, 저장소는 이를 절대적인 차단이 아닌 심층 방어로 설명합니다. 민감 정보 감지도 정규식 기반이라 놓치는 값과 잘못 걸리는 값이 있습니다.
- **감사 로그에는 프롬프트가 남습니다.** 프롬프트는 가리기와 길이 제한을 거친 뒤 저장되지만 민감한 내용이 남을 수 있으므로, 저장소는 로그 저장소의 접근 통제와 보존 기간 정책이 필요하다고 적고 있습니다.
- **라이선스는 `UNLICENSED`입니다.** 저장소가 공개되어 있지만 clovi 자체 코드에는 사용 허가가 부여되어 있지 않습니다. 버전은 0.1.0입니다.
- **제3자 구성요소가 있습니다.** ECC는 MIT 라이선스의 외부 플러그인으로 연동합니다. 저장소 `CLAUDE.md`의 행동 지침 부분은 MIT 라이선스의 [andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills)에서 가져온 것입니다. 데모가 쓰는 OpenTelemetry Collector, Prometheus, Loki, Grafana 등의 이미지는 각 배포처에서 따로 받습니다. 고지 전문은 [THIRD_PARTY_NOTICES.md](https://github.com/jjang-go/clovi/blob/main/THIRD_PARTY_NOTICES.md)에 있습니다.
