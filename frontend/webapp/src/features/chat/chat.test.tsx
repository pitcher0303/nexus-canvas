// 5단계 채팅 (가짜 API 위에서)
import { act, fireEvent, screen, within } from '@testing-library/react'
import { useUiStore } from '@/stores/ui'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/render'

const room = () => screen.findByRole('region', { name: '#nexus-general 대화' })

describe('채팅', () => {
  it('첫 채널로 열리고, Enter로 보내며, 노드를 처음 언급한 메시지 아래 스레드 링크', async () => {
    const { router } = renderRoute('/chat')
    const r = await room()
    expect(router.state.location.pathname).toBe('/chat/c1')
    expect(await within(r).findByText('오늘 스탠드업은 10시에 진행합니다')).toBeInTheDocument()
    await userEvent.type(within(r).getByLabelText('메시지 입력'), '안녕하세요{Enter}')
    expect(await within(r).findByText('안녕하세요')).toBeInTheDocument()
    await userEvent.click(await within(r).findByRole('button', { name: /NX-103 스레드/ }))
    const th = await screen.findByRole('region', { name: 'NX-103 스레드' })
    expect(await within(th).findByText('채팅 UI 1차 구현 완료했습니다. 리뷰 부탁드려요')).toBeInTheDocument()
  })

  it('# 를 치면 노드 메뉴, Enter로 넣고 /todo 는 바로 Todo로 추가', async () => {
    renderRoute('/chat/c1')
    const input = within(await room()).getByLabelText('메시지 입력')
    await userEvent.type(input, '#NX-10')
    expect(await screen.findByRole('listbox', { name: '노드' })).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    expect(input).toHaveValue('#NX-101 ')
    await userEvent.clear(input)
    await userEvent.type(input, '/todo 회의 준비{Enter}')
    expect(await screen.findByText('Todo를 추가했어요: 회의 준비')).toBeInTheDocument()
  })

  it('목록 우클릭 메뉴로 1:1 대화를 숨기고 되돌린다', async () => {
    renderRoute('/chat/c1')
    const list = await screen.findByRole('navigation', { name: '대화 목록' })
    const item = (await within(list).findByText('이서연')).closest('[data-room]')!
    fireEvent.contextMenu(item)
    await userEvent.click(screen.getByRole('menuitem', { name: '숨기기' }))
    expect(within(list).queryByText('이서연')).not.toBeInTheDocument()
    await userEvent.click(await screen.findByRole('button', { name: '되돌리기' }))
    expect(await within(list).findByText('이서연')).toBeInTheDocument()
  })

  it('숨긴 대화는 목록 맨 아래 "숨긴 대화"를 펼쳐 다시 보이게 할 수 있다', async () => {
    renderRoute('/chat/c1')
    const list = await screen.findByRole('navigation', { name: '대화 목록' })
    fireEvent.contextMenu((await within(list).findByText('나와의 대화')).closest('[data-room]')!)
    await userEvent.click(screen.getByRole('menuitem', { name: '숨기기' }))
    await userEvent.click(await within(list).findByRole('button', { name: /숨긴 대화 1/ }))
    await userEvent.click(await within(list).findByRole('button', { name: '나와의 대화 다시 보이기' }))
    expect(within(list).queryByRole('button', { name: /숨긴 대화/ })).not.toBeInTheDocument()
    expect(within(list).getByText('나와의 대화')).toBeInTheDocument()
  })

  it('다른 사람 메시지도 다른 대화방으로 옮기면 원래 방에서 빠지고 안내가 남는다', async () => {
    renderRoute('/chat/c1')
    const r = await room()
    const msg = (await within(r).findByText(/칸반 쪽은/)).closest('[data-message]')!
    // 다른 사람(박지훈 등)이 쓴 메시지에도 옮기기 메뉴가 있다
    fireEvent.contextMenu((await within(r).findByText('오늘 스탠드업은 10시에 진행합니다')).closest('[data-message]')!)
    expect(screen.getByRole('menuitem', { name: '다른 대화방으로 옮기기…' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    fireEvent.contextMenu(msg)
    await userEvent.click(screen.getByRole('menuitem', { name: '다른 대화방으로 옮기기…' }))
    const dialog = await screen.findByRole('dialog', { name: '다른 대화방으로 옮기기' })
    await userEvent.click(within(dialog).getByRole('option', { name: '#nexus-backend' }))
    await userEvent.click(within(dialog).getByRole('button', { name: '옮기기' }))
    expect(await within(r).findByText(/메시지를 #nexus-backend\(으\)로 옮겼습니다/)).toBeInTheDocument()
    expect(within(r).queryByText(/칸반 쪽은/)).not.toBeInTheDocument()
  })

  it('채팅 화면에서 노드 상세의 스레드 열기를 누르면 상세가 닫히고 옆 패널에 스레드가 열린다', async () => {
    renderRoute('/chat/c1')
    await room()
    act(() => useUiStore.getState().openPeek({ kind: 'node', id: 'NX-103' }))
    const peek = await screen.findByRole('complementary', { name: '노드 미리보기' })
    await userEvent.click(within(peek).getByRole('button', { name: '노드 스레드' }))
    expect(await screen.findByRole('region', { name: 'NX-103 스레드' })).toBeInTheDocument()
    expect(screen.queryByRole('complementary', { name: '노드 미리보기' })).not.toBeInTheDocument()
  })

  it('th-노드 주소는 프로젝트 채널 옆에 스레드를 연다', async () => {
    const { router } = renderRoute('/chat/th-NX-112')
    expect(await screen.findByRole('region', { name: 'NX-112 스레드' })).toBeInTheDocument()
    expect(router.state.location.search).toContain('thread=NX-112')
  })
})
