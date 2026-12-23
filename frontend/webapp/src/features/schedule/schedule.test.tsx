// 일정관리: 간트 · 스프린트 보드 (가짜 API 위에서)
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/render'

describe('간트 범위 늘리기', () => {
  it('2주 보기에서 › 를 누르면 시작은 그대로 두고 뒤로 7일이 더해지고, 오늘로 돌아온다', async () => {
    renderRoute('/schedule')
    await screen.findByText('실시간 채팅 기능')
    await userEvent.click(screen.getByRole('button', { name: '2주' }))
    const label = () => screen.getByText(/^\d+\/\d+ ~ \d+\/\d+$/).textContent!
    const first = label()
    expect(screen.getByRole('button', { name: '오늘' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: /^뒤로 7일 더 보기/ }))
    expect(label().split(' ~ ')[0]).toBe(first.split(' ~ ')[0])
    expect(label()).not.toBe(first)
    await userEvent.click(screen.getByRole('button', { name: '오늘' }))
    expect(label()).toBe(first)
  })
})

describe('간트', () => {
  it('대표 노드 행을 보여 주고 펼치면 하위가 나오며, 일정 없는 노드는 기간 지정 버튼', async () => {
    renderRoute('/schedule')
    expect(await screen.findByText('실시간 채팅 기능')).toBeInTheDocument()
    expect(screen.queryByText('WebSocket 메시지 서버')).not.toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: '펼치기' })[0]!)
    expect(screen.getAllByText('WebSocket 메시지 서버').length).toBeGreaterThan(0)   // 왼쪽 행 + 막대
    await userEvent.click(screen.getByRole('button', { name: '일정 없음 · 눌러서 기간 지정' }))
    expect(screen.getByRole('dialog', { name: 'NX-140 기간 편집' })).toBeInTheDocument()
  })
})

describe('스프린트 보드', () => {
  it('백로그와 스프린트 컬럼, 스프린트를 지우면서 노드를 백로그로 보낸다', async () => {
    renderRoute('/schedule?tab=sprint')
    const backlog = await screen.findByRole('region', { name: '백로그' })
    expect(await within(backlog).findByText('중요 알림 메일 발송')).toBeInTheDocument()
    const s3 = screen.getByRole('region', { name: 'Sprint 3' })
    expect(within(s3).getByText('간트 / 스프린트 일정')).toBeInTheDocument()
    await userEvent.click(within(s3).getByRole('button', { name: '스프린트 메뉴' }))
    await userEvent.click(screen.getByRole('menuitem', { name: /스프린트 삭제/ }))
    const dialog = screen.getByRole('dialog', { name: 'Sprint 3 삭제' })
    await userEvent.click(within(dialog).getByRole('button', { name: '백로그로' }))
    await userEvent.click(within(dialog).getByRole('button', { name: '삭제' }))
    expect(await screen.findByText('Sprint 3을(를) 삭제했어요')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Sprint 3' })).not.toBeInTheDocument()
    expect(await within(screen.getByRole('region', { name: '백로그' })).findByText('간트 / 스프린트 일정')).toBeInTheDocument()
  })
})
