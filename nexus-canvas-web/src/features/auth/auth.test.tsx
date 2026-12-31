// 로그인 전 화면: 가입 · 처음 실행(관리자 계정) · 외부 계정 연결
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@/test/setup'
import { renderRoute } from '@/test/render'
import { euro } from './authText'

const fill = async (label: string, v: string) => userEvent.type(screen.getByLabelText(label), v)

describe('허브 아이콘에서 펼쳐지는 폼', () => {
  it('처음에는 접혀 있고, 허브를 누르면 펼쳐지며 Esc로 다시 접힌다', async () => {
    renderRoute('/login')
    const hub = await screen.findByRole('button', { name: '로그인 열기' })
    expect(hub).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(hub)
    expect(hub).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(screen.getByLabelText('아이디'))
    await userEvent.keyboard('{Escape}')
    expect(hub).toHaveAttribute('aria-expanded', 'false')
  })

  it('입력칸에 포커스가 가면 펼쳐지고, 가입하기로 넘어가면 처음부터 펼쳐져 있다', async () => {
    renderRoute('/login')
    await userEvent.click(await screen.findByLabelText('아이디'))
    expect(screen.getByRole('button', { name: '로그인 열기' })).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(screen.getByRole('link', { name: '가입하기' }))
    expect(await screen.findByRole('button', { name: '가입하기 열기' })).toHaveAttribute('aria-expanded', 'true')
  })
})

describe('서버가 멈췄을 때', () => {
  it('허브를 눌러도 열리지 않고 "서버와 연결이 끊겼어요"를 알린다', async () => {
    server.use(http.get('/api/auth/setup', () => new HttpResponse(null, { status: 503 })))
    renderRoute('/login')
    expect(await screen.findByText(/서버와 연결이 끊겼어요/)).toBeInTheDocument()
    const hub = screen.getByRole('button', { name: '로그인 열기' })
    expect(hub).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(hub)
    expect(hub).toHaveAttribute('aria-expanded', 'false')
  })
})

describe('가입', () => {
  it('모든 칸을 채우면 가입하고 허브로 간다', async () => {
    const { router } = renderRoute('/signup')
    await fill('아이디', 'newbie'); await fill('이름', '새사람'); await fill('이메일', 'n@x.co')
    await fill('비밀번호', 'pw1234'); await fill('비밀번호 확인', 'pw1234')
    await userEvent.click(screen.getByRole('button', { name: '가입하기' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })

  it('비밀번호 확인이 다르면 보내지 않고 알린다', async () => {
    renderRoute('/signup')
    await fill('아이디', 'a'); await fill('이름', 'b'); await fill('이메일', 'c@d.e')
    await fill('비밀번호', 'x'); await fill('비밀번호 확인', 'y')
    await userEvent.click(screen.getByRole('button', { name: '가입하기' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('비밀번호 확인이 맞지 않아요')
  })
})

describe('처음 실행', () => {
  it('사용자가 없으면 로그인 대신 관리자 계정 만들기 화면이 나온다', async () => {
    server.use(http.get('/api/auth/setup', () => HttpResponse.json({ needsSetup: true })))
    renderRoute('/login')
    expect(await screen.findByRole('heading', { name: '관리자 계정 만들기' })).toBeInTheDocument()
    expect(screen.getByLabelText('설정 코드')).toBeInTheDocument()
  })

  it('설정 코드 없이 만들려고 하면 알린다', async () => {
    server.use(http.get('/api/auth/setup', () => HttpResponse.json({ needsSetup: true })))
    renderRoute('/setup')
    await userEvent.click(await screen.findByRole('button', { name: '관리자 계정 만들기' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('설정 코드를 넣어 주세요')
  })

  it('이미 관리자가 있으면 설정 화면은 로그인으로 넘긴다', async () => {
    const { router } = renderRoute('/setup')
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
  })
})

describe('외부 로그인', () => {
  it('공급자 버튼은 서버 목록대로 "~으로 로그인"', async () => {
    server.use(http.get('/api/auth/providers', () => HttpResponse.json([{ id: 'nexus-keycloak', name: 'Keycloak' }, { id: 'google', name: 'Google' }])))
    renderRoute('/login')
    expect(await screen.findByRole('button', { name: 'Keycloak으로 로그인' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Google로 로그인' })).toBeInTheDocument()
    expect(euro('GitLab') + euro('Okta')).toBe('으로로')
  })

  it('외부 로그인 정보가 없으면 계정 연결 화면은 다시 로그인하라고 알린다', async () => {
    renderRoute('/login/select')
    expect(await screen.findByRole('alert')).toHaveTextContent('다시 로그인해 주세요')
  })

  it('외부 계정으로 새 계정 만들기는 가입과 같은 칸을 공급자 값으로 채워 보이고, 다 보낸다', async () => {
    let sent: unknown = null
    server.use(
      http.get('/api/auth/pending', () => HttpResponse.json({ provider: 'Keycloak', email: 'kim@x.co', name: '김철수', preferredUsername: 'kim' })),
      http.post('/api/auth/pending/create', async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json({ id: 'u9', loginId: 'kim2', name: '김철수', email: 'kim@x.co', role: 'USER', tags: [], active: true }, { status: 201 })
      }),
    )
    const { router } = renderRoute('/login/select')
    await waitFor(() => expect(screen.getByLabelText('아이디')).toHaveValue('kim'))
    expect(screen.getByLabelText('이름')).toHaveValue('김철수')
    expect(screen.getByLabelText('이메일')).toHaveValue('kim@x.co')
    await userEvent.clear(screen.getByLabelText('아이디')); await fill('아이디', 'kim2')
    await fill('비밀번호', 'pw1234'); await fill('비밀번호 확인', 'pw1234')
    await userEvent.click(screen.getByRole('button', { name: '계정 만들고 시작하기' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(sent).toEqual({ loginId: 'kim2', password: 'pw1234', email: 'kim@x.co', name: '김철수' })
  })
})
