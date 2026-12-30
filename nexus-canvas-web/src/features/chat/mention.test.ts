import { describe, expect, it } from 'vitest'
import { parseCommand, replaceToken, tokenAt } from './mention'

describe('입력창 기호 메뉴', () => {
  it('커서 앞의 # @ 조각, / 는 줄 맨 앞에서만', () => {
    expect(tokenAt('리뷰 #NX-1', 8)).toEqual({ kind: '#', query: 'NX-1', start: 3, end: 8 })
    expect(tokenAt('@이서', 3)).toMatchObject({ kind: '@', query: '이서' })
    expect(tokenAt('/to', 3)).toMatchObject({ kind: '/', query: 'to' })
    expect(tokenAt('a /to', 5)).toBeNull()
    expect(tokenAt('메일 a@b', 6)).toBeNull()
  })

  it('조각을 바꾸고 공백을 붙인다', () => {
    const t = tokenAt('리뷰 #NX 부탁', 6)!
    expect(replaceToken('리뷰 #NX 부탁', t, '#NX-104')).toEqual({ text: '리뷰 #NX-104 부탁', caret: 11 })
  })

  it('/todo /node 명령', () => {
    expect(parseCommand('/todo 회의 준비')).toEqual({ cmd: 'todo', arg: '회의 준비' })
    expect(parseCommand('/node')).toEqual({ cmd: 'node', arg: '' })
    expect(parseCommand('/focuses x')).toBeNull()
    expect(parseCommand('안녕 /todo')).toBeNull()
  })
})
