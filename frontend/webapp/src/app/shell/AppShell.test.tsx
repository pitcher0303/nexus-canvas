import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/render'

describe('AppShell', () => {
  it('가짜 API의 로그인 사용자(프로브)와 프로젝트를 보여 준다', async () => {
    renderRoute('/')
    expect(await screen.findByText('프로브')).toBeInTheDocument()
    expect(await screen.findByText('Nexus 플랫폼', { selector: '[aria-label="프로젝트 전환"] span' })).toBeInTheDocument()
    expect(await screen.findByText(/노드 17개/)).toBeInTheDocument()   // p1 노드 수
  })

  it('프로젝트 전환 메뉴로 현재 프로젝트를 바꾼다', async () => {
    renderRoute('/')
    await screen.findByText('Nexus 플랫폼', { selector: '[aria-label="프로젝트 전환"] span' })
    await userEvent.click(screen.getByRole('button', { name: '프로젝트 전환' }))
    const items = screen.getAllByRole('menuitem')
    const other = items.find((b) => !b.textContent?.startsWith('NX'))!
    const label = other.textContent!
    await userEvent.click(other)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '프로젝트 전환' })).toHaveTextContent(label)
  })

  it('메뉴로 경로를 이동한다', async () => {
    const { router } = renderRoute('/')
    await userEvent.click(await screen.findByRole('link', { name: '칸반' }))
    expect(router.state.location.pathname).toBe('/kanban')
    expect(screen.getByRole('heading', { name: '칸반' })).toBeInTheDocument()
  })

  it('사이드바를 접으면 상태가 바뀌고 다시 펼 수 있다', async () => {
    renderRoute('/')
    await userEvent.click(await screen.findByRole('button', { name: '사이드바 접기' }))
    expect(screen.getByRole('button', { name: '사이드바 펼치기' })).toBeInTheDocument()
  })

  it('채팅 메뉴에 안 읽은 수(채널+스레드)를 보여 준다', async () => {
    renderRoute('/')
    const chat = await screen.findByRole('link', { name: /채팅/ })
    expect(await screen.findByText('6', { selector: 'span' })).toBeInTheDocument()   // c2 2 + th-NX-112 1 + dm-u2 1 + g-lead 2
    expect(chat).toBeInTheDocument()
  })
})
