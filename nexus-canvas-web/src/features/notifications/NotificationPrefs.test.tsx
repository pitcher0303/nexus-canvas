// 알림 설정 서버 저장 연동 테스트 (GET/PUT /api/me/notification-preferences)
import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type { NotificationPreferencesDto } from '@/domain/wire'
import { renderRoute } from '@/test/render'
import { server } from '@/test/setup'

describe('알림 설정', () => {
  it('서버에서 내 설정을 불러와 화면에 보여 준다', async () => {
    server.use(http.get('/api/me/notification-preferences', () => HttpResponse.json<NotificationPreferencesDto>({
      browser: false, mail: true, nodeStatus: false, channelAll: true, direct: false, quiet: true, quietFrom: '23:30', quietTo: '07:15',
    })))
    renderRoute('/notifications/settings')
    await waitFor(() => expect(screen.getByRole('switch', { name: '브라우저 알림' })).toBeEnabled())
    expect(screen.getByRole('switch', { name: '브라우저 알림' })).not.toBeChecked()
    expect(screen.getByRole('switch', { name: '노드 상태 변경' })).not.toBeChecked()
    expect(screen.getByRole('switch', { name: '채널 모든 메시지' })).toBeChecked()
    expect(screen.getByRole('switch', { name: '방해 금지 시간' })).toBeChecked()
    expect(screen.getByLabelText('시작')).toHaveValue('23:30')
    expect(screen.getByLabelText('끝')).toHaveValue('07:15')
  })

  it('스위치와 방해 금지 시간을 바꾸면 서버에 저장되고 다시 열어도 유지된다', async () => {
    const sent: NotificationPreferencesDto[] = []
    server.use(http.put<never, NotificationPreferencesDto>('/api/me/notification-preferences', async ({ request }) => {
      const body = await request.json()
      sent.push(body)
      return HttpResponse.json(body)
    }))
    const { unmount } = renderRoute('/notifications/settings')
    const nodeSwitch = screen.getByRole('switch', { name: '노드 상태 변경' })
    const quietSwitch = screen.getByRole('switch', { name: '방해 금지 시간' })
    await waitFor(() => expect(nodeSwitch).toBeEnabled())

    await userEvent.click(nodeSwitch)
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]?.nodeStatus).toBe(false)

    await userEvent.click(quietSwitch)
    await waitFor(() => expect(sent).toHaveLength(2))
    expect(sent[1]?.quiet).toBe(true)

    const startInput = screen.getByLabelText('시작')
    expect(startInput).toBeEnabled()
    fireEvent.change(startInput, { target: { value: '21:30' } })
    await waitFor(() => expect(sent).toHaveLength(3))
    expect(sent[2]?.quietFrom).toBe('21:30')

    // 기본 MSW 핸들러(메모리 저장)로 다시 열어 저장 유지 확인
    unmount()
    server.resetHandlers()
    renderRoute('/notifications/settings')
    const nodeSwitch2 = screen.getByRole('switch', { name: '노드 상태 변경' })
    await waitFor(() => expect(nodeSwitch2).toBeEnabled())
    await userEvent.click(nodeSwitch2)
    await waitFor(() => expect(nodeSwitch2).not.toBeChecked())
    // 같은 세션에서 다시 렌더링하면 MSW에 저장된 값이 돌아온다
    renderRoute('/notifications/settings')
    await waitFor(() => expect(screen.getAllByRole('switch', { name: '노드 상태 변경' })[1]).not.toBeChecked())
  })

  it('저장이 실패하면 이전 값으로 되돌리고 오류 문장을 띄운다', async () => {
    server.use(http.put('/api/me/notification-preferences', () => HttpResponse.json({ message: '방해 금지 시간은 HH:mm 형식이어야 합니다' }, { status: 400 })))
    renderRoute('/notifications/settings')
    const mailSwitch = screen.getByRole('switch', { name: '중요 알림 메일' })
    await waitFor(() => expect(mailSwitch).toBeEnabled())
    expect(mailSwitch).toBeChecked()

    await userEvent.click(mailSwitch)
    expect(await screen.findByText('방해 금지 시간은 HH:mm 형식이어야 합니다')).toBeInTheDocument()
    await waitFor(() => expect(mailSwitch).toBeChecked())
  })
})
