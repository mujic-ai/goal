export type DataRow = Record<string, unknown>
export type DataKey = string | Record<string, unknown>

export interface DataListInput {
  repo: string
  filters?: DataRow
}

export interface DataGetInput {
  repo: string
  key: DataKey
}

export interface DataUpsertInput {
  repo: string
  row: DataRow
}

export interface DataSoftDeleteInput {
  repo: string
  key: DataKey
}

export interface DataUpdateWithVersionInput {
  repo: string
  key: DataKey
  patch: DataRow
  previousVersion: number
}
