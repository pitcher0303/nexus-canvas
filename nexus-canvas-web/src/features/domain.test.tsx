// 2단계 공용 도메인: 미리보기 · 노드 메뉴 · 재오픈 안내 · Todo 추가 창 (가짜 API 위에서)
import { act, fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { openDialog } from '@/stores/dialogs'
import { useUiStore } from '@/stores/ui'
import { renderRoute } from '@/test/render'

const peek = async (id: string) => {
  renderRoute('/')
  await screen.findByText('Nexus 플랫폼', { selector: '[aria-label="스페이스 전환"] span' })
  act(() => useUiStore.getState().openPeek({ kind: 'node', id }))
  return screen.findByRole('complementary', { name: '노드 미리보기' })
}

describe('노드 미리보기', () => {
  it('제목·상태·가족 트리를 보여 주고 Esc로 닫힌다', async () => {
    const panel = await peek('NX-104')
    expect(await within(panel).findByRole('heading', { name: '# @ / 컨텍스트 메뉴' })).toBeInTheDocument()
    expect(within(panel).getByRole('combobox', { name: '상태' })).toHaveTextContent('진행 중')
    expect(within(panel).getByText('실시간 채팅 기능')).toBeInTheDocument()   // 루트 노드 NX-101 (트리)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('complementary', { name: '노드 미리보기' })).not.toBeInTheDocument()
  })

  it('스레드가 있는 노드에만 스레드 아이콘이 붙고, 누르면 스레드가 열린다', async () => {
    const panel = await peek('NX-104')
    expect(await within(panel).findByText('스레드 없음')).toBeInTheDocument()
    await userEvent.click(await within(panel).findByRole('button', { name: /^스레드 열기 \(NX-103/ }))
    expect(within(panel).queryByRole('button', { name: /^스레드 열기 \(NX-104/ })).not.toBeInTheDocument()
    expect(await screen.findByRole('region', { name: 'NX-103 스레드' })).toBeInTheDocument()
  })

  it('완료된 상위 아래 노드를 다시 열면 상위도 다시 열리고 알려 준다', async () => {
    const panel = await peek('NX-131')
    await userEvent.click(await within(panel).findByRole('combobox', { name: '상태' }))
    await userEvent.click(screen.getByRole('option', { name: '할 일' }))
    expect(await screen.findByText(/상위 노드 NX-130이\(가\) 다시 열렸어요/)).toBeInTheDocument()
  })

  it('트리 행을 우클릭하면 공용 노드 메뉴가 열린다', async () => {
    const panel = await peek('NX-104')
    const row = (await within(panel).findByText('파일 첨부 업로드')).closest('[data-node]')!
    fireEvent.contextMenu(row)
    const menu = screen.getByRole('menu', { name: 'NX-105 파일 첨부 업로드' })
    for (const label of ['노드 상세', '노드 스레드 열기', 'Todo로 추가…', '기간 편집', 'ID 복사', '완료로 표시', '하위 노드 추가', '새 상위 노드로 묶기'])
      expect(within(menu).getByRole('menuitem', { name: new RegExp(label) })).toBeInTheDocument()
  })
})

describe('Todo 추가 창', () => {
  it('같은 날 같은 제목이 있으면 연결만 합친다고 알려 준다', async () => {
    renderRoute('/')
    await screen.findByText('Nexus 플랫폼', { selector: '[aria-label="스페이스 전환"] span' })
    act(() => openDialog('todoAdd', { title: '주간 회의 자료 정리' }))
    const dialog = await screen.findByRole('dialog', { name: 'Todo 추가' })
    expect(await within(dialog).findByRole('button', { name: '연결만 합치기' })).toBeInTheDocument()
    await userEvent.clear(within(dialog).getByLabelText('할 일'))
    await userEvent.type(within(dialog).getByLabelText('할 일'), '새 일 #NX-104')
    expect(within(dialog).getByText(/제목에서 NX-104 도 연결/)).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: '추가' }))
    expect(await screen.findByText('Todo를 추가했어요: 새 일 #NX-104')).toBeInTheDocument()
  })
})
