// 5단계 채팅 (가짜 API 위에서)
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { useDialogs } from '@/stores/dialogs'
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
    // 임시 메시지가 서버 응답으로 바뀌며 다시 그려지므로, 찾은 요소를 붙잡지 않고 매번 새로 찾는다
    await waitFor(() => expect(within(r).getByText('안녕하세요')).toBeInTheDocument())
    await userEvent.click(await within(r).findByRole('button', { name: /NX-103 스레드/ }))
    const th = await screen.findByRole('region', { name: 'NX-103 스레드' })
    expect(await within(th).findByText('채팅 UI 1차 구현 완료했습니다. 리뷰 부탁드려요')).toBeInTheDocument()
  })

  it('# 를 치면 노드 메뉴, Enter로 넣고 /todo 는 바로 Todo로 추가', async () => {
    renderRoute('/chat/c1')
    const input = within(await room()).getByLabelText('메시지 입력')
    await userEvent.type(input, '#NX-10')
    // 노드 목록은 스페이스 → 노드 순서로 늦게 도착한다. 그 전에는 "새 노드 만들기"만 있어 Enter가 그것을 고르므로 노드 항목을 기다린다
    expect(await within(await screen.findByRole('listbox', { name: '노드' })).findByRole('option', { name: /^NX-101 / })).toBeInTheDocument()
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

  it('다른 사람 메시지를 다른 대화방에 공유하면 원글은 그대로 남고 그 방에 공유 메시지가 생긴다', async () => {
    const { router } = renderRoute('/chat/c1')
    const r = await room()
    fireEvent.contextMenu((await within(r).findByText('오늘 스탠드업은 10시에 진행합니다')).closest('[data-message]')!)
    await userEvent.click(screen.getByRole('menuitem', { name: '다른 대화방에 공유…' }))
    const dialog = await screen.findByRole('dialog', { name: '다른 대화방에 공유' })
    await userEvent.click(within(dialog).getByRole('option', { name: '#nexus-backend' }))
    await userEvent.click(within(dialog).getByRole('button', { name: '공유' }))
    expect(within(r).getByText('오늘 스탠드업은 10시에 진행합니다')).toBeInTheDocument()
    act(() => { void router.navigate('/chat/c3') })
    const backend = await screen.findByRole('region', { name: '#nexus-backend 대화' })
    expect(await within(backend).findByText('오늘 스탠드업은 10시에 진행합니다')).toBeInTheDocument()
    expect(within(backend).getByText(/님의 메시지 공유/)).toBeInTheDocument()
  })

  it('메시지를 기존 노드에 연결하면 메시지 아래 노드 칩이 붙고 노드 상세 연결된 대화에 나온다', async () => {
    renderRoute('/chat/c1')
    const r = await room()
    fireEvent.contextMenu((await within(r).findByText('오늘 스탠드업은 10시에 진행합니다')).closest('[data-message]')!)
    await userEvent.click(screen.getByRole('menuitem', { name: '기존 노드에 연결…' }))
    const dialog = await screen.findByRole('dialog', { name: '기존 노드에 연결' })
    await userEvent.click(await within(dialog).findByRole('option', { name: /NX-104/ }))
    await userEvent.click(within(dialog).getByRole('button', { name: '연결' }))
    const chips = await within(r).findByLabelText('연결된 노드')
    expect(within(chips).getByText('NX-104')).toBeInTheDocument()
    act(() => useUiStore.getState().openPeek({ kind: 'node', id: 'NX-104' }))
    const peek = await screen.findByRole('complementary', { name: '노드 미리보기' })
    expect((await within(peek).findAllByText('오늘 스탠드업은 10시에 진행합니다')).length).toBeGreaterThan(0)
  })

  it('채팅 화면에서 노드 상세의 스레드 열기를 누르면 상세가 닫히고 옆 패널에 스레드가 열린다', async () => {
    renderRoute('/chat/c1')
    await room()
    act(() => useUiStore.getState().openPeek({ kind: 'node', id: 'NX-103' }))
    const peek = await screen.findByRole('complementary', { name: '노드 미리보기' })
    await userEvent.click(await within(peek).findByRole('button', { name: '노드 스레드' }))
    expect(await screen.findByRole('region', { name: 'NX-103 스레드' })).toBeInTheDocument()
    expect(screen.queryByRole('complementary', { name: '노드 미리보기' })).not.toBeInTheDocument()
  })

  it('아주 긴 메시지는 잘려서 보이고 [전체 보기] 창에서 끝까지 읽는다', async () => {
    renderRoute('/chat/c1')
    const r = await room()
    const long = Array.from({ length: 20 }, (_, i) => `${i + 1}번째 줄 내용입니다`).join('\n')
    await userEvent.click(within(r).getByLabelText('메시지 입력'))
    await userEvent.paste(long)
    await userEvent.keyboard('{Enter}')
    // 먼저 붙은 임시 메시지가 서버 응답으로 바뀐 뒤에 누른다 (바뀌는 순간 누르면 버튼이 새로 그려져 클릭이 사라진다)
    await waitFor(() => expect(r.querySelector('[data-message^="tmp-"]')).toBeNull())
    await userEvent.click(await within(r).findByRole('button', { name: /전체 보기/ }))
    expect(useDialogs.getState().messageView).not.toBeNull()
    const dialog = await screen.findByRole('dialog', { name: '메시지 전체 보기' }, { timeout: 10_000 })
    expect(within(dialog).getByText(/20번째 줄 내용입니다/)).toBeInTheDocument()
  })

  it('th-노드 주소는 스페이스 채널 옆에 스레드를 연다', async () => {
    const { router } = renderRoute('/chat/th-NX-112')
    expect(await screen.findByRole('region', { name: 'NX-112 스레드' })).toBeInTheDocument()
    expect(router.state.location.search).toContain('thread=NX-112')
  })
})
