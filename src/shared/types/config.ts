export interface ConfigGetInput {
  key: string
}

export interface ConfigSetInput {
  key: string
  value: string
}

export interface ConfigEntryRow {
  key: string
  value: string
  updated_at: string
}
