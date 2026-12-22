// 토스트 저장소. 어디서든 toast('저장했어요', { kind: 'ok' }) 로 부른다. 3.8초 뒤 사라짐
import { create } from 'zustand'

export type ToastKind = 'info' | 'ok' | 'warn'
export interface ToastOptions {
  kind?: ToastKind
  /** 누르면 이동할 앱 경로 */
  link?: { label: string; to: string }
  /** 되돌리기 같은 버튼. 누르면 토스트가 닫힌다 */
  action?: { label: string; run: () => void }
  duration?: number
}
export interface ToastItem extends ToastOptions { id: number; text: string; leaving: boolean }

interface ToastState {
  items: ToastItem[]
  push: (text: string, opts?: ToastOptions) => number
  dismiss: (id: number) => void
}

const LEAVE_MS = 220
let seq = 0

export const useToastStore = create<ToastState>()((set, get) => ({
  items: [],
  push: (text, opts = {}) => {
    const id = ++seq
    set((s) => ({ items: [...s.items, { id, text, leaving: false, kind: 'info', ...opts }] }))
    setTimeout(() => get().dismiss(id), opts.duration ?? 3800)
    return id
  },
  dismiss: (id) => {
    if (!get().items.some((t) => t.id === id && !t.leaving)) return
    set((s) => ({ items: s.items.map((t) => (t.id === id ? { ...t, leaving: true } : t)) }))
    setTimeout(() => set((s) => ({ items: s.items.filter((t) => t.id !== id) })), LEAVE_MS)
  },
}))

export const toast = (text: string, opts?: ToastOptions) => useToastStore.getState().push(text, opts)
export const useToast = () => toast
