from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, status, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session
import asyncio
import socketio
from pathlib import Path

from auth import authenticate_user, create_access_token, verify_token, create_user
from database import SessionLocal, User, Transcription
from file_manager import save_audio_file, create_user_directory, get_user_files
from config import Config
from websocket_manager import sio

app = FastAPI(title="AI Transcription API")

# Wrap FastAPI app with Socket.IO
socket_app = socketio.ASGIApp(sio, app)
security = HTTPBearer()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files
app.mount("/static", StaticFiles(directory="frontend"), name="static")

class UserCreate(BaseModel):
    username: str
    email: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    username = verify_token(credentials.credentials)
    if username is None:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    db = SessionLocal()
    user = db.query(User).filter(User.username == username).first()
    db.close()
    
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return user

@app.get("/")
async def root():
    return FileResponse("frontend/index.html")

@app.post("/register")
async def register(user: UserCreate):
    try:
        new_user = create_user(user.username, user.email, user.password)
        create_user_directory(new_user.id)
        return {"message": "User created successfully"}
    except Exception as e:
        raise HTTPException(status_code=400, detail="Username or email already exists")

@app.post("/login")
async def login(user: UserLogin):
    authenticated_user = authenticate_user(user.username, user.password)
    if not authenticated_user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token = create_access_token(data={"sub": authenticated_user.username})
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/upload")
async def upload_audio(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    if not file.filename.endswith(('.mp3', '.wav', '.m4a', '.flac')):
        raise HTTPException(status_code=400, detail="Invalid file format")
    
    file_content = await file.read()
    file_path = save_audio_file(current_user.id, file.filename, file_content)
    
    return {"message": "File uploaded successfully", "file_path": file_path}

@app.post("/transcribe/{filename}")
async def transcribe_file(
    filename: str,
    current_user: User = Depends(get_current_user)
):
    import uuid
    import asyncio
    from transcription_service import process_audio_file
    
    _, audio_dir, transcription_dir = create_user_directory(current_user.id)
    audio_path = Path(audio_dir) / filename
    
    if not audio_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    
    # Create job record immediately
    job_id = str(uuid.uuid4())
    db = SessionLocal()
    transcription = Transcription(
        user_id=current_user.id,
        job_id=job_id,
        filename=filename,
        file_path=str(audio_path),
        status="queued",
        progress=0,
        current_stage="queued"
    )
    db.add(transcription)
    db.commit()
    db.close()
    
    # Start transcription in background using asyncio.create_task
    asyncio.create_task(process_audio_file(current_user.id, str(audio_path), transcription_dir, job_id))
    
    return {"message": "Transcription started", "status": "processing", "job_id": job_id}

@app.get("/transcribe/status/{job_id}")
async def get_transcription_status(
    job_id: str,
    current_user: User = Depends(get_current_user)
):
    db = SessionLocal()
    transcription = db.query(Transcription).filter(
        Transcription.job_id == job_id,
        Transcription.user_id == current_user.id
    ).first()
    db.close()
    
    if not transcription:
        raise HTTPException(status_code=404, detail="Job not found")
    
    return {
        "job_id": transcription.job_id,
        "status": transcription.status,
        "progress": transcription.progress,
        "current_stage": transcription.current_stage,
        "error_message": transcription.error_message,
        "result_path": transcription.transcription_path
    }

@app.get("/files")
async def list_files(current_user: User = Depends(get_current_user)):
    audio_files, transcription_files = get_user_files(current_user.id)
    return {
        "audio_files": [f.name for f in audio_files],
        "transcription_files": [f.name for f in transcription_files]
    }

@app.get("/transcriptions")
async def get_transcriptions(current_user: User = Depends(get_current_user)):
    db = SessionLocal()
    transcriptions = db.query(Transcription).filter(Transcription.user_id == current_user.id).all()
    db.close()
    return transcriptions

@app.get("/download/{filename}")
async def download_file(
    filename: str,
    current_user: User = Depends(get_current_user)
):
    _, _, transcription_dir = create_user_directory(current_user.id)
    file_path = Path(transcription_dir) / filename
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    
    return FileResponse(file_path)

if __name__ == "__main__":
    import uvicorn
    # Use socket_app instead of app to enable WebSocket support
    uvicorn.run(socket_app, host=Config.API_HOST, port=Config.API_PORT)
