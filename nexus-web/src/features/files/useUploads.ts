// 올리는 중인 파일 목록 (채팅 입력창 · 노드 첨부가 같이 쓴다). 각 파일의 진행률 · 끝난 결과 · 취소
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from '@/design/toast'
import type { FileRef } from '@/domain/types'
import { fileSize, MAX_FILE_SIZE, uploadFile, UploadError } from './upload'

export interface UploadItem {
  key: string; name: string; size: number; mime: string
  progress: number; status: 'uploading' | 'done' | 'error'
  ref?: FileRef; error?: string
}

/** onDone: 한 파일이 끝날 때마다 (노드 첨부는 여기서 바로 노드에 붙인다). Promise를 돌려주면 끝난 뒤 목록에서 빠진다 */
export function useUploads(onDone?: (ref: FileRef, key: string) => Promise<unknown> | void) {
  const [items, setItems] = useState<UploadItem[]>([])
  const aborts = useRef(new Map<string, () => void>())
  const done = useRef(onDone)
  useEffect(() => { done.current = onDone })
  // 화면을 떠나면 올리던 것은 취소
  useEffect(() => { const map = aborts.current; return () => { for (const a of map.values()) a() } }, [])

  const patch = (key: string, p: Partial<UploadItem>) => setItems((list) => list.map((x) => (x.key === key ? { ...x, ...p } : x)))

  const add = useCallback((files: File[]) => {
    for (const file of files) {
      if (file.size > MAX_FILE_SIZE) { toast(`${file.name}: ${fileSize(MAX_FILE_SIZE)}까지 올릴 수 있어요`, { kind: 'warn' }); continue }
      const key = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
      setItems((list) => [...list, { key, name: file.name, size: file.size, mime: file.type, progress: 0, status: 'uploading' }])
      const up = uploadFile(file, (r) => patch(key, { progress: r }))
      aborts.current.set(key, up.abort)
      up.done.then((ref) => {
        patch(key, { status: 'done', progress: 1, ref })
        // onDone이 Promise를 돌려주면 (노드에 붙이기 등) 끝난 뒤 목록에서 뺀다
        const after = done.current?.(ref, key)
        if (after) void after.finally(() => setItems((list) => list.filter((x) => x.key !== key)))
      })
        .catch((e: unknown) => {
          if (e instanceof UploadError && e.status === -1) return
          const msg = e instanceof Error ? e.message : '파일을 올리지 못했어요'
          patch(key, { status: 'error', error: msg }); toast(`${file.name}: ${msg}`, { kind: 'warn' })
        })
        .finally(() => aborts.current.delete(key))
    }
  }, [])

  /** 빼기: 올리는 중이면 취소한다 */
  const remove = useCallback((key: string) => {
    aborts.current.get(key)?.()
    setItems((list) => list.filter((x) => x.key !== key))
  }, [])
  const clear = useCallback(() => setItems([]), [])

  const result = {
    items, add, remove, clear,
    /** 다 올라간 파일 (보낼 때 쓴다) */
    files: items.filter((x) => x.status === 'done' && x.ref).map((x) => x.ref!),
    busy: items.some((x) => x.status === 'uploading'),
  }
  return result
}

export type Uploads = ReturnType<typeof useUploads>
