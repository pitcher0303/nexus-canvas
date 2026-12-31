// ProjectsPage: 프로젝트 카드(누르면 현재 프로젝트 전환) + 선택 프로젝트 정보·멤버 관리 + 새 프로젝트
import { Archive, ArchiveRestore, ChevronRight, Globe, Pencil, Plus, Trash2, UserMinus, UserPlus } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { useState } from 'react'
import { Button, IconButton } from '@/design/Button'
import { cx } from '@/design/cx'
import { ConfirmDialog } from '@/design/Modal'
import { AvatarStack, AvatarWithTag, ProgressBar, Tag } from '@/design/display'
import { userName } from '@/design/userTags'
import { useAllNodes, useMe, useSpaces, useUsers } from '@/domain/api'
import { isDone } from '@/domain/nodeRules'
import { useSpaceActions } from '@/domain/spaces'
import type { Space } from '@/domain/types'
import { userById } from '@/domain/users'
import { isManager } from '@/domain/wire'
import { Markdown } from '@/shared/Markdown'
import { useUiStore } from '@/stores/ui'
import { useViewState } from '@/stores/viewState'
import { SpaceKey } from './SpaceKey'
import { InviteDialog, SpaceCreateDialog, SpaceEditDialog } from './SpaceDialogs'
import { TrashDialog } from './TrashDialog'
import s from './spaces.module.css'

export function SpacesPage() {
  const spaces = useSpaces().data ?? []
  const nodes = useAllNodes()
  const users = useUsers().data ?? []
  const me = useMe().data
  const pa = useSpaceActions()
  const { currentSpaceId, setSpace } = useUiStore()
  const [params, setParams] = useSearchParams()
  const [edit, setEdit] = useState(false)
  const [invite, setInvite] = useState(false)
  const [opening, setOpening] = useState(false)   // 전체 공개로 바꾸기 확인 창
  const creating = params.get('new') === '1'
  const current = spaces.find((p) => p.id === currentSpaceId) ?? spaces[0]
  const nodesOf = (pid: string) => nodes.filter((n) => n.spaceId === pid)
  const [showArchived, setShowArchived] = useViewState('spaces:archived', false)
  const [trash, setTrash] = useState(false)
  const active = spaces.filter((p) => !p.archived), archived = spaces.filter((p) => p.archived)
  const manager = isManager(current, me?.id) || me?.role === 'admin'
  const card = (p: Space) => {
    const ns = nodesOf(p.id), done = ns.filter((n) => isDone(p, n)).length
    return (
      <button key={p.id} type="button" className={cx(s.card, p.id === current?.id && s.on, p.archived && s.cardArchived)} onClick={() => setSpace(p.id)} aria-pressed={p.id === current?.id}>
        <div className={s.cardTop}><SpaceKey space={p} name={false} /><span className={s.name}>{p.name}</span>{p.openToAll && <Tag tone="pri">전체</Tag>}{p.archived && <Tag>보관됨</Tag>}</div>
        <p className={s.desc}>{p.desc || '설명 없음'}</p>
        <AvatarStack users={users.filter((u) => p.members.includes(u.id))} max={5} size={22} />
        <div className={s.nums}><span>노드 {ns.length}</span><span>완료 {done}</span><span>스테이지 {p.stages.length}</span></div>
        <ProgressBar value={ns.length ? done / ns.length : null} width={160} />
      </button>
    )
  }
  return (
    <div className={s.page}>
      <div className={s.titleBar}>
        <h1>스페이스</h1><span className={s.sub}>{spaces.length}개</span>
        <span style={{ flex: 1 }} />
        <Button size="sm" variant="primary" icon={Plus} onClick={() => setParams({ new: '1' })}>새 스페이스</Button>
      </div>
      <div className={s.grid}>{active.map(card)}</div>
      {archived.length > 0 && (
        <section className={s.archivedBox} aria-label="보관한 스페이스">
          <button type="button" className={s.archivedHead} aria-expanded={showArchived} onClick={() => setShowArchived(!showArchived)}>
            <ChevronRight size={14} className={cx(showArchived && s.open)} />보관한 스페이스 {archived.length}
          </button>
          {showArchived && <div className={s.grid}>{archived.map(card)}</div>}
        </section>
      )}
      {current && (
        <div className={s.detail}>
          <section className={s.panel}>
            {current.archived && <p className={s.archivedNote} role="note">보관된 스페이스예요. 읽기만 되고 노드·대화는 바꿀 수 없어요.</p>}
            <h3><SpaceKey space={current} />
              {!current.archived && <IconButton icon={Pencil} size="sm" label="이름·설명 편집" onClick={() => setEdit(true)} />}
              <span style={{ flex: 1 }} />
              <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setTrash(true)}>휴지통</Button>
              {manager && me?.role === 'admin' && !current.openToAll && !current.archived && <Button size="sm" variant="ghost" icon={Globe}
                onClick={() => setOpening(true)}>전체 공개로</Button>}
              {manager && <Button size="sm" variant="ghost" icon={current.archived ? ArchiveRestore : Archive}
                onClick={() => void pa.setArchived(current.id, !current.archived)}>{current.archived ? '보관 해제' : '보관'}</Button>}
            </h3>
            {current.desc ? <Markdown source={current.desc} /> : <p className={s.none}>설명이 없어요</p>}
          </section>
          <section className={s.panel} aria-label="멤버">
            {current.openToAll && <p className={s.none} role="note">전체 공개 스페이스예요. 모든 사용자가 멤버이고 새로 가입한 사람도 자동으로 들어와요. 멤버를 뺄 수 없어요.</p>}
            <h3>멤버 {current.members.length} {manager && !current.archived && !current.openToAll && <Button size="sm" icon={UserPlus} onClick={() => setInvite(true)}>멤버 초대</Button>}</h3>
            {current.members.map((id) => userById(users, id)).map((u) => {
              const role = current.roles?.[u.id] ?? 'MEMBER'
              return (
                <div key={u.id} className={s.member}>
                  <AvatarWithTag user={u} size={28} /><b>{userName(u)}</b>
                  <Tag tone={role === 'MANAGER' ? 'pri' : undefined}>{role === 'MANAGER' ? '관리자' : '멤버'}</Tag>
                  <small>진행 중 노드 {nodesOf(current.id).filter((n) => n.assigneeId === u.id && !isDone(current, n)).length}</small>
                  <span style={{ flex: 1 }} />
                  {manager && !current.archived && <>
                    <Button size="sm" variant="ghost" onClick={() => void pa.setRole(current.id, u.id, role === 'MANAGER' ? 'MEMBER' : 'MANAGER')}>{role === 'MANAGER' ? '멤버로' : '관리자로'}</Button>
                    {u.id !== me?.id && !current.openToAll && <Button size="sm" variant="ghost" icon={UserMinus}
                      onClick={() => void pa.setMembers(current.id, current.members.filter((x) => x !== u.id), `${u.name}님을 내보냈어요`)}>내보내기</Button>}
                  </>}
                </div>
              )
            })}
          </section>
        </div>
      )}
      {creating && <SpaceCreateDialog onClose={() => setParams({})} />}
      {edit && current && <SpaceEditDialog space={current} onClose={() => setEdit(false)} />}
      {invite && current && <InviteDialog space={current} onClose={() => setInvite(false)} />}
      {trash && current && <TrashDialog space={current} onClose={() => setTrash(false)} />}
      {current && <ConfirmDialog open={opening} title={`${current.key} 스페이스를 전체 공개로 바꿀까요?`} confirmText="전체 공개로"
        body="모든 사용자가 멤버가 되고 새로 가입한 사람도 자동으로 들어와요. 멤버를 뺄 수 없고, 다시 끌 수 없어요."
        onConfirm={() => { setOpening(false); void pa.openToAll(current.id) }} onClose={() => setOpening(false)} />}
    </div>
  )
}
