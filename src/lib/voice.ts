import { getGroqApiKey } from "./groq";

const GROQ_TTS_URL = "https://api.groq.com/openai/v1/audio/speech";
const GROQ_STT_URL = "https://api.groq.com/openai/v1/audio/transcriptions";

let activeAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let isCurrentlySpeaking = false;

export type VoiceStateDetail = {
  speaking: boolean;
  loading: boolean;
  source?: "notch" | "chat";
};

function emitVoiceState(detail: VoiceStateDetail) {
  isCurrentlySpeaking = detail.speaking;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("daily-circuit:voice-state", { detail }));
  }
}

export function getIsSpeaking(): boolean {
  return isCurrentlySpeaking;
}

export function stopSpeaking() {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.src = "";
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  emitVoiceState({ speaking: false, loading: false });
}

function sanitizeForSpeech(text: string): string {
  return text
    .replace(/[*_`#>]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function speakWithBrowserFallback(
  cleanText: string,
  source: "notch" | "chat"
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      emitVoiceState({ speaking: false, loading: false, source });
      resolve();
      return;
    }

    const synth = window.speechSynthesis;
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(cleanText);
    const voices = synth.getVoices();
    const preferred =
      voices.find((v) => /natural|neural|aria|andrew|guy|jenny/i.test(v.name) && v.lang.startsWith("en")) ||
      voices.find((v) => /google us english|samantha|daniel/i.test(v.name)) ||
      voices.find((v) => v.lang.startsWith("en"));

    if (preferred) utter.voice = preferred;
    utter.rate = 1.02;
    utter.pitch = 1.0;

    utter.onstart = () => emitVoiceState({ speaking: true, loading: false, source });
    utter.onend = () => {
      emitVoiceState({ speaking: false, loading: false, source });
      resolve();
    };
    utter.onerror = () => {
      emitVoiceState({ speaking: false, loading: false, source });
      resolve();
    };

    emitVoiceState({ speaking: true, loading: false, source });
    synth.speak(utter);
  });
}

/**
 * Speaks text using Groq Orpheus TTS (`canopylabs/orpheus-v1-english`) for
 * natural ChatGPT-like human voice, with seamless neural browser fallback.
 */
export async function speakText(
  text: string,
  source: "notch" | "chat" = "chat"
): Promise<void> {
  const cleanText = sanitizeForSpeech(text);
  if (!cleanText) return;

  stopSpeaking();
  emitVoiceState({ speaking: false, loading: true, source });

  const apiKey = getGroqApiKey();

  try {
    // Orpheus works best on crisp chunks (truncate cleanly at sentence boundary if very long)
    const spokenInput = cleanText.length > 650 ? cleanText.slice(0, 640) : cleanText;
    const res = await fetch(GROQ_TTS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "canopylabs/orpheus-v1-english",
        input: spokenInput,
        voice: "troy",
        response_format: "wav",
      }),
    });

    if (!res.ok) {
      throw new Error(`Groq TTS ${res.status}`);
    }

    const blob = await res.blob();
    if (blob.size < 1000) {
      throw new Error("Empty audio blob");
    }

    const url = URL.createObjectURL(blob);
    activeObjectUrl = url;
    const audio = new Audio(url);
    activeAudio = audio;

    await new Promise<void>((resolve, reject) => {
      audio.onplay = () => emitVoiceState({ speaking: true, loading: false, source });
      audio.onended = () => {
        stopSpeaking();
        resolve();
      };
      audio.onerror = () => {
        stopSpeaking();
        reject(new Error("Audio playback error"));
      };
      audio.play().catch(reject);
    });
    return;
  } catch (err) {
    console.warn("Groq Orpheus TTS fallback to browser neural voice:", err);
    await speakWithBrowserFallback(cleanText, source);
  }
}

/**
 * Transcribes recorded microphone audio using Groq Whisper Large v3 Turbo.
 */
export async function transcribeAudioWithGroq(audioBlob: Blob): Promise<string> {
  const apiKey = getGroqApiKey();
  const formData = new FormData();
  formData.append("file", audioBlob, "voice.webm");
  formData.append("model", "whisper-large-v3-turbo");
  formData.append("response_format", "json");

  const res = await fetch(GROQ_STT_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: formData,
  });

  if (!res.ok) {
    throw new Error(`Groq Whisper STT failed (${res.status})`);
  }

  const data = await res.json();
  return (data.text || "").trim();
}
