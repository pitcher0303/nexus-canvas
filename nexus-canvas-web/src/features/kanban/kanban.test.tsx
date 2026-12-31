// 칸반 화면 (가짜 API 위에서)
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/render'

const col = (name: string) => screen.getByRole('region', { name })

describe('칸반', () => {
  it('처음에는 전체 노드가 스테이지에 놓이고, 루트 노드만 보기로 바꾸면 하위는 빠진다', async () => {
    renderRoute('/canvas')
    expect(await within(await screen.findByRole('region', { name: '리뷰' })).findByText('채팅 화면 UI')).toBeInTheDocument()
    expect(within(col('리뷰')).getByText('카드 드래그 앤 드롭')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '루트 노드만' }))
    expect(within(col('완료')).getByText('로그인 / OAuth 연동')).toBeInTheDocument()
    expect(within(col('리뷰')).queryByText('채팅 화면 UI')).not.toBeInTheDocument()
  })

  it('스테이지를 접으면 좁은 띠로 남고 카드가 숨으며, 다시 펼칠 수 있다', async () => {
    renderRoute('/canvas')
    const review = await screen.findByRole('region', { name: '리뷰' })
    expect(await within(review).findByText('채팅 화면 UI')).toBeInTheDocument()
    await userEvent.click(within(review).getByRole('button', { name: '스테이지 접기' }))
    const folded = screen.getByRole('region', { name: '리뷰 (접힘)' })
    expect(within(folded).queryByText('채팅 화면 UI')).not.toBeInTheDocument()
    await userEvent.click(within(folded).getByRole('button', { name: '스테이지 펼치기' }))
    expect(within(col('리뷰')).getByText('채팅 화면 UI')).toBeInTheDocument()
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

  it('루트 노드만 보기에서 하위 펼치기와 스테이지 이름 바꾸기', async () => {
    renderRoute('/canvas')
    await userEvent.click(await screen.findByRole('button', { name: '루트 노드만' }))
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
