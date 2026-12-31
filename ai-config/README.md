# AI 도구 공용 설정 (steering·skills)

`~/.kiro/steering/`, `~/.kiro/skills/`에 있던 global 설정을 Claude Code, Kiro, Gemini CLI, IntelliJ에서 같이 쓸 수 있게 나눠 둔 원본 폴더다.
파일은 `~/.kiro`에서 그대로 복사했고 내용은 고치지 않았다. 고칠 점은 아래 표에 적었다.

## 폴더

| 폴더 | 뜻 |
|---|---|
| `shared/` | 어느 도구에서나 그대로 쓸 수 있다 |
| `conditional/` | 조건을 맞추거나 조금 고치면 쓸 수 있다 |
| `kiro-only/` | Kiro 도구에 묶여 있어 다른 도구로 옮기지 않는다 |

## 분류

| 파일 | 분류 | 이유와 고칠 점 |
|---|---|---|
| `steering/conventions.md` | 공용 | 커밋 규칙, 테스트, `echo "y" \|`, Strands SDK 규칙은 도구와 상관없다. 고칠 점: `.kiro/steering/learnings.md` 참조는 Kiro 경로, "모델 선택"은 Kiro 모델 기준, "기술 스택"은 빈 칸 |
| `steering/run-npm-build-command.md` | 공용 | 도구가 아니라 이 PC의 Windows 셸에 맞춘 규칙 |
| `skills/html-pages` | 공용 | 도구 기능에 기대지 않는다. 고칠 점: `aggregation-rules.md`, `question-generation-rules.md`, `review-tasks-prompt.md`는 tasks-review에서 잘못 복사된 파일로 보인다(해시 같음, SKILL.md가 참조하지 않음) |
| `skills/tar-archive` | 공용 | ax-setup 저장소 전용이라 global보다 그 저장소 안에 두는 편이 맞다 |
| `steering/core-workflow.md` | 조건부 | AI-DLC 규칙 세부 폴더(`.aidlc-rule-details/` 등)가 있어야 동작한다. 25KB라 global로 두면 모든 개발 요청에 환영 메시지·audit가 붙으니 쓰는 프로젝트에만 둔다 |
| `steering/design-writing.md` | 조건부 | "Kiro Spec 세션"을 "Design 문서를 쓸 때"로 바꿔야 한다. 그 도구에 Context7 MCP가 설정되어 있어야 한다 |
| `skills/requirements-review`, `design-review`, `tasks-review` | 조건부 | frontmatter(`$ARGUMENTS`, `argument-hint`, `disable-model-invocation`)는 Claude Code 형식. 본문의 `review-general-task-execution` 서브에이전트가 그 도구에 있어야 한다. 없으면 "리뷰를 3번 독립 수행"으로 고친다 |
| `steering/fswrite-rule.md` | Kiro 전용 | Kiro의 `fs_write` 도구 기준 규칙 |

## 도구별 적용 위치

표의 경로는 각 도구가 자동으로 읽는 곳이다. 이 폴더를 원본으로 두고 복사하거나 링크를 건다.
Windows에서 심볼릭 링크는 관리자 권한이나 개발자 모드가 필요하니, 막히면 복사한다.

| 도구 | 규칙(steering) | skills |
|---|---|---|
| Kiro | `~/.kiro/steering/` (지금 위치) | `~/.kiro/skills/` (지금 위치) |
| Claude Code | `~/.claude/CLAUDE.md`에 `@경로` 가져오기로 연결 | `~/.claude/skills/` |
| Gemini CLI | `~/.gemini/GEMINI.md`에 `@경로` 가져오기로 연결 | `~/.gemini/skills/` 또는 `~/.agents/skills/` |
| IntelliJ | 아래 "확인 필요" 참고 | 아래 "확인 필요" 참고 |

## 프로젝트 규칙(AGENTS.md) 연결

- Kiro: 루트 `AGENTS.md`를 읽는다.
- Claude Code: `AGENTS.md`를 기본으로 읽지 않는다. 루트에 `CLAUDE.md`를 만들고 `@AGENTS.md` 한 줄을 넣는다.
- Gemini CLI: 기본 파일 이름은 `GEMINI.md`다. `~/.gemini/settings.json`의 `context.fileName`에 `["AGENTS.md", "GEMINI.md"]`를 넣으면 `AGENTS.md`를 읽는다.

## 확인 필요

- IntelliJ: 쓰는 기능(JetBrains AI Assistant, Junie, IntelliJ 안의 Claude Code 플러그인)마다 규칙 파일 위치가 다르다. 이 문서를 쓸 때 공식 문서에서 확인하지 못했다. 어느 기능을 쓸지 정한 뒤 위치를 채운다. IntelliJ에서 Claude Code·Gemini CLI를 터미널로 쓴다면 위 표를 그대로 따른다.
- `review-general-task-execution` 서브에이전트의 정의 파일 위치를 찾지 못했다. 리뷰 skill을 옮길 때 그 정의도 함께 옮긴다.
- Claude Code의 경로(`~/.claude/CLAUDE.md`, `~/.claude/skills/`)는 기억에 의존했다. Gemini CLI 경로는 공식 문서(geminicli.com/docs/cli/skills, gemini-md)에서 확인했다.
