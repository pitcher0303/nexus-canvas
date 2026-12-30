// # 노드 · @ 멤버 · / 명령 메뉴 상태. 채팅 입력창(Composer)과 작은 창·스레드 입력창(SimpleComposer)이 같이 쓴다
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { tagText } from '@/design/userTags'
import { useAllNodes, useUsers } from '@/domain/api'
import { isPickable } from '@/domain/users'
import { openDialog } from '@/stores/dialogs'
import { replaceToken, tokenAt, type MentionToken } from './mention'

export interface MentionOption { key: string; label: string; sub?: string; insert?: string; run?: () => void }

const COMMANDS = [['todo', '오늘 Todo로 추가', '/todo 내용'], ['node', '노드 만들기', '/node 제목'], ['thread', '노드 스레드 열기', '/thread NX-123']] as const

export function useMention(text: string, setText: (v: string) => void, opts: { members: string[]; spaceId?: string | null; commands?: boolean }) {
  const [token, setToken] = useState<MentionToken | null>(null)
  const [sel, setSel] = useState(0)
  const picks = useRef<{ name: string; id: string }[]>([])   // 메뉴에서 고른 멤버 (보낼 때 @[이름](ID)로 바꾼다)
  const ta = useRef<HTMLTextAreaElement>(null)
  const caret = useRef<number | null>(null)
  const nodes = useAllNodes()
  const users = useUsers().data ?? []
  useLayoutEffect(() => {
    if (caret.current === null || !ta.current) return
    ta.current.focus(); ta.current.setSelectionRange(caret.current, caret.current); caret.current = null
  }, [text])

  const kind = token?.kind === '/' && !opts.commands ? null : token?.kind
  const q = token?.query.toLowerCase() ?? ''
  const options: MentionOption[] = !token || !kind ? [] : kind === '#'
    ? [...nodes.filter((n) => !q || n.key.toLowerCase().includes(q) || n.title.toLowerCase().includes(q)).slice(0, 8)
        .map((n) => ({ key: n.id, label: `${n.key} ${n.title}`, insert: `#${n.key}` })),
       { key: '__new', label: `새 노드 만들기${token.query ? `: ${token.query}` : ''}`, run: () => openDialog('nodeCreate', { title: token.query, spaceId: opts.spaceId ?? undefined }) }]
    : kind === '@'
      // 태그로도 찾는다 (동명이인 구분). 옆에 태그 최대 3개 + 아이디
      ? users.filter((u) => opts.members.includes(u.id) && isPickable(u) && (!q || u.name.includes(token.query) || u.loginId.includes(q) || (u.tags ?? []).some((t) => t.toLowerCase().includes(q))))
          .map((u) => ({ key: u.id, label: u.name, sub: [tagText(u), u.loginId].filter(Boolean).join(' · '), insert: `@${u.name}` }))
      : COMMANDS.filter(([k]) => !q || k.startsWith(q)).map(([k, l, sub]) => ({ key: k, label: l, sub, insert: `/${k}` }))
  const cur = Math.min(sel, Math.max(0, options.length - 1))
  const open = !!token && options.length > 0

  /** 입력이 바뀔 때 */
  const update = (v: string, pos: number) => { setText(v); setToken(tokenAt(v, pos)); setSel(0) }
  const choose = (o: MentionOption) => {
    if (!token) return
    if (o.run) { o.run(); caret.current = token.start; setText(text.slice(0, token.start) + text.slice(token.end)); setToken(null); return }
    if (token.kind === '@') picks.current.push({ name: o.label, id: o.key })
    const r = replaceToken(text, token, o.insert!)
    caret.current = r.caret; setText(r.text); setToken(null)
  }
  /**
   * 보내기 직전에 서버가 읽는 꼴로 바꾼다: 메뉴로 고른 멤버 @이름 → @[이름](사용자 ID), 노드 #NX-12 → #[NX-12](노드 ID).
   * 서버는 이름으로 사람을 추측하지 않는다 (동명이인). 고르지 않고 손으로 친 @이름은 멘션이 되지 않는다
   */
  const finalize = (v: string) => {
    const left = [...picks.current]
    const byKey = new Map(nodes.map((n) => [n.key, n.id]))
    return v
      .replace(/(?<![\w.[])#([A-Z]+-\d+)(?![\w\]-])/g, (all, key: string) => (byKey.has(key) ? `#[${key}](${byKey.get(key)})` : all))
      .replace(/(?<![\w.])@([가-힣A-Za-z]+)/g, (all, name: string) => {
        const i = left.findIndex((p) => p.name === name)
        if (i < 0) return all
        const [p] = left.splice(i, 1)
        return `@[${p!.name}](${p!.id})`
      })
  }
  /** 메뉴가 열려 있으면 ↑↓ Enter Tab Esc를 가로챈다. 가로챘으면 true */
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!open) return false
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((cur + 1) % options.length); return true }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSel((cur - 1 + options.length) % options.length); return true }
    if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); choose(options[cur]!); return true }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setToken(null); return true }
    return false
  }
  /** 툴바 버튼: 커서 위치에 기호를 넣고 메뉴 열기 */
  const startToken = (k: string) => {
    const pos = ta.current?.selectionStart ?? text.length
    const pre = text.slice(0, pos), lead = pre && !/\s$/.test(pre) ? ' ' : ''
    const v = `${pre}${lead}${k}${text.slice(pos)}`, p = pos + lead.length + 1
    caret.current = p; update(v, p)
  }
  const textareaProps = {
    ref: ta,
    onChange: (e: { target: HTMLTextAreaElement }) => update(e.target.value, e.target.selectionStart),
    onClick: (e: { currentTarget: HTMLTextAreaElement }) => setToken(tokenAt(text, e.currentTarget.selectionStart)),
    onBlur: () => { setTimeout(() => setToken(null), 120) },
  }
  /** 다음 렌더 뒤 커서를 p로 (마크다운 기호 넣기 등) */
  const placeCaret = (p: number) => { caret.current = p }
  /** 지금 선택 범위 [시작, 끝] */
  const selection = (): [number, number] => [ta.current?.selectionStart ?? text.length, ta.current?.selectionEnd ?? text.length]
  return { token, options, cur, open, setSel, choose, finalize, onKeyDown, startToken, placeCaret, selection, reset: () => { setToken(null); picks.current = [] }, textareaProps }
}

export type Mention = ReturnType<typeof useMention>
