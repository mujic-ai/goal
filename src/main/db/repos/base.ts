import type Database from 'better-sqlite3'

export type RowData = Record<string, unknown>
export type RowKey = string | Record<string, unknown>

export interface TableRepositoryConfig {
  name: string
  table: string
  primaryKey?: string | string[]
  hasDeletedAt?: boolean
  hasVersion?: boolean
  defaultOrderBy?: string
}

export class VersionConflictError extends Error {
  constructor(table: string, key: RowKey, version: number) {
    super(`Version conflict on ${table} ${JSON.stringify(key)} at version ${version}`)
    this.name = 'VersionConflictError'
  }
}

export class TableRepository {
  private readonly columns: Set<string>
  private readonly primaryKey: string[]

  constructor(
    private readonly sqlite: Database.Database,
    readonly config: Required<Omit<TableRepositoryConfig, 'primaryKey'>> & { primaryKey: string[] },
  ) {
    const columns = sqlite.prepare(`pragma table_info(${quoteIdent(config.table)})`).all() as {
      name: string
    }[]
    this.columns = new Set(columns.map((column) => column.name))
    this.primaryKey = config.primaryKey
  }

  list(filters: RowData = {}): RowData[] {
    const clauses = this.config.hasDeletedAt ? ['deleted_at is null'] : []
    const params: RowData = {}

    for (const [key, value] of Object.entries(filters)) {
      this.assertColumn(key)
      clauses.push(`${quoteIdent(key)} = @${key}`)
      params[key] = value
    }

    const where = clauses.length ? ` where ${clauses.join(' and ')}` : ''
    const order = this.config.defaultOrderBy
      ? ` order by ${quoteIdent(this.config.defaultOrderBy)}`
      : ''

    return this.sqlite
      .prepare(`select * from ${quoteIdent(this.config.table)}${where}${order}`)
      .all(params) as RowData[]
  }

  get(key: RowKey): RowData | null {
    const { clauses, params } = this.keyWhere(key)
    const deleted = this.config.hasDeletedAt ? ' and deleted_at is null' : ''
    return (
      (this.sqlite
        .prepare(`select * from ${quoteIdent(this.config.table)} where ${clauses}${deleted}`)
        .get(params) as RowData | undefined) ?? null
    )
  }

  upsert(row: RowData): RowData {
    const keys = Object.keys(row)
    if (keys.length === 0) {
      throw new Error(`Cannot upsert empty row into ${this.config.table}`)
    }
    for (const key of keys) {
      this.assertColumn(key)
    }

    for (const key of this.primaryKey) {
      if (!(key in row)) {
        throw new Error(`Missing primary key ${key} for ${this.config.table}`)
      }
    }

    const insertColumns = keys.map(quoteIdent).join(', ')
    const values = keys.map((key) => `@${key}`).join(', ')
    const conflict = this.primaryKey.map(quoteIdent).join(', ')
    const updates = keys
      .filter((key) => !this.primaryKey.includes(key))
      .map((key) => `${quoteIdent(key)} = excluded.${quoteIdent(key)}`)
      .join(', ')
    const updateClause = updates ? `do update set ${updates}` : 'do nothing'

    this.sqlite
      .prepare(
        `insert into ${quoteIdent(this.config.table)} (${insertColumns}) values (${values})
         on conflict (${conflict}) ${updateClause}`,
      )
      .run(row)

    const saved = this.get(this.keyFromRow(row))
    if (!saved) {
      throw new Error(`Failed to read upserted row from ${this.config.table}`)
    }
    return saved
  }

  updateWithVersion(key: RowKey, patch: RowData, previousVersion: number): RowData {
    if (!this.config.hasVersion) {
      throw new Error(`${this.config.table} does not support version checks`)
    }

    const patchKeys = Object.keys(patch)
    if (patchKeys.length === 0) {
      throw new Error(`Cannot update ${this.config.table} with an empty patch`)
    }
    for (const patchKey of patchKeys) {
      this.assertColumn(patchKey)
      if (this.primaryKey.includes(patchKey)) {
        throw new Error(`Cannot update primary key ${patchKey} on ${this.config.table}`)
      }
    }

    const { clauses, params } = this.keyWhere(key)
    const setParts = patchKeys.map((patchKey) => `${quoteIdent(patchKey)} = @patch_${patchKey}`)
    setParts.push('version = version + 1')
    if (this.columns.has('updated_at') && !patchKeys.includes('updated_at')) {
      setParts.push('updated_at = @patch_updated_at')
      patch.updated_at = new Date().toISOString()
      patchKeys.push('updated_at')
    }

    const patchParams = Object.fromEntries(
      patchKeys.map((patchKey) => [`patch_${patchKey}`, patch[patchKey]]),
    )
    const result = this.sqlite
      .prepare(
        `update ${quoteIdent(this.config.table)}
         set ${setParts.join(', ')}
         where ${clauses} and version = @previousVersion`,
      )
      .run({ ...params, ...patchParams, previousVersion })

    if (result.changes === 0) {
      throw new VersionConflictError(this.config.table, key, previousVersion)
    }

    const saved = this.get(key)
    if (!saved) {
      throw new Error(`Failed to read updated row from ${this.config.table}`)
    }
    return saved
  }

  update(key: RowKey, patch: RowData): RowData {
    const patchKeys = Object.keys(patch)
    if (patchKeys.length === 0) {
      throw new Error(`Cannot update ${this.config.table} with an empty patch`)
    }
    for (const patchKey of patchKeys) {
      this.assertColumn(patchKey)
      if (this.primaryKey.includes(patchKey)) {
        throw new Error(`Cannot update primary key ${patchKey} on ${this.config.table}`)
      }
    }

    const { clauses, params } = this.keyWhere(key)
    const setParts = patchKeys.map((patchKey) => `${quoteIdent(patchKey)} = @patch_${patchKey}`)
    if (this.columns.has('updated_at') && !patchKeys.includes('updated_at')) {
      setParts.push('updated_at = @patch_updated_at')
      patch.updated_at = new Date().toISOString()
      patchKeys.push('updated_at')
    }

    const patchParams = Object.fromEntries(
      patchKeys.map((patchKey) => [`patch_${patchKey}`, patch[patchKey]]),
    )
    const result = this.sqlite
      .prepare(
        `update ${quoteIdent(this.config.table)}
         set ${setParts.join(', ')}
         where ${clauses}`,
      )
      .run({ ...params, ...patchParams })

    if (result.changes === 0) {
      throw new Error(`No row updated in ${this.config.table}`)
    }

    const saved = this.get(key)
    if (!saved) {
      throw new Error(`Failed to read updated row from ${this.config.table}`)
    }
    return saved
  }

  softDelete(key: RowKey): boolean {
    const { clauses, params } = this.keyWhere(key)
    const result = this.config.hasDeletedAt
      ? this.sqlite
          .prepare(
            `update ${quoteIdent(this.config.table)}
             set deleted_at = @deleted_at
             where ${clauses} and deleted_at is null`,
          )
          .run({ ...params, deleted_at: new Date().toISOString() })
      : this.sqlite
          .prepare(`delete from ${quoteIdent(this.config.table)} where ${clauses}`)
          .run(params)

    return result.changes > 0
  }

  private keyFromRow(row: RowData): RowKey {
    if (this.primaryKey.length === 1) {
      return String(row[this.primaryKey[0]])
    }
    return Object.fromEntries(this.primaryKey.map((key) => [key, row[key]]))
  }

  private keyWhere(key: RowKey): { clauses: string; params: RowData } {
    if (typeof key === 'string') {
      if (this.primaryKey.length !== 1) {
        throw new Error(`${this.config.table} requires a composite key object`)
      }
      return {
        clauses: `${quoteIdent(this.primaryKey[0])} = @pk_${this.primaryKey[0]}`,
        params: { [`pk_${this.primaryKey[0]}`]: key },
      }
    }

    const clauses: string[] = []
    const params: RowData = {}
    for (const keyColumn of this.primaryKey) {
      if (!(keyColumn in key)) {
        throw new Error(`Missing key column ${keyColumn} for ${this.config.table}`)
      }
      clauses.push(`${quoteIdent(keyColumn)} = @pk_${keyColumn}`)
      params[`pk_${keyColumn}`] = key[keyColumn]
    }
    return { clauses: clauses.join(' and '), params }
  }

  private assertColumn(column: string): void {
    if (!this.columns.has(column)) {
      throw new Error(`Unknown column ${this.config.table}.${column}`)
    }
  }
}

export function quoteIdent(identifier: string): string {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(identifier)) {
    throw new Error(`Unsafe SQL identifier: ${identifier}`)
  }
  return `"${identifier}"`
}
