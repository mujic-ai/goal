import { defaultDatabasePath, openAtlasDatabase, type AtlasDatabase } from './connection'
import { runMigrations } from './migrator'

let activeDatabase: AtlasDatabase | null = null

export function initializeMainDatabase(userDataPath: string): AtlasDatabase {
  if (activeDatabase) {
    return activeDatabase
  }

  const database = openAtlasDatabase(defaultDatabasePath(userDataPath))
  runMigrations(database.sqlite)
  activeDatabase = database
  return database
}

export function getMainDatabase(): AtlasDatabase {
  if (!activeDatabase) {
    throw new Error('Atlas database has not been initialized')
  }
  return activeDatabase
}

export async function closeMainDatabase(): Promise<void> {
  if (!activeDatabase) {
    return
  }
  const database = activeDatabase
  activeDatabase = null
  await database.close()
}

