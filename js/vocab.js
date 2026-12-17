import { callGeminiJSON, escapeHtml } from "./gemini.js";
import { getProfile, logActivity } from "./store.js";
import { SECTIONS } from "./vocabdata.js";

const KEY = "ielts_vocab_v1";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const save = (v) => localStorage.setItem(KEY, JSON.stringify(v));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = (s) => s.trim().toLowerCase();

export function schedule(c, g) {
  let { interval = 0, ease = 2.5, reps = 0 } = c;
  if (g === 0) { reps = 0; interval = 1; ease = Math.max(1.3, ease - 0.2); }
  else {
    reps++;
    if (reps === 1) interval = 1; else if (reps === 2) interval = 3;
    else interval = Math.round(interval * ease * (g === 1 ? 0.8 : g === 3 ? 1.3 : 1));
    ease = Math.max(1.3, ease + (g === 1 ? -0.15 : g === 3 ? 0.15 : 0));
  }
  return { interval, ease, reps, next: Date.now() + interval * 864e5 };
}

const WORDS_SCHEMA = {
  type: "OBJECT",
  properties: { words: { type: "ARRAY", items: { type: "OBJECT", properties: { word: { type: "STRING" }, tr: { type: "STRING" }, ex: { type: "STRING" } }, required: ["word", "tr", "ex"] } } },
  required: ["words"],
};
const EX_SCHEMA = { type: "OBJECT", properties: { ex: { type: "STRING" } }, required: ["ex"] };
const CLOZE_SCHEMA = {
  type: "OBJECT",
  properties: { text: { type: "STRING" }, answers: { type: "ARRAY", items: { type: "STRING" } } },
  required: ["text", "answers"],
};
const CHECK_SCHEMA = {
  type: "OBJECT",
  properties: { ok: { type: "BOOLEAN" }, corrected: { type: "STRING" }, comment: { type: "STRING" } },
  required: ["ok", "corrected", "comment"],
};

export function initVocab({ onMissingApiKey }) {
  const root = document.getElementById("tab-vocab");
  let view = "deck";            // deck | sections | section
  let secId = null;
  let mode = null;              // null | quiz | apply
  let showAns = false, msg = "", busy = false;
  let quiz = null, cloze = null, clozeRes = null, sentRes = null;

  const btn = "px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs border border-slate-700";
  const btnP = "px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold";
  const input = "bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm";

  const speak = (t) => {
    if (!("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(t); u.lang = "en-GB"; speechSynthesis.cancel(); speechSynthesis.speak(u);
  };
  const inDeck = (words, w) => words.find((x) => norm(x.word) === norm(w));
  const mk = (word, tr, sec) => ({ id: uid(), word, tr, ex: "", sec: sec || "", interval: 0, ease: 2.5, reps: 0, next: Date.now() });
  const fail = (e) => { if (e.message === "API_KEY_MISSING") onMissingApiKey(); else msg = "Ошибка: " + e.message; };

  function addSection(sec) {
    const words = load();
    let n = 0;
    sec.words.forEach(([w, tr]) => { if (!inDeck(words, w)) { words.push(mk(w, tr, sec.id)); n++; } });
    save(words);
    return n;
  }

  function header() {
    const due = load().filter((w) => w.next <= Date.now()).length;
    const tab = (v, label) => `<button data-view="${v}" class="px-4 py-2 rounded-lg text-sm font-semibold ${view === v || (v === "sections" && view === "section") ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}">${label}</button>`;
    return `<div class="flex flex-wrap items-center gap-2">${tab("deck", `🔁 Повторение (${due})`)}${tab("sections", `📂 Разделы (${SECTIONS.length})`)}<span class="text-xs text-slate-400 ml-auto">${escapeHtml(msg)}</span></div>`;
  }

  function renderDeck() {
    const words = load();
    const due = words.filter((w) => w.next <= Date.now()).sort((a, b) => a.next - b.next);
    const c = due[0];
    const sec = c && SECTIONS.find((s) => s.id === c.sec);
    return `
      ${c ? `<div class="p-5 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-center">
          ${sec ? `<div class="text-xs text-slate-500">${escapeHtml(sec.title)}</div>` : ""}
          <div class="text-3xl font-semibold text-white">${escapeHtml(c.word)} <button id="vSpeak" class="text-lg">🔊</button></div>
          ${showAns ? `<div class="text-lg text-emerald-300">${escapeHtml(c.tr)}</div>
            ${c.ex ? `<div class="text-sm italic text-slate-400">${escapeHtml(c.ex)}</div>` : `<button id="vExample" class="${btn}">💬 Пример (AI)</button>`}
            <div class="flex justify-center gap-2 pt-2">${["Снова", "Трудно", "Хорошо", "Легко"].map((l, i) => `<button data-g="${i}" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm">${l}</button>`).join("")}</div>`
            : `<button id="vShow" class="${btnP} text-sm">Показать ответ</button>`}
        </div>` : `<p class="text-sm text-slate-400">${words.length ? "На сегодня всё повторено. 🎉 Добавьте новые слова из разделов." : "Колода пуста. Откройте «Разделы» и добавьте слова в колоду."}</p>`}
      <details class="text-sm"><summary class="cursor-pointer text-slate-300">Добавить своё слово или слова по теме (AI)</summary>
        <div class="grid sm:grid-cols-3 gap-2 mt-2">
          <input id="vWord" placeholder="Word" class="${input}"/><input id="vTr" placeholder="Перевод" class="${input}"/><input id="vEx" placeholder="Пример" class="${input}"/>
        </div>
        <div class="flex flex-wrap gap-2 mt-2"><button id="vAdd" class="${btn}">+ Добавить</button>
          <input id="vTopic" placeholder="Тема для AI (например, tourism)" class="${input} text-xs"/><button id="vAi" ${busy ? "disabled" : ""} class="${btnP}">🤖 10 слов по теме</button></div>
      </details>
      ${words.length ? `<details class="text-xs text-slate-300"><summary class="cursor-pointer">Вся колода (${words.length})</summary>
        <div class="mt-2 max-h-64 overflow-y-auto custom-scroll space-y-1">${words.map((w) => `<div class="flex justify-between gap-2 p-1.5 rounded bg-slate-950"><span><b>${escapeHtml(w.word)}</b> — ${escapeHtml(w.tr)}</span><button data-del="${w.id}" class="text-rose-400">✕</button></div>`).join("")}</div></details>` : ""}`;
  }

  function renderSections() {
    const words = load();
    return `<div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">${SECTIONS.map((s) => {
      const have = s.words.filter(([w]) => inDeck(words, w)).length;
      const learned = s.words.filter(([w]) => (inDeck(words, w)?.reps || 0) >= 3).length;
      return `<button data-sec="${s.id}" class="text-left p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500">
        <div class="text-sm font-semibold text-white">${escapeHtml(s.title)}</div>
        <div class="text-xs text-slate-400">${s.words.length} слов · в колоде ${have} · выучено ${learned}</div>
        <div class="h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden"><div class="h-full bg-emerald-500" style="width:${Math.round((learned / s.words.length) * 100)}%"></div></div></button>`;
    }).join("")}</div>`;
  }

  function renderSection() {
    const s = SECTIONS.find((x) => x.id === secId);
    const words = load();
    const fresh = s.words.filter(([w]) => !inDeck(words, w)).length;
    let body = "";
    if (mode === "quiz" && quiz) body = renderQuiz(s);
    else if (mode === "apply") body = renderApply(s);
    else body = `<div class="grid sm:grid-cols-2 gap-1.5">${s.words.map(([w, tr], i) => `<div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-950 border border-slate-800 text-sm">
        <span><button data-say="${escapeHtml(w)}" class="mr-1">🔊</button><b class="text-white">${escapeHtml(w)}</b> — <span class="text-slate-300">${escapeHtml(tr)}</span></span>
        ${inDeck(words, w) ? `<span class="text-emerald-400 text-xs">✓</span>` : `<button data-addw="${i}" class="text-xs text-indigo-300">＋</button>`}</div>`).join("")}</div>`;
    return `
      <div class="flex flex-wrap items-center gap-2">
        <button id="vBack" class="${btn}">← Разделы</button>
        <h3 class="text-lg font-bold text-white mr-auto">${escapeHtml(s.title)}</h3>
        <button id="vAddAll" class="${btnP}">➕ В колоду (${fresh})</button>
        <button id="vQuiz" class="${btn}">📝 Тест</button>
        <button id="vApply" class="${btn}">✍️ Применение</button>
      </div>${body}`;
  }

  function newQuiz(s) {
    const pool = shuffle(s.words).slice(0, 10);
    quiz = {
      i: 0, score: 0, wrong: [], done: false, pick: null,
      qs: pool.map(([w, tr]) => {
        const rev = Math.random() < 0.5;
        const others = shuffle(s.words.filter(([x]) => x !== w)).slice(0, 3).map((p) => (rev ? p[0] : p[1]));
        return { w, tr, prompt: rev ? tr : w, answer: rev ? w : tr, options: shuffle([rev ? w : tr, ...others]) };
      }),
    };
  }

  function renderQuiz(s) {
    if (quiz.done) {
      return `<div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
        <div class="text-lg font-semibold text-white">Результат: ${quiz.score} из ${quiz.qs.length}</div>
        ${quiz.wrong.length ? `<p class="text-sm text-slate-300">Ошибки добавлены в колоду для повторения: ${quiz.wrong.map((w) => escapeHtml(w)).join(", ")}</p>` : `<p class="text-emerald-300 text-sm">Без ошибок!</p>`}
        <button id="vQuizAgain" class="${btnP}">Ещё раз</button></div>`;
    }
    const q = quiz.qs[quiz.i];
    return `<div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
      <div class="text-xs text-slate-400">Вопрос ${quiz.i + 1} из ${quiz.qs.length}</div>
      <div class="text-xl text-white font-semibold">${escapeHtml(q.prompt)}</div>
      <div class="grid sm:grid-cols-2 gap-2">${q.options.map((o) => {
        const st = quiz.pick == null ? "border-slate-700 hover:border-indigo-500" : o === q.answer ? "border-emerald-500 text-emerald-300" : o === quiz.pick ? "border-rose-500 text-rose-300" : "border-slate-800 text-slate-500";
        return `<button data-qo="${escapeHtml(o)}" class="text-left px-3 py-2 rounded-lg border text-sm ${st}">${escapeHtml(o)}</button>`;
      }).join("")}</div>
      ${quiz.pick != null ? `<button id="vQNext" class="${btnP}">${quiz.i + 1 < quiz.qs.length ? "Дальше" : "Результат"}</button>` : ""}</div>`;
  }

  function renderApply(s) {
    return `<div class="space-y-4">
      <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
        <div class="flex items-center justify-between"><h4 class="font-semibold text-white text-sm">1. Заполните пропуски в тексте</h4>
          <button id="vCloze" ${busy ? "disabled" : ""} class="${btnP}">${busy ? "Генерирую..." : "🤖 Новый текст"}</button></div>
        ${cloze ? `<div class="text-sm leading-8 text-slate-200">${clozeHtml()}</div>
          <div class="flex items-center gap-3"><button id="vClozeCheck" class="${btn}">Проверить</button>${clozeRes ? `<span class="text-sm font-semibold text-white">${clozeRes.ok} из ${clozeRes.total}</span>` : ""}</div>
          <p class="text-xs text-slate-500">Слова для пропусков: ${cloze.answers.map((a) => escapeHtml(a)).join(", ")}</p>` : `<p class="text-xs text-slate-400">AI напишет короткий текст в стиле IELTS и вставит пропуски вместо слов этого раздела.</p>`}
      </div>
      <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
        <h4 class="font-semibold text-white text-sm">2. Составьте своё предложение</h4>
        <div class="flex flex-wrap gap-2"><select id="vSentWord" class="${input}">${s.words.map(([w]) => `<option>${escapeHtml(w)}</option>`).join("")}</select>
          <input id="vSent" placeholder="Предложение со словом..." class="${input} flex-1 min-w-[200px]"/>
          <button id="vSentCheck" ${busy ? "disabled" : ""} class="${btnP}">Проверить (AI)</button></div>
        ${sentRes ? `<div class="text-sm space-y-1"><div class="${sentRes.ok ? "text-emerald-300" : "text-amber-300"}">${sentRes.ok ? "✅ Верно" : "✏️ Есть что улучшить"}</div>
          <div class="text-slate-200">Вариант: <i>${escapeHtml(sentRes.corrected)}</i></div><div class="text-slate-400">${escapeHtml(sentRes.comment)}</div></div>` : ""}
      </div></div>`;
  }

  function clozeHtml() {
    return escapeHtml(cloze.text).replace(/\((\d+)\)\s*_{2,}/g, (_, n) => {
      const r = clozeRes?.marks?.[Number(n) - 1];
      const cls = r === true ? "border-emerald-500" : r === false ? "border-rose-500" : "border-slate-600";
      return `(${n}) <input data-cl="${Number(n) - 1}" class="bg-slate-900 border ${cls} rounded px-2 py-0.5 w-32 text-white" />`;
    });
  }

  function render() {
    root.innerHTML = `<div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
      <h2 class="font-bold text-white text-lg">📚 Словарь IELTS</h2>${header()}
      ${view === "deck" ? renderDeck() : view === "sections" ? renderSections() : renderSection()}</div>`;
    bind();
  }

  function bind() {
    const $ = (id) => document.getElementById(id);
    root.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => { view = b.dataset.view; mode = null; msg = ""; render(); }));
    root.querySelectorAll("[data-sec]").forEach((b) => b.addEventListener("click", () => { secId = b.dataset.sec; view = "section"; mode = null; render(); }));
    root.querySelectorAll("[data-say]").forEach((b) => b.addEventListener("click", () => speak(b.dataset.say)));
    root.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => { save(load().filter((w) => w.id !== b.dataset.del)); render(); }));

    if (view === "deck") {
      const words = load();
      const c = words.filter((w) => w.next <= Date.now()).sort((a, b) => a.next - b.next)[0];
      $("vSpeak")?.addEventListener("click", () => speak(c.word));
      $("vShow")?.addEventListener("click", () => { showAns = true; render(); });
      root.querySelectorAll("[data-g]").forEach((b) => b.addEventListener("click", () => {
        const all = load(); const i = all.findIndex((w) => w.id === c.id);
        all[i] = { ...all[i], ...schedule(all[i], Number(b.dataset.g)) };
        save(all); showAns = false; logActivity("vocab", 1); render();
      }));
      $("vExample")?.addEventListener("click", async () => {
        $("vExample").disabled = true;
        try {
          const d = await callGeminiJSON({ systemInstruction: "Напиши одно короткое естественное английское предложение-пример со словом или выражением в стиле IELTS.", parts: [{ text: c.word }], responseSchema: EX_SCHEMA, temperature: 0.6 });
          const all = load(); const i = all.findIndex((w) => w.id === c.id); all[i].ex = d.ex; save(all);
        } catch (e) { fail(e); }
        render();
      });
      $("vAdd")?.addEventListener("click", () => {
        const word = $("vWord").value.trim(), tr = $("vTr").value.trim();
        if (!word || !tr) return;
        const all = load(); const item = mk(word, tr); item.ex = $("vEx").value.trim(); all.push(item); save(all); render();
      });
      $("vAi")?.addEventListener("click", async () => {
        const topic = $("vTopic").value.trim() || "environment";
        busy = true; msg = "Генерирую..."; render();
        try {
          const lvl = getProfile()?.level || "B2";
          const have = load();
          const d = await callGeminiJSON({
            systemInstruction: `Ты — преподаватель IELTS. Верни 10 полезных для IELTS слов или collocations по теме, уровень ученика ${lvl}. tr — перевод на русский, ex — короткий пример на английском.`,
            parts: [{ text: "Тема: " + topic }], responseSchema: WORDS_SCHEMA, temperature: 0.7,
          });
          const fresh = (d.words || []).filter((w) => !inDeck(have, w.word));
          save([...have, ...fresh.map((w) => ({ ...mk(w.word, w.tr), ex: w.ex }))]);
          msg = `Добавлено: ${fresh.length}`;
        } catch (e) { fail(e); }
        busy = false; render();
      });
    }

    if (view === "section") {
      const s = SECTIONS.find((x) => x.id === secId);
      $("vBack")?.addEventListener("click", () => { view = "sections"; mode = null; render(); });
      $("vAddAll")?.addEventListener("click", () => { const n = addSection(s); msg = `Добавлено в колоду: ${n}`; render(); });
      root.querySelectorAll("[data-addw]").forEach((b) => b.addEventListener("click", () => {
        const [w, tr] = s.words[Number(b.dataset.addw)]; const all = load(); all.push(mk(w, tr, s.id)); save(all); render();
      }));
      $("vQuiz")?.addEventListener("click", () => { mode = "quiz"; newQuiz(s); render(); });
      $("vApply")?.addEventListener("click", () => { mode = "apply"; render(); });
      $("vQuizAgain")?.addEventListener("click", () => { newQuiz(s); render(); });
      root.querySelectorAll("[data-qo]").forEach((b) => b.addEventListener("click", () => {
        if (quiz.pick != null) return;
        const q = quiz.qs[quiz.i];
        quiz.pick = b.dataset.qo;
        if (quiz.pick === q.answer) quiz.score++; else quiz.wrong.push(q.w);
        render();
      }));
      $("vQNext")?.addEventListener("click", () => {
        quiz.pick = null; quiz.i++;
        if (quiz.i >= quiz.qs.length) {
          quiz.done = true;
          const all = load();
          quiz.wrong.forEach((w) => {
            const ex = inDeck(all, w);
            if (ex) Object.assign(ex, { reps: 0, interval: 0, next: Date.now() });
            else { const pair = s.words.find(([x]) => x === w); all.push(mk(pair[0], pair[1], s.id)); }
          });
          save(all); logActivity("vocab", 5);
        }
        render();
      });
      $("vCloze")?.addEventListener("click", async () => {
        busy = true; clozeRes = null; render();
        try {
          const pick = shuffle(s.words).slice(0, 6).map((w) => w[0]);
          const lvl = getProfile()?.level || "B2";
          cloze = await callGeminiJSON({
            systemInstruction: `Напиши связный академический текст на английском (80–110 слов, уровень ${lvl}) в стиле IELTS и используй каждое из заданных слов ровно один раз. Замени каждое слово пропуском в формате (1)___, (2)___ и т.д. в порядке появления. В answers верни слова в порядке пропусков, в той же форме, что в списке.`,
            parts: [{ text: "Слова: " + pick.join(", ") }], responseSchema: CLOZE_SCHEMA, temperature: 0.7, poolKey: `cloze:${s.id}`,
          });
        } catch (e) { fail(e); }
        busy = false; render();
      });
      $("vClozeCheck")?.addEventListener("click", () => {
        const marks = cloze.answers.map((a, i) => norm(root.querySelector(`[data-cl="${i}"]`)?.value || "") === norm(a));
        clozeRes = { marks, ok: marks.filter(Boolean).length, total: marks.length };
        const vals = [...root.querySelectorAll("[data-cl]")].map((x) => x.value);
        render();
        root.querySelectorAll("[data-cl]").forEach((x, i) => (x.value = vals[i]));
        logActivity("vocab", 5);
      });
      $("vSentCheck")?.addEventListener("click", async () => {
        const word = $("vSentWord").value, sent = $("vSent").value.trim();
        if (!sent) return;
        busy = true; render();
        $("vSentWord").value = word; $("vSent").value = sent;
        try {
          sentRes = await callGeminiJSON({
            systemInstruction: "Ты — преподаватель английского. Проверь, правильно ли использовано слово в предложении ученика: грамматика, смысл, collocations. Верни ok (true, если предложение корректно), corrected (улучшенный вариант) и comment (1–2 предложения по-русски).",
            parts: [{ text: `Слово: ${word}\nПредложение: ${sent}` }], responseSchema: CHECK_SCHEMA, temperature: 0.2,
          });
          logActivity("vocab", 3);
        } catch (e) { fail(e); }
        busy = false; render();
        $("vSentWord").value = word; $("vSent").value = sent;
      });
    }
  }
  render();
}
