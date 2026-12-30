// 파일 올리기 (POST /api/files, multipart 'file'). 진행률을 받으려고 fetch 대신 XMLHttpRequest를 쓴다
import { toast } from '@/design/toast'
import type { FileRef } from '@/domain/types'
import { fromFileRef, type FileRefDto } from '@/domain/wire'

/** 한 파일 최대 크기 100MB (서버·프록시도 같은 값) */
export const MAX_FILE_SIZE = 100 * 1024 * 1024

export class UploadError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

/** 올리기 시작. progress(0~1)를 알려 주고, abort()로 취소한다 */
export function uploadFile(file: File, onProgress: (ratio: number) => void): { done: Promise<FileRef>; abort: () => void } {
  const xhr = new XMLHttpRequest()
  const done = new Promise<FileRef>((resolve, reject) => {
    xhr.open('POST', '/api/files')
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total) }
    xhr.onload = () => {
      let body: unknown = null
      try { body = JSON.parse(xhr.responseText) } catch { /* 본문 없음 */ }
      if (xhr.status >= 200 && xhr.status < 300) { onProgress(1); resolve(fromFileRef(body as FileRefDto)) }
      else reject(new UploadError(xhr.status, (body as { message?: string } | null)?.message ?? '파일을 올리지 못했어요'))
    }
    xhr.onerror = () => reject(new UploadError(0, '파일을 올리지 못했어요'))
    xhr.onabort = () => reject(new UploadError(-1, '취소했어요'))
    const form = new FormData()
    form.append('file', file)
    xhr.send(form)
  })
  return { done, abort: () => xhr.abort() }
}

/** 1.2 MB 같은 읽기 쉬운 크기 */
export function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`
}

export const isImageFile = (f: { mime: string; thumbUrl?: string }) => !!f.thumbUrl && f.mime.startsWith('image/')

/** 글 없이 파일만 보낸 메시지의 미리보기 글 ('[이미지] 화면.png 외 1개') */
export function filesLabel(files: FileRef[]) {
  if (!files.length) return ''
  const head = `[${files.every((f) => f.mime.startsWith('image/')) ? '이미지' : '파일'}] ${files[0]!.name}`
  return files.length > 1 ? `${head} 외 ${files.length - 1}개` : head
}

/** 내려받기 (?download 를 붙이면 서버가 첨부로 내려 준다) */
export function downloadFile(f: FileRef) {
  if (!f.url) { toast('내려받을 수 없는 파일이에요', { kind: 'warn' }); return }
  const a = document.createElement('a')
  a.href = `${f.url}?download`; a.download = f.name
  a.click()
}
