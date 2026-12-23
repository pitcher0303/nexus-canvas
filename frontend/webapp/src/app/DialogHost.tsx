// 공용 창 그리기 (stores/dialogs). 열 때마다 새로 그려서 입력값이 남지 않는다
import { MessageMoveDialog } from '@/features/chat/MessageMoveDialog'
import { NodeCreateDialog } from '@/features/node/NodeCreateDialog'
import { NodePeriodDialog } from '@/features/node/NodePeriodDialog'
import { TodoLinksDialog } from '@/features/todo/TodoLinksDialog'
import { TodoQuickAdd } from '@/features/todo/TodoQuickAdd'
import { useDialogs } from '@/stores/dialogs'

export function DialogHost() {
  const { nodeCreate, nodePeriod, todoAdd, todoLinks, messageMove, close } = useDialogs()
  return (
    <>
      {nodeCreate && <NodeCreateDialog req={nodeCreate} onClose={() => close('nodeCreate')} />}
      {nodePeriod && <NodePeriodDialog nodeId={nodePeriod} onClose={() => close('nodePeriod')} />}
      {todoAdd && <TodoQuickAdd req={todoAdd} onClose={() => close('todoAdd')} />}
      {todoLinks && <TodoLinksDialog todoId={todoLinks} onClose={() => close('todoLinks')} />}
      {messageMove && <MessageMoveDialog message={messageMove} onClose={() => close('messageMove')} />}
    </>
  )
}
