// 홈 (가짜 API 위에서)
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/render'

describe('홈', () => {
  it('즐겨찾기 먼저 목록을 보여 주고, 다른 스페이스를 누르면 오른쪽 요약이 바뀐다', async () => {
    renderRoute('/')
    const list = await screen.findByRole('complementary', { name: '스페이스 목록' })
    expect(await within(list).findByText('⭐ 즐겨찾기')).toBeInTheDocument()
    const summary = screen.getByRole('region', { name: '스페이스 요약' })
    expect(await within(summary).findByRole('heading', { name: 'Nexus 플랫폼' })).toBeInTheDocument()
    await userEvent.click(within(list).getByText('사내 포털 개편'))
    expect(await within(summary).findByRole('heading', { name: '사내 포털 개편' })).toBeInTheDocument()
  })

  it('별을 누르면 즐겨찾기가 바뀐다', async () => {
    renderRoute('/')
    const list = await screen.findByRole('complementary', { name: '스페이스 목록' })
    const stars = await within(list).findAllByRole('button', { name: '즐겨찾기' })
    await userEvent.click(stars[0]!)
    // findAll은 1개만 찾아도 바로 끝나므로, 저장이 반영돼 3개가 될 때까지 기다린다
    await waitFor(() => expect(within(list).getAllByRole('button', { name: '즐겨찾기 해제' })).toHaveLength(3))
  })
})
