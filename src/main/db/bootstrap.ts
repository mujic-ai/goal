import { defaultDatabasePath, openAtlasDatabase, type AtlasDatabase } from './connection'
import { runMigrations } from './migrator'
import { createRepositories, type RepositoryRegistry } from './repos'

let activeDatabase: AtlasDatabase | null = null
let activeRepositories: RepositoryRegistry | null = null

export function initializeMainDatabase(userDataPath: string): AtlasDatabase {
  if (activeDatabase) {
    return activeDatabase
  }

  const database = openAtlasDatabase(defaultDatabasePath(userDataPath))
  runMigrations(database.sqlite)
  activeDatabase = database
  activeRepositories = createRepositories(database)
  return database
}

export function getMainDatabase(): AtlasDatabase {
  if (!activeDatabase) {
    throw new Error('Atlas database has not been initialized')
  }
  return activeDatabase
}

export function getRepositories(): RepositoryRegistry {
  if (!activeRepositories) {
    throw new Error('Atlas repositories have not been initialized')
  }
  return activeRepositories
}

export async function closeMainDatabase(): Promise<void> {
  if (!activeDatabase) {
    return
  }
  const database = activeDatabase
  activeDatabase = null
  activeRepositories = null
  await database.close()
}
