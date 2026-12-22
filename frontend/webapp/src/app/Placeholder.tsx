// 0단계 임시 화면: 경로 이동과 가짜 API 연결을 확인하는 용도. 각 화면을 만들면 교체한다
import { useNodes } from '@/domain/api'
import { useUiStore } from '@/stores/ui'

export function Placeholder({ title }: { title: string }) {
  const projectId = useUiStore((s) => s.currentProjectId)
  const nodes = useNodes(projectId)
  return (
    <div style={{ padding: '22px 26px' }}>
      <h1>{title}</h1>
      <p style={{ color: 'var(--muted)' }}>
        준비 중인 화면입니다. 현재 프로젝트 노드 {nodes.isLoading ? '불러오는 중…' : `${nodes.data?.length ?? 0}개`}
      </p>
    </div>
  )
}
