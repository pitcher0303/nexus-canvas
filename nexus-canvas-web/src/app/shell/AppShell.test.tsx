import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/render'

describe('AppShell', () => {
  it('가짜 API의 로그인 사용자(프로브)와 스페이스를 보여 준다', async () => {
    renderRoute('/')
    expect(await screen.findByText('프로브')).toBeInTheDocument()
    expect(await screen.findByText('Nexus 플랫폼', { selector: '[aria-label="스페이스 전환"] span' })).toBeInTheDocument()
    expect(await screen.findByText(/노드 28개/)).toBeInTheDocument()   // p1 노드 수
  })

  it('내 프로필에서 태그를 추가하면 사이드바에 #태그가 보인다 (최대 3개)', async () => {
    renderRoute('/')
    await userEvent.click(await screen.findByRole('button', { name: '내 프로필 · 태그 편집' }))
    const dialog = await screen.findByRole('dialog', { name: '내 프로필' })
    const input = within(dialog).getByLabelText('태그 추가')
    await userEvent.type(input, '#선임{Enter}모바일 결재{Enter}리뷰어{Enter}')
    await userEvent.click(within(dialog).getByRole('button', { name: '저장' }))
    const me = await screen.findByRole('button', { name: '내 프로필 · 태그 편집' })
    expect(await within(me).findByText('#플랫폼팀 #선임 #모바일 결재 +1')).toBeInTheDocument()
  })

  it('스페이스 전환 메뉴로 현재 스페이스를 바꾼다', async () => {
    renderRoute('/')
    await screen.findByText('Nexus 플랫폼', { selector: '[aria-label="스페이스 전환"] span' })
    await userEvent.click(screen.getByRole('button', { name: '스페이스 전환' }))
    const items = screen.getAllByRole('menuitem')
    const other = items.find((b) => !b.textContent?.startsWith('NX'))!
    const label = other.textContent!
    await userEvent.click(other)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '스페이스 전환' })).toHaveTextContent(label)
  })

  it('메뉴로 경로를 이동한다', async () => {
    const { router } = renderRoute('/')
    await userEvent.click(await screen.findByRole('link', { name: '캔버스' }))
    expect(router.state.location.pathname).toBe('/canvas')
    expect(screen.getByRole('heading', { name: '캔버스' })).toBeInTheDocument()
  })

  it('예전 주소는 새 주소로 넘어가고 뒤의 값은 유지된다', async () => {
    const { router } = renderRoute('/schedule?tab=sprint')
    await waitFor(() => expect(router.state.location.pathname).toBe('/timeline'))
    expect(router.state.location.search).toBe('?tab=sprint')
    expect(await screen.findByRole('heading', { name: '타임라인' })).toBeInTheDocument()
  })

  it('노드 보드·칸반 예전 주소는 캔버스로 넘어간다', async () => {
    for (const old of ['/board?view=all', '/kanban?view=all']) {
      const { router, unmount } = renderRoute(old)
      await waitFor(() => expect(router.state.location.pathname).toBe('/canvas'))
      expect(router.state.location.search).toBe('?view=all')
      unmount()
    }
  })

  it('메뉴 이름은 허브 · 채팅 · 포커스 · 캔버스 · 타임라인 · 알림 · 스페이스', async () => {
    renderRoute('/')
    const nav = await screen.findByRole('link', { name: '허브' })
    const names = ['허브', '채팅', '포커스', '캔버스', '타임라인', '알림', '스페이스']
    // 채팅·알림은 뒤에 안 읽은 수가 붙는다
    for (const name of names) expect(screen.getAllByRole('link', { name: new RegExp(`^${name}`) }).length).toBeGreaterThan(0)
    expect(nav).toHaveAttribute('href', '/')
  })

  it('사이드바를 접으면 상태가 바뀌고 다시 펼 수 있다', async () => {
    renderRoute('/')
    await userEvent.click(await screen.findByRole('button', { name: '사이드바 접기' }))
    expect(screen.getByRole('button', { name: '사이드바 펼치기' })).toBeInTheDocument()
  })

  it('채팅 메뉴에 안 읽은 수(채널+스레드)를 보여 준다', async () => {
    renderRoute('/')
    const chat = await screen.findByRole('link', { name: /채팅/ })
    // c2 2 + th-NX-112 1 + dm-u2 1 + g-lead 2 + c5 3 + th-NX-150 2 + dm-u4 1 (dm-u5는 알림 꺼짐이지만 안 읽음 0)
    expect(await within(chat).findByText('12')).toBeInTheDocument()
    expect(chat).toBeInTheDocument()
  })
})
