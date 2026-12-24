import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { Select } from './Select'

function Harness() {
  const [v, setV] = useState('b')
  return (
    <>
      <Select aria-label="과일" value={v} onChange={(e) => setV(e.target.value)}>
        <option value="a">사과</option><option value="b">바나나</option>{[<option key="c" value="c">체리</option>]}
      </Select>
      <output aria-label="고른 값">{v}</output>
    </>
  )
}

describe('Select (드롭다운)', () => {
  it('누르면 목록이 열리고, 고르면 닫히며 값이 바뀐다', async () => {
    render(<Harness />)
    const box = screen.getByRole('combobox', { name: '과일' })
    expect(box).toHaveTextContent('바나나')
    await userEvent.click(box)
    expect(screen.getByRole('option', { name: '바나나' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(screen.getByRole('option', { name: '체리' }))
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(screen.getByLabelText('고른 값')).toHaveTextContent('c')
  })

  it('키보드: ↓로 열고 ↑↓로 옮겨 Enter로 고른다, Esc는 그냥 닫는다', async () => {
    render(<Harness />)
    screen.getByRole('combobox', { name: '과일' }).focus()
    await userEvent.keyboard('{ArrowDown}{ArrowUp}{Enter}')
    expect(screen.getByLabelText('고른 값')).toHaveTextContent('a')
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(screen.getByLabelText('고른 값')).toHaveTextContent('a')
  })
})
