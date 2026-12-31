// 로그인 전 화면이 쓰는 서버 API: 처음 실행 · 가입 · 외부 로그인 공급자 · 외부 계정 연결 (docs/nexus-canvas-server/backend-api.md 3-1)
import { useQuery } from '@tanstack/react-query'
import { api, ApiError, send } from './api'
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
/** 서버 상태를 확인하는 간격 (로그인 전 화면) */
export const SERVER_CHECK_MS = 5000
/** 서버에 닿지 못한 오류인가: 연결 실패(fetch 오류)나 5xx(개발 서버 프록시가 서버를 못 찾을 때 포함). 4xx는 서버가 응답한 것이다 */
export const isServerDown = (e: unknown) => !(e instanceof ApiError) || e.status >= 500
/** 서버가 응답하는가. 로그인 없이 부를 수 있는 `/auth/setup`을 5초마다 부른다. 첫 응답 전에는 응답하는 것으로 본다.
 *  오류를 던지지 않고 true/false를 데이터로 돌려준다: 한 번도 성공하지 못한 조회는 다시 부를 때마다 오류 상태가 잠깐 풀려
 *  (React Query가 pending으로 되돌린다) 멈춤·정상이 깜빡였다. 데이터는 다시 부르는 동안에도 앞의 값을 유지한다 */
export function useServerUp() {
  const q = useQuery({
    queryKey: ['auth', 'health'], refetchInterval: SERVER_CHECK_MS, retry: false, staleTime: 0,
    queryFn: () => api<unknown>('/auth/setup').then(() => true, (e: unknown) => !isServerDown(e)),
  })
  return q.data ?? true
}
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
