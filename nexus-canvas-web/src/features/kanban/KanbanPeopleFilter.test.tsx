import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import type { User } from '@/domain/types'
import { KanbanPeopleFilter } from './KanbanPeopleFilter'

const u = (id: string, name: string, tags: string[] = []): User => ({ id, loginId: id, name, role: 'user', color: '#888', tags })
const members = [u('a', '김민준', ['백엔드']), u('b', '김민서'), u('c', '이서연', ['선임']), u('d', '박지훈'), u('e', '이서연', ['모바일 결재']), u('f', '최유나')]

function Harness() {
  const [picked, setPicked] = useState<string[]>([])
  return <KanbanPeopleFilter members={members} picked={picked} onToggle={(id) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id])} />
}

describe('노드 보드 담당자 필터', () => {
  it('앞의 4명은 [아바타 + 이름] 칩, 나머지는 [+N]', () => {
    render(<Harness />)
    const group = screen.getByRole('group', { name: '담당자' })
    expect(within(group).getByRole('button', { name: '김민준 #백엔드' })).toHaveTextContent('민준김민준')
    expect(within(group).getByRole('button', { name: '김민서' })).toBeInTheDocument()
    expect(within(group).getByRole('button', { name: '담당자 2명 더 보기' })).toHaveTextContent('+2')
  })

  it('[+N] 목록에서 이름과 태그로 동명이인을 골라 칩으로 보인다', async () => {
    render(<Harness />)
    await userEvent.click(screen.getByRole('button', { name: '담당자 2명 더 보기' }))
    const list = screen.getByRole('group', { name: '담당자 전체' })
    await userEvent.click(within(list).getByRole('button', { name: '이서연 #모바일 결재' }))
    // 고른 사람은 목록을 닫아도 칩으로 남는다
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('group', { name: '담당자 전체' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '이서연 #모바일 결재' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '담당자 1명 더 보기' })).toBeInTheDocument()
  })
})
