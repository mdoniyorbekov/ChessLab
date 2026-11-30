import { Chess } from '/assets/chess.js';
import { AnalysisEngine } from '/analysis-engine.js';

const $ = id => document.getElementById(id);
const files = 'abcdefgh';
const pieceNames = { p:'pawn', n:'knight', b:'bishop', r:'rook', q:'queen', k:'king' };

function position(fen, parent = null, move = null) {
  return { fen, parent, move, replies:[], preferred:0 };
}
function appendMove(parent, move) {
  let index = parent.replies.findIndex(child => child.move.lan === move.lan);
  if (index === -1) {
    index = parent.replies.length;
    parent.replies.push(position(move.after, parent, move));
  }
  parent.preferred = index;
  return parent.replies[index];
}
function notation(move) {
  return move.before.split(' ')[5] + (move.color === 'w' ? '. ' : '... ') + move.san;
}

export function setupAnalysis({pieceGraphic, playMove, playResignation, settings, floatPiece, placeFloating}) {
  const board = $('analysis-board');
  let game = new Chess();
  let root = position(game.fen()), current = root;
  let selected = null, flipped = false, active = false, lineCount = 1;
  let drag = null, ignoreClick = false, promotion = null;
  try {
    const stored = localStorage.getItem('analysis-lines');
    if (['0','1','2','3'].includes(stored)) lineCount = Number(stored);
  } catch {}

  function scoreBadge(line) {
    const score = document.createElement('span');
    score.className = 'analysis-score' + (line.white ? '' : ' black-score');
    score.textContent = line.score;
    score.title = 'Evaluation from White?s perspective';
    return score;
  }
  const engine = new AnalysisEngine(Chess, ({status, lines, depth}) => {
    if (!active) return;
    const list = $('engine-lines');
    list.replaceChildren();
    const labels = {off:'Engine off', loading:'Loading Stockfish…', thinking:'Analyzing…', ready:'Analysis complete', error:'Engine unavailable. Select a line count to retry.'};
    $('engine-status').textContent = [labels[status], depth ? 'Depth ' + depth : ''].filter(Boolean).join(' · ');
    const best = lines?.[0];
    const meter = $('analysis-meter');
    meter.hidden = !best;
    if (best) {
      const fraction = best.mate !== null ? Number(best.white) : 1 / (1 + Math.exp(-best.cp / 240));
      meter.firstElementChild.style.width = (fraction * 100) + '%';
      meter.setAttribute('aria-label', 'Position evaluation ' + best.score);
      if (status === 'ready') {
        current.evaluation = best;
        const button = $('analysis-history').querySelector('[aria-current="true"]');
        if (button) {
          button.querySelector('.analysis-score')?.remove();
          button.append(scoreBadge(best));
        }
      }
    }
    for (const line of lines || []) {
      const item = document.createElement('li');
      const moves = document.createElement('span');
      moves.textContent = line.moves;
      item.append(scoreBadge(line), moves);
      list.append(item);
    }
  });
  function search() {
    for (const button of document.querySelectorAll('[data-lines]')) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.lines) === lineCount));
    }
    const ended = game.isGameOver();
    engine.analyze(game.fen(), ended ? 0 : lineCount);
    if (ended && lineCount) $('engine-status').textContent = 'Final position';
  }
  function renderBoard() {
    const letters = Array.from(files), ranks = [8,7,6,5,4,3,2,1];
    if (flipped) { letters.reverse(); ranks.reverse(); }
    function axis(id, entries) {
      $(id).replaceChildren(...entries.map(entry => {
        const span = document.createElement('span');
        span.textContent = entry;
        return span;
      }));
    }
    axis('analysis-files', letters);
    axis('analysis-ranks', ranks);
    const legal = selected && settings().legalMoves ? game.moves({square:selected, verbose:true}).map(m => m.to) : [];
    const squares = [];
    for (const rank of ranks) for (const file of letters) {
      const name = file + rank, piece = game.get(name);
      const square = document.createElement('button');
      square.className = 'square ' + game.squareColor(name);
      square.dataset.field = name;
      square.setAttribute('aria-label', name + (piece ? ', ' + (piece.color === 'w' ? 'white ' : 'black ') + pieceNames[piece.type] : ''));
      if (piece) {
        square.append(pieceGraphic(piece.color, piece.type));
        square.classList.add('occupied');
        if (piece.color === game.turn()) square.classList.add('movable');
      }
      if (settings().lastMove && [current.move?.from,current.move?.to].includes(name)) square.classList.add('last-move');
      if (selected === name) square.classList.add('selected');
      if (legal.includes(name)) square.classList.add('target');
      squares.push(square);
    }
    board.replaceChildren(...squares);
  }
  function render() {
    renderBoard();
    const color = game.turn() === 'w' ? 'White' : 'Black';
    $('analysis-turn').textContent = game.isCheckmate() ? 'Checkmate · ' + (color === 'White' ? 'Black' : 'White') + ' wins' :
      game.isDraw() ? 'Draw' : color + ' to move' + (game.isCheck() ? ' · Check' : '');
    const moves = [];
    let node = root;
    while (node.replies.length) {
      node = node.replies[node.preferred];
      const target = node;
      const button = document.createElement('button');
      button.textContent = notation(node.move);
      if (lineCount && node.evaluation) button.append(scoreBadge(node.evaluation));
      button.setAttribute('aria-current', String(node === current));
      button.onclick = () => visit(target);
      moves.push(button);
    }
    $('analysis-history').replaceChildren(...moves);
    if (!moves.length) $('analysis-history').textContent = 'Play a move or load a game below.';
    $('analysis-first').disabled = $('analysis-prev').disabled = current === root;
    $('analysis-last').disabled = $('analysis-next').disabled = !current.replies.length;
    $('analysis-branches').hidden = current.replies.length < 2;
    $('analysis-branch').replaceChildren(...current.replies.map((n,i) => new Option(notation(n.move),String(i),false,i === current.preferred)));
    search();
  }
  function visit(node) {
    const previous = current;
    // Replay the path so repetition and other history-sensitive rules remain accurate.
    const path = [];
    for (let n = node; n.parent; n = n.parent) path.push(n);
    game = new Chess(root.fen);
    for (const n of path.reverse()) game.move(n.move.lan);
    current = node;
    const advanced = current !== previous && (previous === root || path.includes(previous));
    if (advanced && current.move) {
      if (current.resigned) playResignation(); else playMove(current.move);
    }
    selected = null;
    render();
  }
  function play(from, to, choice) {
    const move = game.move({from,to,promotion:choice});
    current = appendMove(current,move);
    playMove(move);
    selected = null;
    render();
  }
  function tryMove(from,to) {
    const choices = game.moves({square:from,verbose:true}).filter(m => m.to === to);
    if (!choices.length) return false;
    if (choices[0].promotion) {
      promotion = {from,to};
      $('analysis-promotion').showModal();
    } else play(from,to);
    return true;
  }
  board.onclick = event => {
    const name = event.target.closest('[data-field]')?.dataset.field;
    if (!name || ignoreClick) return;
    if (selected && tryMove(selected,name)) return;
    selected = selected !== name && game.get(name)?.color === game.turn() ? name : null;
    renderBoard();
    board.querySelector('[data-field="' + name + '"]').focus({preventScroll:true});
  };
  board.onpointerdown = e => {
    const square = e.target.closest('.movable');
    if (e.isPrimary && e.button === 0 && square) drag = {id:e.pointerId, from:square.dataset.field, x:e.clientX,y:e.clientY};
  };
  board.onpointermove = e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.piece) {
      if (Math.hypot(e.clientX-drag.x,e.clientY-drag.y) < 5) return;
      board.setPointerCapture(e.pointerId);
      selected = drag.from;
      renderBoard();
      const src = board.querySelector('[data-field="' + drag.from + '"]');
      src.classList.add('piece-in-flight');
      drag.piece = floatPiece(game.get(drag.from), src.offsetWidth * .89);
    }
    placeFloating(drag.piece, {x:e.clientX,y:e.clientY});
  };
  function finishDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const {piece,from,id} = drag;
    drag = null;
    if (board.hasPointerCapture(id)) board.releasePointerCapture(id);
    if (!piece) return;
    piece.remove();
    selected = null;
    ignoreClick = true;
    setTimeout(() => { ignoreClick = false; },0);
    const to = e?.type === 'pointerup' && document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-field]')?.dataset.field;
    if (!to || !tryMove(from,to) || promotion) renderBoard();
  }
  board.onpointerup = board.onpointercancel = board.onlostpointercapture = finishDrag;
  board.onpointerleave = e => { if (!drag?.piece) finishDrag(e); };
  $('analysis-promotion').onclick = e => {
    if (e.target.dataset.promote && promotion) {
      play(promotion.from,promotion.to,e.target.dataset.promote);
      $('analysis-promotion').close();
    }
  };
  $('analysis-promotion').onclose = () => { promotion = null; };
  $('cancel-promotion').onclick = () => $('analysis-promotion').close();
  $('analysis-first').onclick = () => visit(root);
  $('analysis-prev').onclick = () => { if (current.parent) visit(current.parent); };
  $('analysis-next').onclick = () => { if (current.replies.length) visit(current.replies[current.preferred]); };
  $('analysis-last').onclick = () => {
    let end = current;
    while (end.replies.length) end = end.replies[end.preferred];
    visit(end);
  };
  $('analysis-branch').onchange = e => {
    current.preferred = Number(e.target.value);
    visit(current.replies[current.preferred]);
  };
  $('analysis-flip').onclick = () => { flipped = !flipped; renderBoard(); };
  $('analysis-new').onclick = () => {
    root = position(new Chess().fen());
    $('analysis-message').textContent = '';
    visit(root);
  };
  $('analysis-import').onsubmit = e => {
    e.preventDefault();
    try {
      const pgn = $('analysis-pgn').value.trim();
      if (!pgn) throw new Error();
      const imported = new Chess();
      imported.loadPgn(pgn);
      const moves = imported.history({verbose:true});
      const start = position(moves[0]?.before || imported.fen());
      let end = start;
      for (const move of moves) end = appendMove(end,move);
      const headers = imported.getHeaders();
      end.resigned = /resign|abandon/i.test(headers.Termination || '');
      root = start;
      visit(root);
      $('analysis-message').textContent = 'Game loaded. Step through the moves to analyze each position.';
    } catch {
      $('analysis-message').textContent = 'Could not load this PGN. Check the notation and try again.';
    }
  };
  for (const button of document.querySelectorAll('[data-lines]')) button.onclick = () => {
    lineCount = Number(button.dataset.lines);
    try { localStorage.setItem('analysis-lines', String(lineCount)); } catch {}
    render();
  };
  return {activate(value) {
    active = value;
    if (active) render();
    else { finishDrag(); engine.dispose(); }
  }};
}
