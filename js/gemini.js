import { DEFAULT_MODEL, DEFAULT_PROXY_URL, MODEL_FALLBACK_CHAIN, STORAGE_KEYS } from "./config.js";

const TTS_FALLBACK_CHAIN = ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"];

export function getApiConfig() {
  const apiKey = (localStorage.getItem(STORAGE_KEYS.API_KEY) || "").trim();
  const proxyUrl = (localStorage.getItem(STORAGE_KEYS.PROXY_URL) || DEFAULT_PROXY_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const model = (localStorage.getItem(STORAGE_KEYS.MODEL) || DEFAULT_MODEL).trim();
  return { apiKey, proxyUrl, model, isReady: Boolean(proxyUrl || apiKey) };
}

function buildRequestTarget(modelName) {
  const { apiKey, proxyUrl } = getApiConfig();
  if (!proxyUrl && !apiKey) throw new Error("API_KEY_MISSING");

  if (proxyUrl) {
    return {
      url: `${proxyUrl}?model=${encodeURIComponent(modelName)}`,
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? { "X-App-Pin": apiKey } : {}),
      },
    };
  }

  return {
    url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelName
    )}:generateContent?key=${encodeURIComponent(apiKey)}`,
    headers: { "Content-Type": "application/json" },
  };
}

export async function callGeminiJSON({
  systemInstruction,
  parts,
  responseSchema,
  temperature = 0.2,
  onStatus = null,
}) {
  const { model } = getApiConfig();
  const candidates = [model, ...MODEL_FALLBACK_CHAIN].filter(
    (m, idx, arr) => m && arr.indexOf(m) === idx
  );

  let lastError = null;
  for (let i = 0; i < candidates.length; i++) {
    const currentModel = candidates[i];
    const { url, headers } = buildRequestTarget(currentModel);

    try {
      const res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ parts }],
          generationConfig: {
            temperature,
            responseMimeType: "application/json",
            responseSchema,
          },
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        const msg = payload?.error?.message || `HTTP ${res.status}`;
        const isOverloaded =
          res.status === 503 ||
          res.status === 429 ||
          /high demand|overloaded|unavailable|quota/i.test(msg);

        if (isOverloaded && i < candidates.length - 1) {
          if (onStatus) onStatus(`Модель ${currentModel} перегружена — переключаюсь на ${candidates[i + 1]}...`);
          await new Promise((r) => setTimeout(r, 700));
          lastError = new Error(msg);
          continue;
        }
        throw new Error(msg);
      }

      const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) throw new Error("Пустой ответ от модели Gemini");
      return JSON.parse(rawText);
    } catch (err) {
      lastError = err;
      if (i === candidates.length - 1) throw err;
    }
  }
  throw lastError || new Error("Не удалось получить ответ от Gemini API");
}

function pcmToWavBlob(bytes, mimeType = "") {
  if (bytes.length >= 4 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
    return new Blob([bytes], { type: "audio/wav" });
  }
  const rateMatch = mimeType.match(/rate=(\d+)/i);
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);

  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + bytes.length, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, "data");
  view.setUint32(40, bytes.length, true);

  return new Blob([header, bytes], { type: "audio/wav" });
}

export async function callGeminiTTS({ script, singleVoice = "Charon", singleStyle = "", onStatus = null }) {
  const uniqueSpeakers = [...new Set(script.map((s) => s.speaker))];
  const isMulti = uniqueSpeakers.length === 2;

  let parts;
  let speechConfig;

  if (isMulti) {
    const [sp1, sp2] = uniqueSpeakers;
    parts = script.map((line) => ({
      text: line.text,
      speechMetadata: {
        speaker: line.speaker,
        style: line.style || "Natural British conversational speech, clear pronunciation, realistic pacing",
      },
    }));
    speechConfig = {
      multiSpeakerVoiceConfig: {
        speakerVoiceConfigs: [
          { speaker: sp1, voiceConfig: { prebuiltVoiceConfig: { voiceName: "Callirrhoe" } } },
          { speaker: sp2, voiceConfig: { prebuiltVoiceConfig: { voiceName: "Algieba" } } },
        ],
      },
    };
  } else {
    const fullText = script.map((l) => l.text).join(" <short pause> ");
    parts = [
      {
        text: fullText,
        speechMetadata: {
          style: singleStyle || "Natural British speaker, warm clear pronunciation and realistic rhythm",
        },
      },
    ];
    speechConfig = {
      voiceConfig: {
        prebuiltVoiceConfig: { voiceName: singleVoice },
      },
    };
  }

  let lastError = null;
  for (let i = 0; i < TTS_FALLBACK_CHAIN.length; i++) {
    const ttsModel = TTS_FALLBACK_CHAIN[i];
    if (onStatus) onStatus(`Готовлю живое аудио (${ttsModel})...`);

    const { url, headers } = buildRequestTarget(ttsModel);

    try {
      const res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig,
          },
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        const msg = payload?.error?.message || `HTTP ${res.status}`;
        if (i < TTS_FALLBACK_CHAIN.length - 1) {
          lastError = new Error(msg);
          continue;
        }
        throw new Error(msg);
      }

      const inlineData = payload?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
      if (!inlineData?.data) throw new Error("Аудиоданные не получены от TTS");

      const binStr = atob(inlineData.data);
      const bytes = new Uint8Array(binStr.length);
      for (let j = 0; j < binStr.length; j++) bytes[j] = binStr.charCodeAt(j);

      const wavBlob = pcmToWavBlob(bytes, inlineData.mimeType || "");
      return URL.createObjectURL(wavBlob);
    } catch (err) {
      lastError = err;
      if (i === TTS_FALLBACK_CHAIN.length - 1) throw err;
    }
  }
  throw lastError || new Error("Ошибка синтеза речи");
}

export function svgElementToPngBase64(svgEl) {
  return new Promise((resolve, reject) => {
    try {
      const serializer = new XMLSerializer();
      const svgStr = serializer.serializeToString(svgEl);
      const img = new Image();
      const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = svgEl.viewBox?.baseVal?.width || 640;
        canvas.height = svgEl.viewBox?.baseVal?.height || 340;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png").split(",")[1]);
      };
      img.onerror = reject;
      img.src = url;
    } catch (e) {
      reject(e);
    }
  });
}

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = String(reader.result || "");
      const idx = res.indexOf(",");
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}