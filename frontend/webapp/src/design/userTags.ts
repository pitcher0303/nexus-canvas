// 사용자 태그 표시 도우미. 화면에는 최대 3개, 나머지는 +N (전체는 title로)
import type { User } from '@/domain/types'

export const MAX_SHOWN_TAGS = 3

/** '#선임 #프론트엔드 #UI +1' (태그 없으면 빈 문자열) */
export function tagText(user: Pick<User, 'tags'> | undefined, max = MAX_SHOWN_TAGS) {
  const tags = user?.tags ?? []
  if (!tags.length) return ''
  const shown = tags.slice(0, max).map((t) => `#${t}`).join(' ')
  return tags.length > max ? `${shown} +${tags.length - max}` : shown
}

/** 이름 + 태그 (선택 목록·툴팁용). '이서연 #선임 #프론트엔드' */
export const nameWithTags = (user: Pick<User, 'name' | 'tags'>, max = MAX_SHOWN_TAGS) => [user.name, tagText(user, max)].filter(Boolean).join(' ')
