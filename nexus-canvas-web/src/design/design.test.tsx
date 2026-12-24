import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ProgressBar } from './display'
import { dueText, dueTone } from './due'
import { TextInput } from './inputs'
import { ConfirmDialog, Modal } from './Modal'

const today = new Date(2025, 2, 14)

describe('마감 표시', () => {
  it('지남은 late, 2일 이내는 soon, 완료면 normal', () => {
    expect(dueTone('2025-03-13', false, today)).toBe('late')
    expect(dueTone('2025-03-16', false, today)).toBe('soon')
    expect(dueTone('2025-03-17', false, today)).toBe('normal')
    expect(dueTone('2025-03-01', true, today)).toBe('normal')
    expect(dueText('2025-03-15', today)).toBe('내일')
    expect(dueText('2025-04-02', today)).toBe('4/2')
  })
})

describe('입력창 onEnter', () => {
  it('한글 조합 중 Enter는 무시하고, 조합이 끝난 Enter만 한 번 실행한다', () => {
    const onEnter = vi.fn()
    render(<TextInput aria-label="할 일" onEnter={onEnter} />)
    const input = screen.getByLabelText('할 일')
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })
    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true })
    expect(onEnter).not.toHaveBeenCalled()
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onEnter).toHaveBeenCalledTimes(1)
  })
})

describe('ProgressBar', () => {
  it('null이면 그리지 않고, 값은 0~100%로 자른다', () => {
    const { container, rerender } = render(<ProgressBar value={null} />)
    expect(container).toBeEmptyDOMElement()
    rerender(<ProgressBar value={1.4} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
  })
})

describe('Modal', () => {
  it('Esc는 닫기, 입력창에서 Enter는 확인', async () => {
    const onClose = vi.fn(), onConfirm = vi.fn()
    render(<Modal open title="새 스프린트" onClose={onClose} onConfirm={onConfirm}><input aria-label="이름" /></Modal>)
    expect(screen.getByRole('dialog', { name: '새 스프린트' })).toBeInTheDocument()
    expect(screen.getByLabelText('이름')).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(onConfirm).toHaveBeenCalledTimes(1)
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('닫으면 애니메이션 뒤에 사라진다', () => {
    vi.useFakeTimers()
    const { rerender } = render(<Modal open title="창" onClose={() => {}} />)
    rerender(<Modal open={false} title="창" onClose={() => {}} />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(200) })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    vi.useRealTimers()
  })

  it('ConfirmDialog는 확인 시 onConfirm 다음 onClose', async () => {
    const calls: string[] = []
    render(<ConfirmDialog open title="삭제할까요?" confirmText="삭제" danger onConfirm={() => calls.push('confirm')} onClose={() => calls.push('close')} />)
    await userEvent.click(screen.getByRole('button', { name: '삭제' }))
    expect(calls).toEqual(['confirm', 'close'])
  })
})
