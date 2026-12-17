import { callGeminiJSON, escapeHtml } from "./gemini.js";
import { getProfile, updateProfile, logActivity, CEFR } from "./store.js";
import { TOPICS } from "./grammardata.js";

const SCHEMA = {
  type: "OBJECT",
  properties: { items: { type: "ARRAY", items: { type: "OBJECT", properties: {
    sentence: { type: "STRING" }, options: { type: "ARRAY", items: { type: "STRING" } }, answer_index: { type: "INTEGER" }, explanation: { type: "STRING" },
  }, required: ["sentence", "options", "answer_index", "explanation"] } } },
  required: ["items"],
};

function fmt(s) { return escapeHtml(s).replace(/\*\*(.+?)\*\*/g, "<b class=\"text-white\">$1</b>"); }

export function renderTheory(th) {
  let html = "", inList = false;
  const close = () => { if (inList) { html += "</ul>"; inList = false; } };
  th.split("\n").forEach((line) => {
    if (line.startsWith("# ")) { close(); html += `<h4 class="mt-4 mb-1 text-sm font-bold text-indigo-300">${fmt(line.slice(2))}</h4>`; }
    else if (line.startsWith("- ")) { if (!inList) { html += `<ul class="list-disc pl-5 space-y-1 text-sm text-slate-200">`; inList = true; } html += `<li>${fmt(line.slice(2))}</li>`; }
    else if (line.startsWith("> ")) { close(); html += `<div class="my-1 px-3 py-1.5 rounded-lg bg-emerald-950/40 border border-emerald-900 text-sm text-emerald-200 italic">${fmt(line.slice(2))}</div>`; }
    else if (line.startsWith("! ")) { close(); html += `<div class="my-1 px-3 py-1.5 rounded-lg bg-rose-950/30 border border-rose-900 text-sm text-rose-200">⚠️ ${fmt(line.slice(2))}</div>`; }
    else if (line.trim()) { close(); html += `<p class="text-sm text-slate-200">${fmt(line)}</p>`; }
  });
  close();
  return html;
}

export function initGrammar({ onMissingApiKey }) {
  const root = document.getElementById("tab-grammar");
  let view = "list", filter = "all", topic = null, phase = "theory";
  let items = [], sel = [], checked = false, busy = false, err = "";

  const prof = () => getProfile() || {};
  const done = () => prof().grammarDone || {};
  const lvlIdx = () => Math.max(0, CEFR.indexOf(prof().level || "A1"));
  const btn = "px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm border border-slate-700";
  const btnP = "px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold disabled:opacity-50";

  function renderList() {
    const d = done();
    const levels = ["all", ...CEFR];
    const list = TOPICS.filter((t) => filter === "all" || t.lvl === filter);
    const total = TOPICS.length, read = TOPICS.filter((t) => d[t.id]?.theory).length;
    return `
      <div class="flex flex-wrap gap-2 items-center">
        ${levels.map((l) => `<button data-f="${l}" class="px-3 py-1.5 rounded-lg text-xs font-semibold ${filter === l ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}">${l === "all" ? "Все" : l}</button>`).join("")}
        <span class="text-xs text-slate-400 ml-auto">Теория изучена: ${read} из ${total}</span>
      </div>
      <div class="grid sm:grid-cols-2 gap-2">${list.map((t) => {
        const st = d[t.id] || {};
        const rec = CEFR.indexOf(t.lvl) === lvlIdx() || CEFR.indexOf(t.lvl) === lvlIdx() + 1;
        return `<button data-t="${t.id}" class="text-left p-3 rounded-xl bg-slate-950 border ${rec ? "border-indigo-700" : "border-slate-800"} hover:border-indigo-500">
          <div class="flex items-center gap-2"><span class="text-xs px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 font-bold">${t.lvl}</span>
          <span class="text-sm font-semibold text-white">${escapeHtml(t.t)}</span></div>
          <div class="text-xs text-slate-400 mt-1">${st.theory ? "✓ теория" : "теория не изучена"}${st.best != null ? ` · лучший результат ${st.best}/8` : ""}${rec ? " · рекомендуем" : ""}</div></button>`;
      }).join("")}</div>`;
  }

  function renderTopic() {
    const t = topic;
    const tabs = `<div class="flex flex-wrap gap-2 items-center">
      <button id="gBack" class="${btn}">← Темы</button>
      <span class="text-xs px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 font-bold">${t.lvl}</span>
      <h3 class="text-lg font-bold text-white mr-auto">${escapeHtml(t.t)}</h3>
      <button data-ph="theory" class="px-3 py-1.5 rounded-lg text-xs font-semibold ${phase === "theory" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"}">📖 Теория</button>
      <button data-ph="practice" class="px-3 py-1.5 rounded-lg text-xs font-semibold ${phase === "practice" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"}">🧪 Практика</button></div>`;
    if (phase === "theory") {
      const idx = TOPICS.findIndex((x) => x.id === t.id);
      return `${tabs}<div class="p-4 rounded-xl bg-slate-950 border border-slate-800">${renderTheory(t.th)}</div>
        <div class="flex gap-2"><button id="gToPractice" class="${btnP}">Перейти к практике →</button>
        ${TOPICS[idx + 1] ? `<button id="gNext" class="${btn}">Следующая тема: ${escapeHtml(TOPICS[idx + 1].t)}</button>` : ""}</div>`;
    }
    const score = checked ? items.filter((it, i) => sel[i] === it.answer_index).length : 0;
    return `${tabs}
      <div class="flex flex-wrap items-center gap-2"><button id="gGen" ${busy ? "disabled" : ""} class="${btnP}">${busy ? "Генерирую..." : items.length ? "🤖 Новые 8 заданий" : "🤖 Сгенерировать 8 заданий"}</button>
        <button id="gToTheory" class="${btn}">← К теории</button></div>
      ${err ? `<p class="text-sm text-rose-400">${escapeHtml(err)}</p>` : ""}
      ${items.map((it, i) => `<div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
        <p class="text-sm text-white">${i + 1}. ${escapeHtml(it.sentence)}</p>
        <div class="flex flex-wrap gap-2">${it.options.map((o, j) => `<button data-q="${i}" data-o="${j}" class="px-3 py-1.5 rounded-lg text-sm border ${checked ? (j === it.answer_index ? "border-emerald-500 text-emerald-300" : sel[i] === j ? "border-rose-500 text-rose-300" : "border-slate-800 text-slate-500") : sel[i] === j ? "border-indigo-500 bg-indigo-600/30 text-white" : "border-slate-700 text-slate-200 hover:border-slate-500"}">${escapeHtml(o)}</button>`).join("")}</div>
        ${checked ? `<p class="text-xs text-slate-300">💡 ${escapeHtml(it.explanation)}</p>` : ""}</div>`).join("")}
      ${items.length && !checked ? `<button id="gCheck" class="${btn}">Проверить</button>` : ""}
      ${checked ? `<p class="font-semibold text-white">Результат: ${score} из ${items.length}</p>` : ""}`;
  }

  function markTheory(id) {
    const d = done();
    if (!d[id]?.theory) { updateProfile({ grammarDone: { ...d, [id]: { ...(d[id] || {}), theory: true } } }); logActivity("grammar"); }
  }

  function render() {
    root.innerHTML = `<div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
      ${view === "list" ? `<h2 class="font-bold text-white text-lg">🧩 Грамматика: от A1 до C2</h2>${renderList()}` : renderTopic()}</div>`;
    const $ = (id) => document.getElementById(id);
    root.querySelectorAll("[data-f]").forEach((b) => b.addEventListener("click", () => { filter = b.dataset.f; render(); }));
    root.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", () => {
      topic = TOPICS.find((t) => t.id === b.dataset.t); view = "topic"; phase = "theory"; items = []; sel = []; checked = false; err = "";
      markTheory(topic.id); render(); root.scrollIntoView({ behavior: "smooth" });
    }));
    $("gBack")?.addEventListener("click", () => { view = "list"; render(); });
    root.querySelectorAll("[data-ph]").forEach((b) => b.addEventListener("click", () => { phase = b.dataset.ph; render(); }));
    $("gToPractice")?.addEventListener("click", () => { phase = "practice"; render(); });
    $("gToTheory")?.addEventListener("click", () => { phase = "theory"; render(); });
    $("gNext")?.addEventListener("click", () => {
      topic = TOPICS[TOPICS.findIndex((x) => x.id === topic.id) + 1]; items = []; sel = []; checked = false; markTheory(topic.id); render();
    });
    root.querySelectorAll("[data-q]").forEach((b) => b.addEventListener("click", () => {
      if (checked) return; sel[Number(b.dataset.q)] = Number(b.dataset.o); render();
    }));
    $("gCheck")?.addEventListener("click", () => {
      checked = true;
      const score = items.filter((it, i) => sel[i] === it.answer_index).length;
      const d = done(); const cur = d[topic.id] || {};
      const st = prof().grammarStats || {}; const s0 = st[topic.id] || { c: 0, t: 0 };
      updateProfile({
        grammarDone: { ...d, [topic.id]: { ...cur, theory: true, best: Math.max(cur.best ?? 0, score) } },
        grammarStats: { ...st, [topic.id]: { c: s0.c + score, t: s0.t + items.length } },
      });
      logActivity("grammar"); render();
    });
    $("gGen")?.addEventListener("click", async () => {
      busy = true; err = ""; render();
      const lvl = prof().level || topic.lvl;
      try {
        const data = await callGeminiJSON({
          systemInstruction: `Ты — преподаватель английского для подготовки к IELTS. Создай 8 заданий с одним пропуском (___) строго по теме «${topic.t}» (${topic.f}). Сложность — уровень ${topic.lvl}, ученик на уровне ${lvl}. Дай 3–4 варианта, один верный; answer_index — индекс верного. Не повторяй предложения. Объяснение (explanation) на русском: 1–2 предложения с ссылкой на правило.`,
          parts: [{ text: "Сгенерируй задания." }], responseSchema: SCHEMA, temperature: 0.6, poolKey: `grammar:${topic.id}`,
        });
        items = (data.items || []).filter((it) => it.options?.length >= 3 && it.answer_index >= 0 && it.answer_index < it.options.length);
        sel = []; checked = false;
      } catch (e) { if (e.message === "API_KEY_MISSING") onMissingApiKey(); else err = "Ошибка: " + e.message; }
      busy = false; render();
    });
  }
  render();
}
