"use strict";
const boards = {
  Forest: ["#eef0d9", "#799567"],
  Walnut: ["#ecd7b6", "#ad7956"],
  Ocean: ["#e2edf0", "#7196a6"],
  Slate: ["#e5e6e3", "#848d91"],
  Plum: ["#eee2ea", "#a77d99"],
  Sand: ["#f7e9cc", "#c2a074"],
};
const sets = ["classic", "merida", "chessnut", "fantasy", "spatial", "celtic"];
const avatars = {
  owl: [0.86, 0.94],
  fox: [1.12, 1.03],
  robot: [0.78, 0.97],
  cat: [1.2, 0.99],
  panda: [0.88, 0.89],
  penguin: [1.06, 1.08],
};
const languages = {
  en: ["gb", "English", "en-US"],
  uz: ["uz", "O‘zbekcha", "uz-UZ"],
  ru: ["ru", "Русский", "ru-RU"],
};
const prefDefaults = {
  lang: "en",
  dark: false,
  board: "Forest",
  pieces: "classic",
  avatar: "owl",
  sounds: true,
  volume: 65,
  narrate: false,
};
const prefs = { ...prefDefaults };
try {
  const value = JSON.parse(localStorage.getItem("oe-settings-v2") || "{}");
  for (const field of ["dark", "sounds", "narrate"])
    if (typeof value[field] === "boolean") prefs[field] = value[field];
  if (Number.isFinite(value.volume))
    prefs.volume = Math.max(0, Math.min(100, value.volume));
  if (Object.hasOwn(languages, value.lang)) prefs.lang = value.lang;
  if (Object.hasOwn(boards, value.board)) prefs.board = value.board;
  if (Object.hasOwn(avatars, value.avatar)) prefs.avatar = value.avatar;
  if (sets.includes(value.pieces)) prefs.pieces = value.pieces;
} catch {}
// Chess Lab: language and appearance come from the shared shell, and board colours and
// piece sets are shared with the puzzle trainer through "chesslab-board".
const sharedBoards = {
  grove: "Forest", mint: "Forest", walnut: "Walnut", clay: "Walnut",
  lake: "Ocean", slate: "Slate", plum: "Plum", sand: "Sand",
};
const boardIds = {
  Forest: "grove", Walnut: "walnut", Ocean: "lake", Slate: "slate", Plum: "plum", Sand: "sand",
};
const sharedSets = ["classic", "chessnut", "fantasy", "spatial", "celtic"];
if (window.ChessLab) {
  prefs.lang = window.ChessLab.lang;
  prefs.dark = window.ChessLab.theme === "dark";
}
try {
  const shared = JSON.parse(localStorage.getItem("chesslab-board") || "{}");
  if (Object.hasOwn(sharedBoards, shared.boardTheme))
    prefs.board = sharedBoards[shared.boardTheme];
  if (sharedSets.includes(shared.pieceStyle)) prefs.pieces = shared.pieceStyle;
} catch {}
function writePrefs() {
  try {
    localStorage.setItem("oe-settings-v2", JSON.stringify(prefs));
  } catch {}
}
function writeSharedBoard() {
  try {
    const shared = JSON.parse(localStorage.getItem("chesslab-board") || "{}");
    // Keep the puzzle board's own choice when it maps to the same explorer theme.
    if (sharedBoards[shared.boardTheme] !== prefs.board)
      shared.boardTheme = boardIds[prefs.board];
    if (sharedSets.includes(prefs.pieces)) shared.pieceStyle = prefs.pieces;
    localStorage.setItem("chesslab-board", JSON.stringify(shared));
  } catch {}
}
function applyLook() {
  const root = document.documentElement;
  root.dataset.theme = prefs.dark ? "dark" : "light";
  root.lang = prefs.lang;
  const [a, b] = boards[prefs.board];
  root.style.setProperty("--square-light", a);
  root.style.setProperty("--square-dark", b);
}
applyLook();
const ui = (s) => window.uiText?.(s, prefs.lang) ?? s;
const lesson = (s) => window.lessonText?.(s, prefs.lang) ?? s;
const explain = (history) =>
  window.localizedCoach?.(history, prefs.lang) ?? coach(history);
function pieceDirectory() {
  return prefs.pieces === "classic" ? "pieces/" : "sets/" + prefs.pieces + "/";
}
function avatarName(id) {
  return id.charAt(0).toUpperCase() + id.slice(1);
}
let audioContext;
function audioBus() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return null;
  if (!audioContext) audioContext = new Audio();
  if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
  return audioContext;
}
function boardSound(kind) {
  if (!prefs.sounds || !prefs.volume) return;
  const ctx = audioBus();
  if (!ctx) return;
  const volume = prefs.volume / 100,
    start = ctx.currentTime + 0.005;
  function note(frequency, at, length, gain, type = "sine", end = frequency) {
    const osc = ctx.createOscillator(),
      amp = ctx.createGain(),
      t = start + at;
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + length);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(
      Math.max(0.0002, gain * volume),
      t + 0.003,
    );
    amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length + 0.01);
    osc.onended = () => {
      osc.disconnect();
      amp.disconnect();
    };
  }
  if (kind === "mate" || kind === "resign") {
    const chord = kind === "mate" ? [392, 494, 587] : [392, 330, 262];
    chord.forEach((f, i) => note(f, 0.11 * i, 0.28, 0.12));
    return;
  }
  note(kind === "capture" ? 310 : 560, 0, 0.055, 0.3, "triangle", 100);
  note(1250, 0.002, 0.024, 0.1, "sine", 480);
  if (kind === "capture") note(195, 0.035, 0.095, 0.21, "triangle", 85);
  if (kind === "check") note(784, 0.055, 0.14, 0.12);
}
function movedSound(m, position = game) {
  if (m)
    boardSound(
      position.in_checkmate()
        ? "mate"
        : position.in_check()
          ? "check"
          : m.captured
            ? "capture"
            : "move",
    );
}
let speechSerial = 0,
  speaking = false,
  speechWait = Promise.resolve(),
  finishSpeech = () => {};
function syncListenButtons() {
  document.querySelectorAll("[data-listen]").forEach((b) => {
    const label = speaking ? "Stop" : "Listen";
    b.setAttribute("aria-label", ui(label));
    b.title = ui(label);
    b.innerHTML =
      icon(speaking ? "stop" : "sound") + "<span>" + ui(label) + "</span>";
  });
}
function stopVoice() {
  speechSerial++;
  window.speechSynthesis?.cancel();
  window.stopFallbackSpeech?.();
  speaking = false;
  finishSpeech();
  finishSpeech = () => {};
  syncListenButtons();
}
function speakCoach(text) {
  stopVoice();
  if (!text || !prefs.volume) return;
  const serial = speechSerial,
    lang = prefs.lang,
    [pitch, rate] = avatars[prefs.avatar];
  const ctx = audioBus(),
    synth = window.speechSynthesis;
  const voices =
    synth
      ?.getVoices()
      .filter((v) => v.lang.toLowerCase().split(/[-_]/)[0] === lang) || [];
  const current = () => serial === speechSerial;
  speaking = true;
  syncListenButtons();
  speechWait = new Promise((resolve) => (finishSpeech = resolve));
  const end = () => {
    if (!current()) return;
    speaking = false;
    finishSpeech();
    syncListenButtons();
  };
  const fallback = () => {
    if (!current()) return;
    if (window.fallbackSpeech && ctx) {
      try {
        window.fallbackSpeech(
          text,
          lang,
          { pitch, rate, volume: prefs.volume / 100 },
          ctx,
          end,
          () => {
            if (current()) {
              end();
              toast(ui("Voice unavailable in this language"));
            }
          },
        );
      } catch {
        end();
        toast(ui("Voice unavailable in this language"));
      }
    } else {
      end();
      toast(ui("Voice unavailable in this language"));
    }
  };
  if (!voices.length) {
    fallback();
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = languages[lang][2];
  utterance.voice =
    voices[Object.keys(avatars).indexOf(prefs.avatar) % voices.length];
  utterance.pitch = pitch;
  utterance.rate = rate;
  utterance.volume = prefs.volume / 100;
  utterance.onend = end;
  utterance.onerror = fallback;
  synth.speak(utterance);
}
