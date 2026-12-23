// 노드 화면 · 프로젝트 · 알림 · 로그인 (가짜 API 위에서)
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/render'

describe('노드 화면', () => {
  it('노드 내용과 연결된 Todo, 빵부스러기를 보여 준다', async () => {
    renderRoute('/nodes/NX-104')
    expect(await screen.findByRole('heading', { name: '# @ / 컨텍스트 메뉴' })).toBeInTheDocument()
    const side = screen.getByRole('complementary', { name: '연결된 Todo' })
    expect(await within(side).findByText('컨텍스트 메뉴 시안 확인')).toBeInTheDocument()
    expect(within(screen.getByRole('navigation', { name: '위치' })).getByText('NX-101')).toBeInTheDocument()
  })
})

describe('프로젝트', () => {
  it('새 프로젝트: 키 중복을 막고, 만들면 목록에 추가된다', async () => {
    renderRoute('/projects?new=1')
    const dialog = await screen.findByRole('dialog', { name: '새 프로젝트' })
    await userEvent.type(within(dialog).getByLabelText('이름'), '모바일 앱')
    await userEvent.type(within(dialog).getByLabelText(/^키/), 'NX')
    expect(await within(dialog).findByText('이미 쓰는 키예요')).toBeInTheDocument()
    await userEvent.clear(within(dialog).getByLabelText(/^키/))
    await userEvent.type(within(dialog).getByLabelText(/^키/), 'MOB')
    await userEvent.click(within(dialog).getByRole('button', { name: '만들기' }))
    expect(await screen.findByText('MOB · 모바일 앱 프로젝트를 만들었어요')).toBeInTheDocument()
  })
})

describe('알림', () => {
  it('알림함 필터와 설정 탭', async () => {
    renderRoute('/notifications')
    expect(await screen.findByText('NX-103 상태가 리뷰로 변경되었습니다')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /멘션 2/ }))   // n1, n4
    expect(screen.queryByText('NX-103 상태가 리뷰로 변경되었습니다')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '알림 설정' }))
    expect(screen.getByRole('switch', { name: '브라우저 알림' })).toBeChecked()
  })
})

describe('로그인', () => {
  it('틀리면 안내, 맞으면 홈으로', async () => {
    const { router } = renderRoute('/login')
    await userEvent.type(screen.getByLabelText('아이디'), 'nobody')
    await userEvent.type(screen.getByLabelText('비밀번호'), 'x')
    await userEvent.click(screen.getByRole('button', { name: '로그인' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('맞지 않아요')
    await userEvent.clear(screen.getByLabelText('아이디'))
    await userEvent.type(screen.getByLabelText('아이디'), 'probe')
    await userEvent.click(screen.getByRole('button', { name: '로그인' }))
    await screen.findByText('Nexus 플랫폼', { selector: '[aria-label="프로젝트 전환"] span' })
    expect(router.state.location.pathname).toBe('/')
  })
})
