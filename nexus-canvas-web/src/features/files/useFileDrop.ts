// 끌어다 놓기 + 붙여넣기(Ctrl+V)로 파일 받기. 받는 칸 밖에 놓았을 때 브라우저가 파일을 열어 버리지 않게 막는다
import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent } from 'react'

const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files')

// 화면 어디에 놓아도 브라우저가 파일로 이동하지 않게 (한 번만 건다)
let guarded = false
function guardWindow() {
  if (guarded || typeof window === 'undefined') return
  guarded = true
  const stop = (e: globalThis.DragEvent) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault() }
  window.addEventListener('dragover', stop)
  window.addEventListener('drop', stop)
}

export function useFileDrop(onFiles: (files: File[]) => void, enabled = true) {
  const [dragging, setDragging] = useState(false)
  const depth = useRef(0)
  useEffect(guardWindow, [])
  const off = !enabled
  return {
    dragging,
    dropProps: {
      onDragEnter: (e: DragEvent) => { if (off || !hasFiles(e)) return; e.preventDefault(); depth.current += 1; setDragging(true) },
      onDragOver: (e: DragEvent) => { if (off || !hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy' },
      onDragLeave: (e: DragEvent) => { if (off || !hasFiles(e)) return; depth.current = Math.max(0, depth.current - 1); if (!depth.current) setDragging(false) },
      onDrop: (e: DragEvent) => {
        if (off || !hasFiles(e)) return
        e.preventDefault(); depth.current = 0; setDragging(false)
        const files = Array.from(e.dataTransfer.files)
        if (files.length) onFiles(files)
      },
    },
    /** 붙여넣기: 클립보드에 파일(캡처 이미지 등)이 있으면 받고, 글자만 있으면 그대로 둔다 */
    onPaste: (e: ClipboardEvent) => {
      if (off) return
      const files = Array.from(e.clipboardData?.files ?? [])
      if (!files.length) return
      e.preventDefault(); onFiles(files)
    },
  }
}
