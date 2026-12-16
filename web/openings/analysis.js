"use strict";
// Each position owns its continuations. Exploring a different move leaves the imported line intact.
class AnalysisGame {
  constructor(fen) {
    this.board = new Chess();
    if (fen) {
      if (
        !this.board.load(fen) ||
        !/^\d+ \d+$/.test(fen.split(/\s+/).slice(4).join(" "))
      )
        throw Error("Invalid starting position");
      const pieces = this.board.fen().split(" ")[0];
      if (
        (pieces.match(/k/g) || []).length !== 1 ||
        (pieces.match(/K/g) || []).length !== 1 ||
        /[pP]/.test(pieces.split("/")[0] + pieces.split("/")[7])
      )
        throw Error("Invalid starting position");
      const fields = this.board.fen().split(" ");
      fields[1] = fields[1] === "w" ? "b" : "w";
      fields[3] = "-";
      if (new Chess(fields.join(" ")).in_check())
        throw Error("Invalid starting position");
    }
    this.nodes = [];
    this.headers = Object.create(null);
    this.root = this.current = this.makeNode(null, null);
  }
  makeNode(parent, move) {
    const node = {
      id: this.nodes.length,
      parent,
      move,
      fen: this.board.fen(),
      children: [],
      selected: 0,
      score: null,
    };
    this.nodes.push(node);
    return node;
  }
  play(san) {
    const move = this.board.move(san);
    if (!move) throw Error("Illegal move");
    const parent = this.current;
    let child = parent.children.find((n) => n.move.san === move.san);
    if (!child) {
      child = this.makeNode(parent, move);
      parent.children.push(child);
    }
    parent.selected = parent.children.indexOf(child);
    this.current = child;
    return move;
  }
  go(node) {
    if (!node) return;
    const path = [];
    for (let n = node; n.parent; n = n.parent) path.push(n);
    this.board.load(this.root.fen);
    for (const n of path.reverse()) {
      this.board.move(n.move.san);
      n.parent.selected = n.parent.children.indexOf(n);
    }
    this.current = node;
  }
  selectedPath() {
    const path = [];
    let n = this.root;
    while (n.children.length) {
      n = n.children[n.selected];
      path.push(n);
    }
    return path;
  }
}
function readAnalysisPgn(source) {
  const tags = Object.create(null);
  const body = source
    .replace(/^\uFEFF/, "")
    .replace(/^\s*\[(\w+)\s+"((?:\\.|[^"\\])*)"\]\s*$/gm, (_, tag, value) => {
      if (Object.hasOwn(tags, tag)) throw Error("Duplicate PGN tag");
      tags[tag] = value.replace(/\\(["\\])/g, "$1");
      return "";
    })
    .replace(/\{[^}]*\}|;[^\r\n]*|^%[^\r\n]*/gm, " ")
    .replace(/\$\d+/g, " ")
    .replace(/\d+\.(?:\.\.)?/g, " ")
    .replace(/\.\.\./g, " ");
  if (tags.SetUp === "1" && !tags.FEN) throw Error("Missing FEN");
  const model = new AnalysisGame(tags.FEN),
    stack = [];
  let ended = false;
  for (let token of body.match(/[()]|[^\s()]+/g) || []) {
    if (token === "(") {
      if (!model.current.parent || ended) throw Error("Invalid variation");
      stack.push(model.current);
      model.current = model.current.parent;
      model.board.load(model.current.fen);
      continue;
    }
    if (token === ")") {
      if (!stack.length) throw Error("Unexpected end of variation");
      model.current = stack.pop();
      model.board.load(model.current.fen);
      continue;
    }
    if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(token)) {
      if (!stack.length) ended = true;
      continue;
    }
    if (ended) throw Error("Enter one game");
    if (/^[!?]+$/.test(token) || token === "e.p.") continue;
    token = token
      .replace(/[!?]+$/, "")
      .replace(/^0-0-0/, "O-O-O")
      .replace(/^0-0/, "O-O");
    try {
      model.play(token);
    } catch {
      throw Error("Invalid PGN move", { cause: token });
    }
  }
  if (stack.length || (!model.root.children.length && !tags.FEN))
    throw Error("Invalid PGN");
  for (const n of model.nodes) n.selected = 0;
  model.headers = tags;
  model.go(model.root);
  return model;
}
let analysis = new AnalysisGame(),
  analysisCount = 1,
  analysisRequest = "",
  suggestions = [];
try {
  const count = localStorage.getItem("oe-analysis-lines");
  if (/^[0-3]$/.test(count)) analysisCount = Number(count);
} catch {}
function sanSequence(fen, pv) {
  const replay = new Chess(fen),
    tokens = [];
  let number = Number(fen.split(" ")[5]);
  for (const u of pv.slice(0, 12)) {
    if (!/^[a-h][1-8][a-h][1-8][nbrq]?$/.test(u)) break;
    const move = replay.move({
      from: u.slice(0, 2),
      to: u.slice(2, 4),
      promotion: u[4],
    });
    if (!move) break;
    tokens.push(
      (move.color === "w"
        ? number + ". "
        : !tokens.length
          ? number + "… "
          : "") + move.san,
    );
    if (move.color === "b") number++;
  }
  return tokens.join(" ");
}
function scoreBadge(score) {
  return (
    '<span translate="no" class="scoreBadge ' +
    (score.white ? "whiteScore" : "blackScore") +
    '">' +
    esc(score.label) +
    "</span>"
  );
}
function analysisLedger() {
  const current = analysis.current;
  const names = [analysis.headers.White, analysis.headers.Black].filter(
    Boolean,
  );
  $("#analysisTitle").textContent = names.length
    ? names.join(" – ")
    : "Game moves";
  const path = analysis.selectedPath();
  $("#analysisMoves").innerHTML = path.length
    ? path
        .map((n) => {
          const number = n.parent.fen.split(" ")[5],
            prefix = number + (n.move.color === "w" ? "." : "…");
          return (
            '<button translate="no" data-node="' +
            n.id +
            '" aria-current="' +
            (n === current ? "step" : "false") +
            '"><small>' +
            prefix +
            "</small> " +
            esc(n.move.san) +
            (n.score && analysisCount ? " " + scoreBadge(n.score) : "") +
            "</button>"
          );
        })
        .join("")
    : '<p class="muted">Play either side or import a game.</p>';
  const forks = [];
  for (let n = current; n; n = n.parent)
    if (n.children.length > 1) {
      forks.push(n);
      break;
    }
  $("#analysisBranches").innerHTML = forks
    .map(
      (n) =>
        "<span>Variations</span> " +
        n.children
          .map(
            (c) =>
              '<button data-node="' +
              c.id +
              '" aria-pressed="' +
              (c === n.children[n.selected]) +
              '">' +
              esc(c.move.san) +
              "</button>",
          )
          .join(""),
    )
    .join("");
}
function setAnalysisLineCount(count) {
  analysisCount = count;
  try {
    localStorage.setItem("oe-analysis-lines", String(count));
  } catch {}
  analysisRequest = "";
  renderAnalysis();
}
function analysisMeter(result) {
  $("#evaluation").textContent =
    result.state === "ready" ? "Stockfish " + result.label : result.label;
  $("#evalFill").style.height = result.whitePercent + "%";
  $("#evalBar").setAttribute("aria-valuenow", String(result.whitePercent));
  $("#evalBar").setAttribute("aria-valuetext", result.label);
}
function analysePosition() {
  const current = analysis.current,
    fen = current.fen,
    request = current.id + "|" + fen + "|" + analysisCount;
  if (analysisRequest === request) return;
  analysisRequest = request;
  suggestions = [];
  const rows = $("#analysisLines");
  rows.replaceChildren();
  $("#evalBar").hidden = analysisCount === 0;
  if (!analysisCount) {
    window.cancelOE();
    $("#evaluation").textContent = "Engine off";
    return;
  }
  const moves = analysis.board.moves();
  if (!moves.length) {
    window.cancelOE();
    const mate = analysis.board.in_checkmate(),
      white = analysis.board.turn() === "b";
    const label = mate ? (white ? "1–0" : "0–1") : "0.0";
    current.score = { label, white: !mate || white };
    analysisMeter({
      label,
      whitePercent: mate ? (white ? 100 : 0) : 50,
      state: "ready",
    });
    rows.textContent = mate ? "Checkmate" : "Stalemate";
    analysisLedger();
    return;
  }
  window.evaluateOE(
    fen,
    (result) => {
      if (
        page !== "analysis" ||
        analysisRequest !== request ||
        current !== analysis.current
      )
        return;
      analysisMeter(result);
      if (result.state !== "ready") {
        rows.textContent =
          result.state === "error" ? "Engine offline" : "Analyzing…";
        return;
      }
      current.score = result;
      suggestions = result.lines.filter((line) => line.pv.length);
      rows.innerHTML = suggestions
        .map(
          (line, i) =>
            '<button class="pvLine" data-pv="' +
            i +
            '" title="Play first move">' +
            scoreBadge(line) +
            '<span class="pvText" translate="no">' +
            esc(sanSequence(fen, line.pv)) +
            '</span><span class="lineBar" aria-hidden="true"><b style="width:' +
            line.whitePercent +
            '%"></b></span></button>',
        )
        .join("");
      if (!suggestions.length) rows.textContent = "No engine line available";
      analysisLedger();
    },
    Math.min(analysisCount, moves.length),
  );
}
function renderAnalysis(animation) {
  boardRender(animation);
  document
    .querySelectorAll("[data-line-count]")
    .forEach((b) =>
      b.setAttribute(
        "aria-pressed",
        String(Number(b.dataset.lineCount) === analysisCount),
      ),
    );
  analysisLedger();
  analysePosition();
}
function gotoAnalysis(node) {
  if (!node) return;
  const previous = analysis.current;
  analysis.go(node);
  selected = "";
  const animation =
    previous.parent === node
      ? { from: previous.move.to, to: previous.move.from }
      : node.parent === previous
        ? node.move
        : null;
  renderAnalysis(animation);
}
function analysisControl(action) {
  const node = analysis.current;
  if (action === "first") gotoAnalysis(analysis.root);
  if (action === "prev") gotoAnalysis(node.parent);
  if (action === "next") gotoAnalysis(node.children[node.selected]);
  if (action === "last") gotoAnalysis(analysis.selectedPath().at(-1));
}
function analysisPlay(move) {
  const played = analysis.play(move);
  selected = "";
  renderAnalysis(played);
  movedSound(played, analysis.board);
}
function importAnalysis() {
  const field = $("#pgnText"),
    status = $("#pgnStatus");
  try {
    const parsed = readAnalysisPgn(field.value.trim());
    analysis = parsed;
    analysisRequest = "";
    selected = "";
    status.textContent = "Game loaded";
    field.setAttribute("aria-invalid", "false");
    renderAnalysis();
  } catch (error) {
    field.setAttribute("aria-invalid", "true");
    status.textContent =
      ui("Invalid PGN. Check the moves and try again.") +
      (typeof error.cause === "string" ? " " + error.cause : "");
  }
}
