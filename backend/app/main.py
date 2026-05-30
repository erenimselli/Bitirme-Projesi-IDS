from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.ids import router as ids_router
from app.auth import router as auth_router
from app.database import init_db
from app.ai_soc import router as ai_router
from app.live_sniffer import start_sniffing
import threading
app = FastAPI()
threading.Thread(
    target=start_sniffing,
    daemon=True
).start()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()

app.mount("/captured_faces", StaticFiles(directory="captured_faces"), name="captured_faces")

app.include_router(auth_router)
app.include_router(ids_router)
app.include_router(ai_router)

@app.get("/")
def home():
    return {"message": "IDS AI Backend Running"}