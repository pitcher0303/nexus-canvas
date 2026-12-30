// SetupPage (/setup): 처음 실행. 사용자가 한 명도 없을 때만 열린다. 서버 로그의 설정 코드를 넣어야 시스템 관리자 계정이 만들어진다
import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { Button } from '@/design/Button'
import { TextInput } from '@/design/inputs'
import { errorText } from '@/domain/api'
import { auth, useNeedsSetup } from '@/domain/auth'
import { AccountFields } from './AccountFields'
import { AuthLayout } from './AuthLayout'
import { accountProblem, emptyAccount } from './authText'
import s from './login.module.css'

export function SetupPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const setup = useNeedsSetup()
  const [code, setCode] = useState('')
  const [a, setA] = useState(emptyAccount)
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (setup.data === false) return <Navigate to="/login" replace />   // 이미 관리자가 있으면 로그인으로
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const problem = !code.trim() ? '설정 코드를 넣어 주세요' : accountProblem(a, confirm)
    if (problem) { setErr(problem); return }
    setBusy(true); setErr('')
    try {
      await auth.setup(code.trim(), { ...a, loginId: a.loginId.trim(), name: a.name.trim(), email: a.email.trim() })
      qc.setQueryData(['auth', 'setup'], false)
      navigate('/')
    } catch (e) { setErr(errorText(e, '관리자 계정을 만들지 못했어요')) } finally { setBusy(false) }
  }
  return (
    <AuthLayout title="관리자 계정 만들기" lead="처음 실행이에요. 서버를 시작할 때 로그에 찍힌 설정 코드를 넣고 시스템 관리자 계정을 만드세요" onSubmit={submit}>
      <label>설정 코드<TextInput className={s.code} autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="예: K7Q2M9XA" /></label>
      <AccountFields value={a} onChange={setA} confirm={confirm} onConfirm={setConfirm} />
      {err && <p role="alert" className={s.err}>{err}</p>}
      <Button type="submit" variant="primary" size="lg" loading={busy}>관리자 계정 만들기</Button>
    </AuthLayout>
  )
}
