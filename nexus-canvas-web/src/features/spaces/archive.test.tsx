// 스페이스 보관(아래에 접어 둠) · 역할 바꾸기 · 노드 삭제와 되살리기(가짜 API가 서버와 같은 모양으로 응답)
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { api, send } from '@/domain/api'
import type { NodeChangesDto, NodeDto } from '@/domain/wire'
import { renderRoute } from '@/test/render'

describe('스페이스 보관', () => {
  it('보관하면 목록 아래 "보관한 스페이스"로 접히고 읽기 전용 안내가 보인다', async () => {
    renderRoute('/spaces')
    await userEvent.click(await screen.findByRole('button', { name: '보관' }))
    const fold = await screen.findByRole('button', { name: /보관한 스페이스 1/ })
    expect(fold).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText(/읽기만 되고 노드·대화는 바꿀 수 없어요/)).toBeInTheDocument()
    await userEvent.click(fold)
    expect(within(screen.getByRole('region', { name: '보관한 스페이스' })).getByText('보관됨')).toBeInTheDocument()
  })

  it('관리자는 멤버를 관리자로 바꿀 수 있다', async () => {
    renderRoute('/spaces')
    const members = await screen.findByRole('region', { name: '멤버' })
    expect(within(members).getAllByText('관리자')).toHaveLength(1)
    await userEvent.click((await within(members).findAllByRole('button', { name: '관리자로' }))[0]!)
    // 서버 응답을 받아 바뀔 때까지 기다린다
    await waitFor(() => expect(within(members).getAllByText('관리자')).toHaveLength(2))
  })
})

describe('노드 삭제', () => {
  it('지우면 목록에서 빠지고 휴지통에 들어가며, 하위는 한 단계 위로 올라간다. 되살리면 돌아온다', async () => {
    await send<NodeChangesDto>('DELETE', '/nodes/NX-103')
    const live = await api<NodeDto[]>('/spaces/p1/nodes')
    expect(live.some((n) => n.id === 'NX-103')).toBe(false)
    expect(live.find((n) => n.id === 'NX-104')?.parentId).toBe('NX-101')
    expect((await api<NodeDto[]>('/spaces/p1/nodes/deleted')).map((n) => n.id)).toContain('NX-103')
    const back = await send<NodeChangesDto>('POST', '/nodes/NX-103/restore')
    expect(back.updated[0]).toMatchObject({ id: 'NX-103', parentId: 'NX-101', deleted: false })
  })
})
