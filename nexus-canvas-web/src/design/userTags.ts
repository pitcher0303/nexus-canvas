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

/** 대표 태그 = 첫 번째 태그 (채팅 이름 옆처럼 읽는 화면에는 이것 하나만) */
export const mainTag = (user: Pick<User, 'tags'> | undefined) => user?.tags?.[0] ?? ''

/**
 * 아바타 글자. 성만 같아도 구분되게 한글 이름은 성을 뺀 이름 두 글자('이서연' → '서연', '남궁민수' → '민수').
 * 두 글자 이하 한글은 그대로, 영문은 단어 머리글자 두 개('Alex Kim' → 'AK'). 아주 작은 아바타는 한 글자.
 */
export function avatarText(name: string, size = 24) {
  const n = name.trim()
  let text: string
  if (/^[가-힣]+$/.test(n)) text = n.length <= 2 ? n : n.slice(-2)
  else text = n.split(/\s+/).filter(Boolean).map((w) => w[0]!.toUpperCase()).join('').slice(0, 2) || n.slice(0, 1)
  return size < 20 ? text.slice(0, 1) : text
}

/** 이름 뒤 "(퇴사)". 목록에 없는 계정(unknown)은 이름이 이미 "알 수 없는 사용자"라 붙이지 않는다 */
export const userName = (user: Pick<User, 'name' | 'active' | 'unknown'>) => (user.active === false && !user.unknown ? `${user.name} (퇴사)` : user.name)

/** 이름 + 태그 (선택 목록·툴팁용). '이서연 #선임 #프론트엔드', 퇴사자는 '이서연 (퇴사) #선임' */
export const nameWithTags = (user: Pick<User, 'name' | 'tags' | 'active' | 'unknown'>, max = MAX_SHOWN_TAGS) =>
  [userName(user), tagText(user, max)].filter(Boolean).join(' ')
