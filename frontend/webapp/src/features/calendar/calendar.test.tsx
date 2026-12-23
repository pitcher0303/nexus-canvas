// 캘린더 (가짜 API 위에서)
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/render'

describe('캘린더', () => {
  it('월 보기에 노드 막대와 Todo가 보이고, 오른쪽 패널에 오늘 할 일·밀린 할 일', async () => {
    renderRoute('/calendar')
    expect((await screen.findAllByText('실시간 채팅 기능')).length).toBeGreaterThan(0)
    const side = screen.getByRole('complementary', { name: '일정 패널' })
    expect(within(side).getAllByText('주간 회의 자료 정리').length).toBeGreaterThan(0)
    expect(within(side).getByRole('button', { name: /밀린 \d+개 오늘로/ })).toBeInTheDocument()
  })

  it('한 줄 입력으로 선택한 날에 Todo를 추가하고, 노드 필터를 끄면 막대가 사라진다', async () => {
    renderRoute('/calendar')
    await screen.findAllByText('실시간 채팅 기능')
    await userEvent.type(screen.getByLabelText('할 일 추가'), '캘린더에서 추가{Enter}')
    expect(await screen.findByText('Todo를 추가했어요: 캘린더에서 추가')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '노드' }))
    expect(screen.queryByText('실시간 채팅 기능')).not.toBeInTheDocument()
  })

  it('일 보기는 할 일 · 이날 마감 · 진행 기간 중 3열', async () => {
    renderRoute('/calendar')
    await screen.findAllByText('실시간 채팅 기능')
    await userEvent.click(screen.getByRole('button', { name: '일' }))
    expect(screen.getByRole('heading', { name: /진행 기간 중/ })).toBeInTheDocument()
    expect(screen.getAllByText(/일째/).length).toBeGreaterThan(0)
  })
})
