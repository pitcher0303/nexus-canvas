// 미리보기: 모달 · 토스트 · 메뉴·안내 · 분할 · 마크다운
import { CalendarRange, CircleCheck, ExternalLink, MessagesSquare, Pin, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/design/Button'
import { TextInput } from '@/design/inputs'
import { ConfirmDialog, Modal } from '@/design/Modal'
import { toast } from '@/design/toast'
import { useSplitWidth } from '@/hooks/useSplitter'
import { ActionHint } from '@/shared/ActionHint'
import { openMenu, type MenuItem } from '@/shared/contextMenu'
import { HINT_KEYS } from '@/shared/hint'
import { Markdown } from '@/shared/Markdown'
import { MarkdownEditor } from '@/shared/MarkdownEditor'
import { Splitter } from '@/shared/Splitter'
import { Row, Section } from './parts'
import s from './Preview.module.css'

const SAMPLE = `## 로그인 화면\n**굵게**, *기울임*, ~~취소~~, \`코드\`\n- #NX-12 참고 (@프로브 확인 부탁)\n- 메일 a@b.com 은 멘션 아님\n\n> 인용문\n\n\`\`\`ts\nconst x = '#NX-1 @무시'\n\`\`\`\n<script>alert(1)</script> [링크](https://example.com)`

const MENU: MenuItem[] = [
  { icon: ExternalLink, label: '상세 열기', kbd: 'Enter', run: () => toast('상세') },
  { icon: MessagesSquare, label: '스레드', run: () => toast('스레드') },
  { icon: CalendarRange, label: '기간 편집', run: () => toast('기간 편집') },
  { icon: Pin, label: '가족 강조 고정', disabled: true, run: () => {} },
  'separator',
  { icon: CircleCheck, label: '완료로 바꾸기', run: () => toast('완료했어요', { kind: 'ok' }) },
  { icon: Trash2, label: '삭제', danger: true, run: () => toast('삭제했어요', { kind: 'warn' }) },
]

export function OverlaySections() {
  const [modal, setModal] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [name, setName] = useState('')
  const [md, setMd] = useState(SAMPLE)
  const width = useSplitWidth('preview', 280)
  return (
    <>
      <Section id="modal" title="Modal · ConfirmDialog" desc="Enter = 확인, Esc = 닫기, 바깥 누르면 닫힘. 열고 닫을 때 애니메이션">
        <Row cap="열기">
          <Button onClick={() => setModal(true)}>모달 열기</Button>
          <Button variant="danger" onClick={() => setConfirm(true)}>삭제 확인 열기</Button>
        </Row>
        <Modal open={modal} title="새 스프린트" onClose={() => setModal(false)}
          onConfirm={() => { toast(`만들었어요: ${name || '이름 없음'}`, { kind: 'ok' }); setModal(false) }}
          footer={<><Button variant="ghost" onClick={() => setModal(false)}>취소</Button><Button variant="primary" onClick={() => setModal(false)}>만들기</Button></>}>
          <label>이름<TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="스프린트 4" /></label>
        </Modal>
        <ConfirmDialog open={confirm} title="노드를 삭제할까요?" body="하위 노드 3개도 함께 삭제됩니다." confirmText="삭제" danger
          onConfirm={() => toast('삭제했어요', { kind: 'warn', action: { label: '되돌리기', run: () => toast('되돌렸어요') } })} onClose={() => setConfirm(false)} />
      </Section>

      <Section id="toast" title="Toast" desc="오른쪽 아래, 3.8초 뒤 사라짐. 링크·버튼을 붙일 수 있다">
        <Row cap="종류">
          <Button onClick={() => toast('알림 설정을 저장했어요')}>info</Button>
          <Button onClick={() => toast('노드를 완료했어요', { kind: 'ok' })}>ok</Button>
          <Button onClick={() => toast('마감이 지났어요', { kind: 'warn' })}>warn</Button>
          <Button onClick={() => toast('NX-12를 만들었어요', { kind: 'ok', link: { label: '열기', to: '/canvas' } })}>링크</Button>
          <Button onClick={() => toast('대화방을 나갔어요', { action: { label: '되돌리기', run: () => toast('다시 들어왔어요') } })}>버튼</Button>
        </Row>
      </Section>

      <Section id="menu" title="ContextMenu · ActionHint" desc="카드에 마우스를 올리면 0.35초 뒤 안내, 우클릭이나 ⋯ 버튼으로 메뉴. ↑↓ 이동, Esc 닫기">
        <Row cap="대상">
          <ActionHint hint={{ title: 'NX-12 로그인 화면', keys: [HINT_KEYS.open, ['끌기', '다른 스테이지로 이동'], HINT_KEYS.menu] }}>
            <div className={s.target} onContextMenu={(e) => openMenu(e, MENU, 'NX-12 로그인 화면')} onClick={() => toast('상세 열기')}>NX-12 로그인 화면</div>
          </ActionHint>
          <Button onClick={(e) => openMenu(e, MENU, '⋯ 버튼으로 연 메뉴')}>⋯ 메뉴</Button>
        </Row>
      </Section>

      <Section id="splitter" title="Splitter" desc="손잡이를 끌어 오른쪽 너비 조절(200~480), 두 번 누르면 기본값. 너비는 브라우저에 기억된다">
        <div className={s.split}>
          <div>왼쪽 영역 (나머지 너비)</div>
          <Splitter storageKey="preview" defaultWidth={280} min={200} max={480} />
          <div style={{ width }}>오른쪽 영역 {width}px</div>
        </div>
      </Section>

      <Section id="markdown" title="Markdown · MarkdownEditor" desc="원문 HTML은 글자로 보이고, 코드 안의 #노드·@멘션은 바꾸지 않는다. 이메일은 멘션이 아니다">
        <div className={s.cols}>
          <MarkdownEditor value={md} onChange={setMd} rows={10} />
          <Markdown source={md} meName="프로브" onNodeClick={(id) => toast(`노드 ${id} 열기`)} />
        </div>
      </Section>
    </>
  )
}
