// ProjectKey: 프로젝트 키 배지 (홈 목록과 같은 프로젝트 색) + 선택적으로 이름
import { useSpaces } from '@/domain/api'
import { spaceColor } from '@/domain/spaceColor'
import type { Space } from '@/domain/types'
import s from './SpaceKey.module.css'

export function SpaceKey({ space, name = true }: { space: Pick<Space, 'id' | 'key' | 'name'>; name?: boolean }) {
  const spaces = useSpaces().data ?? []
  return (
    <span className={s.wrap}>
      <b className={s.key} style={{ background: spaceColor(spaces, space.id) }}>{space.key}</b>
      {name && <span className={s.name}>{space.name}</span>}
    </span>
  )
}
