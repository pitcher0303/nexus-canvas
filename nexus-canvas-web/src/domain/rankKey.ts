// 형제 순서 키 (LexoRank 계열). 서버 RankKey.java와 같은 알고리즘·같은 예시다 (domain-model.md "노드 순서 키").
// 키는 소수 0.d1d2…의 자릿수 문자열이고 문자열 사전순이 곧 순서다. 두 이웃 사이에 새 키를 끼워 넣으므로
// 노드를 옮겨도 옮긴 노드 하나의 키만 바뀐다. 자릿수는 0-9a-z, 키는 비어 있지 않고 끝 자리가 0이면 안 된다.
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz'
const BASE = DIGITS.length
/** 이 길이를 넘는 키가 나오면 같은 상위의 형제를 spread로 다시 나눈다 */
export const RANK_MAX_LENGTH = 24

export const isValidRank = (key: string | null | undefined): key is string =>
  !!key && !key.endsWith('0') && [...key].every((c) => DIGITS.includes(c))

const digitAt = (s: string, i: number) => (i < s.length ? s[i]! : '0')

/** a(빈 문자열 = 0)와 b(null = 1) 사이의 소수 */
function midpoint(a: string, b: string | null): string {
  if (b !== null) {
    let n = 0
    while (n < b.length && digitAt(a, n) === b[n]) n++
    if (n > 0) return b.slice(0, n) + midpoint(a.slice(Math.min(n, a.length)), b.slice(n))
  }
  const da = a ? DIGITS.indexOf(a[0]!) : 0
  const db = b !== null ? DIGITS.indexOf(b[0]!) : BASE
  if (db - da > 1) return DIGITS[Math.round(0.5 * (da + db))]!
  if (b !== null && b.length > 1) return b[0]!
  return DIGITS[da]! + midpoint(a ? a.slice(1) : '', null)
}

/** before와 after 사이의 키. null은 "그쪽에 이웃이 없음". before < after 여야 한다 */
export function between(before: string | null, after: string | null): string {
  for (const k of [before, after]) if (k !== null && !isValidRank(k)) throw new Error('순서 키 형식이 올바르지 않습니다')
  if (before !== null && after !== null && before >= after) throw new Error('순서 키가 뒤집혔거나 같습니다')
  return midpoint(before ?? '', after)
}

/** before와 after 사이에 count개를 순서대로 */
export function betweenMany(before: string | null, after: string | null, count: number): string[] {
  if (count <= 0) return []
  if (count === 1) return [between(before, after)]
  const left = Math.floor(count / 2), mid = between(before, after)
  return [...betweenMany(before, mid, left), mid, ...betweenMany(mid, after, count - left - 1)]
}

const encode = (value: number, width: number) => {
  const chars: string[] = []
  for (let i = width - 1, rest = value; i >= 0; i--, rest = Math.floor(rest / BASE)) chars[i] = DIGITS[rest % BASE]!
  let end = width
  while (end > 1 && chars[end - 1] === '0') end--
  return chars.slice(0, end).join('')
}

/** 형제 count개를 고르게 다시 나눌 때의 키 (사이사이에 끼울 틈을 남긴다) */
export function spread(count: number): string[] {
  if (count <= 0) return []
  let width = 1, space = BASE
  while (space < 4 * (count + 1)) { space *= BASE; width++ }
  const step = Math.floor(space / (count + 1))
  return Array.from({ length: count }, (_, i) => encode(step * (i + 1), width))
}

/** 정수 순서 n을 키로 (서버 V2 마이그레이션과 같은 lpad(2n+1, 8, '0')) */
export const rankFromOrder = (n: number) => String(2 * n + 1).padStart(8, '0')
