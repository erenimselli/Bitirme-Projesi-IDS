import sqlite3
from datetime import datetime

DB_PATH = "database/ids_logs.db"


def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS face_login_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            status TEXT NOT NULL,
            message TEXT,
            confidence TEXT,
            image_path TEXT,
            created_at TEXT NOT NULL
        )
    """)

    cursor.execute("PRAGMA table_info(face_login_logs)")
    columns = [column[1] for column in cursor.fetchall()]

    if "image_path" not in columns:
        cursor.execute("ALTER TABLE face_login_logs ADD COLUMN image_path TEXT")

    conn.commit()
    conn.close()


def log_face_attempt(status, message, confidence=None, image_path=None):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO face_login_logs (status, message, confidence, image_path, created_at)
        VALUES (?, ?, ?, ?, ?)
    """, (
        status,
        message,
        confidence,
        image_path,
        datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    ))

    conn.commit()
    conn.close()

def get_recent_failed_count():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute("""
        SELECT COUNT(*) FROM face_login_logs
        WHERE status = 'FAILED'
    """)

    count = cursor.fetchone()[0]
    conn.close()

    return count
def reset_failed_logs():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute("""
        DELETE FROM face_login_logs
        WHERE status = 'FAILED'
    """)

    conn.commit()
    conn.close()

def delete_face_log(log_id):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    cursor.execute("SELECT image_path FROM face_login_logs WHERE id = ?", (log_id,))
    row = cursor.fetchone()

    cursor.execute("DELETE FROM face_login_logs WHERE id = ?", (log_id,))

    conn.commit()
    conn.close()

    return dict(row) if row else None