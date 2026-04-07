# The Empathy Engine

**Giving AI a Human Voice** - An AI-powered service that dynamically modulates the vocal characteristics of synthesized speech based on the detected emotion of the source text.

Link: https://the-empathy-engine-iota.vercel.app/

## Overview

The Empathy Engine bridges the gap between text-based sentiment and expressive, human-like audio output. It analyzes input text to detect emotions and then generates speech with dynamically adjusted vocal parameters (rate, pitch, volume) that match the detected emotional tone.

## Features

### Core Functional Requirements (All Satisfied)

1. **Text Input**: Accepts any string of text via a web-based text area
2. **Emotion Detection**: Classifies text into **8 distinct emotional categories**:
   - Happy, Sad, Angry, Fearful, Surprised, Inquisitive, Concerned, Neutral
3. **Vocal Parameter Modulation**: Programmatically alters **3 vocal parameters**:
   - **Rate**: Speed of speech (0.3x - 2.0x)
   - **Pitch**: Tonal height (0.1 - 2.0)
   - **Volume**: Amplitude (0.1 - 1.0)
4. **Emotion-to-Voice Mapping**: Clear, demonstrable logic mapping each emotion to specific vocal parameter configurations
5. **Audio Output**: Generates playable audio via the Web Speech Synthesis API

### Bonus Features Implemented

- **Granular Emotions**: 8 emotion categories including nuanced states (inquisitive, concerned)
- **Intensity Scaling**: Emotion intensity affects the degree of vocal modulation
- **Web Interface**: Full web UI with text input, emotion visualization, and audio controls
- **Voice Selection**: Choose from available system voices
- **Real-time Visualization**: Waveform visualizer during speech playback
- **Emotion Score Breakdown**: Visual chart showing scores across all emotion categories
- **Sample Texts**: Pre-loaded examples for quick testing

## Technical Stack

- **Frontend**: React 19 + TypeScript + Vite
- **Styling**: Tailwind CSS 4
- **Emotion Analysis**: Custom lexicon-based sentiment analyzer with intensity detection
- **Text-to-Speech**: Web Speech Synthesis API (browser-native)
- **Icons**: Lucide React

## Setup & Installation

### Prerequisites

- Node.js 18+ installed
- npm or pnpm package manager

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Open in browser
# Navigate to http://localhost:3000
```

### Production Build

```bash
npm run build
npm run preview
```

## Architecture

### Emotion Detection (`src/lib/emotionAnalyzer.ts`)

The emotion analyzer uses a **lexicon-based approach** with several enhancement features:

1. **Word Matching**: Each word in the input is checked against curated emotion lexicons containing 30-50 keywords per emotion category
2. **Intensifier Detection**: Words like "very", "extremely", "incredibly" boost the score of the following emotion word by 50%
3. **Negation Handling**: Negators like "not", "never", "can't" invert the emotion (e.g., "not happy" reduces happy score and boosts sad)
4. **Punctuation Analysis**:
   - Exclamation marks boost the dominant emotion
   - Question marks boost the "inquisitive" score
   - ALL CAPS text amplifies the strongest detected emotion by 50%
5. **Intensity Calculation**: Based on the ratio of emotion-bearing words to total words, scaled between 0.1 and 1.0

### Emotion-to-Voice Mapping (`src/lib/voiceModulator.ts`)

Each emotion maps to base vocal parameters that are then scaled by intensity:

| Emotion | Rate | Pitch | Volume | Rationale |
|---------|------|-------|--------|-----------|
| Happy | 1.15 | 1.30 | 0.90 | Upbeat, energetic, higher pitch |
| Sad | 0.75 | 0.70 | 0.60 | Slow, subdued, lower pitch |
| Angry | 1.10 | 0.85 | 1.00 | Forceful, intense, loud |
| Fearful | 1.30 | 1.40 | 0.70 | Quick, trembling, high pitch |
| Surprised | 1.20 | 1.50 | 0.95 | Sudden burst, very high pitch |
| Inquisitive | 0.95 | 1.15 | 0.75 | Thoughtful pace, rising tone |
| Concerned | 0.85 | 0.95 | 0.70 | Careful, measured, gentle |
| Neutral | 1.00 | 1.00 | 0.80 | Balanced, even-toned |

**Intensity Scaling Formula**:
```
scaleFactor = 0.5 + (intensity * 0.5)
finalParam = baseParam + (deviation * scaleFactor)
```

This means low-intensity emotions produce subtle parameter changes, while high-intensity emotions produce dramatic vocal shifts.

### Speech Engine (`src/lib/speechEngine.ts`)

Wraps the browser's `SpeechSynthesis` API with:
- Voice selection
- Play/Pause/Resume/Stop controls
- Event callbacks for UI state management

## Design Choices

### Why Lexicon-Based Analysis?

- **Transparency**: The emotion detection logic is fully interpretable and auditable
- **No API Keys Required**: Runs entirely in the browser with zero external dependencies
- **Speed**: Instant analysis without network latency
- **Extensibility**: Easy to add new emotion categories or keywords

### Why Web Speech API?

- **Built-in**: Available in all modern browsers without additional setup
- **Real-time Parameter Control**: Rate, pitch, and volume can be set per utterance
- **Multiple Voices**: Access to system-installed TTS voices
- **No Server Required**: Runs entirely client-side

### Intensity Scaling Logic

The intensity of detected emotion directly scales how dramatically the vocal parameters deviate from neutral:

- **"This is good"** -> Happy (low intensity) -> Slight pitch increase, slightly faster
- **"This is the BEST NEWS EVER!!!"** -> Happy (high intensity) -> Significant pitch boost, much faster, louder

## Project Structure

```
empathy-engine/
├── src/
│   ├── lib/
│   │   ├── emotionAnalyzer.ts   # Lexicon-based emotion detection
│   │   ├── voiceModulator.ts    # Emotion-to-voice parameter mapping
│   │   └── speechEngine.ts      # Web Speech API wrapper
│   ├── pages/
│   │   └── home.tsx             # Main application page
│   ├── App.tsx                  # Application router
│   ├── main.tsx                 # Entry point
│   └── index.css                # Global styles
├── index.html                   # HTML template
├── package.json                 # Dependencies
├── tsconfig.json                # TypeScript config
├── vite.config.ts               # Vite build config
└── README.md                    # This file
```

## Browser Compatibility

- Chrome/Edge: Full support (best TTS voice selection)
- Firefox: Full support
- Safari: Full support
- Mobile browsers: Partial support (TTS may have limitations)

## License

MIT
