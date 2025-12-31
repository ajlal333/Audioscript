from transformers import pipeline

multilingual_emotion_classifier = "cardiffnlp/twitter-xlm-roberta-base-sentiment"

emotion_classifier = pipeline("text-classification", model=multilingual_emotion_classifier, top_k=None)


def detect_emotion(text, threshold=0.7):
    results = emotion_classifier(text)
    # results is a list of dicts: [{'label': 'joy', 'score': 0.95}, ...]
    # Only annotate if the top emotion is not 'neutral' and is confident
    top = max(results[0], key=lambda x: x['score'])
    if top['label'].lower() == 'neutral' or top['score'] < threshold:
        return None
    return top['label']

def process_transcription(file_path):
    import json
    # Read the JSON file
    with open(file_path, 'r') as f:
        data = json.load(f)

    # Process each segment
    for segment in data.get('segments', []):
        text = segment.get('transcription', {}).get('text', '')
        emotion = detect_emotion(text)
        segment['emotion'] = emotion

    with open(file_path, 'w') as f:
        json.dump(data, f, indent=2)
    print(f"Updated file with emotions: {file_path}")
    
process_transcription("/home/ajlal/codeninja/AI_transcription/transcriptions/italian_audio_2.json")