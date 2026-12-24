// 스테이지(상태) 색. 캔버스 스테이지 점·카드 줄·간트 막대가 같이 쓴다.
// 눈이 덜 피곤하도록 채도를 낮춘 색만 둔다. 스테이지 관리에서 이 중에 고른다.
import type { Project, Status } from './types'

export const STATUS_COLORS: { name: string; value: string }[] = [
  { name: '회색', value: '#8a92a6' },
  { name: '파랑', value: '#5f7fc8' },
  { name: '남색', value: '#7270c4' },
  { name: '청록', value: '#4a97a8' },
  { name: '초록', value: '#5a9a76' },
  { name: '올리브', value: '#8c9a56' },
  { name: '황토', value: '#c09a4e' },
  { name: '주황', value: '#c7825a' },
  { name: '분홍', value: '#c07595' },
  { name: '보라', value: '#9277bd' },
]
const hex = (name: string) => STATUS_COLORS.find((c) => c.name === name)!.value

/** 색을 따로 안 고른 스테이지: 첫 스테이지 회색, 완료 초록, 나머지는 순서대로 */
const CYCLE = ['파랑', '황토', '청록', '분홍', '보라', '주황'].map(hex)
export const DONE_COLOR = hex('초록')
export const FIRST_COLOR = hex('회색')

export function defaultStatusColor(statuses: Status[], index: number) {
  const st = statuses[index]
  if (st?.done) return DONE_COLOR
  if (index <= 0) return FIRST_COLOR
  return CYCLE[(index - 1) % CYCLE.length]!
}

/** 스테이지 색: 고른 색이 있으면 그것, 없으면 기본 */
export function statusColor(project: Project | undefined, statusId: string) {
  if (!project) return FIRST_COLOR
  const i = project.statuses.findIndex((s) => s.id === statusId)
  return project.statuses[i]?.color ?? defaultStatusColor(project.statuses, i)
}
