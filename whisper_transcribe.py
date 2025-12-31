import whisper
import os
from config import Config

def transcribe_audio(file_path, model_size=None):
    if model_size is None:
        model_size = Config.WHISPER_MODEL_SIZE
    print(f"Loading Whisper model: {model_size}")
    model = whisper.load_model(model_size)
    print(f"Transcribing audio file: {file_path}")
    result = model.transcribe(file_path)
    print(f"Transcription complete! Found {len(result['segments'])} segments")
    return result["segments"]