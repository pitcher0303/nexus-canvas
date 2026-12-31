// 서버 응답(wire)과 화면 도메인 타입 사이의 변환. 서버와 맞춰야 하는 이름·모양·대소문자는 여기에서만 다룬다.
// 규칙: 서버 → 화면은 fromXxx, 화면 → 서버(가짜 API 응답, 요청 본문)는 toXxx. 서버 모양은 docs/nexus-canvas-server/backend-api.md
import type {
  Activity, Channel, ChannelType, FileRef, Focus, Id, IsoDate, IsoDateTime, Message, Node, NodeFile, Notification, NotificationPreferences,
  NotificationType, Priority, Space, Stage, SystemMessageType, User,
} from './types'

// ── 사용자 ──────────────────────────────────────────────
export interface UserDto { id: Id; loginId: string; name: string; role: 'admin' | 'user'; color: string | null; tags?: string[]; active?: boolean }

/** 서버는 고른 색이 없으면 null을 준다. 기본 아바타 색은 사용자 ID로 정한다 (같은 사람은 늘 같은 색) */
const AVATAR_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6']
export const defaultUserColor = (id: Id) => AVATAR_COLORS[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % AVATAR_COLORS.length]!

export const fromUser = (u: UserDto): User => ({ ...u, color: u.color ?? defaultUserColor(u.id), tags: u.tags ?? [], active: u.active !== false })

// ── 스페이스 ────────────────────────────────────────────
export interface StageDto { id: Id; name: string; done: boolean; color: string | null }
export interface SpaceDto {
  id: Id; key: string; name: string; desc: string; pinned: boolean; archived: boolean
  /** 전체 공개(모든 사용자가 멤버). 예전 응답에는 없을 수 있다 */
  openToAll?: boolean
  members: { userId: Id; role: 'MANAGER' | 'MEMBER' }[]; stages: StageDto[]
}

export const fromStage = (s: StageDto): Stage => ({ id: s.id, name: s.name, ...(s.done ? { done: true } : {}), ...(s.color ? { color: s.color } : {}) })
export const toStage = (s: Stage): StageDto => ({ id: s.id, name: s.name, done: !!s.done, color: s.color ?? null })

export const fromSpace = (d: SpaceDto): Space => ({
  id: d.id, key: d.key, name: d.name, desc: d.desc, pinned: d.pinned, archived: d.archived,
  ...(d.openToAll ? { openToAll: true } : {}),
  members: d.members.map((m) => m.userId), stages: d.stages.map(fromStage),
  roles: Object.fromEntries(d.members.map((m) => [m.userId, m.role])),
})
/** 이 사람이 스페이스 관리자인가 */
export const isManager = (s: Space | undefined, userId: string | undefined) => !!s && !!userId && s.roles?.[userId] === 'MANAGER'
// ── 노드 ────────────────────────────────────────────────
export interface NodeDto {
  id: Id; spaceId: Id; key: string; number: number; parentId: Id | null; rank: string; title: string; desc: string
  stageId: Id; assigneeId: Id | null; priority: 'HIGH' | 'MID' | 'LOW'; start: IsoDate | null; due: IsoDate | null; deleted: boolean
}
/** 쓰기 응답. updated = 이번 요청으로 바뀐 노드 전부(만든 노드 포함), reopened = 다시 열린 상위(요청한 노드 제외) */
export interface NodeChangesDto { created: NodeDto[]; updated: NodeDto[]; reopened: NodeDto[] }
export interface NodeChanges { created: Node[]; updated: Node[]; reopened: Node[] }

export const fromNode = (d: NodeDto): Node => ({ ...d, priority: d.priority.toLowerCase() as Priority })
export const toNodeDto = (n: Node): NodeDto => ({ ...n, priority: n.priority.toUpperCase() as NodeDto['priority'], deleted: !!n.deleted })
export const fromChanges = (d: NodeChangesDto): NodeChanges => ({ created: d.created.map(fromNode), updated: d.updated.map(fromNode), reopened: d.reopened.map(fromNode) })
export const toChanges = (c: { created?: Node[]; updated: Node[]; reopened: Node[] }): NodeChangesDto =>
  ({ created: (c.created ?? []).map(toNodeDto), updated: c.updated.map(toNodeDto), reopened: c.reopened.map(toNodeDto) })

// ── 파일 · 노드 첨부 · 노드 활동 ──────────────────────────
/** 서버는 썸네일이 없으면 thumbUrl을 null로 준다 */
export interface FileRefDto { id: Id; name: string; size: number; mime: string; url: string; thumbUrl: string | null }
export const fromFileRef = (f: FileRefDto): FileRef => ({ id: f.id, name: f.name, size: f.size, mime: f.mime, url: f.url, ...(f.thumbUrl ? { thumbUrl: f.thumbUrl } : {}) })
export const toFileRefDto = (f: FileRef): FileRefDto => ({ ...f, url: f.url ?? `/api/files/${f.id}`, thumbUrl: f.thumbUrl ?? null })

export interface NodeFileDto { file: FileRefDto; userId: Id; at: IsoDateTime; source: 'NODE' | 'CHAT'; messageId: Id | null; channelId: Id | null }
export const fromNodeFile = (d: NodeFileDto): NodeFile => ({
  file: fromFileRef(d.file), userId: d.userId, at: d.at, source: d.source === 'CHAT' ? 'chat' : 'node',
  ...(d.messageId ? { messageId: d.messageId } : {}), ...(d.channelId ? { channelId: d.channelId } : {}),
})
export const toNodeFileDto = (f: NodeFile): NodeFileDto =>
  ({ file: toFileRefDto(f.file), userId: f.userId, at: f.at, source: f.source === 'chat' ? 'CHAT' : 'NODE', messageId: f.messageId ?? null, channelId: f.channelId ?? null })

const HOW = { MENTION: '언급', ATTACH: '첨부', ORIGIN: '원본 메시지', THREAD: '스레드', LINK: '연결' } as const
export interface ActivityDto {
  id: Id; nodeId: Id; actorId: Id | null; at: IsoDateTime; type: 'SYSTEM' | 'COMMENT' | 'CHAT'; text: string
  messageId: Id | null; channelId: Id | null; how: keyof typeof HOW | null
}
export const fromActivity = (d: ActivityDto): Activity => ({
  id: d.id, nodeId: d.nodeId, userId: d.actorId ?? 'system', at: d.at, kind: d.type.toLowerCase() as Activity['kind'], text: d.text,
  ...(d.messageId ? { messageId: d.messageId } : {}), ...(d.channelId ? { channelId: d.channelId } : {}), ...(d.how ? { how: HOW[d.how] } : {}),
})
export const toActivityDto = (a: Activity): ActivityDto => ({
  id: a.id, nodeId: a.nodeId, actorId: a.userId === 'system' ? null : a.userId, at: a.at, type: a.kind.toUpperCase() as ActivityDto['type'], text: a.text,
  messageId: a.messageId ?? null, channelId: a.channelId ?? null,
  how: (Object.entries(HOW).find(([, v]) => v === a.how)?.[0] as ActivityDto['how']) ?? null,
})

// ── 포커스 (예전 Todo) ─────────────────────────────────
export interface FocusDto {
  id: Id; ownerId: Id; title: string; date: IsoDate; end: IsoDate | null; done: boolean
  nodeIds: Id[]; memo: string | null; checklist: { id: Id; text: string; done: boolean }[]
}
/** 새로 만들면 201, 같은 날 같은 제목의 미완료에 합치면 200 (duplicated) */
export interface FocusAddedDto { focus: FocusDto; duplicated: boolean }

export const fromFocus = (d: FocusDto): Focus => ({ ...d, memo: d.memo ?? undefined })
export const toFocusDto = (f: Focus): FocusDto => ({ ...f, memo: f.memo ?? null, checklist: f.checklist ?? [] })

// ── 대화방 ──────────────────────────────────────────────
type ChannelTypeDto = 'SELF' | 'DM' | 'GROUP' | 'CHANNEL' | 'THREAD'
export interface ChannelDto {
  id: Id; type: ChannelTypeDto; spaceId: Id | null; name: string; nodeId: Id | null; closed: boolean
  memberIds: Id[]; unread: number; muted: boolean; hidden: boolean
}
/** 방 만들기·스레드 찾기 응답. 새로 만들면 201(created), 이미 있던 방이면 200 */
export interface OpenedDto { channel: ChannelDto; created: boolean }

export const fromChannel = (d: ChannelDto): Channel => ({
  id: d.id, type: d.type.toLowerCase() as ChannelType, spaceId: d.spaceId, name: d.name, members: d.memberIds,
  unread: d.unread, muted: d.muted, hidden: d.hidden, ...(d.nodeId ? { nodeId: d.nodeId } : {}), ...(d.closed ? { closed: true } : {}),
})
export const toChannelDto = (c: Channel): ChannelDto => ({
  id: c.id, type: c.type.toUpperCase() as ChannelTypeDto, spaceId: c.spaceId, name: c.name, nodeId: c.nodeId ?? null, closed: !!c.closed,
  memberIds: c.members, unread: c.unread, muted: c.muted, hidden: c.hidden,
})

// ── 메시지 ──────────────────────────────────────────────
export interface SharedFromDto { channelId: Id; messageId: Id; userId: Id; at: IsoDateTime }
export interface MessageDto {
  id: Id; channelId: Id; userId: Id | null; at: IsoDateTime; text: string; files: FileRefDto[]
  /** SYSTEM이면 서버가 남긴 한 줄 (systemType = 세부 종류). userId는 그 일을 한 사람 */
  kind: 'USER' | 'SYSTEM'; systemType: Uppercase<SystemMessageType> | null
  replyTo: Id | null; replyToDeleted: boolean; fromThreadNodeId: Id | null; sharedFrom: SharedFromDto | null; sharedFromDeleted: boolean
  linkedNodeIds: Id[]; readBy: number; deleted: boolean
}
/** 오래된 순 한 쪽. hasNext = 더 오래된 메시지가 있다 (이 쪽 첫 메시지 ID를 before로 다음 쪽) */
export interface MessagePageDto { messages: MessageDto[]; hasNext: boolean }

export const fromMessage = (d: MessageDto): Message => ({
  id: d.id, channelId: d.channelId, userId: d.userId ?? 'system', at: d.at, text: d.text, files: d.files.map(fromFileRef),
  replyTo: d.replyTo, readBy: d.readBy,
  ...(d.kind === 'SYSTEM' ? { kind: 'system' as const, ...(d.systemType ? { systemType: d.systemType.toLowerCase() as SystemMessageType } : {}) } : {}),
  ...(d.fromThreadNodeId ? { fromThreadNodeId: d.fromThreadNodeId } : {}), ...(d.sharedFrom ? { sharedFrom: d.sharedFrom } : {}),
  ...(d.linkedNodeIds.length ? { linkedNodeIds: d.linkedNodeIds } : {}),
  ...(d.deleted ? { deleted: true } : {}), ...(d.replyToDeleted ? { replyToDeleted: true } : {}), ...(d.sharedFromDeleted ? { sharedFromDeleted: true } : {}),
})
export const toMessageDto = (m: Message): MessageDto => ({
  id: m.id, channelId: m.channelId, userId: m.userId === 'system' ? null : m.userId, at: m.at, text: m.text, files: m.files.map(toFileRefDto),
  kind: m.kind === 'system' ? 'SYSTEM' : 'USER', systemType: m.systemType ? m.systemType.toUpperCase() as Uppercase<SystemMessageType> : null,
  replyTo: m.replyTo, replyToDeleted: !!m.replyToDeleted, fromThreadNodeId: m.fromThreadNodeId ?? null, sharedFrom: m.sharedFrom ?? null,
  sharedFromDeleted: !!m.sharedFromDeleted, linkedNodeIds: m.linkedNodeIds ?? [], readBy: m.readBy, deleted: !!m.deleted,
})

// ── 알림 ────────────────────────────────────────────────
export interface NotificationDto {
  id: Id; type: 'MENTION' | 'THREAD' | 'NODE' | 'ASSIGN' | 'DUE'; text: string; at: IsoDateTime; read: boolean
  target: { kind: 'ROOM' | 'THREAD' | 'NODE'; id: Id }
}
/** notification.created: signal = 소리·팝업(브라우저 알림)을 보내도 된다 (알림 설정의 browser가 켜져 있고 방해 금지 시간이 아닐 때) */
export interface NotificationCreatedDto { notification: NotificationDto; signal: boolean }

export const fromNotification = (d: NotificationDto): Notification => ({
  ...d, type: d.type.toLowerCase() as NotificationType, target: { kind: d.target.kind.toLowerCase() as Notification['target']['kind'], id: d.target.id },
})
export const toNotificationDto = (n: Notification): NotificationDto => ({
  ...n, type: n.type.toUpperCase() as NotificationDto['type'], target: { kind: n.target.kind.toUpperCase() as NotificationDto['target']['kind'], id: n.target.id },
})

/** 내 알림 설정 응답·요청 모양 (서버 NotificationPreferenceResponse/Request와 같다) */
export type NotificationPreferencesDto = NotificationPreferences
export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  browser: true, mail: true, nodeStatus: true, channelAll: false, direct: true, quiet: false, quietFrom: '22:00', quietTo: '08:00',
}
export const fromNotificationPreferences = (d: NotificationPreferencesDto): NotificationPreferences => ({ ...d })

/** 화면 모델에는 역할이 없다. 첫 멤버를 관리자로 본다 (가짜 API 전용) */
export const toSpace = (s: Space): SpaceDto => ({
  id: s.id, key: s.key, name: s.name, desc: s.desc, pinned: s.pinned, archived: !!s.archived, openToAll: !!s.openToAll,
  members: s.members.map((userId, i) => ({ userId, role: s.roles?.[userId] ?? (i === 0 ? 'MANAGER' : 'MEMBER') })), stages: s.stages.map(toStage),
})
