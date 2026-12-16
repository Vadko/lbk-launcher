import Database from 'better-sqlite3';
import { app } from 'electron';
import { existsSync, unlinkSync, writeFileSync } from 'fs';
import { join } from 'path';
import { runMigrations } from './migrations';

/**
 * Database Manager - class for managing the local database
 */
class DatabaseManager {
  private static instance: DatabaseManager | null = null;
  private db: Database.Database;

  private constructor() {
    const userDataPath = app.getPath('userData');
    const dbPath = join(userDataPath, 'lbk.db');

    // Check if DB was marked for deletion on previous run (clear cache)
    const deleteMarkerPath = join(userDataPath, 'lbk.db.delete');
    if (existsSync(deleteMarkerPath)) {
      console.log('[Database] Found delete marker, removing database files...');
      try {
        unlinkSync(deleteMarkerPath);
      } catch {
        /* ignore */
      }
      try {
        unlinkSync(dbPath);
      } catch {
        /* ignore */
      }
      try {
        unlinkSync(`${dbPath}-wal`);
      } catch {
        /* ignore */
      }
      try {
        unlinkSync(`${dbPath}-shm`);
      } catch {
        /* ignore */
      }
      console.log('[Database] Database files removed');
    }

    const dbExists = existsSync(dbPath);

    if (dbExists) {
      console.log('[Database] Opening existing database at:', dbPath);
    } else {
      console.log('[Database] Creating new database at:', dbPath);
    }

    this.db = new Database(dbPath);

    // Enable WAL mode for better performance
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('synchronous = NORMAL');
    this.db.pragma('foreign_keys = ON');

    // Load spellfix1 extension for fuzzy search
    this.loadSpellfixExtension();

    // Create tables if they don't exist
    if (!dbExists) {
      this.createTables();
      console.log('[Database] Database created successfully');
    } else {
      // Check if tables exist, create them if not
      const tablesExist = this.db
        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='games'")
        .get();
      if (!tablesExist) {
        this.createTables();
        console.log('[Database] Tables created successfully');
      } else {
        // Run migrations for existing databases
        runMigrations(this.db);
      }
    }
  }

  /**
   * Load spellfix1 extension for typo-tolerant search
   */
  private loadSpellfixExtension(): void {
    try {
      const extPath = getSpellfixPath();
      if (!extPath) {
        console.log('[Database] Spellfix1 extension not found, fuzzy search disabled');
        return;
      }
      // loadExtension expects path without file extension
      const extWithoutExt = extPath.replace(/\.(dylib|so|dll)$/, '');
      this.db.loadExtension(extWithoutExt);
      console.log('[Database] Spellfix1 extension loaded successfully');
    } catch (e) {
      console.warn('[Database] Spellfix1 extension not available:', e);
    }
  }

  /**
   * Singleton pattern for getting the single instance
   */
  public static getInstance(): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager();
    }
    return DatabaseManager.instance;
  }

  /**
   * Get the Database instance
   */
  public getDb(): Database.Database {
    return this.db;
  }

  /**
   * Table creation - structure matches Supabase
   * IMPORTANT: When adding new columns here, also add a migration for existing DBs!
   */
  private createTables(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS games (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL DEFAULT 'regular',
        workshop_id TEXT,
        approved INTEGER NOT NULL DEFAULT 0,
        approved_at TEXT,
        approved_by TEXT,
        archive_hash TEXT,
        archive_path TEXT,
        archive_size TEXT,
        banner_path TEXT,
        capsule_path TEXT,
        artwork_localized INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        created_by TEXT NOT NULL,
        description TEXT,
        discord TEXT,
        downloads INTEGER,
        subscriptions INTEGER,
        editing_progress INTEGER NOT NULL DEFAULT 0,
        fonts_progress INTEGER,
        fundraising_current INTEGER,
        fundraising_goal INTEGER,
        game_description TEXT,
        install_paths TEXT, -- JSON array
        installation_file_linux_path TEXT,
        installation_file_windows_path TEXT,
        is_adult INTEGER NOT NULL DEFAULT 0,
        license_only INTEGER NOT NULL DEFAULT 0,
        logo_path TEXT,
        name TEXT NOT NULL,
        name_search TEXT, -- For FTS search
        platforms TEXT NOT NULL, -- JSON array
        project_id TEXT,
        screenshots TEXT, -- JSON array of storage paths
        slug TEXT NOT NULL,
        status TEXT NOT NULL,
        support_url TEXT,
        team TEXT NOT NULL,
        telegram TEXT,
        textures_progress INTEGER,
        thumbnail_path TEXT,
        translation_progress INTEGER NOT NULL DEFAULT 0,
        translation_updated_at TEXT,
        twitter TEXT,
        threads TEXT,
        twitch TEXT,
        updated_at TEXT NOT NULL,
        version TEXT,
        video_url TEXT,
        voice_archive_hash TEXT,
        voice_archive_path TEXT,
        voice_archive_size TEXT,
        voice_progress INTEGER,
        achievements_archive_hash TEXT,
        achievements_archive_path TEXT,
        achievements_archive_size TEXT,
        achievements_third_party TEXT,
        additional_path TEXT,
        steam_app_id INTEGER,
        website TEXT,
        youtube TEXT,
        epic_archive_hash TEXT,
        epic_archive_path TEXT,
        epic_archive_size TEXT,
        gog_archive_hash TEXT,
        gog_archive_path TEXT,
        gog_archive_size TEXT,
        xbox_archive_hash TEXT,
        xbox_archive_path TEXT,
        xbox_archive_size TEXT,
        uplay_archive_hash TEXT,
        uplay_archive_path TEXT,
        uplay_archive_size TEXT,
        ea_archive_hash TEXT,
        ea_archive_path TEXT,
        ea_archive_size TEXT,
        battlenet_archive_hash TEXT,
        battlenet_archive_path TEXT,
        battlenet_archive_size TEXT,
        steam_linux_archive_hash TEXT,
        steam_linux_archive_path TEXT,
        steam_linux_archive_size TEXT,
        steam_mac_archive_hash TEXT,
        steam_mac_archive_path TEXT,
        steam_mac_archive_size TEXT,
        steam_launch_options_windows TEXT,
        steam_launch_options_linux TEXT,
        steam_launch_options_macos TEXT,
        epic_store_url TEXT,
        gog_store_url TEXT,
        xbox_store_url TEXT,
        uplay_store_url TEXT,
        ea_store_url TEXT,
        battlenet_store_url TEXT,
        ai TEXT,
        hide INTEGER NOT NULL DEFAULT 0,
        search_keywords TEXT,
        steam_tag_ids TEXT, -- JSON array of Steam tag ids
        source_language TEXT,
        likes INTEGER NOT NULL DEFAULT 0,
        reviews INTEGER NOT NULL DEFAULT 0,
        error_reviews INTEGER NOT NULL DEFAULT 0,
        downloads_30d INTEGER NOT NULL DEFAULT 0,
        user_unlocked INTEGER NOT NULL DEFAULT 0 -- Local-only, never synced from Supabase
      );

      CREATE INDEX IF NOT EXISTS idx_games_name ON games(name);
      CREATE INDEX IF NOT EXISTS idx_games_name_search ON games(name_search);
      CREATE INDEX IF NOT EXISTS idx_games_approved ON games(approved);
      CREATE INDEX IF NOT EXISTS idx_games_status ON games(status);
      CREATE INDEX IF NOT EXISTS idx_games_is_adult ON games(is_adult);
      CREATE INDEX IF NOT EXISTS idx_games_updated_at ON games(updated_at);
      CREATE INDEX IF NOT EXISTS idx_games_hide ON games(hide);

      CREATE TABLE IF NOT EXISTS steam_tag_names (
        tagid INTEGER PRIMARY KEY,
        name TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS my_likes (
        game_id TEXT PRIMARY KEY,
        liked INTEGER NOT NULL,
        server_liked INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS store_discounts (
        store TEXT NOT NULL,
        steam_app_id INTEGER NOT NULL,
        discount_percent INTEGER NOT NULL,
        ends_at INTEGER, -- epoch ms, NULL for a discount with no end
        PRIMARY KEY (store, steam_app_id)
      ) WITHOUT ROWID;

      CREATE TABLE IF NOT EXISTS weekly_picks (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        title TEXT,
        starts_at INTEGER NOT NULL, -- epoch ms
        game_ids TEXT NOT NULL -- JSON array in the set's order
      );

      -- FTS5 virtual table for full-text search
      CREATE VIRTUAL TABLE IF NOT EXISTS games_fts USING fts5(
        game_id UNINDEXED,
        name_search,
        search_keywords,
        tokenize='unicode61'
      );
    `);

    // Spellfix1 virtual table for fuzzy search (if extension loaded)
    try {
      this.db.exec(`
        CREATE VIRTUAL TABLE IF NOT EXISTS spellfix_words USING spellfix1;
      `);
    } catch {
      console.log('[Database] Spellfix1 not available, skipping spellfix_words table');
    }

    // Table for sync metadata
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sync_metadata (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
  }

  /**
   * Close the database connection
   */
  public close(): void {
    if (this.db.open) {
      try {
        // Checkpoint WAL to ensure all data is written to main DB file
        this.db.pragma('wal_checkpoint(TRUNCATE)');
      } catch {
        // Ignore checkpoint errors
      }
      this.db.close();
      DatabaseManager.instance = null;
      console.log('[Database] Database connection closed');
    }
  }
}

/**
 * Helper function for getting the Database instance
 */
export function getDatabase(): Database.Database {
  return DatabaseManager.getInstance().getDb();
}

/**
 * Helper function for initializing the DB
 */
export function initDatabase(): Database.Database {
  return DatabaseManager.getInstance().getDb();
}

/**
 * Helper function for closing the DB
 */
export function closeDatabase(): void {
  DatabaseManager.getInstance().close();
}

/**
 * Get database file path
 */
function getDatabasePath(): string {
  const userDataPath = app.getPath('userData');
  return join(userDataPath, 'lbk.db');
}

/**
 * Get path to spellfix extension for current platform
 */
export function getSpellfixPath(): string | null {
  const ext =
    process.platform === 'darwin' ? 'dylib' : process.platform === 'win32' ? 'dll' : 'so';
  const fileName = `spellfix.${ext}`;

  // In production: process.resourcesPath/extensions/spellfix.*
  // In development: resources/extensions/spellfix.*
  const paths = [
    join(process.resourcesPath || '', 'extensions', fileName),
    join(app.getAppPath(), 'resources', 'extensions', fileName),
  ];

  for (const p of paths) {
    if (existsSync(p)) {
      return p;
    }
  }

  return null;
}

/**
 * Check if spellfix1 extension is available in the database
 */
export function isSpellfixAvailable(): boolean {
  try {
    const db = getDatabase();
    const result = db
      .prepare(
        "SELECT COUNT(*) as count FROM sqlite_master WHERE type='table' AND name='spellfix_words'"
      )
      .get() as { count: number };
    return result.count > 0;
  } catch {
    return false;
  }
}

/**
 * Mark database for deletion on next startup.
 * On Windows, SQLite WAL mode keeps files locked even after close(),
 * so we create a marker file and delete on next app launch when files are unlocked.
 */
export function deleteDatabaseFile(): void {
  const dbPath = getDatabasePath();
  const markerPath = `${dbPath}.delete`;

  // Try immediate deletion first (works on macOS/Linux)
  let immediateDeleteSucceeded = true;
  for (const filePath of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`]) {
    try {
      if (existsSync(filePath)) {
        unlinkSync(filePath);
        console.log('[Database] Deleted file:', filePath);
      }
    } catch {
      immediateDeleteSucceeded = false;
    }
  }

  // If immediate delete failed (Windows), create marker for deletion on next startup
  if (!immediateDeleteSucceeded) {
    console.log('[Database] Files still locked, marking for deletion on next startup');
    writeFileSync(markerPath, '');
  }
}
