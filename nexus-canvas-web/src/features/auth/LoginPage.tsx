// LoginPage: 아이디·비밀번호 + 서버에 설정된 외부 로그인(공급자 로고). 처음 실행이면 관리자 계정 만들기로, 외부 로그인 실패는 ?error=
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { Button } from '@/design/Button'
import { TextInput } from '@/design/inputs'
import { ApiError } from '@/domain/api'
import { auth, useNeedsSetup, useProviders } from '@/domain/auth'
import { AuthLayout } from './AuthLayout'
import { euro, OPEN_AUTH } from './authText'
import { ProviderLogo } from './providerLogos'
import s from './login.module.css'

export function LoginPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState(params.get('error') ?? '')
  const [busy, setBusy] = useState(false)
  const setup = useNeedsSetup().data
  const providers = useProviders().data ?? []
  if (setup) return <Navigate to="/setup" replace />
  const submit = async (e?: FormEvent) => {
    e?.preventDefault()
    if (!id.trim() || !pw) { setErr('아이디와 비밀번호를 입력해 주세요'); return }
    setBusy(true); setErr('')
    // 서버는 없는 아이디·비밀번호 오류·비활성 계정마다 다른 문장을 준다. 서버에 닿지 못했을 때만 기본 문장
    try { await auth.login(id.trim(), pw); navigate('/') }
    catch (e) { setErr(e instanceof ApiError && e.status === 401 ? e.message : '로그인하지 못했어요. 잠시 뒤 다시 해 주세요') }
    finally { setBusy(false) }
  }
  return (
    <AuthLayout title="로그인" lead="아이디나 외부 계정으로 로그인하세요" onSubmit={submit}>
      <label>아이디<TextInput autoComplete="username" value={id} onChange={(e) => setId(e.target.value)} /></label>
      <label>비밀번호<input className={s.pw} type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
      {err && <p role="alert" className={s.err}>{err}</p>}
      <Button type="submit" variant="primary" size="lg" loading={busy}>로그인</Button>
      {providers.length > 0 && <div className={s.or}><span>또는</span></div>}
      {providers.map((p) => <Button key={p.id} size="lg" onClick={() => auth.startOAuth(p.id)}><ProviderLogo id={p.id} name={p.name} />{p.name}{euro(p.name)} 로그인</Button>)}
      <p className={s.foot}>계정이 없나요? <Link to="/signup" state={OPEN_AUTH}>가입하기</Link></p>
    </AuthLayout>
  )
}
