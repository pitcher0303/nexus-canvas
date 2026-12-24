// MentionMenu: 입력창 위에 뜨는 # 노드 · @ 멤버 · / 명령 목록 (useMention 상태를 그린다)
import { cx } from '@/design/cx'
import type { Mention } from './useMention'
import s from './chatPage.module.css'

export function MentionMenu({ m }: { m: Mention }) {
  if (!m.open || !m.token) return null
  const kind = m.token.kind
  return (
    <div className={s.mention} role="listbox" aria-label={kind === '#' ? '노드' : kind === '@' ? '멤버' : '명령'}>
      <div className={s.mentionHead}>{kind === '#' ? '# 노드' : kind === '@' ? '@ 멤버' : '/ 명령'} <small>↑↓ · Enter/Tab · Esc</small></div>
      {m.options.map((o, i) => (
        <div key={o.key} role="option" aria-selected={i === m.cur} className={cx(s.mentionItem, i === m.cur && s.on)}
          onMouseDown={(e) => { e.preventDefault(); m.choose(o) }} onMouseMove={() => m.setSel(i)}>
          <span>{o.label}</span>{o.sub && <small>{o.sub}</small>}
        </div>
      ))}
    </div>
  )
}
