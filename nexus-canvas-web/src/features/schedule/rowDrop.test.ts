import { describe, expect, it } from 'vitest'
import { dropLabel, dropPos } from './rowDrop'

describe('간트 행 끌기 놓을 자리', () => {
  it('행 위쪽은 앞, 아래쪽은 뒤, 가운데는 하위로 본다', () => {
    expect(dropPos(0, 36)).toBe('before')
    expect(dropPos(10, 36)).toBe('before')
    expect(dropPos(18, 36)).toBe('inside')
    expect(dropPos(26, 36)).toBe('after')
    expect(dropPos(35, 36)).toBe('after')
  })

  it('놓으면 어떻게 되는지 문장으로 알린다', () => {
    expect(dropLabel('NX-104', 'before')).toBe('NX-104 위에 넣기 (같은 레벨)')
    expect(dropLabel('NX-104', 'after')).toBe('NX-104 아래에 넣기 (같은 레벨)')
    expect(dropLabel('NX-104', 'inside')).toBe('NX-104의 하위로 넣기')
  })
})
