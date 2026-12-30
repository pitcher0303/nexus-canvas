// 순서 키: 서버 RankKey와 같은 예시 표 (docs/nexus-canvas-server/domain-model.md "노드 순서 키")
import { describe, expect, it } from 'vitest'
import { between, betweenMany, isValidRank, rankFromOrder, spread } from './rankKey'

describe('rankKey', () => {
  it.each([
    [null, null, 'i'], ['i', null, 'r'], [null, 'i', '9'], ['i', 'r', 'n'],
    ['i', 'j', 'ii'], ['i', 'ii', 'i9'], [null, '1', '0i'], ['z', null, 'zi'],
  ] as const)('between(%s, %s) = %s', (before, after, expected) => {
    expect(between(before, after)).toBe(expected)
  })

  it('spread: 형제를 고르게 나눈다', () => {
    expect(spread(3)).toEqual(['9', 'i', 'r'])
    expect(spread(10).slice(0, 3)).toEqual(['39', '6i', '9r'])
    expect(spread(0)).toEqual([])
  })

  it('betweenMany: 사이에 순서대로 끼운다', () => {
    const keys = betweenMany('i', 'j', 5)
    expect(keys).toHaveLength(5)
    expect([...keys].sort()).toEqual(keys)
    expect(keys.every((k) => k > 'i' && k < 'j')).toBe(true)
  })

  it('잘못된 키와 뒤집힌 이웃은 거부한다', () => {
    expect(() => between('A', null)).toThrow()
    expect(() => between('10', null)).toThrow()
    expect(() => between('r', 'i')).toThrow()
    expect(() => between('i', 'i')).toThrow()
  })

  it('형식: 비어 있지 않고 0-9a-z만, 끝이 0이 아니다', () => {
    expect(['i', 'a1', '00000003'].every(isValidRank)).toBe(true)
    expect(['', '10', 'A', 'a-b'].some(isValidRank)).toBe(false)
  })

  it('정수 순서를 키로 옮기면 순서가 유지된다', () => {
    const keys = [0, 1, 2, 9, 10, 11, 100].map(rankFromOrder)
    expect([...keys].sort()).toEqual(keys)
    expect(keys.every(isValidRank)).toBe(true)
  })
})
