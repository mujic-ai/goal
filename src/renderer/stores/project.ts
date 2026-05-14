import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { createProject, listProjects, openProject } from '../api/project'
import type { ProjectCreateInput, ProjectRow } from '../../shared/types/project'

export const useProjectStore = defineStore('project', () => {
  const projects = ref<ProjectRow[]>([])
  const currentProjectId = ref<string | null>(null)
  const loading = ref(false)

  const currentProject = computed(
    () => projects.value.find((project) => project.id === currentProjectId.value) ?? null,
  )

  async function refresh(): Promise<void> {
    loading.value = true
    try {
      projects.value = await listProjects()
      currentProjectId.value ??= projects.value[0]?.id ?? null
    } finally {
      loading.value = false
    }
  }

  async function create(input: ProjectCreateInput): Promise<ProjectRow> {
    const project = await createProject(input)
    projects.value = [project, ...projects.value.filter((item) => item.id !== project.id)]
    currentProjectId.value = project.id
    return project
  }

  async function open(id: string): Promise<ProjectRow | null> {
    const project = await openProject(id)
    if (project) {
      projects.value = [project, ...projects.value.filter((item) => item.id !== project.id)]
      currentProjectId.value = project.id
    }
    return project
  }

  return {
    create,
    currentProject,
    currentProjectId,
    loading,
    open,
    projects,
    refresh,
  }
})
