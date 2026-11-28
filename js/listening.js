import { LISTENING_BANK } from "./bank.js";
import { callGeminiJSON, callGeminiTTS, escapeHtml, getApiConfig } from "./gemini.js";

const LISTENING_EXPLAIN_SCHEMA = {
  type: "OBJECT",
  properties: {
    explanations: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          question_prompt: { type: "STRING" },
          distractor_trap: { type: "STRING" },
          transcript_quote: { type: "STRING" },
        },
        required: ["question_prompt", "distractor_trap", "transcript_quote"],
      },
    },
  },
  required: ["explanations"],
};

const GENERATE_LISTENING_SCHEMA = {
  type: "OBJECT",
  properties: {
    partLabel: { type: "STRING" },
    title: { type: "STRING" },
    instruction: { type: "STRING" },
    script: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          speaker: { type: "STRING" },
          style: { type: "STRING" },
          text: { type: "STRING" },
        },
        required: ["speaker", "style", "text"],
      },
    },
    gap_questions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          prompt: { type: "STRING" },
          answer_word: { type: "STRING" },
        },
        required: ["prompt", "answer_word"],
      },
    },
    mcq_questions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          prompt: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" } },
          answer_letter: { type: "STRING" },
        },
        required: ["prompt", "options", "answer_letter"],
      },
    },
  },
  required: ["partLabel", "title", "instruction", "script", "gap_questions", "mcq_questions"],
};

let currentIdx = 0;
let playedOnceMap = {};
const audioUrlCache = {};
const inFlightTts = {};
let lastWrongItems = [];

export function initListening({ onMissingApiKey }) {
  renderPartButtons();

  document.getElementById("lsPartButtons").addEventListener("click", (e) => {
    const btn = e.target.closest(".ls-part-btn");
    if (btn) selectPart(Number(btn.dataset.lsIdx));
  });

  const audioEl = document.getElementById("lsAudioEl");
  audioEl.addEventListener("loadedmetadata", updateAudioTimeUI);
  audioEl.addEventListener("timeupdate", updateAudioTimeUI);
  audioEl.addEventListener("ended", () => {
    document.getElementById("lsPlayBtn").disabled = false;
    document.getElementById("lsStopBtn").disabled = true;
    document.getElementById("lsSpeakerStatus").textContent = "Запись завершена. Проверяй ответы!";
  });

  document.getElementById("lsGenerateBtn").addEventListener("click", () => generateNewListening(onMissingApiKey));
  document.getElementById("lsPlayBtn").addEventListener("click", () => startPlayback(onMissingApiKey));
  document.getElementById("lsStopBtn").addEventListener("click", stopPlayback);
  document.getElementById("lsSubmitBtn").addEventListener("click", checkAnswers);
  document.getElementById("lsTranscriptBtn").addEventListener("click", () => {
    document.getElementById("lsTranscriptBox").classList.toggle("hidden");
  });
  document.getElementById("lsAiExplainBtn").addEventListener("click", () => explainTraps(onMissingApiKey));

  selectPart(0, false);
}

export function stopListeningAudio() {
  stopPlayback();
}

function getOrCreateAudioPromise(item, onStatus) {
  if (audioUrlCache[item.id]) return Promise.resolve(audioUrlCache[item.id]);
  if (inFlightTts[item.id]) return inFlightTts[item.id];

  inFlightTts[item.id] = callGeminiTTS({
    script: item.script,
    singleVoice: item.singleVoice || "Charon",
    singleStyle: item.singleStyle || "",
    onStatus,
  })
    .then((url) => {
      audioUrlCache[item.id] = url;
      delete inFlightTts[item.id];
      return url;
    })
    .catch((err) => {
      delete inFlightTts[item.id];
      throw err;
    });

  return inFlightTts[item.id];
}

export function preloadListeningAudio() {
  const { apiKey } = getApiConfig();
  const item = LISTENING_BANK[currentIdx];
  if (!apiKey || !item || audioUrlCache[item.id] || inFlightTts[item.id]) return;

  const statusEl = document.getElementById("lsSpeakerStatus");
  statusEl.textContent = "⏳ Подготавливаю аудио в фоне (пока прочитай вопросы)...";

  getOrCreateAudioPromise(item)
    .then(() => {
      if (LISTENING_BANK[currentIdx]?.id === item.id) {
        statusEl.textContent = "✅ Аудио готово — нажми «▶ Включить аудио»";
      }
    })
    .catch(() => {
      if (LISTENING_BANK[currentIdx]?.id === item.id) {
        statusEl.textContent = "Нажми «▶ Включить аудио» для запуска";
      }
    });
}

function renderPartButtons() {
  document.getElementById("lsPartButtons").innerHTML = LISTENING_BANK.map(
    (item, idx) =>
      `<button data-ls-idx="${idx}" class="ls-part-btn px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold ${
        idx === currentIdx ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
      }">${escapeHtml(item.partLabel)}</button>`
  ).join("");
}

function formatSec(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(Math.floor(sec % 60)).padStart(2, "0");
  return `${m}:${s}`;
}

function updateAudioTimeUI() {
  const audioEl = document.getElementById("lsAudioEl");
  const cur = audioEl.currentTime || 0;
  const dur = audioEl.duration || 0;
  const pct = dur > 0 ? Math.min(100, Math.round((cur / dur) * 100)) : 0;
  document.getElementById("lsProgressBar").style.width = `${pct}%`;
  document.getElementById("lsProgressText").textContent = `${formatSec(cur)} / ${formatSec(dur)}`;
}

function selectPart(idx, shouldPreload = true) {
  stopPlayback();
  currentIdx = idx;
  renderPartButtons();

  const item = LISTENING_BANK[currentIdx];
  document.getElementById("lsContextTag").textContent = item.partLabel;
  document.getElementById("lsTitle").textContent = item.title;
  document.getElementById("lsInstructionNote").textContent = item.instruction;
  document.getElementById("lsProgressBar").style.width = "0%";
  document.getElementById("lsProgressText").textContent = "00:00 / 00:00";
  document.getElementById("lsSpeakerStatus").textContent = audioUrlCache[item.id]
    ? "✅ Аудио готово — нажми «▶ Включить аудио»"
    : "Нажми «▶ Включить аудио»";

  const visualBox = document.getElementById("lsVisualContainer");
  if (item.mapSvg) {
    visualBox.classList.remove("hidden");
    visualBox.innerHTML = item.mapSvg;
  } else {
    visualBox.classList.add("hidden");
    visualBox.innerHTML = "";
  }

  document.getElementById("lsScoreBar").classList.add("hidden");
  document.getElementById("lsTranscriptBox").classList.add("hidden");
  document.getElementById("lsTranscriptBtn").classList.add("hidden");
  document.getElementById("lsAiBox").classList.add("hidden");
  document.getElementById("lsAiExplainBtn").classList.add("hidden");

  renderQuestions();
  renderTranscript();

  const isListeningVisible = !document.getElementById("tab-listening").classList.contains("hidden");
  if (shouldPreload && isListeningVisible) {
    preloadListeningAudio();
  }
}

function extractOptionKey(opt) {
  const dot = opt.indexOf(".");
  return dot > 0 ? opt.slice(0, dot).trim() : opt.trim();
}

function renderQuestions() {
  const item = LISTENING_BANK[currentIdx];
  document.getElementById("lsQuestionsContainer").innerHTML = item.questions
    .map((q) => {
      if (q.type === "mcq") {
        const opts = q.options
          .map(
            (opt) => `
            <label class="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 cursor-pointer text-xs text-slate-200">
              <input type="radio" name="${q.id}" value="${escapeHtml(opt[0])}" class="mt-0.5 accent-indigo-500" />
              <span>${escapeHtml(opt)}</span>
            </label>`
          )
          .join("");
        return `
          <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
            <p class="text-sm font-medium text-slate-100 select-none">${escapeHtml(q.prompt)}</p>
            <div class="space-y-1.5">${opts}</div>
            <div id="ls_fb_${q.id}" class="hidden text-xs pt-1"></div>
          </div>`;
      }

      if (q.type === "select") {
        const opts = q.options
          .map((opt) => `<option value="${escapeHtml(extractOptionKey(opt))}">${escapeHtml(opt)}</option>`)
          .join("");
        return `
          <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
            <p class="text-sm font-medium text-slate-100 select-none">${escapeHtml(q.prompt)}</p>
            <select id="ls_sel_${q.id}" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500">
              <option value="">-- Выбери вариант --</option>
              ${opts}
            </select>
            <div id="ls_fb_${q.id}" class="hidden text-xs pt-1"></div>
          </div>`;
      }

      return `
        <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
          <p class="text-sm font-medium text-slate-100 select-none">${escapeHtml(q.prompt)}</p>
          <input type="text" id="ls_inp_${q.id}" placeholder="Введи точный ответ..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
          <div id="ls_fb_${q.id}" class="hidden text-xs pt-1"></div>
        </div>`;
    })
    .join("");
}

function renderTranscript() {
  const item = LISTENING_BANK[currentIdx];
  document.getElementById("lsTranscriptBox").innerHTML = item.script
    .map(
      (line) =>
        `<p><strong class="text-indigo-400">${escapeHtml(line.speaker)}:</strong> <span class="text-slate-200">${escapeHtml(line.text.replace(/<[^>]+>/g, ""))}</span></p>`
    )
    .join("");
}

async function startPlayback(onMissingApiKey) {
  const item = LISTENING_BANK[currentIdx];
  const strictMode = document.getElementById("lsStrictMode").checked;
  if (strictMode && playedOnceMap[item.id]) {
    alert("Включён строгий режим экзамена (запись проигрывается только 1 раз). Сними галочку сверху, чтобы переслушать.");
    return;
  }

  const playBtn = document.getElementById("lsPlayBtn");
  const stopBtn = document.getElementById("lsStopBtn");
  const statusEl = document.getElementById("lsSpeakerStatus");
  const audioEl = document.getElementById("lsAudioEl");

  playBtn.disabled = true;

  try {
    const url = await getOrCreateAudioPromise(item, (m) => (statusEl.textContent = m));
    audioEl.src = url;
    playedOnceMap[item.id] = true;
    stopBtn.disabled = false;
    statusEl.textContent = "Идёт воспроизведение (живые голоса)...";
    await audioEl.play();
  } catch (err) {
    playedOnceMap[item.id] = false;
    playBtn.disabled = false;
    stopBtn.disabled = true;
    if (err.message === "API_KEY_MISSING") {
      onMissingApiKey();
    } else {
      statusEl.textContent = "Ошибка TTS: " + err.message;
      alert("Не удалось синтезировать аудио: " + err.message);
    }
  }
}

function stopPlayback() {
  const audioEl = document.getElementById("lsAudioEl");
  if (audioEl) {
    audioEl.pause();
    audioEl.currentTime = 0;
  }
  document.getElementById("lsPlayBtn").disabled = false;
  document.getElementById("lsStopBtn").disabled = true;
}

async function generateNewListening(onMissingApiKey) {
  const box = document.getElementById("lsGenLoading");
  const txt = document.getElementById("lsGenLoadingText");
  const btn = document.getElementById("lsGenerateBtn");
  box.classList.remove("hidden");
  btn.disabled = true;

  const modes = [
    "Part 1 · Everyday Dialogue (booking, housing, or campus service with spelling & self-corrections)",
    "Part 3 · Academic Discussion (two students Speaker1 & Speaker2 discussing research)",
    "Part 4 · Academic Lecture (Lecturer explaining a science/urban/history topic)",
  ];
  const chosen = modes[Math.floor(Math.random() * modes.length)];

  try {
    const gen = await callGeminiJSON({
      systemInstruction: `Ты — автор официальных тестов IELTS Listening.
Создай новый реалистичный сценарий (${chosen}) из 6–8 коротких естественных реплик с дистракторами (самоисправлениями диктора, оговорками, перефразированием) и 5–6 вопросов (смесь gap_questions с точным 1 словом/числом и mcq_questions).
ВАЖНО:
- Если это диалог, используй строго два имени спикеров: "Speaker1" и "Speaker2".
- Если монолог/лекция, используй везде "Lecturer".
- В mcq_questions варианты должны начинаться с "A. ", "B. ", "C. ", а answer_letter — это "A", "B" или "C".
- В gap_questions ответ answer_word должен дословно звучать в скрипте!`,
      parts: [{ text: `Создай новое уникальное задание: ${chosen}.` }],
      responseSchema: GENERATE_LISTENING_SCHEMA,
      temperature: 0.75,
      onStatus: (m) => (txt.textContent = m),
    });

    const uid = `ls_gen_${Date.now()}`;
    const questions = [];
    let qNum = 1;

    (gen.gap_questions || []).forEach((q, idx) => {
      questions.push({
        id: `${uid}_g${idx}`,
        type: "gap",
        limitWords: 2,
        prompt: `${qNum++}. ${q.prompt}`,
        answer: [q.answer_word.trim().toLowerCase()],
      });
    });

    (gen.mcq_questions || []).forEach((q, idx) => {
      questions.push({
        id: `${uid}_m${idx}`,
        type: "mcq",
        prompt: `${qNum++}. ${q.prompt}`,
        options: q.options,
        answer: q.answer_letter.trim().toUpperCase(),
      });
    });

    LISTENING_BANK.push({
      id: uid,
      partLabel: gen.partLabel || "AI New Task",
      title: gen.title,
      instruction: gen.instruction || "Write NO MORE THAN TWO WORDS AND/OR A NUMBER.",
      script: gen.script,
      questions,
    });

    selectPart(LISTENING_BANK.length - 1, true);
  } catch (err) {
    if (err.message === "API_KEY_MISSING") onMissingApiKey();
    else alert("Ошибка генерации Listening: " + err.message);
  } finally {
    box.classList.add("hidden");
    btn.disabled = false;
  }
}

function estimateListeningBand(correct, total) {
  const scaled = Math.round((correct / total) * 40);
  if (scaled >= 39) return 9.0;
  if (scaled >= 37) return 8.5;
  if (scaled >= 35) return 8.0;
  if (scaled >= 32) return 7.5;
  if (scaled >= 30) return 7.0;
  if (scaled >= 26) return 6.5;
  if (scaled >= 23) return 6.0;
  if (scaled >= 18) return 5.5;
  if (scaled >= 16) return 5.0;
  return 4.5;
}

function checkAnswers() {
  const item = LISTENING_BANK[currentIdx];
  let correctCount = 0;
  lastWrongItems = [];

  item.questions.forEach((q) => {
    let userVal = "";
    if (q.type === "mcq") {
      const checked = document.querySelector(`input[name="${q.id}"]:checked`);
      userVal = checked ? checked.value : "";
    } else if (q.type === "select") {
      userVal = (document.getElementById(`ls_sel_${q.id}`)?.value || "").trim();
    } else {
      userVal = (document.getElementById(`ls_inp_${q.id}`)?.value || "").trim().toLowerCase().replace(/\s+/g, " ");
    }

    let isCorrect = false;
    let expectedLabel = "";

    if (q.type === "gap") {
      const wordCount = userVal ? userVal.split(" ").length : 0;
      isCorrect = wordCount > 0 && wordCount <= (q.limitWords || 2) && q.answer.includes(userVal);
      expectedLabel = q.answer[0];
    } else {
      isCorrect = userVal === q.answer;
      expectedLabel = q.answer;
    }

    const fb = document.getElementById(`ls_fb_${q.id}`);
    fb.classList.remove("hidden");
    if (isCorrect) {
      correctCount++;
      fb.className = "text-xs pt-1 text-emerald-400 font-medium";
      fb.textContent = "✅ Верно";
    } else {
      fb.className = "text-xs pt-1 text-rose-400 font-medium";
      fb.textContent = `❌ Неверно. Правильный ответ: ${expectedLabel}`;
      lastWrongItems.push({ prompt: q.prompt, userAnswer: userVal || "(пусто)", correctAnswer: expectedLabel });
    }
  });

  const band = estimateListeningBand(correctCount, item.questions.length);
  document.getElementById("lsScoreBar").classList.remove("hidden");
  document.getElementById("lsBandBadge").textContent = band.toFixed(1);
  document.getElementById("lsRawScore").textContent = `Результат: ${correctCount} из ${item.questions.length} (экв. ${Math.round((correctCount / item.questions.length) * 40)}/40)`;
  document.getElementById("lsTranscriptBtn").classList.remove("hidden");
  document.getElementById("lsAiExplainBtn").classList.toggle("hidden", lastWrongItems.length === 0);
}

async function explainTraps(onMissingApiKey) {
  if (!lastWrongItems.length) return;
  const item = LISTENING_BANK[currentIdx];
  const box = document.getElementById("lsAiBox");
  box.classList.remove("hidden");
  box.innerHTML = `<p class="text-indigo-300">Разбираю дистракторы и ловушки в аудио...</p>`;

  try {
    const transcript = item.script.map((s) => `${s.speaker}: ${s.text}`).join("\n");
    const data = await callGeminiJSON({
      systemInstruction:
        "Ты — преподаватель IELTS Listening. Объясни на русском, на какой ловушке (самокоррекции диктора, ориентире на карте, смене цифр/даты, синониме) ошибся кандидат, и приведи точную цитату из транскрипта.",
      parts: [{ text: `Транскрипт:\n${transcript}\n\nОшибки:\n${JSON.stringify(lastWrongItems, null, 2)}` }],
      responseSchema: LISTENING_EXPLAIN_SCHEMA,
    });

    box.innerHTML =
      `<h3 class="text-sm font-bold text-emerald-400 mb-2">🤖 Разбор ловушек экзамена</h3>` +
      (data.explanations || [])
        .map(
          (ex) => `
          <div class="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
            <p class="font-semibold text-white">${escapeHtml(ex.question_prompt)}</p>
            <p class="text-slate-300">${escapeHtml(ex.distractor_trap)}</p>
            <p class="text-xs font-mono text-emerald-300">🎧 Цитата: "${escapeHtml(ex.transcript_quote)}"</p>
          </div>`
        )
        .join("");
  } catch (err) {
    if (err.message === "API_KEY_MISSING") onMissingApiKey();
    else box.innerHTML = `<p class="text-rose-400">Ошибка: ${escapeHtml(err.message)}</p>`;
  }
}