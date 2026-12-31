// 스페이스 쓰기 동작: 만들기 · 즐겨찾기/이름/설명 · 멤버(초대·내보내기, 되돌리기)
import { useQueryClient } from '@tanstack/react-query'
import { toast } from '@/design/toast'
import { ApiError, errorText, qk, send } from './api'
import type { Space, SpaceRole } from './types'
import { fromSpace, type SpaceDto } from './wire'

export function useSpaceActions() {
  const qc = useQueryClient()
  const put = (p: Space) => qc.setQueryData<Space[]>(qk.spaces, (old) => (old ? (old.some((x) => x.id === p.id) ? old.map((x) => (x.id === p.id ? p : x)) : [...old, p]) : old))
  const list = () => qc.getQueryData<Space[]>(qk.spaces) ?? []
  const actions = {
    /** openToAll: 전체 공개(모든 사용자가 멤버). 전역 관리자만 켤 수 있다 (아니면 서버가 403) */
    async create(input: { name: string; key: string; desc: string; members: string[]; openToAll?: boolean }) {
      try {
        const { members, ...rest } = input
        const p = fromSpace(await send<SpaceDto>('POST', '/spaces', { ...rest, memberIds: members }))
        put(p)
        void qc.invalidateQueries({ queryKey: qk.channels })
        toast(`${p.key} · ${p.name} 스페이스를 만들었어요`, { kind: 'ok' })
        return p
      } catch (e) {
        toast(e instanceof ApiError && e.status === 409 ? '이미 쓰는 키예요' : errorText(e, '스페이스를 만들지 못했어요'), { kind: 'warn' })
        return undefined
      }
    },
    /** 전체 공개로 바꾼다 (스페이스 관리자이면서 전역 관리자). 켜면 끌 수 없다. 응답에는 새로 들어온 멤버 전부가 있다 */
    async openToAll(id: string) {
      try {
        const p = fromSpace(await send<SpaceDto>('PATCH', `/spaces/${id}`, { openToAll: true }))
        put(p)
        void qc.invalidateQueries({ queryKey: qk.channels })
        toast(`${p.key} 스페이스를 전체 공개로 바꿨어요`, { kind: 'ok' })
      } catch (e) { toast(errorText(e, '전체 공개로 바꾸지 못했어요'), { kind: 'warn' }) }
    },
    async update(id: string, fields: Partial<Pick<Space, 'pinned' | 'name' | 'desc'>>) {
      const old = list().find((p) => p.id === id)
      if (old) put({ ...old, ...fields })
      try { put(fromSpace(await send<SpaceDto>('PATCH', `/spaces/${id}`, fields))) } catch (e) { if (old) put(old); toast(errorText(e, '저장하지 못했어요'), { kind: 'warn' }) }
    },
    /** 멤버 역할 바꾸기 (관리자만). 마지막 관리자를 멤버로 바꾸면 서버가 400 */
    async setRole(id: string, userId: string, role: SpaceRole) {
      try { put(fromSpace(await send<SpaceDto>('PATCH', `/spaces/${id}/members/${userId}`, { role }))) }
      catch (e) { toast(errorText(e, '역할을 바꾸지 못했어요'), { kind: 'warn' }) }
    },
    /** 보관(읽기 전용) / 보관 해제 (관리자만) */
    async setArchived(id: string, archived: boolean) {
      try {
        const p = fromSpace(await send<SpaceDto>(archived ? 'PUT' : 'DELETE', `/spaces/${id}/archive`))
        put(p)
        toast(archived ? `${p.key} 스페이스를 보관했어요 (읽기 전용)` : `${p.key} 스페이스를 다시 열었어요`, { kind: 'ok' })
      } catch (e) { toast(errorText(e, archived ? '보관하지 못했어요' : '보관을 풀지 못했어요'), { kind: 'warn' }) }
    },
    async setMembers(id: string, members: string[], undoText?: string) {
      const old = list().find((p) => p.id === id)
      if (!old) return
      put({ ...old, members })
      try {
        put(fromSpace(await send<SpaceDto>('PUT', `/spaces/${id}/members`, { memberIds: members })))
        void qc.invalidateQueries({ queryKey: qk.channels })
        if (undoText) toast(undoText, { action: { label: '되돌리기', run: () => void actions.setMembers(id, old.members) } })
      } catch (e) { put(old); toast(errorText(e, '멤버를 바꾸지 못했어요'), { kind: 'warn' }) }
    },
  }
  return actions
}
