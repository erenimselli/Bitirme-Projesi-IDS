from fastapi import APIRouter, UploadFile, File
from app.face_auth import verify_face
from app.database import DB_PATH, delete_face_log
import sqlite3
import os
from datetime import datetime

router = APIRouter(prefix="/auth", tags=["Authentication"])


def extract_confidence(message):
    if "Güven:" in message:
        return message.split("Güven:")[-1].strip()
    return None


def save_face_image(contents, success):
    os.makedirs("captured_faces", exist_ok=True)

    prefix = "success_face" if success else "failed_face"
    filename = f"{prefix}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.jpg"
    file_path = os.path.join("captured_faces", filename)

    with open(file_path, "wb") as f:
        f.write(contents)

    return f"http://127.0.0.1:8000/captured_faces/{filename}"


def insert_face_log(status, message, confidence, image_path):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO face_login_logs
        (status, message, confidence, image_path, created_at)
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


@router.post("/face-login")
async def face_login(image: UploadFile = File(...)):
    contents = await image.read()

    success, message = verify_face(contents)

    status = "SUCCESS" if success else "FAILED"
    confidence = extract_confidence(message)

    saved_image_url = save_face_image(contents, success)

    insert_face_log(
        status=status,
        message=message,
        confidence=confidence,
        image_path=saved_image_url
    )

    return {
        "success": success,
        "message": message,
        "image_url": saved_image_url
    }


@router.get("/face-logs")
def get_face_logs():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    cursor.execute("""
        SELECT
            id,
            status,
            message,
            confidence,
            image_path,
            created_at
        FROM face_login_logs
        ORDER BY id DESC
        LIMIT 30
    """)

    logs = [dict(row) for row in cursor.fetchall()]

    conn.close()

    return logs


@router.delete("/face-logs/{log_id}")
def delete_log(log_id: int):
    deleted = delete_face_log(log_id)

    if deleted and deleted.get("image_path"):
        image_url = deleted["image_path"]
        filename = image_url.split("/")[-1]
        file_path = os.path.join("captured_faces", filename)

        if os.path.exists(file_path):
            os.remove(file_path)

    return {
        "success": True,
        "message": "Log kaydı ve fotoğraf silindi."
    }


@router.delete("/face-logs")
def delete_face_logs():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute("SELECT image_path FROM face_login_logs")
    rows = cursor.fetchall()

    for row in rows:
        image_url = row[0]

        if image_url:
            filename = image_url.split("/")[-1]
            file_path = os.path.join("captured_faces", filename)

            if os.path.exists(file_path):
                os.remove(file_path)

    cursor.execute("DELETE FROM face_login_logs")

    conn.commit()
    conn.close()

    return {
        "success": True,
        "message": "Tüm yüz giriş kayıtları ve fotoğraflar silindi."
    }