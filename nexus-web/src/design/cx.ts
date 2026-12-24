/** className 합치기. 거짓 값은 건너뛴다 */
export function cx(...names: (string | false | null | undefined)[]) {
  return names.filter(Boolean).join(' ')
}
