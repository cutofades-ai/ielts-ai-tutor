import { callGeminiJSON, escapeHtml } from "./gemini.js";
import { OFFICIAL_CRITERIA } from "./criteria.js";
import {
  getProfile, updateProfile, goTab, CEFR, BAND_BY_CEFR, SKILLS, SKILL_NAMES, SKILL_ICONS,
  setPrior, recordResult, overallEstimate, skillInfo, confidenceOf, roundBand, logActivity, emitProfileUpdated,
} from "./store.js";

// ===== 1. Языковой тест (грамматика и лексика) =====
const Q = [
  [0, "She ___ a teacher.", ["is", "are", "am"], 0], [0, "I ___ from Russia.", ["is", "am", "are"], 1], [0, "There ___ two books on the table.", ["is", "are", "be"], 1],
  [1, "Yesterday we ___ to the cinema.", ["go", "went", "gone"], 1], [1, "He is ___ than his brother.", ["tall", "taller", "tallest"], 1], [1, "I have lived here ___ 2020.", ["for", "since", "during"], 1], [1, "What time ___ the shop open?", ["do", "does", "is"], 1],
  [2, "If it rains tomorrow, we ___ at home.", ["stay", "will stay", "would stay"], 1], [2, "I'm not used to ___ up early.", ["get", "getting", "got"], 1], [2, "This book ___ by millions of people.", ["read", "is read", "has read"], 1], [2, "She asked me where ___.", ["I lived", "did I live", "do I live"], 0], [2, "I ___ TV when the phone rang.", ["watched", "was watching", "watch"], 1],
  [3, "If I ___ harder, I would have passed the exam.", ["studied", "had studied", "study"], 1], [3, "He suggested ___ a taxi.", ["to take", "taking", "take"], 1], [3, "By next June, she ___ here for ten years.", ["will work", "will have worked", "works"], 1], [3, "The government must ___ the crisis urgently.", ["tackle", "talk", "say"], 0], [3, "___ tired, he finished the report.", ["Despite being", "Despite of being", "Although being"], 0],
  [4, "Hardly ___ the station when the train left.", ["he reached", "had he reached", "he had reached"], 1], [4, "Her argument was so ___ that nobody could refute it.", ["compelling", "compulsive", "compulsory"], 0], [4, "I wish I ___ that email yesterday.", ["didn't send", "hadn't sent", "wouldn't send"], 1], [4, "The new policy has had a ___ effect on small businesses.", ["detrimental", "detrimented", "detriment"], 0],
  [5, "Not only ___ the deadline, but she also exceeded expectations.", ["she met", "did she meet", "she did meet"], 1], [5, "The minister's remarks were deliberately ___, allowing several interpretations.", ["ambiguous", "ambitious", "ambivalent"], 0], [5, "Were it not for his intervention, the project ___ collapsed.", ["would have", "will have", "had"], 0],
];

export function evaluateLang(ans) {
  const tot = Array(6).fill(0), ok = Array(6).fill(0);
  Q.forEach((q, i) => { tot[q[0]]++; if (ans[i] === q[3]) ok[q[0]]++; });
  let level = -1;
  for (let l = 0; l < 6; l++) { if (ok[l] / tot[l] >= 0.6) level = l; else break; }
  level = Math.max(0, level);
  return { cefr: CEFR[level], band: BAND_BY_CEFR[CEFR[level]], byLevel: CEFR.map((c, l) => `${c}: ${ok[l]}/${tot[l]}`), score: ok.reduce((a, b) => a + b, 0) };
}

// ===== 2. Reading и Listening: мини-тесты =====
const READING = [
  { title: "Urban green spaces", text: "Over the past two decades, city planners have increasingly recognised the value of urban green spaces. Parks, community gardens and tree-lined streets do more than make cities look attractive; research suggests they lower summer temperatures by up to four degrees, absorb rainwater that would otherwise overwhelm drains, and reduce noise. The health benefits are equally significant. A study of 3,000 residents in one European city found that people living within 300 metres of a park were 20 per cent more likely to meet recommended exercise levels. However, green space is not distributed fairly. Wealthier districts typically contain far more parks than low-income areas, where land is often cheaper to develop commercially. Some cities have responded by converting unused railway lines and rooftops into gardens. Critics argue that such projects can raise nearby property prices, pushing out the very residents they were meant to benefit, a process sometimes called green gentrification. Planners therefore increasingly combine new parks with policies to protect affordable housing.",
    qs: [
      { type: "tfng", q: "Green spaces can reduce summer temperatures.", a: "TRUE" },
      { type: "tfng", q: "People living near parks were 20 per cent more likely to meet exercise recommendations.", a: "TRUE" },
      { type: "tfng", q: "Low-income areas generally have more parks than wealthy districts.", a: "FALSE" },
      { type: "tfng", q: "Green rooftops cost less to build than traditional parks.", a: "NOT GIVEN" },
      { type: "mcq", q: "What is meant by green gentrification?", o: ["New green projects raising local prices and displacing residents", "Replacing parks with commercial buildings", "Planting trees along railway lines"], a: "0" },
      { type: "gap", q: "Some cities have turned unused ___ and rooftops into gardens. (TWO WORDS)", a: ["railway lines", "railway line"] },
    ] },
  { title: "Sleep and memory", text: "Sleep is often treated as a luxury by students preparing for exams, yet evidence suggests it is essential for learning. During deep sleep, the brain replays the day's experiences and transfers important information from short-term to long-term memory. In one experiment, two groups memorised the same list of words. The first group slept for eight hours afterwards, while the second stayed awake. When tested twelve hours later, the sleeping group recalled around 40 per cent more words. Researchers also found that naps of 90 minutes, which allow the brain to complete a full sleep cycle, improved performance on problem-solving tasks. By contrast, short naps of ten to twenty minutes mainly boosted alertness rather than memory. The effects of sleep deprivation are cumulative: losing just one hour per night over a week can reduce concentration to a level comparable with mild intoxication. Some scientists believe schools should start later in the morning to match teenagers' natural body clocks, although evidence from trials remains mixed.",
    qs: [
      { type: "tfng", q: "Information moves from short-term to long-term memory during deep sleep.", a: "TRUE" },
      { type: "tfng", q: "The group that stayed awake recalled more words.", a: "FALSE" },
      { type: "tfng", q: "Sleep deprivation affects exam results more than it affects memory.", a: "NOT GIVEN" },
      { type: "tfng", q: "Short naps mainly improve alertness.", a: "TRUE" },
      { type: "mcq", q: "Which nap length improved problem-solving?", o: ["10 to 20 minutes", "90 minutes", "Eight hours"], a: "1" },
      { type: "gap", q: "Losing one hour of sleep per night for a week can reduce concentration to a level similar to mild ___. (ONE WORD)", a: ["intoxication"] },
    ] },
];
const LISTENING = [
  { title: "Library membership", lines: [
    ["A", "Good morning, library desk. How can I help?"], ["B", "Hi, I'd like to join the library. I'm a new student."], ["A", "Of course. Could I have your surname, please?"],
    ["B", "It's Hartley. That's H, A, R, T, L, E, Y."], ["A", "Thanks. And which course are you studying?"], ["B", "Environmental Science. I start on the fourteenth of October."],
    ["A", "Great. Membership is free for students, but there's a five pound deposit for the locker. Actually, no, sorry, it's seven pounds now. It went up last month."],
    ["B", "That's fine. What are the opening hours?"], ["A", "We're open until nine in the evening on weekdays, but only until five on Saturdays. We're closed on Sundays."],
    ["B", "Can I borrow books for a month?"], ["A", "Undergraduates can borrow up to ten books for three weeks."], ["B", "Oh, three weeks. Okay, thank you."] ],
    qs: [
      { type: "gap", q: "Student's surname: ___ (ONE WORD)", a: ["hartley"] },
      { type: "gap", q: "Course: ___ (TWO WORDS)", a: ["environmental science"] },
      { type: "gap", q: "Locker deposit: £___", a: ["7", "seven"] },
      { type: "gap", q: "Library closes on weekdays at ___ p.m.", a: ["9", "nine", "9 pm", "9pm"] },
      { type: "mcq", q: "On Saturdays the library is open", o: ["until 5 p.m.", "until 9 p.m.", "all day"], a: "0" },
      { type: "mcq", q: "Undergraduates can borrow books for", o: ["one month", "two weeks", "three weeks"], a: "2" },
    ] },
  { title: "Urban beekeeping", lines: [
    ["L", "Good afternoon everyone. Today's lecture is about urban beekeeping, which has become surprisingly popular in large cities. In London alone, the number of registered hives rose from around one thousand in two thousand and eight to over six thousand last year."],
    ["L", "You might think cities are bad places for bees, but in fact urban bees often produce more honey than rural ones, mainly because parks and gardens offer a wider variety of flowers throughout the year. An average city hive can produce around thirty kilograms of honey annually, compared with twenty in the countryside."],
    ["L", "However, there are risks. The biggest concern isn't pollution, as many people assume, but competition. Too many hives in one area means bees must travel further to find food. Researchers therefore recommend no more than five hives per square kilometre."],
    ["L", "Finally, a word about training. New beekeepers should complete a course of at least six weeks before starting their own hive."] ],
    qs: [
      { type: "gap", q: "Registered hives in London last year: over ___", a: ["6000", "six thousand", "6,000"] },
      { type: "gap", q: "Honey from an average city hive per year: ___ kg", a: ["30", "thirty"] },
      { type: "mcq", q: "Why do urban bees often produce more honey?", o: ["There is less pollution", "There is a wider variety of flowers", "The climate is warmer"], a: "1" },
      { type: "mcq", q: "The biggest concern is", o: ["pollution", "disease", "competition between hives"], a: "2" },
      { type: "gap", q: "Maximum hives per square kilometre: ___", a: ["5", "five"] },
      { type: "gap", q: "Minimum length of a training course: ___ weeks", a: ["6", "six"] },
    ] },
];
const SCALE = {
  reading: [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5]],
  listening: [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5]],
};
function bandFrom(kind, correct, total) {
  const scaled = Math.round((correct / total) * 40);
  const b = SCALE[kind].find(([m]) => scaled >= m)?.[1] ?? 4.5;
  return Math.min(7.5, b); // короткий тест не различает уровни выше 7.5
}
const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ").replace(/[.,]$/, "");

// ===== 3. Speaking: самооценка =====
const CANDO = [
  "Я могу рассказать о себе, семье и работе простыми предложениями",
  "Я могу связно рассказывать о прошлых событиях",
  "Я могу говорить 1–2 минуты на знакомую тему без подготовки",
  "Я могу объяснить своё мнение и привести пример",
  "Я могу обсуждать абстрактные темы (общество, технологии, образование)",
  "Я могу перефразировать, если не знаю нужного слова",
  "Я могу понимать носителей и быстро реагировать на вопросы",
  "Я чувствую, что меня легко понять по произношению",
];

// ===== 4. Writing: мини-эссе =====
const WRITING_PROMPT = "Some people think that children should start learning a foreign language at primary school. To what extent do you agree or disagree?";
const WR_SCHEMA = {
  type: "OBJECT",
  properties: { task: { type: "NUMBER" }, coherence: { type: "NUMBER" }, lexical: { type: "NUMBER" }, grammar: { type: "NUMBER" }, comment: { type: "STRING" } },
  required: ["task", "coherence", "lexical", "grammar", "comment"],
};

function lineChart(p) {
  const colors = { listening: "#22d3ee", reading: "#a78bfa", writing: "#f472b6", speaking: "#fbbf24" };
  const pts = SKILLS.flatMap((s) => skillInfo(s, p).hist.filter((h) => h.src !== "prior").map((h) => ({ s, t: h.t, b: h.b })));
  if (pts.length < 2) return `<p class="text-xs text-slate-500">График появится после двух и более результатов.</p>`;
  const t0 = Math.min(...pts.map((x) => x.t)), t1 = Math.max(...pts.map((x) => x.t)) || t0 + 1;
  const W = 520, H = 150, px = (t) => 30 + ((t - t0) / Math.max(1, t1 - t0)) * (W - 45), py = (b) => H - 20 - ((b - 3) / 6) * (H - 35);
  const grid = [4, 5, 6, 7, 8, 9].map((b) => `<line x1="30" x2="${W - 10}" y1="${py(b)}" y2="${py(b)}" stroke="#1e293b"/><text x="4" y="${py(b) + 3}" fill="#64748b" font-size="9">${b}</text>`).join("");
  const lines = SKILLS.map((s) => {
    const a = pts.filter((x) => x.s === s).sort((x, y) => x.t - y.t);
    if (!a.length) return "";
    return `<polyline fill="none" stroke="${colors[s]}" stroke-width="2" points="${a.map((x) => `${px(x.t).toFixed(1)},${py(x.b).toFixed(1)}`).join(" ")}"/>` + a.map((x) => `<circle cx="${px(x.t).toFixed(1)}" cy="${py(x.b).toFixed(1)}" r="2.5" fill="${colors[s]}"/>`).join("");
  }).join("");
  const legend = SKILLS.map((s) => `<span style="color:${colors[s]}">● ${SKILL_NAMES[s]}</span>`).join(" &nbsp; ");
  return `<svg viewBox="0 0 ${W} ${H}" class="w-full">${grid}${lines}</svg><div class="text-xs mt-1">${legend}</div>`;
}

export function initAssess({ onMissingApiKey }) {
  const root = document.getElementById("tab-placement");
  let draft = "", view = "home", idx = 0, answers = [], sel = null, busy = false, err = "", result = null, played = false, playing = false;
  const card = (inner) => `<div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">${inner}</div>`;
  const btn = "px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm border border-slate-700";
  const btnP = "px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold disabled:opacity-50";

  // ---------- главная: профиль ----------
  function home() {
    const p = getProfile() || {};
    const ov = overallEstimate(p);
    const measured = SKILLS.filter((s) => skillInfo(s, p).n >= 1).length;
    const stat = p.grammarStats ? Object.values(p.grammarStats).reduce((a, v) => ({ c: a.c + v.c, t: a.t + v.t }), { c: 0, t: 0 }) : { c: 0, t: 0 };
    let deck = []; try { deck = JSON.parse(localStorage.getItem("ielts_vocab_v1")) || []; } catch {}
    const rows = SKILLS.map((s) => {
      const i = skillInfo(s, p);
      return `<div class="flex items-center gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
        <div class="text-2xl">${SKILL_ICONS[s]}</div><div class="flex-1"><div class="text-sm font-semibold text-white">${SKILL_NAMES[s]}: ${i.est.toFixed(1)}</div>
        <div class="text-xs text-slate-400">${i.measured ? `результатов: ${i.hist.filter((h) => h.src !== "prior").length} · уверенность: ${confidenceOf(i.n)}` : "ещё не измерен: оценка по уровню языка"}</div></div></div>`;
    }).join("");
    const tiles = [
      ["lang", "🔤", "Язык: грамматика и лексика", "24 вопроса, ≈7 мин. Определяет CEFR и стартовые оценки", p.level ? `Сейчас: ${p.level}` : ""],
      ["reading", "📖", "Reading: мини-тест", "Текст и 6 вопросов, ≈10 мин", ""],
      ["listening", "🎧", "Listening: мини-тест", "Короткая запись (озвучивает браузер) и 6 вопросов, ≈8 мин", ""],
      ["writing", "✍️", "Writing: короткое эссе", "120+ слов, оценка AI по критериям", ""],
      ["speaking", "🎙", "Speaking: самооценка", "8 утверждений. Точнее оценит запись во вкладке Speaking", ""],
    ].map(([id, ic, t, d, extra]) => `<button data-diag="${id}" class="text-left p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500">
      <div class="text-sm font-semibold text-white">${ic} ${t}</div><div class="text-xs text-slate-400 mt-1">${d}</div>${extra ? `<div class="text-xs text-indigo-300 mt-1">${escapeHtml(extra)}</div>` : ""}</button>`).join("");
    root.innerHTML = card(`
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div><h2 class="text-xl font-bold text-white">Профиль уровня</h2>
          <p class="text-sm text-slate-300">Общая оценка ≈ <b class="text-white">${ov.band.toFixed(1)}</b> · уверенность: ${confidenceOf(ov.n)} (${measured} из 4 навыков измерены)</p></div>
        <button id="toPlan" class="${btnP}">Открыть план →</button></div>
      <div class="grid sm:grid-cols-2 gap-2">${rows}</div>
      <div class="text-xs text-slate-400">Язык: ${p.level ? `CEFR ${p.level}` : "не определён"} · грамматика: ${stat.t ? Math.round((stat.c / stat.t) * 100) + "% верных" : "нет данных"} · слов в колоде: ${deck.length}</div>
      <div><h3 class="text-sm font-semibold text-white mb-1">Динамика результатов</h3>${lineChart(p)}</div>
      <hr class="border-slate-800"/>
      <div><h3 class="text-sm font-semibold text-white">Диагностика (можно проходить по частям и повторять)</h3>
        <p class="text-xs text-slate-400 mb-2">Любые результаты в Reading, Listening, Writing и Speaking автоматически уточняют оценку. Чем больше данных, тем точнее план.</p>
        <div class="grid sm:grid-cols-2 gap-2">${tiles}</div></div>`);
    document.getElementById("toPlan").onclick = () => goTab("plan");
    root.querySelectorAll("[data-diag]").forEach((b) => b.addEventListener("click", () => start(b.dataset.diag)));
  }

  function start(kind) {
    view = kind; idx = 0; answers = []; if (kind === "writing") draft = ""; sel = null; result = null; err = ""; played = false; busy = false;
    if (kind === "reading") sel = READING[Math.floor(Math.random() * READING.length)];
    if (kind === "listening") sel = LISTENING[Math.floor(Math.random() * LISTENING.length)];
    render();
  }

  // ---------- язык ----------
  function langQ() {
    const [, q, opts] = Q[idx];
    return card(`<div class="flex justify-between text-xs text-slate-400"><span>Вопрос ${idx + 1} из ${Q.length}</span><button id="bk" class="underline">Выйти</button></div>
      <div class="h-2 bg-slate-800 rounded-full overflow-hidden"><div class="h-full bg-indigo-500" style="width:${(idx / Q.length) * 100}%"></div></div>
      <p class="text-lg text-white font-medium">${escapeHtml(q)}</p>
      <div class="space-y-2">${opts.map((o, i) => `<button data-a="${i}" class="w-full text-left px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500 text-sm text-slate-100">${escapeHtml(o)}</button>`).join("")}
      <button data-a="-1" class="w-full text-left px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-sm text-slate-400">Не знаю</button></div>`);
  }
  function langResult() {
    const r = result;
    return card(`<h2 class="text-xl font-bold text-white">Язык: ${r.cefr} · ≈ IELTS ${r.band.toFixed(1)}</h2>
      <p class="text-sm text-slate-400">Верных: ${r.score} из ${Q.length}. ${escapeHtml(r.byLevel.join(" · "))}</p>
      <p class="text-sm text-slate-300">Для навыков, которые ещё не измерены, поставлены стартовые оценки по этому уровню. Они уточнятся после практики и мини-тестов.</p>
      <button id="bk" class="${btnP}">К профилю</button>`);
  }

  // ---------- Reading / Listening ----------
  function qHtml(item, kind) {
    return item.qs.map((q, i) => `<div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2"><p class="text-sm text-white">${i + 1}. ${escapeHtml(q.q)}</p>
      ${q.type === "tfng" ? `<div class="flex gap-2 flex-wrap">${["TRUE", "FALSE", "NOT GIVEN"].map((o) => `<label class="px-3 py-1.5 rounded-lg border border-slate-700 text-sm cursor-pointer"><input type="radio" name="q${i}" value="${o}" class="mr-1 accent-indigo-500"/>${o}</label>`).join("")}</div>`
      : q.type === "mcq" ? `<div class="space-y-1">${q.o.map((o, j) => `<label class="flex gap-2 text-sm text-slate-200 cursor-pointer"><input type="radio" name="q${i}" value="${j}" class="accent-indigo-500"/>${escapeHtml(o)}</label>`).join("")}</div>`
      : `<input data-gap="${i}" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" placeholder="Ответ"/>`}
      <div data-fb="${i}" class="text-xs"></div></div>`).join("");
  }
  function collect(item) {
    return item.qs.map((q, i) => q.type === "gap" ? norm(root.querySelector(`[data-gap="${i}"]`)?.value) : root.querySelector(`input[name="q${i}"]:checked`)?.value || "");
  }
  function gradeSet(item, kind) {
    const a = collect(item);
    let c = 0;
    item.qs.forEach((q, i) => {
      const ok = q.type === "gap" ? q.a.map(norm).includes(a[i]) : q.type === "tfng" ? a[i] === q.a : a[i] === q.a;
      if (ok) c++;
      const fb = root.querySelector(`[data-fb="${i}"]`);
      const right = q.type === "gap" ? q.a[0] : q.type === "mcq" ? q.o[Number(q.a)] : q.a;
      fb.className = "text-xs " + (ok ? "text-emerald-400" : "text-rose-400");
      fb.textContent = ok ? "✅ Верно" : `❌ Правильный ответ: ${right}`;
    });
    const band = bandFrom(kind, c, item.qs.length);
    const w = kind === "listening" && !("speechSynthesis" in window) ? 0.3 : 0.8;
    recordResult(kind, band, { correct: c, total: item.qs.length }, w, "diag");
    result = { c, band };
    root.querySelector("#res").innerHTML = `<div class="p-3 rounded-xl bg-indigo-950/40 border border-indigo-800 text-sm text-indigo-100">Результат: ${c} из ${item.qs.length} · оценка навыка ≈ ${band.toFixed(1)} (мини-тест даёт приблизительную оценку, точнее её уточнит практика).</div>`;
    root.querySelector("#sub").disabled = true;
  }
  function speakLines(lines) {
    if (!("speechSynthesis" in window)) return false;
    const voices = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
    const speakers = [...new Set(lines.map((l) => l[0]))];
    let i = 0; playing = true;
    const next = () => {
      if (i >= lines.length || !playing) { playing = false; const b = document.getElementById("play"); if (b) b.textContent = "✓ Прослушано"; return; }
      const [sp, text] = lines[i++];
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-GB"; u.rate = 0.95;
      const si = speakers.indexOf(sp);
      if (voices.length) u.voice = voices[(si * 2) % voices.length];
      u.pitch = si === 0 ? 1 : 0.8;
      u.onend = () => setTimeout(next, 350);
      u.onerror = () => { playing = false; };
      speechSynthesis.speak(u);
    };
    speechSynthesis.cancel(); next();
    return true;
  }
  function testView(kind) {
    const item = sel;
    const head = `<div class="flex justify-between items-center"><h2 class="text-lg font-bold text-white">${kind === "reading" ? "📖 Reading" : "🎧 Listening"}: ${escapeHtml(item.title)}</h2><button id="bk" class="text-xs underline text-slate-400">Выйти</button></div>`;
    const body = kind === "reading"
      ? `<article class="p-4 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 leading-relaxed">${escapeHtml(item.text)}</article>`
      : `<div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2"><button id="play" class="${btnP}">▶ Включить запись (один раз)</button>
          <p class="text-xs text-slate-400">${"speechSynthesis" in window ? "Запись озвучивает ваш браузер. Читайте вопросы, пока звучит." : "В этом браузере нет синтеза речи: прочитайте текст ниже. Оценка будет менее точной."}</p>
          ${"speechSynthesis" in window ? "" : `<div class="text-sm text-slate-300">${item.lines.map((l) => escapeHtml(l[1])).join(" ")}</div>`}</div>`;
    return card(`${head}${body}${qHtml(item, kind)}<div class="flex gap-2"><button id="sub" class="${btnP}">Проверить</button></div><div id="res"></div>`);
  }

  // ---------- Writing ----------
  function writingView() {
    return card(`<div class="flex justify-between items-center"><h2 class="text-lg font-bold text-white">✍️ Writing: мини-эссе</h2><button id="bk" class="text-xs underline text-slate-400">Выйти</button></div>
      <p class="p-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200">${WRITING_PROMPT}</p>
      <textarea id="wrText" class="w-full h-56 bg-slate-950 border border-slate-700 rounded-xl p-3 text-sm text-white" placeholder="Напишите 120+ слов за 20 минут">${escapeHtml(draft)}</textarea>
      <div class="flex items-center gap-3"><span id="wc" class="text-xs text-slate-400">${draft.trim().split(/\s+/).filter(Boolean).length} слов</span><button id="wrSend" class="${btnP}" ${busy ? "disabled" : ""}>${busy ? "Оцениваем..." : "Оценить (AI)"}</button></div>
      ${err ? `<p class="text-sm text-rose-400">${escapeHtml(err)}</p>` : ""}
      ${result ? `<div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1 text-sm"><div class="text-lg font-semibold text-white">≈ Band ${result.band.toFixed(1)}</div>
        <div class="text-slate-300">Task ${result.task} · Coherence ${result.coherence} · Lexical ${result.lexical} · Grammar ${result.grammar}</div><p class="text-slate-300">${escapeHtml(result.comment)}</p></div>` : ""}`);
  }

  // ---------- Speaking ----------
  function speakingView() {
    return card(`<div class="flex justify-between items-center"><h2 class="text-lg font-bold text-white">🎙 Speaking: самооценка</h2><button id="bk" class="text-xs underline text-slate-400">Выйти</button></div>
      <p class="text-xs text-slate-400">Оцените каждое утверждение: 0 — не могу, 1 — с трудом, 2 — уверенно, 3 — легко. Самооценка даёт лишь приблизительную оценку; реальные данные появятся после записи ответа во вкладке Speaking.</p>
      ${CANDO.map((t, i) => `<div class="p-3 rounded-xl bg-slate-950 border border-slate-800"><p class="text-sm text-white mb-2">${i + 1}. ${t}</p><div class="flex gap-2">${[0, 1, 2, 3].map((v) => `<label class="px-3 py-1 rounded-lg border border-slate-700 text-sm cursor-pointer"><input type="radio" name="cd${i}" value="${v}" class="mr-1 accent-indigo-500"/>${v}</label>`).join("")}</div></div>`).join("")}
      <button id="cdSend" class="${btnP}">Сохранить оценку</button><div id="res"></div>`);
  }

  function render() {
    if (view === "home") { home(); return; }
    if (view === "lang") root.innerHTML = result ? langResult() : langQ();
    else if (view === "reading" || view === "listening") root.innerHTML = testView(view);
    else if (view === "writing") root.innerHTML = writingView();
    else if (view === "speaking") root.innerHTML = speakingView();
    bind();
  }
  const back = () => { view = "home"; speechSynthesis?.cancel?.(); playing = false; render(); };

  function bind() {
    const $ = (id) => document.getElementById(id);
    $("bk")?.addEventListener("click", back);
    root.querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", () => {
      answers.push(Number(b.dataset.a)); idx++;
      if (idx >= Q.length) {
        const r = evaluateLang(answers); result = r;
        updateProfile({ level: r.cefr, band: r.band, byLevel: r.byLevel });
        SKILLS.forEach((s) => setPrior(s, r.band, 0.5));
        logActivity("diag"); emitProfileUpdated();
      }
      render();
    }));
    $("play")?.addEventListener("click", () => {
      if (played) return; played = true; $("play").textContent = "🔊 Идёт запись...";
      if (!speakLines(sel.lines)) $("play").textContent = "Синтез речи недоступен";
    });
    $("sub")?.addEventListener("click", () => { playing = false; speechSynthesis?.cancel?.(); gradeSet(sel, view); });
    const ta = $("wrText");
    ta?.addEventListener("input", () => { draft = ta.value; $("wc").textContent = (ta.value.trim().split(/\s+/).filter(Boolean).length) + " слов"; });
    $("wrSend")?.addEventListener("click", async () => {
      const text = ta.value.trim(); const words = text.split(/\s+/).filter(Boolean).length;
      if (words < 60) { err = "Напишите хотя бы 60 слов."; render(); ta.value = text; return; }
      busy = true; err = ""; result = null; render(); $("wrText").value = text;
      try {
        const d = await callGeminiJSON({
          systemInstruction: `Ты — экзаменатор IELTS Academic Writing Task 2. Оцени мини-эссе по официальным критериям (шаг 0.5, строго, но с поправкой на короткую длину: Task Response не выше 6.5 при длине менее 250 слов). Комментарий на русском: 3–4 предложения с главными недостатками.\n${OFFICIAL_CRITERIA.writing2}`,
          parts: [{ text: `Prompt: ${WRITING_PROMPT}\n\nEssay (${words} words):\n${text}` }], responseSchema: WR_SCHEMA, temperature: 0.2,
        });
        const avg = (d.task + d.coherence + d.lexical + d.grammar) / 4;
        const band = Math.min(8, Math.floor(avg * 2) / 2);
        result = { ...d, band };
        recordResult("writing", band, { words }, 0.7, "diag");
      } catch (e) { if (e.message === "API_KEY_MISSING") onMissingApiKey(); else err = "Ошибка: " + e.message; }
      busy = false; render(); if (result) { /* текст не сохраняем */ }
    });
    $("cdSend")?.addEventListener("click", () => {
      const vals = CANDO.map((_, i) => root.querySelector(`input[name="cd${i}"]:checked`)?.value);
      if (vals.some((v) => v == null)) { $("res").innerHTML = `<p class="text-sm text-rose-400">Ответьте на все утверждения.</p>`; return; }
      const total = vals.reduce((a, v) => a + Number(v), 0);
      const band = roundBand(4 + 4 * (total / (CANDO.length * 3)));
      recordResult("speaking", band, { self: total }, 0.4, "diag");
      $("res").innerHTML = `<div class="p-3 rounded-xl bg-indigo-950/40 border border-indigo-800 text-sm text-indigo-100">Самооценка ≈ ${band.toFixed(1)}. Уточните её записью ответа во вкладке Speaking.</div>`;
    });
  }

  document.addEventListener("profile-updated", () => { if (view === "home") render(); });
  render();
}
