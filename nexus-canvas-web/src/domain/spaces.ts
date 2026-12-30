// 스페이스 쓰기 동작: 만들기 · 즐겨찾기/이름/설명 · 멤버(초대·내보내기, 되돌리기)
import { useQueryClient } from '@tanstack/react-query'
import { toast } from '@/design/toast'
import { ApiError, qk, send } from './api'
import type { Space } from './types'
import { fromSpace, type SpaceDto } from './wire'

/** 서버가 준 사람이 읽을 문장(400·403·409). 서버에 닿지 못했거나 500이면 기본 문장 */
export const errorText = (e: unknown, fallback: string) => (e instanceof ApiError && e.status < 500 ? e.message : fallback)

export function useSpaceActions() {
  const qc = useQueryClient()
  const put = (p: Space) => qc.setQueryData<Space[]>(qk.spaces, (old) => (old ? (old.some((x) => x.id === p.id) ? old.map((x) => (x.id === p.id ? p : x)) : [...old, p]) : old))
  const list = () => qc.getQueryData<Space[]>(qk.spaces) ?? []
  const actions = {
    async create(input: { name: string; key: string; desc: string; members: string[] }) {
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
    async update(id: string, fields: Partial<Pick<Space, 'pinned' | 'name' | 'desc'>>) {
      const old = list().find((p) => p.id === id)
      if (old) put({ ...old, ...fields })
      try { put(fromSpace(await send<SpaceDto>('PATCH', `/spaces/${id}`, fields))) } catch (e) { if (old) put(old); toast(errorText(e, '저장하지 못했어요'), { kind: 'warn' }) }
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
