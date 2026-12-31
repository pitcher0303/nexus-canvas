// NodeCreateDialog: 제목 · 상위(없음 = 대표) · 담당자(없어도 된다) · 상세(마크다운). 완료된 상위를 고르면 재오픈 안내
import { useState } from 'react'
import { Button } from '@/design/Button'
import { Select, TextInput } from '@/design/inputs'
import { Modal } from '@/design/Modal'
import { nameWithTags } from '@/design/userTags'
import { useAllNodes, useMe, useNodes, useSpaces, useUsers } from '@/domain/api'
import { ancestorsOf, descendantsOf, isDone, rootsOf } from '@/domain/nodeRules'
import { isPickable } from '@/domain/users'
import { MarkdownEditor } from '@/shared/MarkdownEditor'
import type { NodeCreateRequest } from '@/stores/dialogs'
import { useUiStore } from '@/stores/ui'
import { useNodeActions } from './useNodeActions'

export function NodeCreateDialog({ req, onClose }: { req: NodeCreateRequest; onClose: () => void }) {
  const spaces = useSpaces().data ?? []
  const current = useUiStore((s) => s.currentSpaceId)
  const baseId = req.wrapId ?? req.near?.id ?? req.parentId
  const all = useAllNodes()
  const keyOf = (id: string) => all.find((n) => n.id === id)?.key ?? id   // 화면에는 번호(NX-104)를 보인다
  const baseSpaceId = baseId ? all.find((n) => n.id === baseId)?.spaceId : undefined
  const space = spaces.find((p) => p.id === baseSpaceId) || spaces.find((p) => p.id === (req.spaceId ?? current)) || spaces[0]
  const nodes = useNodes(space?.id ?? '').data ?? []
  const users = useUsers().data ?? []
  const me = useMe().data
  const actions = useNodeActions()
  const [title, setTitle] = useState(req.title ?? '')
  const [parentId, setParentId] = useState<string | null>(req.parentId ?? null)
  // undefined = 아직 안 고름(기본은 나), null = 담당자 없음
  const [assigneeId, setAssigneeId] = useState<string | null | undefined>(undefined)
  const [desc, setDesc] = useState(req.desc ?? '')
  const [busy, setBusy] = useState(false)
  const assignee = assigneeId === undefined ? me?.id ?? null : assigneeId
  const parent = nodes.find((n) => n.id === parentId)
  const fixedParent = !!req.wrapId || !!req.near
  const heading = req.wrapId ? `${keyOf(req.wrapId)}을(를) 묶을 새 상위 노드` : req.near ? `${keyOf(req.near.id)} ${req.near.after ? '아래' : '위'}에 노드 추가` : parentId ? '하위 노드 추가' : '새 노드'
  const options = space ? rootsOf(nodes, space.id).flatMap((r) => [r, ...descendantsOf(nodes, r.id)]) : []

  const submit = async () => {
    if (!space || !title.trim() || busy) return
    setBusy(true)
    const created = await actions.create({
      spaceId: space.id, title, desc, assigneeId: assignee, parentId,
      near: req.near, start: req.start ?? undefined, due: req.start ?? undefined,
      ...(req.originMessageId ? { originMessageId: req.originMessageId } : {}),
    }, req.wrapId)
    setBusy(false)
    if (!created) return
    req.onCreated?.(created.id)
    onClose()
  }

  return (
    <Modal open title={heading} onClose={onClose} onConfirm={submit} width={560}
      footer={<>
        <Button variant="ghost" onClick={onClose}>취소</Button>
        <Button variant="primary" onClick={submit} loading={busy} disabled={!title.trim()}>만들기</Button>
      </>}>
      <label>제목<TextInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder="무엇을 할까요?" /></label>
      <label>상위 노드
        <Select value={parentId ?? ''} disabled={fixedParent} onChange={(e) => setParentId(e.target.value || null)}>
          <option value="">없음 (루트 노드)</option>
          {options.map((n) => <option key={n.id} value={n.id}>{'　'.repeat(ancestorsOf(nodes, n.id).length)}{n.key} {n.title}</option>)}
        </Select>
      </label>
      {parent && space && isDone(space, parent) && (
        <p role="note" style={{ margin: '-6px 0 14px', color: 'var(--warn)', fontSize: 12.5 }}>
          {parent.key}은(는) 완료된 노드라, 하위를 추가하면 상위 체인이 다시 열립니다.
        </p>
      )}
      <label>담당자
        <Select value={assignee ?? ''} onChange={(e) => setAssigneeId(e.target.value || null)}>
          <option value="">담당자 없음</option>
          {users.filter((u) => isPickable(u) && (!space || space.members.includes(u.id))).map((u) => <option key={u.id} value={u.id}>{nameWithTags(u, 2)}</option>)}
        </Select>
      </label>
      <MarkdownEditor value={desc} onChange={setDesc} rows={5} />
    </Modal>
  )
}
