import { describe, expect, it } from 'vitest'
import { avatarText, mainTag, tagText } from './userTags'

describe('avatarText', () => {
  it('한글 이름은 성을 뺀 이름 두 글자', () => {
    expect(avatarText('이서연')).toBe('서연')
    expect(avatarText('남궁민수')).toBe('민수')
    expect(avatarText('프로브')).toBe('로브')
  })
  it('두 글자 이하 한글은 그대로', () => {
    expect(avatarText('지민')).toBe('지민')
    expect(avatarText('결')).toBe('결')
  })
  it('영문은 단어 머리글자 두 개', () => {
    expect(avatarText('Alex Kim')).toBe('AK')
    expect(avatarText('bot')).toBe('B')
  })
  it('아주 작은 아바타(20px 미만)는 한 글자', () => {
    expect(avatarText('이서연', 18)).toBe('서')
  })
})

describe('대표 태그', () => {
  it('첫 번째 태그가 대표, 없으면 빈 문자열', () => {
    expect(mainTag({ tags: ['선임', 'UI'] })).toBe('선임')
    expect(mainTag({ tags: [] })).toBe('')
    expect(mainTag(undefined)).toBe('')
  })
  it('태그 글은 3개까지 + 나머지 수', () => {
    expect(tagText({ tags: ['a', 'b', 'c', 'd'] })).toBe('#a #b #c +1')
  })
})
