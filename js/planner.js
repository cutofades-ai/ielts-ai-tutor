import { callGeminiJSON, escapeHtml } from "./gemini.js";
import {
  getProfile, updateProfile, goTab, todayStr, CEFR, SKILLS, SKILL_NAMES, SKILL_ICONS,
  roundBand, overallEstimate, skillInfo, confidenceOf, emitProfileUpdated,
} from "./store.js";
import { LESSONS } from "./lessonsdata.js";
import { TOPICS } from "./grammardata.js";
import { SECTIONS } from "./vocabdata.js";

const DAY_NAMES = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const DEFAULTS = { target: 7.0, skillTargets: {}, examDate: "", minutes: [60, 60, 60, 60, 60, 90, 30], mode: "balanced", focus: [] };
const MODES = { light: ["Лёгкий", 0.6], balanced: ["Сбалансированный", 0.85], intensive: ["Интенсивный", 1] };
const BLOCK = { listening: 40, reading: 40, writing: 45, speaking: 25, grammar: 25 };
const MIN_FOR = { listening: 30, reading: 30, writing: 40, speaking: 20, grammar: 20 };
const TITLES = {
  listening: ["Listening: часть 1–2 с таймером и разбор ошибок", "Listening: часть 3–4 и разбор ловушек (AI)", "Listening: новое AI-задание и диктант по транскрипту"],
  reading: ["Reading: один текст за 20 минут и разбор", "Reading: AI-текст, выписать 10 парафраз", "Reading: два типа вопросов, которые хуже всего получаются"],
  writing: ["Writing Task 2: эссе за 40 минут и проверка", "Writing Task 1: отчёт за 20 минут и проверка", "Writing: переписать эссе по замечаниям"],
  speaking: ["Speaking Part 1 + 2: запись и разбор", "Speaking Part 2 + 3: запись и разбор", "Speaking Part 3: развёрнутые ответы с примерами"],
};
const OPEN_TAB = { listening: "listening", reading: "reading", writing: "writing", speaking: "speaking", grammar: "grammar", vocab: "vocab", diag: "placement", mock: "listening" };

// ---------- даты ----------
const parse = (s) => new Date(s + "T00:00:00");
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return todayStr(d); };
export const mondayOf = (s) => { const d = parse(s); return addDays(s, -((d.getDay() + 6) % 7)); };
const uid = () => Math.random().toString(36).slice(2, 9);

export function getSettings(p) {
  if (p.settings) return { ...DEFAULTS, ...p.settings, skillTargets: { ...(p.settings.skillTargets || {}) } };
  const s = { ...DEFAULTS };
  if (p.target) s.target = p.target;
  if (p.examDate) s.examDate = p.examDate;
  if (p.hours) { const per = Math.round((p.hours * 60) / 6 / 5) * 5; s.minutes = [per, per, per, per, per, per, 30]; }
  if (p.weak) s.focus = p.weak;
  return s;
}
export function daysToExam(st) {
  if (!st.examDate) return null;
  return Math.ceil((parse(st.examDate) - parse(todayStr())) / 864e5);
}
const phaseOf = (dte) => (dte == null ? "free" : dte <= 21 ? "final" : dte <= 63 ? "develop" : "base");
const PHASE_LABEL = { free: "Свободный режим", base: "Основа", develop: "Развитие", final: "Финальный рывок" };
const skillTarget = (st, s) => st.skillTargets?.[s] ?? st.target;

// ---------- выбор содержимого ----------
function nextLessonIdx(skill, done) {
  return LESSONS[skill].findIndex((_, i) => !done[`${skill}:${i}`]);
}
function nextGrammar(p, used) {
  const gi = Math.max(0, CEFR.indexOf(p.level || "B1"));
  const done = p.grammarDone || {}, stats = p.grammarStats || {};
  const acc = (t) => (stats[t.id]?.t ? stats[t.id].c / stats[t.id].t : 0.5);
  const list = TOPICS.filter((t) => CEFR.indexOf(t.lvl) <= gi + 1 && !used.has(t.id))
    .sort((a, b) => (!!done[a.id]?.theory - !!done[b.id]?.theory) || (acc(a) - acc(b)) || (CEFR.indexOf(a.lvl) - CEFR.indexOf(b.lvl)));
  return list[0] || TOPICS.find((t) => !used.has(t.id)) || TOPICS[0];
}
function nextSection() {
  let deck = [];
  try { deck = JSON.parse(localStorage.getItem("ielts_vocab_v1")) || []; } catch {}
  const frac = (s) => s.words.filter(([w]) => (deck.find((d) => d.word.toLowerCase() === w.toLowerCase())?.reps || 0) >= 3).length / s.words.length;
  return [...SECTIONS].sort((a, b) => frac(a) - frac(b))[0];
}

// ---------- генерация недели ----------
export function generate(p, weekStart, startIdx, keepDays, carry = []) {
  const st = getSettings(p);
  const load = p.planner?.load ?? 1;
  const modeK = (MODES[st.mode] || MODES.balanced)[1];
  const dte = daysToExam(st);
  const phase = phaseOf(dte);
  const weekNo = Math.floor(parse(weekStart) / 6048e5);
  const used = new Set();
  const lessonDone = p.lessonsDone || {};

  const W = {};
  SKILLS.forEach((s) => {
    const info = skillInfo(s, p);
    const gap = Math.max(0, skillTarget(st, s) - info.est);
    W[s] = 0.6 + gap + (info.n < 1.5 ? 0.4 : 0) + (st.focus.includes(s) ? 0.6 : 0);
  });
  const gi = Math.max(0, CEFR.indexOf(p.level || "B1"));
  W.grammar = gi <= 2 ? 2 : gi === 3 ? 1 : 0.5;
  if (phase === "base") W.grammar *= 1.3;
  if (phase === "final") { SKILLS.forEach((s) => (W[s] *= 1.3)); W.grammar *= 0.5; }

  const days = [];
  for (let i = 0; i < 7; i++) days.push({ date: addDays(weekStart, i), tasks: (keepDays?.[i]?.tasks || []).map((t) => ({ ...t })) });

  // что оставить в днях >= startIdx: выполненное и пользовательское
  const left = [];
  for (let i = 0; i < 7; i++) {
    if (i < startIdx) {
      days[i].tasks.forEach((t) => { if (t.status === "todo" && t.kind !== "vocab" && t.kind !== "mock") { left.push({ ...t, carry: true }); t.status = "moved"; } else if (t.status === "todo") t.status = "missed"; });
    } else {
      days[i].tasks = days[i].tasks.filter((t) => t.status === "done" || t.custom || t.status === "skipped");
    }
  }
  const queue = [...carry.map((t) => ({ ...t, carry: true })), ...left].filter((t) => t.kind !== "custom" || t.title).slice(0, 4);

  const rem = days.map((d, i) => {
    if (i < startIdx) return 0;
    const budget = Math.round((st.minutes[i] * modeK * load) / 5) * 5;
    return Math.max(0, Math.min(st.minutes[i], budget) - d.tasks.filter((t) => t.status !== "skipped").reduce((a, t) => a + (t.min || 0), 0));
  });
  const add = (i, t) => { days[i].tasks.push({ id: uid(), status: "todo", ...t }); rem[i] -= t.min; };
  const open = [];
  for (let i = startIdx; i < 7; i++) open.push(i);

  // 1) Mock-тест в финальной фазе
  const hasMock = days.some((d) => d.tasks.some((t) => t.kind === "mock"));
  if (dte != null && dte > 0 && dte <= 21 && !hasMock && open.length) {
    const best = open.reduce((a, b) => (rem[b] > rem[a] ? b : a), open[0]);
    if (rem[best] >= 90) {
      const full = rem[best] >= 165;
      add(best, { kind: "mock", min: full ? 165 : 90, title: full ? "Полный mock-тест: Listening + Reading + Writing в экзаменационных условиях" : "Мини-mock: Listening + Reading подряд по таймеру" });
    }
  }
  // 2) Перенесённое
  queue.forEach((t) => {
    const i = open.find((x) => rem[x] >= Math.min(t.min, 20));
    if (i != null) add(i, { ...t, id: uid(), status: "todo", min: Math.min(t.min, rem[i]) || t.min });
  });
  // 3) Диагностика (если есть неизмеренные навыки)
  const unmeasured = SKILLS.filter((s) => !skillInfo(s, p).measured || skillInfo(s, p).n < 1);
  const diagDone = days.some((d) => d.tasks.some((t) => t.kind === "diag"));
  if (unmeasured.length && !diagDone) {
    const i = open.find((x) => rem[x] >= 25);
    if (i != null) add(i, { kind: "diag", min: 25, title: `Диагностика: ${SKILL_NAMES[unmeasured[0]]} (оценка пока приблизительная)` });
  }
  // 4) Ежедневные слова
  open.forEach((i) => {
    if (rem[i] >= 30 && !days[i].tasks.some((t) => t.kind === "vocab" && t.daily)) add(i, { kind: "vocab", daily: true, need: 10, min: 10, title: "Слова: повторить колоду (10+ карточек)" });
  });
  // 5) Уроки для двух приоритетных навыков и раздел словаря
  const ranked = [...SKILLS].sort((a, b) => W[b] - W[a]);
  ranked.slice(0, 2).forEach((s) => {
    const li = nextLessonIdx(s, lessonDone);
    if (li < 0 || days.some((d) => d.tasks.some((t) => t.kind === "lesson" && t.skill === s))) return;
    const i = open.slice().reverse().find((x) => rem[x] >= 15);
    if (i != null) add(i, { kind: "lesson", skill: s, min: 15, title: `Урок ${SKILL_NAMES[s]}: ${LESSONS[s][li].t}` });
  });
  if (!days.some((d) => d.tasks.some((t) => t.kind === "vocab" && !t.daily))) {
    const sec = nextSection();
    const i = open.find((x) => rem[x] >= 25);
    if (i != null) add(i, { kind: "vocab", need: 15, min: 20, title: `Слова: раздел «${sec.title}» — в колоду и тест` });
  }
  // 6) Основные блоки по приоритетам
  const kinds = [...SKILLS, "grammar"];
  const cur = Object.fromEntries(kinds.map((k) => [k, 0]));
  const total = kinds.reduce((a, k) => a + W[k], 0);
  let counter = 0;
  open.forEach((i) => {
    const todayKinds = new Set();
    let guard = 0;
    while (rem[i] >= 20 && guard++ < 6) {
      kinds.forEach((k) => (cur[k] += W[k]));
      const ok = kinds.filter((k) => rem[i] >= MIN_FOR[k] && !todayKinds.has(k));
      if (!ok.length) break;
      const k = ok.reduce((a, b) => (cur[b] > cur[a] ? b : a));
      cur[k] -= total;
      todayKinds.add(k);
      const min = Math.min(BLOCK[k], Math.floor(rem[i] / 5) * 5);
      let title;
      if (k === "grammar") { const t = nextGrammar(p, used); used.add(t.id); title = `Грамматика (${t.lvl}): ${t.t}: теория и практика`; }
      else title = TITLES[k][(weekNo + counter++) % TITLES[k].length];
      add(i, { kind: k, min, title });
    }
  });

  const order = { mock: 0, diag: 1, listening: 2, reading: 2, writing: 2, speaking: 2, grammar: 3, lesson: 4, vocab: 5, custom: 6 };
  days.forEach((d) => d.tasks.sort((a, b) => (a.status === "done") - (b.status === "done") || (!!b.carry - !!a.carry) || ((order[a.kind] ?? 9) - (order[b.kind] ?? 9))));
  return { days, phase };
}

export function sigOf(p) {
  return JSON.stringify(SKILLS.map((s) => Math.round(skillInfo(s, p).est * 2) / 2)) + (getSettings(p).examDate || "");
}

export function ensureWeek() {
  let p = getProfile() || {};
  const mon = mondayOf(todayStr());
  const todayIdx = Math.round((parse(todayStr()) - parse(mon)) / 864e5);
  if (!p.planner) {
    const g = generate(p, mon, todayIdx, null);
    p = updateProfile({ settings: getSettings(p), planner: { weekStart: mon, days: g.days, phase: g.phase, load: 1, history: [], sig: sigOf(p) } });
  } else if (p.planner.weekStart !== mon) {
    const old = p.planner;
    const real = old.days.flatMap((d) => d.tasks).filter((t) => !["moved", "skipped"].includes(t.status));
    const done = real.filter((t) => t.status === "done").length;
    const rate = real.length ? done / real.length : 1;
    let load = old.load ?? 1;
    if (rate >= 0.85) load = Math.min(1.25, load + 0.1); else if (rate < 0.5) load = Math.max(0.6, load - 0.15);
    const carry = old.days.flatMap((d) => d.tasks).concat(old.carryNext || []).filter((t) => t.status === "todo" && !t.daily && t.kind !== "mock").slice(0, 4);
    const next = { ...p, planner: { ...old, load } };
    const g = generate(next, mon, 0, null, carry);
    p = updateProfile({
      settings: getSettings(p),
      planner: { weekStart: mon, days: g.days, phase: g.phase, load, history: [...(old.history || []), { weekStart: old.weekStart, done, total: real.length, load: old.load ?? 1 }].slice(-26), sig: sigOf(p) },
    });
  }
  return p;
}

export function regenerate() {
  const p = getProfile() || {};
  const mon = p.planner?.weekStart || mondayOf(todayStr());
  const idx = Math.max(0, Math.round((parse(todayStr()) - parse(mon)) / 864e5));
  const g = generate({ ...p, settings: getSettings(p) }, mon, Math.min(idx, 6), p.planner?.days);
  updateProfile({ planner: { ...p.planner, days: g.days, phase: g.phase, sig: sigOf(p) } });
}

// ---------- автозавершение по действиям ----------
export function autoComplete() {
  const p = getProfile();
  if (!p?.planner) return;
  const today = todayStr();
  const log = p.log?.[today] || {};
  const days = p.planner.days;
  const di = days.findIndex((d) => d.date === today);
  if (di < 0) return;
  let changed = false;
  const consumed = {};
  const keyOf = (t) => t.kind;
  const pass = (list, isToday = false) => list.forEach((t) => {
    if (t.kind === "custom") return;
    if (t.kind === "mock") {
      if (isToday && t.status === "todo" && (log.listening || 0) >= 1 && (log.reading || 0) >= 1 && (log.writing || 0) >= 1) { t.status = "done"; changed = true; }
      return;
    }
    const k = keyOf(t), need = t.need || 1;
    if (t.status === "done") { consumed[k] = (consumed[k] || 0) + need; return; }
    if (t.status !== "todo") return;
    if ((log[k] || 0) - (consumed[k] || 0) >= need) { t.status = "done"; consumed[k] = (consumed[k] || 0) + need; changed = true; }
  });
  pass(days[di].tasks, true);
  // действие вне расписания засчитываем ближайшей будущей задаче того же типа
  for (let i = di + 1; i < 7; i++) pass(days[i].tasks);
  if (changed) updateProfile({ planner: { ...p.planner, days } });
}

// ---------- интерфейс ----------
function barRow(skill, p, st) {
  const info = skillInfo(skill, p);
  const t = skillTarget(st, skill);
  const pct = (v) => Math.max(0, Math.min(100, ((v - 3) / 6) * 100));
  return `<div class="flex items-center gap-2 text-xs"><span class="w-24 text-slate-300">${SKILL_ICONS[skill]} ${SKILL_NAMES[skill]}</span>
    <div class="relative flex-1 h-2.5 bg-slate-800 rounded-full overflow-hidden"><div class="h-full ${info.measured ? "bg-indigo-500" : "bg-slate-600"}" style="width:${pct(info.est)}%"></div>
      <div class="absolute top-0 h-full w-0.5 bg-amber-400" style="left:${pct(t)}%"></div></div>
    <span class="w-24 text-right text-slate-300">${info.est.toFixed(1)} → ${t.toFixed(1)}</span></div>`;
}

export function initPlanner({ onMissingApiKey }) {
  const root = document.getElementById("tab-plan");
  let showSettings = false, showWeek = true, adding = false, lowTime = false, msg = "";

  function taskRow(t, di, isToday) {
    const done = t.status === "done";
    const dead = t.status === "skipped" || t.status === "moved" || t.status === "missed";
    return `<div class="flex items-center gap-2 py-1.5 text-sm ${dead ? "opacity-50" : ""}">
      <input type="checkbox" data-done="${di}:${t.id}" class="accent-indigo-500" ${done ? "checked" : ""} ${dead ? "disabled" : ""}/>
      <span class="flex-1 ${done ? "line-through text-slate-500" : "text-slate-200"}">${t.carry ? "↩ " : ""}${escapeHtml(t.title)} <span class="text-xs text-slate-500">· ${t.min} мин${dead ? ` · ${t.status === "moved" ? "перенесено" : t.status === "skipped" ? "пропущено" : "не выполнено"}` : ""}</span></span>
      ${!done && !dead ? `<button data-open="${t.kind === "lesson" ? t.skill : OPEN_TAB[t.kind] || ""}" class="text-xs px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 ${OPEN_TAB[t.kind] || t.kind === "lesson" ? "" : "hidden"}">Открыть</button>
        ${isToday ? `<button data-move="${di}:${t.id}" title="Перенести на завтра" class="text-xs px-2 py-1 rounded bg-slate-800 hover:bg-slate-700">⏭</button><button data-skip="${di}:${t.id}" title="Пропустить" class="text-xs px-2 py-1 rounded bg-slate-800 hover:bg-slate-700">✕</button>` : ""}` : ""}
    </div>`;
  }

  function settingsHtml(p) {
    const st = getSettings(p);
    return `<div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
      <h3 class="font-bold text-white text-sm">⚙️ Настройки плана</h3>
      <div class="grid sm:grid-cols-3 gap-3 text-sm">
        <label class="space-y-1"><span class="text-slate-400">Общая цель (band)</span><select id="stTarget" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2">${[5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9].map((b) => `<option value="${b}" ${b === st.target ? "selected" : ""}>${b.toFixed(1)}</option>`).join("")}</select></label>
        <label class="space-y-1"><span class="text-slate-400">Дата экзамена</span><input id="stDate" type="date" value="${st.examDate}" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2"/></label>
        <label class="space-y-1"><span class="text-slate-400">Режим нагрузки</span><select id="stMode" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2">${Object.entries(MODES).map(([k, [n]]) => `<option value="${k}" ${k === st.mode ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      </div>
      <div><div class="text-xs text-slate-400 mb-1">Минут в день по дням недели (0 — выходной)</div>
        <div class="grid grid-cols-7 gap-2">${DAY_NAMES.map((n, i) => `<label class="text-center text-xs text-slate-400">${n}<input data-min="${i}" type="number" min="0" max="480" step="5" value="${st.minutes[i]}" class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-1 py-2 text-center text-white"/></label>`).join("")}</div></div>
      <div><div class="text-xs text-slate-400 mb-1">Цели по навыкам (пусто = общая цель)</div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">${SKILLS.map((s) => `<label class="text-xs text-slate-400">${SKILL_NAMES[s]}<input data-st="${s}" type="number" min="4" max="9" step="0.5" value="${st.skillTargets[s] ?? ""}" class="w-full mt-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-white"/></label>`).join("")}</div></div>
      <div class="text-sm"><div class="text-xs text-slate-400 mb-1">Приоритетные навыки (получают больше времени)</div>
        <div class="flex flex-wrap gap-3">${SKILLS.map((s) => `<label class="flex items-center gap-1.5"><input type="checkbox" class="stFocus accent-indigo-500" value="${s}" ${st.focus.includes(s) ? "checked" : ""}/> ${SKILL_NAMES[s]}</label>`).join("")}</div></div>
      <div class="flex gap-2"><button id="stSave" class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold">Сохранить и пересчитать неделю</button>
        <button id="stCancel" class="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm border border-slate-700">Закрыть</button></div></div>`;
  }

  function render() {
    const p0 = getProfile();
    if (!p0 || (!p0.level && !p0.skills)) {
      root.innerHTML = `<div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-slate-300 space-y-3"><p>План строится по вашим оценкам навыков. Начните с диагностики: можно пройти только нужные части.</p>
        <button id="plGoDiag" class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold">Перейти к диагностике</button></div>`;
      document.getElementById("plGoDiag").onclick = () => goTab("placement");
      return;
    }
    const p = ensureWeek();
    const st = getSettings(p);
    const pl = p.planner;
    const today = todayStr();
    const di = pl.days.findIndex((d) => d.date === today);
    const todayTasks = di >= 0 ? pl.days[di].tasks : [];
    const real = pl.days.flatMap((d) => d.tasks).filter((t) => !["moved", "skipped", "missed"].includes(t.status));
    const done = real.filter((t) => t.status === "done").length;
    const pct = real.length ? Math.round((done / real.length) * 100) : 0;
    const dte = daysToExam(st);
    const ov = overallEstimate(p);
    const todayMin = todayTasks.filter((t) => t.status === "todo").reduce((a, t) => a + t.min, 0);
    const stale = pl.sig !== sigOf(p);

    root.innerHTML = `
      <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div class="flex flex-wrap justify-between gap-3">
          <div><h2 class="text-lg font-bold text-white">Ваш план: ${PHASE_LABEL[pl.phase] || ""}</h2>
            <p class="text-xs text-slate-400">Оценка сейчас ≈ ${ov.band.toFixed(1)} (уверенность: ${confidenceOf(ov.n)}) → цель ${st.target.toFixed(1)}${dte != null ? ` · до экзамена ${dte > 0 ? dte + " дн." : "сегодня или прошёл"}` : ""} · нагрузка ×${(pl.load ?? 1).toFixed(2)}</p></div>
          <div class="text-right"><div class="text-2xl font-bold text-amber-400">🔥 ${p.streak || 0}</div><div class="text-xs text-slate-400">дней подряд</div></div>
        </div>
        <div class="space-y-1.5">${SKILLS.map((s) => barRow(s, p, st)).join("")}<p class="text-[11px] text-slate-500">Жёлтая черта — цель. Серый цвет — навык ещё не измерен, оценка приблизительная.</p></div>
        <div><div class="flex justify-between text-xs text-slate-400 mb-1"><span>Неделя: выполнено ${done} из ${real.length}</span><span>${pct}%</span></div>
          <div class="h-2 bg-slate-800 rounded-full overflow-hidden"><div class="h-full bg-indigo-500" style="width:${pct}%"></div></div></div>
        ${stale ? `<div class="p-3 rounded-lg bg-amber-950/30 border border-amber-800 text-sm text-amber-200 flex flex-wrap items-center gap-2">Ваши оценки изменились. <button id="plRefresh" class="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white">Обновить план под новые оценки</button></div>` : ""}
        <div class="flex flex-wrap gap-2">
          <button id="plSettings" class="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs border border-slate-700">⚙️ Настройки</button>
          <button id="plRegen" class="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs border border-slate-700">↻ Пересчитать неделю</button>
          <button id="plAdvice" class="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white">🤖 Совет тьютора</button>
          <button id="plDiag" class="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs border border-slate-700">🎯 Диагностика</button>
          <button id="plPrint" class="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs border border-slate-700">🖨 Печать</button>
          <span class="text-xs text-slate-400 self-center">${escapeHtml(msg)}</span>
        </div>
        <div id="plAdviceBox" class="hidden text-sm text-slate-200 space-y-2"></div>
      </div>
      ${showSettings ? settingsHtml(p) : ""}
      <div class="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-2">
        <div class="flex flex-wrap items-center gap-2"><h3 class="font-bold text-white text-sm mr-auto">Сегодня · ${DAY_NAMES[(parse(today).getDay() + 6) % 7]}, осталось ${todayMin} мин</h3>
          <button id="plLow" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs border border-slate-700">⏱ Мало времени</button>
          <button id="plAdd" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs border border-slate-700">➕ Своя задача</button></div>
        ${lowTime ? `<div class="flex flex-wrap items-center gap-2 text-xs text-slate-300">Сколько минут есть сегодня? ${[15, 30, 45, 60, 90].map((m) => `<button data-low="${m}" class="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white">${m}</button>`).join("")}</div>` : ""}
        ${adding ? `<div class="flex flex-wrap gap-2"><input id="cuTitle" placeholder="Например: разобрать ошибки в эссе" class="flex-1 min-w-[200px] bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"/><input id="cuMin" type="number" value="20" min="5" step="5" class="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-sm"/><button id="cuSave" class="px-3 py-2 rounded-lg bg-indigo-600 text-xs font-semibold">Добавить</button></div>` : ""}
        <div class="divide-y divide-slate-800">${todayTasks.length ? todayTasks.map((t) => taskRow(t, di, true)).join("") : `<p class="text-sm text-slate-400 py-2">На сегодня задач нет: выходной или вы вышли за пределы недели.</p>`}</div>
      </div>
      <details class="bg-slate-900 border border-slate-800 rounded-2xl p-4" ${showWeek ? "open" : ""}><summary class="cursor-pointer text-sm font-semibold text-white">Вся неделя</summary>
        <div class="mt-3 space-y-2">${pl.days.map((d, i) => `<div class="p-3 rounded-xl bg-slate-950 border ${d.date === today ? "border-indigo-600" : "border-slate-800"}">
          <div class="text-xs font-bold ${d.date === today ? "text-indigo-300" : "text-slate-400"} mb-1">${DAY_NAMES[i]} · ${d.date.slice(5)} · ${st.minutes[i]} мин${d.date === today ? " · сегодня" : ""}</div>
          ${d.tasks.length ? d.tasks.map((t) => taskRow(t, i, false)).join("") : `<div class="text-xs text-slate-500">Свободный день</div>`}</div>`).join("")}</div></details>
      ${(pl.history || []).length ? `<div class="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-xs text-slate-400">Прошлые недели: ${pl.history.slice(-6).map((h) => `${h.weekStart.slice(5)}: ${h.done}/${h.total}`).join(" · ")}</div>` : ""}`;

    bind(p);
  }

  function mutate(fn) {
    const p = getProfile();
    const pl = { ...p.planner, days: p.planner.days.map((d) => ({ ...d, tasks: d.tasks.map((t) => ({ ...t })) })) };
    fn(pl);
    updateProfile({ planner: pl });
    render();
  }
  const find = (pl, key) => { const [di, id] = key.split(":"); const d = pl.days[Number(di)]; return { d, di: Number(di), t: d.tasks.find((x) => x.id === id) }; };

  function bind(p) {
    const $ = (id) => document.getElementById(id);
    root.querySelectorAll("[data-done]").forEach((b) => b.addEventListener("change", () => mutate((pl) => { const { t } = find(pl, b.dataset.done); t.status = b.checked ? "done" : "todo"; })));
    root.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => b.dataset.open && goTab(b.dataset.open)));
    root.querySelectorAll("[data-skip]").forEach((b) => b.addEventListener("click", () => mutate((pl) => { find(pl, b.dataset.skip).t.status = "skipped"; })));
    root.querySelectorAll("[data-move]").forEach((b) => b.addEventListener("click", () => mutate((pl) => {
      const { di, t } = find(pl, b.dataset.move);
      t.status = "moved";
      if (di < 6) pl.days[di + 1].tasks.unshift({ ...t, id: uid(), status: "todo", carry: true });
      else pl.carryNext = [...(pl.carryNext || []), { ...t, id: uid(), status: "todo" }];
    })));
    $("plSettings")?.addEventListener("click", () => { showSettings = !showSettings; render(); });
    $("stCancel")?.addEventListener("click", () => { showSettings = false; render(); });
    $("stSave")?.addEventListener("click", () => {
      const cur = getProfile();
      const skillTargets = {};
      root.querySelectorAll("[data-st]").forEach((i) => { const v = parseFloat(i.value); if (v) skillTargets[i.dataset.st] = Math.min(9, Math.max(4, v)); });
      const settings = {
        target: Number($("stTarget").value), examDate: $("stDate").value, mode: $("stMode").value, skillTargets,
        minutes: [...root.querySelectorAll("[data-min]")].map((i) => Math.max(0, Math.min(480, Number(i.value) || 0))),
        focus: [...root.querySelectorAll(".stFocus:checked")].map((c) => c.value),
      };
      updateProfile({ settings });
      regenerate();
      showSettings = false; msg = "План пересчитан"; render();
    });
    $("plRegen")?.addEventListener("click", () => { regenerate(); msg = "Остаток недели пересчитан"; render(); });
    $("plRefresh")?.addEventListener("click", () => { regenerate(); msg = "План обновлён"; render(); });
    $("plDiag")?.addEventListener("click", () => goTab("placement"));
    $("plPrint")?.addEventListener("click", () => window.print());
    $("plLow")?.addEventListener("click", () => { lowTime = !lowTime; render(); });
    $("plAdd")?.addEventListener("click", () => { adding = !adding; render(); });
    $("cuSave")?.addEventListener("click", () => {
      const title = $("cuTitle").value.trim(); const min = Math.max(5, Number($("cuMin").value) || 20);
      if (!title) return;
      mutate((pl) => { const di = pl.days.findIndex((d) => d.date === todayStr()); (pl.days[di] || pl.days[0]).tasks.push({ id: uid(), kind: "custom", custom: true, status: "todo", title, min }); });
      adding = false; render();
    });
    root.querySelectorAll("[data-low]").forEach((b) => b.addEventListener("click", () => {
      const budget = Number(b.dataset.low);
      mutate((pl) => {
        const di = pl.days.findIndex((d) => d.date === todayStr());
        if (di < 0) return;
        let left = budget;
        const todo = pl.days[di].tasks.filter((t) => t.status === "todo");
        const order = [...todo].sort((a, b2) => (a.daily ? 0 : 1) - (b2.daily ? 0 : 1) || (a.carry ? 0 : 1) - (b2.carry ? 0 : 1));
        order.forEach((t) => {
          if (t.min <= left) { left -= t.min; return; }
          if (left >= 15 && ["listening", "reading", "grammar", "speaking", "writing"].includes(t.kind)) { const m = Math.floor(left / 5) * 5; t.min = m; left -= m; return; }
          t.status = "moved";
          if (di < 6) pl.days[di + 1].tasks.unshift({ ...t, id: uid(), status: "todo", carry: true, min: todo.find((x) => x.id === t.id)?.min || t.min });
          else pl.carryNext = [...(pl.carryNext || []), { ...t, id: uid(), status: "todo" }];
        });
      });
      lowTime = false; msg = `План на сегодня ужат до ${budget} мин`; render();
    }));
    $("plAdvice")?.addEventListener("click", async () => {
      const box = $("plAdviceBox"); box.classList.remove("hidden"); box.textContent = "Тьютор анализирует профиль...";
      const st = getSettings(p);
      try {
        const data = await callGeminiJSON({
          systemInstruction: "Ты — опытный преподаватель IELTS Academic. По оценкам навыков, целям и срокам дай по-русски краткую оценку реалистичности цели и 5 конкретных советов, что сделать на ближайшей неделе. Без воды.",
          parts: [{ text: JSON.stringify({ skills: Object.fromEntries(SKILLS.map((s) => [s, { band: skillInfo(s, p).est, evidence: skillInfo(s, p).n }])), targets: { overall: st.target, skills: st.skillTargets }, daysToExam: daysToExam(st), minutesPerDay: st.minutes, cefr: p.level }) }],
          responseSchema: { type: "OBJECT", properties: { summary: { type: "STRING" }, tips: { type: "ARRAY", items: { type: "STRING" } } }, required: ["summary", "tips"] },
          temperature: 0.4,
        });
        box.innerHTML = `<p>${escapeHtml(data.summary)}</p><ul class="list-disc pl-5 space-y-1">${(data.tips || []).map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>`;
      } catch (e) { if (e.message === "API_KEY_MISSING") { box.textContent = ""; onMissingApiKey(); } else box.textContent = "Ошибка: " + e.message; }
    });
  }

  document.addEventListener("profile-updated", render);
  document.addEventListener("activity", () => { autoComplete(); render(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });
  render();
}
