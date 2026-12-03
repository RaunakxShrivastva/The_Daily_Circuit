import { getGroqApiKey } from "./groq";

const GROQ_TTS_URL = "https://api.groq.com/openai/v1/audio/speech";
const GROQ_STT_URL = "https://api.groq.com/openai/v1/audio/transcriptions";

let sharedAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let isCurrentlySpeaking = false;

export type VoiceStateDetail = {
  speaking: boolean;
  loading: boolean;
  source?: "notch" | "chat" | "companion";
};

function emitVoiceState(detail: VoiceStateDetail) {
  isCurrentlySpeaking = detail.speaking;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("daily-circuit:voice-state", { detail }));
  }
}

function getSharedAudio(): HTMLAudioElement {
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = "auto";
  }
  return sharedAudio;
}

/**
 * Call synchronously inside any user click/submit handler so async AI fetch +
 * audio.play() is never blocked by browser autoplay policies.
 */
export function unlockVoiceAudio() {
  if (typeof window === "undefined") return;
  try {
    const audio = getSharedAudio();
    // Silent 1-frame WAV data URI to unlock HTMLAudioElement in Safari/Chrome
    audio.src =
      "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
    audio.play().catch(() => {});
  } catch {
    // ignore
  }
}

export function getIsSpeaking(): boolean {
  return isCurrentlySpeaking;
}

export function stopSpeaking() {
  if (sharedAudio) {
    try {
      sharedAudio.pause();
      sharedAudio.removeAttribute("src");
      sharedAudio.load();
    } catch {
      // ignore
    }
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

function getPreferredNeuralVoice(): SpeechSynthesisVoice | undefined {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => /natural|neural|online/i.test(v.name) && v.lang.startsWith("en")) ||
    voices.find((v) => /aria|andrew|guy|jenny|ava|brian|emma|google us english/i.test(v.name)) ||
    voices.find((v) => /samantha|daniel|karen/i.test(v.name)) ||
    voices.find((v) => v.lang.startsWith("en"))
  );
}

function speakWithBrowserFallback(
  cleanText: string,
  source: "notch" | "chat" | "companion"
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      emitVoiceState({ speaking: false, loading: false, source });
      resolve();
      return;
    }

    const synth = window.speechSynthesis;
    synth.cancel();

    const startSpeak = () => {
      const utter = new SpeechSynthesisUtterance(cleanText);
      const preferred = getPreferredNeuralVoice();
      if (preferred) utter.voice = preferred;
      utter.rate = 1.0;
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
    };

    if (synth.getVoices().length === 0) {
      let fired = false;
      const onVoices = () => {
        if (fired) return;
        fired = true;
        synth.removeEventListener("voiceschanged", onVoices);
        startSpeak();
      };
      synth.addEventListener("voiceschanged", onVoices);
      setTimeout(onVoices, 250);
    } else {
      startSpeak();
    }
  });
}

/**
 * Speaks text using Groq Orpheus TTS (`canopylabs/orpheus-v1-english`) for
 * natural ChatGPT-like human voice, with seamless neural browser fallback.
 */
export async function speakText(
  text: string,
  source: "notch" | "chat" | "companion" = "chat"
): Promise<void> {
  const cleanText = sanitizeForSpeech(text);
  if (!cleanText) return;

  stopSpeaking();
  emitVoiceState({ speaking: false, loading: true, source });

  const apiKey = getGroqApiKey();

  try {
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
    const audio = getSharedAudio();
    audio.src = url;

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
