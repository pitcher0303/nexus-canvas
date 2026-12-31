// 전체 공개 스페이스: 관리자만 만들고, 모든 사용자가 멤버이며, 새 가입자도 들어오고, 멤버를 뺄 수 없다
import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { api, send } from '@/domain/api'
import type { SpaceDto, UserDto } from '@/domain/wire'
import { renderRoute } from '@/test/render'

const create = () => send<SpaceDto>('POST', '/spaces', { name: '전사 공지', key: 'ALL', desc: '', memberIds: [], openToAll: true })

describe('전체 공개 스페이스', () => {
  it('만들면 활성 사용자 모두가 멤버이고, 새로 가입한 사람도 들어온다', async () => {
    const space = await create()
    const users = await api<UserDto[]>('/users')
    expect(space.openToAll).toBe(true)
    expect(space.members.map((m) => m.userId).sort()).toEqual(users.filter((u) => u.active !== false).map((u) => u.id).sort())

    const joined = await send<UserDto>('POST', '/auth/register', { loginId: 'newbie', email: 'n@example.com', name: '새사람', password: 'pw' })
    const after = (await api<SpaceDto[]>('/spaces')).find((p) => p.id === space.id)!
    expect(after.members.map((m) => m.userId)).toContain(joined.id)
  })

  it('멤버를 뺄 수 없고 전체 공개를 끌 수 없다', async () => {
    const space = await create()
    const ids = space.members.map((m) => m.userId)
    await expect(send('PUT', `/spaces/${space.id}/members`, { memberIds: ids.slice(0, 1) })).rejects.toThrow()
    await expect(send('PATCH', `/spaces/${space.id}`, { openToAll: false })).rejects.toThrow()
  })

  it('목록에 "전체" 배지가 붙는다', async () => {
    await create()
    renderRoute('/spaces')
    const card = await screen.findByRole('button', { name: /전사 공지/ })
    expect(within(card).getByText('전체')).toBeInTheDocument()
  })

  it('관리자는 새 스페이스 창에서 전체 공개를 고를 수 있다', async () => {
    renderRoute('/spaces?new=1')
    expect(await screen.findByRole('checkbox', { name: '전체 공개' })).toBeInTheDocument()
  })
})
