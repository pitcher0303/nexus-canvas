// FamilyFocusChip: "NX-101 강조 중 · [대표 노드로 이동] · ×" (칸반·스프린트 공용)
import { Crosshair, Pin, X } from 'lucide-react'
import { useUiStore } from '@/stores/ui'
import { scrollToCard } from './kanbanFilter'
import s from './kanban.module.css'

export function FamilyFocusChip() {
  const focus = useUiStore((st) => st.familyFocus)
  const toggle = useUiStore((st) => st.toggleFamilyFocus)
  if (!focus) return null
  return (
    <span className={s.focusChip}>
      <Pin size={13} /><b>{focus}</b> 강조 중
      <button type="button" onClick={() => scrollToCard(focus)}><Crosshair size={13} />대표 노드로 이동</button>
      <button type="button" aria-label="가족 강조 해제" onClick={() => toggle(focus)}><X size={13} /></button>
    </span>
  )
}
