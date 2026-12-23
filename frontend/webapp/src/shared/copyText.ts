// 클립보드 복사 + 알림. 사내망 http 환경처럼 clipboard API가 없으면 textarea 방식으로
import { toast } from '@/design/toast'

export function copyText(text: string, done = '복사했어요') {
  const fallback = () => {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    try { document.execCommand('copy') } catch { /* 복사 못 하면 알림만 */ }
    ta.remove()
  }
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(fallback)
  else fallback()
  toast(done)
}
