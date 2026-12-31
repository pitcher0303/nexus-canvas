// DateInput: 달력에서 고르기, 직접 치기, min, Esc
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DateInput } from './DatePicker'

describe('DateInput', () => {
  it('입력창을 누르면 달력이 열리고 날짜를 고르면 onChange를 부른다', async () => {
    const onChange = vi.fn()
    render(<DateInput aria-label="마감" value="2025-03-14" onChange={onChange} min="2025-03-10" />)
    await userEvent.click(screen.getByRole('textbox', { name: '마감' }))
    expect(screen.getByRole('button', { name: '2025-03-09' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: '2025-03-20' }))
    expect(onChange).toHaveBeenCalledWith({ target: { value: '2025-03-20' } })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('직접 친 값은 날짜가 완성됐을 때만 알린다', () => {
    const onChange = vi.fn()
    render(<DateInput aria-label="시작" value="" onChange={onChange} />)
    const input = screen.getByRole('textbox', { name: '시작' })
    fireEvent.change(input, { target: { value: '2025-03' } })
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.change(input, { target: { value: '2025-03-01' } })
    expect(onChange).toHaveBeenCalledWith({ target: { value: '2025-03-01' } })
  })

  it('Esc는 달력만 닫는다', async () => {
    render(<DateInput aria-label="시작" defaultValue="2025-03-01" />)
    await userEvent.click(screen.getByRole('textbox', { name: '시작' }))
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
