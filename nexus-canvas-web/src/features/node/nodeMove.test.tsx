// 우클릭 "상위 노드 바꾸기…": 같은 스페이스의 노드를 골라 그 하위로 옮긴다 (가짜 API 위에서)
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/render'
describe('상위 노드 바꾸기', () => {
  it('자기 자신은 고를 수 없고, 루트 노드로 옮기면 다음부터 그 선택지가 사라진다', async () => {
    renderRoute('/timeline')
    await screen.findByText('실시간 채팅 기능')
    await userEvent.click(screen.getAllByRole('button', { name: '펼치기' })[0]!)
    const row = (await screen.findAllByText('WebSocket 메시지 서버'))[0]!
    fireEvent.contextMenu(row)
    await userEvent.click(await screen.findByRole('menuitem', { name: '상위 노드 바꾸기…' }))
    let dialog = await screen.findByRole('dialog', { name: '상위 노드 바꾸기' })
    const self = within(dialog).getAllByRole('option').find((o) => o.textContent?.includes('WebSocket 메시지 서버'))!
    expect(self).toHaveAttribute('aria-disabled', 'true')
    expect(within(dialog).getByRole('button', { name: '옮기기' })).toBeDisabled()
    await userEvent.click(within(dialog).getByRole('option', { name: /루트 노드로/ }))
    await userEvent.click(within(dialog).getByRole('button', { name: '옮기기' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '상위 노드 바꾸기' })).not.toBeInTheDocument())
    await waitFor(() => {
      fireEvent.contextMenu((screen.getAllByText('WebSocket 메시지 서버')[0])!)
    })
    await userEvent.click(await screen.findByRole('menuitem', { name: '상위 노드 바꾸기…' }))
    dialog = await screen.findByRole('dialog', { name: '상위 노드 바꾸기' })
    expect(within(dialog).queryByRole('option', { name: /루트 노드로/ })).not.toBeInTheDocument()
  })
})
