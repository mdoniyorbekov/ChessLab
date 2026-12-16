"use strict";
const $ = (s) => document.querySelector(s);
const iconPaths = {
  settings:
    '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="16" cy="12" r="2" fill="currentColor"/><circle cx="9" cy="18" r="2" fill="currentColor"/>',
  moon: '<path d="M20 15A9 9 0 0 1 9 4a8.5 8.5 0 1 0 11 11z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  sound:
    '<path d="M3 9h4l5-4v14l-5-4H3zM16 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  dots: '<circle cx="4" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="20" cy="12" r="1"/>',

  compass:
    '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
  library: '<path d="M3 4h4v16H3zM10 4h3v16h-3zM15 5l3-1 4 15-3 1z"/>',
  chart: '<path d="M4 20h16M6 16v-5m6 5V4m6 12V8"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-13h-8z"/>',
  target:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  board:
    '<rect x="3" y="3" width="18" height="18" rx="2"/><path fill="currentColor" stroke="none" d="M4 4h5v5H4zm6 6h5v5h-5zm6-6h4v5h-4zM4 16h5v4H4zm12 0h4v4h-4z"/>',
  book: '<path d="M12 6C8 3 5 4 2 4v14c4 0 7 0 10 3 3-3 6-3 10-3V4c-3 0-6-1-10 2v15"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  activity: '<path d="M2 12h4l3-7 5 14 3-7h5"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  first: '<path d="M5 5v14m13-14-8 7 8 7"/>',
  last: '<path d="M19 5v14M6 5l8 7-8 7"/>',
  flip: '<path d="m7 3-4 4 4 4M3 7h13m1 14 4-4-4-4m4 4H8"/>',
  arrow: '<path d="M3 12h17m-6-6 6 6-6 6"/>',
  bulb: '<path d="M9 18h6m-5 3h4M8 15c0-2-3-3-3-7a7 7 0 1 1 14 0c0 4-3 5-3 7z"/>',
  branch:
    '<circle cx="6" cy="5" r="2"/><circle cx="18" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><path d="M6 7v10m0-4c7 0 12-1 12-6"/>',
  play: '<path d="m7 4 13 8-13 8z"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
};
const icon = (k) =>
  '<i data-icon="' +
  k +
  '"><svg viewBox="0 0 24 24" aria-hidden="true">' +
  iconPaths[k] +
  "</svg></i>";
document
  .querySelectorAll("i[data-icon]")
  .forEach((el) => (el.outerHTML = icon(el.dataset.icon)));
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const courses = CATALOG,
  game = new Chess(),
  files = "abcdefgh";
const byName = new Map(courses.map((c) => [c.name, c]));
const key = (c) => c.name + "|" + (c.definingMoves || c.moves).join(" ");
// Chess Lab: guests keep lesson progress in this browser; signed-in players keep it in
// PostgreSQL (opening_progress and saved_openings) through the /api/openings endpoints.
const lab = window.ChessLab;
let accountUser = null;
function localProfile() {
  const stored = { xp: 0, saved: [], completed: {}, sessions: 0 };
  try {
    Object.assign(
      stored,
      JSON.parse(localStorage.getItem("oe-progress-v1") || "{}"),
    );
  } catch {}
  return stored;
}
let profile = localProfile();
function save() {
  if (accountUser) return;
  try {
    localStorage.setItem("oe-progress-v1", JSON.stringify(profile));
  } catch {
    toast("Browser storage is unavailable. Progress lasts for this session.");
  }
}
function useServerProfile(data) {
  profile = {
    xp: data.xp,
    saved: [...data.saved],
    completed: { ...data.completed },
    sessions: data.sessions,
  };
  if (page === "workspace") renderStudy();
  else if (page === "library") libraryResults();
}
async function syncAccount(reason) {
  const user = lab?.user;
  accountUser = user ? user.username : null;
  if (!user) {
    profile = localProfile();
    if (page === "workspace") renderStudy();
    else if (page === "library") libraryResults();
    return;
  }
  try {
    const local = localProfile();
    const pending =
      (reason === "login" || reason === "register") &&
      (Object.keys(local.completed).length || local.saved.length);
    if (pending) {
      useServerProfile(
        await lab.api("openings/merge", {
          completed: local.completed,
          saved: local.saved,
        }),
      );
      localStorage.setItem(
        "oe-progress-v1",
        JSON.stringify({ xp: 0, saved: [], completed: {}, sessions: 0 }),
      );
      toast(ui("Your opening progress was added to your account."));
    } else useServerProfile(await lab.api("openings/progress"));
  } catch {
    toast(ui("Your account progress could not be loaded."));
  }
}
function saveToAccount(path, body) {
  if (!accountUser) return;
  lab
    .api(path, body)
    .then((data) => useServerProfile(data.profile || data))
    .catch(() => toast(ui("This change could not be saved to your account.")));
}
function markNav() {
  lab?.setActive(
    page === "library"
      ? pickForPractice
        ? "lessons"
        : "library"
      : page === "analysis"
        ? "analysis"
        : gameMode === "practice"
          ? "lessons"
          : "explorer",
  );
}
let toastTimer;
function toast(t) {
  $("#announce").textContent = t;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("#announce").textContent = ""), 3500);
}
const defaultMoves = ["e4", "e5", "Nf3", "Nc6", "Bc4"];
let chosen =
  courses.find((c) => c.name === "Italian Game") ||
  courses.find((c) => c.name.startsWith("Italian Game")) ||
  courses[0];
let all = courses,
  core = false,
  recognition = -1,
  exact = [],
  gameMode = "explore",
  page = "home",
  pickForPractice = false,
  resigned = "",
  tab = "Overview",
  flipped = false,
  selected = "",
  future = [],
  activeLine = chosen,
  side = "w",
  hinted = false,
  usedHint = false,
  missed = false,
  feedback = "",
  done = false,
  opTimer,
  evalFen = "",
  pageLimit = 24,
  libraryQuery = "",
  libraryFilter = "courses",
  boardFocus = null;
const hist = () => game.history({ verbose: true }),
  uci = (m) => m.from + m.to + (m.promotion || ""),
  pathUci = () => hist().map(uci);
function prefixMatches(line, prefix) {
  return prefix.length <= line.length && prefix.every((a, i) => a === line[i]);
}
function listRecords() {
  return core ? OEIndex.records : courses;
}
function updateRecognition() {
  exact = core ? OEIndex.recognize(game) : [];
  if (exact.length) recognition = exact[0];
}
function applyMove(move) {
  if (core) OEIndex.push(game.fen(), pathUci(), recognition);
  const m = game.move(move);
  if (!m) {
    if (core) OEIndex.pop();
    return null;
  }
  updateRecognition();
  return m;
}
function resetPosition(moves) {
  resigned = "";
  game.reset();
  if (core) OEIndex.clearHistory();
  recognition = -1;
  exact = [];
  future = [];
  selected = "";
  moves.forEach((m) => applyMove(m));
  updateRecognition();
}
function matching() {
  const h = game.history();
  if (core) {
    const ids = OEIndex.search(pathUci());
    return ids.map((i) => OEIndex.records[i]);
  }
  return courses.filter((c) => prefixMatches(c.moves, h));
}
function currentRecord() {
  if (gameMode === "practice") return activeLine;
  if (core && recognition >= 0) {
    const same = exact
      .map((i) => OEIndex.records[i])
      .find((c) => key(c) === key(chosen));
    return same || OEIndex.records[recognition];
  }
  const h = game.history();
  return (
    courses
      .filter((c) => c.moves.length && prefixMatches(h, c.moves))
      .sort((a, b) => b.moves.length - a.moves.length)[0] || null
  );
}
function studyCourse(rec) {
  if (!rec) return null;
  const lesson =
    core && Number.isInteger(rec.id) ? OEIndex.lessonId(rec.id) : -1;
  if (lesson >= 0) return courses[lesson];
  const h = game.history(),
    same = courses.filter(
      (c) => c.family === (rec.family || rec.name.split(":")[0]),
    );
  return (
    courses.find((c) => key(c) === key(rec)) ||
    byName.get(rec.name) ||
    same.find((c) => prefixMatches(c.moves, h)) ||
    same[0] ||
    rec
  );
}
const fallbackPlan =
  "Finish developing the minor pieces, compare the two pawn centers, and prepare a pawn break that opens a file for a rook. Check the opponent’s forcing replies before committing.";
function planFor(rec) {
  return studyCourse(rec)?.plan || fallbackPlan;
}
const familyOf = (c) =>
  c?.family || c?.name.split(":")[0] || "Starting position";
function continuationRows(limit = 3) {
  let h = game.history(),
    lines = matching();
  if (
    core &&
    exact.length &&
    !lines.some((line) => line.moves.length > h.length)
  ) {
    const position = OEIndex.records[exact[0]];
    h = position.moves;
    lines = OEIndex.search(position.uci).map((id) => OEIndex.records[id]);
  }
  const index = h.length,
    groups = new Map();
  for (const line of lines) {
    const san = line.moves[index];
    if (!san) continue;
    let item = groups.get(san);
    if (!item) {
      item = { san, record: line, count: 0 };
      groups.set(san, item);
    }
    item.count++;
    if (line.moves.length < item.record.moves.length) item.record = line;
  }
  return [...groups.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}
function mini(c) {
  const g = new Chess();
  c.moves.slice(0, 16).forEach((m) => g.move(m));
  return (
    '<div class="mini" aria-hidden="true">' +
    g
      .board()
      .flat()
      .map(
        (p, i) =>
          '<b class="' +
          ((Math.floor(i / 8) + (i % 8)) % 2 ? "dark" : "") +
          '">' +
          (p
            ? '<img loading="lazy" alt="" src="' +
              pieceDirectory() +
              p.color +
              p.type.toUpperCase() +
              '.svg">'
            : "") +
          "</b>",
      )
      .join("") +
    "</div>"
  );
}
const miniCache = new Map();
function card(c) {
  if (!miniCache.has(key(c))) miniCache.set(key(c), mini(c));
  return (
    '<button class="libcard" data-course="' +
    esc(key(c)) +
    '">' +
    miniCache.get(key(c)) +
    '<span class="info"><strong>' +
    esc(c.name) +
    '</strong><span class="chip">' +
    esc(c.eco) +
    '</span><span class="muted">' +
    c.moves.length +
    " plies</span></span></button>"
  );
}
function activeBoard() {
  return page === "analysis" ? analysis.board : game;
}
function boardRender(animated) {
  const game = activeBoard(),
    isAnalysis = page === "analysis";
  const h = isAnalysis
      ? analysis.current.move
        ? [analysis.current.move]
        : []
      : hist(),
    last = h.at(-1),
    legal = selected
      ? game.moves({ square: selected, verbose: true }).map((m) => m.to)
      : [],
    board = $("#board");
  const squares = [];
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      const file = files[flipped ? 7 - f : f],
        rank = flipped ? r + 1 : 8 - r,
        sq = file + rank,
        p = game.get(sq);
      squares.push(
        '<button class="sq ' +
          ((r + f) % 2 ? "dark " : "") +
          (last && (sq === last.from || sq === last.to) ? "last " : "") +
          (sq === selected ? "selected " : "") +
          (legal.includes(sq) ? "legal" : "") +
          '" data-sq="' +
          sq +
          '" aria-label="' +
          sq +
          (p
            ? " " +
              (p.color === "w" ? "white " : "black ") +
              {
                p: "pawn",
                n: "knight",
                b: "bishop",
                r: "rook",
                q: "queen",
                k: "king",
              }[p.type]
            : " empty") +
          '" tabindex="' +
          (sq === (boardFocus || "e4") ? "0" : "-1") +
          '">' +
          (p
            ? '<img draggable="false" alt="" src="' +
              pieceDirectory() +
              p.color +
              p.type.toUpperCase() +
              '.svg">'
            : "") +
          (f === 0 ? '<small class="rank">' + rank + "</small>" : "") +
          (r === 7 ? '<small class="file">' + file + "</small>" : "") +
          "</button>",
      );
    }
  board.innerHTML = squares.join("");
  if (animated && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let src = board.querySelector('[data-sq="' + animated.from + '"]'),
      dest = board.querySelector('[data-sq="' + animated.to + '"]'),
      im = dest?.querySelector("img");
    if (src && im) {
      const a = src.getBoundingClientRect(),
        b = dest.getBoundingClientRect();
      dest.style.zIndex = 4;
      im.animate(
        [
          {
            transform:
              "translate(" +
              (a.left - b.left) +
              "px," +
              (a.top - b.top) +
              "px)",
          },
          { transform: "translate(0,0)" },
        ],
        { duration: 185, easing: "ease-out" },
      ).onfinish = () => (dest.style.zIndex = "");
    }
  }
  $("#turn").textContent =
    (!isAnalysis && resigned) ||
    (game.in_checkmate()
      ? "Checkmate"
      : game.in_draw()
        ? "Draw"
        : (game.turn() === "w" ? "White" : "Black") +
          " to move" +
          (game.in_check() ? " · check" : ""));
  $("#turnDot").style.background = game.turn() === "w" ? "white" : "#2a372c";
  $("#evalBar").classList.toggle("flipped", flipped);
  for (const k of ["first", "prev", "next", "last"])
    document.querySelector('[data-action="' + k + '"]').disabled =
      (!isAnalysis && gameMode === "practice") ||
      (["first", "prev"].includes(k)
        ? !h.length
        : isAnalysis
          ? !analysis.current.children.length
          : !future.length);
  const fen = game.fen();
  if (fen !== evalFen && page === "workspace") {
    evalFen = fen;
    if (window.evaluateOE)
      window.evaluateOE(fen, (x) => {
        if (evalFen !== fen) return;
        $("#evaluation").textContent =
          x.state === "ready"
            ? "Stockfish " + x.label
            : x.state === "error"
              ? "Engine offline"
              : "Analyzing…";
        $("#evalFill").style.height = x.whitePercent + "%";
        $("#evalBar").setAttribute("aria-valuenow", String(x.whitePercent));
        $("#evalBar").setAttribute("aria-valuetext", x.label);
      });
  }
}
function moveList() {
  const history = hist();
  return history
    .map(
      (m, i) =>
        '<button data-ply="' +
        (i + 1) +
        '" ' +
        (gameMode === "practice" ? "disabled" : "") +
        ' class="' +
        (i === history.length - 1 ? "active" : "") +
        '">' +
        (i % 2 === 0 ? "<span>" + (i / 2 + 1) + ". </span>" : "") +
        esc(m.san) +
        "</button>",
    )
    .join("");
}
function box(title, body) {
  return (
    '<div class="callout"><h3>' +
    icon("bulb") +
    esc(title) +
    "</h3><p>" +
    esc(body) +
    "</p></div>"
  );
}
function planText(rec) {
  return planFor(rec);
}
function coachBubble(message, label = "Coach") {
  return (
    '<div class="coachBlock"><img class="coachPic" src="avatars/' +
    prefs.avatar +
    '.png" alt=""><div class="speech"><div class="speaker"><strong>' +
    esc(ui(avatarName(prefs.avatar))) +
    "</strong><span>" +
    esc(ui(label)) +
    '</span></div><p class="coachText">' +
    esc(message) +
    '</p><button class="listenBtn" data-listen>' +
    icon("sound") +
    "<span>" +
    esc(ui("Listen")) +
    "</span></button></div></div>"
  );
}
function overview(rec) {
  const h = hist(),
    rows = continuationRows();
  return (
    coachBubble(explain(h), h.length ? h.at(-1).san : "Coach") +
    (rows.length && !resigned
      ? '<details class="branches"><summary>' +
        icon("branch") +
        " Book continuations</summary>" +
        rows
          .map(
            (v) =>
              '<button class="continuation" data-san="' +
              esc(v.san) +
              '"><strong>' +
              esc(v.san) +
              "</strong><span>" +
              esc(v.record.name) +
              "</span>" +
              icon("right") +
              "</button>",
          )
          .join("") +
        "</details>"
      : "")
  );
}
function renderStudy() {
  const rec = currentRecord(),
    c = studyCourse(rec),
    title =
      rec?.name ||
      (!game.history().length ? "Starting position" : "Open position"),
    family = familyOf(rec);
  const bookmark = $("#bookmark");
  bookmark.disabled = !rec;
  const saved = rec && profile.saved.includes(key(rec));
  bookmark.classList.toggle("activeSave", !!saved);
  bookmark.setAttribute("aria-pressed", String(!!saved));
  bookmark.title = saved ? "Remove saved opening" : "Save opening";
  $("#studyCap").textContent =
    gameMode === "practice" ? "GUIDED PRACTICE" : "OPENING STUDY";
  $("#explore").classList.toggle("on", gameMode === "explore");
  $("#practice").classList.toggle("on", gameMode === "practice");
  let html =
    "<h2>" +
    esc(title) +
    '</h2><div class="metadata">' +
    (rec
      ? '<span class="chip">' +
        esc(rec.eco) +
        '</span><span class="family">' +
        esc(family === title ? "Opening family" : family) +
        "</span>"
      : "") +
    (gameMode === "explore" && rec && core && !exact.length
      ? '<span class="family">Last recognized</span>'
      : "") +
    "</div>";
  if (gameMode === "practice") html += practicePanel();
  else {
    html +=
      '<div class="tabs" aria-label="Study sections">' +
      ["Overview", "Moves", "Strategy"]
        .map(
          (n) =>
            '<button data-tab="' +
            n +
            '" class="' +
            (tab === n ? "active" : "") +
            '">' +
            n +
            "</button>",
        )
        .join("") +
      "</div>";
    if (tab === "Overview") html += overview(rec);
    else if (tab === "Moves")
      html +=
        '<h3 class="smalltitle">Moves played</h3><div class="moves history">' +
        (moveList() || '<span class="muted">Starting position</span>') +
        "</div>" +
        coachBubble(explain(hist()), "Move insight");
    else
      html +=
        coachBubble(lesson(planFor(rec)), "Middlegame plan") +
        '<h3 class="subhead">Watch for</h3><p class="prose">' +
        esc(
          c?.mistake ||
            "Before a pawn break, check captures, checks and threats for both sides. A break can open lines toward your own king.",
        ) +
        "</p>";
    if (tab === "Strategy" && c?.games != null)
      html +=
        '<h3 class="subhead">In the game sample</h3><p class="prose">' +
        c.games.toLocaleString() +
        " of " +
        CATALOG_SAMPLE.toLocaleString() +
        " historical games reached the defining move sequence of " +
        esc(c.name) +
        ".</p>";
    if (tab === "Strategy" && exact.length > 1)
      html +=
        '<p class="notice">Names for this position: ' +
        exact.map((i) => esc(OEIndex.records[i].name)).join(" ? ") +
        "</p>";
    html +=
      '<button class="primary full" data-action="start">' +
      icon("target") +
      "Practice this opening" +
      icon("arrow") +
      "</button>";
  }
  $("#study").innerHTML = html;
  syncListenButtons();
}
function render(animated, playAudio = false) {
  boardRender(animated);
  renderStudy();
  if (playAudio && animated) {
    movedSound(animated);
    if (prefs.narrate) {
      const text = $("#study .coachText")?.textContent || explain(hist());
      speakCoach(text);
    } else if (speaking) stopVoice();
  }
  markNav();
}
function practicePanel() {
  const n = game.history().length,
    total = activeLine.moves.length,
    own = side === "w" ? "White" : "Black",
    last = hist().at(-1);
  let html =
    '<div class="row"><label class="quiet" for="side">Train as</label><select id="side"><option value="w" ' +
    (side === "w" ? "selected" : "") +
    '>White</option><option value="b" ' +
    (side === "b" ? "selected" : "") +
    '>Black</option></select><span class="muted">' +
    n +
    " / " +
    total +
    ' plies</span></div><div class="progressbar"><span style="width:' +
    (100 * n) / total +
    '%"></span></div>';
  if (done)
    return (
      html +
      coachBubble(ui(feedback), "Lesson complete") +
      '<h3 class="subhead">Into the middlegame</h3><p class="prose">' +
      esc(planFor(activeLine)) +
      '</p><div class="row" style="margin-top:14px"><button class="primary" data-action="library">Choose a lesson ' +
      icon("arrow") +
      '</button><button class="secondary" data-action="retry">Repeat</button></div>'
    );
  const message = hinted
    ? ui("Look for " + activeLine.moves[n] + ".") + " " + nextReason()
    : feedback && !feedback.startsWith("Correct.")
      ? ui(feedback)
      : last
        ? explain(hist())
        : ui("Find the next move in this line.");
  html += coachBubble(
    message,
    hinted ? "Show hint" : last ? last.san : own + " to move",
  );
  html +=
    '<div class="row practiceActions"><button class="secondary" data-action="hint" ' +
    (game.turn() !== side || hinted ? "disabled" : "") +
    ">" +
    icon("bulb") +
    'Show hint</button><button class="tinybtn" data-action="retry">Restart lesson</button></div><details class="branches"><summary>Lesson plan</summary><p class="prose">' +
    esc(lesson(planFor(activeLine))) +
    "</p></details>";
  return html;
}
function nextReason() {
  const g = new Chess(game.fen()),
    m = g.move(activeLine.moves[game.history().length]);
  return m ? explain([...hist(), m]) : "";
}
function markComplete() {
  if (done) return;
  done = true;
  const earned = usedHint || missed ? 10 : 20;
  const id = key(activeLine) + "|" + side,
    prev = profile.completed[id] || 0,
    delta = Math.max(0, earned - prev);
  profile.completed[id] = Math.max(prev, earned);
  profile.sessions++;
  profile.xp += delta;
  save();
  saveToAccount("openings/complete", { line: key(activeLine), side, xp: earned });
  feedback =
    (delta ? "+" + delta + " XP. " : "") +
    (earned === 20
      ? "You recalled every move unaided."
      : "You finished the line. An unaided run earns full credit.");
  if (!delta && earned === 20) feedback += " Full credit already earned.";
}
function opponent() {
  clearTimeout(opTimer);
  if (gameMode !== "practice" || done) return;
  if (game.history().length >= activeLine.moves.length) {
    markComplete();
    render();
    return;
  }
  if (game.turn() === side) return;
  opTimer = setTimeout(() => {
    if (gameMode !== "practice" || page !== "workspace") return;
    const m = applyMove(activeLine.moves[game.history().length]);
    if (!m) {
      toast("This lesson could not advance.");
      return;
    }
    if (game.history().length >= activeLine.moves.length) markComplete();
    render(m, true);
  }, 600);
}
function beginPractice(c) {
  const origin = screenSnapshot();
  pickForPractice = false;
  clearTimeout(opTimer);
  const selectedCourse = c || chosen;
  activeLine = selectedCourse.practiceMoves
    ? {
        ...selectedCourse,
        definingMoves: selectedCourse.definingMoves || selectedCourse.moves,
        moves: selectedCourse.practiceMoves,
      }
    : selectedCourse;
  if (activeLine.moves.length === 1 && side === "b") side = "w";
  chosen = activeLine;
  gameMode = "practice";
  flipped = side === "b";
  done = missed = hinted = usedHint = false;
  feedback = "";
  resetPosition([]);
  showPage("workspace", origin);
  opponent();
}
function attempt(from, to, promotion) {
  const game = activeBoard();
  if (page !== "analysis" && resigned) return;
  if (
    page !== "analysis" &&
    gameMode === "practice" &&
    (done || side !== game.turn())
  )
    return;
  const possibilities = game
    .moves({ square: from, verbose: true })
    .filter((m) => m.to === to);
  if (!possibilities.length) {
    toast("That move is illegal in this position.");
    return;
  }
  if (possibilities.length > 1 && !promotion) {
    $("#modal").innerHTML =
      '<h2>Promote your pawn</h2><div class="row">' +
      possibilities
        .map(
          (m) =>
            '<button class="secondary" data-promote="' +
            m.promotion +
            '" data-from="' +
            from +
            '" data-to="' +
            to +
            '">' +
            { q: "Queen", r: "Rook", n: "Knight", b: "Bishop" }[m.promotion] +
            "</button>",
        )
        .join("") +
      "</div>";
    $("#dialog").showModal();
    return;
  }
  const m = possibilities.find((m) => !promotion || m.promotion === promotion);
  if (!m) return;
  if (page === "analysis") {
    analysisPlay(m.san);
    return;
  }
  if (gameMode === "practice") {
    const n = game.history().length,
      next = activeLine.moves[n],
      tmp = new Chess(game.fen()),
      expected = tmp.move(next);
    const correct = core
      ? OEIndex.accepts(uci(m), [uci(expected)])
      : m.san === next;
    if (!correct) {
      // Accept a documented sibling continuation only if it keeps the same teaching family and leaves a reply to learn.
      const prefix = [...game.history(), m.san],
        alt =
          n >= 4
            ? courses.find(
                (c) =>
                  c.family === familyOf(activeLine) &&
                  c.moves.length > prefix.length &&
                  prefixMatches(c.moves, prefix),
              )
            : null;
      if (alt) {
        activeLine = alt;
        feedback = "Book alternative. Continue with " + alt.name + ".";
      } else {
        missed = true;
        feedback =
          m.san +
          " is legal but outside this lesson. " +
          (hinted
            ? "Try " + next + "."
            : "Review the lesson plan or reveal a hint.");
        selected = "";
        render();
        return;
      }
    } else feedback = "Correct. " + coach([...hist(), m]);
  }
  future = [];
  selected = "";
  const moved = applyMove(m.san);
  hinted = false;
  if (
    gameMode === "practice" &&
    game.history().length === activeLine.moves.length
  )
    markComplete();
  render(moved, true);
  if (prefs.narrate && speaking) {
    const ply = game.history().length,
      line = activeLine;
    speechWait.then(() => {
      if (
        page === "workspace" &&
        gameMode === "practice" &&
        activeLine === line &&
        game.history().length === ply
      )
        opponent();
    });
  } else opponent();
}
function squareClick(sq) {
  const game = activeBoard();
  if (page !== "analysis" && resigned) return;
  if (
    page !== "analysis" &&
    gameMode === "practice" &&
    (done || game.turn() !== side)
  )
    return;
  const p = game.get(sq);
  if (selected && selected !== sq && (!p || p.color !== game.turn())) {
    attempt(selected, sq);
    return;
  }
  selected = selected === sq ? "" : p && p.color === game.turn() ? sq : "";
  boardFocus = sq;
  boardRender();
}
let drag;
$("#board").addEventListener("pointerdown", (e) => {
  const game = activeBoard();
  let btn = e.target.closest(".sq");
  if (!btn || e.button !== 0) return;
  const sq = btn.dataset.sq,
    p = game.get(sq);
  if (
    !p ||
    p.color !== game.turn() ||
    (page !== "analysis" &&
      gameMode === "practice" &&
      (done || game.turn() !== side))
  )
    return;
  drag = {
    id: e.pointerId,
    sq,
    x: e.clientX,
    y: e.clientY,
    im: btn.querySelector("img"),
    btn,
    ghost: null,
  };
});
window.addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) {
    selected = drag.sq;
    boardRender();
    drag.im = $('[data-sq="' + drag.sq + '"] img');
    drag.ghost = drag.im.cloneNode();
    drag.ghost.className = "dragghost";
    drag.ghost.style.width =
      $('[data-sq="' + drag.sq + '"]').offsetWidth + "px";
    document.body.append(drag.ghost);
    drag.im.style.opacity = "0";
  }
  if (drag.ghost) {
    drag.ghost.style.left = e.clientX + "px";
    drag.ghost.style.top = e.clientY + "px";
  }
});
let ignoreClick = false;
function clearDrag() {
  if (drag?.ghost) {
    drag.ghost.remove();
    drag.im.style.opacity = "";
  }
  drag = null;
}
window.addEventListener("pointerup", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const from = drag.sq,
    moved = !!drag.ghost;
  clearDrag();
  if (moved) {
    ignoreClick = true;
    setTimeout(() => (ignoreClick = false), 0);
    const to = document.elementFromPoint(e.clientX, e.clientY)?.closest(".sq")
      ?.dataset.sq;
    if (to && to !== from) attempt(from, to);
    else boardRender();
  }
});
window.addEventListener("pointercancel", clearDrag);
$("#board").addEventListener("click", (e) => {
  const b = e.target.closest(".sq");
  if (b && !ignoreClick) squareClick(b.dataset.sq);
});
$("#board").addEventListener("keydown", (e) => {
  const btn = e.target.closest(".sq");
  if (!btn) return;
  const keys = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 };
  if (e.key in keys) {
    e.preventDefault();
    const cells = [...$("#board").children],
      i = cells.indexOf(btn),
      next = cells[i + keys[e.key]];
    if (next) {
      btn.tabIndex = -1;
      next.tabIndex = 0;
      next.focus();
      boardFocus = next.dataset.sq;
    }
  } else if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    squareClick(btn.dataset.sq);
    $('[data-sq="' + boardFocus + '"]')?.focus();
  }
});
function historyStep(forward) {
  if (forward) {
    if (future.length) return applyMove(future.pop());
  } else {
    const m = game.undo();
    if (m) {
      future.push(m.san);
      const old = core ? OEIndex.pop() : null;
      recognition = old?.label ?? -1;
      updateRecognition();
      return { from: m.to, to: m.from };
    }
  }
  return null;
}
function jump(n) {
  resigned = "";
  stopVoice();
  let m;
  while (game.history().length > n) m = historyStep(false);
  while (game.history().length < n && future.length) m = historyStep(true);
  selected = "";
  render(m);
}
function choose(c) {
  clearTimeout(opTimer);
  chosen = c;
  gameMode = "explore";
  tab = "Overview";
  resetPosition(c.moves);
  showPage("workspace");
  window.scrollTo(0, 0);
}
const screens = ["home", "workspace", "analysis", "library", "progress"];
const visitedScreens = new Map();
let currentEntry = history.state?.oePage || {
  id: Math.random().toString(36).slice(2),
  hasPrevious: false,
};

function screenSnapshot() {
  const view = { page, scroll: window.scrollY };
  if (page === "library")
    Object.assign(view, {
      libraryQuery,
      libraryFilter,
      pageLimit,
      pickForPractice,
    });
  if (page === "workspace")
    Object.assign(view, {
      moves: game.history(),
      future: [...future],
      chosen,
      activeLine,
      gameMode,
      side,
      tab,
      flipped,
      done,
      feedback,
      usedHint,
      hinted,
      missed,
      resigned,
    });
  return view;
}
function screenUrl(p) {
  const url = new URL(location.href);
  for (const name of ["line", "side", "settings"]) url.searchParams.delete(name);
  url.searchParams.set(
    "view",
    p === "library" && pickForPractice ? "lessons" : p,
  );
  return url;
}
// The Chess Lab home and progress pages live in the main app.
const appPages = { home: "/", progress: "/#progress" };
function showPage(p, origin = screenSnapshot()) {
  const changed =
    p !== origin.page ||
    (p === "workspace" && origin.gameMode !== gameMode) ||
    (p === "library" && origin.pickForPractice !== pickForPractice);
  if (changed) {
    visitedScreens.set(currentEntry.id, origin);
    history.replaceState(
      { oePage: { ...currentEntry, view: origin } },
      "",
      screenUrl(origin.page),
    );
    currentEntry = {
      id: Math.random().toString(36).slice(2),
      hasPrevious: true,
    };
    history.pushState({ oePage: currentEntry }, "", screenUrl(p));
  }
  displayPage(p);
  if (changed) window.scrollTo(0, 0);
}
function restoreScreen(view) {
  if (view.page === "library" && view.libraryFilter) {
    ({ libraryQuery, libraryFilter, pageLimit, pickForPractice } = view);
  } else if (view.page === "workspace" && view.moves) {
    resetPosition(view.moves);
    ({
      future,
      chosen,
      activeLine,
      gameMode,
      side,
      tab,
      flipped,
      done,
      feedback,
      usedHint,
      hinted,
      missed,
      resigned,
    } = view);
  }
  displayPage(view.page);
  window.scrollTo(0, view.scroll || 0);
}
window.addEventListener("popstate", (event) => {
  const entry = event.state?.oePage;
  if (!entry) return;
  visitedScreens.set(currentEntry.id, screenSnapshot());
  currentEntry = entry;
  const route = new URLSearchParams(location.search).get("view");
  restoreScreen(visitedScreens.get(entry.id) || entry.view || routeView(route));
});
// A ?view= address from the Chess Lab navigation; "lessons" is the guided-practice picker.
function routeView(route) {
  if (route === "lessons")
    return {
      page: "library",
      libraryQuery: "",
      libraryFilter: "teaching",
      pageLimit: 24,
      pickForPractice: true,
    };
  return { page: screens.includes(route) ? route : "workspace" };
}
function displayPage(p) {
  if (appPages[p]) {
    location.assign(appPages[p]);
    return;
  }
  $("#pageBack").hidden = !currentEntry.hasPrevious;
  if (page === "analysis" || p === "analysis") {
    clearDrag();
    selected = "";
    window.cancelOE();
    analysisRequest = "";
    evalFen = "";
  }
  const isAnalysis = p === "analysis";
  $("#boardTitle").textContent = isAnalysis ? "Game analysis" : "Study board";
  $("#workspace .modes").hidden = isAnalysis;
  $("#workspace aside.studycard").hidden = isAnalysis;
  $("#analysisTools").hidden = !isAnalysis;
  $("#pvPanel").hidden = !isAnalysis;
  $('[data-action="boardmenu"]').hidden = isAnalysis;
  $("#evalBar").hidden = isAnalysis && !analysisCount;
  stopVoice();
  page = p;
  document.body.dataset.page = p;
  ["home", "workspace", "library", "progress"].forEach(
    (v) => ($("#" + v).hidden = v !== (isAnalysis ? "workspace" : p)),
  );
  document
    .querySelectorAll("nav button")
    .forEach((b) => b.classList.toggle("active", b.dataset.action === p));
  if (p === "workspace") {
    render();
    opponent();
  } else {
    clearTimeout(opTimer);
    if (isAnalysis) renderAnalysis();
    if (p === "library") renderLibrary();
  }
  markNav();
  document.title =
    (isAnalysis
      ? "Game analysis"
      : p === "library"
        ? pickForPractice
          ? "Guided practice"
          : "Opening library"
        : "Opening Explorer") + " | Chess Lab";
}
function renderLibrary() {
  $("#library").innerHTML =
    '<div class="heading"><div><h1>' +
    (pickForPractice ? "Choose a lesson" : "Opening library") +
    '</h1></div></div><div class="filters"><input type="search" id="query" placeholder="Search openings or moves" aria-label="Search openings" value="' +
    esc(libraryQuery) +
    '"><select id="filter" aria-label="Opening collection"><option value="courses">Practice collection</option><option value="teaching">Guided teaching lines</option><option value="all">All opening lines</option><option value="saved">Saved openings</option></select></div><p id="count" class="muted filtercount"></p><div id="results" class="cards collection"></div><div id="loadmore"></div>';
  $("#filter").value = libraryFilter;
  libraryResults();
}
function libraryResults() {
  const q = libraryQuery.trim().toLowerCase(),
    normalized = q
      .replace(/\d+\.(\.\.)?/g, "")
      .replace(/\s+/g, " ")
      .trim();
  let options =
    libraryFilter === "all"
      ? all
      : libraryFilter === "teaching"
        ? courses.filter((c) => c.teaching)
        : libraryFilter === "saved"
          ? all.filter((c) => profile.saved.includes(key(c)))
          : courses;
  const rows = options.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      ui(c.name).toLowerCase().includes(q) ||
      c.eco.toLowerCase().includes(q) ||
      (normalized && c.moves.join(" ").toLowerCase().includes(normalized)),
  );
  $("#count").textContent = rows.length.toLocaleString() + " opening lines";
  $("#results").innerHTML =
    rows.slice(0, pageLimit).map(card).join("") ||
    '<div class="empty">No matching openings.</div>';
  $("#loadmore").innerHTML =
    rows.length > pageLimit
      ? '<button class="secondary more" data-action="more">Show more openings</button>'
      : "";
}
function renderProgress() {
  const doneKeys = Object.keys(profile.completed),
    level = 1 + Math.floor(profile.xp / 100);
  $("#progress").innerHTML =
    '<div class="heading"><div><h1>My progress<span>.</span></h1><p>Your training record is saved in this browser.</p></div></div><div class="cards stats">' +
    [
      [profile.xp, "Total XP"],
      [level, "Current level"],
      [doneKeys.length, "Lines & sides learned"],
    ]
      .map(
        (s) =>
          '<div class="stat"><b>' +
          s[0] +
          "</b><span>" +
          s[1] +
          "</span></div>",
      )
      .join("") +
    '</div><div class="sectiontitle"><h2>Level ' +
    level +
    '</h2><span class="muted">' +
    (100 - (profile.xp % 100)) +
    " XP to level " +
    (level + 1) +
    '</span></div><div class="progressbar"><span style="width:' +
    (profile.xp % 100) +
    '%"></span></div><div class="sectiontitle"><h2>Completed practice</h2></div>' +
    (doneKeys.length
      ? '<div class="cards">' +
        doneKeys
          .map((id) => {
            let a = id.split("|");
            return (
              '<div class="stat"><strong>' +
              esc(a[0]) +
              '</strong><p class="muted">' +
              (a.at(-1) === "w" ? "White" : "Black") +
              " · " +
              profile.completed[id] +
              " XP</p></div>"
            );
          })
          .join("") +
        "</div>"
      : '<div class="empty"><h3>Your first lesson awaits</h3><p class="prose">Finish a line to earn 10 XP, or 20 XP for an unaided run.</p><button class="primary" data-action="library">Choose an opening ' +
        icon("arrow") +
        "</button></div>");
}
function startCurrent() {
  const rec = currentRecord(),
    h = game.history();
  const base = rec || chosen;
  const curated = courses.find((c) => key(c) === key(base));
  if (curated || base.moves.length >= 2) {
    beginPractice(curated || base);
    return;
  }
  const candidates = courses.filter(
    (c) =>
      c.family === familyOf(base) &&
      c.moves.length > h.length &&
      prefixMatches(c.moves, h),
  );
  beginPractice(
    candidates.find((c) => c.moves.length >= 8 && c.moves.length <= 16) ||
      candidates[0] ||
      base ||
      courses[0],
  );
}
function about() {
  $("#modal").innerHTML =
    '<h2>About Opening Explorer</h2><p>OE recognizes opening positions, explores shared move sequences, and turns recorded lines into practice for either side. Signed-in players keep XP and saved openings in their Chess Lab account; guests keep them in this browser.</p><p>Opening names and moves come from the CC0 Lichess collection. The practice collection draws on move frequencies in a sample of 19,113 distinct Lichess games. A game can reach multiple opening lines. Standard chess rules are checked by chess.js and evaluation comes from Stockfish 19.</p><p><a href="https://github.com/lichess-org/chess-openings" target="_blank" rel="noopener">Opening dataset</a> · <a href="engine/NOTICE.txt" target="_blank">Stockfish credits</a> · <a href="sources.html" target="_blank">Project credits</a> · <a href="report.html" target="_blank">DSA report</a></p>';
  $("#dialog").showModal();
}
document.addEventListener("input", (e) => {
  if (e.target.id === "query") {
    libraryQuery = e.target.value;
    pageLimit = 24;
    libraryResults();
  }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "filter") {
    libraryFilter = e.target.value;
    pageLimit = 24;
    libraryResults();
  }
  if (e.target.id === "side") {
    side = e.target.value;
    beginPractice(activeLine);
  }
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.course) {
    const c =
      all.find((c) => key(c) === b.dataset.course) ||
      courses.find((c) => key(c) === b.dataset.course);
    if (c) {
      if (page === "library" && pickForPractice) {
        beginPractice(courses.find((x) => key(x) === key(c)) || c);
      } else choose(c);
    }
    return;
  }
  if (b.dataset.promote) {
    $("#dialog").close();
    attempt(b.dataset.from, b.dataset.to, b.dataset.promote);
    return;
  }
  if (b.dataset.san) {
    const m = applyMove(b.dataset.san);
    future = [];
    selected = "";
    render(m, true);
    return;
  }
  if (b.dataset.ply) {
    jump(Number(b.dataset.ply));
    return;
  }
  if (b.dataset.tab) {
    tab = b.dataset.tab;
    renderStudy();
    return;
  }
  if (page === "analysis") {
    if (b.hasAttribute("data-line-count")) {
      setAnalysisLineCount(Number(b.dataset.lineCount));
      return;
    }
    if (b.hasAttribute("data-node")) {
      gotoAnalysis(analysis.nodes[Number(b.dataset.node)]);
      return;
    }
    if (b.hasAttribute("data-pv")) {
      const line = suggestions[Number(b.dataset.pv)];
      if (line) {
        const u = line.pv[0];
        attempt(u.slice(0, 2), u.slice(2, 4), u[4]);
      }
      return;
    }
    if (b.hasAttribute("data-analysis-new")) {
      analysis = new AnalysisGame();
      analysisRequest = "";
      selected = "";
      $("#pgnForm").reset();
      $("#pgnStatus").textContent = "";
      $("#pgnText").removeAttribute("aria-invalid");
      renderAnalysis();
      return;
    }
    if (["first", "prev", "next", "last"].includes(b.dataset.action)) {
      analysisControl(b.dataset.action);
      return;
    }
  }
  const origin = [
    "openBoard",
    "pickPractice",
    "library",
    "home",
    "workspace",
    "analysis",
    "progress",
    "confirmEnd",
    "explore",
    "fresh",
  ].includes(b.dataset.action)
    ? screenSnapshot()
    : null;
  switch (b.dataset.action) {
    case "back":
      if (currentEntry.hasPrevious) history.back();
      else location.assign("/");
      break;
    case "openBoard":
      if (gameMode === "practice") {
        gameMode = "explore";
        clearTimeout(opTimer);
      }
      showPage("workspace", origin);
      break;
    case "pickPractice":
      if (gameMode === "practice" && !done) {
        showPage("workspace", origin);
        break;
      }
      libraryQuery = "";
      libraryFilter = "teaching";
      pageLimit = 24;
      pickForPractice = true;
      showPage("library", origin);
      window.scrollTo(0, 0);
      break;
    case "home":
    case "progress":
      location.assign(appPages[b.dataset.action]);
      break;
    case "analysis":
    case "workspace":
    case "library":
      pickForPractice = false;
      showPage(b.dataset.action, origin);
      window.scrollTo(0, 0);
      break;
    case "practice":
      if (gameMode !== "practice") startCurrent();
      break;
    case "start":
      startCurrent();
      break;
    case "retry":
      beginPractice(activeLine);
      break;
    case "explore":
      if (gameMode === "practice") {
        clearTimeout(opTimer);
        gameMode = "explore";
        selected = "";
        showPage("workspace", origin);
      }
      break;
    case "hint":
      hinted = usedHint = true;
      feedback = "";
      renderStudy();
      break;
    case "first":
      jump(0);
      break;
    case "prev":
      jump(Math.max(0, game.history().length - 1));
      break;
    case "next":
      jump(game.history().length + 1);
      break;
    case "last":
      jump(game.history().length + future.length);
      break;
    case "flip":
      flipped = !flipped;
      boardRender();
      break;
    case "bookmark": {
      const c = currentRecord();
      if (!c) break;
      const k = key(c),
        was = profile.saved.includes(k);
      profile.saved = was
        ? profile.saved.filter((x) => x !== k)
        : [...profile.saved, k];
      save();
      saveToAccount("openings/saved", { line: k, saved: !was });
      renderStudy();
      toast(
        was
          ? "Opening removed from saved list."
          : "Opening saved to your library.",
      );
      break;
    }
    case "more":
      pageLimit += 24;
      libraryResults();
      break;
    case "boardmenu":
      $("#modal").innerHTML =
        '<h2>Board</h2><div class="dialogActions"><button class="secondary" data-action="fresh">New board</button><button class="outline" data-action="endSession">' +
        (gameMode === "practice" ? "End practice" : "Resign") +
        "</button></div>";
      $("#dialog").showModal();
      break;
    case "fresh":
      $("#dialog").close();
      gameMode = "explore";
      resetPosition([]);
      showPage("workspace", origin);
      break;
    case "endSession":
      $("#modal").innerHTML =
        "<h2>" +
        (gameMode === "practice" ? "Quit this lesson?" : "Resign this game?") +
        '</h2><div class="dialogActions"><button class="primary" data-action="confirmEnd">' +
        (gameMode === "practice" ? "End lesson" : "Resign") +
        '</button><button class="outline" data-action="cancelEnd">Cancel</button></div>';
      break;
    case "cancelEnd":
      $("#dialog").close();
      break;
    case "confirmEnd":
      $("#dialog").close();
      stopVoice();
      boardSound("resign");
      clearTimeout(opTimer);
      if (gameMode === "practice") {
        gameMode = "explore";
        done = false;
        feedback = "";
        showPage("workspace", origin);
      } else {
        resigned = game.turn() === "w" ? "White resigned" : "Black resigned";
        selected = "";
        render();
      }
      break;
    case "about":
      about();
      break;
  }
});
$("#pgnForm").addEventListener("submit", (event) => {
  event.preventDefault();
  importAnalysis();
});
resetPosition(defaultMoves);
save();
const featured = ["Sicilian Defense", "Queen's Gambit", "Ruy Lopez"]
  .map(
    (name) =>
      courses.find((c) => c.name === name) ||
      courses.find((c) => c.name.startsWith(name)),
  )
  .filter(Boolean);
$("#featuredCards").innerHTML = featured.map(card).join("");
const initialParams = new URLSearchParams(location.search);
let pendingLine = currentEntry.view ? null : initialParams.get("line");
const pendingSide = initialParams.get("side");
history.replaceState({ oePage: currentEntry }, "", location.href);
restoreScreen(currentEntry.view || routeView(initialParams.get("view")));
// Deep links from My progress: ?line=<key>&side=w|b starts that lesson; without a side it opens the line.
function openDeepLink(list) {
  const found = pendingLine && list.find((c) => key(c) === pendingLine);
  if (!found) return;
  pendingLine = null;
  if (pendingSide === "w" || pendingSide === "b") {
    side = pendingSide;
    beginPractice(courses.find((c) => key(c) === key(found)) || found);
  } else choose(found);
}
openDeepLink(courses);
// Shell links that belong to this page switch views in place instead of reloading.
document.addEventListener(
  "click",
  (e) => {
    const link = e.target.closest("a[data-oe-action]");
    if (!link || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)
      return;
    e.preventDefault();
    lab?.closeMenu();
    const proxy = document.createElement("button");
    proxy.dataset.action = link.dataset.oeAction;
    proxy.hidden = true;
    document.body.append(proxy);
    proxy.click();
    proxy.remove();
  },
  true,
);
window.addEventListener("chesslab:user", (e) => syncAccount(e.detail.reason));
lab?.loadSession();
if (window.OEIndex)
  OEIndex.ready()
    .then(() => {
      const old = game.history(),
        redo = [...future];
      core = true;
      all = OEIndex.records;
      resetPosition(old);
      future = redo;
      if (page === "workspace") render();
      else if (page === "library") libraryResults();
      openDeepLink(all);
    })
    .catch(() =>
      toast("Full index unavailable. The practice collection is available."),
    );
