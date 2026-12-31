// SelectAccountPage (/login/select): 외부 계정으로 처음 온 사람이 새 계정을 만들거나 기존 계정에 연결한다 (서버 nexus.auth.pending-redirect-uri)
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/design/Button'
import { SegmentedControl } from '@/design/choice'
import { TextInput } from '@/design/inputs'
import { errorText } from '@/domain/api'
import { auth, usePending } from '@/domain/auth'
import { AuthLayout } from './AuthLayout'
import s from './login.module.css'

export function SelectAccountPage() {
  const navigate = useNavigate()
  const pending = usePending()
  const p = pending.data
  const [mode, setMode] = useState<'create' | 'link'>('create')
  const [loginId, setLoginId] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (pending.isError) return (
    <AuthLayout title="외부 계정 연결" onSubmit={(e) => e.preventDefault()}>
      <p role="alert" className={s.err}>외부 로그인 정보가 없거나 시간이 지났어요. 다시 로그인해 주세요</p>
      <p className={s.foot}><Link to="/login">로그인으로</Link></p>
    </AuthLayout>
  )
  const id = loginId || p?.preferredUsername || ''
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!id.trim() || !pw) { setErr(mode === 'link' ? '아이디와 비밀번호를 넣어 주세요' : '아이디와 비밀번호를 정해 주세요'); return }
    setBusy(true); setErr('')
    try {
      if (mode === 'create') await auth.createFromPending({ loginId: id.trim(), password: pw, email: p?.email ?? undefined, name: p?.name ?? undefined })
      else await auth.linkPending(id.trim(), pw)
      navigate('/')
    } catch (e) { setErr(errorText(e, '계정을 연결하지 못했어요')) } finally { setBusy(false) }
  }
  return (
    <AuthLayout title="외부 계정 연결" lead={p ? `${p.provider}의 ${p.name ?? p.email ?? '계정'}으로 처음 오셨어요` : '불러오는 중…'} onSubmit={submit}>
      <SegmentedControl label="연결 방법" value={mode} onChange={(v) => { setMode(v); setErr('') }} items={[['create', '새 계정 만들기'], ['link', '기존 계정에 연결']]} />
      <label>{mode === 'create' ? '쓸 아이디' : '기존 계정 아이디'}<TextInput autoComplete="username" value={id} onChange={(e) => setLoginId(e.target.value)} /></label>
      {/* 새 계정도 비밀번호를 정한다: 외부 계정 없이 아이디로도 로그인할 수 있게 */}
      <label>{mode === 'create' ? '쓸 비밀번호' : '기존 계정 비밀번호'}
        <input className={s.pw} type="password" autoComplete={mode === 'create' ? 'new-password' : 'current-password'} value={pw} onChange={(e) => setPw(e.target.value)} />
      </label>
      {mode === 'create' && <p className={s.foot}>외부 계정과 함께, 이 아이디·비밀번호로도 로그인할 수 있어요</p>}
      {err && <p role="alert" className={s.err}>{err}</p>}
      <Button type="submit" variant="primary" size="lg" loading={busy}>{mode === 'create' ? '계정 만들고 시작하기' : '연결하고 로그인'}</Button>
    </AuthLayout>
  )
}
