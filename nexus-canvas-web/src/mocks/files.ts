// 가짜 API: 파일 올리기·보기, 노드 첨부 파일 (직접 올린 것 + 이 노드를 언급·연결한 메시지의 파일)
import { http, HttpResponse, delay } from 'msw'
import type { FileRef, NodeFile } from '@/domain/types'
import { toFileRefDto, toNodeFileDto } from '@/domain/wire'
import { logActivity, relatedMessages } from './activity'
import { ME, users } from './seed/base'
import { store } from './mutations'

/** 한 파일 최대 크기 (실제 서버·프록시도 같은 값으로 맞춘다) */
export const MAX_UPLOAD = 100 * 1024 * 1024

let seq = 1
/** 올린 파일 내용 (가짜 API는 메모리에만 둔다) */
const blobs = new Map<string, { ref: FileRef; blob: Blob }>()
/** 노드에 직접 붙인 파일 */
const nodeFiles: { nodeId: string; fileId: string; userId: string; at: string }[] = []
/** 대화에서 온 파일 중 노드 목록에서 뺀 것 (대화 메시지에는 그대로 남는다) */
const hiddenChat: { nodeId: string; messageId: string; fileId: string }[] = []

const isImage = (mime: string) => /^image\/(png|jpe?g|gif|webp)$/.test(mime)

/** 받은 파일을 저장하고 FileRef를 돌려준다 (POST /files와 테스트가 같이 쓴다) */
export function storeUpload(file: Blob & { name: string }): FileRef {
  const id = `up${++seq}`, url = `/api/files/${id}`
  const ref: FileRef = { id, name: file.name, size: file.size, mime: file.type || 'application/octet-stream', url, ...(isImage(file.type) ? { thumbUrl: url } : {}) }
  blobs.set(id, { ref, blob: file })
  return ref
}

/** 노드 첨부 파일 전부: 직접 올린 것(최신순) + 대화에서 온 것(최신순) */
function filesOf(nodeId: string): NodeFile[] {
  const direct: NodeFile[] = nodeFiles.filter((f) => f.nodeId === nodeId && blobs.has(f.fileId))
    .map((f) => ({ file: blobs.get(f.fileId)!.ref, userId: f.userId, at: f.at, source: 'node' }))
  const hidden = (messageId: string, fileId: string) => hiddenChat.some((h) => h.nodeId === nodeId && h.messageId === messageId && h.fileId === fileId)
  const chat: NodeFile[] = relatedMessages(nodeId, true).flatMap(({ m }) => m.files.filter((file) => !hidden(m.id, file.id)).map((file) => ({
    file, userId: m.userId, at: m.at, source: 'chat' as const, messageId: m.id, channelId: m.channelId,
  })))
  const newest = (a: NodeFile, b: NodeFile) => b.at.localeCompare(a.at)
  return [...direct.sort(newest), ...chat.sort(newest)]
}

/** 올린 파일의 FileRef (메시지에 붙일 때 서버가 ID로 찾는다) */
export const uploadedRef = (id: string) => blobs.get(id)?.ref

export const fileHandlers = [
  // 올리기: multipart 'file' 하나. 100MB 넘으면 413, SVG 등 위험한 이미지는 일반 파일로만 (썸네일 없음)
  http.post('/api/files', async ({ request }) => {
    // instanceof File 은 쓰지 않는다 (테스트 환경에서는 jsdom File과 Node File이 서로 다르다)
    const file = (await request.formData()).get('file')
    if (!file || typeof file === 'string') return HttpResponse.json({ message: '파일이 없습니다' }, { status: 400 })
    if (file.size > MAX_UPLOAD) return HttpResponse.json({ message: '100MB까지 올릴 수 있어요' }, { status: 413 })
    await delay(150)
    return HttpResponse.json(toFileRefDto(storeUpload(file)), { status: 201 })
  }),
  http.get<{ id: string }>('/api/files/:id', ({ params, request }) => {
    const f = blobs.get(params.id)
    if (!f) return new HttpResponse(null, { status: 404 })
    const download = new URL(request.url).searchParams.has('download')
    return new HttpResponse(f.blob, { headers: {
      'Content-Type': f.ref.mime,
      ...(download ? { 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(f.ref.name)}` } : {}),
    } })
  }),
  http.get<{ id: string }>('/api/nodes/:id/files', async ({ params }) => { await delay(50); return HttpResponse.json(filesOf(params.id).map(toNodeFileDto)) }),
  // 올린 파일을 노드에 붙이기. 응답 = 그 노드 첨부 파일 전부
  http.post<{ id: string }, { fileIds: string[] }>('/api/nodes/:id/files', async ({ params, request }) => {
    await delay(50)
    if (!store.nodes.some((n) => n.id === params.id)) return HttpResponse.json({ message: '없는 노드입니다' }, { status: 404 })
    const ids = (await request.json()).fileIds.filter((id) => blobs.has(id) && !nodeFiles.some((f) => f.nodeId === params.id && f.fileId === id))
    for (const fileId of ids) {
      nodeFiles.push({ nodeId: params.id, fileId, userId: ME, at: new Date().toISOString() })
      logActivity(params.id, `파일 첨부: ${blobs.get(fileId)!.ref.name}`)
    }
    return HttpResponse.json(filesOf(params.id).map(toNodeFileDto), { status: 201 })
  }),
  // 떼기: 올린 사람 또는 관리자만. ?messageId= 가 있으면 대화에서 온 파일을 이 노드 목록에서만 뺀다 (대화에는 남는다)
  http.delete<{ id: string; fid: string }>('/api/nodes/:id/files/:fid', async ({ params, request }) => {
    await delay(50)
    const admin = users.find((u) => u.id === ME)?.role === 'admin'
    const messageId = new URL(request.url).searchParams.get('messageId')
    if (messageId) {
      const hit = filesOf(params.id).find((f) => f.source === 'chat' && f.messageId === messageId && f.file.id === params.fid)
      if (!hit) return HttpResponse.json({ message: '없는 첨부 파일입니다' }, { status: 404 })
      if (hit.userId !== ME && !admin) return HttpResponse.json({ message: '올린 사람이나 관리자만 뺄 수 있어요' }, { status: 403 })
      hiddenChat.push({ nodeId: params.id, messageId, fileId: params.fid })
      logActivity(params.id, `대화 첨부 파일을 노드에서 뺌: ${hit.file.name}`)
      return new HttpResponse(null, { status: 204 })
    }
    const i = nodeFiles.findIndex((f) => f.nodeId === params.id && f.fileId === params.fid)
    if (i < 0) return HttpResponse.json({ message: '없는 첨부 파일입니다' }, { status: 404 })
    if (nodeFiles[i]!.userId !== ME && !admin) return HttpResponse.json({ message: '올린 사람이나 관리자만 지울 수 있어요' }, { status: 403 })
    logActivity(params.id, `첨부 파일 삭제: ${blobs.get(params.fid)?.ref.name ?? ''}`)
    nodeFiles.splice(i, 1)
    return new HttpResponse(null, { status: 204 })
  }),
  // 노드별 첨부 파일 수 (캔버스·목록의 클립 표시)
  http.get<{ pid: string }>('/api/spaces/:pid/file-counts', async ({ params }) => {
    await delay(50)
    // 서버와 같은 모양: 파일이 없는 노드는 뺀 [{ nodeId, count }]
    const counts = store.nodes.filter((x) => x.spaceId === params.pid).map((n) => ({ nodeId: n.id, count: filesOf(n.id).length })).filter((c) => c.count)
    return HttpResponse.json(counts)
  }),
]

export function resetFiles() { blobs.clear(); nodeFiles.splice(0, nodeFiles.length); hiddenChat.splice(0, hiddenChat.length) }
