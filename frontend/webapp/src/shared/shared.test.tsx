import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Trash2 } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import { toast, useToastStore } from '@/design/toast'
import { ContextMenuHost } from './ContextMenuHost'
import { openMenu } from './contextMenu'
import { renderMarkdown } from './renderMarkdown'
import { mdInsert } from './mdInsert'

describe('renderMarkdown', () => {
  it('원문 HTML·스크립트는 실행되지 않는 글자로 남는다', () => {
    const html = renderMarkdown('<script>alert(1)</script><img src=x onerror=alert(1)>')
    expect(html).not.toMatch(/<script|<img/)
    expect(html).toContain('&lt;script&gt;')
  })

  it('마크다운 이미지 문법도 보이지 않는다 (외부 주소로 읽음을 몰래 알아내지 못하게)', () => {
    const html = renderMarkdown('보세요 ![x](http://evil.example/p.png?to=me) 끝')
    expect(html).not.toMatch(/<img/)
    expect(html).toContain('보세요')
  })

  it('#노드와 @멘션을 바꾸고, 내 이름이면 강조한다', () => {
    const html = renderMarkdown('#NX-12 확인 @프로브 @이디자', { meName: '프로브' })
    expect(html).toContain('data-node="NX-12"')
    expect(html).toMatch(/class="md-mention md-me" data-mention="프로브"/)
    expect(html).toMatch(/class="md-mention" data-mention="이디자"/)
  })

  it('코드 안과 이메일은 바꾸지 않는다', () => {
    const html = renderMarkdown('`#NX-1 @a` 메일 a@b.com')
    expect(html).not.toContain('data-node')
    expect(html).not.toContain('data-mention')
  })

  it('plain이면 노드를 칩 대신 글자로, 링크는 새 창으로', () => {
    expect(renderMarkdown('#NX-3', { plain: true })).toContain('<b class="md-tid">NX-3</b>')
    expect(renderMarkdown('[문서](https://example.com)')).toMatch(/target="_blank".*rel="noopener noreferrer"|rel="noopener noreferrer".*target="_blank"/)
  })
})

describe('mdInsert', () => {
  it('선택 영역을 감싸고, 줄 앞 기호는 줄 머리에 넣는다', () => {
    expect(mdInsert('안녕 세상', 3, 5, '**')).toEqual({ value: '안녕 **세상**', selStart: 5, selEnd: 7 })
    expect(mdInsert('첫 줄\n둘째', 6, 6, '- ').value).toBe('첫 줄\n- 둘째')
    expect(mdInsert('', 0, 0, '`').value).toBe('`텍스트`')
  })
})

describe('ContextMenu', () => {
  it('열고 항목을 누르면 실행 후 닫히고, 바깥을 누르면 닫힌다', async () => {
    const run = vi.fn()
    render(<><button onContextMenu={(e) => openMenu(e, [{ icon: Trash2, label: '삭제', danger: true, run }], 'NX-1')}>대상</button><ContextMenuHost /></>)
    fireEvent.contextMenu(screen.getByText('대상'))
    expect(screen.getByRole('menu', { name: 'NX-1' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('menuitem', { name: '삭제' }))
    expect(run).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    fireEvent.contextMenu(screen.getByText('대상'))
    fireEvent.mouseDown(document.body)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
})

describe('toast', () => {
  it('3.8초 뒤 사라짐 표시, 잠시 뒤 목록에서 빠진다', () => {
    vi.useFakeTimers()
    act(() => { toast('저장했어요', { kind: 'ok' }) })
    expect(useToastStore.getState().items).toHaveLength(1)
    act(() => { vi.advanceTimersByTime(3800) })
    expect(useToastStore.getState().items[0]?.leaving).toBe(true)
    act(() => { vi.advanceTimersByTime(300) })
    expect(useToastStore.getState().items).toHaveLength(0)
    vi.useRealTimers()
  })
})
