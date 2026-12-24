// 미리보기 페이지 칸·줄
import type { ReactNode } from 'react'
import s from './Preview.module.css'

export function Section({ id, title, desc, children }: { id: string; title: string; desc?: string; children: ReactNode }) {
  return <section id={id} className={s.sec}><h2>{title}</h2>{desc && <p>{desc}</p>}{children}</section>
}

export function Row({ cap, children }: { cap: string; children: ReactNode }) {
  return <div className={s.row}><span className={s.cap}>{cap}</span>{children}</div>
}
