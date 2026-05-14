import { ulid } from 'ulid'

export function createId(prefix?: string): string {
  return prefix ? `${prefix}_${ulid()}` : ulid()
}
