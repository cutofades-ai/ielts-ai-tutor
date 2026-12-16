import { escapeHtml } from "./gemini.js";
import { getProfile, updateProfile, goTab, todayStr, CEFR, emitProfileUpdated } from "./store.js";
import { buildPlan } from "./plan.js";

// [уровень, вопрос, варианты, индекс верного]
const Q = [
  [0, "She ___ a teacher.", ["is", "are", "am"], 0],
  [0, "I ___ from Russia.", ["is", "am", "are"], 1],
  [0, "There ___ two books on the table.", ["is", "are", "be"], 1],
  [1, "Yesterday we ___ to the cinema.", ["go", "went", "gone"], 1],
  [1, "He is ___ than his brother.", ["tall", "taller", "tallest"], 1],
  [1, "I have lived here ___ 2020.", ["for", "since", "during"], 1],
  [1, "What time ___ the shop open?", ["do", "does", "is"], 1],
  [2, "If it rains tomorrow, we ___ at home.", ["stay", "will stay", "would stay"], 1],
  [2, "I'm not used to ___ up early.", ["get", "getting", "got"], 1],
  [2, "This book ___ by millions of people.", ["read", "is read", "has read"], 1],
  [2, "She asked me where ___.", ["I lived", "did I live", "do I live"], 0],
  [2, "I ___ TV when the phone rang.", ["watched", "was watching", "watch"], 1],
  [3, "If I ___ harder, I would have passed the exam.", ["studied", "had studied", "study"], 1],
  [3, "He suggested ___ a taxi.", ["to take", "taking", "take"], 1],
  [3, "By next June, she ___ here for ten years.", ["will work", "will have worked", "works"], 1],
  [3, "The government must ___ the crisis urgently.", ["tackle", "talk", "say"], 0],
  [3, "___ tired, he finished the report.", ["Despite being", "Despite of being", "Although being"], 0],
  [4, "Hardly ___ the station when the train left.", ["he reached", "had he reached", "he had reached"], 1],
  [4, "Her argument was so ___ that nobody could refute it.", ["compelling", "compulsive", "compulsory"], 0],
  [4, "I wish I ___ that email yesterday.", ["didn't send", "hadn't sent", "wouldn't send"], 1],
  [4, "The new policy has had a ___ effect on small businesses.", ["detrimental", "detrimented", "detriment"], 0],
  [5, "Not only ___ the deadline, but she also exceeded expectations.", ["she met", "did she meet", "she did meet"], 1],
  [5, "The minister's remarks were deliberately ___, allowing several interpretations.", ["ambiguous", "ambitious", "ambivalent"], 0],
  [5, "Were it not for his intervention, the project ___ collapsed.", ["would have", "will have", "had"], 0],
];
const BAND = [3.0, 4.0, 5.0, 6.0, 7.0, 8.0];
const SKILL_NAMES = { listening: "Listening", reading: "Reading", writing: "Writing", speaking: "Speaking" };

let idx = 0;
let answers = [];

export function evaluate(ans) {
  const tot = Array(6).fill(0), ok = Array(6).fill(0);
  Q.forEach((q, i) => { tot[q[0]]++; if (ans[i] === q[3]) ok[q[0]]++; });
  let level = -1;
  for (let l = 0; l < 6; l++) { if (ok[l] / tot[l] >= 0.6) level = l; else break; }
  level = Math.max(0, level);
  const byLevel = CEFR.map((c, l) => `${c}: ${ok[l]}/${tot[l]}`);
  return { cefr: CEFR[level], band: BAND[level], byLevel, score: ok.reduce((a, b) => a + b, 0) };
}

export function initPlacement() {
  const root = document.getElementById("tab-placement");
  const card = (inner) => `<div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">${inner}</div>`;

  function renderIntro() {
    const p = getProfile();
    if (p && p.level) {
      root.innerHTML = card(`
        <h2 class="text-lg font-bold text-white">Ваш уровень: ${escapeHtml(p.level)} · ≈ IELTS ${p.band.toFixed(1)}</h2>
        <p class="text-sm text-slate-400">Результаты по уровням: ${escapeHtml((p.byLevel || []).join(" · "))}</p>
        <div class="flex gap-2"><button id="plToPlan" class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold">Открыть план</button>
        <button id="plRetake" class="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm border border-slate-700">Пройти заново</button></div>`);
      document.getElementById("plToPlan").onclick = () => goTab("plan");
      document.getElementById("plRetake").onclick = start;
      return;
    }
    root.innerHTML = card(`
      <h2 class="text-xl font-bold text-white">Добро пожаловать! Начнём с теста уровня</h2>
      <p class="text-sm text-slate-300">24 вопроса по грамматике и лексике от A1 до C2, около 7 минут. По результату мы оценим ваш уровень, зададим цель и составим индивидуальный план подготовки к IELTS.</p>
      <p class="text-xs text-slate-500">Если не знаете ответ, выбирайте «Не знаю»: случайные догадки искажают результат. Оценка band ориентировочная.</p>
      <button id="plStart" class="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold">Начать тест</button>`);
    document.getElementById("plStart").onclick = start;
  }

  function start() { idx = 0; answers = []; renderQ(); }

  function renderQ() {
    const [lvl, q, opts] = Q[idx];
    root.innerHTML = card(`
      <div class="flex justify-between text-xs text-slate-400"><span>Вопрос ${idx + 1} из ${Q.length}</span><span>${CEFR[lvl] ? "" : ""}</span></div>
      <div class="h-2 bg-slate-800 rounded-full overflow-hidden"><div class="h-full bg-indigo-500" style="width:${(idx / Q.length) * 100}%"></div></div>
      <p class="text-lg text-white font-medium">${escapeHtml(q)}</p>
      <div class="space-y-2">${opts.map((o, i) => `<button data-a="${i}" class="w-full text-left px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500 text-sm text-slate-100">${escapeHtml(o)}</button>`).join("")}
      <button data-a="-1" class="w-full text-left px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-600 text-sm text-slate-400">Не знаю</button></div>`);
    root.querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", () => {
      answers.push(Number(b.dataset.a));
      idx++;
      idx < Q.length ? renderQ() : renderResult();
    }));
  }

  function renderResult() {
    const r = evaluate(answers);
    const prev = getProfile() || {};
    const defTarget = Math.min(8.5, r.band + 1.5);
    root.innerHTML = card(`
      <h2 class="text-xl font-bold text-white">Результат: ${r.cefr} · ≈ IELTS ${r.band.toFixed(1)}</h2>
      <p class="text-sm text-slate-400">Верных ответов: ${r.score} из ${Q.length}. По уровням: ${escapeHtml(r.byLevel.join(" · "))}</p>
      <hr class="border-slate-800"/>
      <h3 class="font-semibold text-white">Теперь цели для плана</h3>
      <div class="grid sm:grid-cols-3 gap-3 text-sm">
        <label class="space-y-1"><span class="text-slate-400">Целевой band</span>
          <select id="plTarget" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2">${[5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5].map((b) => `<option value="${b}" ${b === Math.round(defTarget * 2) / 2 ? "selected" : ""}>${b.toFixed(1)}</option>`).join("")}</select></label>
        <label class="space-y-1"><span class="text-slate-400">Дата экзамена (если есть)</span>
          <input id="plDate" type="date" min="${todayStr()}" value="${prev.examDate || ""}" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2"/></label>
        <label class="space-y-1"><span class="text-slate-400">Часов в неделю</span>
          <input id="plHours" type="number" min="2" max="40" value="${prev.hours || 7}" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2"/></label>
      </div>
      <div class="text-sm"><div class="text-slate-400 mb-1">Что даётся труднее всего?</div>
        <div class="flex flex-wrap gap-3">${Object.entries(SKILL_NAMES).map(([k, n]) => `<label class="flex items-center gap-1.5"><input type="checkbox" value="${k}" class="pl-weak accent-indigo-500"/> ${n}</label>`).join("")}</div></div>
      <button id="plBuild" class="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold">Составить индивидуальный план</button>`);
    document.getElementById("plBuild").onclick = () => {
      const profile = {
        level: r.cefr, band: r.band, byLevel: r.byLevel,
        target: Number(document.getElementById("plTarget").value),
        examDate: document.getElementById("plDate").value || "",
        hours: Math.min(40, Math.max(2, Number(document.getElementById("plHours").value) || 7)),
        weak: [...root.querySelectorAll(".pl-weak:checked")].map((c) => c.value),
        planStart: todayStr(), planDone: {},
      };
      profile.plan = buildPlan(profile);
      updateProfile(profile);
      emitProfileUpdated();
      renderIntro();
      goTab("plan");
    };
  }

  document.addEventListener("profile-updated", () => { if (!root.querySelector("[data-a]")) renderIntro(); });
  renderIntro();
}
