import { escapeHtml } from "./gemini.js";
import { getProfile, updateProfile, logActivity } from "./store.js";
import { LESSONS } from "./lessonsdata.js";

const SKILL_TITLES = { listening: "Listening", reading: "Reading", writing: "Writing", speaking: "Speaking" };
const fmt = (s) => escapeHtml(s).replace(/\*\*(.+?)\*\*/g, '<b class="text-white">$1</b>');

function renderLesson(th) {
  let html = "", inList = false;
  const close = () => { if (inList) { html += "</ul>"; inList = false; } };
  th.split("\n").forEach((line) => {
    if (line.startsWith("# ")) { close(); html += `<h4 class="mt-3 mb-1 text-sm font-bold text-indigo-300">${fmt(line.slice(2))}</h4>`; }
    else if (line.startsWith("- ")) { if (!inList) { html += `<ul class="list-disc pl-5 space-y-1 text-sm text-slate-200">`; inList = true; } html += `<li>${fmt(line.slice(2))}</li>`; }
    else if (line.startsWith("> ")) { close(); html += `<div class="my-1 px-3 py-1.5 rounded-lg bg-emerald-950/40 border border-emerald-900 text-sm text-emerald-200 italic">${fmt(line.slice(2))}</div>`; }
    else if (line.startsWith("! ")) { close(); html += `<div class="my-1 px-3 py-1.5 rounded-lg bg-rose-950/30 border border-rose-900 text-sm text-rose-200">⚠️ ${fmt(line.slice(2))}</div>`; }
    else if (line.startsWith("* ")) { close(); html += `<div class="my-1 px-3 py-1.5 rounded-lg bg-indigo-950/40 border border-indigo-800 text-sm text-indigo-200">✏️ ${fmt(line.slice(2))}</div>`; }
    else if (line.startsWith("+ ")) { close(); html += `<div class="my-1 px-3 py-1.5 rounded-lg bg-amber-950/30 border border-amber-800 text-sm text-amber-200">💡 ${fmt(line.slice(2))}</div>`; }
    else if (line.trim()) { close(); html += `<p class="text-sm text-slate-200">${fmt(line)}</p>`; }
  });
  close();
  return html;
}

export function initLessons() {
  Object.keys(LESSONS).forEach((skill) => {
    const section = document.getElementById(`tab-${skill}`);
    if (!section) return;
    const box = document.createElement("div");
    box.id = `lessons-${skill}`;
    section.prepend(box);

    let open = false, cur = null;
    const lessons = LESSONS[skill];
    const doneMap = () => getProfile()?.lessonsDone || {};
    const key = (i) => `${skill}:${i}`;

    function tip() {
      const tips = lessons.flatMap((l) => l.th.split("\n").filter((x) => x.startsWith("+ ")).map((x) => x.slice(2)));
      const day = Math.floor(Date.now() / 864e5);
      return tips[day % tips.length];
    }

    function render() {
      const d = doneMap();
      const read = lessons.filter((_, i) => d[key(i)]).length;
      box.innerHTML = `<details class="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl" ${open ? "open" : ""}>
        <summary class="cursor-pointer text-sm font-semibold text-white">📘 Уроки и лайфхаки: ${SKILL_TITLES[skill]} <span class="text-xs font-normal text-slate-400">(прочитано ${read} из ${lessons.length})</span></summary>
        <div class="mt-3 space-y-3">
          <div class="px-3 py-2 rounded-lg bg-amber-950/30 border border-amber-800 text-sm text-amber-200">💡 Лайфхак дня: ${fmt(tip())}</div>
          <div class="flex flex-wrap gap-2">${lessons.map((l, i) => `<button data-l="${i}" class="px-3 py-1.5 rounded-lg text-xs font-semibold ${cur === i ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}">${d[key(i)] ? "✓ " : ""}${l.adv ? "🔥 " : ""}${i + 1}. ${escapeHtml(l.t)}</button>`).join("")}</div>
          ${cur != null ? `<div class="p-4 rounded-xl bg-slate-950 border border-slate-800">
            <h3 class="font-bold text-white mb-1">${cur + 1}. ${escapeHtml(lessons[cur].t)}${lessons[cur].adv ? ' <span class="text-xs font-normal text-amber-400">🔥 продвинутый</span>' : ""}</h3>${renderLesson(lessons[cur].th)}
            <div class="flex gap-2 mt-4">
              ${cur > 0 ? `<button data-go="${cur - 1}" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs border border-slate-700">← Назад</button>` : ""}
              ${cur < lessons.length - 1 ? `<button data-go="${cur + 1}" class="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold">Следующий урок →</button>` : ""}
              ${d[key(cur)] ? `<span class="text-xs text-emerald-400 self-center">✓ прочитано</span>` : `<button data-done="${cur}" class="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold">Отметить прочитанным</button>`}
            </div></div>` : ""}
        </div></details>`;
      box.querySelector("details").addEventListener("toggle", (e) => { open = e.target.open; });
      box.querySelectorAll("[data-l]").forEach((b) => b.addEventListener("click", () => { cur = Number(b.dataset.l); open = true; render(); }));
      box.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => { cur = Number(b.dataset.go); open = true; render(); }));
      box.querySelectorAll("[data-done]").forEach((b) => b.addEventListener("click", () => {
        updateProfile({ lessonsDone: { ...doneMap(), [key(Number(b.dataset.done))]: true } });
        logActivity("lesson"); open = true; render();
      }));
    }
    render();
  });
}
