export interface ExportHandoffInput {
  projectId: string
}

export interface ExportHandoffOutput {
  entries: string[]
  filename: string
  path: string
  size: number
}
