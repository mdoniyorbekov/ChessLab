const ENGINE_URL = new URL('./assets/engine/stockfish-19-lite-single.js', import.meta.url);

function readLine(Chess, fen, info) {
  const variation = /\bpv ((?:[a-h][1-8][a-h][1-8][qrbn]?\b\s*)+)/.exec(info);
  const evaluation = /\bscore (cp|mate) (-?\d+)\b(?! (?:lowerbound|upperbound))/.exec(info);
  const depth = Number(/\bdepth (\d+)/.exec(info)?.[1]);
  const rank = Number(/\bmultipv (\d+)/.exec(info)?.[1]);
  if (!variation || !evaluation || !depth || !rank) return;

  const board = new Chess(fen);
  const value = Number(evaluation[2]) * (board.turn() === 'w' ? 1 : -1);
  const mate = evaluation[1] === 'mate';
  const score = mate ? (value < 0 ? '−' : '') + 'M' + Math.abs(value)
    : value === 0 ? '0.0' : (value > 0 ? '+' : '') + (value / 100).toFixed(2);
  const uci = variation[1].trim().split(/\s+/).slice(0, 12);
  const moves = [];
  for (const token of uci) {
    const number = board.moveNumber();
    const prefix = board.turn() === 'w' ? number + '. ' : moves.length ? '' : number + '... ';
    try {
      const move = board.move({from: token.slice(0, 2), to: token.slice(2, 4), promotion: token[4]});
      moves.push(prefix + move.san);
    } catch {
      return;
    }
  }
  return {depth, rank, score, white: value >= 0, cp: mate ? null : value, mate: mate ? value : null, moves: moves.join(' '), uci};
}

export class AnalysisEngine {
  constructor(Chess, update) {
    this.Chess = Chess;
    this.update = update;
    this.worker = null;
    this.timer = null;
  }

  dispose() {
    clearTimeout(this.timer);
    this.worker?.terminate();
    this.worker = null;
  }

  analyze(fen, count) {
    this.dispose();
    const limit = Math.max(0, Math.min(3, Math.trunc(Number(count)) || 0));
    if (!limit) {
      this.update({status: 'off', lines: [], depth: 0});
      return;
    }
    const board = new this.Chess(fen);
    const other = board.turn() === 'w' ? 'b' : 'w';
    const [otherKing] = board.findPiece({type: 'k', color: other});
    if (board.isAttacked(otherKing, board.turn())) {
      this.update({status: 'error', lines: [], depth: 0});
      return;
    }
    const possible = Math.min(limit, board.moves().length);
    if (!possible) {
      this.update({status: 'ready', lines: [], depth: 0});
      return;
    }
    this.update({status: 'loading', lines: [], depth: 0});
    this.timer = setTimeout(() => this.start(fen, possible), 100);
  }

  start(fen, count) {
    let worker;
    try {
      worker = new Worker(ENGINE_URL);
    } catch {
      this.update({status: 'error', lines: [], depth: 0});
      return;
    }
    this.worker = worker;
    let latest = {lines: [], depth: 0};
    let batch = new Map();
    let batchDepth = 0;
    const fail = () => {
      if (this.worker !== worker) return;
      this.dispose();
      this.update({...latest, status: 'error'});
    };
    worker.onerror = fail;
    this.timer = setTimeout(fail, 30000);
    worker.onmessage = ({data}) => {
      if (this.worker !== worker || typeof data !== 'string') return;
      if (data === 'uciok') {
        worker.postMessage('setoption name MultiPV value ' + count);
        worker.postMessage('isready');
      } else if (data === 'readyok') {
        this.update({...latest, status: 'thinking'});
        worker.postMessage('position fen ' + fen);
        worker.postMessage('go depth 16 movetime 2500');
      } else if (data.startsWith('info depth ')) {
        const entry = readLine(this.Chess, fen, data);
        if (!entry || entry.rank > count || entry.depth < batchDepth) return;
        if (entry.depth !== batchDepth) {
          batch = new Map();
          batchDepth = entry.depth;
        }
        batch.set(entry.rank, entry);
        if (batch.size === count) {
          latest = {depth: batchDepth, lines: [...batch.values()].sort((a, b) => a.rank - b.rank)};
          this.update({...latest, status: 'thinking'});
        }
      } else if (data.startsWith('bestmove ')) {
        this.dispose();
        this.update({...latest, status: latest.lines.length ? 'ready' : 'error'});
      }
    };
    worker.postMessage('uci');
  }
}
