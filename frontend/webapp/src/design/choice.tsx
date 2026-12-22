// SegmentedControl, FilterChip
import type { LucideIcon } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import s from './controls.module.css'

export interface SegmentedControlProps<T extends string> {
  items: readonly (readonly [T, ReactNode])[]
  value: T
  onChange: (value: T) => void
  label?: string
}

export function SegmentedControl<T extends string>({ items, value, onChange, label }: SegmentedControlProps<T>) {
  return (
    <div className={s.seg} role="group" aria-label={label}>
      {items.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  )
}

export interface FilterChipProps {
  active: boolean
  onToggle: () => void
  children: ReactNode
  color?: string
  icon?: LucideIcon
}

export function FilterChip({ active, onToggle, children, color, icon: Icon }: FilterChipProps) {
  return (
    <button type="button" className={s.fchip} aria-pressed={active} onClick={onToggle}
      style={color ? ({ '--c': color } as CSSProperties) : undefined}>
      {Icon && <Icon size={14} />}{children}
    </button>
  )
}
