// 첨부 파일 표시 (클립 + 수). 노드에 직접 올린 것 + 이 노드를 언급·연결한 대화의 파일. 없으면 안 그린다
import { Paperclip } from 'lucide-react'
import { useFileCounts } from '@/domain/api'
import s from './node.module.css'

export function FileMark({ nodeId, projectId }: { nodeId: string; projectId: string | undefined }) {
  const n = useFileCounts(projectId).data?.[nodeId] ?? 0
  if (!n) return null
  return <span className={s.fileMark} title={`첨부 파일 ${n}개`} aria-label={`첨부 파일 ${n}개`}><Paperclip size={12} />{n}</span>
}
