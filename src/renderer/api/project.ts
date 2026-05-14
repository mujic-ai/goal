import type { ProjectCreateInput, ProjectRow } from '../../shared/types/project'

export function listProjects(): Promise<ProjectRow[]> {
  return window.atlas.project.list()
}

export function createProject(input: ProjectCreateInput): Promise<ProjectRow> {
  return window.atlas.project.create(input)
}

export function openProject(id: string): Promise<ProjectRow | null> {
  return window.atlas.project.open({ id })
}
