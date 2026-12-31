// 도메인 타입 (docs/nexus-canvas-web/old/react-spec/01-domain-types.md). 백엔드 API와 화면이 같이 쓴다
export type Id = string
export type IsoDate = string // '2025-03-14'
export type IsoDateTime = string // '2025-03-14T09:12:00+09:00'

export interface User {
  id: Id; loginId: string; name: string; role: 'admin' | 'user'; color: string; online?: boolean
  /** 본인이 정하는 구분용 태그 (동명이인 구분 등). '#' 없이 저장, 화면에는 최대 3개 */
  tags?: string[]
  /** false = 퇴사(비활성). 이름 옆에 "퇴사"를 붙이고 고르는 목록에서는 뺀다 (domain/users.ts) */
  active?: boolean
  /** 목록에 없는 사용자 자리 (지워진 계정). 서버는 보내지 않는다 */
  unknown?: boolean
}

/** color: 스테이지 관리에서 고른 색 (domain/statusColors 목록 중 하나. 없으면 순서에 따른 기본색) */
export interface Stage { id: Id; name: string; done?: boolean; color?: string }
export interface Space {
  id: Id; key: string; name: string; desc: string
  members: Id[]; pinned: boolean; stages: Stage[]
  /** 보관된 스페이스는 읽기만 된다 (노드·대화 쓰기가 막힌다) */
  archived?: boolean
  /** 전체 공개: 모든 사용자가 멤버다 (새 가입자도 들어온다). 멤버를 뺄 수 없고, 켜면 끌 수 없다. 전역 관리자만 켠다 */
  openToAll?: boolean
  /** 멤버 역할. 관리자는 멤버·역할·보관·스테이지 삭제를 바꾼다. 없는 멤버는 MEMBER로 본다 */
  roles?: Record<Id, SpaceRole>
}
export type SpaceRole = 'MANAGER' | 'MEMBER'

export type Priority = 'high' | 'mid' | 'low'
export interface Node {
  /** 서버가 정하는 내부 ID. 주소·API·연결(포커스·메시지)에 쓰고 화면에는 보이지 않는다 */
  id: string
  /** 화면에 보이는 번호 NX-104 (스페이스 키 + 번호). 스페이스 키를 바꾸면 같이 바뀐다 */
  key: string
  number: number
  spaceId: Id; title: string; desc: string
  parentId: string | null
  /** 같은 상위 안 형제 순서 키. 문자열 사전순이 곧 순서다 (domain/rankKey.ts) */
  rank: string
  /** 삭제된 노드 (실시간 알림으로 올 때만 true. 목록에는 오지 않는다) */
  deleted?: boolean
  /** 담당자. null = 담당자 없음 (백로그) */
  stageId: Id; assigneeId: Id | null; priority: Priority
  start: IsoDate | null; due: IsoDate | null
}

export interface Activity {
  id: Id; nodeId: string; userId: Id | 'system'; at: IsoDateTime
  kind: 'system' | 'comment' | 'chat'; text: string
  messageId?: Id; channelId?: Id; how?: '언급' | '첨부' | '원본 메시지' | '스레드' | '연결'
}

export interface Sprint { id: Id; spaceId: Id; name: string; start: IsoDate; end: IsoDate }

export interface ChecklistItem { id: Id; text: string; done: boolean }
export interface Focus {
  id: Id; ownerId: Id; title: string; date: IsoDate; end: IsoDate | null; done: boolean; nodeIds: string[]
  /** 메모 (마크다운) */
  memo?: string
  /** 작은 단계 목록 */
  checklist?: ChecklistItem[]
}

export type ChannelType = 'self' | 'dm' | 'group' | 'channel' | 'thread'
export interface Channel {
  id: Id; type: ChannelType; spaceId: Id | null; name: string; members: Id[]
  nodeId?: string; closed?: boolean
  unread: number; muted: boolean; hidden: boolean
}

/** 올린 파일. url = 내려받기/보기 주소(`/api/files/:id`), thumbUrl = 이미지 썸네일 (이미지만. 그 밖의 파일은 확장자 아이콘) */
export interface FileRef { id: Id; name: string; size: number; mime: string; url?: string; thumbUrl?: string }
/** 노드 첨부 파일. source 'node' = 노드에 직접 올림, 'chat' = 이 노드를 언급·연결한 메시지에 붙은 파일 */
export interface NodeFile {
  file: FileRef; userId: Id; at: IsoDateTime; source: 'node' | 'chat'
  messageId?: Id; channelId?: Id
}
/** 시스템 메시지 세부 종류 (서버 SystemMessageType) */
export type SystemMessageType = 'member_joined' | 'member_left' | 'thread_closed' | 'thread_reopened' | 'node_created'

/**
 * 대화 메시지. 시스템 메시지는 kind로 가린다 (domain/messages.ts isSystemMessage). userId는 쓴 사람이고,
 * 시스템 메시지면 그 일을 한 사람이다. 예전 시스템 메시지처럼 작성자가 없으면 'system'
 */
export interface Message {
  id: Id; channelId: Id; userId: Id | 'system'; at: IsoDateTime; text: string
  /** 없으면 'user' */
  kind?: 'user' | 'system'
  systemType?: SystemMessageType
  files: FileRef[]; replyTo: Id | null; fromThreadNodeId?: string; readBy: number
  /** 다른 대화방 메시지를 공유한 것이면 원글 정보 (userId = 공유한 사람, sharedFrom.userId = 원래 쓴 사람) */
  sharedFrom?: { channelId: Id; messageId: Id; userId: Id; at: IsoDateTime }
  /** 이 메시지를 연결한 노드 (#언급과 별개로 "기존 노드에 연결"로 붙인 것). 서버가 계산해 준다 */
  linkedNodeIds?: string[]
  /** 지운 메시지: 목록에는 "삭제된 메시지"로 남고 글·파일은 비어 있다 */
  deleted?: boolean
  /** 답장한 원글이 지워졌다 / 공유한 원글이 지워졌다 */
  replyToDeleted?: boolean
  sharedFromDeleted?: boolean
}

export type NotificationType = 'mention' | 'thread' | 'node' | 'assign' | 'due'
export interface Notification {
  id: Id; type: NotificationType; text: string; at: IsoDateTime; read: boolean
  target: { kind: 'room' | 'thread' | 'node'; id: Id }
}

/** 내 알림 설정 (`GET/PUT /api/me/notification-preferences`). 방해 금지 시간은 HH:mm(Asia/Seoul) */
export interface NotificationPreferences {
  browser: boolean; mail: boolean; nodeStatus: boolean; channelAll: boolean; direct: boolean
  quiet: boolean; quietFrom: string; quietTo: string
}
