// 확장자 → 아이콘 · 색 · 표시 글자 (PPT·PDF 등은 썸네일 없이 이 아이콘으로)
import { File, FileArchive, FileAudio, FileCode, FileImage, FileSpreadsheet, FileText, FileVideo, Presentation, type LucideIcon } from 'lucide-react'

export interface FileKind { icon: LucideIcon; color: string; label: string }

const KINDS: [RegExp, FileKind][] = [
  [/^(ppt|pptx|key|odp)$/, { icon: Presentation, color: '#c7825a', label: 'PPT' }],
  [/^(xls|xlsx|csv|ods)$/, { icon: FileSpreadsheet, color: '#5a9a76', label: 'XLS' }],
  [/^(doc|docx|hwp|hwpx|odt|rtf)$/, { icon: FileText, color: '#5f7fc8', label: 'DOC' }],
  [/^pdf$/, { icon: FileText, color: '#c06a6a', label: 'PDF' }],
  [/^(png|jpe?g|gif|webp|bmp|svg|heic|fig|sketch|psd|ai)$/, { icon: FileImage, color: '#9277bd', label: 'IMG' }],
  [/^(zip|7z|rar|tar|gz|tgz)$/, { icon: FileArchive, color: '#c09a4e', label: 'ZIP' }],
  [/^(mp4|mov|avi|mkv|webm)$/, { icon: FileVideo, color: '#c07595', label: 'VID' }],
  [/^(mp3|wav|m4a|flac|ogg)$/, { icon: FileAudio, color: '#4a97a8', label: 'AUD' }],
  [/^(txt|md|log|json|xml|yml|yaml|java|ts|tsx|js|sql|sh|py)$/, { icon: FileCode, color: '#8a92a6', label: 'TXT' }],
]

export const extOf = (name: string) => { const i = name.lastIndexOf('.'); return i > 0 ? name.slice(i + 1).toLowerCase() : '' }

export function fileKind(name: string): FileKind {
  const ext = extOf(name)
  const hit = KINDS.find(([re]) => re.test(ext))?.[1]
  return hit ? { ...hit, label: ext.toUpperCase().slice(0, 4) } : { icon: File, color: '#8a92a6', label: ext ? ext.toUpperCase().slice(0, 4) : 'FILE' }
}
