from io import BytesIO
import requests, json, os
from elevenlabs.client import ElevenLabs


ELEVENLABS_API_KEY = "sk_69ed30b533599b08d92d0c2b3630bfe89c4445e5905b126f"

elevenlabs = ElevenLabs(
  api_key=ELEVENLABS_API_KEY,
)

audio_url = (
    "https://adswizz.podigee-cdn.net/version/1702901220/media/podcast_59711_die_nervigen_episode_936734_die_nervigen_teaser.mp3"
)
audio_path = "/home/ajlal/codeninja/AI_transcription/audio_files/GLSS5103862515.mp3"

response = requests.get(audio_url)
audio_data = BytesIO(response.content)
language_code = "deu"

transcription = elevenlabs.speech_to_text.convert(
    file=audio_data,
    model_id="scribe_v1", # Model to use, for now only "scribe_v1" is supported
    tag_audio_events=True, # Tag audio events like laughter, applause, etc.
    language_code=language_code, # Language of the audio file. If set to None, the model will detect the language automatically.
    diarize=True, # Whether to annotate who is speaking
)

# Convert to dict (if not already)
if hasattr(transcription, "dict"):
    transcription_dict = transcription.dict()
else:
    transcription_dict = dict(transcription)

# Save to JSON file named after the audio file
audio_filename = os.path.splitext(os.path.basename(audio_path))[0]
output_path = f"{audio_filename}.json"
with open(output_path, "w", encoding="utf-8") as f:
    json.dump(transcription_dict, f, ensure_ascii=False, indent=2)


def transcribe_audio_elevenlabs(file_path, api_key):
    url = "https://api.elevenlabs.io/v1/speech-to-text"
    headers = {
        "xi-api-key": api_key,
    }
    with open(file_path, "rb") as f:
        files = {"audio": f}
        response = requests.post(url, headers=headers, files=files)
    response.raise_for_status()
    data = response.json()
    # Adapt this to match your expected segment format
    segments = []
    for seg in data.get("segments", []):
        segments.append({
            "start": seg["start"],
            "end": seg["end"],
            "text": seg["text"]
        })
    return segments



