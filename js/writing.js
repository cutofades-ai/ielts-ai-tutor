import { recordResult } from "./store.js";
import { WRITING_BANK } from "./bank.js";
import { OFFICIAL_CRITERIA } from "./criteria.js";
import { callGeminiJSON, escapeHtml, svgElementToPngBase64 } from "./gemini.js";

const WRITING_HINTS = {
  "Task 1": "💡 Academic Task 1 (20 мин, мин. 150 слов): обязателен Overview с главными трендами/контрастами, группировка данных и точные цифры с графика (без личного мнения!).",
  "Task 2": "💡 Task 2 (40 мин, мин. 250 слов, вес 2/3 балла): чёткая позиция, ответы на все части вопроса, 1 главная идея на абзац с объяснением и примером.",
};

const GENERATE_WRITING_SCHEMA = {
  type: "OBJECT",
  properties: {
    topic: { type: "STRING" },
    prompt: { type: "STRING" },
    svg: { type: "STRING" },
  },
  required: ["topic", "prompt", "svg"],
};

const WRITING_SCHEMA = {
  type: "OBJECT",
  properties: {
    is_valid_attempt: { type: "BOOLEAN" },
    nonsense_or_off_topic: { type: "BOOLEAN" },
    has_clear_overview: { type: "BOOLEAN" },
    relevance_verdict: { type: "STRING" },
    task_band: { type: "INTEGER" },
    coherence_band: { type: "INTEGER" },
    lexical_band: { type: "INTEGER" },
    grammar_band: { type: "INTEGER" },
    task_feedback: { type: "STRING" },
    coherence_feedback: { type: "STRING" },
    lexical_feedback: { type: "STRING" },
    grammar_feedback: { type: "STRING" },
    key_focus_summary: { type: "STRING" },
    mistake_patterns: { type: "ARRAY", items: { type: "STRING" } },
    corrections: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          original: { type: "STRING" },
          category: { type: "STRING" },
          explanation: { type: "STRING" },
          band_8_rewrite: { type: "STRING" },
        },
        required: ["original", "category", "explanation", "band_8_rewrite"],
      },
    },
    improved_paragraph: { type: "STRING" },
    homework: {
      type: "OBJECT",
      properties: {
        task_title: { type: "STRING" },
        instructions: { type: "STRING" },
      },
      required: ["task_title", "instructions"],
    },
  },
  required: [
    "is_valid_attempt", "nonsense_or_off_topic", "has_clear_overview", "relevance_verdict",
    "task_band", "coherence_band", "lexical_band", "grammar_band",
    "task_feedback", "coherence_feedback", "lexical_feedback", "grammar_feedback",
    "key_focus_summary", "mistake_patterns", "corrections", "improved_paragraph", "homework",
  ],
};

const pickSchema = (src, keys) => ({ type: "OBJECT", properties: Object.fromEntries(keys.map((k) => [k, src.properties[k]])), required: keys });
const WRITING_SCORE_SCHEMA = pickSchema(WRITING_SCHEMA, ["is_valid_attempt", "nonsense_or_off_topic", "has_clear_overview", "relevance_verdict", "task_band", "coherence_band", "lexical_band", "grammar_band", "task_feedback", "coherence_feedback", "lexical_feedback", "grammar_feedback", "key_focus_summary", "mistake_patterns"]);
const WRITING_DETAIL_SCHEMA = pickSchema(WRITING_SCHEMA, ["corrections", "improved_paragraph", "homework"]);

let currentTask = "Task 1";
let currentIdx = 0;
let timerInterval = null;
let timerRemaining = 1200;

export function initWriting({ onMissingApiKey }) {
  document.querySelectorAll(".wr-task-btn").forEach((btn) => {
    btn.addEventListener("click", () => selectTask(btn.dataset.wrTask));
  });

  document.getElementById("wrNextBtn").addEventListener("click", () => {
    const list = WRITING_BANK[currentTask] || [];
    currentIdx = (currentIdx + 1) % list.length;
    document.getElementById("wrResults").classList.add("hidden");
    renderTask();
  });

  document.getElementById("wrGenerateBtn").addEventListener("click", () => generateNewWriting(onMissingApiKey));
  document.getElementById("wrTimerBtn").addEventListener("click", toggleTimer);
  document.getElementById("wrEssayInput").addEventListener("input", updateWordCount);
  document.getElementById("wrAnalyzeBtn").addEventListener("click", () => submitWriting(onMissingApiKey));

  selectTask("Task 1");
}

async function generateNewWriting(onMissingApiKey) {
  const btn = document.getElementById("wrGenerateBtn");
  btn.disabled = true;
  btn.textContent = "⏳ Генерирую...";

  try {
    const gen = await callGeminiJSON({
      systemInstruction:
        currentTask === "Task 1"
          ? "Сгенерируй новое официальное задание IELTS Academic Writing Task 1 (Line Graph, Bar Chart или Table) и чистый валидный <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 340' width='640' height='340' style='background:#0f172a;font-family:sans-serif'> в тёмной теме (подписи #f8fafc/#cbd5e1, сетка #334155, чёткие цифры и легенда). Без markdown-обёрток, только чистый SVG-код в поле svg."
          : "Сгенерируй новое официальное эссе-задание IELTS Academic Writing Task 2 (Opinion, Discussion, Problem/Solution или Two-Part Question). Поле svg оставь пустой строкой ''.",
      parts: [{ text: `Создай уникальное задание IELTS Academic Writing ${currentTask}.` }],
      responseSchema: GENERATE_WRITING_SCHEMA,
      temperature: 0.85,
      poolKey: `writing:${currentTask}`,
    });

    const cleanSvg = currentTask === "Task 1" && (gen.svg || "").includes("<svg") ? gen.svg.trim() : "";
    WRITING_BANK[currentTask].push({
      topic: gen.topic,
      prompt: gen.prompt,
      svg: cleanSvg,
    });
    currentIdx = WRITING_BANK[currentTask].length - 1;
    document.getElementById("wrResults").classList.add("hidden");
    resetTimer();
    renderTask();
  } catch (err) {
    if (err.message === "API_KEY_MISSING") onMissingApiKey();
    else alert("Ошибка генерации Writing: " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "✨ Новое (AI)";
  }
}

function selectTask(task) {
  currentTask = task;
  currentIdx = 0;
  document.querySelectorAll(".wr-task-btn").forEach((btn) => {
    btn.className =
      btn.dataset.wrTask === task
        ? "wr-task-btn px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white"
        : "wr-task-btn px-4 py-2 rounded-lg text-sm font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700";
  });
  document.getElementById("wrHintBanner").textContent = WRITING_HINTS[task];
  document.getElementById("wrLabelTA").textContent = task === "Task 1" ? "Task Achievement (25%)" : "Task Response (25%)";
  document.getElementById("wrResults").classList.add("hidden");
  resetTimer();
  renderTask();
  updateWordCount();
}

function renderTask() {
  const list = WRITING_BANK[currentTask] || [];
  const item = list[currentIdx % list.length];
  if (!item) return;
  document.getElementById("wrTopicTag").textContent = item.topic;
  document.getElementById("wrPromptDisplay").textContent = item.prompt;

  const visualBox = document.getElementById("wrVisualContainer");
  if (item.svg) {
    visualBox.classList.remove("hidden");
    visualBox.innerHTML = item.svg;
  } else {
    visualBox.classList.add("hidden");
    visualBox.innerHTML = "";
  }
}

function getWordCount() {
  const text = document.getElementById("wrEssayInput").value.trim();
  return text ? text.split(/\s+/).length : 0;
}

function updateWordCount() {
  const words = getWordCount();
  const min = currentTask === "Task 1" ? 150 : 250;
  const el = document.getElementById("wrWordCount");
  el.textContent = `Слов: ${words} / мин. ${min}`;
  el.className =
    words >= min
      ? "text-xs font-mono px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300"
      : "text-xs font-mono px-2.5 py-1 rounded bg-slate-800 text-slate-300";
}

function resetTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  timerRemaining = currentTask === "Task 1" ? 1200 : 2400;
  renderTimer();
  document.getElementById("wrTimerBtn").textContent = "⏱ Старт";
}

function renderTimer() {
  const m = String(Math.floor(timerRemaining / 60)).padStart(2, "0");
  const s = String(timerRemaining % 60).padStart(2, "0");
  document.getElementById("wrTimer").textContent = `${m}:${s}`;
}

function toggleTimer() {
  if (timerInterval) {
    resetTimer();
    return;
  }
  document.getElementById("wrTimerBtn").textContent = "Сброс";
  timerInterval = setInterval(() => {
    timerRemaining--;
    renderTimer();
    if (timerRemaining <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      document.getElementById("wrTimer").textContent = "00:00";
    }
  }, 1000);
}

function clampStrictBand(val) {
  const n = Math.round(Number(val));
  if (Number.isNaN(n)) return 1;
  return Math.min(9, Math.max(0, n));
}

async function submitWriting(onMissingApiKey) {
  const essay = document.getElementById("wrEssayInput").value.trim();
  const words = getWordCount();
  if (words < 15) {
    alert("Напиши хотя бы 15 слов. Пустые или сверхкороткие ответы не принимаются.");
    return;
  }

  const loadingBox = document.getElementById("wrLoadingBox");
  const loadingText = document.getElementById("wrLoadingText");
  const btn = document.getElementById("wrAnalyzeBtn");

  loadingText.textContent = "Проверяю релевантность, данные графика, структуру и грамматику по критериям May 2023...";
  loadingBox.classList.remove("hidden");
  btn.disabled = true;

  try {
    const item = WRITING_BANK[currentTask][currentIdx % WRITING_BANK[currentTask].length];
    const criteria = currentTask === "Task 1" ? OFFICIAL_CRITERIA.writing1 : OFFICIAL_CRITERIA.writing2;

    const parts = [];
    if (currentTask === "Task 1") {
      const svgEl = document.querySelector("#wrVisualContainer svg");
      if (svgEl) {
        const pngB64 = await svgElementToPngBase64(svgEl);
        parts.push({ inlineData: { mimeType: "image/png", data: pngB64 } });
      }
    }

    const systemInstruction = `Ты — строгий, бескомпромиссный экзаменатор IELTS Academic Writing.
Твоя позиция по умолчанию — СКЕПТИЧЕСКАЯ: не ставь 6.0+ за слабый, поверхностный или неполный текст.

Официальные критерии (May 2023):
---
${criteria}
---

ЖЕСТКИЕ ПРАВИЛА ПРОТИВ ЗАВЫШЕНИЯ БАЛЛОВ:
1. СНАЧАЛА проверь валидность (is_valid_attempt, nonsense_or_off_topic):
   - Если текст — это бессмыслица, шутка, набор случайных слов, копипаст самого задания, текст не на английском языке или полностью не по теме задания:
     ставишь is_valid_attempt = false, nonsense_or_off_topic = true, а ВСЕ 4 оценки (TA/TR, CC, LR, GRA) ставишь 0, 1 или максимум 2!
2. Правила объёма и структуры:
   - Для Task 1 (цель 150 слов): сверяй цифры с картинкой! Если нет чёткого Overview — has_clear_overview = false, TA максимум 5! Если кандидат выдумывает цифры, которых нет на графике — TA максимум 4–5.
   - Для Task 2 (цель 250 слов): если не раскрыты все части вопроса (например, забыли одну сторону или своё мнение) — TR максимум 5!
   - Если в тексте простое перечисление общих фраз без примеров/аргументации и слабая грамматика — максимум 5.0–5.5.
3. Все объяснения, вердикт и домашку пиши на русском языке; цитаты, исправления и улучшенный абзац — на академическом английском.`;

    parts.push({
      text: `Тип задания: ${currentTask}\nЗадание:\n${item.prompt}\n\nФактическое количество слов: ${words}\n\nТекст кандидата:\n${essay}`,
    });

    const detailSystem = `Ты — преподаватель-экзаменатор IELTS Academic Writing. По тексту кандидата дай подробный разбор. Все пояснения и домашнее задание пиши на русском, исправления и улучшенный абзац — на академическом английском. В corrections выбери не более 5 самых важных ошибок (original — цитата из текста, category, explanation, band_8_rewrite). improved_paragraph — улучшенная версия одного абзаца кандидата уровня Band 8.`;
    const detailPromise = callGeminiJSON({
      systemInstruction: detailSystem,
      parts: [{ text: `Тип задания: ${currentTask}\nЗадание:\n${item.prompt}\n\nТекст кандидата:\n${essay}` }],
      responseSchema: WRITING_DETAIL_SCHEMA,
      temperature: 0.3,
      preferFast: true,
    }).catch(() => null);

    const result = await callGeminiJSON({
      systemInstruction,
      parts,
      responseSchema: WRITING_SCORE_SCHEMA,
      onStatus: (msg) => {
        loadingText.textContent = msg;
      },
    });

    result.task_band = clampStrictBand(result.task_band);
    result.coherence_band = clampStrictBand(result.coherence_band);
    result.lexical_band = clampStrictBand(result.lexical_band);
    result.grammar_band = clampStrictBand(result.grammar_band);

    const warnings = [];

    if (!result.is_valid_attempt || result.nonsense_or_off_topic) {
      result.task_band = Math.min(result.task_band, 2);
      result.coherence_band = Math.min(result.coherence_band, 2);
      result.lexical_band = Math.min(result.lexical_band, 2);
      result.grammar_band = Math.min(result.grammar_band, 2);
      warnings.push(`Текст признан недействительным / не по теме: ${result.relevance_verdict} (балл ограничен ≤ 2.0)`);
    } else if (currentTask === "Task 1") {
      if (words < 60) {
        result.task_band = Math.min(result.task_band, 2);
        result.coherence_band = Math.min(result.coherence_band, 3);
        warnings.push(`Критический недобор слов: ${words} из 150+ — балл TA ограничен до 2.`);
      } else if (words < 100) {
        result.task_band = Math.min(result.task_band, 4);
        warnings.push(`Сильный недобор слов: ${words} из 150+ — балл TA ограничен до 4.`);
      } else if (words < 140) {
        result.task_band = Math.min(result.task_band, 5);
        warnings.push(`Ниже минимального порога 150 слов (${words}) — балл TA ограничен до 5.`);
      }
      if (!result.has_clear_overview) {
        result.task_band = Math.min(result.task_band, 5);
        warnings.push("Отсутствует чёткий Overview (общий обзор трендов) — по правилам IELTS May 2023 TA не может быть выше 5.");
      }
    } else {
      if (words < 80) {
        result.task_band = Math.min(result.task_band, 2);
        result.coherence_band = Math.min(result.coherence_band, 3);
        warnings.push(`Критический недобор слов: ${words} из 250+ — балл TR ограничен до 2.`);
      } else if (words < 150) {
        result.task_band = Math.min(result.task_band, 4);
        warnings.push(`Сильный недобор слов: ${words} из 250+ — балл TR ограничен до 4.`);
      } else if (words < 235) {
        result.task_band = Math.min(result.task_band, 5);
        warnings.push(`Ниже минимального порога 250 слов (${words}) — балл TR ограничен до 5.`);
      }
    }

    const avg = (result.task_band + result.coherence_band + result.lexical_band + result.grammar_band) / 4;
    result.overall_band = Math.floor(avg * 2) / 2;
    result.word_count = words;
    result.warnings = warnings;

    result.detail_pending = true;
    renderResults(result);
    recordResult("writing", result.overall_band, { words }, 1);
    detailPromise.then((d) => {
      result.detail_pending = false;
      result.corrections = d?.corrections || [];
      result.improved_paragraph = d?.improved_paragraph || "Не удалось подготовить улучшенный вариант. Нажмите «Проверить» ещё раз, если он нужен.";
      result.homework = d?.homework || {};
      renderResults(result, { scroll: false });
    });
  } catch (err) {
    if (err.message === "API_KEY_MISSING") onMissingApiKey();
    else alert("Ошибка: " + err.message);
  } finally {
    loadingBox.classList.add("hidden");
    btn.disabled = false;
  }
}

function renderResults(data, opts = {}) {
  const sec = document.getElementById("wrResults");
  sec.classList.remove("hidden");

  document.getElementById("wrResOverall").textContent = data.overall_band.toFixed(1);
  document.getElementById("wrResWordsBadge").textContent = `${data.word_count} слов`;
  document.getElementById("wrResTA").textContent = data.task_band;
  document.getElementById("wrResCC").textContent = data.coherence_band;
  document.getElementById("wrResLR").textContent = data.lexical_band;
  document.getElementById("wrResGRA").textContent = data.grammar_band;

  document.getElementById("wrDescTA").textContent = data.task_feedback;
  document.getElementById("wrDescCC").textContent = data.coherence_feedback;
  document.getElementById("wrDescLR").textContent = data.lexical_feedback;
  document.getElementById("wrDescGRA").textContent = data.grammar_feedback;

  const warningsBox = document.getElementById("wrWarningsBox");
  if (data.warnings?.length) {
    warningsBox.classList.remove("hidden");
    document.getElementById("wrWarningsList").innerHTML = data.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join("");
  } else {
    warningsBox.classList.add("hidden");
  }

  document.getElementById("wrResFocus").textContent = `${data.relevance_verdict} ${data.key_focus_summary}`;
  document.getElementById("wrResPatterns").innerHTML = (data.mistake_patterns || [])
    .map((p) => `<span class="text-xs px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30"># ${escapeHtml(p)}</span>`)
    .join("");

  document.getElementById("wrHwTitle").textContent = data.homework?.task_title || "";
  document.getElementById("wrHwInstructions").textContent = data.homework?.instructions || "";
  document.getElementById("wrImprovedSample").textContent = data.detail_pending ? "⏳ Готовлю улучшенный вариант…" : data.improved_paragraph || "";

  document.getElementById("wrListCorrections").innerHTML = data.detail_pending ? `<p class="text-xs text-slate-400">⏳ Готовлю подробный разбор ошибок…</p>` : (data.corrections || []).length
    ? data.corrections.map((c) => `
      <div class="p-3 rounded-xl bg-slate-950 border border-slate-800">
        <div class="text-xs text-slate-400 mb-1">${escapeHtml(c.category)}</div>
        <p class="text-xs text-rose-300 line-through mb-1">${escapeHtml(c.original)}</p>
        <p class="text-xs text-slate-400 mb-1.5">${escapeHtml(c.explanation)}</p>
        <p class="text-xs text-emerald-300 font-medium">✅ ${escapeHtml(c.band_8_rewrite)}</p>
      </div>`).join("")
    : `<p class="text-xs text-slate-400">Существенных ошибок не найдено!</p>`;

  if (opts.scroll !== false) sec.scrollIntoView({ behavior: "smooth" });
}