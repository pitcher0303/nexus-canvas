// 스테이지 편집 결과를 서버의 의도 단위 호출(추가·수정·완료·삭제·자리)로 나눠 보낸다.
// 서버는 스테이지를 통째로 바꾸는 API가 없다 (domain-model.md 4.2). 하나씩 차례로 보내고 마지막 응답의 스페이스를 돌려준다.
import { send } from './api'
import type { Space, Stage } from './types'
import { fromSpace, type SpaceDto } from './wire'

const changed = (a: Stage, b: Stage) => a.name.trim() !== b.name.trim() || (a.color ?? '') !== (b.color ?? '')

/** before = 서버가 아는 스테이지(화면에 보이는 색 포함), after = 편집한 목록. 바뀐 것이 없으면 undefined */
export async function saveStages(spaceId: string, before: Stage[], after: Stage[]): Promise<Space | undefined> {
  const base = `/spaces/${spaceId}/stages`
  let space: Space | undefined
  const call = async (method: 'POST' | 'PATCH' | 'DELETE', path: string, body?: unknown) => (space = fromSpace(await send<SpaceDto>(method, path, body)))
  const known = new Set(before.map((b) => b.id))
  const real = new Map(after.map((a) => [a.id, a.id]))   // 편집 중 id → 서버 id (새 스테이지는 추가한 뒤에 정해진다)
  for (const a of after.filter((x) => !known.has(x.id))) {   // 1) 추가 (맨 뒤에 붙는다)
    const next = await call('POST', base, { name: a.name.trim(), color: a.color })
    real.set(a.id, next.stages.at(-1)!.id)
  }
  for (const a of after.filter((x) => known.has(x.id))) {   // 2) 이름·색
    if (changed(before.find((b) => b.id === a.id)!, a)) await call('PATCH', `${base}/${a.id}`, { name: a.name.trim(), color: a.color ?? '' })
  }
  // 3) 새로 완료로 정한 스테이지. 완료 스테이지는 여러 개일 수 있고 하나 이상 남아야 해서, 켜기는 삭제·끄기보다 먼저 한다
  const wasDone = (a: Stage) => !!before.find((b) => b.id === a.id)?.done
  for (const a of after.filter((x) => x.done && !wasDone(x))) await call('PATCH', `${base}/${real.get(a.id)}`, { done: true })
  // 4) 삭제 (노드는 서버가 첫 스테이지로, 완료 스테이지였으면 남은 완료 스테이지로)
  for (const b of before.filter((x) => !after.some((a) => a.id === x.id))) await call('DELETE', `${base}/${b.id}`)
  for (const a of after.filter((x) => !x.done && wasDone(x))) await call('PATCH', `${base}/${a.id}`, { done: false })   // 5) 완료 풀기
  let order = (space?.stages ?? before).map((s) => s.id)
  const target = after.map((a) => real.get(a.id)!)
  for (const [i, id] of target.entries()) {   // 6) 자리
    if (order[i] === id) continue
    await call('PATCH', `${base}/${id}`, { position: i })
    order = order.filter((x) => x !== id); order.splice(i, 0, id)
  }
  return space
}
