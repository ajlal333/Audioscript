import json
import os
import uuid
import asyncio
from pathlib import Path
from whisper_transcribe import transcribe_audio
from speaker_diarization import diarize_speakers
from annotations_utils import align_speakers
from database import SessionLocal, Transcription

async def process_audio_file(user_id: int, audio_path: str, output_dir: str, job_id: str):
    """Process audio file with progress tracking"""
    from websocket_manager import broadcast_progress, broadcast_completion
    
    db = SessionLocal()
    
    # Find existing transcription record created by the API endpoint
    transcription = db.query(Transcription).filter(
        Transcription.job_id == job_id,
        Transcription.user_id == user_id
    ).first()
    
    if not transcription:
        # Fallback: create new record if not found
        transcription = Transcription(
            user_id=user_id,
            job_id=job_id,
            filename=os.path.basename(audio_path),
            file_path=audio_path,
            status="processing",
            progress=0,
            current_stage="queued"
        )
        db.add(transcription)
        db.commit()
        db.refresh(transcription)
    else:
        # Update existing record to processing status
        transcription.status = "processing"
        db.commit()
    
    try:
        # Stage 1: Whisper transcription (0-60%)
        transcription.current_stage = "whisper"
        transcription.progress = 5
        db.commit()
        await broadcast_progress(job_id, 5, "whisper", "Starting Whisper transcription...")
        
        whisper_segments = transcribe_audio(audio_path)
        
        transcription.progress = 60
        db.commit()
        await broadcast_progress(job_id, 60, "whisper", "Transcription complete")
        
        # Stage 2: Speaker diarization (60-85%)
        transcription.current_stage = "diarization"
        transcription.progress = 65
        db.commit()
        await broadcast_progress(job_id, 65, "diarization", "Identifying speakers...")
        
        try:
            speaker_segments = diarize_speakers(audio_path)
            transcription.progress = 85
            db.commit()
            await broadcast_progress(job_id, 85, "diarization", "Speaker identification complete")
        except Exception as diarization_error:
            print(f"Speaker diarization failed: {diarization_error}")
            speaker_segments = []  # Continue without speaker labels
            transcription.progress = 85
            db.commit()
            await broadcast_progress(job_id, 85, "diarization", "Skipped speaker diarization")
        
        # Stage 3: Alignment and emotion detection (85-100%)
        transcription.current_stage = "emotion"
        transcription.progress = 90
        db.commit()
        await broadcast_progress(job_id, 90, "emotion", "Detecting emotions and aligning...")
        
        if speaker_segments:
            aligned = align_speakers(whisper_segments, speaker_segments)
        else:
            # No speaker diarization, just use whisper segments
            aligned = []
            for segment in whisper_segments:
                aligned.append({
                    "start": segment['start'],
                    "end": segment['end'],
                    "text": segment["text"],
                    "speaker": "Unknown",
                    "emotion": None,
                    "non_speech": None,
                    "emphasis": None
                })
        
        result = {
            "language": "auto-detected",
            "segments": aligned
        }
        
        # Save result
        output_file = Path(output_dir) / f"{os.path.basename(audio_path)}.json"
        with open(output_file, 'w') as f:
            json.dump(result, f, indent=2)
        
        # Update transcription record
        transcription.transcription_path = str(output_file)
        transcription.status = "completed"
        transcription.progress = 100
        transcription.current_stage = "completed"
        db.commit()
        
        await broadcast_progress(job_id, 100, "completed", "Transcription complete!")
        await broadcast_completion(job_id, True, str(output_file))
        
        return str(output_file), job_id
        
    except Exception as e:
        transcription.status = "failed"
        transcription.error_message = str(e)
        db.commit()
        await broadcast_completion(job_id, False, error=str(e))
        raise e
    finally:
        db.close()
