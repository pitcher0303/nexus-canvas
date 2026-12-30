// Avatar, AvatarStack, StatusBadge, PriorityTag, DueLabel, PeriodLabel, ProgressBar, Tag, Kbd, CountBadge, EmptyState
import { CalendarClock, type LucideIcon } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import type { IsoDate, Priority, User } from '@/domain/types'
import { cx } from './cx'
import { dueText, dueTone } from './due'
import { avatarText, mainTag, MAX_SHOWN_TAGS, nameWithTags } from './userTags'
import s from './display.module.css'

/** 사용자 태그 알약 '#선임 #프론트엔드 +1'. 최대 3개 (전체는 마우스를 올리면) */
export function UserTags({ user, max = MAX_SHOWN_TAGS }: { user?: Pick<User, 'tags'>; max?: number }) {
  const tags = user?.tags ?? []
  if (!tags.length) return null
  return (
    <span className={s.userTags} title={tags.map((t) => `#${t}`).join(' ')}>
      {tags.slice(0, max).map((t) => <span key={t}>#{t}</span>)}
      {tags.length > max && <span className={s.tagMore}>+{tags.length - max}</span>}
    </span>
  )
}

type AvatarUser = Pick<User, 'name' | 'color'> & Pick<Partial<User>, 'tags' | 'active' | 'unknown'>

/** 아바타. 마우스를 올리면 이름 + 태그(최대 3개). 퇴사자·지워진 계정은 흐리게 */
export function Avatar({ user, size = 24 }: { user: AvatarUser; size?: number }) {
  const text = user.unknown ? '?' : avatarText(user.name, size)
  const faded = user.active === false
  return (
    <span className={s.avatar} title={nameWithTags(user)} aria-label={nameWithTags(user, 0)}
      style={{ width: size, height: size, fontSize: Math.round(size * (text.length > 1 ? 0.36 : 0.45)), background: user.color, ...(faded ? { opacity: 0.45, filter: 'grayscale(1)' } : {}) }}>
      {text}
    </span>
  )
}

/**
 * 아바타 + 아래에 대표 태그(첫 태그) 한 줄. 세로 공간이 있는 곳(대화 목록·활동·멤버 목록)에 쓴다.
 * 좁은 곳(카드·간트·칩)과 이름 옆에 태그를 이미 쓰는 곳은 그냥 Avatar.
 */
export function AvatarWithTag({ user, size = 28, badge }: { user: AvatarUser; size?: number; badge?: ReactNode }) {
  const tag = mainTag(user)
  return (
    <span className={s.avatarTag} style={{ width: Math.max(size + 18, 44) }}>
      {/* badge: 아바타 모서리에 붙는 표시 (접속 점 등) */}
      <span className={s.avatarWrap}><Avatar user={user} size={size} />{badge}</span>
      {tag && <small title={`#${tag}`}>{tag}</small>}
    </span>
  )
}

export function AvatarStack({ users, max = 4, size = 24 }: { users: AvatarUser[]; max?: number; size?: number }) {
  const shown = users.slice(0, max), rest = users.length - shown.length
  return (
    <span className={s.stack}>
      {shown.map((u, i) => <Avatar key={`${i}-${u.name}`} user={u} size={size} />)}
      {rest > 0 && <span className={cx(s.avatar, s.more)} style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}>+{rest}</span>}
    </span>
  )
}

/** 상태 점 + 이름. 노드 ID로 그리는 버전은 2단계(노드 공용)에서 이것을 감싼다 */
export function StatusBadge({ name, color }: { name: string; color: string }) {
  return <span className={s.badge} style={{ '--c': color } as CSSProperties}>{name}</span>
}

const PRIO: Record<Priority, string> = { high: '높음', mid: '보통', low: '낮음' }
export function PriorityTag({ priority }: { priority: Priority }) {
  return <span className={cx(s.prio, s[priority])}>{PRIO[priority]}</span>
}

export function DueLabel({ due, done }: { due: IsoDate | null; done?: boolean }) {
  if (!due) return null
  const tone = dueTone(due, done)
  return (
    <span className={cx(s.due, tone !== 'normal' && s[tone])} data-tone={tone}>
      <CalendarClock size={13} />{dueText(due)}
    </span>
  )
}

/** 기간 "3/14 ~ 3/20". 색은 마감 기준(DueLabel과 같음). 시작일이 없으면 마감만 */
export function PeriodLabel({ start, due, done }: { start: IsoDate | null; due: IsoDate | null; done?: boolean }) {
  if (!due) return null
  if (!start || start === due) return <DueLabel due={due} done={done} />
  const tone = dueTone(due, done)
  const md = (d: IsoDate) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
  return (
    <span className={cx(s.due, tone !== 'normal' && s[tone])} data-tone={tone} title={`${start} ~ ${due} · 마감 ${dueText(due)}`}>
      <CalendarClock size={13} />{md(start)} ~ {md(due)}
    </span>
  )
}

/** value는 0~1. null이면 하위가 없어 진행률을 셀 수 없음 → 그리지 않는다 */
export function ProgressBar({ value, width = 80 }: { value: number | null; width?: number }) {
  if (value === null) return null
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <span className={s.pwrap} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <span className={s.pbar} style={{ width }}><i style={{ width: `${pct}%` }} /></span>
      <span className={s.pct}>{pct}%</span>
    </span>
  )
}

export function Tag({ tone, children }: { tone?: 'on' | 'ok' | 'pri'; children: ReactNode }) {
  return <span className={cx(s.tag, tone && s[tone])}>{children}</span>
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className={s.kbd}>{children}</kbd>
}

/** 안 읽은 수 등. 0이면 그리지 않는다, 99 넘으면 99+ */
export function CountBadge({ count, muted }: { count: number; muted?: boolean }) {
  if (count <= 0) return null
  return <span className={cx(s.cnt, muted && s.mute)}>{count > 99 ? '99+' : count}</span>
}

export function EmptyState({ icon: Icon, text, children }: { icon?: LucideIcon; text: string; children?: ReactNode }) {
  return <div className={s.empty}>{Icon && <Icon size={26} strokeWidth={1.5} />}<span>{text}</span>{children}</div>
}
