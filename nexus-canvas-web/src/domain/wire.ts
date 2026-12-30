// 서버 응답(wire)과 화면 도메인 타입 사이의 변환. 서버와 맞춰야 하는 이름·모양·대소문자는 여기에서만 다룬다.
// 규칙: 서버 → 화면은 fromXxx, 화면 → 서버(가짜 API 응답, 요청 본문)는 toXxx. 서버 모양은 docs/nexus-canvas-server/backend-api.md
import type { Id, Space, Stage, User } from './types'

// ── 사용자 ──────────────────────────────────────────────
export interface UserDto { id: Id; loginId: string; name: string; role: 'admin' | 'user'; color: string | null; tags?: string[] }

/** 서버는 고른 색이 없으면 null을 준다. 기본 아바타 색은 사용자 ID로 정한다 (같은 사람은 늘 같은 색) */
const AVATAR_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6']
export const defaultUserColor = (id: Id) => AVATAR_COLORS[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % AVATAR_COLORS.length]!

export const fromUser = (u: UserDto): User => ({ ...u, color: u.color ?? defaultUserColor(u.id), tags: u.tags ?? [] })

// ── 스페이스 ────────────────────────────────────────────
export interface StageDto { id: Id; name: string; done: boolean; color: string | null }
export interface SpaceDto {
  id: Id; key: string; name: string; desc: string; pinned: boolean; archived: boolean
  members: { userId: Id; role: 'MANAGER' | 'MEMBER' }[]; stages: StageDto[]
}

export const fromStage = (s: StageDto): Stage => ({ id: s.id, name: s.name, ...(s.done ? { done: true } : {}), ...(s.color ? { color: s.color } : {}) })
export const toStage = (s: Stage): StageDto => ({ id: s.id, name: s.name, done: !!s.done, color: s.color ?? null })

export const fromSpace = (d: SpaceDto): Space => ({
  id: d.id, key: d.key, name: d.name, desc: d.desc, pinned: d.pinned, archived: d.archived,
  members: d.members.map((m) => m.userId), stages: d.stages.map(fromStage),
})
/** 화면 모델에는 역할이 없다. 첫 멤버를 관리자로 본다 (가짜 API 전용) */
export const toSpace = (s: Space): SpaceDto => ({
  id: s.id, key: s.key, name: s.name, desc: s.desc, pinned: s.pinned, archived: !!s.archived,
  members: s.members.map((userId, i) => ({ userId, role: i === 0 ? 'MANAGER' : 'MEMBER' })), stages: s.stages.map(toStage),
})
