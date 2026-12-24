// 스테이지 관리에서 스테이지 색 고르기
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { projects } from '@/mocks/seed/base'
import { renderRoute } from '@/test/render'

describe('스테이지 색', () => {
  it('색 동그라미를 눌러 목록에서 고르면 저장된다', async () => {
    renderRoute('/canvas')
    await screen.findByRole('region', { name: '완료' })
    await userEvent.click(screen.getByRole('button', { name: '스테이지 관리' }))
    const dialog = screen.getByRole('dialog', { name: 'NX 스테이지 관리' })
    await userEvent.click(within(dialog).getByRole('button', { name: '진행 중 색 고르기' }))
    await userEvent.click(within(within(dialog).getByRole('radiogroup', { name: '진행 중 색' })).getByRole('radio', { name: '분홍' }))
    // 고르면 목록은 닫힌다
    expect(within(dialog).queryByRole('radiogroup')).not.toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: '저장' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'NX 스테이지 관리' })).not.toBeInTheDocument())
    expect(projects.find((p) => p.key === 'NX')!.statuses.find((st) => st.name === '진행 중')!.color).toBe('#c07595')
  })
})
