// 채팅의 "이 메시지로 노드 만들기" (가짜 API 위에서)
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/render'

describe('메시지로 노드 만들기', () => {
  it('만들면 그 방에 "… 메시지로 노드를 만들었습니다"가 남는다', async () => {
    renderRoute('/chat/c1')
    const room = await screen.findByRole('region', { name: '#nexus-general 대화' })
    const msg = (await within(room).findByText('오늘 스탠드업은 10시에 진행합니다')).closest('[data-message]') as HTMLElement
    await userEvent.click(within(msg).getByRole('button', { name: '이 메시지로 노드 만들기' }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: '만들기' }))
    expect(await within(room).findByText(/'오늘 스탠드업은 10시에 진행합니다' 메시지로/)).toBeInTheDocument()
  })
})
