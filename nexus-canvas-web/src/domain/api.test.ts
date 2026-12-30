// 서버 통신 공통 (오류 문장·본문 없는 응답·로그인 필요)
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { server } from '@/test/setup'
import { ApiError, api, send, setUnauthorizedHandler } from './api'

afterEach(() => setUnauthorizedHandler(null))

describe('api', () => {
  it('서버가 준 message를 오류 문장으로 쓴다', async () => {
    server.use(http.get('/api/x', () => HttpResponse.json({ message: '키가 이미 있어요' }, { status: 409 })))
    const err = await api('/x').catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ status: 409, message: '키가 이미 있어요' })
  })

  it('message가 없는 오류는 요청과 상태 코드를 문장으로 쓴다', async () => {
    server.use(http.get('/api/x', () => new HttpResponse('boom', { status: 500 })))
    await expect(api('/x')).rejects.toMatchObject({ status: 500, message: 'GET /x → 500' })
  })

  it('본문이 없는 204 응답도 오류 없이 끝난다 (POST·PUT·DELETE)', async () => {
    server.use(
      http.post('/api/auth/logout', () => new HttpResponse(null, { status: 204 })),
      http.put('/api/channels/c1/members', () => new HttpResponse(null, { status: 204 })),
      http.delete('/api/messages/m1', () => new HttpResponse(null, { status: 204 })),
    )
    await expect(send('POST', '/auth/logout')).resolves.toBeUndefined()
    await expect(send('PUT', '/channels/c1/members', { memberIds: [] })).resolves.toBeUndefined()
    await expect(send('DELETE', '/messages/m1')).resolves.toBeUndefined()
  })

  it('401이면 로그인이 필요하다고 알린다', async () => {
    const need = vi.fn()
    setUnauthorizedHandler(need)
    server.use(http.get('/api/me', () => HttpResponse.json({ message: '로그인이 필요합니다' }, { status: 401 })))
    await expect(api('/me')).rejects.toMatchObject({ status: 401, message: '로그인이 필요합니다' })
    expect(need).toHaveBeenCalledTimes(1)
  })

  it('로그인 요청의 401은 로그인 화면으로 다시 보내지 않는다 (아이디·비밀번호가 틀린 것)', async () => {
    const need = vi.fn()
    setUnauthorizedHandler(need)
    server.use(http.post('/api/auth/login', () => HttpResponse.json({ message: '비밀번호가 맞지 않습니다' }, { status: 401 })))
    await expect(send('POST', '/auth/login', { loginId: 'a', password: 'b' })).rejects.toMatchObject({ message: '비밀번호가 맞지 않습니다' })
    expect(need).not.toHaveBeenCalled()
  })
})
