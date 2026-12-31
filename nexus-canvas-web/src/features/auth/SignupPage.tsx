// SignupPage (/signup): 누구나 가입한다. 가입하면 로그인된 상태로 허브로 간다. 처음 실행이면 관리자 계정 만들기로
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { Button } from '@/design/Button'
import { errorText } from '@/domain/api'
import { auth, useNeedsSetup } from '@/domain/auth'
import { AccountFields } from './AccountFields'
import { AuthLayout } from './AuthLayout'
import { accountProblem, emptyAccount, OPEN_AUTH } from './authText'
import s from './login.module.css'

export function SignupPage() {
  const navigate = useNavigate()
  const [a, setA] = useState(emptyAccount)
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (useNeedsSetup().data) return <Navigate to="/setup" replace />
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const problem = accountProblem(a, confirm)
    if (problem) { setErr(problem); return }
    setBusy(true); setErr('')
    try { await auth.register({ ...a, loginId: a.loginId.trim(), name: a.name.trim(), email: a.email.trim() }); navigate('/') }
    catch (e) { setErr(errorText(e, '가입하지 못했어요. 잠시 뒤 다시 해 주세요')) }
    finally { setBusy(false) }
  }
  return (
    <AuthLayout title="가입하기" lead="새 계정을 만듭니다. 가입하면 바로 로그인돼요" onSubmit={submit}>
      <AccountFields value={a} onChange={setA} confirm={confirm} onConfirm={setConfirm} />
      {err && <p role="alert" className={s.err}>{err}</p>}
      <Button type="submit" variant="primary" size="lg" loading={busy}>가입하기</Button>
      <p className={s.foot}>이미 계정이 있나요? <Link to="/login" state={OPEN_AUTH}>로그인</Link></p>
    </AuthLayout>
  )
}
