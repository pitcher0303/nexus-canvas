// 파일 한 칸: 이미지는 썸네일, 그 밖의 파일은 확장자 아이콘. 올리는 중이면 원형 진행률 + 취소
import { X } from 'lucide-react'
import { createElement } from 'react'
import { cx } from '@/design/cx'
import { fileKind } from './fileKind'
import { fileSize } from './upload'
import s from './files.module.css'

export interface FileTileProps {
  name: string; size: number; mime: string
  /** 이미지 썸네일 주소 (있으면 썸네일) */
  thumbUrl?: string
  /** 올리는 중 진행률 0~1. undefined = 다 올라감 */
  progress?: number
  error?: boolean
  /** 누르면 (이미지: 크게 보기, 파일: 내려받기) */
  onOpen?: () => void
  onRemove?: () => void
  removeLabel?: string
}

export function FileTile({ name, size, thumbUrl, progress, error, onOpen, onRemove, removeLabel = '빼기' }: FileTileProps) {
  const kind = fileKind(name)
  const uploading = progress !== undefined && !error
  const pct = Math.round((progress ?? 0) * 100)
  const body = (
    <>
      <span className={s.preview}>
        {thumbUrl && !uploading ? <img src={thumbUrl} alt="" loading="lazy" draggable={false} />
          : <span className={s.kind} style={{ color: kind.color }}>{createElement(kind.icon, { size: 22 })}<b>{kind.label}</b></span>}
        {uploading && <ProgressRing value={progress ?? 0} />}
      </span>
      <span className={s.meta}><span className={s.name} title={name}>{name}</span><small>{error ? '실패' : uploading ? `${pct}%` : fileSize(size)}</small></span>
    </>
  )
  return (
    <div className={cx(s.tile, error && s.tileError)} role="group" aria-label={uploading ? `${name} 올리는 중 ${pct}%` : name}>
      {onOpen && !uploading ? <button type="button" className={s.open} onClick={onOpen} aria-label={`${name} 열기`}>{body}</button> : <div className={s.open}>{body}</div>}
      {onRemove && <button type="button" className={s.remove} aria-label={`${name} ${uploading ? '올리기 취소' : removeLabel}`} onClick={onRemove}><X size={12} /></button>}
    </div>
  )
}

function ProgressRing({ value }: { value: number }) {
  const r = 15, c = 2 * Math.PI * r
  return (
    <svg className={s.ring} viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r={r} className={s.ringBg} />
      <circle cx="18" cy="18" r={r} className={s.ringFg} strokeDasharray={c} strokeDashoffset={c * (1 - value)} />
    </svg>
  )
}
