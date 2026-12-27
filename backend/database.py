"""
ASTRAKRISH Dual-Engine Database Layer (PostgreSQL in production + SQLite locally).
- Set DATABASE_URL=postgresql://... (Render / Neon / Supabase) to use PostgreSQL.
- Leave DATABASE_URL unset to automatically use local SQLite (backend/astrakrish.db).
`psycopg` is imported lazily ONLY when DATABASE_URL starts with "postgres".
All queries use strict parameterized placeholders (zero SQL string interpolation).
"""

from __future__ import annotations

import os
import sqlite3
import threading
import time
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Generator, Sequence

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

DB_PATH = BASE_DIR / "astrakrish.db"
DATABASE_URL = (os.getenv("DATABASE_URL") or "").strip().strip('"').strip("'")
IS_POSTGRES = DATABASE_URL.lower().startswith(("postgres://", "postgresql://"))
DB_ENGINE = "postgresql" if IS_POSTGRES else "sqlite"


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def is_integrity_error(exc: Exception) -> bool:
    if isinstance(exc, sqlite3.IntegrityError):
        return True
    cls_name = type(exc).__name__.lower()
    mod_name = type(exc).__module__.lower()
    return "uniqueviolation" in cls_name or ("psycopg" in mod_name and "integrity" in cls_name)


class _PostgresCursorAdapter:
    """Thin adapter aligning psycopg cursor behavior (.lastrowid, .rowcount, .fetchone/.fetchall) with sqlite3."""

    def __init__(self, raw_cursor: Any, lastrowid: int | None = None) -> None:
        self._cursor = raw_cursor
        self.lastrowid = lastrowid if lastrowid is not None else 0
        self.rowcount = raw_cursor.rowcount

    def fetchone(self) -> Any:
        return self._cursor.fetchone()

    def fetchall(self) -> list[Any]:
        return self._cursor.fetchall()


class _PostgresConnectionAdapter:
    """Converts sqlite-style `?` placeholders to psycopg `%s` and handles RETURNING id cleanly."""

    def __init__(self, raw_conn: Any) -> None:
        self._conn = raw_conn

    def execute(self, sql: str, params: Sequence[Any] = ()) -> _PostgresCursorAdapter:
        pg_sql = sql.replace("?", "%s").strip().rstrip(";")
        upper = pg_sql.upper()
        needs_returning_id = (
            upper.startswith("INSERT INTO USERS ")
            or upper.startswith("INSERT INTO SAVED_FARMS ")
        ) and "RETURNING" not in upper

        if needs_returning_id:
            cur = self._conn.execute(f"{pg_sql} RETURNING id", tuple(params))
            row = cur.fetchone()
            new_id = int(row["id"]) if row and "id" in row else 0
            return _PostgresCursorAdapter(cur, lastrowid=new_id)

        cur = self._conn.execute(pg_sql, tuple(params))
        return _PostgresCursorAdapter(cur)

    def commit(self) -> None:
        self._conn.commit()

    def rollback(self) -> None:
        self._conn.rollback()

    def close(self) -> None:
        self._conn.close()


_PG_POOL: Any = None
_PG_POOL_LOCK = threading.Lock()


def _get_pg_pool() -> Any:
    """Lazily initialize a small singleton psycopg_pool.ConnectionPool for PostgreSQL if available."""
    global _PG_POOL
    if _PG_POOL is not None:
        return _PG_POOL
    with _PG_POOL_LOCK:
        if _PG_POOL is not None:
            return _PG_POOL
        try:
            from psycopg.rows import dict_row  # type: ignore[import-not-found]
            from psycopg_pool import ConnectionPool  # type: ignore[import-not-found]

            pool = ConnectionPool(
                conninfo=DATABASE_URL,
                min_size=1,
                max_size=6,
                timeout=15.0,
                kwargs={"row_factory": dict_row, "connect_timeout": 15},
                check=ConnectionPool.check_connection,
            )
            _PG_POOL = pool
            return _PG_POOL
        except ImportError:
            return None


def _is_transient_pg_error(exc: Exception) -> bool:
    cls_name = type(exc).__name__.lower()
    msg = str(exc).lower()
    return (
        "operationalerror" in cls_name
        or "interfaceerror" in cls_name
        or "connection is closed" in msg
        or "ssl" in msg
        or "server closed the connection" in msg
        or "broken pipe" in msg
    )


def get_connection() -> Any:
    if IS_POSTGRES:
        import psycopg  # type: ignore[import-not-found]
        from psycopg.rows import dict_row  # type: ignore[import-not-found]

        last_exc: Exception | None = None
        for attempt in range(2):
            try:
                raw_conn = psycopg.connect(DATABASE_URL, row_factory=dict_row, connect_timeout=15)
                return _PostgresConnectionAdapter(raw_conn)
            except Exception as exc:
                last_exc = exc
                if attempt == 0 and _is_transient_pg_error(exc):
                    time.sleep(0.4)
                    continue
                raise
        if last_exc is not None:
            raise last_exc

    conn = sqlite3.connect(str(DB_PATH), timeout=15.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA busy_timeout=15000;")
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


@contextmanager
def get_db() -> Generator[Any, None, None]:
    if IS_POSTGRES:
        pool = _get_pg_pool()
        if pool is not None:
            with pool.connection() as raw_conn:
                adapter = _PostgresConnectionAdapter(raw_conn)
                try:
                    yield adapter
                    adapter.commit()
                except Exception:
                    adapter.rollback()
                    raise
                return

    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Create all tables cleanly for either PostgreSQL or SQLite."""
    with get_db() as conn:
        if IS_POSTGRES:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id SERIAL PRIMARY KEY,
                    name TEXT NOT NULL,
                    email TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL,
                    salt TEXT NOT NULL,
                    preferred_mode TEXT NOT NULL DEFAULT 'farmer'
                        CHECK (preferred_mode IN ('farmer', 'scientist')),
                    preferred_theme TEXT NOT NULL DEFAULT 'light'
                        CHECK (preferred_theme IN ('light', 'dark')),
                    preferred_language TEXT NOT NULL DEFAULT 'en',
                    created_at TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS saved_farms (
                    id SERIAL PRIMARY KEY,
                    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
                    name TEXT NOT NULL,
                    state TEXT NOT NULL DEFAULT 'India',
                    district TEXT NOT NULL DEFAULT '',
                    lat DOUBLE PRECISION NOT NULL,
                    lng DOUBLE PRECISION NOT NULL,
                    is_pinned INTEGER NOT NULL DEFAULT 0,
                    khasra_number TEXT DEFAULT '',
                    area_acres DOUBLE PRECISION,
                    polygon_json TEXT,
                    created_at TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS chat_sessions (
                    id TEXT PRIMARY KEY,
                    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
                    title TEXT NOT NULL,
                    location_name TEXT NOT NULL DEFAULT 'India',
                    language TEXT NOT NULL DEFAULT 'English',
                    mode TEXT NOT NULL DEFAULT 'farmer'
                        CHECK (mode IN ('farmer', 'scientist')),
                    updated_at TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS chat_messages (
                    id TEXT PRIMARY KEY,
                    session_id TEXT NOT NULL REFERENCES chat_sessions (id) ON DELETE CASCADE,
                    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
                    content TEXT NOT NULL,
                    thumbnails_json TEXT,
                    meta_json TEXT,
                    created_at TEXT NOT NULL
                )
                """
            )
        else:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    email TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL,
                    salt TEXT NOT NULL,
                    preferred_mode TEXT NOT NULL DEFAULT 'farmer'
                        CHECK (preferred_mode IN ('farmer', 'scientist')),
                    preferred_theme TEXT NOT NULL DEFAULT 'light'
                        CHECK (preferred_theme IN ('light', 'dark')),
                    preferred_language TEXT NOT NULL DEFAULT 'en',
                    created_at TEXT NOT NULL
                );
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS saved_farms (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    name TEXT NOT NULL,
                    state TEXT NOT NULL DEFAULT 'India',
                    district TEXT NOT NULL DEFAULT '',
                    lat REAL NOT NULL,
                    lng REAL NOT NULL,
                    is_pinned INTEGER NOT NULL DEFAULT 0,
                    khasra_number TEXT DEFAULT '',
                    area_acres REAL,
                    polygon_json TEXT,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
                );
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS chat_sessions (
                    id TEXT PRIMARY KEY,
                    user_id INTEGER NOT NULL,
                    title TEXT NOT NULL,
                    location_name TEXT NOT NULL DEFAULT 'India',
                    language TEXT NOT NULL DEFAULT 'English',
                    mode TEXT NOT NULL DEFAULT 'farmer'
                        CHECK (mode IN ('farmer', 'scientist')),
                    updated_at TEXT NOT NULL,
                    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
                );
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS chat_messages (
                    id TEXT PRIMARY KEY,
                    session_id TEXT NOT NULL,
                    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
                    content TEXT NOT NULL,
                    thumbnails_json TEXT,
                    meta_json TEXT,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (session_id) REFERENCES chat_sessions (id) ON DELETE CASCADE
                );
                """
            )

        conn.execute("CREATE INDEX IF NOT EXISTS idx_saved_farms_user ON saved_farms (user_id)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_chat_sessions_user ON chat_sessions (user_id)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON chat_messages (session_id)")

        # Idempotent schema migrations for existing saved_farms tables
        if IS_POSTGRES:
            conn.execute("ALTER TABLE saved_farms ADD COLUMN IF NOT EXISTS khasra_number TEXT DEFAULT ''")
            conn.execute("ALTER TABLE saved_farms ADD COLUMN IF NOT EXISTS area_acres DOUBLE PRECISION")
            conn.execute("ALTER TABLE saved_farms ADD COLUMN IF NOT EXISTS polygon_json TEXT")
        else:
            existing_cols = {
                row["name"] for row in conn.execute("PRAGMA table_info(saved_farms)").fetchall()
            }
            if "khasra_number" not in existing_cols:
                conn.execute("ALTER TABLE saved_farms ADD COLUMN khasra_number TEXT DEFAULT ''")
            if "area_acres" not in existing_cols:
                conn.execute("ALTER TABLE saved_farms ADD COLUMN area_acres REAL")
            if "polygon_json" not in existing_cols:
                conn.execute("ALTER TABLE saved_farms ADD COLUMN polygon_json TEXT")

        # Idempotent migration for users.preferred_language
        if IS_POSTGRES:
            conn.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS preferred_language TEXT NOT NULL DEFAULT 'en'")
        else:
            user_cols = {
                row["name"] for row in conn.execute("PRAGMA table_info(users)").fetchall()
            }
            if "preferred_language" not in user_cols:
                conn.execute("ALTER TABLE users ADD COLUMN preferred_language TEXT NOT NULL DEFAULT 'en'")
