import json
import os
from whisper_transcribe import transcribe_audio
from speaker_diarization import diarize_speakers
from annotations_utils import align_speakers
from config import Config

def process_file(audio_path, output_path):
    print("Transcribing...")
    whisper_segments = transcribe_audio(audio_path)

    whisper_output_file = os.path.join(output_path, os.path.basename(audio_path) + ".whisper.json")
    with open(whisper_output_file, 'w') as wf:
        json.dump(whisper_segments, wf, indent=2)
    print(f"Whisper segments saved to {whisper_output_file}")

    print("Diarizing speakers...")
    speaker_segments = diarize_speakers(audio_path)

    print("Aligning and annotating...")
    aligned = align_speakers(whisper_segments, speaker_segments)

    result = {
        "language": "en",
        "locale": "en_US",
        "accent": "General American",
        "segments": aligned
    }

    output_file = os.path.join(output_path, os.path.basename(audio_path) + ".json")
    with open(output_file, 'w') as f:
        json.dump(result, f, indent=2)

    print(f"Done. Output saved to {output_file}")

if __name__ == "__main__":
    audio = "audio_files/GLSS5103862515.mp3"
    output = "output/"

    os.makedirs(output, exist_ok=True)
    process_file(audio, output)
