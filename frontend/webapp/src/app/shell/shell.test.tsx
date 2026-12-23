// 3단계 앱 틀: 검색·명령 창, 작은 창, 알림 벨
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { openThread } from '@/shared/openThread'
import { renderRoute } from '@/test/render'

const ready = async (path = '/') => { const r = renderRoute(path); await screen.findByText('Nexus 플랫폼', { selector: '[aria-label="스페이스 전환"] span' }); return r }

describe('CommandPalette', () => {
  it('Ctrl+K로 열고 # 범위로 노드를 찾아 Enter로 미리보기를 연다', async () => {
    await ready()
    await userEvent.keyboard('{Control>}k{/Control}')
    const dialog = await screen.findByRole('dialog', { name: '검색·명령' })
    await userEvent.type(within(dialog).getByLabelText('검색어'), '#칸반')
    expect(await within(dialog).findByRole('option', { name: /NX-110 칸반 보드/ })).toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{Enter}')
    expect(screen.queryByRole('dialog', { name: '검색·명령' })).not.toBeInTheDocument()
    expect(await screen.findByRole('complementary', { name: '노드 미리보기' })).toBeInTheDocument()
  })

  it('입력 중이 아닐 때 > 를 누르면 명령 범위로 열리고, 명령을 실행한다', async () => {
    const { router } = await ready()
    await userEvent.keyboard('>')
    const input = await screen.findByLabelText('검색어')
    expect(input).toHaveValue('>')
    // 옛 이름(일정관리)으로 찾아도 새 이름 [타임라인] 명령이 실행된다
    await userEvent.type(input, '일정관리{Enter}')
    expect(router.state.location.pathname).toBe('/schedule')
  })
})

describe('작은 창', () => {
  it('채팅 밖에서 스레드를 열면 작은 창으로 뜨고, 최소화하면 독으로 간다', async () => {
    await ready()
    act(() => openThread('NX-103'))
    const win = await screen.findByRole('region', { name: '작은 창' })
    expect(await within(win).findByText('채팅 UI 1차 구현 완료했습니다. 리뷰 부탁드려요')).toBeInTheDocument()
    await userEvent.type(within(win).getByLabelText('메시지 입력'), '확인했어요{Enter}')
    // 낙관적 메시지가 서버 응답으로 바뀌며 다시 그려지므로, 찾은 요소가 아니라 마지막 화면으로 확인한다
    await waitFor(() => expect(within(win).getByText('확인했어요')).toBeInTheDocument())
    await userEvent.click(within(win).getByRole('button', { name: '최소화' }))
    expect(screen.queryByRole('region', { name: '작은 창' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'NX-103 스레드' }))
    expect(await screen.findByRole('region', { name: '작은 창' })).toBeInTheDocument()
  })

  it('[상위·하위 포함]을 고르면 다른 노드 스레드로 옮겨도 유지된다', async () => {
    await ready()
    act(() => openThread('NX-103'))
    const win = await screen.findByRole('region', { name: '작은 창' })
    await userEvent.click(await within(win).findByRole('button', { name: '상위·하위 포함' }))
    act(() => openThread('NX-104'))
    expect(await within(await screen.findByRole('region', { name: 'NX-104 스레드' })).findByRole('button', { name: '상위·하위 포함' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('스레드가 없는 노드는 열기만으로 만들지 않고 [스레드 시작하기]를 눌러야 생긴다', async () => {
    await ready()
    act(() => openThread('NX-104'))
    const win = await screen.findByRole('region', { name: '작은 창' })
    expect(await within(win).findByText('NX-104 스레드가 아직 없어요')).toBeInTheDocument()
    expect(within(win).queryByLabelText('메시지 입력')).not.toBeInTheDocument()
    // 노드 정보가 오기 전에는 버튼이 꺼져 있어 누르기가 무시된다. 켜질 때까지 기다린다
    const startBtn = within(win).getByRole('button', { name: '스레드 시작하기' })
    await waitFor(() => expect(startBtn).toBeEnabled())
    await userEvent.click(startBtn)
    // 스레드가 생기면 작은 창 내용이 다시 그려지므로 창을 매번 새로 찾는다
    await waitFor(() => expect(within(screen.getByRole('region', { name: '작은 창' })).getByLabelText('메시지 입력')).toBeInTheDocument())
  })
})

describe('알림 벨', () => {
  it('안 읽은 수를 보여 주고 누르면 최근 알림과 모든 알림 보기가 나온다', async () => {
    await ready()
    const bell = await screen.findByRole('button', { name: '알림 5개' })   // 안 읽은 알림 n1 n2 n4 n5 n6
    await userEvent.click(bell)
    const pop = screen.getByRole('region', { name: '최근 알림' })
    expect(within(pop).getByText('NX-103 상태가 리뷰로 변경되었습니다')).toBeInTheDocument()
    expect(within(pop).getByRole('link', { name: '모든 알림 보기' })).toHaveAttribute('href', '/notifications')
  })
})
