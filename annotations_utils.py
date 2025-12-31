import re
from transformers import pipeline
from config import Config

# Lazy load emotion classifier to avoid import-time failures
_emotion_classifier = None

def get_emotion_classifier():
    global _emotion_classifier
    if _emotion_classifier is None:
        _emotion_classifier = pipeline("text-classification", model=Config.EMOTION_MODEL, top_k=None)
    return _emotion_classifier


def align_speakers(transcript_segments, speaker_segments):
    final_segments = []
    for segment in transcript_segments:
        t_start = segment['start']
        t_end = segment['end']
        matched_speaker = "Unknown"
        for s in speaker_segments:
            if t_start >= s["start"] and t_end <= s["end"]:
                matched_speaker = s["speaker"]
                break
        final_segments.append({
            "start": t_start,
            "end": t_end,
            "text": segment["text"],
            "speaker": matched_speaker,
            "emotion": detect_emotion(segment["text"]),
            "non_speech": detect_non_speech(segment["text"]),
            "emphasis": detect_emphasis(segment["text"])
        })
    return final_segments


def detect_non_speech(text):
    non_speech_events = re.findall(r"\\(([^)]+)\\)", text)
    return ", ".join(non_speech_events) if non_speech_events else None


def detect_emphasis(text):
    emphasized = re.findall(r"\\b[A-Z]{2,}\\b", text)
    return emphasized if emphasized else None

def detect_emotion(text, threshold=0.7):
    emotion_classifier = get_emotion_classifier()
    results = emotion_classifier(text)
    # results is a list of dicts: [{'label': 'joy', 'score': 0.95}, ...]
    # Only annotate if the top emotion is not 'neutral' and is confident
    top = max(results[0], key=lambda x: x['score'])
    if top['label'].lower() == 'neutral' or top['score'] < threshold:
        return None
    return top['label']