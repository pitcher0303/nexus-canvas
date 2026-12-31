// 사용자 찾기 한 곳. 퇴사자(active: false)와 목록에 아예 없는 사용자(지워진 계정)를 화면이 깨지지 않게 다룬다
import type { User } from './types'

/** 목록에 없는 사용자 자리 (회색 아바타, "알 수 없는 사용자") */
export const unknownUser = (id = ''): User =>
  ({ id, loginId: '', name: '알 수 없는 사용자', role: 'user', color: '#9ca3af', tags: [], active: false, unknown: true })

/** id의 사용자. 없으면 unknownUser (undefined를 돌려주지 않는다) */
export const userById = (users: User[], id: string | null | undefined): User =>
  users.find((u) => u.id === id) ?? unknownUser(id ?? '')

/** 퇴사했는가 (지워진 계정은 퇴사가 아니라 "알 수 없음") */
export const isRetired = (u: Pick<User, 'active' | 'unknown'> | undefined) => !!u && u.active === false && !u.unknown

/** 멘션·담당자·초대처럼 고르는 목록에 넣어도 되는가 */
export const isPickable = (u: Pick<User, 'active'>) => u.active !== false

/**
 * 노드 담당자를 다시 정해야 하는가: 정해 둔 담당자가 퇴사했거나 목록에 없다. 담당자를 안 정한 노드(null)는 false.
 * 사용자 목록이 아직 안 왔으면 false (깜빡이지 않게)
 */
export const needsNewAssignee = (users: User[], assigneeId: string | null) =>
  !!assigneeId && users.length > 0 && (!users.some((u) => u.id === assigneeId) || isRetired(userById(users, assigneeId)))

/** 담당자 없는 노드로 보는가 (백로그): 안 정했거나(null) 정해 둔 사람이 퇴사했거나 목록에 없다 */
export const hasNoAssignee = (users: User[], assigneeId: string | null) => !assigneeId || needsNewAssignee(users, assigneeId)

/** 이름·아이디·태그로 찾기. 빈 검색어는 모두 */
export function matchUser(u: Pick<User, 'name' | 'loginId' | 'tags'>, q: string) {
  const query = q.trim().toLowerCase()
  return !query || [u.name, u.loginId, ...(u.tags ?? [])].some((t) => t.toLowerCase().includes(query))
}
