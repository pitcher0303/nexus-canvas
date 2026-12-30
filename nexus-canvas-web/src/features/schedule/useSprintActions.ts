// 스프린트 동작: 추가 · 이름/기간 편집 · 삭제(노드 처리 선택) + 스프린트 메뉴 항목
import { useQueryClient } from '@tanstack/react-query'
import { CalendarCog, Trash2 } from 'lucide-react'
import { errorText, qk, send } from '@/domain/api'
import { patchNodes } from '@/domain/cache'
import type { Sprint } from '@/domain/types'
import { fromNode, type NodeDto } from '@/domain/wire'
import { toast } from '@/design/toast'
import type { MenuItem } from '@/shared/contextMenu'
import { create } from 'zustand'

export type SprintNodePolicy = 'keep' | 'next' | 'backlog'

/** 스프린트 창 열림 상태 (편집 / 삭제). 새 스프린트는 edit에 id 없이 */
interface SprintDialogs { edit: Partial<Sprint> & { spaceId: string } | null; remove: Sprint | null }
export const useSprintDialogs = create<SprintDialogs>()(() => ({ edit: null, remove: null }))

export function sprintMenuItems(sp: Sprint): MenuItem[] {
  return [
    { icon: CalendarCog, label: '이름·기간 편집', run: () => useSprintDialogs.setState({ edit: sp }) },
    { icon: Trash2, label: '스프린트 삭제…', danger: true, run: () => useSprintDialogs.setState({ remove: sp }) },
  ]
}

export function useSprintActions() {
  const qc = useQueryClient()
  const setList = (pid: string, fn: (old: Sprint[]) => Sprint[]) => qc.setQueryData<Sprint[]>(qk.sprints(pid), (old) => fn(old ?? []))
  return {
    async save(sp: Partial<Sprint> & { spaceId: string; name: string; start: string; end: string }) {
      try {
        const body = { name: sp.name, start: sp.start, end: sp.end }
        const res = sp.id ? await send<Sprint>('PUT', `/sprints/${sp.id}`, body) : await send<Sprint>('POST', `/spaces/${sp.spaceId}/sprints`, body)
        setList(sp.spaceId, (old) => (sp.id ? old.map((x) => (x.id === res.id ? res : x)) : [...old, res]))
        toast(sp.id ? `${res.name}을(를) 저장했어요` : `${res.name}을(를) 만들었어요`, { kind: 'ok' })
        return res
      } catch (e) { toast(errorText(e, '스프린트를 저장하지 못했어요'), { kind: 'warn' }); return undefined }
    },
    async remove(sp: Sprint, how: SprintNodePolicy) {
      try {
        const res = await send<{ changed: NodeDto[] }>('DELETE', `/sprints/${sp.id}?nodes=${how}`)
        setList(sp.spaceId, (old) => old.filter((x) => x.id !== sp.id))
        void qc.invalidateQueries({ queryKey: qk.nodes(sp.spaceId) })
        if (res?.changed) patchNodes(qc, res.changed.map(fromNode))
        toast(`${sp.name}을(를) 삭제했어요`)
      } catch (e) { toast(errorText(e, '스프린트를 삭제하지 못했어요'), { kind: 'warn' }) }
    },
  }
}
