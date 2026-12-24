# 06. 채팅 · 스레드

## ChatPage 구조
```
<ChatPage roomId>                    data-split: 대화 본문 ↔ 오른쪽 패널 (Splitter 'thread')
  <ConversationList/>                왼쪽 목록
  <RoomView roomId/> 또는 <ThreadsInbox projectId?/>   가운데
  <ThreadPanel variant="side"/> 또는 <ChatSidePanel/>  오른쪽 (스레드가 열려 있으면 ThreadPanel)
```
- 채팅 헤더(`RoomHeader`)와 스레드 헤더(`ThreadHeader`)는 같은 높이(64px)로 구분선을 맞춘다.

## ConversationList
| 컴포넌트 | 동작 |
|---|---|
| `ConversationTools` | 대화 찾기, [안 읽은 대화만], [새 대화] |
| `ConversationScopeSelect` | 전체 대화 / 개인 대화만 / 프로젝트 하나만 |
| `ThreadsEntry` | 맨 위 "전체 스레드" (프로젝트별 묶음, 안 읽은 수) |
| `ConversationTier` | "개인 대화" / "프로젝트 대화" 2단 구분 |
| `ConversationSection` | 접기 가능한 묶음(1:1 · 그룹 · 프로젝트별). 활동 없는 프로젝트는 접힌 채 시작. 접혀도 안 읽은 수 표시 |
| `ConversationItem` | 유형별 모양: 나와의 대화(내 아바타 + '나'), 1:1(상대 아바타 + 온라인), 그룹(인원수), 채널(`#`). 마지막 메시지 미리보기, 알림 꺼짐 표시. **우클릭 = RoomContextMenu** |
| `ProjectThreadsItem` | 프로젝트 섹션 첫 줄 "스레드 N개" → `/chat/threads-:projectId` |

## RoomView
| 컴포넌트 | 동작 |
|---|---|
| `RoomHeader` | 유형 태그(나만 보기/1:1/그룹/프로젝트 채널), 소속 프로젝트, 방 안 검색, 멤버 아바타(누르면 멤버 창), ⋯ = RoomContextMenu |
| `MessageList` | 새 메시지 시 맨 아래로. 원글 이동 시 스크롤 + 노란 강조. **같은 사람이 같은 시각에** 연달아 보낸 메시지만 묶는다 |
| `Message` | 남 = 왼쪽 회색 말풍선, 나 = 오른쪽 연보라 말풍선(진한 글자). `Markdown` 본문, 파일 칩, 읽음 표시(나와의 대화 제외) |
| `ReplyRef` | 답장일 때 "원글 작성자 + 원글 앞부분". 누르면 원글로 이동·강조 |
| `ThreadLink` | 노드를 처음 언급한 메시지 아래 "NX-104 스레드 · 답글 N · 참여자 · 마지막 시각". 스레드에서 채널로 보낸 메시지는 "NX-104 스레드에서 보낸 답글" |
| `MessageHoverActions` | 답장 · 노드 생성 · 노드에 첨부 · Todo · ⋯ |
| `MessageContextMenu` | 답장 · 이 메시지로 노드 만들기 · 기존 노드에 첨부 · Todo로 추가… · 텍스트 복사 · (내 메시지) 삭제 |
| `Composer` | 아래 표 |

## Composer (채팅 입력창)
| 하위 | 동작 |
|---|---|
| `ReplyBar` | "○○님에게 답장 · 원글 앞부분 · ×(Esc)" |
| `AttachmentChips` | 첨부 대기 파일 |
| `MentionMenu` | `#` 노드 검색 + "새 노드 만들기", `@` 멤버, `/` 명령(노드·todo·스레드·첨부). ↑↓ Enter Tab Esc |
| `ComposerToolbar` | 첨부 · # · @ · / · [마크다운] 토글 · 전송 |
| `MarkdownMode` | 켜면 서식 버튼 줄 + 오른쪽 실시간 미리보기. **Enter = 줄바꿈, Ctrl+Enter = 전송**. 끄면 Enter = 전송, Shift+Enter = 줄바꿈 |

## ChatSidePanel (스레드가 닫혀 있을 때 오른쪽)
- "이 대화의 노드 · 스레드": 언급된 노드 카드(상태, 담당, 답글 수, 종료 여부, 안 읽은 수).
- **카드 클릭 = 메뉴(스레드 열기 / 노드 상세)**, 우클릭 = NodeContextMenu.
- 사용 안내(스레드가 무엇인지, 입력 기호).

## ThreadPanel — 채팅 옆 패널과 작은 창이 같은 컴포넌트
```ts
interface ThreadPanelProps { nodeId: string; variant: 'side' | 'window'; roomForShare?: Id }
```
| 하위 | 동작 |
|---|---|
| `ThreadHeader` | "노드 스레드 · 종료됨", 노드 ID·제목. 버튼: 채팅방에서 보기 · 노드 상세 · (side) 닫기 / (window) 최소화·닫기 |
| `ThreadNodeBar` | 상태, 담당, 마감, [스레드 종료 / 다시 열기] |
| `ThreadFamilyStrip` | 상위 › 현재 › 하위 칩(답글 수·안 읽음). 누르면 그 노드 스레드로 |
| `ThreadScopeToggle` | [이 노드만] / [상위·하위 포함]. 포함이면 메시지마다 출처 노드 머리줄 |
| `ThreadMessages` | `Message` 재사용(hover 버튼 숨김, 우클릭 메뉴는 유지) |
| `ThreadComposer` | Enter 전송, "#채널에도 보내기" 체크 |
| `ThreadClosedBar` | 종료 안내 + [다시 열기] |

- "채팅방에서 보기": 노드를 처음 언급한 채널(없으면 프로젝트 첫 채널)로 이동, 원글 강조, 스레드는 옆에 유지.
- 노드가 완료되면 자동 종료, 다시 열리면 자동 재개, 시스템 메시지 남김.

## ThreadsInbox (`/chat/threads`, `/chat/threads-:projectId`)
- 필터: 전체 / 안 읽음 / 내가 참여 / 진행 중. 전체 보기는 프로젝트별 머리줄("이 프로젝트만 보기").
- `ThreadCard`: 프로젝트 키, 노드, 상태, 종료, 안 읽은 수, 마지막 답글, 참여자, [채팅방에서 보기]. 누르면 오른쪽에 ThreadPanel.

## 대화방 관리
| 컴포넌트 | 동작 |
|---|---|
| `RoomContextMenu` | (목록에서) 대화 열기 · 읽음으로 표시 · 멤버 보기 · 초대(1:1은 "사람 추가해 그룹 만들기") · 이름 변경 · 알림 끄기/켜기 · 나가기(1:1·나와의 대화는 숨기기). 나와의 대화는 멤버 관련 항목 없음 |
| `RoomMembersDialog` | 멤버 목록 + 내보내기, 초대 선택. 1:1에 추가하면 새 그룹 생성 |
| `RoomRenameDialog`, `NewChatDialog` | 새 대화: 1:1 / 그룹(프로젝트 없음) / 프로젝트 채널 |
| 나가기 토스트 | [되돌리기] |
