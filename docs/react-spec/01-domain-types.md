# 01. 도메인 타입

백엔드 API 응답과 화면이 공유하는 타입입니다. 날짜는 `YYYY-MM-DD` 문자열(`IsoDate`), 시각은 ISO 8601 문자열(`IsoDateTime`)로 다룹니다.

```ts
type Id = string;
type IsoDate = string;      // '2025-03-14'
type IsoDateTime = string;  // '2025-03-14T09:12:00+09:00'

interface User { id: Id; name: string; role: 'admin' | 'user'; color: string; online?: boolean }

interface Project {
  id: Id; key: string;            // 'NX' — 노드 번호 앞에 붙음 (영문 2~5자)
  name: string; desc: string;     // desc: 마크다운
  members: Id[]; pinned: boolean; // pinned: 내 즐겨찾기 (사용자별 값)
  statuses: Status[];             // 칸반 컬럼 = 상태. 순서 = 컬럼 순서
}
interface Status { id: Id; name: string; done?: boolean }   // done 컬럼은 프로젝트에 1개

interface Node {                  // 작업 단위 (예전 이름: 티켓)
  id: string;                     // 'NX-104'
  projectId: Id; title: string; desc: string;   // desc: 마크다운
  parentId: string | null;        // null = 대표 노드. 깊이 제한 없음
  order: number;                  // 같은 상위 안에서의 순서(우선순위)
  statusId: Id; assigneeId: Id; priority: 'high' | 'mid' | 'low';
  start: IsoDate | null; due: IsoDate | null;   // 둘 다 null = 백로그
}
// 파생 값(서버 또는 클라이언트 계산): progress(하위 완료 비율), sprintId(start 기준), rootId(대표 노드)

interface Activity {              // 노드 활동 기록
  id: Id; nodeId: string; userId: Id | 'system'; at: IsoDateTime;
  kind: 'system' | 'comment' | 'chat';
  text: string;
  messageId?: Id; channelId?: Id; how?: '언급' | '첨부' | '원본 메시지' | '스레드';   // kind = 'chat'
}

interface Sprint { id: Id; projectId: Id; name: string; start: IsoDate; end: IsoDate }

interface Todo {
  id: Id; ownerId: Id; title: string;
  date: IsoDate; end: IsoDate | null;   // end > date 이면 기간 Todo
  done: boolean; nodeIds: string[];     // 여러 노드 연결
}

type ChannelType = 'self' | 'dm' | 'group' | 'channel' | 'thread';
interface Channel {
  id: Id; type: ChannelType;
  projectId: Id | null;           // channel·thread만 프로젝트 소속
  name: string;                   // dm은 상대 이름으로 표시, self는 '나와의 대화'
  members: Id[];
  nodeId?: string;                // thread 전용: 노드 하나당 스레드 하나
  closed?: boolean;               // thread 전용: 노드 완료 시 자동 종료
  // 사용자별 값
  unread: number; muted: boolean; hidden: boolean;
}

interface Message {
  id: Id; channelId: Id; userId: Id | 'system'; at: IsoDateTime;
  text: string;                   // 마크다운. #NX-123 = 노드 언급, @이름 = 멘션
  files: FileRef[]; replyTo: Id | null;
  fromThreadNodeId?: string;      // 스레드 답글을 "채널에도 보내기"로 보낸 경우
  readBy: number;
}
interface FileRef { id: Id; name: string; size: number; mime: string }

type NotificationType = 'mention' | 'thread' | 'node' | 'assign' | 'due';
interface Notification {
  id: Id; type: NotificationType; text: string; at: IsoDateTime; read: boolean;
  target: { kind: 'room' | 'thread' | 'node'; id: Id };   // 누르면 열 대상
}
```

## 규칙 (서버·클라이언트 공통)
| 규칙 | 내용 |
|---|---|
| 재오픈 | 하위 노드가 미완료가 되거나 완료된 노드 아래에 하위를 추가하면, 완료된 상위 체인이 모두 다시 열린다 |
| 진행률 | 대표 노드 진행률 = 모든 하위(손자 포함) 중 완료 비율 |
| 스프린트 | 따로 저장하지 않고 노드 `start`가 속한 스프린트로 결정 |
| 상위 이동 | 상위 노드 일정을 옮기면 하위도 같은 날 수만큼 이동 |
| 스레드 | 노드가 완료되면 스레드 `closed = true`, 다시 열리면 `false` |
| Todo 중복 | 같은 날 같은 제목의 미완료 Todo는 새로 만들지 않고 연결 노드만 합친다 |
| 언급 기록 | 메시지에 `#노드ID`가 있으면 그 노드 활동에 `kind: 'chat', how: '언급'`으로 기록 |
