// 가입·처음 관리자 계정 만들기·외부 계정으로 새 계정 만들기 공용 입력 (아이디·이메일·이름·비밀번호)
import { TextInput } from '@/design/inputs'
import type { NewAccount } from '@/domain/auth'
import s from './login.module.css'

export function AccountFields({ value: a, onChange, confirm, onConfirm }: { value: NewAccount; onChange: (a: NewAccount) => void; confirm: string; onConfirm: (v: string) => void }) {
  const set = (k: keyof NewAccount) => (e: { target: { value: string } }) => onChange({ ...a, [k]: e.target.value })
  return (
    <>
      <label>아이디<TextInput autoComplete="username" value={a.loginId} onChange={set('loginId')} /></label>
      <label>이름<TextInput autoComplete="name" value={a.name} onChange={set('name')} /></label>
      <label>이메일<TextInput inputMode="email" autoComplete="email" value={a.email} onChange={set('email')} /></label>
      <label>비밀번호<input className={s.pw} type="password" autoComplete="new-password" value={a.password} onChange={set('password')} /></label>
      <label>비밀번호 확인<input className={s.pw} type="password" autoComplete="new-password" value={confirm} onChange={(e) => onConfirm(e.target.value)} /></label>
    </>
  )
}
