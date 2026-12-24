// 입력창 위에 모이는 보낼 파일 (올리는 중이면 진행률, 다 올라가면 썸네일·아이콘). X로 빼거나 취소
import type { UploadItem } from './useUploads'
import { FileTile } from './FileTile'
import { isImageFile } from './upload'
import s from './files.module.css'

export function PendingFiles({ items, onRemove }: { items: UploadItem[]; onRemove: (key: string) => void }) {
  if (!items.length) return null
  return (
    <div className={s.pending} aria-label="보낼 파일">
      {items.map((it) => (
        <FileTile key={it.key} name={it.name} size={it.size} mime={it.mime}
          thumbUrl={it.ref && isImageFile(it.ref) ? it.ref.thumbUrl : undefined}
          progress={it.status === 'uploading' ? it.progress : undefined} error={it.status === 'error'}
          onRemove={() => onRemove(it.key)} />
      ))}
    </div>
  )
}
