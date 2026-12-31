// 알림 설정: 브라우저 알림 · 중요 알림 메일 · 노드 상태 변경 · 채널 모든 메시지 · 1:1·그룹 + 방해 금지 시간 (서버 저장)
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/design/Button'
import { Switch } from '@/design/inputs'
import { toast } from '@/design/toast'
import { errorText, qk, send, useNotificationPreferences } from '@/domain/api'
import type { NotificationPreferences } from '@/domain/types'
import { DEFAULT_NOTIFICATION_PREFERENCES, fromNotificationPreferences, type NotificationPreferencesDto } from '@/domain/wire'
import s from './notifications.module.css'

type BoolKey = 'browser' | 'mail' | 'nodeStatus' | 'channelAll' | 'direct'
const ROWS: [BoolKey, string, string][] = [
  ['browser', '브라우저 알림', '탭이 열려 있을 때 화면 밖에서도 알려 줍니다'],
  ['mail', '중요 알림 메일', '멘션·할당·마감은 메일로도 보냅니다'],
  ['nodeStatus', '노드 상태 변경', '내가 맡거나 참여한 노드의 상태가 바뀌면'],
  ['channelAll', '채널 모든 메시지', '꺼 두면 멘션과 스레드 답글만 알립니다'],
  ['direct', '1:1 · 그룹 대화', '개인 대화의 새 메시지'],
]
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/
/** 마지막 저장 번호: 연속 변경 시 늦게 온 옛 응답이 최신 상태를 덮지 않게 가린다 */
let saveSeq = 0

export function NotificationPrefs({ onTest }: { onTest: () => void }) {
  const qc = useQueryClient()
  const { data, isError } = useNotificationPreferences()
  const p = data ?? DEFAULT_NOTIFICATION_PREFERENCES
  const ready = !!data

  const save = async (patch: Partial<NotificationPreferences>) => {
    if (!ready) return
    const seq = ++saveSeq
    await qc.cancelQueries({ queryKey: qk.notificationPreferences })
    const prev = qc.getQueryData<NotificationPreferences>(qk.notificationPreferences) ?? p
    const next: NotificationPreferences = { ...prev, ...patch }
    qc.setQueryData(qk.notificationPreferences, next)
    try {
      const saved = fromNotificationPreferences(await send<NotificationPreferencesDto>('PUT', '/me/notification-preferences', next))
      if (saveSeq === seq) qc.setQueryData(qk.notificationPreferences, saved)
    } catch (e) {
      if (saveSeq === seq) {
        qc.setQueryData(qk.notificationPreferences, prev)
        toast(errorText(e, '알림 설정을 저장하지 못했어요'), { kind: 'warn' })
        void qc.invalidateQueries({ queryKey: qk.notificationPreferences })
      }
    }
  }

  const setTime = (key: 'quietFrom' | 'quietTo', value: string) => {
    if (HHMM.test(value)) void save({ [key]: value })
  }

  const test = async () => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') await Notification.requestPermission()
    onTest()
  }
  return (
    <div className={s.prefs}>
      {isError && <p className={s.note} role="alert">알림 설정을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>}
      {ROWS.map(([k, label, desc]) => (
        <label key={k} className={s.pref}>
          <span><b>{label}</b><small>{desc}</small></span>
          <Switch checked={p[k]} disabled={!ready} onChange={(v) => void save({ [k]: v })} aria-label={label} />
        </label>
      ))}
      <div className={s.pref}>
        <span><b>방해 금지 시간</b><small>이 시간에는 소리·팝업 없이 알림함에만 모읍니다</small></span>
        <input type="time" aria-label="시작" value={p.quietFrom} disabled={!ready || !p.quiet} onChange={(e) => setTime('quietFrom', e.target.value)} />~
        <input type="time" aria-label="끝" value={p.quietTo} disabled={!ready || !p.quiet} onChange={(e) => setTime('quietTo', e.target.value)} />
        <Switch checked={p.quiet} disabled={!ready} onChange={(v) => void save({ quiet: v })} aria-label="방해 금지 시간" />
      </div>
      <p className={s.note}>폐쇄망이라 외부 푸시 서버를 쓰지 않습니다. 브라우저 탭이 모두 닫혀 있으면 알림을 받을 수 없고, 놓친 알림은 알림함에 남습니다.</p>
      <Button onClick={() => void test()}>브라우저 알림 테스트</Button>
    </div>
  )
}
