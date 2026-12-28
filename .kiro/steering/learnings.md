# Kiro 작업 메모 (이 PC·Kiro 전용)

프로젝트 규칙·결정·용어는 루트 `AGENTS.md`와 `docs/`에 있다. 여기에는 다른 AI 도구에는 의미 없는 Kiro·이 PC의 요령만 둔다.

## 명령 실행
- Kiro의 PowerShell 터미널은 긴 명령이 깨지거나 늦게 실행된다. 명령은 Git Bash로 실행한다.
  - 명령은 스크립트 파일로 쓰고, 터미널에는 `& 'C:\Program Files\Git\bin\bash.exe' <스크립트>` 한 줄만 보낸다. 결과는 로그 파일로 읽는다.
  - 결과가 안 보여도 같은 명령을 다시 보내지 않는다 (늦게 두 번 실행된 적 있음).
- 실행기 안에서는 pnpm 대신 `./node_modules/.bin/tsc -b`, `eslint .`, `vitest run`을 쓴다 (pnpm.exe가 `Permission denied`로 실패한 적 있음). bash `fork: Permission denied`(exit 254)면 한 번만 다시 돌린다.
- 기다릴 때는 `execute_pwsh`의 `run_in_background`로 보내면 앞 터미널에 쌓이지 않는다.
- bash가 앞 터미널에서 도는 동안 Start-Sleep 등 다른 명령을 보내지 않는다(쌓였다가 다음 명령과 섞여 깨짐). 기다릴 때는 로그 파일을 다시 읽는다.
- 터미널이 `>` 이어쓰기 상태로 멈추면 `Write-Output 'ping'`을 한 번 보내면 대기 중이던 명령이 실행된다.
- PowerShell 스크립트(`.ps1`)는 실행 정책 때문에 막히고, 한글이 든 스크립트는 인코딩이 깨진다. 한글을 다루는 일괄 수정은 `node 스크립트.js`로 한다.
- `node`에서 `git`을 파일마다 띄우면 `spawn EPERM`이 난다. `git ls-tree -r`처럼 한 번에 모아서 쓴다.

- **`git log`·`git diff`를 앞 터미널에 그냥 보내지 않는다.** pager(less)가 입력을 기다리며 멈추고, 그 뒤 모든 명령이 안 실행된다. 스크립트에서 파일로 리다이렉트하거나 `git --no-pager`를 쓴다. 이미 멈췄으면 `control_pwsh_process`의 `stop`으로 그 터미널을 닫는다.

## 서버(Maven) 빌드
- 터미널 기본 JDK는 23이라 `release version 25 not supported`가 난다. 스크립트 맨 위에 `export JAVA_HOME=/c/Users/hchan0303/.jdks/openjdk-25.0.2`와 `export PATH="$JAVA_HOME/bin:$PATH"`를 둔다.
- `./mvnw -q test-compile`은 7~12분 걸린다. 로그에 `exit=0`이 나올 때까지 로그 파일만 다시 읽는다 (예: `_kiro/compile.sh`, 로그 `_kiro/compile.log`).

- 오래 걸리는 명령은 `control_pwsh_process`(start)로 스크립트를 띄우고 로그 파일을 `read_file`로 다시 읽는다. `execute_pwsh`로 `Start-Sleep`·`ping`·bash `sleep`을 보내 기다리면 출력이 비어서 돌아오고 기다려지지도 않는다.
- 앱을 실제로 띄워 볼 때는 `_kiro/gen-ddl.sh`처럼 `java -jar was/target/was-*.jar ... &`로 백그라운드에 띄우고, 로그에 `Started`가 나오면 `kill`한다 (jar는 `./mvnw -q -DskipTests package -pl was -am`으로 만든다). jar에서만 나는 오류(의존성이 optional이라 빠짐 등)는 컴파일로는 안 잡힌다.

## 공용 실행기
- `_kiro/task.sh`에 할 일을 쓰고 `& 'C:\Program Files\Git\bin\bash.exe' /c/Users/hchan0303/kiro-workspace/_kiro/run.sh` (로그 `_kiro/run.log`). 저장소 밖(`kiro-workspace/_kiro`)에 있다. 실행 폴더는 `nexus-canvas/nexus-canvas-web`.
- run.sh는 실행 후 task.sh를 task.done으로 바꾼다. 다시 돌릴 때는 task.sh를 새로 쓴다.
- 폴더 이동·삭제는 IDE·node가 `node_modules`를 잡고 있으면 `Permission denied`로 실패한다.

## 이 PC
- jsdom이 느리다: findBy 5초(asyncUtilTimeout), 테스트 30초 제한. 전체 테스트는 5분 넘게 걸린다.
- jsdom에는 `ResizeObserver`·`elementFromPoint`가 없다. 끌기는 테스트에서 다루지 않고, 측정 코드는 없을 때 건너뛴다.
- Node 26, pnpm 12. pnpm 12는 `.npmrc`에서 인증 정보만 읽는다 (일반 설정은 `pnpm-workspace.yaml`).
