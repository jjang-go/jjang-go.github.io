---
title: apple-gpu-k8s-driver
summary: Mac의 로컬 Kubernetes/K3s 클러스터에서 별도 VM을 추가하지 않고 Apple Silicon Metal GPU를 쓰게 해 주는 DRA 드라이버입니다. macOS 호스트 데몬과 클러스터 안의 DRA 노드 플러그인, Helm 차트로 이루어져 있습니다.
category: infra
tags:
  - Kubernetes
  - Apple Silicon
  - GPU
  - DRA
  - Go
date: 2026-12-31
featured: false
draft: false
cover: ./cover.png
screenshots:
  - src: ./screenshot-1.png
    caption: 저장소 docs/README.ko.md의 Mermaid 구조도를 노드, 연결선, 라벨 그대로 다시 그린 그림입니다. 위쪽이 기존 K8s/K3s 클러스터, 아래쪽이 macOS 호스트이며 점선은 Pod가 호스트의 Metal 백엔드로 보내는 추론 요청과, 호스트 데몬이 Metal GPU를 탐색하고 상태를 수집하는 경로입니다.
  - src: ./screenshot-2.png
    caption: 저장소 main 브랜치를 빌드한 apple-gpu-hostd를 이 글을 쓴 Mac에서 실제로 실행한 --print-device와 version 출력입니다. Metal 디바이스 이름, 권장 최대 작업 메모리(MiB), 지원 모드가 JSON으로 나옵니다.
  - src: ./screenshot-3.png
    caption: 같은 바이너리로 실제로 실행한 apple-gpu-hostd --help 출력입니다. 기본 바인딩 주소 127.0.0.1:9443, 리스 TTL 15분, 비-루프백과 무인증을 허용하는 플래그가 따로 있음을 볼 수 있습니다.
  - src: ./screenshot-4.png
    caption: 저장소의 예시 매니페스트 deploy/examples/pod-llama-rpc.yaml을 그대로 옮긴 화면입니다. ResourceClaimTemplate으로 apple-gpu-rpc DeviceClass에 메모리 8Gi를 요청하고, Pod가 주입된 GGML_RPC_SERVERS를 llama-server에 넘깁니다.
github: https://github.com/jjang-go/apple-gpu-k8s-driver
aiTools: []
---

## 소개

apple-gpu-k8s-driver는 Apple Silicon Mac에서 이미 쓰고 있는 로컬 Kubernetes/K3s 클러스터의 Pod가 Metal GPU로 추론을 돌릴 수 있게 해 주는 프로젝트입니다. macOS의 로컬 Kubernetes는 Linux VM 안에서 실행되는데, 저장소 문서에 따르면 `Virtualization.framework`가 Metal GPU를 VM 안으로 넘겨 주지 않아서 컨테이너는 GPU를 직접 쓸 수 없습니다. 이 프로젝트는 GPU를 VM 안으로 가져오는 대신, GPU를 쓰는 프로세스는 macOS 호스트에 두고 Pod에는 그 프로세스에 접속할 주소와 토큰을 넣어 주는 방식으로 이 문제를 풉니다. Mac 한 대에서 OrbStack, k3d, Docker Desktop 같은 로컬 클러스터로 LLM 추론 워크로드를 시험하는 사람에게 맞습니다.

구성 요소는 두 개의 Go 프로그램과 Helm 차트입니다.

- **`apple-gpu-hostd`**: macOS 호스트에서 도는 데몬입니다. Metal 디바이스 정보를 읽고, 통합 메모리 예산 안에서 Claim 단위 리스를 발급하며, 백엔드 워커의 시작과 종료를 맡습니다.
- **`apple-gpu-dra-driver`**: 클러스터 안에서 DaemonSet으로 도는 Kubernetes DRA(`resource.k8s.io/v1`) 노드 플러그인입니다. GPU를 `ResourceSlice`로 게시하고, Pod가 준비될 때 호스트 데몬에 리스를 요청한 뒤 CDI 스펙을 써서 컨테이너에 환경 변수를 주입합니다.
- **Helm 차트**: DRA 드라이버와 `DeviceClass` 세 종류(`gpu.apple.com`, `apple-gpu-service`, `apple-gpu-rpc`)를 설치합니다.

Pod가 GPU를 쓰는 방식은 두 가지입니다.

| 모드 | 호스트에서 하는 일 | Pod에 주입되는 환경 변수 |
| --- | --- | --- |
| `metal-service` | 호스트에서 이미 돌고 있는 Ollama, MLX, `llama-server` 같은 서비스 앞에 Claim 전용 토큰으로 인증하는 프록시(`/v1/proxy/{leaseID}`)를 둡니다 | `OPENAI_BASE_URL`, `OPENAI_API_KEY`, `OLLAMA_HOST` |
| `ggml-rpc` | Claim마다 Metal을 쓰는 `ggml-rpc-server` 워커 프로세스를 하나씩 띄웁니다 | `GGML_RPC_SERVERS` |

Pod가 삭제되면 DRA 드라이버가 CDI 스펙을 지우고 리스를 해제하며, 호스트 데몬은 워커를 끝내거나 토큰을 폐기하고 메모리 예산을 돌려받습니다. 모듈 구성과 불변조건은 [ARCHITECTURE.md](https://github.com/jjang-go/apple-gpu-k8s-driver/blob/main/ARCHITECTURE.md)에, 요청과 회수의 순서도는 [한국어 README](https://github.com/jjang-go/apple-gpu-k8s-driver/blob/main/docs/README.ko.md)에 있습니다.

## 주요 기능

아래는 저장소의 문서와 소스 코드에 구현되어 있는 기능입니다. 이 글을 쓰면서 직접 실행해 본 것은 호스트 데몬의 `--help`, `version`, `--print-device`뿐이고, 나머지 동작은 저장소 문서에 따른 설명입니다.

- **두 줄로 GPU 요청**: Kubernetes 1.36 이상에서는 Pod의 `resources.limits`에 `gpu.apple.com/metal: 1` 또는 `gpu.apple.com/rpc: 1`을 적으면 기본 4Gi 예산으로 GPU를 요청합니다.
- **메모리 예산 직접 지정**: `ResourceClaimTemplate`에서 `apple-gpu-service` 또는 `apple-gpu-rpc` `DeviceClass`를 고르고 `capacity.requests.memory`로 크기를 정합니다. 모드와 셀렉터가 `DeviceClass`에 들어 있어서 CEL이나 opaque 설정을 직접 쓸 필요가 없습니다.
- **통합 메모리 예산 관리**: 예산의 기본값은 Metal이 알려 주는 `recommendedMaxWorkingSetSize`이고 `--memory-limit-mib`로 바꿀 수 있습니다. 저장소 문서에 따르면 예산을 넘는 요청을 한 Pod는 `Pending`으로 남습니다.
- **자동 회수**: 리스의 기본 TTL은 15분이고 DRA 드라이버가 주기적으로 갱신합니다. 호스트 데몬은 30초마다 만료된 리스를 회수하고, DRA 드라이버는 시작할 때 클러스터에 없는 Claim의 리스를 정리합니다.
- **기본값이 루프백 전용**: 호스트 데몬은 `127.0.0.1:9443`에 바인딩하고 관리 API에 Bearer 토큰을 요구합니다. 허용된 `Host` 헤더만 받고, 프록시는 업스트림으로 넘기기 전에 `Authorization`과 `X-API-Key` 헤더를 지웁니다. 프록시는 추론 경로만 전달하며 `/api/pull` 같은 모델 관리 경로는 `--metal-service-allow-admin`을 줘야 열립니다. 이 가운데 프록시의 추론 경로 제한, 루프백에서도 관리 토큰을 요구하는 동작, `--metal-service-allow-admin` 플래그는 `main` 브랜치에만 있으며 `v0.3.0` 릴리스에는 들어 있지 않습니다.
- **Prometheus 메트릭**: 관리 토큰으로 보호되는 `/metrics`에서 리스와 메모리 예산, 프록시 요청 수, macOS `IOAccelerator`의 GPU 사용률과 메모리 지표를 내보냅니다.
- **설치와 진단 CLI**: `apple-gpu-hostd setup`이 `LaunchAgent` 등록, 토큰 Secret 생성, Helm 설치를 한 번에 하고, `teardown`이 역순으로 정리합니다. `doctor`는 데몬, 토큰 파일 권한, `rpc-server`, 업스트림 서비스, `ResourceSlice`와 `DeviceClass`를 점검합니다.
- **격리된 E2E 스크립트**: `scripts/e2e-k3d.sh`가 임시 k3d 클러스터와 별도 kubeconfig만 써서 일곱 가지 항목을 검증하고 정리합니다.

저장소의 기능 명세 세 개([mvp](https://github.com/jjang-go/apple-gpu-k8s-driver/blob/main/docs/specs/mvp.md), [dra-driver](https://github.com/jjang-go/apple-gpu-k8s-driver/blob/main/docs/specs/dra-driver.md), [phase4](https://github.com/jjang-go/apple-gpu-k8s-driver/blob/main/docs/specs/phase4.md))는 모두 상태가 "완료"이며, 앞으로의 계획을 적은 문서는 저장소에 없습니다. 명세가 범위 밖이라고 밝힌 것은 하드웨어 수준의 VRAM 분할, TLS 종단, 여러 호스트로 이루어진 클러스터 지원, `mlx_lm.server` 같은 서비스를 대신 띄워 주는 기능입니다.

README에는 Apple M4 Pro에서 `Qwen2.5-1.5B-Instruct`(Q4_K_M)로 같은 프롬프트 6건을 돌린 측정값이 실려 있습니다. CPU 전용 Pod가 평균 4.83 tok/s, `ggml-rpc` 모드의 Pod가 평균 111.99 tok/s였다는 내용입니다. 이 수치는 저장소에 적힌 값이며 이 글을 쓰면서 다시 측정하지 않았습니다.

## 요구 사항

- Apple Silicon Mac과 Xcode Command Line Tools가 필요합니다.
- Kubernetes 1.34 이상이어야 하고, `resource.k8s.io/v1` DRA와 containerd CDI(`enable_cdi = true`)가 켜져 있어야 합니다. `resources.limits` 두 줄 문법은 1.36 이상에서 쓸 수 있습니다.
- `kubectl`과 Helm(3 이상)이 필요합니다.
- 소스에서 빌드하려면 Go 1.26 이상이 필요합니다. `ggml-rpc-server`를 직접 빌드할 때에만 `cmake`가 필요합니다.
- `metal-service` 모드를 쓰려면 호스트에서 Ollama 같은 서비스가 따로 실행되고 있어야 합니다. 기본 업스트림 주소는 `http://127.0.0.1:11434`입니다.

## 설치

저장소가 안내하는 빠른 설치는 Homebrew로 호스트 데몬을 받고 `setup`을 실행하는 것입니다.

```bash
brew install jjang-go/tap/apple-gpu-hostd
apple-gpu-hostd setup --dry-run   # plist, kubectl, Helm 명령을 미리 봅니다
apple-gpu-hostd setup
```

`setup`은 `~/.config/apple-gpu-hostd/admin.token`(권한 `0600`)을 만들고 `LaunchAgent`를 등록한 다음, 현재 kubectl 컨텍스트의 클러스터에 네임스페이스와 토큰 Secret을 만들고 Helm 차트를 설치합니다. 클러스터와 로그인 항목을 바꾸는 명령이므로 `--dry-run`으로 먼저 확인하는 것이 좋습니다.

2027년 1월 1일에 확인한 배포 상태는 다음과 같습니다. 목록과 태그만 조회했고, 내려받아 설치해 보지는 않았습니다.

| 배포물 | 상태 |
| --- | --- |
| GitHub Release | `v0.1.0`, `v0.2.0`, `v0.3.0`이 게시되어 있습니다. 각 릴리스에 `apple-gpu-hostd_<버전>_darwin_arm64.tar.gz`와 `checksums.txt`가 있습니다 |
| DRA 드라이버 이미지 | `ghcr.io/jjang-go/apple-gpu-dra-driver`에 `0.3.0` 태그가 있고 로그인 없이 태그 목록이 조회됩니다 |
| `llama-server` 이미지 | `ghcr.io/jjang-go/llama-server-rpc`에 `v1.2.0` 태그가 있습니다 |
| Helm 차트 | `oci://ghcr.io/jjang-go/charts/apple-gpu-k8s-driver`에 `0.1.0`, `0.2.0`, `0.3.0`이 있습니다 |
| Homebrew tap | `jjang-go/homebrew-tap` 저장소가 공개되어 있고 `Formula/apple-gpu-hostd.rb`가 있습니다 |

`main` 브랜치는 `v0.3.0`보다 커밋 하나가 앞서 있습니다. 보안 점검 결과를 반영한 그 커밋(빈 토큰 거부, 프록시 경로 허용 목록, DaemonSet의 privileged 설정 제거 등)은 아직 릴리스에 들어가지 않았습니다. 이 글의 `--help` 캡처는 `main`을 빌드한 것이어서 `v0.3.0` 바이너리와 플래그가 다를 수 있습니다.

Homebrew를 쓰지 않고 릴리스 파일과 OCI 차트로 설치하는 방법, 소스에서 빌드해 로컬 이미지로 설치하는 방법, Kubernetes 1.34~1.35에서 필요한 Helm 값은 [설치 가이드](https://github.com/jjang-go/apple-gpu-k8s-driver/blob/main/docs/installation.ko.md)에 있습니다. 릴리스가 만들어지는 과정은 [릴리스 절차](https://github.com/jjang-go/apple-gpu-k8s-driver/blob/main/docs/releasing.ko.md)에 있습니다.

소스에서 호스트 데몬만 빌드해 Metal 디바이스가 잡히는지 확인하는 명령은 다음과 같습니다. 이 두 줄은 이 글을 쓰면서 Go 1.27.5로 실제로 실행했고, 두 번째 스크린샷이 그 출력입니다.

```bash
go build -o bin/apple-gpu-hostd ./cmd/apple-gpu-hostd
./bin/apple-gpu-hostd --print-device
```

## 사용법

### Pod에서 GPU 요청하기

Kubernetes 1.36 이상에서는 `resources.limits`에 한 항목을 더하면 됩니다. 아래는 저장소의 [deploy/examples/pod-metal-service.yaml](https://github.com/jjang-go/apple-gpu-k8s-driver/blob/main/deploy/examples/pod-metal-service.yaml)에서 주석을 뺀 것으로, 호스트의 Ollama를 OpenAI 호환 API로 부릅니다.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: metal-service-demo
spec:
  restartPolicy: Never
  containers:
    - name: app
      image: curlimages/curl:8.11.1
      command: ["sh", "-c"]
      args:
        - |
          curl -sf "${OPENAI_BASE_URL}/chat/completions" \
            -H "Authorization: Bearer ${OPENAI_API_KEY}" \
            -H "Content-Type: application/json" \
            -d '{"model":"qwen2.5:3b","messages":[{"role":"user","content":"Say hello in Korean."}]}'
      resources:
        limits:
          gpu.apple.com/metal: 1
```

`ggml-rpc` 모드는 `gpu.apple.com/rpc: 1`을 씁니다. 이 모드에서는 `GGML_RPC_SERVERS`가 컨테이너가 시작될 때 주입되므로, 네 번째 스크린샷의 예시처럼 `sh -c` 안에서 `--rpc "$GGML_RPC_SERVERS"`로 넘겨야 합니다. 저장소에는 Pod, Deployment, Job 형태의 예시 매니페스트 다섯 개가 [deploy/examples](https://github.com/jjang-go/apple-gpu-k8s-driver/tree/main/deploy/examples)에 있습니다.

### 호스트 데몬 명령

`cmd/apple-gpu-hostd/main.go`에 구현된 서브커맨드는 다음과 같습니다. 서브커맨드 없이 실행하면 데몬이 포그라운드로 뜹니다.

| 명령 | 하는 일 |
| --- | --- |
| `setup [--dry-run]` | `LaunchAgent` 등록, 토큰 Secret 생성, Helm 설치를 한 번에 합니다 |
| `teardown [--dry-run]` | Helm 릴리스, Secret, `LaunchAgent`를 역순으로 정리합니다. `--delete-namespace`, `--purge-token`을 주면 네임스페이스와 토큰 파일도 지웁니다 |
| `doctor` | 데몬과 토큰, 백엔드, 클러스터 리소스를 점검하고 `FAIL`이 있으면 종료 코드 1로 끝납니다 |
| `install`, `status`, `uninstall` | `LaunchAgent`만 설치하고, 상태를 보고, 제거합니다 |
| `version` | 버전을 출력합니다 |
| `--print-device` | Metal 디바이스 정보를 JSON으로 출력하고 끝납니다 |

### 메트릭 보기

```bash
curl -sf -H "Authorization: Bearer $APPLE_GPU_ADMIN_TOKEN" http://127.0.0.1:9443/metrics
```

`apple_gpu_lease_allocated_bytes`, `apple_gpu_active_leases{mode}`, `apple_gpu_proxy_requests_total{status_class}`, `apple_gpu_utilization_percent` 같은 지표가 나옵니다. 지표 전체 목록과 문제 해결 방법은 [사용법 문서](https://github.com/jjang-go/apple-gpu-k8s-driver/blob/main/docs/usage.ko.md)에 있습니다.

## 알아 둘 점

- **GPU 메모리를 하드웨어로 나누지 않습니다.** 메모리 예산은 호스트 데몬이 리스 단위로 셈하는 값이며, 저장소 명세는 하드웨어 수준의 VRAM 분할을 제공하지 않는다고 밝힙니다.
- **`ggml-rpc` 통신에는 인증이 없습니다.** 업스트림 프로토콜에 패킷 단위 인증이 없어서 로컬 루프백을 신뢰 경계로 삼습니다. 루프백이 아닌 주소에 바인딩하려면 `--allow-non-loopback`과 `--allow-insecure-rpc-non-loopback`을 모두 줘야 합니다. `--allow-insecure-rpc-non-loopback` 플래그는 `main` 브랜치에만 있으며 `v0.3.0` 릴리스에는 들어 있지 않습니다.
- **한 대의 Mac을 전제로 합니다.** TLS 종단과 여러 호스트로 이루어진 클러스터는 명세에서 범위 밖입니다.
- **Ollama는 호스트에서 실행해야 합니다.** 저장소 문서에 따르면 Linux Pod 안의 Ollama는 CPU로만 동작하므로, macOS에서 Ollama를 실행하고 Pod는 `metal-service` 모드로 연결합니다. 또한 공식 `llama.cpp` 서버 이미지는 `--rpc`를 무시할 수 있어서 저장소가 배포하는 `llama-server-rpc` 이미지를 쓰라고 안내합니다.
- **호스트 이름이 런타임마다 다릅니다.** OrbStack에서는 `host.k3d.internal`이 아니라 `host.orb.internal`이 macOS 호스트로 연결됩니다. `setup`은 Docker 런타임을 보고 이 이름을 고릅니다.
- **직접 확인한 범위가 좁습니다.** 이 글을 쓰면서 클러스터에 설치하거나 Pod를 띄워 보지 않았습니다. DRA 드라이버 바이너리는 Go 모듈을 내려받지 못해 빌드하지 못했습니다.
- **라이선스는 Apache-2.0입니다.** 릴리스에 동봉되는 `rpc-server`와 `llama-server-rpc` 이미지는 MIT 라이선스인 [ggml-org/llama.cpp](https://github.com/ggml-org/llama.cpp) `v1.2.0` 소스에서 빌드됩니다. 저장소의 `CLAUDE.md`에는 MIT 라이선스의 코딩 지침이 들어 있습니다. 고지 전문은 [THIRD_PARTY_NOTICES.md](https://github.com/jjang-go/apple-gpu-k8s-driver/blob/main/THIRD_PARTY_NOTICES.md)에 있습니다.
- **Claude Code용 작업 규칙이 저장소에 들어 있습니다.** `CLAUDE.md`와 `.claude/rules/`에 커밋 메시지, 브랜치, PR, README, 아키텍처 문서에 대한 규칙이 커밋되어 있습니다. 다만 어느 부분을 AI 도구로 작성했는지는 저장소에 적혀 있지 않습니다.
