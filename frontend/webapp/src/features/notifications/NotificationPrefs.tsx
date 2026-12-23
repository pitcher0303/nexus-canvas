// 알림 설정: 브라우저 알림 · 중요 알림 메일 · 노드 상태 변경 · 채널 모든 메시지 · 1:1·그룹 + 방해 금지 시간 (브라우저에 기억)
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Button } from '@/design/Button'
import { Switch } from '@/design/inputs'
import s from './notifications.module.css'

interface Prefs { browser: boolean; mail: boolean; nodeStatus: boolean; channelAll: boolean; direct: boolean; quiet: boolean; quietFrom: string; quietTo: string }
const usePrefs = create<Prefs & { set: (p: Partial<Prefs>) => void }>()(persist((set) => ({
  browser: true, mail: true, nodeStatus: true, channelAll: false, direct: true, quiet: false, quietFrom: '22:00', quietTo: '08:00',
  set: (p) => set(p),
}), { name: 'nexus-noti-prefs' }))

const ROWS: [keyof Prefs, string, string][] = [
  ['browser', '브라우저 알림', '탭이 열려 있을 때 화면 밖에서도 알려 줍니다'],
  ['mail', '중요 알림 메일', '멘션·할당·마감은 사내 메일로도 보냅니다'],
  ['nodeStatus', '노드 상태 변경', '내가 맡거나 참여한 노드의 상태가 바뀌면'],
  ['channelAll', '채널 모든 메시지', '꺼 두면 멘션과 스레드 답글만 알립니다'],
  ['direct', '1:1 · 그룹 대화', '개인 대화의 새 메시지'],
]

export function NotificationPrefs({ onTest }: { onTest: () => void }) {
  const p = usePrefs()
  const test = async () => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') await Notification.requestPermission()
    onTest()
  }
  return (
    <div className={s.prefs}>
      {ROWS.map(([k, label, desc]) => (
        <label key={k} className={s.pref}>
          <span><b>{label}</b><small>{desc}</small></span>
          <Switch checked={!!p[k]} onChange={(v) => p.set({ [k]: v })} aria-label={label} />
        </label>
      ))}
      <div className={s.pref}>
        <span><b>방해 금지 시간</b><small>이 시간에는 소리·팝업 없이 알림함에만 모읍니다</small></span>
        <input type="time" aria-label="시작" value={p.quietFrom} disabled={!p.quiet} onChange={(e) => p.set({ quietFrom: e.target.value })} />~
        <input type="time" aria-label="끝" value={p.quietTo} disabled={!p.quiet} onChange={(e) => p.set({ quietTo: e.target.value })} />
        <Switch checked={p.quiet} onChange={(v) => p.set({ quiet: v })} aria-label="방해 금지 시간" />
      </div>
      <p className={s.note}>폐쇄망이라 외부 푸시 서버를 쓰지 않습니다. 브라우저 탭이 모두 닫혀 있으면 알림을 받을 수 없고, 놓친 알림은 알림함에 남습니다.</p>
      <Button onClick={() => void test()}>브라우저 알림 테스트</Button>
    </div>
  )
}
