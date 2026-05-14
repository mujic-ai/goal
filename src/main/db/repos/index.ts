import type { AtlasDatabase } from '../connection'
import { TableRepository } from './base'
import type { TableRepositoryConfig } from './base'
import { REPOSITORY_CONFIGS, type RepositoryName } from './config'

export type RepositoryRegistry = Record<RepositoryName, TableRepository>

export function createRepositories(database: AtlasDatabase): RepositoryRegistry {
  return Object.fromEntries(
    REPOSITORY_CONFIGS.map((repositoryConfig) => {
      const config: TableRepositoryConfig = repositoryConfig
      return [
        config.name,
        new TableRepository(database.sqlite, {
          primaryKey: normalizePrimaryKey(config.primaryKey),
          hasDeletedAt: config.hasDeletedAt ?? false,
          hasVersion: config.hasVersion ?? false,
          defaultOrderBy: config.defaultOrderBy ?? '',
          name: config.name,
          table: config.table,
        }),
      ]
    }),
  ) as RepositoryRegistry
}

export function isRepositoryName(value: string): value is RepositoryName {
  return REPOSITORY_CONFIGS.some((config) => config.name === value)
}

export function repositoryNameForTable(table: string): RepositoryName {
  const config = REPOSITORY_CONFIGS.find(
    (repositoryConfig) => repositoryConfig.name === table || repositoryConfig.table === table,
  )
  if (!config) {
    throw new Error(`Unknown repository table: ${table}`)
  }
  return config.name
}

function normalizePrimaryKey(primaryKey: string | readonly string[] | undefined): string[] {
  if (!primaryKey) {
    return ['id']
  }
  return typeof primaryKey === 'string' ? [primaryKey] : [...primaryKey]
}
