// 입력창 기호 메뉴: 커서 앞의 #노드 · @멤버 · /명령 조각 찾기와 바꾸기 (순수 함수)
export interface MentionToken { kind: '#' | '@' | '/'; query: string; start: number; end: number }

/** 커서 앞에서 공백 없이 이어진 '#…' '@…'(줄 어디서나) 또는 '/…'(줄 맨 앞) 조각 */
export function tokenAt(text: string, caret: number): MentionToken | null {
  const before = text.slice(0, caret)
  const m = /(^|\s)([#@/])([^\s#@/]*)$/.exec(before)
  if (!m) return null
  const kind = m[2] as MentionToken['kind']
  const start = before.length - m[3]!.length - 1
  if (kind === '/' && before.slice(0, start).trim() !== '') return null
  return { kind, query: m[3]!, start, end: caret }
}

/** 조각을 insert로 바꾸고 뒤에 공백 하나. 새 커서 위치도 돌려준다 */
export function replaceToken(text: string, t: MentionToken, insert: string): { text: string; caret: number } {
  const after = text.slice(t.end).replace(/^\S*/, '')
  const next = `${text.slice(0, t.start)}${insert} ${after.replace(/^\s/, '')}`
  return { text: next, caret: t.start + insert.length + 1 }
}

/** '/todo 내용' '/node 제목' 명령 해석 */
export function parseCommand(text: string): { cmd: 'todo' | 'node' | 'thread'; arg: string } | null {
  const m = /^\/(todo|node|thread)(?:\s+([\s\S]*))?$/.exec(text.trim())
  return m ? { cmd: m[1] as 'todo' | 'node' | 'thread', arg: (m[2] ?? '').trim() } : null
}
