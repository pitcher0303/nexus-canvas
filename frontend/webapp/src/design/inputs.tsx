// TextInput, SearchInput, DateInput, Select, Checkbox, Switch. 입력창은 onEnter에서 한글 조합 중 Enter를 무시한다
import { Search } from 'lucide-react'
import type { InputHTMLAttributes, KeyboardEvent, SelectHTMLAttributes } from 'react'
import { useComposition } from '@/hooks/useComposition'
import { cx } from './cx'
import s from './controls.module.css'

type InputBase = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'>
export interface TextInputProps extends InputBase {
  onEnter?: (e: KeyboardEvent<HTMLInputElement>) => void
}

export function TextInput({ onEnter, onKeyDown, className, ...rest }: TextInputProps) {
  const handleKey = useComposition(onEnter, onKeyDown)
  return <input type="text" className={cx(s.input, className)} onKeyDown={handleKey} {...rest} />
}

export function DateInput({ onEnter, onKeyDown, className, ...rest }: TextInputProps) {
  const handleKey = useComposition(onEnter, onKeyDown)
  return <input type="date" className={cx(s.input, className)} onKeyDown={handleKey} {...rest} />
}

export function SearchInput({ onEnter, onKeyDown, className, style, ...rest }: TextInputProps) {
  const handleKey = useComposition(onEnter, onKeyDown)
  return (
    <span className={cx(s.search, className)} style={style}>
      <Search size={15} />
      <input type="search" className={s.input} onKeyDown={handleKey} {...rest} />
    </span>
  )
}

export function Select({ className, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx(s.input, className)} {...rest} />
}

interface CheckProps extends Omit<InputBase, 'onChange' | 'checked'> {
  checked: boolean
  onChange: (checked: boolean) => void
}

/** 체크하면 튀어오르는 체크박스 */
export function Checkbox({ checked, onChange, size = 'md', className, ...rest }: CheckProps & { size?: 'sm' | 'md' }) {
  return <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
    className={cx(s.cb, size === 'sm' && s.sm, className)} {...rest} />
}

export function Switch({ checked, onChange, className, ...rest }: CheckProps) {
  return <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)}
    className={cx(s.switch, className)} {...rest} />
}
