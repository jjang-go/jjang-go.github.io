# 문서 모음

AI 쇼케이스(<https://jjang-go.github.io/>)에 글을 쓰고 사이트를 운영하는 데 필요한 문서입니다. 설치와 명령어 요약은 저장소 최상위의 [README](../README.md)에 있습니다.

이 사이트에는 샘플 콘텐츠가 들어 있지 않습니다. 문서의 예시는 모두 문서 안에 실려 있으며, `my-game`, `space-runner`, `todo-cli` 같은 이름은 설명을 위해 지어낸 것입니다.

## 문서 목록

| 문서 | 내용 |
| --- | --- |
| [writing-guide.md](writing-guide.md) | 게임이 아닌 프로젝트의 글을 `npm run new` 부터 공개까지 단계별로 작성하는 방법입니다. 그대로 붙여 넣어 쓸 수 있는 전체 예시가 들어 있습니다. |
| [adding-games.md](adding-games.md) | 플레이할 수 있는 게임을 올리는 방법입니다. 게임 파일 위치, `play` 항목, 격리 실행(sandbox) 제약, 엔진별 내보내기 주의 사항을 다룹니다. |
| [frontmatter-reference.md](frontmatter-reference.md) | `index.md` 머리말의 모든 항목을 형식, 필수 여부, 기본값, 검증 규칙과 함께 정리한 참조 문서입니다. |
| [categories.md](categories.md) | 카테고리를 추가하고, 이름을 바꾸고, 지우는 방법과 그때 함께 바뀌는 곳을 설명합니다. |
| [deployment.md](deployment.md) | GitHub Pages(`jjang-go.github.io`) 배포 흐름, 배포 확인 방법, 커스텀 도메인, 다른 호스팅으로 옮기는 방법입니다. |
| [troubleshooting.md](troubleshooting.md) | 빌드·검증 오류의 실제 메시지와 해결 방법, 게임이 뜨지 않을 때 확인할 것을 모았습니다. |

## 권장하는 읽는 순서

**처음 글을 쓰는 경우**

1. [README](../README.md)의 "빠른 시작"으로 개발 서버를 띄웁니다.
2. 게임이 아닌 프로젝트라면 [writing-guide.md](writing-guide.md)를, 플레이할 수 있는 게임이라면 [adding-games.md](adding-games.md)를 처음부터 따라 합니다. 두 문서 가운데 하나만 따라 하면 됩니다. 게임 문서는 제목·표지·본문을 쓰는 시점에 writing-guide.md 의 해당 단계를 안내합니다.
3. 항목의 정확한 형식이 궁금할 때 [frontmatter-reference.md](frontmatter-reference.md)를 찾아봅니다.
4. 오류가 나면 [troubleshooting.md](troubleshooting.md)에서 메시지를 찾습니다.

**사이트를 처음 배포하는 경우**

1. [deployment.md](deployment.md)의 "처음 한 번 하는 설정"을 따라 합니다.
2. 배포가 실패하면 [troubleshooting.md](troubleshooting.md)의 "배포" 절을 확인합니다.

**사이트 구성을 바꾸는 경우**

- 카테고리를 손보려면 [categories.md](categories.md)를 읽습니다.
- 도메인이나 호스팅을 바꾸려면 [deployment.md](deployment.md)의 뒷부분을 읽습니다.

## 가장 자주 찾는 내용

| 찾는 내용 | 위치 |
| --- | --- |
| 그대로 붙여 넣을 수 있는 글 전체 예시 | [writing-guide.md의 "전체 예시"](writing-guide.md#전체-예시) |
| 표지와 스크린샷의 크기·형식 | [writing-guide.md의 "6단계"](writing-guide.md#6단계-표지와-스크린샷-넣기) |
| 공개 전 점검 목록 | [writing-guide.md의 "좋은 글을 위한 점검 목록"](writing-guide.md#좋은-글을-위한-점검-목록) |
| `play` 항목 쓰는 법 | [frontmatter-reference.md의 "play"](frontmatter-reference.md#play) |
| 게임에서 쓸 수 없는 브라우저 기능 | [adding-games.md의 "격리 실행 제약"](adding-games.md#3단계-격리-실행sandbox-제약-이해하기) |
| 동작하는 게임 뼈대 | [adding-games.md의 "동작하는 예시"](adding-games.md#동작하는-예시) |
| 다른 저장소에서 만든 게임을 올리는 법 | [adding-games.md의 "다른 저장소의 게임 가져오기"](adding-games.md#다른-저장소의-게임-가져오기) |
