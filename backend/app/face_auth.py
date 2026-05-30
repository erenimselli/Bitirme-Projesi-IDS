from deepface import DeepFace
import tempfile
import os


ADMIN_IMAGE = "data/admin_face/admin.jpg"


def verify_face(image_bytes):
    temp_path = None

    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=".jpg") as temp_file:
            temp_file.write(image_bytes)
            temp_path = temp_file.name

        result = DeepFace.verify(
            img1_path=ADMIN_IMAGE,
            img2_path=temp_path,
            model_name="VGG-Face",
            detector_backend="opencv",
            enforce_detection=True
        )

        distance = result["distance"]

        verified = distance <= 0.68
        confidence = round((1 - distance) * 100, 2)

        if verified:
            return True, f"Erişim Onaylandı | Güven: %{confidence}"

        return False, f"Erişim Reddedildi | Güven: %{confidence}"

    except Exception:
        return False, "Yüz algılanamadı. Lütfen kameraya net şekilde bakın."

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)