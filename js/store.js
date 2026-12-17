const KEY = "ielts_profile_v1";
export const CEFR = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const SKILLS = ["listening", "reading", "writing", "speaking"];
export const SKILL_NAMES = { listening: "Listening", reading: "Reading", writing: "Writing", speaking: "Speaking" };
export const SKILL_ICONS = { listening: "🎧", reading: "📖", writing: "✍️", speaking: "🎙" };
export const BAND_BY_CEFR = { A1: 3.0, A2: 4.0, B1: 5.0, B2: 6.0, C1: 7.0, C2: 8.0 };

export function getProfile() {
  try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
}
export function saveProfile(p) { localStorage.setItem(KEY, JSON.stringify(p)); }
export function updateProfile(patch) {
  const p = { ...(getProfile() || {}), ...patch };
  saveProfile(p);
  return p;
}
export function todayStr(d = new Date()) { return d.toLocaleDateString("sv"); }
export function touchStreak() {
  const p = getProfile() || {};
  const t = todayStr();
  if (p.lastDay === t) return p.streak || 1;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const streak = p.lastDay === todayStr(y) ? (p.streak || 0) + 1 : 1;
  updateProfile({ lastDay: t, streak });
  return streak;
}
export function goTab(name) {
  document.querySelector(`.main-tab-btn[data-tab="${name}"]`)?.click();
}
export function emitProfileUpdated() { document.dispatchEvent(new CustomEvent("profile-updated")); }

// IELTS: округление до ближайших 0.5 (x.25 -> x.5, x.75 -> (x+1).0)
export const roundBand = (x) => Math.round(x * 2) / 2;

export function priorBand(p = getProfile() || {}) { return BAND_BY_CEFR[p.level] ?? 5.0; }

export function skillInfo(skill, p = getProfile() || {}) {
  const s = p.skills?.[skill];
  return { est: s?.est ?? priorBand(p), n: s?.n ?? 0, measured: s?.est != null, hist: s?.hist || [] };
}
export function confidenceOf(n) { return n < 1 ? "низкая" : n < 3 ? "средняя" : "высокая"; }

export function overallEstimate(p = getProfile() || {}) {
  const vals = SKILLS.map((s) => skillInfo(s, p));
  const avg = vals.reduce((a, v) => a + v.est, 0) / vals.length;
  const n = vals.reduce((a, v) => a + v.n, 0) / vals.length;
  return { band: roundBand(avg), raw: avg, n };
}

// Стартовая (приблизительная) оценка навыка, если реальных данных ещё нет
export function setPrior(skill, band, w = 0.5) {
  const p = getProfile() || {};
  const skills = { ...(p.skills || {}) };
  const cur = skills[skill];
  if (cur && cur.n >= 1) return;
  skills[skill] = { est: band, n: w, hist: [...(cur?.hist || []), { t: Date.now(), b: band, w, src: "prior" }].slice(-80) };
  updateProfile({ skills });
}

// Обновление оценки навыка: взвешенное скользящее среднее, свежие результаты влияют сильнее
export function recordResult(skill, band, meta = {}, w = 1, src = "practice") {
  if (!SKILLS.includes(skill) || !Number.isFinite(band)) return;
  const p = getProfile() || {};
  const skills = { ...(p.skills || {}) };
  const cur = skills[skill] || { est: null, n: 0, hist: [] };
  const hasReal = cur.est != null && cur.n >= 1;
  const nEff = hasReal ? Math.min(cur.n, 6) : 0;
  const est = hasReal ? (cur.est * nEff + band * w) / (nEff + w) : band;
  skills[skill] = {
    est: Math.round(est * 100) / 100,
    n: Math.min((hasReal ? cur.n : 0) + w, 12),
    hist: [...cur.hist, { t: Date.now(), b: band, w, src, ...meta }].slice(-80),
  };
  updateProfile({ skills });
  logActivity(src === "diag" ? "diag" : skill, 1);
  emitProfileUpdated();
}

export function logActivity(kind, count = 1) {
  const p = getProfile() || {};
  const log = { ...(p.log || {}) };
  const d = todayStr();
  log[d] = { ...(log[d] || {}), [kind]: ((log[d] || {})[kind] || 0) + count };
  const keys = Object.keys(log).sort();
  while (keys.length > 120) delete log[keys.shift()];
  updateProfile({ log });
  touchStreak();
  document.dispatchEvent(new CustomEvent("activity", { detail: { kind, count } }));
}
