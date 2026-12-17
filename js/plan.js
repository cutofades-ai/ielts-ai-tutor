import { callGeminiJSON, escapeHtml } from "./gemini.js";
import { getProfile, updateProfile, goTab, touchStreak, todayStr, CEFR, emitProfileUpdated } from "./store.js";

const TASKS = {
  vocab: { icon: "📚", tab: "vocab", titles: ["Слова: повторить очередь карточек", "Слова: 10 новых слов по теме (AI) + повтор", "Слова: повтор и 5 своих предложений с новыми словами"] },
  grammar: { icon: "🧩", tab: "grammar", titles: ["Грамматика: упражнение по слабой теме", "Грамматика: новая тема + разбор ошибок", "Грамматика: смешанный тест на 8 заданий"] },
  listening: { icon: "🎧", tab: "listening", titles: ["Listening: один Part, затем разбор ловушек", "Listening: новый AI-Part и сверка с транскриптом"] },
  reading: { icon: "📖", tab: "reading", titles: ["Reading: один текст за 20 минут", "Reading: AI-текст и выписать 10 незнакомых слов"] },
  writing: { icon: "✍️", tab: "writing", titles: ["Writing Task 2: эссе за 40 минут", "Writing Task 1: описание графика за 20 минут", "Writing: переписать эссе с учётом фидбека"] },
  speaking: { icon: "🎙", tab: "speaking", titles: ["Speaking Part 1: 6 вопросов с записью", "Speaking Part 2: cue card на 2 минуты", "Speaking Part 3: ответы по схеме PEEL"] },
};
const SKILLS = ["listening", "reading", "writing", "speaking"];
const DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

function makePicker(weights) {
  const keys = Object.keys(weights);
  const cur = Object.fromEntries(keys.map((k) => [k, 0]));
  const total = keys.reduce((a, k) => a + weights[k], 0);
  return (exclude = []) => {
    keys.forEach((k) => (cur[k] += weights[k]));
    let best = null;
    keys.filter((k) => !exclude.includes(k)).forEach((k) => { if (best === null || cur[k] > cur[best]) best = k; });
    cur[best] -= total;
    return best;
  };
}

export function buildPlan(p) {
  const weeksTotal = p.examDate ? Math.max(1, Math.ceil((new Date(p.examDate) - Date.now()) / 6048e5)) : 8;
  const weeks = Math.min(weeksTotal, 12);
  const gap = Math.max(0, p.target - p.band);
  const cefrIdx = CEFR.indexOf(p.level);
  const dayMin = Math.max(20, Math.round((p.hours * 60) / 6 / 5) * 5);
  const perDay = dayMin >= 100 ? 3 : dayMin >= 50 ? 2 : 1;
  const taskMin = Math.max(15, Math.round(dayMin / perDay / 5) * 5);
  const foundation = cefrIdx <= 2 ? Math.ceil(weeks * 0.4) : cefrIdx === 3 && gap >= 1 ? Math.ceil(weeks * 0.2) : 0;
  const hasMock = weeksTotal <= 12 && weeks >= 2;
  const weak = p.weak || [];
  const out = [];

  for (let w = 0; w < weeks; w++) {
    const mock = hasMock && w === weeks - 1;
    const phase = mock ? "Mock-неделя" : w < foundation ? "Фундамент" : "Навыки IELTS";
    const weights = {};
    SKILLS.forEach((s) => (weights[s] = (phase === "Фундамент" ? 1 : 1.5) + (weak.includes(s) ? 1 : 0)));
    weights.vocab = phase === "Фундамент" ? 1.5 : 1;
    weights.grammar = phase === "Фундамент" ? 2 : 0.6;
    const pick = makePicker(weights);
    const days = [];

    for (let d = 0; d < 7; d++) {
      let types;
      if (d === 6) types = ["vocab"];
      else if (mock) types = [["listening"], ["reading"], ["writing"], ["speaking"], ["writing", "vocab"], ["grammar"]][d];
      else { types = []; for (let i = 0; i < perDay; i++) types.push(pick(types)); }
      const tasks = types.map((type, i) => {
        const titles = TASKS[type].titles;
        let title = titles[(w + d + i) % titles.length];
        if (mock && type !== "vocab" && type !== "grammar") title = "Полный тест в экзаменационных условиях: " + title.split(":")[0];
        if (mock && d === 5) title = "Разбор ошибок мока и слабых мест";
        return { id: `w${w}d${d}t${i}`, type, title, min: d === 6 ? 15 : taskMin };
      });
      days.push({ label: DAYS[d], rest: d === 6, tasks });
    }
    out.push({ n: w + 1, phase, days });
  }
  return { weeks: out, weeksTotal, dayMin, perDay };
}

const ADVICE_SCHEMA = {
  type: "OBJECT",
  properties: { summary: { type: "STRING" }, tips: { type: "ARRAY", items: { type: "STRING" } } },
  required: ["summary", "tips"],
};

function currentWeek(p) {
  const start = new Date(p.planStart || todayStr());
  return Math.min(p.plan.weeks.length, Math.max(1, Math.floor((Date.now() - start) / 6048e5) + 1));
}

export function initPlan({ onMissingApiKey }) {
  const root = document.getElementById("tab-plan");

  function render() {
    const p = getProfile();
    if (!p || !p.plan) {
      root.innerHTML = `<div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-slate-300">План ещё не составлен. Сначала пройдите <button id="planGoTest" class="text-indigo-400 underline">тест уровня</button>.</div>`;
      document.getElementById("planGoTest").onclick = () => goTab("placement");
      return;
    }
    const done = p.planDone || {};
    const all = p.plan.weeks.flatMap((w) => w.days.flatMap((d) => d.tasks));
    const doneCount = all.filter((t) => done[t.id]).length;
    const pct = all.length ? Math.round((doneCount / all.length) * 100) : 0;
    const cw = currentWeek(p);
    const exam = p.examDate ? new Date(p.examDate).toLocaleDateString("ru-RU") : "не указана";

    root.innerHTML = `
      <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div class="flex flex-wrap justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold text-white">Ваш план подготовки</h2>
            <p class="text-xs text-slate-400">Уровень: ${escapeHtml(p.level)} (≈ band ${p.band.toFixed(1)}) → цель ${p.target.toFixed(1)} · экзамен: ${exam} · ${p.hours} ч/нед · ${p.plan.dayMin} мин/день</p>
          </div>
          <div class="text-right"><div class="text-2xl font-bold text-amber-400">🔥 ${p.streak || 0}</div><div class="text-xs text-slate-400">дней подряд</div></div>
        </div>
        <div><div class="flex justify-between text-xs text-slate-400 mb-1"><span>Выполнено ${doneCount} из ${all.length}</span><span>${pct}%</span></div>
          <div class="h-2 bg-slate-800 rounded-full overflow-hidden"><div class="h-full bg-indigo-500" style="width:${pct}%"></div></div></div>
        <div class="flex flex-wrap gap-2">
          <button id="planAdviceBtn" class="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white">🤖 Совет тьютора</button>
          <button id="planRebuildBtn" class="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs border border-slate-700">↻ Пересоставить план</button>
          <button id="planPrintBtn" class="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs border border-slate-700">🖨 Печать</button>
        </div>
        <div id="planAdvice" class="hidden text-sm text-slate-200 space-y-2"></div>
      </div>
      ${p.plan.weeks.map((w) => {
        const wd = w.days.flatMap((d) => d.tasks);
        const wDone = wd.filter((t) => done[t.id]).length;
        return `<details class="bg-slate-900 border border-slate-800 rounded-2xl p-4" ${w.n === cw ? "open" : ""}>
          <summary class="cursor-pointer text-sm font-semibold text-white">Неделя ${w.n} · ${escapeHtml(w.phase)} <span class="text-xs text-slate-400 font-normal">(${wDone}/${wd.length})${w.n === cw ? " · сейчас" : ""}</span></summary>
          <div class="mt-3 space-y-2">${w.days.map((d) => `
            <div class="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div class="text-xs font-bold text-indigo-300 mb-1">${d.label}${d.rest ? " · лёгкий день" : ""}</div>
              ${d.tasks.map((t) => `
                <div class="flex items-center gap-2 py-1 text-sm">
                  <input type="checkbox" data-task="${t.id}" class="accent-indigo-500" ${done[t.id] ? "checked" : ""}/>
                  <span class="${done[t.id] ? "line-through text-slate-500" : "text-slate-200"} flex-1">${TASKS[t.type].icon} ${escapeHtml(t.title)} <span class="text-xs text-slate-500">· ${t.min} мин</span></span>
                  <button data-open="${TASKS[t.type].tab}" class="text-xs px-2 py-1 rounded bg-slate-800 hover:bg-slate-700">Открыть</button>
                </div>`).join("")}
            </div>`).join("")}
          </div></details>`;
      }).join("")}`;

    root.querySelectorAll("[data-task]").forEach((cb) => cb.addEventListener("change", () => {
      const cur = getProfile();
      const pd = { ...(cur.planDone || {}), [cb.dataset.task]: cb.checked };
      updateProfile({ planDone: pd });
      if (cb.checked) touchStreak();
      render();
    }));
    root.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => goTab(b.dataset.open)));
    document.getElementById("planRebuildBtn").onclick = () => goTab("placement");
    document.getElementById("planPrintBtn").onclick = () => { root.querySelectorAll("details").forEach((d) => (d.open = true)); window.print(); };
    document.getElementById("planAdviceBtn").onclick = async () => {
      const box = document.getElementById("planAdvice");
      box.classList.remove("hidden");
      box.textContent = "Тьютор анализирует профиль...";
      try {
        const data = await callGeminiJSON({
          systemInstruction: "Ты — опытный преподаватель IELTS Academic. Дай по-русски краткую оценку шансов и 5 конкретных советов под профиль ученика. Без воды.",
          parts: [{ text: JSON.stringify({ level: p.level, band: p.band, target: p.target, weeks: p.plan.weeksTotal, hoursPerWeek: p.hours, weakSkills: p.weak, placementByLevel: p.byLevel }) }],
          responseSchema: ADVICE_SCHEMA,
          temperature: 0.4,
        });
        box.innerHTML = `<p>${escapeHtml(data.summary)}</p><ul class="list-disc pl-5 space-y-1">${(data.tips || []).map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>`;
      } catch (e) {
        if (e.message === "API_KEY_MISSING") { box.textContent = ""; onMissingApiKey(); } else box.textContent = "Ошибка: " + e.message;
      }
    };
  }

  document.addEventListener("profile-updated", render);
  render();
}
