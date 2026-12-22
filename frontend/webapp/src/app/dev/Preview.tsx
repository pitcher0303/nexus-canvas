// 컴포넌트 미리보기 (/dev/preview, 개발 모드 전용). 새 기본 컴포넌트를 만들면 여기에 한 칸 추가한다
import { Link } from 'react-router'
import { BasicsSections } from './PreviewBasics'
import { DomainSections } from './PreviewDomain'
import { OverlaySections } from './PreviewOverlays'
import s from './Preview.module.css'

const SECTIONS = [
  ['buttons', '버튼'], ['inputs', '입력'], ['choice', '선택'], ['display', '표시'],
  ['modal', '모달'], ['toast', '토스트'], ['menu', '메뉴·안내'], ['splitter', '분할'], ['markdown', '마크다운'], ['domain', '노드·Todo'],
] as const

export function Preview() {
  return (
    <div className={s.page}>
      <header className={s.head}>
        <h1>컴포넌트 미리보기</h1>
        <nav>{SECTIONS.map(([id, name]) => <a key={id} href={`#${id}`}>{name}</a>)}</nav>
        <span style={{ flex: 1 }} />
        <Link to="/">앱으로</Link>
      </header>
      <div className={s.body}>
        <BasicsSections />
        <OverlaySections />
        <DomainSections />
      </div>
    </div>
  )
}
