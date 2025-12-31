import json
import pandas as pd

# Load your JSON file
with open("/home/ajlal/codeninja/AI_transcription/transcriptions/german_audio_2.json", "r") as f:
    data = json.load(f)

segments = data["segments"]
file_name = "german_audio_2.mp3"  

rows = []
for seg in segments:
    rows.append({
        "File Name": file_name,
        "Segment": seg.get("segment_id"),
        "Speaker ID": seg.get("speaker"),
        "Language": data.get("metadata", {}).get("language", "de"),
        "Accent": data.get("metadata", {}).get("accent", ""),
        "Gender": seg.get("gender", ""),  # If available, else leave blank
        "Age": seg.get("age", ""),        # If available, else leave blank
        "Start Time": seg.get("start_time"),
        "End Time": seg.get("end_time"),
        "Duration (Sec)": seg.get("duration"),
        "Text": seg.get("transcription", {}).get("text", ""),
        "Emotions": seg.get("emotion", ""),
        "Emphasis": seg.get("emphasis", ""),
        "Non-speech events": seg.get("non_speech", "")
    })

df = pd.DataFrame(rows)

df.to_excel("german_audio_2.xlsx", index=False)

df.to_csv("german_audio_2.csv", index=False, encoding="utf-8")