// 공용 창 그리기 (stores/dialogs). 열 때마다 새로 그려서 입력값이 남지 않는다
import { MessageLinkDialog } from '@/features/chat/MessageLinkDialog'
import { MessageShareDialog } from '@/features/chat/MessageShareDialog'
import { MessageViewDialog } from '@/features/chat/MessageViewDialog'
import { NodeCreateDialog } from '@/features/node/NodeCreateDialog'
import { NodeMoveDialog } from '@/features/node/NodeMoveDialog'
import { NodePeriodDialog } from '@/features/node/NodePeriodDialog'
import { TodoLinksDialog } from '@/features/todo/TodoLinksDialog'
import { TodoQuickAdd } from '@/features/todo/TodoQuickAdd'
import { useDialogs } from '@/stores/dialogs'

export function DialogHost() {
  const { nodeCreate, nodePeriod, nodeMove, todoAdd, todoLinks, messageShare, messageLink, messageView, close } = useDialogs()
  return (
    <>
      {nodeCreate && <NodeCreateDialog req={nodeCreate} onClose={() => close('nodeCreate')} />}
      {nodePeriod && <NodePeriodDialog nodeId={nodePeriod} onClose={() => close('nodePeriod')} />}
      {nodeMove && <NodeMoveDialog nodeId={nodeMove} onClose={() => close('nodeMove')} />}
      {todoAdd && <TodoQuickAdd req={todoAdd} onClose={() => close('todoAdd')} />}
      {todoLinks && <TodoLinksDialog todoId={todoLinks} onClose={() => close('todoLinks')} />}
      {messageShare && <MessageShareDialog message={messageShare} onClose={() => close('messageShare')} />}
      {messageLink && <MessageLinkDialog message={messageLink} onClose={() => close('messageLink')} />}
      {messageView && <MessageViewDialog message={messageView} onClose={() => close('messageView')} />}
    </>
  )
}
