// 스테이지 편집 → 서버의 추가·수정·삭제·자리 호출 (가짜 API가 서버와 같은 규칙으로 응답한다)
import { describe, expect, it } from 'vitest'
import { api, send } from './api'
import { saveStages } from './stageSave'
import type { Node, Stage } from './types'
import { fromSpace, type SpaceDto } from './wire'

const load = async () => (await api<SpaceDto[]>('/spaces')).map(fromSpace).find((s) => s.id === 'p1')!

describe('saveStages', () => {
  it('바뀐 것이 없으면 아무것도 보내지 않는다', async () => {
    const space = await load()
    expect(await saveStages(space.id, space.stages, space.stages.map((s) => ({ ...s })))).toBeUndefined()
  })

  it('이름·완료·새 스테이지·순서를 한꺼번에 바꾼다', async () => {
    const space = await load()
    const [todo, doing, review, done] = space.stages as [Stage, Stage, Stage, Stage]
    const after: Stage[] = [doing, { id: 'new-1', name: ' 검토 ' }, { ...todo, name: '백로그' }, { ...review, done: true }, { ...done, done: false }]
    const saved = await saveStages(space.id, space.stages, after)
    expect(saved?.stages.map((s) => s.name)).toEqual(['진행 중', '검토', '백로그', '리뷰', '완료'])
    expect(saved?.stages.filter((s) => s.done).map((s) => s.name)).toEqual(['리뷰'])
  })

  it('완료 스테이지를 여러 개 둘 수 있고, 완료 스테이지를 지우면 노드는 남은 완료 스테이지로 간다', async () => {
    const space = await load()
    const doneNodes = (await api<Node[]>('/spaces/p1/nodes')).filter((n) => n.stageId === 'done').map((n) => n.id)
    const two = await saveStages(space.id, space.stages, space.stages.map((s) => (s.id === 'review' ? { ...s, done: true } : s)))
    expect(two?.stages.filter((s) => s.done).map((s) => s.id)).toEqual(['review', 'done'])
    await saveStages(space.id, two!.stages, two!.stages.filter((s) => s.id !== 'done'))
    const after = await api<Node[]>('/spaces/p1/nodes')
    expect(after.filter((n) => doneNodes.includes(n.id)).every((n) => n.stageId === 'review')).toBe(true)
  })

  it('마지막 완료 스테이지는 풀 수 없다 (가짜 API도 서버처럼 400)', async () => {
    await expect(send('PATCH', '/spaces/p1/stages/done', { done: false })).rejects.toThrow()
  })

  it('스테이지를 지우면 그 스테이지의 노드는 첫 스테이지로 옮겨진다', async () => {
    const space = await load()
    const before = (await api<Node[]>('/spaces/p1/nodes')).filter((n) => n.stageId === 'doing').map((n) => n.id)
    expect(before.length).toBeGreaterThan(0)
    await saveStages(space.id, space.stages, space.stages.filter((s) => s.id !== 'doing'))
    const after = await api<Node[]>('/spaces/p1/nodes')
    expect(after.filter((n) => before.includes(n.id)).every((n) => n.stageId === 'todo')).toBe(true)
  })
})
