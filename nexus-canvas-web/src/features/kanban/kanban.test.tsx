// 칸반 화면 (가짜 API 위에서)
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/render'

const col = (name: string) => screen.getByRole('region', { name })

describe('칸반', () => {
  it('루트 노드만 보기에서 스테이지에 루트 노드가 놓이고, 전체 보기로 바꾸면 하위도 보인다', async () => {
    renderRoute('/canvas')
    expect(await within(await screen.findByRole('region', { name: '완료' })).findByText('로그인 / OAuth 연동')).toBeInTheDocument()
    expect(within(col('리뷰')).queryByText('채팅 화면 UI')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '전체 노드' }))
    expect(within(col('리뷰')).getByText('채팅 화면 UI')).toBeInTheDocument()
    expect(within(col('리뷰')).getByText('카드 드래그 앤 드롭')).toBeInTheDocument()
  })

  it('담당자·검색 필터와 필터 지우기', async () => {
    renderRoute('/canvas')
    await screen.findByRole('region', { name: '완료' })
    await userEvent.click(screen.getByRole('button', { name: '전체 노드' }))
    await userEvent.type(screen.getByLabelText('노드 찾기'), '드래그')
    expect(screen.getAllByText(/드래그/).length).toBeGreaterThan(0)
    expect(screen.queryByText('채팅 화면 UI')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /필터 1개 지우기/ }))
    expect(screen.getByText('채팅 화면 UI')).toBeInTheDocument()
  })

  it('하위 펼치기와 스테이지 이름 바꾸기', async () => {
    renderRoute('/canvas')
    const doing = await screen.findByRole('region', { name: '진행 중' })
    await userEvent.click((await within(doing).findAllByRole('button', { name: '하위 3' }))[0]!)
    expect(within(doing).getByText('WebSocket 메시지 서버')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '스테이지 관리' }))
    const dialog = screen.getByRole('dialog', { name: 'NX 스테이지 관리' })
    const name = within(dialog).getByLabelText('스테이지 3 이름')
    await userEvent.clear(name)
    await userEvent.type(name, '검토')
    await userEvent.click(within(dialog).getByRole('button', { name: '저장' }))
    expect(await screen.findByRole('region', { name: '검토' })).toBeInTheDocument()
  })
})
