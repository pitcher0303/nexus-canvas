// 메시지 판단 한 곳. 시스템 메시지는 kind로 가린다 (작성자가 없는지로 가리지 않는다: 시스템 메시지에도 행동한 사람이 남는다)
import type { Message } from './types'

/** 서버가 남긴 한 줄인가 (들어옴·나감, 스레드 종료, 메시지로 노드 만들기 등) */
export const isSystemMessage = (m: Pick<Message, 'kind'>) => m.kind === 'system'
