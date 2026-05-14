import type {
  DataGetInput,
  DataListInput,
  DataSoftDeleteInput,
  DataUpdateWithVersionInput,
  DataUpsertInput,
} from '../../shared/types/data'

export function listData(input: DataListInput) {
  return window.atlas.data.list(input)
}

export function getData(input: DataGetInput) {
  return window.atlas.data.get(input)
}

export function upsertData(input: DataUpsertInput) {
  return window.atlas.data.upsert(input)
}

export function softDeleteData(input: DataSoftDeleteInput) {
  return window.atlas.data.softDelete(input)
}

export function updateDataWithVersion(input: DataUpdateWithVersionInput) {
  return window.atlas.data.updateWithVersion(input)
}
