import os
import shutil
from pathlib import Path
from config import Config

def create_user_directory(user_id: int):
    user_dir = Path(Config.UPLOAD_DIR) / f"user_{user_id}"
    audio_dir = user_dir / "audio"
    transcription_dir = user_dir / "transcriptions"
    
    audio_dir.mkdir(parents=True, exist_ok=True)
    transcription_dir.mkdir(parents=True, exist_ok=True)
    
    return str(user_dir), str(audio_dir), str(transcription_dir)

def save_audio_file(user_id: int, filename: str, file_content: bytes):
    _, audio_dir, _ = create_user_directory(user_id)
    file_path = Path(audio_dir) / filename
    
    with open(file_path, "wb") as f:
        f.write(file_content)
    
    return str(file_path)

def get_user_files(user_id: int):
    user_dir = Path(Config.UPLOAD_DIR) / f"user_{user_id}"
    if not user_dir.exists():
        return [], []
    
    audio_files = list((user_dir / "audio").glob("*")) if (user_dir / "audio").exists() else []
    transcription_files = list((user_dir / "transcriptions").glob("*")) if (user_dir / "transcriptions").exists() else []
    
    return audio_files, transcription_files
