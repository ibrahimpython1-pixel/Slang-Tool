
from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
import json
import re

app = Flask(__name__)
CORS(app)

# Load slang database
def load_slang_data():
    with open('data/slang_database.json', 'r', encoding='utf-8') as f:
        return json.load(f)

# Load trending data
def load_trending_data():
    with open('data/trending.json', 'r', encoding='utf-8') as f:
        return json.load(f)

# Save slang data
def save_slang_data(data):
    with open('data/slang_database.json', 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/search', methods=['POST'])
def search_slang():
    query = request.json.get('query', '').strip().upper()
    slang_data = load_slang_data()
    
    if not query:
        return jsonify({'error': 'Please enter a slang term'}), 400
    
    # Direct match
    if query in slang_data:
        result = slang_data[query]
        result['term'] = query
        return jsonify(result)
    
    # Partial match
    matches = {}
    for term, data in slang_data.items():
        if query in term:
            matches[term] = data
    
    if matches:
        return jsonify({'matches': matches, 'term': query})
    
    return jsonify({'error': 'The entered slang is wrong. Please check and try again.'}), 404

@app.route('/api/explain-sentence', methods=['POST'])
def explain_sentence():
    sentence = request.json.get('sentence', '').strip()
    slang_data = load_slang_data()
    
    if not sentence:
        return jsonify({'error': 'Please enter a sentence'}), 400
    
    # Find slang terms in sentence
    found_slangs = []
    words = sentence.upper().split()
    
    for word in words:
        # Remove punctuation for matching
        clean_word = re.sub(r'[^\w\s]', '', word)
        if clean_word in slang_data:
            found_slangs.append({
                'term': clean_word,
                'meanings': slang_data[clean_word]['meanings']
            })
    
    # Analyze sentence tone
    tone = analyze_sentence_tone(sentence, found_slangs)
    
    # Generate simplified translation
    translation = generate_translation(sentence, found_slangs, slang_data)
    
    return jsonify({
        'original': sentence,
        'slangs_found': found_slangs,
        'tone': tone,
        'translation': translation,
        'context_explanation': generate_context_explanation(sentence, found_slangs)
    })

def analyze_sentence_tone(sentence, found_slangs):
    tones = []
    for slang in found_slangs:
        for meaning in slang['meanings']:
            tones.append(meaning['tone'])
    
    if not tones:
        return {'primary': 'neutral', 'confidence': 'Low'}
    
    # Determine primary tone
    tone_counts = {}
    for tone in tones:
        tone_counts[tone] = tone_counts.get(tone, 0) + 1
    
    primary_tone = max(tone_counts, key=tone_counts.get)
    
    # Check for emojis to help determine tone
    emojis = re.findall(r'[\U0001F600-\U0001F64F\U0001F300-\U0001F5FF\U0001F680-\U0001F6FF\U0001F1E0-\U0001F1FF]', sentence)
    
    crying_emojis = ['😭', '😢', '😿', '🥺']
    laughing_emojis = ['😂', '🤣', '😹', '💀']
    angry_emojis = ['😤', '😡', '🤬', '👿']
    
    if any(emoji in sentence for emoji in crying_emojis):
        primary_tone = 'emotional'
    elif any(emoji in sentence for emoji in laughing_emojis):
        primary_tone = 'humorous'
    elif any(emoji in sentence for emoji in angry_emojis):
        primary_tone = 'aggressive'
    
    return {
        'primary': primary_tone,
        'confidence': 'High' if len(tone_counts) > 1 else 'Medium'
    }

def generate_translation(sentence, found_slangs, slang_data):
    translation = sentence
    for slang in found_slangs:
        if slang['meanings']:
            primary_meaning = slang['meanings'][0]['meaning']
            translation = translation.replace(slang['term'], f"[{primary_meaning}]")
    
    return translation

def generate_context_explanation(sentence, found_slangs):
    if not found_slangs:
        return "No slang terms detected in the sentence."
    
    explanation = ""
    for slang in found_slangs:
        if slang['meanings']:
            meaning = slang['meanings'][0]
            explanation += f"'{slang['term']}' means '{meaning['meaning']}' - {meaning['context']}. "
    
    return explanation.strip()

@app.route('/api/add-slang', methods=['POST'])
def add_slang():
    data = request.json
    term = data.get('term', '').strip().upper()
    
    if not term:
        return jsonify({'error': 'Term is required'}), 400
    
    slang_data = load_slang_data()
    
    new_meaning = {
        'meaning': data.get('meaning', ''),
        'context': data.get('context', ''),
        'tone': data.get('tone', 'neutral'),
        'platforms': data.get('platforms', []),
        'example': data.get('example', ''),
        'from_girl': data.get('from_girl', ''),
        'from_guy': data.get('from_guy', '')
    }
    
    if term in slang_data:
        slang_data[term]['meanings'].append(new_meaning)
    else:
        slang_data[term] = {
            'meanings': [new_meaning]
        }
    
    save_slang_data(slang_data)
    return jsonify({'message': 'Slang added successfully!', 'term': term})

@app.route('/api/trending', methods=['GET'])
def get_trending():
    trending_data = load_trending_data()
    return jsonify(trending_data)

if __name__ == '__main__':
    app.run(debug=True, port=5000)