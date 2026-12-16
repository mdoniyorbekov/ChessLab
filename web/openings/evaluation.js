/* Opening Explorer's UCI bridge. One worker serializes searches; a bestmove
   message closes each search before the next position can receive scores. */
(() => {
  "use strict";
  const url = new URL(
    "engine/stockfish-19-lite-single.js",
    document.currentScript.src,
  );
  const searchMs = 250;
  const cache = new Map();
  let engine = null;
  let ready = false;
  let latest = null;
  let active = null;
  let stopped = false;
  let timer;

  function unavailable() {
    clearTimeout(timer);
    if (engine) engine.terminate();
    engine = null;
    ready = false;
    active = null;
    if (latest && !latest.done)
      latest.callback({
        label: "Unavailable",
        whitePercent: 50,
        state: "error",
      });
  }

  function pump() {
    if (!ready || active || !latest || latest.done) return;
    active = latest;
    stopped = false;
    engine.postMessage("setoption name MultiPV value " + active.count);
    engine.postMessage("position fen " + active.fen);
    engine.postMessage("go movetime " + (active.count > 1 ? 650 : searchMs));
    timer = setTimeout(unavailable, 15000);
  }

  function readScore(line) {
    const score = line.match(/\bscore (cp|mate) (-?\d+)\b/);
    if (!score || /\b(?:lowerbound|upperbound)\b/.test(line)) return;
    const sign = active.fen.split(" ")[1] === "w" ? 1 : -1;
    const value = Number(score[2]) * sign;
    const mate = score[1] === "mate";
    const whiteWins = value === 0 ? sign < 0 : value > 0;
    const label = mate
      ? value === 0
        ? whiteWins
          ? "1–0"
          : "0–1"
        : (whiteWins ? "+M" : "−M") + Math.abs(value)
      : value === 0
        ? "0.0"
        : (value > 0 ? "+" : "") + (value / 100).toFixed(2);
    const rank = Number(line.match(/\bmultipv (\d+)/)?.[1] || 1);
    const depth = Number(line.match(/\bdepth (\d+)/)?.[1] || 0);
    const pv =
      line
        .match(/\bpv (.+)$/)?.[1]
        ?.trim()
        .split(/\s+/) || [];
    const item = {
      rank,
      depth,
      pv,
      label,
      white: mate ? whiteWins : value >= 0,
      whitePercent: mate
        ? whiteWins
          ? 100
          : 0
        : 100 / (1 + Math.exp(-value / 240)),
    };
    if (rank === 1) active.score = item;
    if (!pv.length || rank > active.count) return;
    if (!active.depths.has(depth)) active.depths.set(depth, new Map());
    active.depths.get(depth).set(rank, item);
  }

  function finishResult(request) {
    // Never combine PVs from different iterative-deepening rounds.
    let lines = [];
    for (const depth of [...request.depths.keys()].sort((a, b) => b - a)) {
      const iteration = [...request.depths.get(depth).values()].sort(
        (a, b) => a.rank - b.rank,
      );
      if (
        iteration.length === request.count &&
        new Set(iteration.map((row) => row.pv[0])).size === request.count
      ) {
        lines = iteration;
        break;
      }
    }
    const top = lines[0] || request.score;
    return top
      ? { ...top, lines, state: "ready" }
      : { label: "Unavailable", whitePercent: 50, lines: [], state: "error" };
  }

  function receive(event) {
    const line = String(event.data).trim();
    if (line === "uciok") {
      engine.postMessage("setoption name Hash value 16");
      engine.postMessage("isready");
    } else if (line === "readyok") {
      clearTimeout(timer);
      ready = true;
      pump();
    } else if (active && line.startsWith("info ")) {
      readScore(line);
    } else if (active && line.startsWith("bestmove ")) {
      clearTimeout(timer);
      const finished = active;
      active = null;
      if (finished === latest) {
        finished.done = true;
        const result = finishResult(finished);
        if (result.state === "ready") {
          if (cache.size >= 128) cache.delete(cache.keys().next().value);
          cache.set(finished.key, result);
        }
        finished.callback(result);
      }
      pump();
    }
  }

  window.cancelOE = function cancelOE() {
    latest = null;
    if (active && !stopped) {
      stopped = true;
      engine.postMessage("stop");
    }
  };

  window.evaluateOE = function evaluateOE(fen, callback, count = 1) {
    window.cancelOE();
    const key = fen + "|" + count;
    latest = { fen, callback, count, key, depths: new Map() };
    if (cache.has(key)) {
      latest.done = true;
      callback(cache.get(key));
      return;
    }
    callback({ label: "Analyzing…", whitePercent: 50, state: "loading" });
    if (!engine) {
      try {
        engine = new Worker(url);
        const instance = engine;
        engine.onmessage = (event) => {
          if (engine === instance) receive(event);
        };
        engine.onerror = () => {
          if (engine === instance) unavailable();
        };
        timer = setTimeout(unavailable, 20000);
        engine.postMessage("uci");
      } catch {
        unavailable();
      }
    } else {
      pump();
    }
  };
})();
