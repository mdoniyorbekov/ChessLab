/* Loaded by browser_test.py in a fresh local test profile. */
(async function testInterface() {
  const results = [];
  function check(value, description) {
    if (!value) throw Error(description);
    results.push(description);
  }
  const click = (selector) => {
    const button = document.querySelector(selector);
    if (!button) throw Error("Missing control " + selector);
    button.click();
  };
  const action = (name) => click('[data-action="' + name + '"]');
  // Views without an on-page button, opened the way the Chess Lab shell links do.
  const openView = (name) => {
    const proxy = document.createElement("button");
    proxy.dataset.action = name;
    document.body.append(proxy);
    proxy.click();
    proxy.remove();
  };
  const square = (name) => click('[data-sq="' + name + '"]');
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  try {
    await OEIndex.ready();
    await delay(100);
    check(page === "workspace" && !$("#workspace").hidden, "Explorer opens on the study board");
    action("openBoard");
    check(core && all.length > 3000, "C++ index initialized");
    check(
      $("#board").children.length === 64 &&
        $("#board").querySelectorAll("img").length === 32,
      "64 squares and 32 starting pieces",
    );
    check(
      $("#study h2").textContent.includes("Italian"),
      "Italian Game recognized",
    );
    action("first");
    check(
      !game.history().length && $('[data-action="prev"]').disabled,
      "Undo at start",
    );
    click('[data-tab="Moves"]');
    square("e2");
    square("e5");
    check(!game.history().length, "Illegal move leaves position unchanged");
    square("e4");
    check(game.history().join() === "e4", "Click move and notation agree");
    const durations = [];
    for (let trial = 0; trial < 20; trial++) {
      action("prev");
      square("e2");
      const start = performance.now();
      square("e4");
      if (!$(".moves").textContent.includes("e4"))
        throw Error("Move list mismatch");
      $("#board").getBoundingClientRect();
      durations.push(performance.now() - start);
    }
    durations.sort((a, b) => a - b);
    const response = (durations[9] + durations[10]) / 2;
    action("prev");
    action("next");
    check(game.history().join() === "e4", "Undo and redo restore position");
    const from = $('[data-sq="c7"]'),
      to = $('[data-sq="c5"]');
    const rect = (el) => {
      const r = el.getBoundingClientRect();
      return { clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 };
    };
    const pointer = (el, type, position) =>
      el.dispatchEvent(
        new PointerEvent(type, {
          pointerId: 2,
          button: 0,
          bubbles: true,
          ...position,
        }),
      );
    const destination = rect(to);
    pointer(from, "pointerdown", rect(from));
    pointer(window, "pointermove", destination);
    pointer(window, "pointerup", destination);
    check(
      game.history().join() === "e4,c5",
      "Left-button drag plays Sicilian Defense",
    );
    await delay(1);
    action("bookmark");
    action("library");
    $("#filter").value = "saved";
    $("#filter").dispatchEvent(new Event("change", { bubbles: true }));
    check(
      $("#results").textContent.includes("Sicilian Defense"),
      "Saved opening appears in library",
    );
    click("#results button");
    action("start");
    check(
      gameMode === "practice" && game.history().length === 0,
      "Selected lesson starts at the initial position",
    );
    square("a2");
    square("a3");
    check(
      !game.history().length &&
        $("#study").textContent.includes("outside this lesson"),
      "Legal move outside the lesson gives feedback",
    );
    action("hint");
    check(
      $("#study").textContent.includes("Look for e4"),
      "Hint reveals expected move",
    );
    while (!done) {
      if (game.turn() === side) {
        const expected = new Chess(game.fen()).move(
          activeLine.moves[game.history().length],
        );
        square(expected.from);
        square(expected.to);
      } else {
        await delay(650);
      }
    }
    check(
      profile.xp === 10 && $("#study").textContent.includes("Lesson complete"),
      "Hinted lesson credits 10 XP",
    );
    check(
      JSON.parse(localStorage.getItem("oe-progress-v1")).xp === 10,
      "XP persists",
    );
    $("#side").value = "b";
    $("#side").dispatchEvent(new Event("change", { bubbles: true }));
    await delay(650);
    check(
      flipped && game.turn() === "b" && game.history().length === 1,
      "Training Black flips board and plays White reply",
    );
    action("library");
    $("#filter").value = "all";
    $("#filter").dispatchEvent(new Event("change", { bubbles: true }));
    $("#query").value = "Najdorf";
    $("#query").dispatchEvent(new Event("input", { bubbles: true }));
    check(
      $("#results").children.length > 0 &&
        $("#results").textContent.includes("Najdorf"),
      "Full library search",
    );
    check(
      Object.keys(profile.completed).some((k) => k.startsWith("Sicilian Defense")),
      "Progress records completed lesson",
    );
    action("openBoard");
    action("explore");
    check(
      document.documentElement.scrollWidth <= innerWidth,
      "Layout fits viewport",
    );
    const wasDark = document.documentElement.dataset.theme === "dark";
    click("#shell-theme");
    check(
      document.documentElement.dataset.theme === (wasDark ? "light" : "dark") &&
        prefs.dark === !wasDark,
      "Shell toggles appearance and the explorer follows",
    );
    click('[data-shell-lang="ru"]');
    await delay(10);
    check(
      document.documentElement.lang === "ru" &&
        /[А-Яа-я]/.test($(".coachText").textContent),
      "Russian move coaching",
    );
    click('[data-shell-lang="uz"]');
    await delay(10);
    check(
      document.documentElement.lang === "uz" &&
        $(".coachText").textContent !== coach(hist()),
      "Uzbek move coaching",
    );
    click('[data-pref-open="appearance"]');
    click('[data-pref="board"][data-value="Ocean"]');
    click('[data-pref="pieces"][data-value="merida"]');
    click('[data-settings-tab="coach"]');
    click('[data-pref="avatar"][data-value="fox"]');
    click('[data-settings-tab="audio"]');
    click('[data-check="sounds"]');
    click("[data-close-settings]");
    check(
      prefs.sounds === false &&
        JSON.parse(localStorage.getItem("oe-settings-v2")).avatar === "fox",
      "Appearance and audio preferences saved",
    );
    action("openBoard");
    check(
      $("#board img").src.includes("/sets/merida/") &&
        $(".coachPic").src.includes("fox.png"),
      "Selected pieces and coach appear in play",
    );
    click('[data-shell-lang="en"]');
    await delay(10);
    check(
      $(".coachText").textContent === coach(hist()),
      "English restored after language changes",
    );
    action("boardmenu");
    action("endSession");
    action("confirmEnd");
    check(
      $("#turn").textContent.includes("resigned"),
      "Resignation ends an explored game",
    );
    action("pickPractice");
    click("#results button");
    check(
      gameMode === "practice" && page === "workspace",
      "Lesson picker starts practice directly",
    );
    openView("analysis");
    square("e2");
    square("e4");
    square("e7");
    square("e5");
    check(
      analysis.board.history().join(" ") === "e4 e5",
      "Analysis allows both sides during a separate practice session",
    );
    const loadPgn = (text) => {
      $("#pgnText").value = text;
      $("#pgnForm").requestSubmit();
    };
    loadPgn(
      '[White "Ada"]\n[Black "Ali"]\n\n1. e4 e5 (1... c5 {Sicilian}) 2. Nf3 Nc6 *',
    );
    check(
      analysis.root.children[0].children.length === 2 &&
        $("#analysisTitle").textContent === "Ada – Ali",
      "PGN tags, moves and variations imported",
    );
    action("last");
    check(analysis.current.move.san === "Nc6", "Imported game playback");
    action("prev");
    square("d7");
    square("d6");
    check(
      analysis.current.parent.children.map((c) => c.move.san).join(" ") ===
        "Nc6 d6",
      "Trying a different reply preserves the game",
    );
    const before = analysis.current.fen;
    loadPgn("1. e4 e5 2. Qa9");
    check(
      $("#pgnText").getAttribute("aria-invalid") === "true" &&
        analysis.current.fen === before,
      "Invalid PGN preserves analysis",
    );
    const waitLines = async (n) => {
      const until = performance.now() + 8000;
      while (
        document.querySelectorAll(".pvLine").length !== n &&
        performance.now() < until
      )
        await delay(50);
      if (document.querySelectorAll(".pvLine").length !== n)
        throw Error(
          "Missing engine lines: " +
            n +
            " / " +
            $("#analysisLines").textContent,
        );
    };
    for (const count of [3, 2, 1]) {
      click('[data-line-count="' + count + '"]');
      await waitLines(count);
      check(
        suggestions.every(
          (line, i) =>
            line.rank === i + 1 &&
            sanSequence(analysis.current.fen, line.pv).length > 0,
        ),
        "Stockfish ranked " + count + " legal lines",
      );
    }
    click('[data-pv="0"]');
    await waitLines(1);
    check(
      analysis.current.score &&
        $("#analysisMoves [aria-current=step] .scoreBadge"),
      "Engine move plays and records its evaluation",
    );
    click('[data-line-count="0"]');
    await delay(300);
    check(
      !$("#analysisLines").children.length && $("#evalBar").hidden,
      "Zero lines hides engine output",
    );
    loadPgn('[SetUp "1"]\n[FEN "7k/8/8/8/8/8/8/K7 b - - 0 27"]\n\n27... Kh7 *');
    action("last");
    check(
      analysis.current.move.san === "Kh7" &&
        $("#analysisMoves").textContent.includes("27…"),
      "PGN custom start with Black to move",
    );
    loadPgn("1. f3 e5 2. g4 Qh4# 0-1");
    action("last");
    click('[data-line-count="3"]');
    check(
      $("#analysisLines").textContent === "Checkmate" &&
        !analysis.current.score.white,
      "Mated position awards Black the result",
    );
    loadPgn('[SetUp "1"]\n[FEN "7k/5Q2/6K1/8/8/8/8/8 b - - 0 1"]\n\n*');
    check(
      analysis.current.score.label === "0.0" && analysis.current.score.white,
      "Stalemate is scored zero for a white badge",
    );
    const traverse = async (navigate) => {
      const returned = new Promise((resolve, reject) => {
        const timer = setTimeout(
          () => reject(Error("Navigation timed out")),
          3000,
        );
        window.addEventListener(
          "popstate",
          () => {
            clearTimeout(timer);
            resolve();
          },
          { once: true },
        );
      });
      navigate();
      await returned;
    };
    const goBack = () => traverse(() => action("back"));
    await goBack();
    check(
      page === "workspace" && gameMode === "practice",
      "Back from analysis returns to the active lesson",
    );
    await goBack();
    check(
      page === "library" && pickForPractice && libraryFilter === "teaching",
      "Back from practice restores the lesson picker",
    );
    await traverse(() => history.forward());
    check(
      page === "workspace" && gameMode === "practice",
      "Browser Forward reopens practice",
    );
    action("library");
    const query = $("#query");
    query.value = "Sicilian";
    query.dispatchEvent(new Event("input", { bubbles: true }));
    click("#results button");
    await goBack();
    check(
      page === "library" && $("#query").value === "Sicilian",
      "Back restores the filtered opening library",
    );
    document.body.innerHTML =
      '<pre id="test-result">PASS ' +
      results.length +
      " checks. Median move-to-layout for 20 e4 trials: " +
      response.toFixed(1) +
      " ms. " +
      results.join(" / ") +
      "</pre>";
  } catch (error) {
    document.body.innerHTML =
      '<pre id="test-result">FAIL ' + esc(error.stack) + "</pre>";
  } finally {
    await fetch("/finished");
  }
})();
