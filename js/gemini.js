import { DEFAULT_MODEL, DEFAULT_PROXY_URL, MODEL_FALLBACK_CHAIN, STORAGE_KEYS } from "./config.js";

const TTS_FALLBACK_CHAIN = ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"];

export function getProvider() {
  return localStorage.getItem(STORAGE_KEYS.PROVIDER) === "openai" ? "openai" : "gemini";
}

export function getApiConfig() {
  if (getProvider() === "openai") {
    const key = (localStorage.getItem(STORAGE_KEYS.OPENAI_KEY) || "").trim();
    const model = (localStorage.getItem(STORAGE_KEYS.OPENAI_MODEL) || "gpt-4o-mini").trim();
    return { apiKey: key, proxyUrl: "", model, isReady: Boolean(key), provider: "openai" };
  }
  const apiKey = (localStorage.getItem(STORAGE_KEYS.API_KEY) || "").trim();
  const proxyUrl = (localStorage.getItem(STORAGE_KEYS.PROXY_URL) || DEFAULT_PROXY_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const model = (localStorage.getItem(STORAGE_KEYS.MODEL) || DEFAULT_MODEL).trim();
  return { apiKey, proxyUrl, model, isReady: Boolean(proxyUrl || apiKey), provider: "gemini" };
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

const NO_THINK = new Set();
const DEAD_KEY = "ielts_dead_models";
const readDead = () => { try { return JSON.parse(sessionStorage.getItem(DEAD_KEY)) || []; } catch { return []; } };
const markDead = (m) => { try { sessionStorage.setItem(DEAD_KEY, JSON.stringify([...new Set([...readDead(), m])])); } catch {} };

function fetchT(url, opts, ms = 90000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  return fetch(url, { ...opts, signal: c.signal }).finally(() => clearTimeout(t));
}

let busyCount = 0, busyTimer = null, busyStart = 0;
function busy(on) {
  if (typeof document === "undefined") return;
  let el = document.getElementById("aiBusy");
  if (!el) {
    el = document.createElement("div");
    el.id = "aiBusy";
    el.className = "fixed bottom-4 right-4 z-50 px-4 py-2 rounded-xl bg-slate-900 border border-indigo-700 text-xs text-indigo-200 shadow-xl hidden";
    document.body.appendChild(el);
  }
  busyCount += on ? 1 : -1;
  if (busyCount > 0 && !busyTimer) {
    busyStart = Date.now();
    el.classList.remove("hidden");
    const tick = () => (el.textContent = `🤖 AI работает… ${Math.round((Date.now() - busyStart) / 1000)} с`);
    tick();
    busyTimer = setInterval(tick, 500);
  } else if (busyCount <= 0) {
    busyCount = 0;
    clearInterval(busyTimer);
    busyTimer = null;
    el.classList.add("hidden");
  }
}

async function coreJSON({
  systemInstruction,
  parts,
  responseSchema,
  temperature = 0.2,
  onStatus = null,
  timeoutMs = 40000,
  preferFast = false,
  background = false,
}) {
  if (getProvider() === "openai") return openaiJSON({ systemInstruction, parts, responseSchema, temperature, onStatus, timeoutMs, preferFast, background });
  const { model } = getApiConfig();
  const dead = readDead();
  let candidates = [model, ...MODEL_FALLBACK_CHAIN].filter((m, idx, arr) => m && arr.indexOf(m) === idx);
  const alive = candidates.filter((m) => !dead.includes(m));
  if (alive.length) candidates = alive;
  if (preferFast) candidates = [...candidates.filter((m) => /lite/i.test(m)), ...candidates.filter((m) => !/lite/i.test(m))];

  if (!background) busy(true);
  try {
    let lastError = null;
    for (let i = 0; i < candidates.length; i++) {
      const currentModel = candidates[i];
      const { url, headers } = buildRequestTarget(currentModel);
      const generationConfig = { temperature, responseMimeType: "application/json", responseSchema };
      if (!NO_THINK.has(currentModel)) generationConfig.thinkingConfig = { thinkingBudget: 0 };

      try {
        const res = await fetchT(
          url,
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemInstruction }] },
              contents: [{ parts }],
              generationConfig,
            }),
          },
          timeoutMs
        );

        const payload = await res.json();
        if (!res.ok) {
          const msg = payload?.error?.message || `HTTP ${res.status}`;
          if (res.status === 400 && /thinking/i.test(msg) && !NO_THINK.has(currentModel)) {
            NO_THINK.add(currentModel);
            i--;
            continue;
          }
          const isOverloaded = res.status === 503 || res.status === 429 || /high demand|overloaded|unavailable|quota/i.test(msg);
          if (res.status === 404 || /not found|not supported/i.test(msg)) markDead(currentModel);
          lastError = new Error(msg);
          if (i < candidates.length - 1) {
            if (onStatus) onStatus(`Модель ${currentModel} недоступна — переключаюсь на ${candidates[i + 1]}...`);
            if (isOverloaded) await new Promise((r) => setTimeout(r, 400));
            continue;
          }
          throw lastError;
        }

        let rawText = payload?.candidates?.[0]?.content?.parts?.find((p) => p.text)?.text;
        if (!rawText) throw new Error("Пустой ответ от модели Gemini");
        rawText = rawText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
        return JSON.parse(rawText);
      } catch (err) {
        if (err.name === "AbortError") err = new Error(`Модель ${currentModel} не ответила за ${Math.round(timeoutMs / 1000)} с`);
        if (err.message === "API_KEY_MISSING") throw err;
        lastError = err;
        if (i === candidates.length - 1) throw err;
        if (onStatus) onStatus(`${err.message} — пробую ${candidates[i + 1]}...`);
      }
    }
    throw lastError || new Error("Не удалось получить ответ от Gemini API");
  } finally {
    if (!background) busy(false);
  }
}


// ===== OpenAI (и совместимые API: OpenRouter, Groq и др.) =====
const OPENAI_FALLBACK = ["gpt-4o-mini", "gpt-4.1-mini"];
const OA_DROP = {};

function oaCfg() {
  const L = (k, d = "") => (localStorage.getItem(k) || d).trim();
  return {
    base: L(STORAGE_KEYS.OPENAI_BASE, "https://api.openai.com/v1").replace(/\/+$/, ""),
    key: L(STORAGE_KEYS.OPENAI_KEY),
    model: L(STORAGE_KEYS.OPENAI_MODEL, "gpt-4o-mini"),
    stt: L(STORAGE_KEYS.OPENAI_STT, "gpt-transcribe"),
    tts: L(STORAGE_KEYS.OPENAI_TTS, "tts-1"),
  };
}

function toJsonSchema(s) {
  if (!s || typeof s !== "object") return s;
  const out = {};
  if (s.type) out.type = String(s.type).toLowerCase();
  if (s.properties) out.properties = Object.fromEntries(Object.entries(s.properties).map(([k, v]) => [k, toJsonSchema(v)]));
  if (s.items) out.items = toJsonSchema(s.items);
  if (s.required) out.required = s.required;
  return out;
}

function b64ToBlob(b64, mime) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

const sttCache = new Map();
function oaTranscribe(part, onStatus) {
  const d = part.inlineData.data;
  const k = `${oaCfg().stt}|${d.length}|${d.slice(0, 48)}|${d.slice(-48)}`;
  if (!sttCache.has(k)) {
    const p = oaTranscribeRaw(part, onStatus);
    p.catch(() => sttCache.delete(k));
    sttCache.set(k, p);
    if (sttCache.size > 4) sttCache.delete(sttCache.keys().next().value);
  }
  return sttCache.get(k);
}

async function oaTranscribeRaw(part, onStatus) {
  const { base, key, stt } = oaCfg();
  if (onStatus) onStatus("Распознаю речь...");
  const mime = (part.inlineData.mimeType || "audio/webm").split(";")[0];
  const ext = mime.includes("mp4") ? "mp4" : mime.includes("ogg") ? "ogg" : mime.includes("wav") ? "wav" : "webm";
  const fd = new FormData();
  fd.append("file", b64ToBlob(part.inlineData.data, mime), `speech.${ext}`);
  fd.append("model", stt);
  const withTs = /whisper/i.test(stt);
  fd.append("response_format", withTs ? "verbose_json" : "json");
  if (withTs) fd.append("timestamp_granularities[]", "segment");
  fd.append("language", "en");
  const res = await fetchT(`${base}/audio/transcriptions`, { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: fd }, 90000);
  const j = await res.json();
  if (!res.ok) throw new Error(j?.error?.message || `Распознавание речи: HTTP ${res.status}`);
  const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const body = withTs && j.segments?.length ? j.segments.map((s) => `[${fmt(s.start)}] ${s.text.trim()}`).join("\n") : j.text;
  return {
    text: "Аудио недоступно модели напрямую. Ниже автоматическая расшифровка речи (она может сглаживать паузы, повторы и оговорки). Произношение оценивай осторожно и только по косвенным признакам (разборчивость расшифровки, телеметрия), обязательно сообщи об этом ограничении в pronunciation_feedback.\n\nРасшифровка:\n" + body,
  };
}

async function openaiJSON({ systemInstruction, parts, responseSchema, temperature = 0.2, onStatus = null, timeoutMs = 40000, preferFast = false, background = false }) {
  const cfg = oaCfg();
  if (!cfg.key) throw new Error("API_KEY_MISSING");
  const dead = readDead();
  let candidates = [cfg.model, ...OPENAI_FALLBACK].filter((m, i, a) => m && a.indexOf(m) === i);
  const alive = candidates.filter((m) => !dead.includes(m));
  if (alive.length) candidates = alive;
  if (preferFast) candidates = [...candidates.filter((m) => /mini|nano|lite/i.test(m)), ...candidates.filter((m) => !/mini|nano|lite/i.test(m))];

  if (!background) busy(true);
  try {
    const content = [];
    for (const p of parts) {
      if (p.text != null) content.push({ type: "text", text: p.text });
      else if (p.inlineData?.mimeType?.startsWith("image/")) content.push({ type: "image_url", image_url: { url: `data:${p.inlineData.mimeType};base64,${p.inlineData.data}` } });
      else if (p.inlineData?.mimeType?.startsWith("audio/")) content.push({ type: "text", text: (await oaTranscribe(p, onStatus)).text });
    }
    const schemaText = JSON.stringify(toJsonSchema(responseSchema));
    const messages = [
      { role: "system", content: `${systemInstruction}\n\nВерни ТОЛЬКО валидный JSON-объект строго по этой JSON Schema (все поля из required обязательны, без пояснений вне JSON):\n${schemaText}` },
      { role: "user", content },
    ];

    let lastError = null;
    for (let i = 0; i < candidates.length; i++) {
      const model = candidates[i];
      const drop = (OA_DROP[model] = OA_DROP[model] || new Set());
      const body = { model, messages, response_format: { type: "json_object" }, temperature };
      if (/^(gpt-5|o\d)/i.test(model)) body.reasoning_effort = "minimal";
      drop.forEach((k) => delete body[k]);
      try {
        const res = await fetchT(`${cfg.base}/chat/completions`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${cfg.key}` }, body: JSON.stringify(body) }, timeoutMs);
        const payload = await res.json();
        if (!res.ok) {
          const msg = payload?.error?.message || `HTTP ${res.status}`;
          if (res.status === 400) {
            const bad = ["temperature", "reasoning_effort", "response_format"].find((k) => new RegExp(k, "i").test(msg) && !drop.has(k));
            if (bad) { drop.add(bad); i--; continue; }
          }
          if (res.status === 401 || res.status === 403) throw new Error(msg);
          if (res.status === 404 || /does not exist|not found|model_not_found/i.test(msg)) markDead(model);
          lastError = new Error(msg);
          if (i < candidates.length - 1) { if (onStatus) onStatus(`Модель ${model} недоступна — пробую ${candidates[i + 1]}...`); await sleep(400); continue; }
          throw lastError;
        }
        let raw = payload?.choices?.[0]?.message?.content;
        if (!raw) throw new Error("Пустой ответ модели");
        raw = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
        return JSON.parse(raw);
      } catch (err) {
        if (err.name === "AbortError") err = new Error(`Модель ${model} не ответила за ${Math.round(timeoutMs / 1000)} с`);
        lastError = err;
        if (/Incorrect API key|invalid_api_key|401|403/i.test(err.message) || i === candidates.length - 1) throw err;
        if (onStatus) onStatus(`${err.message} — пробую ${candidates[i + 1]}...`);
      }
    }
    throw lastError || new Error("Не удалось получить ответ от OpenAI");
  } finally {
    if (!background) busy(false);
  }
}

function wavParts(buf) {
  const v = new DataView(buf);
  let rate = 24000, off = 12;
  while (off + 8 <= buf.byteLength) {
    const id = String.fromCharCode(v.getUint8(off), v.getUint8(off + 1), v.getUint8(off + 2), v.getUint8(off + 3));
    const size = v.getUint32(off + 4, true);
    if (id === "fmt ") rate = v.getUint32(off + 12, true);
    if (id === "data") return { rate, pcm: new Uint8Array(buf, off + 8, Math.min(size, buf.byteLength - off - 8)) };
    off += 8 + size + (size % 2);
  }
  return { rate, pcm: new Uint8Array(buf, Math.min(44, buf.byteLength)) };
}

async function openaiTTS({ script, singleVoice, onStatus }) {
  const { base, key, tts } = oaCfg();
  if (!key) throw new Error("API_KEY_MISSING");
  if (onStatus) onStatus("Готовлю аудио (OpenAI TTS)...");
  const speakers = [...new Set(script.map((s) => s.speaker))];
  const pool = ["nova", "onyx", "shimmer", "echo"];
  const single = { Charon: "onyx", Puck: "echo", Kore: "nova", Callirrhoe: "nova", Algieba: "onyx" }[singleVoice] || "onyx";
  const voiceFor = (sp) => (speakers.length === 1 ? single : pool[speakers.indexOf(sp) % pool.length]);
  const models = [tts, "tts-1"].filter((m, i, a) => m && a.indexOf(m) === i);

  const chunks = await Promise.all(script.map(async (line) => {
    let lastErr = null;
    for (const model of models) {
      try {
        const res = await fetchT(`${base}/audio/speech`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
          body: JSON.stringify({ model, voice: voiceFor(line.speaker), input: String(line.text).replace(/<[^>]+>/g, "").slice(0, 4000), response_format: "wav" }),
        }, 90000);
        if (!res.ok) { const j = await res.json().catch(() => ({})); lastErr = new Error(j?.error?.message || `TTS HTTP ${res.status}`); continue; }
        return wavParts(await res.arrayBuffer());
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error("Ошибка синтеза речи");
  }));

  const rate = chunks[0].rate;
  const gap = new Uint8Array(Math.floor(rate * 0.35) * 2);
  const total = chunks.reduce((a, c) => a + c.pcm.length + gap.length, 0);
  const all = new Uint8Array(total);
  let o = 0;
  chunks.forEach((c) => { all.set(c.pcm, o); o += c.pcm.length; all.set(gap, o); o += gap.length; });
  return URL.createObjectURL(pcmToWavBlob(all, `rate=${rate}`));
}

// ===== Пул заранее сгенерированных заданий =====
const POOL_KEY = "ielts_pool_v1";
const REQ_KEY = "ielts_pool_req_v1";
const POOL_TTL = 7 * 864e5;
const targetFor = (key) => (/^(grammar|cloze):/.test(key) ? 1 : 2);
const jget = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function poolList(key) {
  const now = Date.now();
  return (jget(POOL_KEY)[key] || []).filter((x) => now - x.t < POOL_TTL);
}
function poolTake(key) {
  const pool = jget(POOL_KEY);
  const arr = poolList(key);
  const item = arr.shift();
  pool[key] = arr;
  jset(POOL_KEY, pool);
  return item ? item.data : null;
}
function poolPush(key, data) {
  const pool = jget(POOL_KEY);
  pool[key] = [...poolList(key), { t: Date.now(), data }];
  if (!jset(POOL_KEY, pool)) {
    Object.keys(pool).forEach((k) => { if (k !== key) pool[k] = []; });
    jset(POOL_KEY, pool);
  }
}
export function poolSize(key) { return poolList(key).length; }

function rememberRequest(key, req, data) {
  const all = jget(REQ_KEY);
  const prev = all[key] || { seen: [] };
  const title = data?.title || data?.label || data?.topic || data?.partLabel || "";
  const seen = title ? [...prev.seen, String(title).slice(0, 80)].slice(-8) : prev.seen;
  all[key] = {
    req: { systemInstruction: req.systemInstruction, parts: req.parts, responseSchema: req.responseSchema, temperature: req.temperature, preferFast: true },
    seen, used: Date.now(),
  };
  const keys = Object.keys(all).sort((a, b) => all[b].used - all[a].used);
  keys.slice(12).forEach((k) => delete all[k]);
  jset(REQ_KEY, all);
}

let bgRunning = false;
const bgQueue = new Set();
function bgBadge(on, text = "") {
  if (typeof document === "undefined") return;
  let el = document.getElementById("aiBg");
  if (!el) {
    el = document.createElement("div");
    el.id = "aiBg";
    el.className = "fixed bottom-4 left-4 z-40 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700 text-[11px] text-slate-400 hidden";
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.classList.toggle("hidden", !on);
}
export function scheduleRefill(key, delay = 1500) {
  bgQueue.add(key);
  setTimeout(runBackground, delay);
}
async function runBackground() {
  if (bgRunning) return;
  bgRunning = true;
  try {
    while (bgQueue.size) {
      const key = [...bgQueue][0];
      bgQueue.delete(key);
      const rec = jget(REQ_KEY)[key];
      if (!rec || poolList(key).length >= targetFor(key)) continue;
      try {
        const note = `\n\n[Вариативность: ${Math.random().toString(36).slice(2, 6)}. Выбери тему и сюжет, отличные от уже использованных: ${rec.seen.join("; ") || "нет"}]`;
        const parts = rec.req.parts.map((p, i, a) => (i === a.length - 1 && p.text ? { ...p, text: p.text + note } : p));
        bgBadge(true, "⚙️ Готовлю следующие задания в фоне…");
        const data = await coreJSON({ ...rec.req, parts, background: true, timeoutMs: 60000 });
        poolPush(key, data);
        rememberRequest(key, rec.req, data);
        if (poolList(key).length < targetFor(key)) bgQueue.add(key);
      } catch (e) {
        if (e.message === "API_KEY_MISSING" || /quota|429|exceeded/i.test(e.message)) { bgQueue.clear(); break; }
      }
      await sleep(2500);
    }
  } finally {
    bgRunning = false;
    bgBadge(false);
  }
}
export function prewarmPool() {
  const { isReady } = getApiConfig();
  if (!isReady) return;
  const all = jget(REQ_KEY);
  Object.keys(all).sort((a, b) => all[b].used - all[a].used).slice(0, 6).forEach((k) => {
    if (poolList(k).length < targetFor(k)) bgQueue.add(k);
  });
  if (bgQueue.size) setTimeout(runBackground, 4000);
}

export async function callGeminiJSON(opts) {
  const { poolKey, ...req } = opts;
  try { if (localStorage.getItem("ielts_fast_grading") === "1") req.preferFast = true; } catch {}
  if (!poolKey) return coreJSON(req);

  const cached = poolTake(poolKey);
  if (cached) {
    rememberRequest(poolKey, req, cached);
    scheduleRefill(poolKey, 800);
    return cached;
  }
  const data = await coreJSON({ ...req, preferFast: req.preferFast ?? true, timeoutMs: req.timeoutMs ?? 55000 });
  rememberRequest(poolKey, req, data);
  scheduleRefill(poolKey, 1500);
  return data;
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
  if (getProvider() === "openai") return openaiTTS({ script, singleVoice, onStatus });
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
      const res = await fetchT(url, {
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