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
  spaceId?: string
  /** 이 메시지로 만드는 노드 (채팅 "이 메시지로 노드 만들기"). 서버가 그 방에 "… 메시지로 NX-11 노드를 만들었습니다"를 남긴다 */
  originMessageId?: string
  onCreated?: (nodeId: string) => void
}
export interface TodoAddRequest { title?: string; nodeIds?: string[]; date?: IsoDate }

type Kind = 'nodeCreate' | 'nodePeriod' | 'nodeMove' | 'todoAdd' | 'todoLinks' | 'messageShare' | 'messageLink' | 'messageView'

interface DialogState {
  nodeCreate: NodeCreateRequest | null
  nodePeriod: string | null
  /** 상위를 바꿀 노드 */
  nodeMove: string | null
  todoAdd: TodoAddRequest | null
  todoLinks: string | null
  /** 다른 대화방에 공유할 메시지 */
  messageShare: Message | null
  /** 기존 노드에 연결할 메시지 */
  messageLink: Message | null
  /** 전체 보기로 띄울 긴 메시지 */
  messageView: Message | null
  open: <K extends Kind>(kind: K, value: NonNullable<DialogState[K]>) => void
  close: (kind: Kind) => void
}

export const useDialogs = create<DialogState>()((set) => ({
  nodeCreate: null, nodePeriod: null, nodeMove: null, todoAdd: null, todoLinks: null, messageShare: null, messageLink: null, messageView: null,
  open: (kind, value) => set({ [kind]: value } as Partial<DialogState>),
  close: (kind) => set({ [kind]: null } as Partial<DialogState>),
}))

export const openDialog = useDialogs.getState().open
