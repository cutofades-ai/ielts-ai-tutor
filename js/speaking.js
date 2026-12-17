import { recordResult } from "./store.js";
import { SPEAKING_BANK } from "./bank.js";
import { OFFICIAL_CRITERIA } from "./criteria.js";
import { blobToBase64, callGeminiJSON, callGeminiTTS, escapeHtml, getApiConfig } from "./gemini.js";

const PART_HINTS = {
  "Part 1": "💡 Формат Part 1: отвечай естественно в 2–4 предложения (Прямой ответ + Причина/Объяснение + Короткий пример или контраст).",
  "Part 2": "💡 Формат Part 2: 1 минута подготовки, затем 1:45–2:00 монолога по структуре Intro → Background → Main Events → Details → Feelings → Conclusion.",
  "Part 3": "💡 Формат Part 3: рассуждай абстрактно об обществе, причинах, будущем и разных точках зрения по структуре PEEL (Point → Explanation → Example → Link).",
};

const GENERATE_SPEAKING_SCHEMA = {
  type: "OBJECT",
  properties: {
    topic: { type: "STRING" },
    text: { type: "STRING" },
  },
  required: ["topic", "text"],
};

const SPEAKING_SCHEMA = {
  type: "OBJECT",
  properties: {
    is_valid_attempt: { type: "BOOLEAN" },
    nonsense_or_off_topic: { type: "BOOLEAN" },
    relevance_verdict: { type: "STRING" },
    fluency_band: { type: "INTEGER" },
    lexical_band: { type: "INTEGER" },
    grammar_band: { type: "INTEGER" },
    pronunciation_band: { type: "INTEGER" },
    fluency_feedback: { type: "STRING" },
    lexical_feedback: { type: "STRING" },
    grammar_feedback: { type: "STRING" },
    pronunciation_feedback: { type: "STRING" },
    verbatim_transcript: { type: "STRING" },
    part_strategy_feedback: { type: "STRING" },
    grammar_structures_used: { type: "ARRAY", items: { type: "STRING" } },
    naturalness_warnings: { type: "ARRAY", items: { type: "STRING" } },
    fluency_issues: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          timestamp: { type: "STRING" },
          issue_type: { type: "STRING" },
          comment: { type: "STRING" },
          suggested_phrase: { type: "STRING" },
        },
        required: ["timestamp", "issue_type", "comment", "suggested_phrase"],
      },
    },
    pronunciation_issues: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          timestamp: { type: "STRING" },
          word: { type: "STRING" },
          feature_type: { type: "STRING" },
          issue: { type: "STRING" },
          tip: { type: "STRING" },
        },
        required: ["timestamp", "word", "feature_type", "issue", "tip"],
      },
    },
    language_upgrades: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          timestamp: { type: "STRING" },
          original_phrase: { type: "STRING" },
          issue_category: { type: "STRING" },
          explanation: { type: "STRING" },
          band_8_upgrade: { type: "STRING" },
        },
        required: ["timestamp", "original_phrase", "issue_category", "explanation", "band_8_upgrade"],
      },
    },
    key_focus_summary: { type: "STRING" },
    mistake_patterns: { type: "ARRAY", items: { type: "STRING" } },
    homework: {
      type: "OBJECT",
      properties: {
        focus_area: { type: "STRING" },
        task_title: { type: "STRING" },
        instructions: { type: "STRING" },
        target_phrases: { type: "ARRAY", items: { type: "STRING" } },
      },
      required: ["focus_area", "task_title", "instructions", "target_phrases"],
    },
  },
  required: [
    "is_valid_attempt", "nonsense_or_off_topic", "relevance_verdict",
    "fluency_band", "lexical_band", "grammar_band", "pronunciation_band",
    "fluency_feedback", "lexical_feedback", "grammar_feedback", "pronunciation_feedback",
    "verbatim_transcript", "part_strategy_feedback", "grammar_structures_used",
    "naturalness_warnings", "fluency_issues", "pronunciation_issues",
    "language_upgrades", "key_focus_summary", "mistake_patterns", "homework",
  ],
};

const pickSchema = (src, keys) => ({ type: "OBJECT", properties: Object.fromEntries(keys.map((k) => [k, src.properties[k]])), required: keys });
const SPEAKING_SCORE_SCHEMA = pickSchema(SPEAKING_SCHEMA, ["is_valid_attempt", "nonsense_or_off_topic", "relevance_verdict", "fluency_band", "lexical_band", "grammar_band", "pronunciation_band", "fluency_feedback", "lexical_feedback", "grammar_feedback", "pronunciation_feedback", "verbatim_transcript", "naturalness_warnings", "key_focus_summary", "mistake_patterns"]);
const SPEAKING_DETAIL_SCHEMA = pickSchema(SPEAKING_SCHEMA, ["part_strategy_feedback", "grammar_structures_used", "fluency_issues", "pronunciation_issues", "language_upgrades", "homework"]);

let currentPart = "Part 1";
let currentIdx = 0;

let examinerAudio = new Audio();
const examinerAudioCache = {};
let isExaminerPlaying = false;

let mediaRecorder = null;
let audioChunks = [];
let recordedBlob = null;
let recordedMimeType = "audio/webm";
let isRecording = false;
let recStartTime = 0;
let recTimerInterval = null;
let durationSec = 0;

let audioCtx = null;
let analyser = null;
let vadRafId = null;
let speechFrames = 0;
let totalFrames = 0;
let silenceStartMs = null;
let hasSpokenOnce = false;
let pauseTimestamps = [];
let currentPauseLogged = false;

let prepInterval = null;
let prepRemaining = 60;

export function initSpeaking({ onMissingApiKey }) {
  document.querySelectorAll(".sp-part-btn").forEach((btn) => {
    btn.addEventListener("click", () => selectPart(btn.dataset.spPart));
  });

  document.getElementById("spNextBtn").addEventListener("click", () => {
    const list = SPEAKING_BANK[currentPart] || [];
    currentIdx = (currentIdx + 1) % list.length;
    renderCurrentQuestion();
  });

  document.getElementById("spGenerateBtn").addEventListener("click", () => generateNewSpeaking(onMissingApiKey));
  document.getElementById("spSpeakBtn").addEventListener("click", speakQuestion);
  document.getElementById("spPrepBtn").addEventListener("click", togglePrepTimer);
  document.getElementById("spRecordBtn").addEventListener("click", toggleRecording);
  document.getElementById("spAnalyzeBtn").addEventListener("click", () => submitAudio(onMissingApiKey));

  document.getElementById("spResults").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-seek]");
    if (btn) seekAudio(btn.dataset.seek);
  });

  examinerAudio.addEventListener("ended", stopExaminerVoice);

  selectPart("Part 1");
}

function stopExaminerVoice() {
  examinerAudio.pause();
  examinerAudio.currentTime = 0;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  isExaminerPlaying = false;
  const btn = document.getElementById("spSpeakBtn");
  if (btn) {
    btn.disabled = false;
    btn.textContent = "🔊 Озвучить";
  }
}

async function generateNewSpeaking(onMissingApiKey) {
  stopExaminerVoice();
  const btn = document.getElementById("spGenerateBtn");
  btn.disabled = true;
  btn.textContent = "⏳ Генерирую...";

  try {
    const gen = await callGeminiJSON({
      systemInstruction: `Ты — экзаменатор IELTS Academic Speaking.
Сгенерируй один совершенно новый, естественный и нешаблонный вопрос для ${currentPart}.
- Для Part 1: личный вопрос на повседневную тему (1-2 коротких вопроса вместе).
- Для Part 2: полноценная Cue Card ('Describe ... You should say: • ... • ... • ... and explain ...').
- Для Part 3: глубокий абстрактный вопрос об обществе, тенденциях или будущем.
В topic укажи короткое название темы на английском (2-3 слова).`,
      parts: [{ text: `Создай уникальное задание для ${currentPart}, не повторяющее стандартные шаблоны.` }],
      responseSchema: GENERATE_SPEAKING_SCHEMA,
      temperature: 0.85,
      poolKey: `speaking:${currentPart}`,
    });

    SPEAKING_BANK[currentPart].push({ topic: gen.topic, text: gen.text });
    currentIdx = SPEAKING_BANK[currentPart].length - 1;
    renderCurrentQuestion();
    document.getElementById("spResults").classList.add("hidden");
  } catch (err) {
    if (err.message === "API_KEY_MISSING") onMissingApiKey();
    else alert("Ошибка генерации: " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "✨ Новое (AI)";
  }
}

function selectPart(part) {
  stopExaminerVoice();
  currentPart = part;
  currentIdx = 0;
  document.querySelectorAll(".sp-part-btn").forEach((btn) => {
    btn.className =
      btn.dataset.spPart === part
        ? "sp-part-btn px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white"
        : "sp-part-btn px-4 py-2 rounded-lg text-sm font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700";
  });
  document.getElementById("spHintBanner").textContent = PART_HINTS[part] || "";
  document.getElementById("spPrepSection").classList.toggle("hidden", part !== "Part 2");
  document.getElementById("spResults").classList.add("hidden");
  resetPrepTimer();
  renderCurrentQuestion();
}

function renderCurrentQuestion() {
  stopExaminerVoice();
  const list = SPEAKING_BANK[currentPart] || [];
  const item = list[currentIdx % list.length];
  if (!item) return;
  document.getElementById("spTopicTag").textContent = item.topic;
  document.getElementById("spQuestionDisplay").textContent = item.text;
}

function speakWithBrowserFallback(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const gbVoice = voices.find((v) => v.lang.includes("en-GB")) || voices.find((v) => v.lang.startsWith("en"));
  if (gbVoice) utter.voice = gbVoice;
  utter.rate = 0.95;
  utter.onend = stopExaminerVoice;
  isExaminerPlaying = true;
  document.getElementById("spSpeakBtn").textContent = "⏹ Стоп";
  window.speechSynthesis.speak(utter);
}

async function speakQuestion() {
  if (isExaminerPlaying) {
    stopExaminerVoice();
    return;
  }

  const rawText = document.getElementById("spQuestionDisplay").textContent.trim();
  if (!rawText) return;

  // Убираем буллиты для более естественной речи экзаменатора в Part 2
  const cleanText = rawText.replace(/\n•\s*/g, ", ").replace(/\n+/g, ". ");
  const { apiKey } = getApiConfig();

  if (!apiKey) {
    speakWithBrowserFallback(cleanText);
    return;
  }

  const btn = document.getElementById("spSpeakBtn");
  btn.disabled = true;
  btn.textContent = "⏳ Голос...";

  try {
    if (!examinerAudioCache[cleanText]) {
      const promptText =
        currentPart === "Part 2"
          ? `Here is your topic card. ${cleanText}`
          : cleanText;

      examinerAudioCache[cleanText] = await callGeminiTTS({
        script: [{ speaker: "Examiner", text: promptText }],
        singleVoice: "Charon",
        singleStyle:
          "Polite, warm British IELTS examiner speaking clearly and naturally at a calm conversational pace",
      });
    }

    examinerAudio.src = examinerAudioCache[cleanText];
    isExaminerPlaying = true;
    btn.disabled = false;
    btn.textContent = "⏹ Стоп";
    await examinerAudio.play();
  } catch (err) {
    btn.disabled = false;
    speakWithBrowserFallback(cleanText);
  }
}

function resetPrepTimer() {
  clearInterval(prepInterval);
  prepInterval = null;
  prepRemaining = 60;
  document.getElementById("spPrepTimer").textContent = "01:00";
  document.getElementById("spPrepBtn").textContent = "Старт 1 мин";
}

function togglePrepTimer() {
  if (prepInterval) {
    resetPrepTimer();
    return;
  }
  document.getElementById("spPrepBtn").textContent = "Сброс";
  prepInterval = setInterval(() => {
    prepRemaining--;
    const mm = String(Math.floor(prepRemaining / 60)).padStart(2, "0");
    const ss = String(prepRemaining % 60).padStart(2, "0");
    document.getElementById("spPrepTimer").textContent = `${mm}:${ss}`;
    if (prepRemaining <= 0) {
      clearInterval(prepInterval);
      prepInterval = null;
      document.getElementById("spPrepTimer").textContent = "Время!";
    }
  }, 1000);
}

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(Math.floor(sec % 60)).padStart(2, "0");
  return `${m}:${s}`;
}

async function toggleRecording() {
  if (isRecording) stopRecording();
  else await startRecording();
}

async function startRecording() {
  stopExaminerVoice();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const types = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
    recordedMimeType = types.find((t) => MediaRecorder.isTypeSupported(t)) || "";
    mediaRecorder = recordedMimeType
      ? new MediaRecorder(stream, { mimeType: recordedMimeType })
      : new MediaRecorder(stream);

    audioChunks = [];
    recordedBlob = null;
    speechFrames = 0;
    totalFrames = 0;
    silenceStartMs = null;
    hasSpokenOnce = false;
    pauseTimestamps = [];
    currentPauseLogged = false;

    document.getElementById("spAnalyzeBtn").disabled = true;
    document.getElementById("spLivePauses").textContent = "Паузы: 0";

    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const source = audioCtx.createMediaStreamSource(stream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    const trackAudio = () => {
      if (!isRecording) return;
      analyser.getByteFrequencyData(dataArray);
      const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
      document.getElementById("spVolumeBar").style.width = `${Math.min(100, Math.round((avg / 60) * 100))}%`;

      totalFrames++;
      const now = Date.now();
      if (avg > 8) {
        speechFrames++;
        hasSpokenOnce = true;
        silenceStartMs = null;
        currentPauseLogged = false;
      } else if (hasSpokenOnce) {
        if (!silenceStartMs) silenceStartMs = now;
        if (now - silenceStartMs > 1500 && !currentPauseLogged) {
          const elapsedSec = (now - recStartTime) / 1000 - 1.5;
          pauseTimestamps.push(formatTime(Math.max(0, elapsedSec)));
          currentPauseLogged = true;
          document.getElementById("spLivePauses").textContent = `Паузы: ${pauseTimestamps.length}`;
        }
      }
      vadRafId = requestAnimationFrame(trackAudio);
    };

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) audioChunks.push(e.data);
    };
    mediaRecorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (audioCtx) audioCtx.close();
      recordedBlob = new Blob(audioChunks, { type: recordedMimeType || "audio/webm" });
      document.getElementById("spAudioPlayback").src = URL.createObjectURL(recordedBlob);
      document.getElementById("spAnalyzeBtn").disabled = false;
      document.getElementById("spRecStatus").textContent = "Запись готова к проверке";
      document.getElementById("spVolumeBar").style.width = "0%";
    };

    isRecording = true;
    recStartTime = Date.now();
    mediaRecorder.start(250);
    trackAudio();

    document.getElementById("spRecordBtn").className = "px-6 py-3 rounded-xl bg-slate-700 hover:bg-slate-600 font-semibold text-sm flex items-center gap-2 transition";
    document.getElementById("spRecordDot").className = "w-3 h-3 rounded-sm bg-rose-500 animate-pulse";
    document.getElementById("spRecordBtnText").textContent = "Остановить запись";
    document.getElementById("spRecStatus").textContent = "Идёт запись ответа...";

    recTimerInterval = setInterval(() => {
      durationSec = (Date.now() - recStartTime) / 1000;
      document.getElementById("spRecTimer").textContent = formatTime(durationSec);
    }, 200);
  } catch (err) {
    alert("Нет доступа к микрофону: " + err.message);
  }
}

function stopRecording() {
  isRecording = false;
  clearInterval(recTimerInterval);
  cancelAnimationFrame(vadRafId);
  durationSec = (Date.now() - recStartTime) / 1000;
  if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
  document.getElementById("spRecordBtn").className = "px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 font-semibold text-sm flex items-center gap-2 transition shadow-lg shadow-rose-900/30";
  document.getElementById("spRecordDot").className = "w-3 h-3 rounded-full bg-white";
  document.getElementById("spRecordBtnText").textContent = "Перезаписать ответ";
}

function clampStrictBand(val) {
  const n = Math.round(Number(val));
  if (Number.isNaN(n)) return 1;
  return Math.min(9, Math.max(0, n));
}

async function submitAudio(onMissingApiKey) {
  if (!recordedBlob) return;
  const speechRatio = totalFrames > 0 ? Math.round((speechFrames / totalFrames) * 100) : 0;

  if (durationSec < 4 || speechRatio < 4) {
    alert("Запись слишком короткая (меньше 4 секунд) или в ней нет речи. Запиши нормальный ответ.");
    return;
  }

  const loadingBox = document.getElementById("spLoadingBox");
  const loadingText = document.getElementById("spLoadingText");
  const analyzeBtn = document.getElementById("spAnalyzeBtn");

  loadingText.textContent = "Слушаю аудио, проверяю осмысленность ответа и оцениваю FC, LR, GRA, PR...";
  loadingBox.classList.remove("hidden");
  analyzeBtn.disabled = true;

  try {
    const base64Audio = await blobToBase64(recordedBlob);
    const cleanMime = (recordedMimeType || "audio/webm").split(";")[0].trim();
    const question = document.getElementById("spQuestionDisplay").textContent.trim();

    const systemInstruction = `Ты — строгий, бескомпромиссный экзаменатор IELTS Academic Speaking.
Твоя позиция по умолчанию — СКЕПТИЧЕСКАЯ: кандидат НЕ получает 6.0+ просто за то, что произнёс пару понятных английских слов.

Официальные критерии (Band 0–9):
---
${OFFICIAL_CRITERIA.speaking}
---
Требования к текущей части: ${PART_HINTS[currentPart]}

ЖЕСТКИЕ ПРАВИЛА ПРОТИВ ЗАВЫШЕНИЯ БАЛЛОВ:
1. СНАЧАЛА проверь валидность (is_valid_attempt, nonsense_or_off_topic):
   - Если в аудио тишина, неразборчивое мычание, речь НЕ на английском языке, глупый/шуточный/троллинговый ответ, бессвязный набор слов ("hello banana dog") или ответ вообще НЕ по теме вопроса:
     ставишь is_valid_attempt = false, nonsense_or_off_topic = true, а ВСЕ 4 оценки (FC, LR, GRA, PR) ставишь 0, 1 или максимум 2!
   - Если кандидат сказал всего 1 короткую фразу (менее 15 слов) — это Band 1–3, НЕ выше!
   - Для Part 2: если речь короче 45 секунд или нет связного рассказа — FC не выше 4!
2. Калибровка уровней:
   - Band 5: базовые короткие предложения, ограниченный словарь, частые паузы/повторы.
   - Band 6: развёрнутый ответ, но заметны ошибки в сложных конструкциях, неточности в коллокациях, сбои ритма/паузы.
   - Band 7+: кандидат ОБЯЗАН доказать уровень — связное развитие мысли, редкие и точные коллокации, гибкая сложная грамматика (Conditionals, Relative clauses, Perfect tenses) с частыми безошибочными фразами, чёткий ритм и стресс.
3. В verbatim_transcript запиши ДОСЛОВНО всё, что слышишь (включая um, uh, [pause X.Xs], мычание, ошибки или русскую речь).
4. Все объяснения, вердикт и домашку пиши на русском языке, цитаты и апгрейды — на английском.`;

    const promptText = `Секция: ${currentPart}\nВопрос: ${question}\nТелеметрия: длительность ${durationSec.toFixed(1)}с, активная речь ${speechRatio}%, длинных пауз (>1.5с): ${pauseTimestamps.length} (${pauseTimestamps.join(", ") || "нет"}).`;

    const audioPart = { inlineData: { mimeType: cleanMime, data: base64Audio } };
    const detailSystem = `Ты — экзаменатор IELTS Academic Speaking. Прослушай аудио и дай подробный разбор. Все пояснения и домашнее задание пиши на русском, цитаты и апгрейды — на английском. Тайм-коды в формате M:SS. В fluency_issues, pronunciation_issues и language_upgrades выбери не более 4 самых важных пунктов в каждом. Требования к текущей части: ${PART_HINTS[currentPart]}`;
    const detailPromise = callGeminiJSON({
      systemInstruction: detailSystem,
      parts: [audioPart, { text: promptText }],
      responseSchema: SPEAKING_DETAIL_SCHEMA,
      temperature: 0.3,
    }).catch(() => null);

    const result = await callGeminiJSON({
      systemInstruction,
      parts: [audioPart, { text: promptText }],
      responseSchema: SPEAKING_SCORE_SCHEMA,
      onStatus: (msg) => {
        loadingText.textContent = msg;
      },
    });

    result.fluency_band = clampStrictBand(result.fluency_band);
    result.lexical_band = clampStrictBand(result.lexical_band);
    result.grammar_band = clampStrictBand(result.grammar_band);
    result.pronunciation_band = clampStrictBand(result.pronunciation_band);
    result.naturalness_warnings = result.naturalness_warnings || [];

    const cleanWords = (result.verbatim_transcript || "")
      .split(/\s+/)
      .filter((w) => w && !w.startsWith("[") && !w.endsWith("]"));

    if (!result.is_valid_attempt || result.nonsense_or_off_topic) {
      result.fluency_band = Math.min(result.fluency_band, 2);
      result.lexical_band = Math.min(result.lexical_band, 2);
      result.grammar_band = Math.min(result.grammar_band, 2);
      result.pronunciation_band = Math.min(result.pronunciation_band, 2);
      result.naturalness_warnings.unshift(`Недействительный или бессмысленный ответ: ${result.relevance_verdict} (балл ограничен ≤ 2.0)`);
    } else if (cleanWords.length < 12) {
      result.fluency_band = Math.min(result.fluency_band, 2);
      result.lexical_band = Math.min(result.lexical_band, 2);
      result.grammar_band = Math.min(result.grammar_band, 2);
      result.naturalness_warnings.unshift(`Слишком короткий ответ (${cleanWords.length} слов) — невозможно оценить уровень выше Band 2.0.`);
    } else if (currentPart === "Part 2" && (durationSec < 45 || cleanWords.length < 55)) {
      result.fluency_band = Math.min(result.fluency_band, 4);
      result.naturalness_warnings.unshift(`Монолог Part 2 слишком короткий (${durationSec.toFixed(0)}с / ${cleanWords.length} слов при цели 90–120с) — Fluency ограничен до 4.`);
    } else if (cleanWords.length < 22) {
      result.fluency_band = Math.min(result.fluency_band, 4);
      result.naturalness_warnings.unshift(`Недостаточно развёрнутый ответ (${cleanWords.length} слов) — Fluency ограничен до 4.`);
    }

    const avg = (result.fluency_band + result.lexical_band + result.grammar_band + result.pronunciation_band) / 4;
    result.overall_band = Math.floor(avg * 2) / 2;

    result.duration_sec = Number(durationSec.toFixed(1));
    result.estimated_wpm = Math.round((cleanWords.length / Math.max(durationSec, 1)) * 60);
    result.speech_ratio_percent = speechRatio;
    result.long_pauses_count = pauseTimestamps.length;

    result.detail_pending = true;
    renderResults(result);
    recordResult("speaking", result.overall_band, {}, 0.8);
    detailPromise.then((d) => {
      result.detail_pending = false;
      Object.assign(result, {
        part_strategy_feedback: d?.part_strategy_feedback || "",
        grammar_structures_used: d?.grammar_structures_used || [],
        fluency_issues: d?.fluency_issues || [],
        pronunciation_issues: d?.pronunciation_issues || [],
        language_upgrades: d?.language_upgrades || [],
        homework: d?.homework || {},
      });
      renderResults(result, { scroll: false });
    });
  } catch (err) {
    if (err.message === "API_KEY_MISSING") onMissingApiKey();
    else alert("Ошибка: " + err.message);
  } finally {
    loadingBox.classList.add("hidden");
    analyzeBtn.disabled = false;
  }
}

function seekAudio(tsStr) {
  const parts = tsStr.split(":").map(Number);
  if (parts.length !== 2 || parts.some(isNaN)) return;
  const player = document.getElementById("spAudioPlayback");
  player.currentTime = Math.max(0, parts[0] * 60 + parts[1] - 1);
  player.play();
}

function renderResults(data, opts = {}) {
  const PEND = `<p class="text-xs text-slate-400">⏳ Готовлю подробный разбор…</p>`;
  const sec = document.getElementById("spResults");
  sec.classList.remove("hidden");

  document.getElementById("spResOverall").textContent = data.overall_band.toFixed(1);
  document.getElementById("spResFC").textContent = data.fluency_band;
  document.getElementById("spResLR").textContent = data.lexical_band;
  document.getElementById("spResGRA").textContent = data.grammar_band;
  document.getElementById("spResPR").textContent = data.pronunciation_band;

  document.getElementById("spDescFC").textContent = data.fluency_feedback;
  document.getElementById("spDescLR").textContent = data.lexical_feedback;
  document.getElementById("spDescGRA").textContent = data.grammar_feedback;
  document.getElementById("spDescPR").textContent = data.pronunciation_feedback;

  const warningsBox = document.getElementById("spWarningsBox");
  if (data.naturalness_warnings?.length) {
    warningsBox.classList.remove("hidden");
    document.getElementById("spWarningsList").innerHTML = data.naturalness_warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join("");
  } else {
    warningsBox.classList.add("hidden");
  }

  document.getElementById("spStatDuration").textContent = `${data.duration_sec} с`;
  document.getElementById("spStatWpm").textContent = `${data.estimated_wpm} слов/мин`;
  document.getElementById("spStatRatio").textContent = `${data.speech_ratio_percent}%`;
  document.getElementById("spStatPauses").textContent = data.long_pauses_count;

  document.getElementById("spResStrategy").textContent = data.detail_pending ? `${data.relevance_verdict} ⏳ Готовлю подробный разбор…` : `${data.relevance_verdict} ${data.part_strategy_feedback}`;
  document.getElementById("spResGrammar").innerHTML = data.detail_pending ? "" : (data.grammar_structures_used || []).length
    ? data.grammar_structures_used.map((g) => `<span class="text-xs px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-500/30">${escapeHtml(g)}</span>`).join("")
    : `<span class="text-xs text-slate-400">Сложные грамматические конструкции не зафиксированы.</span>`;

  document.getElementById("spResFocus").textContent = data.key_focus_summary;
  document.getElementById("spResPatterns").innerHTML = (data.mistake_patterns || [])
    .map((p) => `<span class="text-xs px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30"># ${escapeHtml(p)}</span>`)
    .join("");

  document.getElementById("spHwArea").textContent = data.homework?.focus_area || "";
  document.getElementById("spHwTitle").textContent = data.homework?.task_title || "";
  document.getElementById("spHwInstructions").textContent = data.homework?.instructions || "";
  document.getElementById("spHwPhrases").innerHTML = (data.homework?.target_phrases || [])
    .map((ph) => `<span class="text-xs px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-200 font-mono">${escapeHtml(ph)}</span>`)
    .join("");

  document.getElementById("spResTranscript").textContent = data.verbatim_transcript;

  document.getElementById("spListFluency").innerHTML = data.detail_pending ? PEND : (data.fluency_issues || []).length
    ? data.fluency_issues.map((i) => `
      <div class="p-3 rounded-xl bg-slate-950 border border-slate-800">
        <div class="flex items-center justify-between mb-1">
          <button data-seek="${escapeHtml(i.timestamp)}" class="text-xs font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 hover:bg-amber-500/30">▶ ${escapeHtml(i.timestamp)}</button>
          <span class="text-xs text-slate-400">${escapeHtml(i.issue_type)}</span>
        </div>
        <p class="text-slate-300 text-xs mb-1.5">${escapeHtml(i.comment)}</p>
        <p class="text-xs text-emerald-300 font-mono">💡 ${escapeHtml(i.suggested_phrase)}</p>
      </div>`).join("")
    : `<p class="text-xs text-slate-400">Существенных сбоев беглости не выявлено.</p>`;

  document.getElementById("spListPronunciation").innerHTML = data.detail_pending ? PEND : (data.pronunciation_issues || []).length
    ? data.pronunciation_issues.map((i) => `
      <div class="p-3 rounded-xl bg-slate-950 border border-slate-800">
        <div class="flex items-center justify-between mb-1">
          <button data-seek="${escapeHtml(i.timestamp)}" class="text-xs font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 hover:bg-rose-500/30">▶ ${escapeHtml(i.timestamp)}</button>
          <span class="text-xs px-2 py-0.5 rounded bg-slate-800 text-rose-200">${escapeHtml(i.feature_type)}</span>
        </div>
        <p class="text-white font-mono text-xs font-bold mb-1">${escapeHtml(i.word)}</p>
        <p class="text-slate-300 text-xs mb-1">${escapeHtml(i.issue)}</p>
        <p class="text-xs text-indigo-300">🎯 ${escapeHtml(i.tip)}</p>
      </div>`).join("")
    : `<p class="text-xs text-slate-400">Грубых ошибок произношения не обнаружено.</p>`;

  document.getElementById("spListUpgrades").innerHTML = data.detail_pending ? PEND : (data.language_upgrades || []).length
    ? data.language_upgrades.map((i) => `
      <div class="p-3 rounded-xl bg-slate-950 border border-slate-800">
        <div class="flex items-center justify-between mb-1">
          <button data-seek="${escapeHtml(i.timestamp)}" class="text-xs font-mono px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 hover:bg-sky-500/30">▶ ${escapeHtml(i.timestamp)}</button>
          <span class="text-xs text-slate-400">${escapeHtml(i.issue_category)}</span>
        </div>
        <p class="text-xs text-rose-300 line-through mb-1">${escapeHtml(i.original_phrase)}</p>
        <p class="text-xs text-slate-400 mb-1.5">${escapeHtml(i.explanation)}</p>
        <p class="text-xs text-emerald-300 font-medium">✅ ${escapeHtml(i.band_8_upgrade)}</p>
      </div>`).join("")
    : `<p class="text-xs text-slate-400">Отличная лексика и точность грамматики!</p>`;

  if (opts.scroll !== false) sec.scrollIntoView({ behavior: "smooth" });
}