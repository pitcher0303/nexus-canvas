// 입력창에 마크다운 기호 넣기 (목업 NX.mdInsert). 줄 앞 기호는 줄 머리에, 나머지는 선택 영역을 감싼다
import { Bold, Code, Heading2, Italic, List, ListOrdered, Quote, SquareCode, Strikethrough, type LucideIcon } from 'lucide-react'

export interface MdEdit { value: string; selStart: number; selEnd: number }

const LINE_PREFIX = ['- ', '1. ', '> ', '## ']

export function mdInsert(value: string, start: number, end: number, mark: string): MdEdit {
  if (LINE_PREFIX.includes(mark)) {
    const ls = value.lastIndexOf('\n', start - 1) + 1
    const pos = end + mark.length
    return { value: value.slice(0, ls) + mark + value.slice(ls), selStart: pos, selEnd: pos }
  }
  if (mark === '```') {
    const sel = value.slice(start, end) || '코드'
    return { value: `${value.slice(0, start)}\n\`\`\`\n${sel}\n\`\`\`\n${value.slice(end)}`, selStart: start + 5, selEnd: start + 5 + sel.length }
  }
  const sel = value.slice(start, end) || '텍스트'
  return { value: value.slice(0, start) + mark + sel + mark + value.slice(end), selStart: start + mark.length, selEnd: start + mark.length + sel.length }
}

export const MD_TOOLS: readonly (readonly [mark: string, icon: LucideIcon, label: string])[] = [
  ['**', Bold, '굵게'], ['*', Italic, '기울임'], ['~~', Strikethrough, '취소선'], ['## ', Heading2, '제목'],
  ['- ', List, '목록'], ['1. ', ListOrdered, '번호 목록'], ['> ', Quote, '인용'], ['`', Code, '코드'], ['```', SquareCode, '코드 블록'],
]
