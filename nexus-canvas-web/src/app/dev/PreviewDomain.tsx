// 미리보기: 2단계 공용 도메인 (가짜 API 데이터로 동작)
import { Button } from '@/design/Button'
import { useFocuses } from '@/domain/api'
import { NodeChip, NodeStatusBadge } from '@/features/node/NodeChip'
import { useNodeActions } from '@/features/node/useNodeActions'
import { OverdueToTodayButton, TodoRow } from '@/features/todo/TodoRow'
import { useTodoActions } from '@/features/todo/useTodoActions'
import { Row, Section } from './parts'

export function DomainSections() {
  const node = useNodeActions()
  const todo = useTodoActions()
  const focuses = useFocuses().data ?? []
  return (
    <Section id="domain" title="노드 · Todo 공용 (2단계)" desc="칩·행을 누르면 미리보기, 우클릭하면 공용 메뉴. 가짜 API에 저장되며 새로고침하면 처음으로 돌아간다">
      <Row cap="NodeChip">
        {['NX-101', 'NX-104', 'NX-131', 'POR-3', 'NX-999'].map((id) => <NodeChip key={id} nodeId={id} />)}
      </Row>
      <Row cap="상태 배지">
        {['NX-104', 'NX-112', 'NX-130'].map((id) => <NodeStatusBadge key={id} nodeId={id} />)}
      </Row>
      <Row cap="창 열기">
        <Button onClick={() => node.addRoot()}>새 노드</Button>
        <Button onClick={() => node.addChild('NX-130')}>완료된 NX-130에 하위 추가</Button>
        <Button onClick={() => node.editPeriod('NX-101')}>NX-101 기간 편집</Button>
        <Button onClick={() => todo.openQuickAdd({ title: '주간 회의 자료 정리' })}>중복 Todo 추가</Button>
        <OverdueToTodayButton />
      </Row>
      <div style={{ maxWidth: 420 }}>{focuses.slice(0, 6).map((t) => <TodoRow key={t.id} todo={t} />)}</div>
    </Section>
  )
}
