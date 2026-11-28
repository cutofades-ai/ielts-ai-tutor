import { READING_BANK } from "./bank.js";
import { callGeminiJSON, escapeHtml } from "./gemini.js";

const READING_EXPLAIN_SCHEMA = {
  type: "OBJECT",
  properties: {
    explanations: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          question_prompt: { type: "STRING" },
          why_correct: { type: "STRING" },
          evidence_quote: { type: "STRING" },
        },
        required: ["question_prompt", "why_correct", "evidence_quote"],
      },
    },
  },
  required: ["explanations"],
};

const GENERATE_READING_SCHEMA = {
  type: "OBJECT",
  properties: {
    label: { type: "STRING" },
    title: { type: "STRING" },
    wordBank: { type: "STRING" },
    paragraphs: { type: "ARRAY", items: { type: "STRING" } },
    tfng_questions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          prompt: { type: "STRING" },
          answer: { type: "STRING" },
          mode: { type: "STRING" },
        },
        required: ["prompt", "answer", "mode"],
      },
    },
    select_questions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          prompt: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" } },
          answer_prefix: { type: "STRING" },
        },
        required: ["prompt", "options", "answer_prefix"],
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
  },
  required: ["label", "title", "wordBank", "paragraphs", "tfng_questions", "select_questions", "mcq_questions", "gap_questions"],
};

let currentIdx = 0;
let timerInterval = null;
let timerRemaining = 1200;
let lastWrongItems = [];
let autoHighlightMode = false;
let floatBtn = null;

export function initReading({ onMissingApiKey }) {
  renderPassageButtons();
  createFloatingHighlighter();

  document.getElementById("rdPassageButtons").addEventListener("click", (e) => {
    const btn = e.target.closest(".rd-pass-btn");
    if (btn) selectPassage(Number(btn.dataset.rdIdx));
  });

  document.getElementById("rdGenerateBtn").addEventListener("click", () => generateNewReading(onMissingApiKey));
  document.getElementById("rdTimerBtn").addEventListener("click", toggleTimer);
  document.getElementById("rdClearHlBtn").addEventListener("click", () => {
    hideFloatBtn();
    renderPassageText();
  });
  document.getElementById("rdSubmitBtn").addEventListener("click", checkAnswers);
  document.getElementById("rdAiExplainBtn").addEventListener("click", () => explainWrongWithAI(onMissingApiKey));

  // Умная кнопка маркера: если текст уже выделен — красит сразу, иначе включает/выключает авто-маркер
  const hlBtn = document.getElementById("rdHighlightBtn");
  hlBtn.addEventListener("mousedown", (e) => e.preventDefault());
  hlBtn.addEventListener("click", () => {
    const sel = window.getSelection();
    const passageBox = document.getElementById("rdPassageContent");
    if (sel && !sel.isCollapsed && sel.rangeCount > 0 && passageBox.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      highlightSelection();
      hideFloatBtn();
      return;
    }
    autoHighlightMode = !autoHighlightMode;
    updateHighlightToggleUI();
  });

  const passageBox = document.getElementById("rdPassageContent");

  // Автовыделение или всплывающая кнопка у курсора
  passageBox.addEventListener("mouseup", () => {
    setTimeout(() => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        hideFloatBtn();
        return;
      }
      const range = sel.getRangeAt(0);
      if (!passageBox.contains(range.commonAncestorContainer)) {
        hideFloatBtn();
        return;
      }
      if (autoHighlightMode) {
        highlightSelection();
        hideFloatBtn();
      } else {
        showFloatBtnAtRange(range);
      }
    }, 10);
  });

  // Снятие отдельного выделения по клику на жёлтый фрагмент
  passageBox.addEventListener("click", (e) => {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) return;
    const mark = e.target.closest("mark.ielts-hl");
    if (mark) {
      unwrapMark(mark);
      hideFloatBtn();
    }
  });

  document.addEventListener("mousedown", (e) => {
    if (floatBtn && !floatBtn.contains(e.target) && !passageBox.contains(e.target)) {
      hideFloatBtn();
    }
  });
  passageBox.parentElement?.addEventListener("scroll", hideFloatBtn);

  updateHighlightToggleUI();
  selectPassage(0);
}

function createFloatingHighlighter() {
  if (document.getElementById("rdFloatHlBtn")) return;
  floatBtn = document.createElement("button");
  floatBtn.id = "rdFloatHlBtn";
  floatBtn.type = "button";
  floatBtn.textContent = "🖍 Выделить";
  floatBtn.className =
    "fixed z-50 hidden px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-bold text-xs shadow-xl border border-amber-200 cursor-pointer hover:bg-amber-300 transition";
  floatBtn.addEventListener("mousedown", (e) => e.preventDefault());
  floatBtn.addEventListener("click", () => {
    highlightSelection();
    hideFloatBtn();
  });
  document.body.appendChild(floatBtn);
}

function showFloatBtnAtRange(range) {
  if (!floatBtn) return;
  const rect = range.getBoundingClientRect();
  if (!rect || (rect.width === 0 && rect.height === 0)) {
    hideFloatBtn();
    return;
  }
  floatBtn.classList.remove("hidden");
  const left = Math.max(12, Math.min(window.innerWidth - 110, rect.left + rect.width / 2 - 46));
  const top = Math.max(12, rect.top - 38);
  floatBtn.style.left = `${left}px`;
  floatBtn.style.top = `${top}px`;
}

function hideFloatBtn() {
  if (floatBtn) floatBtn.classList.add("hidden");
}

function updateHighlightToggleUI() {
  const btn = document.getElementById("rdHighlightBtn");
  if (!btn) return;
  if (autoHighlightMode) {
    btn.textContent = "🖍 Маркер: ВКЛ";
    btn.className =
      "px-3 py-2 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold border border-amber-300 shadow-md shadow-amber-500/20 transition";
  } else {
    btn.textContent = "🖍 Маркер";
    btn.className =
      "px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-xs font-medium border border-amber-500/30 transition";
  }
}

function unwrapMark(mark) {
  const parent = mark.parentNode;
  if (!parent) return;
  while (mark.firstChild) {
    parent.insertBefore(mark.firstChild, mark);
  }
  parent.removeChild(mark);
  parent.normalize();
}

function highlightSelection() {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;

  const passageBox = document.getElementById("rdPassageContent");
  const range = sel.getRangeAt(0);
  if (!passageBox.contains(range.commonAncestorContainer)) return;

  const walker = document.createTreeWalker(passageBox, NodeFilter.SHOW_TEXT);
  const slices = [];
  let node;

  while ((node = walker.nextNode())) {
    if (!node.nodeValue) continue;
    if (node.parentElement?.closest("[data-no-hl]")) continue;
    if (node.parentElement?.closest("mark.ielts-hl")) continue;
    if (!range.intersectsNode(node)) continue;

    const len = node.nodeValue.length;
    const start = range.comparePoint(node, 0) === -1 ? range.startOffset : 0;
    const end = range.comparePoint(node, len) === 1 ? range.endOffset : len;

    if (end > start && node.nodeValue.slice(start, end).trim().length > 0) {
      slices.push({ node, start, end });
    }
  }

  for (const { node: textNode, start, end } of slices) {
    const val = textNode.nodeValue;
    const frag = document.createDocumentFragment();
    if (start > 0) frag.appendChild(document.createTextNode(val.slice(0, start)));

    const mark = document.createElement("mark");
    mark.className = "ielts-hl cursor-pointer hover:bg-amber-400/50 transition";
    mark.title = "Нажми, чтобы снять выделение";
    mark.textContent = val.slice(start, end);
    frag.appendChild(mark);

    if (end < val.length) frag.appendChild(document.createTextNode(val.slice(end)));
    textNode.parentNode.replaceChild(frag, textNode);
  }

  sel.removeAllRanges();
}

function renderPassageButtons() {
  document.getElementById("rdPassageButtons").innerHTML = READING_BANK.map(
    (p, idx) =>
      `<button data-rd-idx="${idx}" class="rd-pass-btn px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold ${
        idx === currentIdx ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
      }">${escapeHtml(p.label)}</button>`
  ).join("");
}

function selectPassage(idx) {
  currentIdx = idx;
  hideFloatBtn();
  renderPassageButtons();
  document.getElementById("rdScoreBar").classList.add("hidden");
  document.getElementById("rdAiBox").classList.add("hidden");
  document.getElementById("rdAiExplainBtn").classList.add("hidden");
  lastWrongItems = [];

  resetTimer();
  renderPassageText();
  renderQuestions();
}

function renderPassageText() {
  const p = READING_BANK[currentIdx];
  document.getElementById("rdPassageLabel").textContent = p.label;
  document.getElementById("rdPassageTitle").textContent = p.title;
  document.getElementById("rdPassageContent").innerHTML = p.paragraphs
    .map(
      (para, i) =>
        `<p><span data-no-hl="1" class="text-indigo-400 font-bold mr-1.5 select-none">${String.fromCharCode(65 + i)}.</span>${escapeHtml(para)}</p>`
    )
    .join("");
}

function extractOptionKey(opt) {
  const dot = opt.indexOf(".");
  return dot > 0 ? opt.slice(0, dot).trim() : opt.trim();
}

function renderQuestions() {
  const p = READING_BANK[currentIdx];
  const container = document.getElementById("rdQuestionsContainer");
  const bankBanner = p.wordBank
    ? `<div class="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-xs font-mono text-indigo-200">${escapeHtml(p.wordBank)}</div>`
    : "";

  container.innerHTML =
    bankBanner +
    p.questions
      .map((q) => {
        if (q.type === "tfng" || q.type === "mcq") {
          const opts = q.options
            .map(
              (opt) => `
              <label class="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 cursor-pointer text-xs text-slate-200">
                <input type="radio" name="${q.id}" value="${escapeHtml(q.type === "mcq" ? opt[0] : opt)}" class="mt-0.5 accent-indigo-500" />
                <span>${escapeHtml(opt)}</span>
              </label>`
            )
            .join("");
          return `
            <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
              <p class="text-sm font-medium text-slate-100 select-none">${escapeHtml(q.prompt)}</p>
              <div class="space-y-1.5">${opts}</div>
              <div id="fb_${q.id}" class="hidden text-xs pt-1"></div>
            </div>`;
        }

        if (q.type === "select") {
          const opts = q.options
            .map((opt) => `<option value="${escapeHtml(extractOptionKey(opt))}">${escapeHtml(opt)}</option>`)
            .join("");
          return `
            <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
              <p class="text-sm font-medium text-slate-100 select-none">${escapeHtml(q.prompt)}</p>
              <select id="sel_${q.id}" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500">
                <option value="">-- Выбери вариант --</option>
                ${opts}
              </select>
              <div id="fb_${q.id}" class="hidden text-xs pt-1"></div>
            </div>`;
        }

        return `
          <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
            <p class="text-sm font-medium text-slate-100 select-none">${escapeHtml(q.prompt)}</p>
            <input type="text" id="inp_${q.id}" placeholder="Введи ответ..." class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500" />
            <div id="fb_${q.id}" class="hidden text-xs pt-1"></div>
          </div>`;
      })
      .join("");
}

async function generateNewReading(onMissingApiKey) {
  const box = document.getElementById("rdGenLoading");
  const txt = document.getElementById("rdGenLoadingText");
  const btn = document.getElementById("rdGenerateBtn");
  box.classList.remove("hidden");
  btn.disabled = true;

  const topics = ["Marine Biology", "Behavioural Economics", "Ancient Architecture", "Linguistics", "Materials Science", "Renewable Grids", "Cognitive Psychology", "Botany"];
  const topic = topics[Math.floor(Math.random() * topics.length)];

  try {
    const gen = await callGeminiJSON({
      systemInstruction: `Ты — автор официальных тестов IELTS Academic Reading.
Сгенерируй абсолютно новый академический текст из 4 содержательных абзацев (стиль научных журналов, без заголовков внутри текста) и ровно 8–9 разнообразных вопросов:
- 2 вопроса tfng (TRUE/FALSE/NOT GIVEN или YES/NO/NOT GIVEN, mode = 'TFNG' или 'YNNG')
- 3 вопроса select (например, Matching Headings с префиксами 'i. ...', 'ii. ...', 'iii. ...', 'iv. ...' или Summary Word Bank 'A. ...', 'B. ...')
- 2 вопроса mcq (варианты 'A. ...', 'B. ...', 'C. ...', answer_letter = 'A'/'B'/'C')
- 2 вопроса gap (ONE WORD ONLY, точное слово из текста, ответ answer_word — ровно 1 слово!)
ВАЖНО: для select_questions каждый вариант в options должен начинаться с ключа и точки (например "i. Title..." или "A. Option..."), а answer_prefix должен точно совпадать с ключом ("i" или "A").`,
      parts: [{ text: `Тема нового Reading текста: ${topic}. Уровень: IELTS Academic Band 7–8.5.` }],
      responseSchema: GENERATE_READING_SCHEMA,
      temperature: 0.7,
      onStatus: (m) => (txt.textContent = m),
    });

    const uid = `gen_${Date.now()}`;
    const questions = [];
    let qNum = 1;

    (gen.select_questions || []).forEach((q, idx) => {
      questions.push({
        id: `${uid}_s${idx}`,
        type: "select",
        prompt: `${qNum++}. ${q.prompt}`,
        options: q.options,
        answer: q.answer_prefix.trim(),
      });
    });

    (gen.tfng_questions || []).forEach((q, idx) => {
      const opts = q.mode === "YNNG" ? ["YES", "NO", "NOT GIVEN"] : ["TRUE", "FALSE", "NOT GIVEN"];
      questions.push({
        id: `${uid}_t${idx}`,
        type: "tfng",
        prompt: `${qNum++}. ${q.prompt}`,
        options: opts,
        answer: q.answer.trim().toUpperCase(),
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

    (gen.gap_questions || []).forEach((q, idx) => {
      questions.push({
        id: `${uid}_g${idx}`,
        type: "gap",
        limitWords: 1,
        prompt: `${qNum++}. (ONE WORD ONLY) ${q.prompt}`,
        answer: [q.answer_word.trim().toLowerCase()],
      });
    });

    READING_BANK.push({
      id: uid,
      label: `${READING_BANK.length + 1} · ${gen.label || topic}`,
      title: gen.title,
      wordBank: gen.wordBank || "",
      paragraphs: gen.paragraphs,
      questions,
    });

    selectPassage(READING_BANK.length - 1);
  } catch (err) {
    if (err.message === "API_KEY_MISSING") onMissingApiKey();
    else alert("Ошибка генерации Reading: " + err.message);
  } finally {
    box.classList.add("hidden");
    btn.disabled = false;
  }
}

function resetTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  timerRemaining = 1200;
  renderTimer();
  document.getElementById("rdTimerBtn").textContent = "⏱ Старт";
}

function renderTimer() {
  const m = String(Math.floor(timerRemaining / 60)).padStart(2, "0");
  const s = String(timerRemaining % 60).padStart(2, "0");
  document.getElementById("rdTimer").textContent = `${m}:${s}`;
}

function toggleTimer() {
  if (timerInterval) {
    resetTimer();
    return;
  }
  document.getElementById("rdTimerBtn").textContent = "Сброс";
  timerInterval = setInterval(() => {
    timerRemaining--;
    renderTimer();
    if (timerRemaining <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }, 1000);
}

function estimateReadingBand(correct, total) {
  const scaled = Math.round((correct / total) * 40);
  if (scaled >= 39) return 9.0;
  if (scaled >= 37) return 8.5;
  if (scaled >= 35) return 8.0;
  if (scaled >= 33) return 7.5;
  if (scaled >= 30) return 7.0;
  if (scaled >= 27) return 6.5;
  if (scaled >= 23) return 6.0;
  if (scaled >= 19) return 5.5;
  if (scaled >= 15) return 5.0;
  return 4.5;
}

function checkAnswers() {
  const p = READING_BANK[currentIdx];
  let correctCount = 0;
  lastWrongItems = [];

  p.questions.forEach((q) => {
    let userVal = "";
    if (q.type === "tfng" || q.type === "mcq") {
      const checked = document.querySelector(`input[name="${q.id}"]:checked`);
      userVal = checked ? checked.value : "";
    } else if (q.type === "select") {
      userVal = (document.getElementById(`sel_${q.id}`)?.value || "").trim();
    } else {
      userVal = (document.getElementById(`inp_${q.id}`)?.value || "").trim().toLowerCase();
    }

    let isCorrect = false;
    if (q.type === "gap") {
      const wordCount = userVal ? userVal.split(/\s+/).length : 0;
      isCorrect = wordCount > 0 && wordCount <= q.limitWords && q.answer.includes(userVal);
    } else {
      isCorrect = userVal === q.answer;
    }

    const fb = document.getElementById(`fb_${q.id}`);
    fb.classList.remove("hidden");
    if (isCorrect) {
      correctCount++;
      fb.className = "text-xs pt-1 text-emerald-400 font-medium";
      fb.textContent = "✅ Верно";
    } else {
      const expected = Array.isArray(q.answer) ? q.answer.join(" / ") : q.answer;
      fb.className = "text-xs pt-1 text-rose-400 font-medium";
      fb.textContent = `❌ Неверно. Правильный ответ: ${expected}`;
      lastWrongItems.push({ prompt: q.prompt, userAnswer: userVal || "(пусто)", correctAnswer: expected });
    }
  });

  const band = estimateReadingBand(correctCount, p.questions.length);
  document.getElementById("rdScoreBar").classList.remove("hidden");
  document.getElementById("rdBandBadge").textContent = band.toFixed(1);
  document.getElementById("rdRawScore").textContent = `Результат: ${correctCount} из ${p.questions.length} (экв. ${Math.round((correctCount / p.questions.length) * 40)}/40)`;
  document.getElementById("rdAiExplainBtn").classList.toggle("hidden", lastWrongItems.length === 0);
}

async function explainWrongWithAI(onMissingApiKey) {
  if (!lastWrongItems.length) return;
  const p = READING_BANK[currentIdx];
  const aiBox = document.getElementById("rdAiBox");
  const aiContent = document.getElementById("rdAiContent");
  aiBox.classList.remove("hidden");
  aiContent.innerHTML = `<p class="text-indigo-300">Анализирую текст и готовлю объяснение твоих ошибок...</p>`;

  try {
    const data = await callGeminiJSON({
      systemInstruction:
        "Ты — преподаватель IELTS Academic Reading. Для каждой ошибки кандидата найди точную цитату в тексте и кратко на русском объясни, почему верный ответ именно такой.",
      parts: [{ text: `Текст:\n${p.paragraphs.join("\n\n")}\n\nОшибки:\n${JSON.stringify(lastWrongItems, null, 2)}` }],
      responseSchema: READING_EXPLAIN_SCHEMA,
    });

    aiContent.innerHTML = (data.explanations || [])
      .map(
        (ex) => `
        <div class="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
          <p class="font-semibold text-white">${escapeHtml(ex.question_prompt)}</p>
          <p class="text-slate-300">${escapeHtml(ex.why_correct)}</p>
          <p class="text-xs font-mono text-emerald-300">📌 Цитата: "${escapeHtml(ex.evidence_quote)}"</p>
        </div>`
      )
      .join("");
  } catch (err) {
    if (err.message === "API_KEY_MISSING") onMissingApiKey();
    else aiContent.innerHTML = `<p class="text-rose-400">Ошибка: ${escapeHtml(err.message)}</p>`;
  }
}