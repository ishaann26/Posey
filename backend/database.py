import sqlite3
import os
from contextlib import contextmanager

DB_PATH = os.environ.get(
    "POSEY_DB_PATH",
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "posey.db"),
)


def init_db() -> None:
    with get_db() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                name TEXT NOT NULL,
                age INTEGER,
                preferred_sport TEXT DEFAULT 'general_fitness',
                playing_level TEXT DEFAULT 'Intermediate',
                avatar_data TEXT,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sessions (
                id TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                session_type TEXT NOT NULL,
                sport TEXT NOT NULL,
                source_type TEXT NOT NULL DEFAULT 'webcam',
                started_at TEXT NOT NULL,
                ended_at TEXT NOT NULL,
                duration_sec REAL NOT NULL,
                avg_confidence REAL NOT NULL,
                sample_count INTEGER NOT NULL,
                summary_json TEXT NOT NULL,
                time_series_json TEXT NOT NULL,
                observations_json TEXT NOT NULL,
                insights_json TEXT NOT NULL,
                limitations_json TEXT NOT NULL,
                snapshot_data TEXT,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions (user_id);
            CREATE INDEX IF NOT EXISTS idx_sessions_created_at ON sessions (created_at DESC);
            """
        )


@contextmanager
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
