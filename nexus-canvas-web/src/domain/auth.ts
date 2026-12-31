// 로그인 전 화면이 쓰는 서버 API: 처음 실행 · 가입 · 외부 로그인 공급자 · 외부 계정 연결 (docs/nexus-canvas-server/backend-api.md 3-1)
import { useQuery } from '@tanstack/react-query'
import { api, send } from './api'
import type { User } from './types'
import { fromUser, type UserDto } from './wire'

export interface Provider { id: string; name: string }
/** 외부 계정으로 처음 온 사람의 공급자 값 (새 계정 만들기의 기본값) */
export interface Pending { provider: string; email: string | null; name: string | null; preferredUsername: string | null }
export interface NewAccount { loginId: string; email: string; name: string; password: string }

/** 사용자가 한 명도 없으면 true: 로그인 대신 관리자 계정 만들기 화면으로 간다 */
export const useNeedsSetup = () =>
  useQuery({ queryKey: ['auth', 'setup'], queryFn: () => api<{ needsSetup: boolean }>('/auth/setup').then((r) => r.needsSetup), staleTime: 0 })
export const useProviders = () =>
  useQuery({ queryKey: ['auth', 'providers'], queryFn: () => api<Provider[]>('/auth/providers').catch(() => [] as Provider[]) })
export const usePending = () =>
  useQuery({ queryKey: ['auth', 'pending'], queryFn: () => api<Pending>('/auth/pending'), retry: false })

const asUser = (p: Promise<UserDto>): Promise<User> => p.then(fromUser)

export const auth = {
  login: (loginId: string, password: string) => asUser(send<UserDto>('POST', '/auth/login', { loginId, password })),
  register: (a: NewAccount) => asUser(send<UserDto>('POST', '/auth/register', a)),
  /** 처음 관리자 계정. code = 서버를 시작할 때 로그에 찍힌 설정 코드 */
  setup: (code: string, a: NewAccount) => asUser(send<UserDto>('POST', '/auth/setup', { code, ...a })),
  /** 외부 계정으로 새 계정 만들기. 아이디·비밀번호 계정을 만들고 외부 계정을 연결한다 (아이디로도 로그인할 수 있다) */
  createFromPending: (a: { loginId: string; password: string; email?: string; name?: string }) => asUser(send<UserDto>('POST', '/auth/pending/create', a)),
  linkPending: (loginId: string, password: string) => asUser(send<UserDto>('POST', '/auth/pending/link', { loginId, password })),
  /** 외부 로그인 시작: 서버가 공급자 화면으로 보내고, 끝나면 redirect로 돌아온다 */
  // 돌아갈 주소는 웹앱 주소를 붙여(절대 주소) 보낸다. 공급자가 서버 주소(예: :8080)로 돌려보내도 웹앱으로 돌아오게 한다
  startOAuth: (providerId: string, redirect = '/') => {
    const back = new URL(redirect, location.origin).href
    location.href = `/api/auth/oauth2/${encodeURIComponent(providerId)}?redirect-uri=${encodeURIComponent(back)}`
  },
}
