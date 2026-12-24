// 붙은 파일 목록 (메시지 · 노드 첨부). 이미지는 누르면 크게 보기, 그 밖의 파일은 내려받기
import { Download } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Button } from '@/design/Button'
import { Modal } from '@/design/Modal'
import type { FileRef } from '@/domain/types'
import { FileTile } from './FileTile'
import { downloadFile, isImageFile } from './upload'
import s from './files.module.css'

/** extra(f) = 칸 아래에 붙일 것 (노드 첨부의 "대화에서" 표시 등), onRemove = 뗄 수 있는 칸만 */
export function FileList({ files, extra, onRemove }: { files: FileRef[]; extra?: (f: FileRef) => ReactNode; onRemove?: (f: FileRef) => (() => void) | undefined }) {
  const [view, setView] = useState<FileRef | null>(null)
  if (!files.length) return null
  return (
    <>
      <div className={s.list}>
        {files.map((f, i) => (
          <div key={`${f.id}-${i}`} className={s.cell}>
            <FileTile name={f.name} size={f.size} mime={f.mime} thumbUrl={isImageFile(f) ? f.thumbUrl : undefined}
              onOpen={() => (isImageFile(f) ? setView(f) : downloadFile(f))} onRemove={onRemove?.(f)} removeLabel="떼기" />
            {extra?.(f)}
          </div>
        ))}
      </div>
      {view && <ImageViewer file={view} onClose={() => setView(null)} />}
    </>
  )
}

function ImageViewer({ file, onClose }: { file: FileRef; onClose: () => void }) {
  return (
    <Modal open title={file.name} onClose={onClose} width={900} resizable
      footer={<><Button variant="ghost" icon={Download} onClick={() => downloadFile(file)}>내려받기</Button><Button variant="primary" onClick={onClose}>닫기</Button></>}>
      <div className={s.viewer}><img src={file.url} alt={file.name} /></div>
    </Modal>
  )
}
