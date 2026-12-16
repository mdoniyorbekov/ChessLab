"use strict";
const flag = (lang) =>
  '<img class="flag" alt="" src="flags/' +
  languages[lang][0] +
  '.svg"> ' +
  lang.toUpperCase();
let settingsTab = "appearance";
const textMemory = new WeakMap(),
  attrMemory = new WeakMap();
function translated(raw) {
  const term = ui(raw);
  return term === raw ? lesson(raw) : term;
}
function translateNode(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    if (
      !node.parentElement ||
      node.parentElement.closest('script,style,[translate="no"]')
    )
      return;
    const old = textMemory.get(node),
      value = node.nodeValue;
    if (!value.trim()) return;
    const raw = old && value === old.display ? old.raw : value,
      display = translated(raw);
    textMemory.set(node, { raw, display });
    if (display !== value) node.nodeValue = display;
  } else if (node.nodeType === Node.ELEMENT_NODE) {
    if (node.matches('script,style,[translate="no"]')) return;
    for (const a of ["title", "placeholder", "aria-label", "aria-valuetext"]) {
      if (!node.hasAttribute(a)) continue;
      let memory = attrMemory.get(node);
      if (!memory) {
        memory = {};
        attrMemory.set(node, memory);
      }
      const value = node.getAttribute(a),
        old = memory[a],
        raw = old && old.display === value ? old.raw : value,
        display = translated(raw);
      memory[a] = { raw, display };
      if (display !== value) node.setAttribute(a, display);
    }
    for (const child of node.childNodes) translateNode(child);
  }
}
const observer = new MutationObserver((changes) => {
  for (const change of changes) {
    if (change.type === "childList") {
      for (const child of change.addedNodes) translateNode(child);
    } else if (change.type === "attributes") {
      if (change.target.isConnected) translateNode(change.target);
    } else translateNode(change.target);
  }
});
// Language and appearance are owned by the Chess Lab shell (/shell.js); the explorer follows it.
// `lab` (window.ChessLab) is declared in app.js.
function changePref(name, value) {
  prefs[name] = value;
  writePrefs();
  applyLook();
  if (name === "lang") lab?.setLanguage(value);
  if (name === "dark") lab?.setTheme(value ? "dark" : "light");
  if (name === "board" || name === "pieces") writeSharedBoard();
  if (["avatar", "lang", "pieces", "board"].includes(name)) {
    stopVoice();
    miniCache.clear();
    $("#featuredCards").innerHTML = featured.map(card).join("");
    if (page === "analysis") renderAnalysis();
    if (page === "workspace") render();
    if (page === "library") renderLibrary();
    if (page === "progress") renderProgress();
  }
  if (name === "narrate" && !value) stopVoice();
  if (name === "lang") translateNode(document.body);
}
window.ChessLabTranslate = (text) => ui(text);
window.addEventListener("chesslab:language", (event) => {
  if (event.detail.lang !== prefs.lang) changePref("lang", event.detail.lang);
});
window.addEventListener("chesslab:theme", (event) => {
  const dark = event.detail.theme === "dark";
  if (dark !== prefs.dark) changePref("dark", dark);
});
function pickButton(name, value, content, more = "") {
  return (
    '<button class="pick ' +
    more +
    '" data-pref="' +
    name +
    '" data-value="' +
    value +
    '" aria-pressed="' +
    (String(prefs[name]) === String(value)) +
    '">' +
    content +
    "</button>"
  );
}
function configGroup(label, body, cl = "") {
  return (
    '<section class="configGroup"><h3>' +
    esc(ui(label)) +
    '</h3><div class="' +
    cl +
    '">' +
    body +
    "</div></section>"
  );
}
function prefPanel(tab, focus) {
  settingsTab = tab;
  const dialog = $("#dialog");
  dialog.dataset.settings = "true";
  let body = "";
  if (tab === "appearance") {
    body += configGroup(
      "Language",
      Object.keys(languages)
        .map((l) =>
          pickButton("lang", l, '<span translate="no">' + flag(l) + "</span>"),
        )
        .join(""),
      "pickRow",
    );
    body += configGroup(
      "Appearance",
      [false, true]
        .map((v) =>
          pickButton(
            "dark",
            v,
            icon(v ? "moon" : "sun") + ui(v ? "Dark" : "Light"),
          ),
        )
        .join(""),
      "pickRow",
    );
    body += configGroup(
      "Board theme",
      Object.entries(boards)
        .map(([name, [a, b]]) =>
          pickButton(
            "board",
            name,
            '<span class="swatch" style="--a:' +
              a +
              ";--b:" +
              b +
              '"></span><span>' +
              ui(name) +
              "</span>",
          ),
        )
        .join(""),
      "sampleGrid",
    );
    body += configGroup(
      "Piece set",
      sets
        .map((set) =>
          pickButton(
            "pieces",
            set,
            '<img class="pieceSample" alt="" src="' +
              (set === "classic" ? "pieces/" : "sets/" + set + "/") +
              'wN.svg"><span>' +
              ui(avatarName(set)) +
              "</span>",
          ),
        )
        .join(""),
      "sampleGrid",
    );
  } else if (tab === "coach") {
    body += configGroup(
      "Choose your coach",
      Object.keys(avatars)
        .map((a) =>
          pickButton(
            "avatar",
            a,
            '<img class="avatarSample" alt="" src="avatars/' +
              a +
              '.png"><span>' +
              ui(avatarName(a)) +
              "</span>",
          ),
        )
        .join(""),
      "avatarGrid",
    );
    body +=
      '<label class="settingLine"><span>' +
      ui("Speak automatically") +
      '</span><input data-check="narrate" type="checkbox" role="switch" ' +
      (prefs.narrate ? "checked" : "") +
      "></label>";
    body +=
      '<button class="secondary" id="previewVoice">' +
      icon("sound") +
      ui("Hear a preview") +
      "</button>";
  } else {
    body +=
      '<label class="settingLine"><span>' +
      ui("Board sounds") +
      '</span><input data-check="sounds" type="checkbox" role="switch" ' +
      (prefs.sounds ? "checked" : "") +
      "></label>";
    body +=
      '<label class="settingLine volume"><span>' +
      ui("Volume") +
      '</span><input id="vol" type="range" min="0" max="100" value="' +
      prefs.volume +
      '"><output id="volout">' +
      prefs.volume +
      "%</output></label>";
    body += configGroup(
      "Sound preview",
      Object.entries({
        move: "Move",
        capture: "Capture",
        check: "Check",
        mate: "Checkmate",
        resign: "Resignation",
      })
        .map(
          ([k, v]) =>
            '<button class="secondary" data-cue="' +
            k +
            '" ' +
            (!prefs.sounds || !prefs.volume ? "disabled" : "") +
            ">" +
            icon("play") +
            ui(v) +
            "</button>",
        )
        .join(""),
      "pickRow",
    );
  }
  $("#modal").innerHTML =
    '<div class="configHead"><h2>' +
    ui("Settings") +
    '</h2><button class="iconbutton" data-close-settings aria-label="' +
    ui("Close") +
    '">' +
    icon("cross") +
    '</button></div><div class="configTabs">' +
    ["appearance", "coach", "audio"]
      .map(
        (t, i) =>
          '<button data-settings-tab="' +
          t +
          '" aria-pressed="' +
          (tab === t) +
          '">' +
          icon(["board", "target", "sound"][i]) +
          ui(["Appearance", "Coach", "Audio"][i]) +
          "</button>",
      )
      .join("") +
    "</div>" +
    body;
  if (!dialog.open) dialog.showModal();
  if (focus) dialog.querySelector(focus)?.focus({ preventScroll: true });
}
function handlePrefClick(e) {
  const button = e.target.closest("button");
  if (!button) return;
  if (button.hasAttribute("data-close-settings")) {
    $("#dialog").close();
    return;
  }
  if (button.dataset.prefOpen || button.dataset.settingsTab) {
    prefPanel(button.dataset.prefOpen || button.dataset.settingsTab);
    return;
  }
  if (button.dataset.pref) {
    const { pref, value } = button.dataset;
    changePref(pref, pref === "dark" ? value === "true" : value);
    prefPanel(
      settingsTab,
      '[data-pref="' + pref + '"][data-value="' + value + '"]',
    );
    return;
  }
  if (button.dataset.cue) {
    boardSound(button.dataset.cue);
    return;
  }
  if (button.id === "previewVoice") {
    speakCoach(explain(hist()));
    return;
  }
  if (button.hasAttribute("data-listen")) {
    if (speaking) stopVoice();
    else
      speakCoach(
        button.closest(".speech").querySelector(".coachText").textContent,
      );
  }
}
iconPaths.down = '<path d="m7 10 5 5 5-5"/>';
iconPaths.cross = '<path d="m6 6 12 12M18 6 6 18"/>';
$("#dialog").addEventListener("close", () => {
  delete $("#dialog").dataset.settings;
  stopVoice();
});
document.addEventListener("click", handlePrefClick);
document.addEventListener("input", (e) => {
  if (e.target.id === "vol") {
    prefs.volume = Number(e.target.value);
    writePrefs();
    $("#volout").textContent = prefs.volume + "%";
    document
      .querySelectorAll("[data-cue]")
      .forEach((b) => (b.disabled = !prefs.sounds || !prefs.volume));
  }
});
document.addEventListener("change", (e) => {
  if (e.target.dataset.check) {
    const key = e.target.dataset.check;
    changePref(key, e.target.checked);
    prefPanel(settingsTab, '[data-check="' + key + '"]');
  }
});
document.addEventListener(
  "pointerdown",
  () => {
    if (prefs.sounds || prefs.narrate) audioBus();
  },
  { once: true },
);
translateNode(document.body);
if (new URLSearchParams(location.search).get("settings") === "coach") prefPanel("coach");
observer.observe(document.body, {
  subtree: true,
  childList: true,
  characterData: true,
  attributes: true,
  attributeFilter: ["aria-label", "title", "placeholder", "aria-valuetext"],
});
