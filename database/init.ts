import * as SQLite from 'expo-sqlite'

// Lazy database initialization
let db: SQLite.SQLiteDatabase | null = null

export function getDatabase() {
  if (!db) {
    try {
      db = SQLite.openDatabaseSync('campusevents.db')
    } catch (error) {
      console.error('❌ Failed to open database:', error)
      throw error
    }
  }
  return db
}

// Initialisation
export function initDatabase() {
  try {
    const database = getDatabase()
    database.execSync(`
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        startDateTime TEXT NOT NULL,
        endDateTime TEXT,
        locationName TEXT NOT NULL,
        locationAddress TEXT,
        organizerName TEXT DEFAULT 'Non spécifié',
        capacity INTEGER,
        registeredCount INTEGER DEFAULT 0,
        imageUrl TEXT,
        tags TEXT,
        createdAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS registrations (
        id TEXT PRIMARY KEY,
        eventId TEXT NOT NULL,
        userId TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'confirmed',
        FOREIGN KEY (eventId)
          REFERENCES events(id)
          ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS favorites (
        eventId TEXT NOT NULL,
        userId TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        PRIMARY KEY (eventId, userId),
        FOREIGN KEY (eventId)
          REFERENCES events(id)
          ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS llm_results (
        id TEXT PRIMARY KEY,
        eventId TEXT,
        userId TEXT NOT NULL,
        type TEXT NOT NULL,
        inputText TEXT NOT NULL,
        outputText TEXT NOT NULL,
        createdAt TEXT NOT NULL
      );
    `)

    console.log('✅ Database initialized')

    // Seed après création
    const { seedDatabase } = require('./seed')
    seedDatabase()

  } catch (error) {
    console.error('❌ SQLite init error:', error)
  }
}