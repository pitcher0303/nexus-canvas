// 간트 왼쪽 행 끌기에서 놓을 자리: 행의 위쪽 30% = 앞(같은 레벨), 아래쪽 30% = 뒤(같은 레벨), 가운데 = 하위로
export type DropPos = 'before' | 'after' | 'inside'

/** offset = 행 위쪽 끝에서 포인터까지(px), height = 행 높이 */
export function dropPos(offset: number, height: number): DropPos {
  if (offset < height * 0.3) return 'before'
  if (offset > height * 0.7) return 'after'
  return 'inside'
}

/** 놓으면 어떻게 되는지 행에 보이는 문장 */
export function dropLabel(key: string, pos: DropPos): string {
  if (pos === 'inside') return `${key}의 하위로 넣기`
  return `${key} ${pos === 'before' ? '위' : '아래'}에 넣기 (같은 레벨)`
}
