// 공용 창(노드 만들기·기간·Todo 추가·연결 편집)을 어디서든 연다. 그리는 곳은 DialogHost 하나
import { create } from 'zustand'
import type { IsoDate, Message } from '@/domain/types'

export interface NodeCreateRequest {
  title?: string
  desc?: string
  parentId?: string | null
  /** 형제로 넣기 (위/아래) */
  near?: { id: string; after: boolean }
  /** 이 노드를 새 노드 아래로 묶기 */
  wrapId?: string
  start?: IsoDate
  projectId?: string
  onCreated?: (nodeId: string) => void
}
export interface TodoAddRequest { title?: string; nodeIds?: string[]; date?: IsoDate }

type Kind = 'nodeCreate' | 'nodePeriod' | 'todoAdd' | 'todoLinks' | 'messageMove'

interface DialogState {
  nodeCreate: NodeCreateRequest | null
  nodePeriod: string | null
  todoAdd: TodoAddRequest | null
  todoLinks: string | null
  /** 다른 대화방으로 옮길 메시지 */
  messageMove: Message | null
  open: <K extends Kind>(kind: K, value: NonNullable<DialogState[K]>) => void
  close: (kind: Kind) => void
}

export const useDialogs = create<DialogState>()((set) => ({
  nodeCreate: null, nodePeriod: null, todoAdd: null, todoLinks: null, messageMove: null,
  open: (kind, value) => set({ [kind]: value } as Partial<DialogState>),
  close: (kind) => set({ [kind]: null } as Partial<DialogState>),
}))

export const openDialog = useDialogs.getState().open
