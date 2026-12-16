/* Chess Lab shared shell: navigation, appearance, language and one account for both trainers.
   Load as a classic script as the first child of <body>. It inserts the sidebar right after itself,
   so the page never renders without navigation. Pages talk to it through window.ChessLab
   and listen for chesslab:theme, chesslab:language and chesslab:user events.
   The shell translates its own text; a page may set window.ChessLabTranslate(text) so that
   server messages shown in the account dialog use the page's dictionary too. */
(() => {
  "use strict";
  const script = document.currentScript;
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* Session only. */ } };
  const languages = {en: "English", uz: "O‘zbekcha", ru: "Русский"};

  // English | Uzbek (Latin) | Russian
  const dictionary = new Map(`
Skip to content|Asosiy qismga o‘tish|Перейти к содержанию
Chess Lab home|Chess Lab bosh sahifasi|Главная Chess Lab
Tactics & openings|Taktika va debyutlar|Тактика и дебюты
Menu|Menyu|Меню
Main navigation|Asosiy bo‘limlar|Основная навигация
Home|Bosh sahifa|Главная
Tactics|Taktika|Тактика
Solve puzzles|Masala yechish|Решать задачи
Statistics|Statistika|Статистика
Openings|Debyutlar|Дебюты
Explorer|Debyut tadqiqi|Исследование
Guided practice|Yo‘naltirilgan mashq|Тренировка с подсказками
Opening library|Debyutlar kutubxonasi|Библиотека дебютов
Review|Tahlil va natijalar|Обзор
Analysis|Tahlil|Анализ
My progress|Natijalarim|Мои результаты
Settings|Sozlamalar|Настройки
Language|Til|Язык
Dark mode|Tungi rejim|Тёмная тема
Light mode|Kunduzgi rejim|Светлая тема
Sign in|Kirish|Войти
Sign out|Chiqish|Выйти
Account|Hisob|Аккаунт
Save your progress|Natijalarni saqlang|Сохраняйте прогресс
Close account dialog|Hisob oynasini yopish|Закрыть окно аккаунта
One account keeps your puzzle results and opening lessons together.|Bitta hisob masalalar natijalari va debyut darslarini birga saqlaydi.|Один аккаунт хранит результаты задач и уроки дебютов вместе.
Username|Foydalanuvchi nomi|Имя пользователя
Email|Elektron pochta|Эл. почта
Password|Parol|Пароль
Create an account|Hisob yaratish|Создать аккаунт
Create account|Hisob yaratish|Создать аккаунт
Already have an account? Sign in|Hisobingiz bormi? Kiring|Уже есть аккаунт? Войдите
Account settings|Hisob sozlamalari|Настройки аккаунта
Your account|Sizning hisobingiz|Ваш аккаунт
Connection interrupted. Please try again.|Aloqa uzildi. Qayta urinib ko‘ring.|Соединение прервано. Попробуйте ещё раз.
Unable to complete this request. Please try again.|So‘rovni bajarib bo‘lmadi. Qayta urinib ko‘ring.|Не удалось выполнить запрос. Попробуйте ещё раз.
`.trim().split("\n").map(row => { const [en, uz, ru] = row.split("|"); return [en, {uz, ru}]; }));

  function legacyOpeningSettings() {
    try { return JSON.parse(read("oe-settings-v2") || "{}"); } catch { return {}; }
  }
  function initialTheme() {
    for (const value of [read("chesslab-theme"), read("room-theme")]) if (value === "light" || value === "dark") return value;
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function initialLanguage() {
    for (const value of [read("chesslab-lang"), read("chesspuzzledb-language"), legacyOpeningSettings().lang]) {
      if (Object.hasOwn(languages, value || "")) return value;
    }
    return "en";
  }

  const state = {theme: initialTheme(), lang: initialLanguage(), user: undefined, active: ""};
  const t = text => {
    if (state.lang === "en" || !text) return text;
    const own = dictionary.get(text);
    if (own) return own[state.lang];
    try { return typeof window.ChessLabTranslate === "function" ? window.ChessLabTranslate(text) || text : text; }
    catch { return text; }
  };
  function paintTheme() {
    const root = document.documentElement;
    root.dataset.appearance = state.theme;
    root.dataset.theme = state.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = state.theme === "dark" ? "#141a19" : "#f4f3ec";
  }
  paintTheme();
  document.documentElement.lang = state.lang;

  const svg = body => '<svg class="shell-icon" viewBox="0 0 24 24" aria-hidden="true">' + body + "</svg>";
  const icons = {
    home: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    puzzle: '<path d="M9 3H5a2 2 0 0 0-2 2v4a3 3 0 0 1 0 6v4a2 2 0 0 0 2 2h4a3 3 0 0 1 6 0h4a2 2 0 0 0 2-2v-4a3 3 0 0 1 0-6V5a2 2 0 0 0-2-2h-4a3 3 0 0 1-6 0Z"/>',
    stats: '<path d="M4 4v16h16M7 14l4-4 3 2 5-6"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
    library: '<path d="M4 4h4v16H4zM10 4h3v16h-3zM15.5 5.2l3-.8 3.6 14.5-3 .8z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    board: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/><path d="M4 4h7v7H4zm9 9h7v7h-7z" fill="currentColor" stroke="none"/>',
    chart: '<path d="M4 20h16M7 16v-5m5 5V6m5 10v-7"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M4.9 4.9l2.1 2.1m10 10 2.1 2.1M2 12h3m14 0h3M4.9 19.1 7 17m10-10 2.1-2.1"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    chevron: '<path d="m7 10 5 5 5-5"/>',
    user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-1.5a7 7 0 0 1 14 0V21"/>'
  };
  // Text carries its English source in data-t; labels in data-t-label (aria-label and title).
  const text = (tag, source, attrs = "") => "<" + tag + ' data-t="' + source + '"' + attrs + ">" + source + "</" + tag + ">";
  const link = (key, href, icon, label, action) =>
    '<a class="shell-link" data-nav="' + key + '" href="' + href + '"' + (action ? ' data-oe-action="' + action + '"' : "") +
    ">" + svg(icons[icon]) + text("span", label) + "</a>";
  const flag = code => '<img class="shell-flag" src="/assets/flags/' + code + '.svg" alt="">';

  const markup =
    text("a", "Skip to content", ' class="skip-link" href="#main" translate="no"') +
    '<header class="shell" id="shell" translate="no">' +
      '<div class="shell-top">' +
        '<a class="shell-brand" href="/#home" data-t-label="Chess Lab home">' +
          '<span class="shell-logo" aria-hidden="true"><img src="/openings/pieces/wN.svg" alt=""></span>' +
          '<span class="shell-name"><strong>Chess Lab</strong>' + text("small", "Tactics & openings") + "</span>" +
        "</a>" +
        '<button type="button" class="shell-menu" id="shell-menu" aria-expanded="false" aria-controls="shell-panel" data-t-label="Menu">' +
          svg(icons.menu) + "</button>" +
      "</div>" +
      '<div class="shell-panel" id="shell-panel">' +
        '<nav class="shell-nav" data-t-label="Main navigation">' +
          link("home", "/#home", "home", "Home") +
          text("p", "Tactics", ' class="shell-group"') +
          link("practice", "/#practice", "puzzle", "Solve puzzles") +
          link("statistics", "/#statistics", "stats", "Statistics") +
          text("p", "Openings", ' class="shell-group"') +
          link("explorer", "/openings/?view=workspace", "compass", "Explorer", "openBoard") +
          link("lessons", "/openings/?view=lessons", "target", "Guided practice", "pickPractice") +
          link("library", "/openings/?view=library", "library", "Opening library", "library") +
          text("p", "Review", ' class="shell-group"') +
          link("analysis", "/#analysis", "board", "Analysis") +
          link("progress", "/#progress", "chart", "My progress") +
          link("settings", "/#settings", "gear", "Settings") +
        "</nav>" +
        '<div class="shell-foot">' +
          '<div class="shell-tools">' +
            '<details class="shell-lang"><summary data-t-label="Language">' + flag("en") + "<b>EN</b>" + svg(icons.chevron) + "</summary>" +
              '<div class="shell-lang-list">' + Object.entries(languages).map(([code, name]) =>
                '<button type="button" data-shell-lang="' + code + '" lang="' + code + '">' + flag(code) +
                "<span>" + name + "</span></button>").join("") + "</div></details>" +
            '<button type="button" class="shell-theme" id="shell-theme"></button>' +
          "</div>" +
          '<button type="button" class="shell-account" id="shell-account">' +
            '<span class="shell-avatar" aria-hidden="true">' + svg(icons.user) + "</span>" +
            '<span class="shell-account-text"><strong></strong><small></small></span>' +
          "</button>" +
        "</div>" +
      "</div>" +
    "</header>";
  script.insertAdjacentHTML("afterend", markup);

  const $ = id => document.getElementById(id);
  const shell = $("shell");
  const fire = (name, detail) => window.dispatchEvent(new CustomEvent("chesslab:" + name, {detail}));
  function label(node, source) {
    node.dataset.tLabel = source;
    node.setAttribute("aria-label", t(source));
    if (node.hasAttribute("title")) node.title = t(source);
  }
  function setText(node, source) {
    node.dataset.t = source;
    node.textContent = t(source);
  }
  function paintText(root = document) {
    for (const node of root.querySelectorAll("#shell [data-t], .skip-link[data-t], #account-dialog [data-t]")) node.textContent = t(node.dataset.t);
    for (const node of root.querySelectorAll("#shell [data-t-label], #account-dialog [data-t-label]")) label(node, node.dataset.tLabel);
  }

  function paintTools() {
    const dark = state.theme === "dark";
    const button = $("shell-theme");
    button.innerHTML = svg(dark ? icons.sun : icons.moon);
    button.title = "";
    label(button, dark ? "Light mode" : "Dark mode");
    const summary = shell.querySelector(".shell-lang summary");
    summary.querySelector("img").src = "/assets/flags/" + state.lang + ".svg";
    summary.querySelector("b").textContent = state.lang.toUpperCase();
    for (const option of shell.querySelectorAll("[data-shell-lang]")) {
      option.setAttribute("aria-pressed", String(option.dataset.shellLang === state.lang));
    }
  }
  function paintUser() {
    const button = $("shell-account");
    const user = state.user;
    const avatar = button.querySelector(".shell-avatar");
    if (user) {
      avatar.textContent = user.username.charAt(0).toUpperCase();
      avatar.classList.add("initial");
    } else {
      avatar.innerHTML = svg(icons.user);
      avatar.classList.remove("initial");
    }
    const strong = button.querySelector(".shell-account-text strong");
    if (user) { delete strong.dataset.t; strong.textContent = user.username; }
    else setText(strong, "Sign in");
    setText(button.querySelector(".shell-account-text small"), user ? "Account" : "Save your progress");
    if (user) { delete button.dataset.tLabel; button.setAttribute("aria-label", t("Account") + ": " + user.username); }
    else label(button, "Sign in");
  }

  const ChessLab = {
    get theme() { return state.theme; },
    get lang() { return state.lang; },
    get user() { return state.user; },
    t,
    setTheme(theme) {
      if (theme !== "light" && theme !== "dark" || theme === state.theme) return;
      state.theme = theme;
      write("chesslab-theme", theme);
      write("room-theme", theme);
      paintTheme();
      paintTools();
      fire("theme", {theme});
    },
    setLanguage(lang) {
      if (!Object.hasOwn(languages, lang) || lang === state.lang) return;
      state.lang = lang;
      document.documentElement.lang = lang;
      write("chesslab-lang", lang);
      write("chesspuzzledb-language", lang);
      paintText();
      paintTools();
      paintUser();
      fire("language", {lang});
    },
    setUser(user, reason = "load") {
      const next = user && user.username ? {username: user.username} : null;
      const changed = (state.user?.username || null) !== (next?.username || null) || state.user === undefined;
      state.user = next;
      paintUser();
      if (changed || reason !== "load") fire("user", {user: next, reason});
    },
    setActive(key) {
      state.active = key;
      for (const item of shell.querySelectorAll("[data-nav]")) {
        const active = item.dataset.nav === key;
        item.classList.toggle("active", active);
        if (active) item.setAttribute("aria-current", "page"); else item.removeAttribute("aria-current");
      }
    },
    closeMenu() {
      $("shell-menu").setAttribute("aria-expanded", "false");
      shell.classList.remove("open");
    },
    async api(path, body) {
      const options = {credentials: "same-origin", cache: "no-store", headers: {Accept: "application/json"}};
      if (body !== undefined) {
        options.method = "POST";
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
      }
      let response;
      try { response = await fetch("/api/" + path, options); }
      catch { throw new Error("Connection interrupted. Please try again."); }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(data.error || "Unable to complete this request. Please try again.");
        error.status = response.status;
        throw error;
      }
      return data;
    },
    async loadSession() {
      try { ChessLab.setUser((await ChessLab.api("session")).user); }
      catch { if (state.user === undefined) ChessLab.setUser(null); }
      return state.user;
    },
    openAccount() { account.open(); }
  };
  window.ChessLab = ChessLab;
  paintText();
  paintTools();
  paintUser();

  // Navigation, language menu and theme.
  const details = shell.querySelector(".shell-lang");
  $("shell-menu").addEventListener("click", () => {
    const open = $("shell-menu").getAttribute("aria-expanded") !== "true";
    $("shell-menu").setAttribute("aria-expanded", String(open));
    shell.classList.toggle("open", open);
  });
  shell.querySelector(".shell-nav").addEventListener("click", () => ChessLab.closeMenu());
  window.addEventListener("hashchange", () => ChessLab.closeMenu());
  $("shell-theme").addEventListener("click", () => ChessLab.setTheme(state.theme === "dark" ? "light" : "dark"));
  for (const option of shell.querySelectorAll("[data-shell-lang]")) {
    option.addEventListener("click", () => { ChessLab.setLanguage(option.dataset.shellLang); details.open = false; });
  }
  document.addEventListener("click", event => { if (!details.contains(event.target)) details.open = false; });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") { details.open = false; ChessLab.closeMenu(); }
  });
  $("shell-account").addEventListener("click", () => ChessLab.openAccount());
  window.addEventListener("storage", event => {
    if (event.key === "chesslab-theme" && event.newValue) ChessLab.setTheme(event.newValue);
    if (event.key === "chesslab-lang" && event.newValue) ChessLab.setLanguage(event.newValue);
  });

  const account = (() => {
    let dialog, registering = false;
    function build() {
      document.body.insertAdjacentHTML("beforeend",
        '<dialog id="account-dialog" class="shell-dialog" aria-labelledby="account-title" translate="no">' +
          '<div class="shell-dialog-head"><span class="shell-logo" aria-hidden="true"><img src="/openings/pieces/wN.svg" alt=""></span>' +
          '<button type="button" class="shell-close" data-account-close data-t-label="Close account dialog">' + svg(icons.close) + "</button></div>" +
          text("h2", "Sign in", ' id="account-title"') +
          text("p", "One account keeps your puzzle results and opening lessons together.", ' id="account-intro"') +
          '<form id="account-form" class="shell-form">' +
            "<label>" + text("span", "Username") + '<input id="account-username" name="username" autocomplete="username" maxlength="50" required></label>' +
            '<label id="account-email-field" hidden>' + text("span", "Email") + '<input id="account-email" name="email" type="email" autocomplete="email" maxlength="255"></label>' +
            "<label>" + text("span", "Password") + '<input id="account-password" name="password" type="password" autocomplete="current-password" required></label>' +
            '<p id="account-error" class="shell-error" role="alert" hidden></p>' +
            text("button", "Sign in", ' type="submit" id="account-submit" class="shell-primary"') +
            text("button", "Create an account", ' type="button" id="account-switch" class="shell-switch"') +
          "</form>" +
          '<div id="account-signed-in" class="shell-signed-in" hidden>' +
            text("a", "Account settings", ' class="shell-primary" href="/#settings" data-account-close') +
            text("a", "My progress", ' class="shell-secondary" href="/#progress" data-account-close') +
            text("button", "Sign out", ' type="button" class="shell-secondary" id="account-sign-out"') +
            '<p id="account-logout-error" class="shell-error" role="alert" hidden></p>' +
          "</div>" +
        "</dialog>");
      dialog = $("account-dialog");
      paintText(dialog.parentNode);
      for (const close of dialog.querySelectorAll("[data-account-close]")) close.addEventListener("click", () => dialog.close());
      dialog.addEventListener("click", event => {
        if (event.target !== dialog) return;
        const r = dialog.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
      });
      $("account-switch").addEventListener("click", () => mode(!registering));
      $("account-form").addEventListener("submit", submit);
      $("account-sign-out").addEventListener("click", signOut);
    }
    function message(id, value) { $(id).textContent = value ? t(value) : ""; $(id).hidden = !value; }
    function mode(register) {
      registering = register;
      setText($("account-title"), register ? "Create an account" : "Sign in");
      $("account-email-field").hidden = !register;
      $("account-email").required = register;
      $("account-password").autocomplete = register ? "new-password" : "current-password";
      $("account-password").minLength = register ? 8 : 0;
      setText($("account-submit"), register ? "Create account" : "Sign in");
      setText($("account-switch"), register ? "Already have an account? Sign in" : "Create an account");
      message("account-error", "");
    }
    async function submit(event) {
      event.preventDefault();
      $("account-submit").disabled = $("account-switch").disabled = true;
      message("account-error", "");
      try {
        const data = await ChessLab.api(registering ? "register" : "login", {
          username: $("account-username").value.trim(), email: $("account-email").value.trim(),
          password: $("account-password").value});
        $("account-password").value = "";
        dialog.close();
        ChessLab.setUser({username: data.username}, registering ? "register" : "login");
      } catch (error) { message("account-error", error.message); }
      finally { $("account-submit").disabled = $("account-switch").disabled = false; }
    }
    async function signOut() {
      $("account-sign-out").disabled = true;
      try {
        await ChessLab.api("logout", {});
        dialog.close();
        ChessLab.setUser(null, "logout");
      } catch (error) { message("account-logout-error", error.message); }
      finally { $("account-sign-out").disabled = false; }
    }
    return {
      open() {
        if (!dialog) build();
        const signedIn = Boolean(state.user);
        $("account-form").reset();
        $("account-form").hidden = signedIn;
        $("account-signed-in").hidden = !signedIn;
        message("account-logout-error", "");
        if (signedIn) {
          setText($("account-title"), "Your account");
          delete $("account-intro").dataset.t;
          $("account-intro").textContent = t("Account") + ": " + state.user.username;
        } else {
          mode(false);
          setText($("account-intro"), "One account keeps your puzzle results and opening lessons together.");
        }
        dialog.showModal();
        if (!signedIn) $("account-username").focus();
      }
    };
  })();
})();
