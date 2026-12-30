// Todo 동작 (docs/nexus-canvas-web/old/react-spec/05-todo.md). 중복·기간 규칙은 domain/todoRules, 서버도 같은 규칙
import { useQueryClient } from '@tanstack/react-query'
import { addDays, format } from 'date-fns'
import { errorText, nodeIdByKey, qk, send, useMe } from '@/domain/api'
import { optimistic, patchTodos } from '@/domain/cache'
import { addTodo, isNodeKey, moveTodo, nodeIdsInText, overdueToToday, type AddResult, type NewTodoInput } from '@/domain/todoRules'
import type { ChecklistItem, IsoDate, Focus } from '@/domain/types'
import { fromFocus, type FocusAddedDto, type FocusDto } from '@/domain/wire'
import { toast } from '@/design/toast'
import { openDialog } from '@/stores/dialogs'
import { useUiStore } from '@/stores/ui'

export const todayIso = () => format(new Date(), 'yyyy-MM-dd')
export const tomorrowIso = () => format(addDays(new Date(), 1), 'yyyy-MM-dd')
/** Todo별로 마지막에 보낸 저장의 번호 (늦게 온 옛 응답을 가려내는 데 쓴다) */
const patchSeq = new Map<string, number>()

export function useTodoActions() {
  const qc = useQueryClient()
  const me = useMe().data
  const list = () => qc.getQueryData<Focus[]>(qk.focuses) ?? []
  const find = (id: string) => list().find((t) => t.id === id)
  const run = <T>(changed: Focus[], request: () => Promise<T>, removed: string[] = [], onDone?: (res: T) => void) =>
    optimistic(qc, [qk.focuses], () => patchTodos(qc, changed, removed), request, onDone)

  /** 추가. 같은 날 같은 제목의 미완료가 있으면 연결만 합치고 duplicated=true */
  async function add(input: NewTodoInput): Promise<AddResult | undefined> {
    try {
      // 제목에 #NX-12로 적은 노드는 서버가 알아보는 노드 ID로 바꿔 연결에 넣는다 (서버는 #[번호](ID) 꼴만 읽는다)
      const toId = (x: string) => (isNodeKey(x) ? nodeIdByKey(qc, x) ?? [] : x)   // 번호(NX-12)는 노드 ID로
      const body = { ...input, nodeIds: [...new Set([...(input.nodeIds ?? []), ...nodeIdsInText(input.title)].flatMap(toId))] }
      const res = await send<FocusAddedDto>('POST', '/focuses', body)
      const todo = fromFocus(res.focus)
      patchTodos(qc, [todo])
      toast(res.duplicated ? `이미 있는 Todo라 연결 노드만 합쳤어요: ${todo.title}` : `Todo를 추가했어요: ${todo.title}`,
        { kind: res.duplicated ? 'warn' : 'ok' })
      return { todo, duplicated: res.duplicated }
    } catch (e) {
      toast(errorText(e, 'Todo를 추가하지 못했어요'), { kind: 'warn' })
      return undefined
    }
  }

  /** 서버에 보내기 전에 중복인지 미리 보기 (창에서 안내용) */
  const wouldDuplicate = (input: NewTodoInput) => addTodo(list(), me?.id ?? '', input, 'preview').duplicated

  // 서버 응답으로 바꿔 넣는다 (서버가 만든 체크리스트 항목 ID 등을 받아 온다).
  // 같은 Todo에 더 새로운 저장이 이미 나갔으면 늦게 온 옛 응답은 반영하지 않는다. 반영하면 새 변경(낙관적 갱신)이 캐시에서 지워지고,
  // 그 상태를 바탕으로 만든 다음 저장이 서버의 체크리스트를 통째로 덮어써서 항목이 사라진다
  const patch = (id: string, fields: Partial<Focus>, next: Focus) => {
    const seq = (patchSeq.get(id) ?? 0) + 1
    patchSeq.set(id, seq)
    return run([next], () => send<FocusDto>('PATCH', `/focuses/${id}`, fields).then(fromFocus), [], (res) => { if (patchSeq.get(id) === seq) patchTodos(qc, [res]) })
  }

  async function toggleDone(id: string) {
    const t = find(id)
    if (t) await patch(id, { done: !t.done }, { ...t, done: !t.done })
  }
  /** 날짜 옮기기 (기간 Todo는 길이 유지) */
  async function moveTo(id: string, date: IsoDate) {
    const t = find(id)
    if (!t || t.date === date) return
    await patch(id, { date }, moveTodo(t, date))
  }

  async function setPeriod(id: string, date: IsoDate, end: IsoDate | null) {
    const t = find(id)
    if (t) await patch(id, { date, end }, { ...t, date, end: end && end > date ? end : null })
  }

  async function setTitle(id: string, title: string) {
    const t = find(id)
    if (t && title.trim() && title.trim() !== t.title) await patch(id, { title: title.trim() }, { ...t, title: title.trim() })
  }

  async function setMemo(id: string, memo: string) {
    const t = find(id)
    if (t && memo !== (t.memo ?? '')) await patch(id, { memo }, { ...t, memo })
  }

  /**
   * 체크리스트 통째로 바꾸기 (추가·체크·이름 변경·삭제·순서 모두 이것으로).
   * 함수를 넘기면 "지금 캐시의 목록"을 받아 새 목록을 만든다. 화면이 다시 그려지기 전에 Enter를 연달아 눌러도 앞의 변경이 사라지지 않는다
   */
  async function setChecklist(id: string, next: ChecklistItem[] | ((current: ChecklistItem[]) => ChecklistItem[])) {
    const t = find(id)
    if (!t) return
    const checklist = typeof next === 'function' ? next(t.checklist ?? []) : next
    await patch(id, { checklist }, { ...t, checklist })
  }

  async function setLinks(id: string, nodeIds: string[]) {
    const t = find(id)
    if (t) await patch(id, { nodeIds }, { ...t, nodeIds: [...new Set(nodeIds)] })
  }

  async function remove(id: string) {
    const t = find(id)
    if (!t) return
    const ui = useUiStore.getState()
    if (ui.peek?.kind === 'todo' && ui.peek.id === id) ui.closePeek()
    await run([], () => send('DELETE', `/focuses/${id}`), [id])
    toast(`Todo를 삭제했어요: ${t.title}`, {
      action: { label: '되돌리기', run: () => void add({ title: t.title, date: t.date, end: t.end, nodeIds: t.nodeIds }) },
    })
  }

  /** 밀린 Todo를 모두 오늘로 (기간 Todo는 길이 유지) */
  async function moveOverdueToToday() {
    const moved = overdueToToday(list(), todayIso())
    if (!moved.length) return
    await run(moved, () => send('POST', '/focuses/overdue-to-today'))
    toast(`밀린 할 일 ${moved.length}개를 오늘로 옮겼어요`, { kind: 'ok' })
  }

  return {
    add, wouldDuplicate, toggleDone, moveTo, setPeriod, setTitle, setMemo, setChecklist, setLinks, remove, moveOverdueToToday,
    open: (id: string) => useUiStore.getState().openPeek({ kind: 'todo', id }),
    openQuickAdd: (prefill: { title?: string; nodeIds?: string[]; date?: IsoDate } = {}) => openDialog('todoAdd', prefill),
    editLinks: (id: string) => openDialog('todoLinks', id),
  }
}

export type TodoActions = ReturnType<typeof useTodoActions>
