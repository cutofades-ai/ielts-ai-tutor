import { DEFAULT_MODEL, DEFAULT_PROXY_URL, STORAGE_KEYS } from "./config.js";
import { OFFICIAL_CRITERIA } from "./criteria.js";
import { initSpeaking } from "./speaking.js";
import { initWriting } from "./writing.js";
import { initReading } from "./reading.js";
import { prewarmPool } from "./gemini.js";
import { initLessons } from "./lessons.js";
import { initAssess } from "./assess.js";
import { initPlanner } from "./planner.js";
import { initVocab } from "./vocab.js";
import { initGrammar } from "./grammar.js";
import { getProfile } from "./store.js";
import { initListening, preloadListeningAudio, stopListeningAudio } from "./listening.js";

let deferredInstallPrompt = null;

function registerPWA() {
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.protocol === "http:")) {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.warn("SW registration skipped:", err);
    });
  }

  const installBtn = document.getElementById("installAppBtn");
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    installBtn.classList.remove("hidden");
  });

  installBtn.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    installBtn.classList.add("hidden");
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    installBtn.classList.add("hidden");
  });
}

function switchTab(tabName) {
  if (tabName !== "listening") stopListeningAudio();

  document.querySelectorAll(".main-tab-btn").forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.className = active
      ? "main-tab-btn flex-1 min-w-[120px] px-4 py-2.5 rounded-xl text-sm font-semibold transition bg-indigo-600 text-white shadow-lg shadow-indigo-950/50"
      : "main-tab-btn flex-1 min-w-[120px] px-4 py-2.5 rounded-xl text-sm font-semibold transition text-slate-300 hover:bg-slate-800";
  });

  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`);
  });

  if (tabName === "listening") {
    preloadListeningAudio();
  }
}

function openApiModal() {
  document.getElementById("proxyUrlInput").value = localStorage.getItem(STORAGE_KEYS.PROXY_URL) || DEFAULT_PROXY_URL || "";
  document.getElementById("apiKeyInput").value = localStorage.getItem(STORAGE_KEYS.API_KEY) || "";
  document.getElementById("apiModelSelect").value = localStorage.getItem(STORAGE_KEYS.MODEL) || DEFAULT_MODEL;
  document.getElementById("fastGradingChk").checked = localStorage.getItem("ielts_fast_grading") === "1";
  document.getElementById("providerSelect").value = localStorage.getItem(STORAGE_KEYS.PROVIDER) === "openai" ? "openai" : "gemini";
  document.getElementById("oaKeyInput").value = localStorage.getItem(STORAGE_KEYS.OPENAI_KEY) || "";
  document.getElementById("oaBaseInput").value = localStorage.getItem(STORAGE_KEYS.OPENAI_BASE) || "";
  document.getElementById("oaModelInput").value = localStorage.getItem(STORAGE_KEYS.OPENAI_MODEL) || "";
  document.getElementById("oaSttInput").value = localStorage.getItem(STORAGE_KEYS.OPENAI_STT) || "";
  document.getElementById("oaTtsInput").value = localStorage.getItem(STORAGE_KEYS.OPENAI_TTS) || "";
  document.getElementById("apiModal").classList.remove("hidden");
}

function closeApiModal() {
  document.getElementById("apiModal").classList.add("hidden");
}

function openCriteriaModal() {
  showCriteriaTab("speaking");
  document.getElementById("criteriaModal").classList.remove("hidden");
}

function showCriteriaTab(tab) {
  document.querySelectorAll(".cr-tab-btn").forEach((btn) => {
    btn.className =
      btn.dataset.crTab === tab
        ? "cr-tab-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white"
        : "cr-tab-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300";
  });
  document.getElementById("criteriaViewer").textContent = OFFICIAL_CRITERIA[tab] || "";
}

document.addEventListener("DOMContentLoaded", () => {
  registerPWA();

  document.getElementById("mainTabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".main-tab-btn");
    if (btn) switchTab(btn.dataset.tab);
  });

  // Скрытый вызов настроек API: двойной клик по логотипу или Ctrl+Shift+K
  document.getElementById("appBrandTitle")?.addEventListener("dblclick", openApiModal);
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openApiModal();
    }
  });

  document.getElementById("closeApiModalBtn").addEventListener("click", closeApiModal);
  document.getElementById("cancelApiModalBtn").addEventListener("click", closeApiModal);
  document.getElementById("saveApiBtn").addEventListener("click", () => {
    localStorage.setItem(STORAGE_KEYS.PROXY_URL, document.getElementById("proxyUrlInput").value.trim());
    localStorage.setItem(STORAGE_KEYS.API_KEY, document.getElementById("apiKeyInput").value.trim());
    localStorage.setItem(STORAGE_KEYS.MODEL, document.getElementById("apiModelSelect").value);
    localStorage.setItem(STORAGE_KEYS.PROVIDER, document.getElementById("providerSelect").value);
    [["OPENAI_KEY", "oaKeyInput"], ["OPENAI_BASE", "oaBaseInput"], ["OPENAI_MODEL", "oaModelInput"], ["OPENAI_STT", "oaSttInput"], ["OPENAI_TTS", "oaTtsInput"]].forEach(([k, id]) =>
      localStorage.setItem(STORAGE_KEYS[k], document.getElementById(id).value.trim()));
    localStorage.setItem("ielts_fast_grading", document.getElementById("fastGradingChk").checked ? "1" : "0");
    closeApiModal();
  });

  document.getElementById("openCriteriaModalBtn").addEventListener("click", openCriteriaModal);
  document.getElementById("closeCriteriaModalBtn").addEventListener("click", () => document.getElementById("criteriaModal").classList.add("hidden"));
  document.getElementById("okCriteriaModalBtn").addEventListener("click", () => document.getElementById("criteriaModal").classList.add("hidden"));
  document.querySelectorAll(".cr-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => showCriteriaTab(btn.dataset.crTab));
  });

  const handleMissingKey = () => {
    alert("Настрой доступ к AI (укажи Worker URL или API-ключ).");
    openApiModal();
  };

  initSpeaking({ onMissingApiKey: handleMissingKey });
  initWriting({ onMissingApiKey: handleMissingKey });
  initReading({ onMissingApiKey: handleMissingKey });
  initListening({ onMissingApiKey: handleMissingKey });
  initLessons();
  setTimeout(prewarmPool, 3000);
  initAssess({ onMissingApiKey: handleMissingKey });
  initPlanner({ onMissingApiKey: handleMissingKey });
  initVocab({ onMissingApiKey: handleMissingKey });
  initGrammar({ onMissingApiKey: handleMissingKey });
  { const pr = getProfile(); switchTab(pr?.level || pr?.skills ? "plan" : "placement"); }
});