import { useState, useEffect, useCallback, useRef } from "react";
import { analyzeEmotion, type EmotionResult, type EmotionCategory } from "@/lib/emotionAnalyzer";
import { calculateVocalParameters, getVoiceMapping, type VocalParameters } from "@/lib/voiceModulator";
import { speak, stop, pause, resume, isSpeaking, getAvailableVoices } from "@/lib/speechEngine";
import { Play, Pause, Square, Download } from "lucide-react";

const EMOTION_COLORS: Record<EmotionCategory, string> = {
  happy: "#F59E0B",
  sad: "#6366F1",
  angry: "#EF4444",
  fearful: "#8B5CF6",
  surprised: "#EC4899",
  inquisitive: "#06B6D4",
  concerned: "#F97316",
  neutral: "#6B7280"
};

const SAMPLE_ITEMS: { label: string; emoji: string; text: string; emotion: EmotionCategory }[] = [
  {
    label: "Joyful",
    emoji: "😄",
    emotion: "happy",
    text: "This is the most wonderful day! I just got the news and I'm absolutely over the moon with happiness!"
  },
  {
    label: "Excited",
    emoji: "🤩",
    emotion: "surprised",
    text: "Oh my goodness, I can't believe it! This is incredible news — I never expected this to happen so fast!"
  },
  {
    label: "Angry",
    emoji: "😠",
    emotion: "angry",
    text: "This is completely unacceptable! How dare they do this again? This is absolutely infuriating and I'm furious!"
  },
  {
    label: "Frustrated",
    emoji: "😤",
    emotion: "angry",
    text: "Ugh, this is so annoying. Nothing is working again. I've tried everything and it's still broken. This is such an irritating problem."
  },
  {
    label: "Sad",
    emoji: "😢",
    emotion: "sad",
    text: "I'm so sorry to hear about your loss. It must be incredibly painful and I deeply feel your grief."
  },
  {
    label: "Inquisitive",
    emoji: "🤔",
    emotion: "inquisitive",
    text: "Why does the universe expand faster than light? How did consciousness emerge from mere matter and biology?"
  },
  {
    label: "Fearful",
    emoji: "😨",
    emotion: "fearful",
    text: "I'm really scared and nervous about what might happen. This is terrifying and I don't know what to do."
  },
  {
    label: "Neutral",
    emoji: "😐",
    emotion: "neutral",
    text: "The meeting is scheduled for 3 PM tomorrow in the main conference room on the fourth floor."
  }
];

type RecentEntry = {
  text: string;
  emotion: EmotionCategory;
  timestamp: Date;
};

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ago`;
}

function generateSSML(text: string, params: VocalParameters): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<speak version="1.1" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">
  <prosody rate="${params.rate.toFixed(2)}" pitch="${params.pitch > 1 ? '+' : ''}${((params.pitch - 1) * 100).toFixed(0)}%" volume="${Math.round(params.volume * 100)}%">
    ${text}
  </prosody>
</speak>`;
}

export default function Home() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<EmotionResult | null>(null);
  const [vocalParams, setVocalParams] = useState<VocalParameters | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>("");
  const [recent, setRecent] = useState<RecentEntry[]>([]);
  const [, setTick] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const MAX_CHARS = 2000;

  useEffect(() => {
    const loadVoices = () => {
      const v = getAvailableVoices();
      if (v.length > 0) {
        setVoices(v);
        const english = v.find((voice) => voice.lang.startsWith("en-US")) ||
          v.find((voice) => voice.lang.startsWith("en")) || v[0];
        setSelectedVoice(english.name);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => { window.speechSynthesis.onvoiceschanged = null; };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  const runAnalysis = useCallback((inputText: string) => {
    if (!inputText.trim()) return;
    const emotionResult = analyzeEmotion(inputText);
    setResult(emotionResult);
    const params = calculateVocalParameters(emotionResult.emotion, emotionResult.intensity);
    setVocalParams(params);
    setRecent((prev) => [
      { text: inputText.trim(), emotion: emotionResult.emotion, timestamp: new Date() },
      ...prev.slice(0, 9)
    ]);
  }, []);

  const handleTextChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    if (val.length <= MAX_CHARS) {
      setText(val);
      if (val.trim()) runAnalysis(val);
      else { setResult(null); setVocalParams(null); }
    }
  }, [runAnalysis]);

  const handleSpeak = useCallback(() => {
    if (!text.trim() || !vocalParams) return;
    const voice = voices.find((v) => v.name === selectedVoice) || null;
    speak(text, vocalParams, voice,
      () => { setSpeaking(true); setPaused(false); },
      () => { setSpeaking(false); setPaused(false); },
      undefined,
      () => { setSpeaking(false); setPaused(false); }
    );
  }, [text, vocalParams, voices, selectedVoice]);

  const handleStop = useCallback(() => {
    stop();
    setSpeaking(false);
    setPaused(false);
  }, []);

  const handlePauseResume = useCallback(() => {
    if (paused) { resume(); setPaused(false); }
    else { pause(); setPaused(true); }
  }, [paused]);

  const handleExportSSML = useCallback(() => {
    if (!vocalParams || !text.trim()) return;
    const ssml = generateSSML(text, vocalParams);
    const blob = new Blob([ssml], { type: "text/xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "empathy-engine-output.ssml";
    a.click();
    URL.revokeObjectURL(url);
  }, [text, vocalParams]);

  const handleSample = useCallback((sample: typeof SAMPLE_ITEMS[0]) => {
    const val = sample.text;
    setText(val);
    runAnalysis(val);
    textareaRef.current?.focus();
  }, [runAnalysis]);

  const handleRecent = useCallback((entry: RecentEntry) => {
    setText(entry.text);
    runAnalysis(entry.text);
    textareaRef.current?.focus();
  }, [runAnalysis]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (speaking && !isSpeaking()) { setSpeaking(false); setPaused(false); }
    }, 200);
    return () => clearInterval(interval);
  }, [speaking]);

  const rateChange = vocalParams ? Math.round((vocalParams.rate - 1) * 100) : 0;
  const pitchChange = vocalParams ? Math.round((vocalParams.pitch - 1) * 100) : 0;
  const volumeChange = vocalParams ? Math.round((vocalParams.volume - 0.8) * 100) : 0;

  const intensityLabel = result
    ? result.intensity >= 0.7 ? "high intensity"
      : result.intensity >= 0.4 ? "medium intensity"
      : "low intensity"
    : "";

  const emotionDescription = result
    ? getVoiceMapping(result.emotion).description
    : "";

  const emotionColor = result ? EMOTION_COLORS[result.emotion] : "#6B7280";

  const emotionSentence = result
    ? `Text reflects ${result.emotion === "inquisitive" ? "curiosity and inquiry" :
        result.emotion === "concerned" ? "concern and care" :
        result.emotion === "happy" ? "positivity and joy" :
        result.emotion === "sad" ? "sadness and grief" :
        result.emotion === "angry" ? "annoyance and difficulty" :
        result.emotion === "fearful" ? "fear and anxiety" :
        result.emotion === "surprised" ? "surprise and astonishment" :
        "a calm, neutral tone"}`
    : "";

  return (
    <div className="min-h-screen bg-[#1a1a1a] text-white" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <div className="max-w-5xl mx-auto px-6 pt-10 pb-16">

        <div className="text-center mb-10">
          <h1 style={{
            fontSize: "2.8rem",
            fontWeight: 800,
            color: "#ffffff",
            marginBottom: "0.5rem",
            letterSpacing: "-0.02em"
          }}>
            The Empathy Engine
          </h1>
          <p style={{ color: "#9ca3af", fontSize: "0.95rem", maxWidth: "480px", margin: "0 auto", lineHeight: 1.6 }}>
            Paste any text. It reads the emotion, then speaks it back with rate, pitch, and volume tuned to match.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: "20px", alignItems: "start" }}>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{
              background: "#242424",
              border: "1px solid #333",
              borderRadius: "10px",
              overflow: "hidden"
            }}>
              <textarea
                ref={textareaRef}
                value={text}
                onChange={handleTextChange}
                placeholder="Paste or type any text here..."
                style={{
                  width: "100%",
                  height: "160px",
                  background: "transparent",
                  border: "none",
                  outline: "none",
                  resize: "none",
                  padding: "16px",
                  color: "#e5e7eb",
                  fontSize: "0.95rem",
                  lineHeight: 1.6,
                  boxSizing: "border-box"
                }}
              />
              <div style={{
                display: "flex",
                justifyContent: "flex-end",
                padding: "8px 16px",
                borderTop: "1px solid #2e2e2e",
                color: "#6b7280",
                fontSize: "0.8rem"
              }}>
                {text.length}/{MAX_CHARS}
              </div>
            </div>

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              {!speaking ? (
                <button
                  onClick={handleSpeak}
                  disabled={!text.trim()}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "10px 22px",
                    background: text.trim() ? "#f59e0b" : "#3a3a3a",
                    color: text.trim() ? "#000" : "#6b7280",
                    border: text.trim() ? "2px solid #f59e0b" : "2px solid #444",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "0.9rem",
                    cursor: text.trim() ? "pointer" : "not-allowed",
                    transition: "all 0.15s"
                  }}
                >
                  <Play size={15} fill={text.trim() ? "#000" : "#6b7280"} />
                  Speak
                </button>
              ) : (
                <>
                  <button
                    onClick={handlePauseResume}
                    style={{
                      display: "flex", alignItems: "center", gap: "8px",
                      padding: "10px 18px",
                      background: "#f59e0b", color: "#000",
                      border: "2px solid #f59e0b",
                      borderRadius: "8px", fontWeight: 700, fontSize: "0.9rem", cursor: "pointer"
                    }}
                  >
                    {paused ? <Play size={15} fill="#000" /> : <Pause size={15} />}
                    {paused ? "Resume" : "Pause"}
                  </button>
                  <button
                    onClick={handleStop}
                    style={{
                      display: "flex", alignItems: "center", gap: "8px",
                      padding: "10px 18px",
                      background: "transparent", color: "#e5e7eb",
                      border: "1px solid #444",
                      borderRadius: "8px", fontWeight: 600, fontSize: "0.9rem", cursor: "pointer"
                    }}
                  >
                    <Square size={14} />
                    Stop
                  </button>
                </>
              )}

              <button
                onClick={handleExportSSML}
                disabled={!vocalParams || !text.trim()}
                style={{
                  display: "flex", alignItems: "center", gap: "8px",
                  padding: "10px 18px",
                  background: "transparent",
                  color: vocalParams && text.trim() ? "#e5e7eb" : "#6b7280",
                  border: "1px solid #444",
                  borderRadius: "8px", fontWeight: 500, fontSize: "0.9rem",
                  cursor: vocalParams && text.trim() ? "pointer" : "not-allowed"
                }}
              >
                <Download size={14} />
                Export SSML
              </button>

              {voices.length > 0 && (
                <select
                  value={selectedVoice}
                  onChange={(e) => setSelectedVoice(e.target.value)}
                  style={{
                    marginLeft: "auto",
                    padding: "8px 10px",
                    background: "#2a2a2a",
                    color: "#9ca3af",
                    border: "1px solid #3a3a3a",
                    borderRadius: "8px",
                    fontSize: "0.8rem",
                    outline: "none",
                    maxWidth: "180px"
                  }}
                >
                  {voices.map((v) => (
                    <option key={v.name} value={v.name}>{v.name}</option>
                  ))}
                </select>
              )}
            </div>

            {result && (
              <div style={{
                background: "#242424",
                border: "1px solid #333",
                borderRadius: "10px",
                overflow: "hidden"
              }}>
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: "14px 18px",
                  borderBottom: "1px solid #2e2e2e"
                }}>
                  <span style={{
                    width: "12px", height: "12px",
                    borderRadius: "50%",
                    background: emotionColor,
                    flexShrink: 0,
                    boxShadow: `0 0 8px ${emotionColor}88`
                  }} />
                  <span style={{ fontWeight: 700, fontSize: "1rem", color: "#fff", textTransform: "capitalize" }}>
                    {result.emotion}
                  </span>
                  <span style={{ color: "#9ca3af", fontSize: "0.85rem" }}>{emotionSentence}</span>
                  <div style={{ marginLeft: "auto", display: "flex", gap: "16px", alignItems: "center" }}>
                    <span style={{ color: "#9ca3af", fontSize: "0.82rem" }}>
                      {Math.round(result.confidence * 100)}% confidence
                    </span>
                    <span style={{ color: "#6b7280", fontSize: "0.82rem" }}>|</span>
                    <span style={{ color: "#9ca3af", fontSize: "0.82rem" }}>{intensityLabel}</span>
                  </div>
                </div>

                {vocalParams && (
                  <div style={{ padding: "16px 18px" }}>
                    <div style={{ color: "#6b7280", fontSize: "0.7rem", letterSpacing: "0.1em", fontWeight: 600, marginBottom: "14px" }}>
                      VOCAL PARAMETERS
                    </div>

                    {[
                      { name: "Rate", sub: "speech speed", value: `${vocalParams.rate.toFixed(2)}x`, change: rateChange },
                      { name: "Pitch", sub: "tonal height", value: `${vocalParams.pitch.toFixed(2)}x`, change: pitchChange },
                      { name: "Volume", sub: "amplitude", value: vocalParams.volume.toFixed(2), change: volumeChange }
                    ].map((param) => (
                      <div key={param.name} style={{
                        display: "flex",
                        alignItems: "center",
                        padding: "10px 0",
                        borderBottom: "1px solid #2a2a2a"
                      }}>
                        <div style={{ display: "flex", alignItems: "baseline", gap: "8px", width: "130px" }}>
                          <span style={{ fontWeight: 600, color: "#e5e7eb", fontSize: "0.9rem" }}>{param.name}</span>
                          <span style={{ color: "#6b7280", fontSize: "0.75rem" }}>{param.sub}</span>
                        </div>
                        <div style={{ flex: 1 }} />
                        <span style={{ fontWeight: 700, fontSize: "1rem", fontFamily: "monospace", color: "#e5e7eb", marginRight: "14px" }}>
                          {param.value}
                        </span>
                        <span style={{
                          fontSize: "0.82rem",
                          fontWeight: 600,
                          color: param.change > 0 ? "#34d399" : param.change < 0 ? "#f87171" : "#6b7280",
                          width: "42px",
                          textAlign: "right"
                        }}>
                          {param.change > 0 ? "+" : ""}{param.change}%
                        </span>
                      </div>
                    ))}

                    <div style={{ marginTop: "12px", color: "#6b7280", fontSize: "0.8rem", fontStyle: "italic" }}>
                      {emotionDescription}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{
              background: "#242424",
              border: "1px solid #333",
              borderRadius: "10px",
              padding: "16px"
            }}>
              <div style={{ color: "#6b7280", fontSize: "0.7rem", letterSpacing: "0.1em", fontWeight: 600, marginBottom: "12px" }}>
                SAMPLE TEXTS
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                {SAMPLE_ITEMS.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => handleSample(item)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "9px 8px",
                      background: "transparent",
                      border: "none",
                      borderRadius: "6px",
                      cursor: "pointer",
                      textAlign: "left",
                      transition: "background 0.12s",
                      width: "100%"
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "#2e2e2e"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
                  >
                    <span style={{
                      width: "8px", height: "8px",
                      borderRadius: "50%",
                      background: EMOTION_COLORS[item.emotion],
                      flexShrink: 0
                    }} />
                    <span style={{ fontSize: "0.9rem", color: "#d1d5db" }}>{item.emoji} {item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {recent.length > 0 && (
              <div style={{
                background: "#242424",
                border: "1px solid #333",
                borderRadius: "10px",
                padding: "16px"
              }}>
                <div style={{ color: "#6b7280", fontSize: "0.7rem", letterSpacing: "0.1em", fontWeight: 600, marginBottom: "12px" }}>
                  RECENT
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  {recent.map((entry, i) => (
                    <button
                      key={i}
                      onClick={() => handleRecent(entry)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        padding: "9px 8px",
                        background: "transparent",
                        border: "none",
                        borderRadius: "6px",
                        cursor: "pointer",
                        textAlign: "left",
                        transition: "background 0.12s",
                        width: "100%"
                      }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "#2e2e2e"; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
                    >
                      <span style={{
                        width: "8px", height: "8px",
                        borderRadius: "50%",
                        background: EMOTION_COLORS[entry.emotion],
                        flexShrink: 0
                      }} />
                      <span style={{ flex: 1, fontSize: "0.82rem", color: "#9ca3af", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {entry.text.slice(0, 30)}{entry.text.length > 30 ? "..." : ""}
                      </span>
                      <span style={{ fontSize: "0.72rem", color: "#4b5563", flexShrink: 0 }}>
                        {timeAgo(entry.timestamp)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
