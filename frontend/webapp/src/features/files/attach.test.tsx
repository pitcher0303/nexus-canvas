// 첨부 파일: 채팅에서 올려 보내기 · 노드에 직접 붙이기 (가짜 API 위에서)
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/render'

const png = () => new File([new Uint8Array([137, 80, 78, 71])], '화면.png', { type: 'image/png' })
const ppt = () => new File(['slides'], '발표.pptx', { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' })

describe('첨부 파일', () => {
  it('채팅: 파일을 고르면 입력창 위에 모이고, 다 올라가면 Enter로 글과 함께 보낸다', async () => {
    renderRoute('/chat/c1')
    const r = await screen.findByRole('region', { name: '#nexus-general 대화' })
    await userEvent.upload(within(r).getByLabelText('첨부할 파일 고르기'), [png(), ppt()])
    const pending = within(r).getByLabelText('보낼 파일')
    // 다 올라가면 진행률 표시가 사라지고 크기가 보인다
    await waitFor(() => expect(within(pending).queryByRole('group', { name: /올리는 중/ })).not.toBeInTheDocument())
    expect(within(pending).getByRole('group', { name: '발표.pptx' })).toHaveTextContent('PPTX')
    await userEvent.type(within(r).getByLabelText('메시지 입력'), '시안 공유합니다{Enter}')
    await waitFor(() => expect(within(r).getByText('시안 공유합니다')).toBeInTheDocument())
    expect(within(r).queryByLabelText('보낼 파일')).not.toBeInTheDocument()
    expect(within(r).getByRole('button', { name: '화면.png 열기' })).toBeInTheDocument()
    expect(within(r).getByRole('button', { name: '발표.pptx 열기' })).toBeInTheDocument()
  })

  it('노드: 첨부 칸에 올리면 바로 붙고, 올린 사람은 뗄 수 있다', async () => {
    renderRoute('/nodes/NX-104')
    const sec = await screen.findByRole('region', { name: '첨부 파일' })
    await userEvent.upload(within(sec).getByLabelText('첨부할 파일 고르기'), ppt())
    expect(await within(sec).findByRole('button', { name: '발표.pptx 열기' })).toBeInTheDocument()
    await userEvent.click(within(sec).getByRole('button', { name: '발표.pptx 떼기' }))
    await waitFor(() => expect(within(sec).queryByRole('button', { name: '발표.pptx 열기' })).not.toBeInTheDocument())
  })
})
