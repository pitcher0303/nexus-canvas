// 미리보기: 버튼 · 입력 · 선택 · 표시
import { addDays, format } from 'date-fns'
import { CircleCheck, Plus, Settings, Star, Trash2, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Button, IconButton } from '@/design/Button'
import { FilterChip, SegmentedControl } from '@/design/choice'
import { Avatar, AvatarStack, CountBadge, DueLabel, EmptyState, Kbd, PriorityTag, ProgressBar, StatusBadge, Tag } from '@/design/display'
import { Checkbox, DateInput, SearchInput, Select, Switch, TextInput } from '@/design/inputs'
import { toast } from '@/design/toast'
import { Row, Section } from './parts'

const day = (n: number) => format(addDays(new Date(), n), 'yyyy-MM-dd')
const PEOPLE = [{ name: '김프로브', color: '#5b5bf0' }, { name: '이디자', color: '#e0559b' }, { name: '박백엔', color: '#16a34a' }, { name: '최기획', color: '#f59e0b' }, { name: '정테스', color: '#0ea5e9' }]

export function BasicsSections() {
  const [text, setText] = useState('')
  const [prio, setPrio] = useState('mid')
  const [checked, setChecked] = useState(true)
  const [on, setOn] = useState(false)
  const [view, setView] = useState<'day' | 'week' | 'month'>('week')
  const [chips, setChips] = useState({ todo: true, node: false, mine: true })
  const flip = (k: keyof typeof chips) => setChips((c) => ({ ...c, [k]: !c[k] }))
  return (
    <>
      <Section id="buttons" title="Button · IconButton" desc="누르면 살짝 줄어든다. IconButton은 label이 접근성 이름과 호버 안내('제목|설명')가 된다">
        <Row cap="variant">
          <Button>기본</Button><Button variant="primary" icon={Plus}>새 노드</Button>
          <Button variant="ghost">취소</Button><Button variant="danger" icon={Trash2}>삭제</Button>
        </Row>
        <Row cap="size · 상태">
          <Button size="sm">작게</Button><Button size="lg">크게</Button><Button loading>저장 중</Button><Button disabled>사용 불가</Button>
          <Button hint="호버 안내|title 대신 data-hint 로 보여 준다">안내 있는 버튼</Button>
        </Row>
        <Row cap="IconButton">
          <IconButton icon={Settings} label="설정|스페이스 설정 열기" /><IconButton icon={Star} label="즐겨찾기" active />
          <IconButton icon={UserRound} label="멤버" bordered /><IconButton icon={Trash2} label="삭제" size="sm" />
        </Row>
      </Section>

      <Section id="inputs" title="TextInput · SearchInput · DateInput · Select · Checkbox · Switch" desc="onEnter는 한글 조합 중 Enter를 무시한다. '할 일' 입력 뒤 Enter로 확인">
        <Row cap="텍스트">
          <TextInput placeholder="할 일 입력 후 Enter" value={text} onChange={(e) => setText(e.target.value)}
            onEnter={() => { toast(`입력: ${text || '(빈 값)'}`); setText('') }} style={{ width: 260 }} />
          <SearchInput placeholder="노드 검색" style={{ width: 240 }} onEnter={(e) => toast(`검색: ${e.currentTarget.value}`)} />
        </Row>
        <Row cap="날짜 · 선택">
          <DateInput defaultValue={day(0)} />
          <Select value={prio} onChange={(e) => setPrio(e.target.value)}><option value="high">높음</option><option value="mid">보통</option><option value="low">낮음</option></Select>
        </Row>
        <Row cap="체크 · 스위치">
          <Checkbox checked={checked} onChange={setChecked} aria-label="완료" /><Checkbox checked={checked} onChange={setChecked} size="sm" aria-label="완료(작게)" />
          <Switch checked={on} onChange={setOn} aria-label="알림 받기" /><span>{on ? '알림 받음' : '알림 끔'}</span>
        </Row>
      </Section>

      <Section id="choice" title="SegmentedControl · FilterChip">
        <Row cap="세그먼트">
          <SegmentedControl label="보기" value={view} onChange={setView} items={[['day', '일'], ['week', '주'], ['month', '월']]} />
          <span>{view}</span>
        </Row>
        <Row cap="필터 칩">
          <FilterChip active={chips.todo} onToggle={() => flip('todo')} color="var(--todo)" icon={CircleCheck}>Todo</FilterChip>
          <FilterChip active={chips.node} onToggle={() => flip('node')}>노드</FilterChip>
          <FilterChip active={chips.mine} onToggle={() => flip('mine')} color="var(--mine)" icon={UserRound}>내 노드만</FilterChip>
        </Row>
      </Section>

      <Section id="display" title="Avatar · Badge · Tag · DueLabel · ProgressBar · EmptyState">
        <Row cap="아바타">
          <Avatar user={PEOPLE[0]!} /><Avatar user={PEOPLE[1]!} size={32} /><AvatarStack users={PEOPLE} max={3} />
        </Row>
        <Row cap="상태 · 우선순위">
          <StatusBadge name="할 일" color="#8389a3" /><StatusBadge name="진행 중" color="#5b5bf0" /><StatusBadge name="완료" color="#16a34a" />
          <PriorityTag priority="high" /><PriorityTag priority="mid" /><PriorityTag priority="low" />
        </Row>
        <Row cap="마감">
          <DueLabel due={day(-2)} /><DueLabel due={day(0)} /><DueLabel due={day(2)} /><DueLabel due={day(9)} /><DueLabel due={day(-2)} done />
        </Row>
        <Row cap="진행률">
          <ProgressBar value={0} /><ProgressBar value={0.35} /><ProgressBar value={1} width={120} /><ProgressBar value={null} /><span>← null은 안 그림</span>
        </Row>
        <Row cap="태그 · 키 · 수">
          <Tag>기본</Tag><Tag tone="pri">스프린트 3</Tag><Tag tone="ok">완료</Tag><Tag tone="on">선택</Tag>
          <Kbd>Ctrl</Kbd><Kbd>K</Kbd><CountBadge count={3} /><CountBadge count={120} /><CountBadge count={5} muted />
        </Row>
        <EmptyState icon={CircleCheck} text="오늘 할 일이 없어요" />
      </Section>
    </>
  )
}
