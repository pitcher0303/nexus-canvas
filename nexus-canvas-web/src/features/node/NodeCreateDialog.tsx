// NodeCreateDialog: 제목 · 상위(없음 = 대표) · 담당자 · 상세(마크다운). 완료된 상위를 고르면 재오픈 안내
import { useState } from 'react'
import { Button } from '@/design/Button'
import { Select, TextInput } from '@/design/inputs'
import { Modal } from '@/design/Modal'
import { nameWithTags } from '@/design/userTags'
import { projectOfNodeId, useMe, useNodes, useProjects, useUsers } from '@/domain/api'
import { ancestorsOf, descendantsOf, isDone, rootsOf } from '@/domain/nodeRules'
import { MarkdownEditor } from '@/shared/MarkdownEditor'
import type { NodeCreateRequest } from '@/stores/dialogs'
import { useUiStore } from '@/stores/ui'
import { useNodeActions } from './useNodeActions'

export function NodeCreateDialog({ req, onClose }: { req: NodeCreateRequest; onClose: () => void }) {
  const projects = useProjects().data ?? []
  const current = useUiStore((s) => s.currentProjectId)
  const baseId = req.wrapId ?? req.near?.id ?? req.parentId
  const project = (baseId && projectOfNodeId(projects, baseId)) || projects.find((p) => p.id === (req.projectId ?? current)) || projects[0]
  const nodes = useNodes(project?.id ?? '').data ?? []
  const users = useUsers().data ?? []
  const me = useMe().data
  const actions = useNodeActions()
  const [title, setTitle] = useState(req.title ?? '')
  const [parentId, setParentId] = useState<string | null>(req.parentId ?? null)
  const [assigneeId, setAssigneeId] = useState('')
  const [desc, setDesc] = useState(req.desc ?? '')
  const [busy, setBusy] = useState(false)
  const assignee = assigneeId || me?.id || ''
  const parent = nodes.find((n) => n.id === parentId)
  const fixedParent = !!req.wrapId || !!req.near
  const heading = req.wrapId ? `${req.wrapId}을(를) 묶을 새 상위 노드` : req.near ? `${req.near.id} ${req.near.after ? '아래' : '위'}에 노드 추가` : parentId ? '하위 노드 추가' : '새 노드'
  const options = project ? rootsOf(nodes, project.id).flatMap((r) => [r, ...descendantsOf(nodes, r.id)]) : []

  const submit = async () => {
    if (!project || !title.trim() || busy) return
    setBusy(true)
    const created = await actions.create({
      projectId: project.id, title, desc, assigneeId: assignee, parentId,
      near: req.near, start: req.start ?? undefined, due: req.start ?? undefined,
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
          {options.map((n) => <option key={n.id} value={n.id}>{'　'.repeat(ancestorsOf(nodes, n.id).length)}{n.id} {n.title}</option>)}
        </Select>
      </label>
      {parent && project && isDone(project, parent) && (
        <p role="note" style={{ margin: '-6px 0 14px', color: 'var(--warn)', fontSize: 12.5 }}>
          {parent.id}은(는) 완료된 노드라, 하위를 추가하면 상위 체인이 다시 열립니다.
        </p>
      )}
      <label>담당자
        <Select value={assignee} onChange={(e) => setAssigneeId(e.target.value)}>
          {users.filter((u) => !project || project.members.includes(u.id)).map((u) => <option key={u.id} value={u.id}>{nameWithTags(u, 2)}</option>)}
        </Select>
      </label>
      <MarkdownEditor value={desc} onChange={setDesc} rows={5} />
    </Modal>
  )
}
