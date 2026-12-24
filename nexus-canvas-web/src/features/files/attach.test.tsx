// 첨부 파일: 채팅에서 올려 보내기 · 노드에 직접 붙이기 (가짜 API 위에서)
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderRoute } from '@/test/render'

// jsdom의 FormData는 Node의 MSW가 multipart로 읽지 못해 업로드가 늘 실패한다 (실제 브라우저에서는 된다).
// 그래서 이 테스트에서만 네트워크 업로드를 빼고, 파일을 가짜 API 저장소에 바로 넣는다. 화면 흐름은 그대로 검사한다
vi.mock('@/features/files/upload', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/features/files/upload')>()
  const { storeUpload } = await import('@/mocks/files')
  return {
    ...real,
    uploadFile: (file: File, onProgress: (r: number) => void) => {
      onProgress(0.5)
      const done = new Promise<ReturnType<typeof storeUpload>>((resolve) => setTimeout(() => resolve(storeUpload(file)), 30))
      return { done, abort: () => {} }
    },
  }
})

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
