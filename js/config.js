export const STORAGE_KEYS = {
  API_KEY: "ielts_gemini_key",
  PROXY_URL: "ielts_proxy_url",
  MODEL: "ielts_gemini_model",
  PROVIDER: "ielts_provider",
  OPENAI_KEY: "ielts_openai_key",
  OPENAI_BASE: "ielts_openai_base",
  OPENAI_MODEL: "ielts_openai_model",
  OPENAI_STT: "ielts_openai_stt",
  OPENAI_TTS: "ielts_openai_tts",
};

// Сюда можно безопасно вписать адрес своего Cloudflare Worker (например, "https://ielts-proxy.xxx.workers.dev").
// САМ КЛЮЧ AIzaSy... СЮДА ВПИСЫВАТЬ НЕЛЬЗЯ, если публикуешь код на GitHub!
export const DEFAULT_PROXY_URL = "";

export const DEFAULT_MODEL = "gemini-3.8-flash";

export const MODEL_FALLBACK_CHAIN = [
  "gemini-3.8-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash-lite",
];