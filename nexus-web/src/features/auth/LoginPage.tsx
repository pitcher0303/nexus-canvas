// LoginPage: 왼쪽 소개 + 오른쪽 로그인 폼(아이디·비밀번호), GitLab · Keycloak(사내 SSO)
import { GitBranch, KeyRound, Layers } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/design/Button'
import { TextInput } from '@/design/inputs'
import { toast } from '@/design/toast'
import { send } from '@/domain/api'
import s from './login.module.css'

export function LoginPage() {
  const navigate = useNavigate()
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e?: FormEvent) => {
    e?.preventDefault()
    if (!id.trim() || !pw) { setErr('아이디와 비밀번호를 입력해 주세요'); return }
    setBusy(true); setErr('')
    try { await send('POST', '/auth/login', { loginId: id.trim(), password: pw }); navigate('/') }
    catch { setErr('아이디 또는 비밀번호가 맞지 않아요') }
    finally { setBusy(false) }
  }
  const sso = (name: string) => toast(`${name} 로그인은 백엔드 연동 단계에서 연결됩니다`)
  return (
    <div className={s.page}>
      <section className={s.intro}>
        <div className={s.logo}><Layers size={22} /><b>Nexus <em>Canvas</em></b></div>
        <h1>채팅 · 노드 · Todo · 일정을<br />하나로 잇는 협업 공간</h1>
        <ul>
          <li>대화에서 바로 노드를 만들고 스레드로 이어 갑니다</li>
          <li>칸반 · 간트 · 스프린트 · 캘린더가 같은 데이터를 봅니다</li>
          <li>사내망 전용: 외부 서버 없이 동작합니다</li>
        </ul>
      </section>
      <section className={s.formWrap}>
        <form className={s.form} onSubmit={submit} aria-label="로그인">
          <h2>로그인</h2>
          <label>아이디<TextInput autoComplete="username" value={id} onChange={(e) => setId(e.target.value)} /></label>
          <label>비밀번호<input className={s.pw} type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
          {err && <p role="alert" className={s.err}>{err}</p>}
          <Button type="submit" variant="primary" size="lg" loading={busy}>로그인</Button>
          <div className={s.or}><span>또는</span></div>
          <Button size="lg" icon={GitBranch} onClick={() => sso('GitLab')}>GitLab으로 계속하기</Button>
          <Button size="lg" icon={KeyRound} onClick={() => sso('Keycloak(사내 SSO)')}>Keycloak(사내 SSO)으로 계속하기</Button>
        </form>
      </section>
    </div>
  )
}
