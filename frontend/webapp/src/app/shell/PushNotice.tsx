// PushNotice 카드. 누르면 대화·스레드는 작은 창으로(채팅 화면이면 그 대화로), 노드는 미리보기
import { Bell, X } from 'lucide-react'
import { openPushTarget, usePushStore } from './pushStore'
import s from './PushNotice.module.css'

export function PushNoticeHost() {
  const { items, dismiss } = usePushStore()
  if (!items.length) return null
  return (
    <div className={s.root} data-peek-keep>
      {items.map((p) => (
        <div key={p.id} className={s.card} role="alert">
          <button type="button" className={s.main} onClick={() => { dismiss(p.id); openPushTarget(p.target) }}>
            <span className={s.app}><Bell size={12} />Nexus Canvas</span>
            <b>{p.title}</b>
            <span className={s.body}>{p.body}</span>
          </button>
          <button type="button" className={s.x} aria-label="알림 닫기" onClick={() => dismiss(p.id)}><X size={14} /></button>
        </div>
      ))}
    </div>
  )
}
