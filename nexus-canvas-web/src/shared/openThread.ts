// 스레드를 여는 유일한 함수 (docs/nexus-canvas-web/old/react-spec/10-hooks-stores.md).
// 채팅 화면이면 옆 패널, 아니면 작은 창. 작은 창(3단계)·채팅(5단계)이 생기면 setThreadOpener로 실제 동작을 등록한다
import { toast } from '@/design/toast'

type Opener = (nodeId: string) => void
let opener: Opener = (nodeId) => toast(`#${nodeId} 스레드는 채팅 단계에서 연결됩니다`)

export const setThreadOpener = (fn: Opener) => { opener = fn }
export const openThread = (nodeId: string) => opener(nodeId)
