// 로그인 전 화면의 작은 도우미 (컴포넌트 파일과 나눠 둔다)
import type { NewAccount } from '@/domain/auth'

/** 인증 화면끼리 옮겨 갈 때(로그인 ↔ 가입) 폼 카드를 펼친 채로 보이려고 Link state에 넣는다 (AuthLayout이 읽는다) */
export const OPEN_AUTH = { authOpen: true }

export const emptyAccount = (): NewAccount => ({ loginId: '', email: '', name: '', password: '' })

/** 빈 칸이 있으면 안내 문장, 다 채웠으면 null (형식 검사는 서버가 한다) */
export const accountProblem = (a: NewAccount, confirm: string) =>
  !a.loginId.trim() || !a.email.trim() || !a.name.trim() || !a.password ? '모든 칸을 채워 주세요'
    : a.password !== confirm ? '비밀번호 확인이 맞지 않아요' : null

/** '으로'/'로': 받침 없음·ㄹ 받침이면 '로' (Google로, Okta로, GitLab으로, Keycloak으로). 영문은 끝 글자로 어림한다 */
export function euro(name: string) {
  const c = name.trim().at(-1) ?? ''
  const code = c.charCodeAt(0) - 0xac00
  if (code >= 0 && code < 11172) { const jong = code % 28; return jong === 0 || jong === 8 ? '로' : '으로' }
  return /[aeiouylr]/i.test(c) ? '로' : '으로'
}
