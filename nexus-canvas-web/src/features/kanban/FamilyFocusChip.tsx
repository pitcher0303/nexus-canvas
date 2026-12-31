// FamilyFocusChip: "NX-101 강조 중 · [루트 노드로 이동] · ×" (칸반·스프린트 공용). 강조 값은 루트 노드 ID라 화면에는 키를 보인다
import { Crosshair, Pin, X } from 'lucide-react'
import { useAllNodes } from '@/domain/api'
import { useUiStore } from '@/stores/ui'
import { scrollToCard } from './kanbanFilter'
import s from './kanban.module.css'

export function FamilyFocusChip() {
  const focus = useUiStore((st) => st.familyFocus)
  const toggle = useUiStore((st) => st.toggleFamilyFocus)
  const nodes = useAllNodes()
  if (!focus) return null
  const root = nodes.find((n) => n.id === focus)
  return (
    <span className={s.focusChip}>
      <Pin size={13} /><b title={root?.title}>{root?.key ?? ''}</b> 강조 중
      <button type="button" onClick={() => scrollToCard(focus)}><Crosshair size={13} />루트 노드로 이동</button>
      <button type="button" aria-label="가족 강조 해제" onClick={() => toggle(focus)}><X size={13} /></button>
    </span>
  )
}
