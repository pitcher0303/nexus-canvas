// 프로젝트 색 (목업 dashboard.js projColor). 프로젝트 목록 순서대로 돌려 쓴다
import type { Project } from './types'

export const PROJECT_COLORS = ['#5b5bf0', '#0891b2', '#db2777', '#ea580c', '#16a34a', '#9333ea', '#0d9488', '#ca8a04']

export function projectColor(projects: Pick<Project, 'id'>[], projectId: string | null | undefined) {
  const i = projects.findIndex((p) => p.id === projectId)
  return PROJECT_COLORS[(i < 0 ? 0 : i) % PROJECT_COLORS.length]!
}
