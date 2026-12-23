// Composer: 답장 줄 · # @ / 기호 메뉴 · 마크다운 모드(Enter 줄바꿈, Ctrl+Enter 전송, 실시간 미리보기) · /todo /node 명령
import { AtSign, Hash, Paperclip, SendHorizontal, Slash, SquarePen, X } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Button, IconButton } from '@/design/Button'
import { cx } from '@/design/cx'
import { toast } from '@/design/toast'
import { useAllNodes, useUsers } from '@/domain/api'
import type { Channel, Message } from '@/domain/types'
import { isComposing } from '@/hooks/useComposition'
import { useTodoActions, todayIso } from '@/features/todo/useTodoActions'
import { Markdown } from '@/shared/Markdown'
import { mdPlain } from '@/shared/renderMarkdown'
import { MD_TOOLS, mdInsert } from '@/shared/mdInsert'
import { openThread } from '@/shared/openThread'
import { openDialog } from '@/stores/dialogs'
import { parseCommand, replaceToken, tokenAt, type MentionToken } from './mention'
import s from './chatPage.module.css'

interface Option { key: string; label: string; sub?: string; insert?: string; run?: () => void }

export interface ComposerProps {
  channel: Channel
  replyTo: Message | null
  onCancelReply: () => void
  onSend: (text: string, replyTo: string | null) => void
}

export function Composer({ channel, replyTo, onCancelReply, onSend }: ComposerProps) {
  const [text, setText] = useState('')
  const [md, setMd] = useState(false)
  const [token, setToken] = useState<MentionToken | null>(null)
  const [sel, setSel] = useState(0)
  const ta = useRef<HTMLTextAreaElement>(null)
  const caret = useRef<number | null>(null)
  const nodes = useAllNodes()
  const users = useUsers().data ?? []
  const todo = useTodoActions()
  const author = replyTo && users.find((u) => u.id === replyTo.userId)?.name
  useLayoutEffect(() => {
    if (caret.current === null || !ta.current) return
    ta.current.focus(); ta.current.setSelectionRange(caret.current, caret.current); caret.current = null
  }, [text])

  const q = token?.query.toLowerCase() ?? ''
  const options: Option[] = !token ? [] : token.kind === '#'
    ? [...nodes.filter((n) => !q || n.id.toLowerCase().includes(q) || n.title.toLowerCase().includes(q)).slice(0, 8)
        .map((n) => ({ key: n.id, label: `${n.id} ${n.title}`, insert: `#${n.id}` })),
       { key: '__new', label: `새 노드 만들기${token.query ? `: ${token.query}` : ''}`, run: () => openDialog('nodeCreate', { title: token.query, projectId: channel.projectId ?? undefined }) }]
    : token.kind === '@'
      ? users.filter((u) => channel.members.includes(u.id) && (!q || u.name.includes(token.query) || u.loginId.includes(q))).map((u) => ({ key: u.id, label: u.name, sub: u.loginId, insert: `@${u.name}` }))
      : ([['todo', '오늘 Todo로 추가', '/todo 내용'], ['node', '노드 만들기', '/node 제목'], ['thread', '노드 스레드 열기', '/thread NX-123']] as const)
          .filter(([k]) => !q || k.startsWith(q)).map(([k, l, sub]) => ({ key: k, label: l, sub, insert: `/${k}` }))
  const cur = Math.min(sel, Math.max(0, options.length - 1))
  const update = (v: string, pos: number) => { setText(v); setToken(tokenAt(v, pos)); setSel(0) }
  const choose = (o: Option) => {
    if (!token) return
    if (o.run) { o.run(); caret.current = token.start; setText(text.slice(0, token.start) + text.slice(token.end)); setToken(null); return }
    const r = replaceToken(text, token, o.insert!)
    caret.current = r.caret; setText(r.text); setToken(null)
  }

  /** 보내기: /todo · /node · /thread 명령은 메시지 대신 바로 실행 */
  const submit = () => {
    const v = text.trim()
    if (!v) return
    const cmd = parseCommand(v)
    if (cmd?.cmd === 'todo') { if (cmd.arg) void todo.add({ title: cmd.arg, date: todayIso() }); else toast('/todo 뒤에 할 일을 적어 주세요', { kind: 'warn' }) }
    else if (cmd?.cmd === 'node') openDialog('nodeCreate', { title: cmd.arg, projectId: channel.projectId ?? undefined })
    else if (cmd?.cmd === 'thread') { const id = /#?([A-Z]+-\d+)/.exec(cmd.arg)?.[1]; if (id) openThread(id); else toast('/thread 뒤에 노드 번호를 적어 주세요', { kind: 'warn' }) }
    else onSend(v, replyTo?.id ?? null)
    setText(''); setToken(null); onCancelReply()
  }
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (isComposing(e)) return
    if (token && options.length) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setSel((cur + 1) % options.length); return }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSel((cur - 1 + options.length) % options.length); return }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); choose(options[cur]!); return }
      if (e.key === 'Escape') { e.preventDefault(); setToken(null); return }
    }
    if (e.key === 'Escape' && replyTo) { e.preventDefault(); onCancelReply(); return }
    if (e.key !== 'Enter') return
    // 마크다운 모드: Enter 줄바꿈, Ctrl+Enter 전송 / 보통: Enter 전송, Shift+Enter 줄바꿈
    if (md ? e.ctrlKey || e.metaKey : !e.shiftKey) { e.preventDefault(); submit() }
  }
  const insertMark = (mark: string) => {
    const el = ta.current
    if (!el) return
    const r = mdInsert(text, el.selectionStart, el.selectionEnd, mark)
    caret.current = r.selEnd; setText(r.value)
  }
  const startToken = (k: string) => {
    const el = ta.current, pos = el?.selectionStart ?? text.length
    const pre = text.slice(0, pos), lead = pre && !/\s$/.test(pre) ? ' ' : ''
    const v = `${pre}${lead}${k}${text.slice(pos)}`, p = pos + lead.length + 1
    caret.current = p; update(v, p)
  }

  return (
    <div className={s.composer}>
      {replyTo && (
        <div className={s.replyBar}>
          <b>{author}님에게 답장</b><span>{mdPlain(replyTo.text, 50)}</span>
          <IconButton icon={X} size="sm" label="답장 취소|Esc" onClick={onCancelReply} />
        </div>
      )}
      {token && options.length > 0 && (
        <div className={s.mention} role="listbox" aria-label={token.kind === '#' ? '노드' : token.kind === '@' ? '멤버' : '명령'}>
          <div className={s.mentionHead}>{token.kind === '#' ? '# 노드' : token.kind === '@' ? '@ 멤버' : '/ 명령'} <small>↑↓ · Enter/Tab · Esc</small></div>
          {options.map((o, i) => (
            <div key={o.key} role="option" aria-selected={i === cur} className={cx(s.mentionItem, i === cur && s.on)}
              onMouseDown={(e) => { e.preventDefault(); choose(o) }} onMouseMove={() => setSel(i)}>
              <span>{o.label}</span>{o.sub && <small>{o.sub}</small>}
            </div>
          ))}
        </div>
      )}
      {md && (
        <div className={s.mdBar}>{MD_TOOLS.map(([mark, icon, name]) => <IconButton key={mark} icon={icon} size="sm" label={name} onMouseDown={(e) => e.preventDefault()} onClick={() => insertMark(mark)} />)}</div>
      )}
      <div className={cx(s.inputRow, md && s.withPreview)}>
        <textarea ref={ta} rows={md ? 4 : 1} value={text} aria-label="메시지 입력"
          placeholder={md ? '마크다운으로 작성 (Ctrl+Enter 전송)' : `${channel.type === 'channel' ? `#${channel.name}` : '대화'}에 메시지 보내기 (# 노드 · @ 멤버 · / 명령)`}
          onChange={(e) => update(e.target.value, e.target.selectionStart)} onKeyDown={onKeyDown}
          onClick={(e) => setToken(tokenAt(text, e.currentTarget.selectionStart))} onBlur={() => setTimeout(() => setToken(null), 120)} />
        {md && <div className={s.livePreview} aria-label="미리보기">{text.trim() ? <Markdown source={text} /> : <span>미리보기</span>}</div>}
      </div>
      <div className={s.toolbar}>
        <IconButton icon={Paperclip} label="파일 첨부" onClick={() => toast('파일 업로드는 백엔드 연동 단계에서 연결됩니다')} />
        <IconButton icon={Hash} label="노드 언급" onClick={() => startToken('#')} />
        <IconButton icon={AtSign} label="멤버 멘션" onClick={() => startToken('@')} />
        <IconButton icon={Slash} label="명령" onClick={() => { if (!text.trim()) startToken('/') }} />
        <Button size="sm" variant={md ? 'primary' : 'ghost'} icon={SquarePen} aria-pressed={md} onClick={() => setMd(!md)}>마크다운</Button>
        <span style={{ flex: 1 }} />
        <small className={s.keys}>{md ? 'Enter 줄바꿈 · Ctrl+Enter 전송' : 'Enter 전송 · Shift+Enter 줄바꿈'}</small>
        <Button size="sm" variant="primary" icon={SendHorizontal} disabled={!text.trim()} onClick={submit}>전송</Button>
      </div>
    </div>
  )
}
