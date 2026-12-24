// 대화방 여는 함수. mini면 어디서든 작은 창(채팅 화면이면 그 대화로), 아니면 채팅 화면으로. 실제 동작은 AppShell(MiniWindowHost)이 등록한다
type Navigate = (path: string) => void
let navigateTo: Navigate = () => {}
let openMini: (roomId: string) => void = () => {}
let inChat = () => false

export const setRoomOpener = (nav: Navigate, mini: (roomId: string) => void, isChat: () => boolean) => { navigateTo = nav; openMini = mini; inChat = isChat }

export function openRoom(roomId: string, opts: { mini?: boolean } = {}) {
  if (opts.mini && !inChat()) openMini(roomId)
  else navigateTo(`/chat/${roomId}`)
}
