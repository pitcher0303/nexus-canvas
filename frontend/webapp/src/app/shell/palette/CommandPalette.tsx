// CommandPalette: 화면 가운데 검색·명령 창 (docs/react-spec/03-app-shell.md)
// 열기: Ctrl/⌘+K · 입력 중이 아닐 때 / 또는 # @ $ ! > · 상단 검색 버튼. ↑↓ 이동, Enter 기본 동작, → (끝에서)·우클릭·⋯ = 동작 메뉴, Esc 닫기
import { Ellipsis, Search } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '@/design/cx'
import { isComposing } from '@/hooks/useComposition'
import { openMenu, useContextMenuStore } from '@/shared/contextMenu'
import { parseQuery, SCOPES, usePaletteStore } from '@/stores/palette'
import { groupName, usePaletteItems, type PaletteItem } from './usePaletteItems'
import s from './CommandPalette.module.css'

const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))

/** 전역 단축키 등록 */
function usePaletteShortcuts() {
  const show = usePaletteStore((st) => st.show)
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); show(usePaletteStore.getState().query); return }
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target) || usePaletteStore.getState().open) return
      if (document.querySelector('[role=dialog][aria-modal=true], [role=menu]')) return
      if (e.key === '/') { e.preventDefault(); show('') }
      else if ('#@$!>'.includes(e.key) && e.key.length === 1) { e.preventDefault(); show(e.key) }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [show])
}

export function CommandPalette() {
  usePaletteShortcuts()
  const { open, query, setQuery, hide } = usePaletteStore()
  if (!open) return null
  return createPortal(<PaletteBox query={query} setQuery={setQuery} hide={hide} />, document.body)
}

function PaletteBox({ query, setQuery, hide }: { query: string; setQuery: (q: string) => void; hide: () => void }) {
  const items = usePaletteItems(query)
  const [sel, setSel] = useState(0)
  const [scope] = parseQuery(query)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const cur = Math.min(sel, Math.max(0, items.length - 1))
  useEffect(() => { input.current?.focus() }, [])
  useEffect(() => { list.current?.querySelector('[aria-selected=true]')?.scrollIntoView?.({ block: 'nearest' }) }, [cur])

  const run = (it: PaletteItem) => { hide(); it.primary() }
  const actionsMenu = (it: PaletteItem, e?: MouseEvent) => {
    if (!it.actions?.length) return
    const wrap = (m: typeof it.actions) => m.map((a) => (a === 'separator' ? a : { ...a, run: () => { hide(); a.run() } }))
    if (e) { openMenu(e, wrap(it.actions), it.label); return }
    const el = list.current?.querySelector<HTMLElement>('[aria-selected=true]')
    const r = el?.getBoundingClientRect()
    useContextMenuStore.getState().show({ x: (r?.right ?? 400) - 240, y: r?.bottom ?? 200, items: wrap(it.actions), title: it.label })
  }
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (isComposing(e)) return
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hide() }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((cur + 1) % Math.max(1, items.length)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((cur - 1 + items.length) % Math.max(1, items.length)) }
    else if (e.key === 'Enter' && items[cur]) { e.preventDefault(); run(items[cur]) }
    else if (e.key === 'ArrowRight' && items[cur]?.actions && e.currentTarget.selectionStart === e.currentTarget.value.length) { e.preventDefault(); actionsMenu(items[cur]) }
  }
  const setScope = (k: string) => { const [, q] = parseQuery(query); setQuery(k + q); setSel(0); input.current?.focus() }

  return (
    <div className={s.bg} onMouseDown={(e) => { if (e.target === e.currentTarget) hide() }}>
      <div className={s.box} role="dialog" aria-modal="true" aria-label="검색·명령">
        <div className={s.inputRow}>
          <Search size={18} />
          <input ref={input} value={query} placeholder="검색하거나 명령 실행…  (# 노드 · @ 사람 · $ 메시지 · ! Todo · > 명령)"
            role="combobox" aria-expanded aria-controls="palette-list" aria-activedescendant={items[cur] ? `pal-${cur}` : undefined} aria-label="검색어"
            onChange={(e) => { setQuery(e.target.value); setSel(0) }} onKeyDown={onKeyDown} />
        </div>
        <div className={s.scopes}>
          {SCOPES.map((sc) => <button key={sc.key} type="button" aria-pressed={scope === sc.key} onClick={() => setScope(sc.key)}>{sc.label}</button>)}
        </div>
        <div ref={list} id="palette-list" className={s.list} role="listbox" aria-label="결과">
          {items.length === 0 && <div className={s.empty}>결과가 없어요</div>}
          {items.map((it, i) => {
            const head = i === 0 || items[i - 1]!.kind !== it.kind
            return (
              <div key={`${it.kind}:${it.id}`}>
                {head && <div className={s.group}>{groupName(it.kind)}</div>}
                <div id={`pal-${i}`} role="option" aria-selected={i === cur} className={cx(s.item, i === cur && s.on)}
                  onMouseMove={() => setSel(i)} onClick={() => run(it)} onContextMenu={(e) => actionsMenu(it, e)}>
                  <it.icon size={16} />
                  <span className={s.label}>{it.label}</span>
                  {it.sub && <span className={s.sub}>{it.sub}</span>}
                  {it.actions && <button type="button" className={s.more} aria-label="동작 메뉴" onClick={(e) => { e.stopPropagation(); actionsMenu(it, e) }}><Ellipsis size={15} /></button>}
                </div>
              </div>
            )
          })}
        </div>
        <div className={s.foot}><span><kbd>↑↓</kbd> 이동</span><span><kbd>Enter</kbd> 열기</span><span><kbd>→</kbd> 동작</span><span><kbd>Esc</kbd> 닫기</span></div>
      </div>
    </div>
  )
}
