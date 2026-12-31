// 대화방을 열면서 읽음 처리할 때 메시지 조회가 멈추지 않는다 (작은 창에서 메시지가 안 보이던 문제)
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { qk, useMessages, useNotifications } from '@/domain/api'
import { useChatActions } from '@/domain/chat'
import type { Channel } from '@/domain/types'

describe('읽음 처리와 메시지 조회', () => {
  it('안 읽은 방을 열자마자 읽음 처리해도 받아 오던 메시지가 보인다', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    // 대화방 목록이 먼저 와 있고 안 읽은 메시지가 있다 → 열자마자 읽음 처리가 돈다
    qc.setQueryData(qk.channels, [{ id: 'dm-u2', type: 'dm', members: ['u1', 'u2'], unread: 1 }] as unknown as Channel[])
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    const { result } = renderHook(() => ({ messages: useMessages('dm-u2'), chat: useChatActions() }), { wrapper })
    // 메시지 조회가 도는 중에 읽음 처리 (예전에는 'channels' 앞부분이 같은 메시지 조회까지 멈췄다)
    await act(() => result.current.chat.markRead('dm-u2'))
    await waitFor(() => expect(result.current.messages.data?.map((m) => m.text)).toContain('오늘 오후 3시에 잠깐 시간 되세요?'))
    expect(qc.getQueryData<Channel[]>(qk.channels)?.[0]?.unread).toBe(0)
  })

  it('스레드를 읽으면 그 스레드를 가리키는 알림도 읽음이 된다', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const thread = { id: 'th-NX-150', type: 'thread', nodeId: 'NX-150', members: ['u1'], unread: 2 }
    qc.setQueryData(qk.channels, [thread] as unknown as Channel[])
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    const { result } = renderHook(() => ({ list: useNotifications(), chat: useChatActions() }), { wrapper })
    const forThread = () => (result.current.list.data ?? []).filter((n) => n.target.kind === 'thread' && n.target.id === 'NX-150')
    await waitFor(() => expect(forThread().some((n) => !n.read)).toBe(true))
    await act(() => result.current.chat.markRead('th-NX-150'))
    await waitFor(() => expect(forThread().every((n) => n.read)).toBe(true))
  })
})
