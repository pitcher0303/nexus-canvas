// 대화방 여는 함수. mini면 어디서든 작은 창, 아니면 채팅 화면으로. 화면 이동은 AppShell이 등록한다
type Navigate = (path: string) => void
let navigateTo: Navigate = () => {}
let openMini: (roomId: string) => void = () => {}

export const setRoomOpener = (nav: Navigate, mini: (roomId: string) => void) => { navigateTo = nav; openMini = mini }

export function openRoom(roomId: string, opts: { mini?: boolean } = {}) {
  if (opts.mini && !location.pathname.startsWith('/chat')) openMini(roomId)
  else navigateTo(`/chat/${roomId}`)
}
