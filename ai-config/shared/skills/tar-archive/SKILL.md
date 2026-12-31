---
name: tar-archive
description: ax-setup 프로젝트를 tar.gz로 압축할 때 .gitignore에 포함된 항목을 제외하기 위해 `git ls-files`를 활용합니다.
---

# tar 압축 (ax-setup)

ax-setup 프로젝트를 tar.gz로 압축할 때 .gitignore에 포함된 항목을 제외하기 위해 `git ls-files`를 활용합니다.

## 명령어

```bash
# ax-setup 디렉토리 안에서 실행
git ls-files | tar -czf ../ax-setup.tar.gz -T -
```

## 설명

- `git ls-files` — git이 추적하는 파일 목록만 출력 (.gitignore 항목 자동 제외)
- `tar -czf ../ax-setup.tar.gz -T -` — stdin으로 받은 파일 목록을 gzip 압축
- 출력 파일은 워크스페이스 루트(`ax-setup/` 상위)에 생성됨

## 주의사항

- 반드시 `ax-setup/` 디렉토리 안에서 실행해야 경로가 올바르게 잡힘
- 커밋되지 않은 새 파일은 `git add` 후 실행해야 포함됨
