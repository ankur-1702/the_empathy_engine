export type EmotionCategory =
  | "happy"
  | "sad"
  | "angry"
  | "fearful"
  | "surprised"
  | "neutral"
  | "inquisitive"
  | "concerned";

export interface EmotionResult {
  emotion: EmotionCategory;
  confidence: number;
  intensity: number;
  scores: Record<EmotionCategory, number>;
}

const EMOTION_LEXICON: Record<EmotionCategory, string[]> = {
  happy: [
    "happy", "joy", "love", "wonderful", "amazing", "great", "fantastic",
    "excellent", "beautiful", "awesome", "brilliant", "delighted", "thrilled",
    "ecstatic", "cheerful", "pleased", "grateful", "thankful", "blessed",
    "excited", "glad", "celebrate", "celebration", "perfect", "best",
    "incredible", "magnificent", "superb", "outstanding", "marvelous",
    "good", "nice", "kind", "warm", "smile", "laugh", "fun", "enjoy",
    "paradise", "bliss", "elated", "euphoric", "jubilant", "radiant",
    "congratulations", "hooray", "yay", "wow", "haha", "lol"
  ],
  sad: [
    "sad", "sorry", "unfortunate", "depressed", "grief", "loss", "miss",
    "lonely", "alone", "heartbroken", "disappointed", "upset", "cry",
    "tears", "pain", "suffer", "miserable", "tragic", "sorrow", "mourn",
    "hopeless", "despair", "melancholy", "gloomy", "bleak", "regret",
    "remorse", "broken", "hurt", "ache", "woe", "pity", "shame",
    "unhappy", "dismal", "dreary", "somber", "forlorn", "desolate",
    "devastated", "crushed", "shattered"
  ],
  angry: [
    "angry", "furious", "rage", "hate", "terrible", "horrible", "awful",
    "disgusting", "outrageous", "unacceptable", "ridiculous", "stupid",
    "idiot", "worst", "annoyed", "irritated", "frustrated", "mad",
    "infuriated", "livid", "enraged", "hostile", "aggressive", "violent",
    "destroy", "kill", "damn", "hell", "revenge", "resent", "bitter",
    "contempt", "loathe", "despise", "abhor", "detest", "scorn",
    "outraged", "appalling", "inexcusable"
  ],
  fearful: [
    "afraid", "fear", "scared", "terrified", "anxious", "worried",
    "nervous", "panic", "dread", "horror", "frightened", "alarmed",
    "threatened", "danger", "risk", "unsafe", "vulnerable", "helpless",
    "paranoid", "phobia", "trembling", "shaking", "nightmare", "terror",
    "petrified", "startled", "uneasy", "apprehensive", "tense",
    "distressed", "overwhelmed", "insecure", "doubt", "uncertain"
  ],
  surprised: [
    "surprised", "shocked", "astonished", "amazed", "stunned",
    "unexpected", "unbelievable", "incredible", "remarkable",
    "extraordinary", "sudden", "miracle", "impossible", "never",
    "omg", "whoa", "gasp", "jaw-dropping", "mind-blowing",
    "bewildered", "flabbergasted", "dumbfounded", "awestruck",
    "speechless", "astounded", "staggering", "phenomenal"
  ],
  inquisitive: [
    "why", "how", "what", "when", "where", "who", "wonder", "curious",
    "question", "ask", "inquire", "explore", "investigate", "research",
    "understand", "explain", "reason", "cause", "purpose", "meaning",
    "perhaps", "maybe", "possibly", "consider", "think", "ponder",
    "reflect", "contemplate", "analyze", "examine"
  ],
  concerned: [
    "concern", "worried", "careful", "caution", "warning", "attention",
    "issue", "problem", "trouble", "difficulty", "challenge", "obstacle",
    "serious", "important", "urgent", "critical", "significant",
    "thoughtful", "considerate", "mindful", "aware", "notice",
    "sensitive", "empathy", "sympathy", "compassion", "care"
  ],
  neutral: []
};

const INTENSIFIERS = [
  "very", "extremely", "incredibly", "absolutely", "totally",
  "completely", "utterly", "really", "so", "quite", "highly",
  "remarkably", "exceptionally", "terribly", "enormously",
  "immensely", "profoundly", "deeply", "intensely", "overwhelmingly"
];

const NEGATORS = [
  "not", "no", "never", "neither", "nobody", "nothing", "nowhere",
  "nor", "cannot", "can't", "won't", "wouldn't", "shouldn't",
  "couldn't", "doesn't", "don't", "didn't", "isn't", "aren't",
  "wasn't", "weren't", "hardly", "barely", "scarcely"
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s'-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

function hasExclamation(text: string): boolean {
  return (text.match(/!/g) || []).length > 0;
}

function hasQuestionMark(text: string): boolean {
  return text.includes("?");
}

function hasAllCaps(text: string): boolean {
  const words = text.split(/\s+/).filter((w) => w.length > 2);
  const capsWords = words.filter((w) => w === w.toUpperCase() && /[A-Z]/.test(w));
  return capsWords.length >= 2 || (capsWords.length === 1 && words.length <= 3);
}

export function analyzeEmotion(text: string): EmotionResult {
  const words = tokenize(text);
  const scores: Record<EmotionCategory, number> = {
    happy: 0,
    sad: 0,
    angry: 0,
    fearful: 0,
    surprised: 0,
    inquisitive: 0,
    concerned: 0,
    neutral: 0.1
  };

  let intensifierCount = 0;
  let negatorActive = false;

  for (let i = 0; i < words.length; i++) {
    const word = words[i];

    if (NEGATORS.includes(word)) {
      negatorActive = true;
      continue;
    }

    if (INTENSIFIERS.includes(word)) {
      intensifierCount++;
      continue;
    }

    const intensityMultiplier = 1 + intensifierCount * 0.5;

    for (const [emotion, lexicon] of Object.entries(EMOTION_LEXICON)) {
      if (emotion === "neutral") continue;

      if (lexicon.includes(word)) {
        const cat = emotion as EmotionCategory;
        if (negatorActive) {
          scores[cat] -= 0.5 * intensityMultiplier;
          if (cat === "happy") scores.sad += 0.3 * intensityMultiplier;
          else if (cat === "sad") scores.happy += 0.3 * intensityMultiplier;
        } else {
          scores[cat] += 1.0 * intensityMultiplier;
        }
      }
    }

    negatorActive = false;
    intensifierCount = 0;
  }

  if (hasExclamation(text)) {
    const exclamationCount = (text.match(/!/g) || []).length;
    const boost = Math.min(exclamationCount * 0.3, 1.5);
    if (scores.happy > scores.angry) scores.happy += boost;
    else if (scores.angry > scores.happy) scores.angry += boost;
    else scores.surprised += boost;
  }

  if (hasQuestionMark(text)) {
    scores.inquisitive += 0.5;
  }

  if (hasAllCaps(text)) {
    const topEmotion = Object.entries(scores)
      .filter(([k]) => k !== "neutral")
      .sort((a, b) => b[1] - a[1])[0];
    if (topEmotion) {
      scores[topEmotion[0] as EmotionCategory] *= 1.5;
    }
  }

  const maxScore = Math.max(...Object.values(scores));
  const topEmotion = (Object.entries(scores)
    .sort((a, b) => b[1] - a[1])[0][0]) as EmotionCategory;

  const totalScore = Object.values(scores).reduce((a, b) => a + Math.max(0, b), 0);
  const confidence = totalScore > 0 ? Math.max(0, scores[topEmotion]) / totalScore : 0;

  const rawIntensity = maxScore / Math.max(words.length * 0.3, 1);
  const intensity = Math.min(Math.max(rawIntensity, 0.1), 1.0);

  return {
    emotion: topEmotion,
    confidence: Math.round(confidence * 100) / 100,
    intensity: Math.round(intensity * 100) / 100,
    scores
  };
}
