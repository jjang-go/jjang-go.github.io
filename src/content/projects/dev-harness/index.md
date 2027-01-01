---
title: dev-harness
summary: 커밋 규칙, git 훅, 비밀값 검사, 브랜치 전략, CLAUDE.md 같은 개발 규칙 세트를 프로젝트마다 한 번에 세팅해 주는 개인용 Claude Code 플러그인입니다. 설치, 점검, 갱신을 맡는 명령 세 개로 이루어져 있습니다.
category: cli-tool
tags:
  - Claude Code
  - 플러그인
  - Git 훅
  - gitleaks
  - 개발 규칙
date: 2026-12-24
featured: false
draft: false
cover: ./cover.png
screenshots:
  - src: ./screenshot-1.png
    caption: 저장소의 skills/setup/SKILL.md에 있는 「순서」 표의 17개 단계를 표에 적힌 순서와 이름 그대로 옮긴 그림입니다. 실행 화면을 찍은 것이 아닙니다.
  - src: ./screenshot-2.png
    caption: 저장소의 templates/gitmessage 파일 전문을 그대로 그린 것입니다. setup이 이 파일을 대상 프로젝트의 .gitmessage로 복사합니다.
  - src: ./screenshot-3.png
    caption: 저장소 README의 「setup이 설치하는 것」 표에 적힌 설치 위치를 프로젝트 저장소와 기기 전역으로 나누어 옮긴 그림입니다. 표의 일부 항목은 줄였습니다.
github: https://github.com/jjang-go/dev-harness
aiTools:
  - Claude Code
---

## 소개

dev-harness는 새 프로젝트를 시작할 때마다 되풀이하는 초기 세팅을 Claude Code 플러그인 하나로 묶은 것입니다. 커밋 메시지 규칙, git 커밋 훅, 비밀값 검사, 브랜치 전략, PR·이슈 템플릿, `CLAUDE.md` 같은 규칙 세트(하네스)를 현재 git 저장소에 설치하고, 함께 쓰는 Claude Code 도구를 설치할지도 하나씩 묻습니다.

저장소 README는 이 플러그인을 "나만의" 플러그인이라고 소개합니다. 여러 사람에게 맞춘 범용 도구가 아니라 만든 사람이 실제로 쓰는 규칙을 담은 것이므로, 템플릿의 내용과 권장 선택지는 그 취향을 따릅니다. 예를 들어 커밋 메시지는 한국어로 쓰고 본문을 `[배경]`, `[변경]`, `[영향]`, `[검증]` 소제목으로 나누도록 정해져 있습니다.

이 글은 0.6.0 버전의 저장소 문서와 스킬 파일을 읽고 정리한 것입니다. 플러그인을 설치하거나 실행해 보지는 않았으므로, 아래의 동작 설명은 모두 저장소 문서에 따른 것입니다. 이미지도 실행 화면이 아니라 저장소의 파일 내용을 그대로 옮겨 그린 것입니다.

## 주요 기능

명령은 세 개입니다.

| 명령 | 하는 일 |
| --- | --- |
| `/dev-harness:setup` | 현재 프로젝트에 하네스를 설치합니다. |
| `/dev-harness:doctor` | 설치 상태를 점검해 보고합니다. 파일은 고치지 않습니다. |
| `/dev-harness:update` | 기기 전역에 설치한 도구의 갱신 상태를 보여 주고, 고른 것만 갱신합니다. |

### git 위생

- **커밋 메시지 템플릿**: [`templates/gitmessage`](https://github.com/jjang-go/dev-harness/blob/main/templates/gitmessage)를 `.gitmessage`로 복사하고 `git config commit.template`을 설정합니다.
- **커밋 훅**: `.githooks/`에 훅 두 개를 두고 `git config core.hooksPath`를 설정합니다. [`commit-msg`](https://github.com/jjang-go/dev-harness/blob/main/templates/githooks/commit-msg)는 내용 없이 남은 본문 소제목이 있으면 커밋을 막고, [`pre-commit`](https://github.com/jjang-go/dev-harness/blob/main/templates/githooks/pre-commit)은 비밀 파일과 비밀값이 스테이징되어 있으면 커밋을 막습니다.
- **비밀값 검사**: 비밀 파일 이름 목록(`.githooks/secret-files`)과 비밀값 규칙(`.gitleaks.toml`)을 설치합니다. 비밀값은 gitleaks가 있으면 gitleaks로, 없으면 훅에 들어 있는 최소 패턴으로 검사합니다. 같은 목록을 `.gitignore`에 추가할지도 묻습니다.
- **Claude 읽기 차단**: 같은 비밀 파일 목록을 `.claude/settings.json`의 `permissions.deny`에 넣을지 묻습니다. 스크립트를 통한 간접 읽기까지 막는 샌드박스는 쓰기와 네트워크도 함께 제약하므로 따로 묻고, 기본 권장은 켜지 않는 쪽입니다. 범위와 한계는 [`templates/rules/secret-scan.md`](https://github.com/jjang-go/dev-harness/blob/main/templates/rules/secret-scan.md)에 적혀 있습니다.

### 규칙과 템플릿

- **작성 규칙**: 커밋 메시지, README, PR·이슈 작성 규칙을 `.claude/rules/`에 설치합니다.
- **PR·이슈 템플릿**: 고른 플랫폼에 따라 `.github/` 또는 `.gitlab/`에 설치합니다.
- **브랜치 전략**: `gitflow`, `githubflow`, `gitlabflow`, `trunk-based` 네 가지 중 하나를 골라 `.claude/rules/branch-strategy.md`로 설치합니다. 원본은 [`templates/branching/`](https://github.com/jjang-go/dev-harness/blob/main/templates/branching/gitflow/branch-strategy.md) 아래에 전략별로 있습니다.
- **코딩 지침**: [`templates/CLAUDE.md`](https://github.com/jjang-go/dev-harness/blob/main/templates/CLAUDE.md)를 루트 `CLAUDE.md`로 설치합니다. 이미 다른 `CLAUDE.md`가 있으면 기존 내용을 `.claude/rules/` 아래로 옮기고, 개인 선호와 로컬 환경에 관한 내용은 `CLAUDE.local.md`로 분리한 뒤에 바꿉니다.
- **문서 틀**: 기능 명세 템플릿(`docs/specs/TEMPLATE.md`)을 설치하고, `ARCHITECTURE.md`와 그 작성 규칙, `THIRD_PARTY_NOTICES.md`는 설치할지 묻습니다.

### 함께 설치할 수 있는 도구

아래 도구는 모두 선택이며, setup이 하나씩 묻고 설치합니다. 대부분 기기 전역 `~/.claude/`를 바꿉니다.

| 도구 | 무엇인지 | 설치 위치 |
| --- | --- | --- |
| oh-my-claudecode | 에이전트, 작업 흐름 스킬, 훅, 상태 표시줄을 더하는 오케스트레이션 도구 | 기기 전역. 실행 상태 `.omc/`의 커밋 제외만 프로젝트 또는 git 전역 제외 파일 |
| 세션 도구 | `/save-session`, `/resume-session` 명령과 `/compact`를 제안하는 `strategic-compact` 스킬·훅, 세션 연계 훅 | 기기 전역 |
| harness | 에이전트 팀과 스킬을 설계해 만드는 플러그인 | 기기 전역(user 범위) |
| security-audit | 보안 질문, 변경 리뷰, 코드베이스 감사를 하는 스킬(cloudflare/security-audit-skill) | 기기 전역 |
| fluent-korean | 한국어 출력 스타일 플러그인 | 플러그인과 전역 스타일은 기기 전역, 코딩용 스타일은 프로젝트 설정 |
| claude-obsidian | Obsidian 볼트를 위키로 관리하는 플러그인 | 플러그인과 볼트 경로는 기기 전역, 노트 구분 규칙은 프로젝트(커밋 제외) |
| codegraph | 코드의 심볼과 호출 관계를 로컬 그래프로 만들어 Claude가 조회하게 하는 도구 | CLI·연결·한국어 질의 규칙은 기기 전역, 인덱스는 프로젝트의 `.codegraph/` |

### 갱신 알림

dev-harness를 켜 둔 프로젝트에서 세션을 시작하면 [`hooks/update-check.js`](https://github.com/jjang-go/dev-harness/blob/main/hooks/update-check.js)가 하루에 한 번 갱신할 것이 있는지 확인하고, 있으면 Claude가 알려 줍니다. setup의 자동 갱신 단계에서는 하네스가 쓰는 플러그인 마켓의 자동 갱신을 켤지 묻습니다.

## 요구 사항

- 플러그인을 지원하는 버전의 Claude Code가 필요합니다.
- 하네스를 설치할 프로젝트는 git 저장소여야 합니다. 저장소가 아니면 setup은 중단하고 `git init`을 먼저 안내합니다.
- setup의 명령은 bash 문법입니다. native Windows에서는 Git for Windows(Git Bash)가 있어야 하고, 없으면 Git for Windows를 설치한 뒤 Claude Code를 다시 시작하거나 WSL 안에서 실행하라고 안내합니다.
- Node.js는 일부 기능에 필요합니다. 갱신 확인 훅은 Node.js가 없으면 조용히 건너뜁니다. oh-my-claudecode에는 Node.js 20 이상, 세션 도구의 훅과 security-audit의 감사 스크립트에는 Node.js 18 이상이 필요합니다.
- claude-obsidian을 쓰려면 Python 3.11 이상이 필요합니다.

## 설치

Claude Code 안에서 마켓플레이스를 등록한 뒤 플러그인을 설치합니다.

```text
/plugin marketplace add jjang-go/dev-harness
/plugin install dev-harness@jjang-go
```

## 사용법

### `/dev-harness:setup`

하네스를 설치할 저장소에서 실행합니다. 저장소의 [`skills/setup/SKILL.md`](https://github.com/jjang-go/dev-harness/blob/main/skills/setup/SKILL.md)에 따르면 다음 순서로 진행하며, 선택이 필요한 곳에서는 질문으로 묻습니다.

1. **플랫폼**: `origin` 주소를 보고 GitHub와 GitLab 중 하나를 권장안으로 두고 고르게 합니다.
2. **공통 설치**: 커밋 템플릿, 커밋 훅, 비밀값 검사 규칙, 커밋·README 작성 규칙을 복사하고 git 설정을 합니다. gitleaks 설치, `.gitignore` 추가, Claude 읽기 차단을 이 단계에서 묻습니다.
3. **브랜치 전략**: 네 가지 중 하나를 고르게 합니다.
4. **CLAUDE.md**: 기존 파일이 있는지에 따라 설치 방식을 정합니다.
5. **ARCHITECTURE.md**, **서드파티 고지**: 설치할지 묻습니다. 서드파티 고지는 앞 단계에서 `templates/CLAUDE.md`를 설치하기로 했을 때만 묻습니다.
6. **선택값 기반 설치**: 앞에서 모은 선택대로 템플릿을 한꺼번에 복사합니다.
7. **oh-my-claudecode**, **세션 도구**, **harness**, **security-audit**, **fluent-korean**, **claude-obsidian**, **codegraph**: 이미 설치되어 있는지 먼저 확인하고, 없는 것만 설치할지 묻습니다.
8. **자동 갱신**: 자동 갱신이 꺼진 하네스 마켓을 보여 주고 켤 마켓을 고르게 합니다.
9. **샌드박스 적용**: 공통 설치 단계에서 샌드박스를 켜기로 했거나 이미 켜져 있을 때만 진행합니다.
10. **마무리**: 바뀐 파일을 보여 주고 설치한 것과 건너뛴 것을 나누어 보고합니다. 플러그인이나 훅을 바꿨다면 Claude Code를 다시 시작하라는 안내가 맨 앞에 옵니다.

단계별 절차는 `skills/setup/steps/` 아래에 단계마다 한 파일로 나뉘어 있습니다.

### `/dev-harness:doctor`

설치 상태를 읽기 전용으로 점검합니다. [`skills/doctor/SKILL.md`](https://github.com/jjang-go/dev-harness/blob/main/skills/doctor/SKILL.md)에는 커밋 템플릿부터 플러그인 자동 갱신까지 15개 점검 항목이 있고, 각 항목을 `OK`, `WARN`, `FAIL`, `INFO` 중 하나로 판정합니다. 설치된 파일은 플러그인의 원본과 비교해 다르면 `WARN`으로 알리고, 문제가 있는 항목에는 고치는 방법을 한 줄로 붙입니다. 자동으로 호출되지 않으므로 직접 실행해야 합니다.

### `/dev-harness:update`

기기 전역에 설치한 것만 다룹니다. 하네스 플러그인, security-audit, setup이 `~/.claude`에 복사한 파일, `omc`·`codegraph` CLI가 대상입니다. [`skills/update/SKILL.md`](https://github.com/jjang-go/dev-harness/blob/main/skills/update/SKILL.md)에 따르면 상태를 모아 표로 보여 준 뒤 갱신할 항목을 여러 개 고르게 하고, 고른 것만 갱신한 다음 결과를 다시 확인해 보고합니다. 프로젝트에 설치한 규칙과 템플릿은 이 명령이 아니라 setup을 다시 실행해서 맞춥니다.

### 직접 갱신하기

공식 마켓이 아닌 마켓은 자동 갱신이 기본으로 꺼져 있습니다. 자동 갱신을 켜기 전에 설치한 dev-harness에는 갱신 알림 기능이 없으므로, 한 번은 터미널에서 직접 갱신해야 합니다.

```bash
claude plugin marketplace update jjang-go
claude plugin update dev-harness@jjang-go --scope user
```

[변경 이력](https://github.com/jjang-go/dev-harness/blob/main/CHANGELOG.md)은 그다음에 `/dev-harness:setup`을 다시 실행하면 자동 갱신 단계와 새 훅이 설치된다고 안내합니다.

## 알아 둘 점

- **기존 파일을 말없이 덮어쓰지 않습니다.** 대상 경로에 내용이 다른 파일이 있으면 차이를 보여 주고 덮어쓸지 건너뛸지 묻습니다. 내용이 같으면 건너뜁니다.
- **커밋하지 않습니다.** 설치가 끝나면 변경 목록만 보고하므로, 검토와 커밋은 직접 해야 합니다.
- **훅 설정은 각자 해야 합니다.** `core.hooksPath`는 저장소를 받은 사람마다 따로 설정해야 하는 로컬 설정이어서, setup은 마무리 보고에서 다른 팀원도 같은 명령을 실행해야 한다고 알리도록 되어 있습니다.
- **선택 도구는 기기 전역을 바꿉니다.** 위 표의 도구들은 `~/.claude/`의 플러그인, 명령, 스킬, 훅, `settings.json`을 바꾸므로 다른 프로젝트에도 영향을 줍니다. README에 따르면 oh-my-claudecode의 전역 세팅은 `~/.claude.json`, `~/.codex/config.toml`, `~/.omc/`도 바꿀 수 있습니다. 이런 변경은 모두 묻고 나서 실행하도록 되어 있습니다.
- **security-audit는 자동으로 갱신되지 않습니다.** 설치할 때 최신 원본을 받아 복사하는 방식이어서, 새 커밋이 나오면 갱신 알림을 보고 `/dev-harness:update`로 갱신합니다.
- **native Windows에서는 일부가 빠집니다.** claude-obsidian 단계는 건너뛰고 WSL을 안내하며, Node.js는 자동으로 설치하지 않습니다. security-audit의 설치 명령도 실행하지 않고, 샌드박스 사용 여부도 묻지 않습니다.
- **개인 규칙 세트입니다.** README가 "나만의" 플러그인이라고 밝히고 있듯이, 템플릿의 내용과 권장안은 만든 사람의 작업 방식에 맞춰져 있습니다.
- **MIT 라이선스입니다.** 전문은 [LICENSE](https://github.com/jjang-go/dev-harness/blob/main/LICENSE)에 있습니다.
- **제3자 자료가 들어 있습니다.** `CLAUDE.md` 템플릿은 multica-ai/andrej-karpathy-skills의 지침을, 세션 도구는 affaan-m/ECC의 파일을 포함하며 둘 다 MIT 라이선스입니다. 고지는 [THIRD_PARTY_NOTICES.md](https://github.com/jjang-go/dev-harness/blob/main/THIRD_PARTY_NOTICES.md)에 있습니다.
