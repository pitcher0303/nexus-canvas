// 공용 좌우 크기 조절 손잡이. 두 영역 사이에 두고, 오른쪽 영역 너비는 useSplitWidth(storageKey, defaultWidth)로 읽는다
//   <div className={row}> <Left /> <Splitter storageKey="chat-thread" defaultWidth={380} min={300} max={760} /> <Right style={{ width }} /> </div>
import { GripVertical } from 'lucide-react'
import { cx } from '@/design/cx'
import { useSplitter } from '@/hooks/useSplitter'
import s from './Splitter.module.css'

export interface SplitterProps { storageKey: string; defaultWidth: number; min: number; max: number; side?: 'left' | 'right' }

export function Splitter({ storageKey, defaultWidth, min, max, side }: SplitterProps) {
  const { width, active, handlers } = useSplitter(storageKey, defaultWidth, min, max, side)
  return (
    <div className={s.grip}>
      <button type="button" className={cx(s.btn, active && s.active)} {...handlers}
        role="separator" aria-orientation="vertical" aria-valuenow={width} aria-valuemin={min} aria-valuemax={max}
        aria-label="너비 조절" data-hint="끌어서 너비 조절|두 번 누르면 기본 너비">
        <GripVertical size={13} />
      </button>
    </div>
  )
}
