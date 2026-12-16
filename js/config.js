export const STORAGE_KEYS = {
  API_KEY: "ielts_gemini_key",
  PROXY_URL: "ielts_proxy_url",
  MODEL: "ielts_gemini_model",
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