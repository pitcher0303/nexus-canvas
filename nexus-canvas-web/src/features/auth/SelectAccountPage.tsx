// SelectAccountPage (/login/select): 외부 계정으로 처음 온 사람이 새 계정을 만들거나 기존 계정에 연결한다 (서버 nexus.auth.pending-redirect-uri)
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/design/Button'
import { SegmentedControl } from '@/design/choice'
import { TextInput } from '@/design/inputs'
import { errorText } from '@/domain/api'
import { auth, usePending, type NewAccount } from '@/domain/auth'
import { AccountFields } from './AccountFields'
import { AuthLayout } from './AuthLayout'
import { accountProblem, OPEN_AUTH } from './authText'
import s from './login.module.css'

export function SelectAccountPage() {
  const navigate = useNavigate()
  const pending = usePending()
  const p = pending.data
  const [mode, setMode] = useState<'create' | 'link'>('create')
  // 새 계정: 가입 화면과 같은 칸(아이디·이름·이메일·비밀번호·확인). 고치기 전에는 공급자 값으로 채워 보인다
  const [edited, setEdited] = useState<NewAccount | null>(null)
  const account: NewAccount = edited ?? { loginId: p?.preferredUsername ?? '', name: p?.name ?? '', email: p?.email ?? '', password: '' }
  const [confirm, setConfirm] = useState('')
  // 기존 계정에 연결: 그 계정의 아이디·비밀번호
  const [loginId, setLoginId] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (pending.isError) return (
    <AuthLayout title="외부 계정 연결" defaultOpen onSubmit={(e) => e.preventDefault()}>
      <p role="alert" className={s.err}>외부 로그인 정보가 없거나 시간이 지났어요. 다시 로그인해 주세요</p>
      <p className={s.foot}><Link to="/login" state={OPEN_AUTH}>로그인으로</Link></p>
    </AuthLayout>
  )
  const id = loginId || p?.preferredUsername || ''
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const problem = mode === 'create' ? accountProblem(account, confirm) : !id.trim() || !pw ? '아이디와 비밀번호를 넣어 주세요' : null
    if (problem) { setErr(problem); return }
    setBusy(true); setErr('')
    try {
      if (mode === 'create') await auth.createFromPending({ loginId: account.loginId.trim(), password: account.password, email: account.email.trim(), name: account.name.trim() })
      else await auth.linkPending(id.trim(), pw)
      navigate('/')
    } catch (e) { setErr(errorText(e, '계정을 연결하지 못했어요')) } finally { setBusy(false) }
  }
  return (
    <AuthLayout title="외부 계정 연결" lead={p ? `${p.provider}의 ${p.name ?? p.email ?? '계정'}으로 처음 오셨어요` : '불러오는 중…'} onSubmit={submit}>
      <SegmentedControl label="연결 방법" value={mode} onChange={(v) => { setMode(v); setErr('') }} items={[['create', '새 계정 만들기'], ['link', '기존 계정에 연결']]} />
      {mode === 'create' ? <>
        <AccountFields value={account} onChange={setEdited} confirm={confirm} onConfirm={setConfirm} />
        <p className={s.foot}>외부 계정과 함께, 이 아이디·비밀번호로도 로그인할 수 있어요</p>
      </> : <>
        <label>기존 계정 아이디<TextInput autoComplete="username" value={id} onChange={(e) => setLoginId(e.target.value)} /></label>
        <label>기존 계정 비밀번호<input className={s.pw} type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
      </>}
      {err && <p role="alert" className={s.err}>{err}</p>}
      <Button type="submit" variant="primary" size="lg" loading={busy}>{mode === 'create' ? '계정 만들고 시작하기' : '연결하고 로그인'}</Button>
    </AuthLayout>
  )
}
