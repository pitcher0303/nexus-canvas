// 로그인·가입·처음 실행·계정 연결 화면 공용 틀: 왼쪽 소개 그림 + 오른쪽 폼
import { ChartGantt, Layers, MessagesSquare, Network } from 'lucide-react'
import type { FormEvent, ReactNode } from 'react'
import s from './login.module.css'

export function AuthLayout({ title, lead, label, onSubmit, children }: { title: string; lead?: string; label?: string; onSubmit: (e: FormEvent) => void; children: ReactNode }) {
  return (
    <div className={s.page}>
      <section className={s.intro} aria-hidden="true">
        <div className={s.logo}><Layers size={22} /><b>Nexus <em>Canvas</em></b></div>
        <h1>대화에서 시작해<br />노드와 일정으로 이어지는 협업 공간</h1>
        <ul className={s.feat}>
          <li><MessagesSquare size={18} /><span><b>채팅 중심</b>대화 속에서 바로 노드를 만들고 스레드로 이어 갑니다</span></li>
          <li><Network size={18} /><span><b>끝없는 하위 노드</b>큰 일을 단계별로 나누고 진행률을 봅니다</span></li>
          <li><ChartGantt size={18} /><span><b>캔버스 · 타임라인</b>같은 노드를 칸반과 간트로 보고 바로 옮깁니다</span></li>
        </ul>
      </section>
      <section className={s.formWrap}>
        <form className={s.form} onSubmit={onSubmit} aria-label={label ?? title} noValidate>
          <h2>{title}</h2>
          {lead && <p className={s.lead}>{lead}</p>}
          {children}
        </form>
      </section>
    </div>
  )
}
