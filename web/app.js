import {setupRoom, moveCue} from '/assets/room.js';
import {unlockAudio, playCue, stopCoach} from '/assets/audio.js';
import { setupAnalysis } from '/analysis.js?v=room2';
import { Chess } from '/assets/chess.js';

const $ = (id) => document.getElementById(id);
const files = 'abcdefgh';
const names = {p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king'};
const drawing = {
  speaker:'<path d="M4 9v6h4l5 4V5L8 9zM16 9a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12"/>',
  menu:'<path d="M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z"/>',
  stats:'<path d="M4 4v16h16M7 14l4-4 3 2 5-6m-4 0h4v4"/>',
  board:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/><path d="M4 4h7v7H4zm9 9h7v7h-7z" fill="currentColor" stroke="none"/>',
  puzzle:'<path d="M9 3H5a2 2 0 0 0-2 2v4a3 3 0 0 1 0 6v4a2 2 0 0 0 2 2h4a3 3 0 0 1 6 0h4a2 2 0 0 0 2-2v-4a3 3 0 0 1 0-6V5a2 2 0 0 0-2-2h-4a3 3 0 0 1-6 0Z"/>',
  gear:'<path d="m9 3-.7 2.7-2 .9-2.5-.8-1.6 2.8 2 1.9v2.9l-2 1.8 1.6 2.8 2.5-.8 2 .9.7 2.9h4l.7-2.9 2-.9 2.5.8 1.6-2.8-2-1.8v-2.9l2-1.9-1.6-2.8-2.5.8-2-.9L13 3z"/><circle cx="11" cy="12" r="3"/>',
  retry:'<path d="M4 11a8 8 0 1 1 2 7M4 5v6h6"/>',
  clock:'<circle cx="12" cy="13" r="8"/><path d="M9 2h6m-3 7v4l3 2"/>',
  expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  bulb:'<path d="M9 18h6m-5 3h4M8 15c0-2-3-3-3-7a7 7 0 0 1 14 0c0 4-3 5-3 7Z"/>',
  chart:'<path d="M4 4v16h17M8 16v-4m5 4V7m5 9v-6"/>',
  user:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  flag:'<path d="M5 21V4c4-3 9 3 14 0v9c-5 3-10-3-14 0"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  flip:'<path d="M3 8h15l-4-4m7 12H6l4 4"/>',
  pointer:'<path d="m5 3 13 10-6 1-3 6z"/>',
  external:'<path d="M13 4h7v7m0-7L10 14M9 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-4"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  sliders:'<path d="M4 7h7m4 0h5M4 17h3m4 0h9"/><circle cx="13" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
  book:'<path d="M12 6C8 3 5 4 2 4v14c4 0 7 0 10 3 3-3 6-3 10-3V4c-3 0-6-1-10 2v15"/>',
  trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4m8-4h3a3 3 0 0 1-3 4m-4 3v4m-4 3h8"/>',
  flame:'<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 2 1 3 3 3 5 1-1 1-3 0-9Z"/>'
};
const lab = window.ChessLab;
for (const node of document.querySelectorAll('[data-icon]')) {
  node.outerHTML = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">' + drawing[node.dataset.icon] + '</svg>';
}
const state = {
  meta:null, user:null, puzzle:null, position:null, orientation:'w', selected:null, focusSquare:null,
  lastSquares:[], moves:[], solution:[], status:'loading', run:null, busy:false,
  filters:{band:'',theme:'',untried:false}, mode:'rated', hintSquare:null, usedHint:false,
  started:0, elapsed:0, player:null, registration:false, progressRequest:0,
  statisticsRequest:0, statistics:null, view:null, homeRequest:0
};
function duration(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0');
}
function updateTimer() {
  if (state.started && state.status === 'playing') state.elapsed = Math.floor((performance.now()-state.started)/1000);
  const clock = $('puzzle-timer');
  const text = duration(state.elapsed);
  if (clock.textContent !== text) clock.textContent = text;
}
window.setInterval(updateTimer,250);
function showPlayer(player) {
  state.player = player;
  $('player-card').hidden = !player;
  $('guest-rating').hidden = !!state.user;
  if (!player) return;
  $('player-rating').textContent = player.rating.toLocaleString();
  $('player-level').textContent = player.level;
  $('player-points').textContent = player.points.toLocaleString() + ' XP';
  $('level-progress').value = player.level_points;
  $('level-progress').max = player.next_level;
  $('level-caption').textContent = 'Level ' + player.level + ' · ' + player.level_points + '/' + player.next_level + ' XP';
}
async function loadPlayer() {
  const user = state.user;
  if (!user) { showPlayer(null); return; }
  try {
    const player = await api('player');
    if (state.user === user) showPlayer(player);
  } catch {
    if (state.user === user) showPlayer(null);
  }
}
const defaults = {boardTheme:'grove', pieceStyle:'classic', coordinates:true, legalMoves:true,
  lastMove:true, autoSolution:false, sound:false, narration:false};
const settingsDialog = $('settings-dialog');
const controls = [...settingsDialog.querySelectorAll('[name]')];
let settings = {...defaults};

try {
  const stored = JSON.parse(localStorage.getItem('cau-chess-settings')) || {};
  // Board colours and piece sets are shared with the opening explorer.
  const shared = JSON.parse(localStorage.getItem('chesslab-board')) || {};
  if (shared.boardTheme) stored.boardTheme = shared.boardTheme;
  if (shared.pieceStyle) stored.pieceStyle = shared.pieceStyle;
  for (const control of controls) {
    const value = stored[control.name];
    if (control.type === 'checkbox' ? typeof value === 'boolean' : [...control.options].some(option => option.value === value)) {
      settings[control.name] = value;
    }
  }
} catch { /* Use defaults when storage is unavailable. */ }

// An original geometric piece set. Every piece shares the same base and scale.
const studioPieces = {
  p:'<circle cx="24" cy="15" r="6"/><path d="M21 21h6l4 14H17Z"/>',
  n:'<path d="m15 34 3-10-5 2-4-5L22 9l2-4 7 5 6 9-2 15Z"/><circle class="piece-detail" cx="23" cy="15" r="1.5"/>',
  b:'<path d="M24 6c7 7 11 11 11 17 0 5-5 7-8 8l3 4H18l3-4c-3-1-8-3-8-8 0-6 4-10 11-17Z"/><path class="piece-detail" d="m28 12-7 10"/>',
  r:'<path d="M12 10h6v6h3v-6h6v6h3v-6h6v12l-5 4 1 9H16l1-9-5-4Z"/>',
  q:'<path d="m10 16 8 6 6-10 6 10 8-6-6 19H16Z"/><circle cx="9" cy="13" r="3"/><circle cx="24" cy="8" r="3"/><circle cx="39" cy="13" r="3"/>',
  k:'<path class="piece-detail" d="M24 5v14m-6-9h12"/><path d="M24 22c2-8 14-7 14 1 0 4-5 7-7 12H17c-2-5-7-8-7-12 0-8 12-9 14-1Z"/>'
};
function pieceGraphic(color, type) {
  if (settings.pieceStyle === 'studio') {
    const node = element('span',undefined,'studio-piece ' + (color === 'w' ? 'white-piece' : 'black-piece'));
    node.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true">' + studioPieces[type] +
      '<path d="M15 34h18l4 7H11Z"/></svg>';
    return node;
  }
  const image = element('img');
  const code = color + type.toUpperCase();
  image.src = settings.pieceStyle === 'classic' ? '/assets/' + code + '.png' : '/assets/pieces/' + settings.pieceStyle + '/' + code + '.svg';
  image.alt = '';
  image.draggable = false;
  return image;
}
function refreshSettings() {
  document.body.dataset.boardTheme = settings.boardTheme;
  document.body.classList.toggle('no-coordinates',!settings.coordinates);
  for (const control of controls) {
    if (control.type === 'checkbox') control.checked = settings[control.name];
    else control.value = settings[control.name];
  }
  const preview = ['br','bn','bk','bq','bp','bp','bp','bp','','','','','wr','wn','wk','wq'];
  $('settings-preview').replaceChildren(...preview.map((piece,index) => {
    const dark = (index + Math.floor(index / 4)) % 2;
    const cell = element('div',undefined,'square ' + (dark ? 'dark' : 'light'));
    if (piece) cell.append(pieceGraphic(...piece));
    return cell;
  }));
  drawBoard();
  drawHeroBoard();
}
function saveSettings() {
  try {
    localStorage.setItem('cau-chess-settings',JSON.stringify(settings));
    localStorage.setItem('chesslab-board',JSON.stringify({boardTheme:settings.boardTheme,pieceStyle:settings.pieceStyle}));
  }
  catch { /* Settings still apply until the page is closed. */ }
  refreshSettings();
}
function playMove(move) {
  if (settings.sound) playCue(moveCue(move));
}
for (const button of document.querySelectorAll('[data-settings]')) {
  button.addEventListener('click',() => {
    const section = button.dataset.settings || 'board-settings';
    settingsDialog.querySelector('[data-settings-panel="' + section + '"]').click();
    settingsDialog.showModal();
  });
}
for (const button of document.querySelectorAll('[data-settings-panel]')) {
  button.addEventListener('click',() => {
    for (const tab of document.querySelectorAll('[data-settings-panel]')) {
      tab.setAttribute('aria-pressed',String(tab === button));
      $(tab.dataset.settingsPanel).hidden = tab !== button;
    }
  });
}
for (const control of controls) {
  control.addEventListener('change',() => {
    settings[control.name] = control.type === 'checkbox' ? control.checked : control.value;
    if (control.name === 'sound' && control.checked) unlockAudio();
    if (control.name === 'narration' && !control.checked) stopCoach();
    saveSettings();
  });
}
$('reset-settings').addEventListener('click',() => { settings = {...defaults}; saveSettings(); });

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function formatTheme(value) {
  const words = String(value).replace(/([a-z])([A-Z0-9])/g,'$1 $2').replace(/_/g,' ');
  return words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();
}
function percent(solved, total) {
  return Number(total) ? Math.round(100 * Number(solved) / Number(total)) + '%' : '–';
}
function showText(id, text) {
  $(id).textContent = text;
  $(id).hidden = !text;
}
async function api(path, body) {
  const options = {credentials:'same-origin', cache:'no-store', headers:{Accept:'application/json'}};
  if (body !== undefined) {
    options.method = 'POST';
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  let response;
  try { response = await fetch('/api/' + path, options); }
  catch { throw new Error('Connection interrupted. Please try again.'); }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Unable to complete this request. Please try again.');
  return data;
}
function setBusy(value) {
  if (value) stopDrag();
  state.busy = value;
  $('board').setAttribute('aria-busy',String(value));
  $('next-puzzle').disabled = value;
  $('retry-puzzle').disabled = value;
  $('hint-button').disabled = value || state.status !== 'playing' || !!state.hintSquare;
  $('rated-mode').disabled = value;
  $('flip-board').disabled = value;
  $('focus-mode').disabled = value;
  for (const button of document.querySelectorAll('[data-settings]')) button.disabled = value;
  $('apply-filters').disabled = value;
}
function showUser(user) {
  state.user = user;
  showPlayer(null);
  $('untried-label').hidden = !user;
  $('settings-guest').hidden = !!user;
  $('account-settings-forms').hidden = !user;
  $('profile-username').value = user?.username || '';
  $('password-settings').reset();
  showText('profile-message','');
  showText('password-message','');
  if (!user) {
    $('untried-filter').checked = false;
    state.filters.untried = false;
  }
}
function coordinates() {
  const across = [...files];
  const down = [8,7,6,5,4,3,2,1];
  if (state.orientation === 'b') { across.reverse(); down.reverse(); }
  return {across,down};
}
function drawBoard() {
  const {across,down} = coordinates();
  $('files').replaceChildren(...across.map(f => element('span',f)));
  $('ranks').replaceChildren(...down.map(r => element('span',r)));
  const legal = settings.legalMoves && state.selected && state.position ? state.position.moves({square:state.selected,verbose:true}) : [];
  const targets = new Set(legal.map(m => m.to));
  const squares = [];
  const defaultSquare = state.focusSquare || (state.orientation === 'w' ? 'e2' : 'e7');
  for (const rank of down) for (const file of across) {
    const square = file + rank;
    const piece = state.position?.get(square);
    const button = element('button');
    button.type = 'button';
    button.dataset.square = square;
    button.tabIndex = square === defaultSquare ? 0 : -1;
    button.className = 'square ' + ((files.indexOf(file) + rank) % 2 ? 'dark' : 'light');
    button.classList.toggle('last-move',settings.lastMove && state.lastSquares.includes(square));
    button.classList.toggle('selected',state.selected === square);
    button.classList.toggle('hint-square',state.hintSquare === square);
    button.classList.toggle('target',targets.has(square));
    button.classList.toggle('occupied',Boolean(piece));
    button.setAttribute('aria-pressed',String(state.selected === square));
    let label = square;
    if (piece) {
      button.append(pieceGraphic(piece.color,piece.type));
      label += ', ' + (piece.color === 'w' ? 'white ' : 'black ') + names[piece.type];
      button.classList.toggle('movable',piece.color === state.position.turn() && state.status === 'playing');
    } else label += ', empty';
    if (targets.has(square)) label += ', possible move';
    if (state.hintSquare === square) label += ', hinted piece';
    button.setAttribute('aria-label',label);
    squares.push(button);
  }
  $('board').replaceChildren(...squares);
}
function focusBoardSquare(square) {
  const board = $('board');
  for (const node of board.querySelectorAll('[tabindex="0"]')) node.tabIndex = -1;
  const target = board.querySelector('[data-square="' + square + '"]');
  if (target) { target.tabIndex = 0; target.focus({preventScroll:true}); }
}
function selectSquare(square, restoreFocus = true) {
  state.selected = square;
  drawBoard();
  if (restoreFocus && state.focusSquare) focusBoardSquare(state.focusSquare);
}
function themeChips(themes, expanded = false) {
  const box = $('theme-list');
  const labels = (expanded ? themes : themes.slice(0,3)).map(theme => element('span',formatTheme(theme),'theme-tag'));
  if (!labels.length) labels.push(element('span','Unclassified','theme-tag'));
  if (themes.length > 3 && !expanded) {
    const more = element('button','+' + (themes.length-3),'extra-themes');
    more.type = 'button';
    more.setAttribute('aria-label','Show all puzzle themes');
    more.addEventListener('click',() => themeChips(themes,true));
    labels.push(more);
  }
  box.replaceChildren(...labels);
}
function drawLine(id, moves) {
  $(id).replaceChildren(...moves.map(move => element('span',move)));
}
function presentPuzzle(puzzle) {
  state.position = new Chess(puzzle.fen);
  state.puzzle = puzzle;
  $('launch-label').textContent = 'Resume solving';
  state.orientation = state.position.turn();
  state.run = puzzle.run;
  state.status = 'playing';
  state.focusSquare = null;
  state.selected = null;
  state.lastSquares = [];
  state.moves = [];
  state.solution = [];
  state.hintSquare = null;
  state.usedHint = puzzle.hinted;
  state.started = performance.now();
  state.elapsed = 0;
  updateTimer();
  $('hint-button').hidden = false;
  $('puzzle-facts').hidden = true;
  $('practice-view').dataset.result = 'playing';
  $('retry-puzzle').hidden = true;
  $('reveal-solution').hidden = true;
  $('next-puzzle').querySelector('span').textContent = 'Skip puzzle';
  $('puzzle-rating').textContent = Number(puzzle.rating).toLocaleString();
  themeChips(puzzle.themes || []);
  $('puzzle-title').textContent = (state.orientation === 'w' ? 'White' : 'Black') + ' to move';
  $('mobile-board-label').textContent = $('puzzle-title').textContent;
  $('turn-stone').className = 'turn-stone' + (state.orientation === 'b' ? ' black' : '');
  room.say('start');
  $('status').textContent = '';
  if (state.user && !puzzle.rated) $('status').append(' Unrated practice.');
  else if (puzzle.rated && puzzle.hinted) $('status').append(' A hint was used for this puzzle.');
  $('move-section').hidden = true;
  $('solution-section').hidden = true;
  const source = $('game-link');
  source.hidden = true;
  if (puzzle.game_url) {
    try {
      const url = new URL(puzzle.game_url);
      if (url.protocol === 'https:' && (url.hostname === 'lichess.org' || url.hostname === 'www.lichess.org')) {
        source.href = url.href;
        source.hidden = false;
      }
    } catch { /* Source links are optional for imported puzzles. */ }
  }
  drawBoard();
}
async function loadPuzzle({id,filters=state.filters,mode=state.mode,exclude=true,fromFilter=false} = {}) {
  if (state.busy) return;
  setBusy(true);
  showText('filter-message','');
  try {
    const params = new URLSearchParams();
    params.set('mode',mode);
    if (id) params.set('id',id);
    else {
      if (filters.band) params.set('band',filters.band);
      if (filters.theme) params.set('theme',filters.theme);
      if (filters.untried && state.user) params.set('untried','1');
      if (exclude && state.puzzle) params.set('exclude',state.puzzle.id);
    }
    const puzzle = await api('puzzles?' + params);
    presentPuzzle(puzzle);
    state.filters = filters;
    state.mode = mode;
    $('rated-mode').setAttribute('aria-pressed',String(mode === 'rated'));
    $('custom-mode').setAttribute('aria-pressed',String(mode === 'practice'));
    if (fromFilter) $('filter-dialog').close();
  } catch (error) {
    if (fromFilter) showText('filter-message',error.message);
    else if (state.puzzle) $('status').textContent = error.message;
    else {
      state.status = 'error';
      $('mobile-board-label').textContent = 'Position unavailable';
      $('puzzle-title').textContent = 'Unable to load';
      $('status').textContent = error.message;
    }
  } finally { setBusy(false); }
}
function solutionNotation(line) {
  if (!Array.isArray(line) || !line.length) return [];
  const replay = new Chess(state.puzzle.fen);
  try {
    return line.map(move => {
      if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move)) return String(move);
      return replay.move({from:move.slice(0,2),to:move.slice(2,4),promotion:move[4]}).san;
    });
  } catch { return line.map(String); }
}
const boardElement = $('board');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let drag = null;
let suppressClick = false;

function boardSquare(square) {
  return boardElement.querySelector('[data-square="' + square + '"]');
}
function center(rect) {
  return {x:rect.left + rect.width/2, y:rect.top + rect.height/2};
}
function floatPiece(piece, size) {
  const floating = element('div',undefined,'floating-piece');
  floating.setAttribute('aria-hidden','true');
  floating.style.width = size + 'px';
  floating.append(pieceGraphic(piece.color,piece.type));
  document.body.append(floating);
  return floating;
}
function floatingTransform({x,y}) {
  return 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)';
}
function placeFloating(floating, point) {
  floating.style.transform = floatingTransform(point);
}
function stopDrag() {
  if (!drag) return;
  const finished = drag;
  drag = null;
  finished.floating?.remove();
  boardSquare(finished.origin)?.classList.remove('piece-in-flight');
  finished.target?.classList.remove('drop-target');
  if (boardElement.hasPointerCapture(finished.id)) boardElement.releasePointerCapture(finished.id);
}
function squareAt(point) {
  const square = document.elementFromPoint(point.x,point.y)?.closest('[data-square]');
  return boardElement.contains(square) ? square : null;
}
function preventDragClick() {
  suppressClick = true;
  // Pointer capture may deliver a synthetic click to the board after pointerup.
  window.setTimeout(() => { suppressClick = false; },0);
}
function startDrag(event) {
  if (!event.isPrimary || event.button !== 0 || state.busy || state.status !== 'playing') return;
  const square = event.target.closest('.square.movable');
  if (!square) return;
  const point = {x:event.clientX,y:event.clientY};
  drag = {id:event.pointerId,origin:square.dataset.square,start:point,
    size:square.getBoundingClientRect().width * .89};
}
function moveDrag(event) {
  if (drag?.id !== event.pointerId) return;
  const point = {x:event.clientX,y:event.clientY};
  if (!drag.floating) {
    const distance = Math.hypot(point.x-drag.start.x,point.y-drag.start.y);
    if (distance < (event.pointerType === 'touch' ? 7 : 4)) return;
    boardElement.setPointerCapture(drag.id);
    state.focusSquare = drag.origin;
    selectSquare(drag.origin,false);
    boardSquare(drag.origin).classList.add('piece-in-flight');
    drag.floating = floatPiece(state.position.get(drag.origin),drag.size);
  }
  event.preventDefault();
  placeFloating(drag.floating,point);
  const square = squareAt(point);
  if (drag.target !== square) {
    drag.target?.classList.remove('drop-target');
    square?.classList.add('drop-target');
    drag.target = square;
  }
}
function finishDrag(event, cancelled = false) {
  if (drag?.id !== event.pointerId) return;
  const {origin,floating} = drag;
  const point = {x:event.clientX,y:event.clientY};
  const target = !cancelled && floating ? squareAt(point)?.dataset.square : null;
  stopDrag();
  if (!floating) return;
  preventDragClick();
  const choices = target ? state.position.moves({square:origin,verbose:true}).filter(move => move.to === target) : [];
  if (!choices.length) {
    selectSquare(null,false);
    return;
  }
  state.focusSquare = target;
  chooseMove(choices,point);
}
function slidePiece({piece,from,to,start}, duration) {
  const square = boardSquare(to);
  const rect = square.getBoundingClientRect();
  const end = center(rect);
  const begin = start ?? from;
  if (Math.hypot(end.x-begin.x,end.y-begin.y)<2) return Promise.resolve();
  const flying = floatPiece(piece,rect.width * .89);
  square.classList.add('piece-in-flight');
  return flying.animate([
    {transform:floatingTransform(begin)},{transform:floatingTransform(end)}
  ],{duration,easing:'cubic-bezier(.2,.75,.25,1)',fill:'both'}).finished.catch(() => {}).finally(() => {
    flying.remove();
    square.classList.remove('piece-in-flight');
  });
}
function moveBoard(move, dropPoint, duration) {
  const movers = [{
    piece:state.position.get(move.from), from:center(boardSquare(move.from).getBoundingClientRect()),
    to:move.to, start:dropPoint
  }];
  if (move.isKingsideCastle() || move.isQueensideCastle()) {
    const kingSide = move.isKingsideCastle(), rank = move.from[1];
    const rookFrom = (kingSide ? 'h' : 'a') + rank;
    movers.push({piece:state.position.get(rookFrom),from:center(boardSquare(rookFrom).getBoundingClientRect()),
      to:(kingSide ? 'f' : 'd') + rank});
  }
  state.position.move({from:move.from,to:move.to,promotion:move.promotion});
  state.selected = null;
  state.hintSquare = null;
  state.lastSquares = [move.from,move.to];
  drawBoard();
  if (reducedMotion.matches || !Element.prototype.animate) return Promise.resolve();
  return Promise.all(movers.map(mover => slidePiece(mover,duration)));
}
async function submitMove(move, dropPoint) {
  if (state.busy || state.status !== 'playing') return;
  if (settings.sound) unlockAudio();
  setBusy(true);
  const uci = move.from + move.to + (move.promotion || '');
  const previous = {fen:state.position.fen(), lastSquares:state.lastSquares,
    selected:state.selected, hintSquare:state.hintSquare};
  try {
    const result = api('move',{run:state.run,move:uci}).then(response => ({response}),error => ({error}));
    await moveBoard(move,dropPoint,dropPoint ? 75 : 135);
    const {response,error} = await result;
    if (error) throw error;
    playMove(move);
    if (response.reply) {
      const reply = state.position.moves({verbose:true}).find(candidate => candidate.lan === response.reply);
      if (reply) {
        if (!reducedMotion.matches) await new Promise(resolve => window.setTimeout(resolve,65));
        await moveBoard(reply,null,155);
        playMove(reply);
      }
    }
    state.position = new Chess(response.fen);
    state.selected = null;
    state.hintSquare = null;
    state.run = response.run || state.run;
    state.status = response.status === 'continue' ? 'playing' : response.status;
    $('practice-view').dataset.result = state.status;
    room.move(move,response.status);
    state.moves.push(response.san || move.san);
    if (response.reply) state.moves.push(response.reply_san || response.reply);
    const latest = response.reply || response.last_move || uci;
    state.lastSquares = [latest.slice(0,2),latest.slice(2,4)];
    drawLine('moves',state.moves);
    $('move-section').hidden = false;
    if (response.status === 'continue') {
      $('status').textContent = '';
      $('mobile-board-label').textContent = 'Correct · Your move';
    }
    else {
      const solved = response.status === 'solved';
      state.started = 0;
      state.elapsed = response.score?.seconds ?? state.elapsed;
      updateTimer();
      $('hint-button').hidden = true;
      $('puzzle-facts').hidden = false;
      $('retry-puzzle').hidden = solved;
      $('next-puzzle').querySelector('span').textContent = 'Next puzzle';
      $('puzzle-title').textContent = solved ? 'Puzzle solved' : 'Puzzle missed';
      $('mobile-board-label').textContent = $('puzzle-title').textContent;
      $('turn-stone').className = 'turn-stone ' + (solved ? 'solved' : 'failed');
      $('status').textContent = '';
      if (response.score) {
        const {delta, earned, rated, hinted, player} = response.score;
        const leveledUp = state.player && player.level > state.player.level;
        showPlayer(player);
        const change = delta > 0 ? '+' + delta : String(delta);
        $('status').textContent = rated
          ? change + ' rating · +' + earned + ' XP' + (hinted ? ' · Hint used' : '')
          : 'Practice result saved';
        if (leveledUp) $('status').append(' · Level ' + player.level + ' reached!');
      }
      else {
        $('status').append(' ');
        const signIn = element('button','Sign in to track future attempts.','inline-link');
        signIn.type = 'button';
        signIn.addEventListener('click',openAccount);
        $('status').append(signIn);
      }
      state.solution = solutionNotation(response.solution);
      if (!solved && state.solution.length) {
        if (settings.autoSolution) showSolution();
        else $('reveal-solution').hidden = false;
      }
    }
    drawBoard();
    if (document.activeElement === document.body && state.focusSquare) focusBoardSquare(state.focusSquare);
  } catch (error) {
    state.position = new Chess(previous.fen);
    state.lastSquares = previous.lastSquares;
    state.selected = previous.selected;
    state.hintSquare = previous.hintSquare;
    drawBoard();
    $('status').textContent = error.message;
  }
  finally { setBusy(false); }
}
function chooseMove(choices, dropPoint) {
  if (choices.length === 1) { void submitMove(choices[0],dropPoint); return; }
  const options = choices.map(move => {
    const button = element('button');
    button.type = 'button';
    button.append(pieceGraphic(state.position.turn(),move.promotion),element('span',formatTheme(names[move.promotion])));
    button.addEventListener('click',() => { $('promotion-dialog').close(); void submitMove(move); });
    return button;
  });
  $('promotion-options').replaceChildren(...options);
  $('promotion-dialog').showModal();
}
function activateSquare(square) {
  if (state.busy || state.status !== 'playing') return;
  state.focusSquare = square;
  if (state.selected === square) { selectSquare(null); return; }
  const piece = state.position.get(square);
  if (piece?.color === state.position.turn()) { selectSquare(square); return; }
  if (!state.selected) return;
  const choices = state.position.moves({square:state.selected,verbose:true}).filter(move => move.to === square);
  if (choices.length) chooseMove(choices);
  else { room.say('illegal',square); }
}
$('board').addEventListener('click',event => {
  if (suppressClick) return;
  const square = event.target.closest('[data-square]')?.dataset.square;
  if (square) activateSquare(square);
});
$('board').addEventListener('keydown',event => {
  const square = event.target.closest('[data-square]')?.dataset.square;
  if (!square) return;
  if (event.key === 'Escape') { selectSquare(null); return; }
  const shifts = {ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]};
  if (!shifts[event.key]) return;
  event.preventDefault();
  const {across,down} = coordinates();
  const [dx,dy] = shifts[event.key];
  const x = Math.max(0,Math.min(7,across.indexOf(square[0]) + dx));
  const y = Math.max(0,Math.min(7,down.indexOf(Number(square[1])) + dy));
  state.focusSquare = across[x] + down[y];
  focusBoardSquare(state.focusSquare);
});
boardElement.addEventListener('dragstart',event => event.preventDefault());
boardElement.addEventListener('pointerdown',startDrag);
window.addEventListener('pointermove',moveDrag,{passive:false});
window.addEventListener('pointerup',event => finishDrag(event));
window.addEventListener('pointercancel',event => finishDrag(event,true));
boardElement.addEventListener('lostpointercapture',event => { if (event.target === boardElement) finishDrag(event,true); });
window.addEventListener('blur',stopDrag);
$('flip-board').addEventListener('click',() => { stopDrag(); state.orientation = state.orientation === 'w' ? 'b' : 'w'; drawBoard(); });
$('next-puzzle').addEventListener('click',() => { if (state.meta) void loadPuzzle(); else void start(); });
$('retry-puzzle').addEventListener('click',() => { if (state.puzzle) void loadPuzzle({id:state.puzzle.id}); });
function showSolution() {
  drawLine('solution',state.solution);
  $('solution-section').hidden = false;
  $('reveal-solution').hidden = true;
}
$('reveal-solution').addEventListener('click',showSolution);
$('rated-mode').addEventListener('click',() => {
  if (state.mode !== 'rated') void loadPuzzle({mode:'rated',filters:{band:'',theme:'',untried:false}});
});
$('custom-mode').addEventListener('click',() => {
  showText('filter-message','');
  $('filter-dialog').showModal();
});
$('filter-form').addEventListener('submit',event => {
  event.preventDefault();
  const filters = {band:$('band-filter').value,theme:$('theme-filter').value,untried:$('untried-filter').checked};
  void loadPuzzle({filters,mode:'practice',exclude:false,fromFilter:true});
});
async function requestHint() {
  if (state.busy || state.status !== 'playing') return;
  setBusy(true);
  try {
    const {square} = await api('hint',{run:state.run});
    state.hintSquare = square;
    state.usedHint = true;
    room.say('hint',square);
    $('status').textContent = '';
    drawBoard();
  } catch (error) { $('status').textContent = error.message; }
  finally { setBusy(false); }
}
$('hint-button').addEventListener('click',() => {
  if (state.puzzle?.rated && !state.usedHint) $('hint-dialog').showModal();
  else void requestHint();
});
$('confirm-hint').addEventListener('click',() => {
  $('hint-dialog').close();
  void requestHint();
});

function setFocusMode(enabled) {
  document.body.classList.toggle('board-focus',enabled);
  $('focus-mode').setAttribute('aria-pressed',String(enabled));
  $('focus-mode').querySelector('span').textContent = enabled ? 'Exit full board' : 'Full board';
}
async function leaveFocusMode() {
  setFocusMode(false);
  if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
}
$('focus-mode').addEventListener('click',async () => {
  if (document.body.classList.contains('board-focus')) { await leaveFocusMode(); return; }
  setFocusMode(true);
  if (document.documentElement.requestFullscreen) {
    try { await document.documentElement.requestFullscreen(); } catch { /* The page layout also supports focus mode. */ }
  }
});
document.addEventListener('fullscreenchange',() => { if (!document.fullscreenElement) setFocusMode(false); });
document.addEventListener('keydown',event => {
  if (event.key === 'Escape' && !document.querySelector('dialog[open]') && document.body.classList.contains('board-focus')) {
    void leaveFocusMode();
  }
});

function openAccount() { lab.openAccount(); }
async function afterAuth(user, reason) {
  showUser(user);
  // Guest opening progress from this browser joins the account on sign-in.
  if (user && (reason === 'login' || reason === 'register')) await mergeGuestOpenings();
  // The server binds each run to the identity that opened the puzzle.
  if (state.puzzle) await loadPuzzle({id:state.puzzle.id,exclude:false});
  await loadPlayer();
  if (state.view === 'home') await renderHome();
  if (state.view === 'progress') await showProgress();
  if (state.view === 'statistics') await showStatistics();
}
window.addEventListener('chesslab:user',event => {
  if (!state.meta) return;
  const {user, reason} = event.detail;
  if (reason === 'rename') { state.user = user; return; }
  if (reason === 'load' && (state.user?.username || null) === (user?.username || null)) return;
  void afterAuth(user, reason);
});
$('guest-rating').addEventListener('click',openAccount);
$('settings-sign-in').addEventListener('click',openAccount);
for (const button of document.querySelectorAll('[data-close]')) button.addEventListener('click',() => $(button.dataset.close).close());
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click',event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
}
for (const [formId, endpoint, messageId, success] of [
  ['profile-settings','profile','profile-message','Username updated.'],
  ['password-settings','password','password-message','Password updated. Your other sessions were signed out.']
]) {
  const form = $(formId);
  form.addEventListener('submit',async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const message = $(messageId);
    const data = Object.fromEntries(new FormData(form));
    button.disabled = true;
    message.classList.remove('form-error');
    showText(messageId,'');
    try {
      const account = await api('account/' + endpoint,data);
      if (endpoint === 'profile') {
        state.user = {username:account.username};
        $('profile-username').value = account.username;
        lab.setUser(state.user,'rename');
      } else form.reset();
      showText(messageId,success);
    } catch (error) {
      message.classList.add('form-error');
      showText(messageId,error.message);
    } finally { button.disabled = false; }
  });
}
function emptyPanel(title,text,actionLabel,onClick) {
  const panel = element('div',undefined,'progress-empty panel');
  panel.append(element('h2',title),element('p',text));
  if (actionLabel) {
    const button = element('button',actionLabel,'primary');
    button.type = 'button';
    button.addEventListener('click',onClick);
    panel.append(button);
  }
  return panel;
}
function reportTable(title,headings,rows) {
  const section = element('section',undefined,'progress-panel panel');
  section.append(element('h2',title));
  if (!rows.length) { section.append(element('p','Your completed attempts will appear here.','muted')); return section; }
  const scroller = element('div',undefined,'table-scroll');
  const table = element('table');
  table.setAttribute('aria-label',title);
  const header = table.createTHead().insertRow();
  for (const name of headings) { const th = element('th',name); th.scope = 'col'; header.append(th); }
  const body = table.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const value of row) { const cell = tr.insertCell(); if (value instanceof Node) cell.append(value); else cell.textContent = String(value); }
  }
  scroller.append(table);
  section.append(scroller);
  return section;
}
function replayLink(id) {
  const button = element('button','#' + id,'table-link');
  button.type = 'button';
  button.title = 'Practice this puzzle again';
  button.addEventListener('click',async () => {
    location.hash = 'practice';
    await loadPuzzle({id});
    $('practice-title').scrollIntoView({block:'start'});
  });
  return button;
}
function dateLabel(raw) {
  let date = String(raw || '');
  if (/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?:\.\d+)?$/.test(date)) date = date.replace(' ','T') + 'Z';
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat(document.documentElement.lang,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(parsed);
}
// Opening-trainer progress: the account copy for players, this browser's copy for guests.
const guestOpeningsKey = 'oe-progress-v1';
function guestOpenings() {
  try {
    const data = JSON.parse(localStorage.getItem(guestOpeningsKey) || '{}');
    return {xp:Number(data.xp) || 0, completed:data.completed && typeof data.completed === 'object' ? data.completed : {},
      saved:Array.isArray(data.saved) ? data.saved : [], sessions:Number(data.sessions) || 0};
  } catch { return {xp:0, completed:{}, saved:[], sessions:0}; }
}
async function openingProgress() {
  if (!state.user) {
    const local = guestOpenings();
    const lessons = Object.entries(local.completed).map(([key,xp]) => {
      const split = key.lastIndexOf('|');
      return {line:key.slice(0,split), side:key.slice(split + 1), xp, completions:null, at:null};
    });
    return {...local, lessons, guest:true};
  }
  return api('openings/progress');
}
async function mergeGuestOpenings() {
  const local = guestOpenings();
  if (!Object.keys(local.completed).length && !local.saved.length) return;
  try {
    await api('openings/merge',{completed:local.completed,saved:local.saved});
    localStorage.setItem(guestOpeningsKey,JSON.stringify({xp:0,saved:[],completed:{},sessions:0}));
  } catch { /* Guest progress stays in this browser and can be merged at the next sign-in. */ }
}
function openingName(line) { return String(line).split('|')[0]; }
function openingMoves(line) { return String(line).split('|')[1]?.split(' ') || []; }
function openingLink(line, side, label, className = 'table-link') {
  const anchor = element('a',label,className);
  const params = new URLSearchParams({line});
  if (side) params.set('side',side);
  anchor.href = '/openings/?' + params;
  return anchor;
}
function sectionTitle(text, kicker) {
  const head = element('div',undefined,'section-head');
  if (kicker) head.append(element('p',kicker,'eyebrow'));
  head.append(element('h2',text));
  return head;
}
function summaryCards(stats) {
  const totals = element('div',undefined,'progress-summary');
  for (const [label,count,detail] of stats) {
    const card = element('div',undefined,'panel stat-card');
    card.append(element('span',label,'field-label'),element('strong',count));
    if (detail) card.append(element('small',detail));
    totals.append(card);
  }
  return totals;
}
function openingSection(openings) {
  const section = element('section',undefined,'progress-block');
  section.append(sectionTitle('Opening lessons','Openings'));
  const clean = openings.lessons.filter(row => row.xp === 20).length;
  section.append(summaryCards([
    ['Opening XP',openings.xp],['Lines and sides learned',openings.lessons.length],
    ['Clean runs',clean],['Saved openings',openings.saved.length]
  ]));
  if (openings.guest && (openings.lessons.length || openings.saved.length)) {
    section.append(element('p','This opening progress is kept in this browser. Sign in to add it to your account.','progress-note'));
  }
  const lessons = openings.lessons.map(row => [
    openingLink(row.line,row.side,openingName(row.line)),
    row.side === 'b' ? 'Black' : 'White',
    element('span',row.xp === 20 ? 'Clean' : 'Assisted','result-pill' + (row.xp === 20 ? '' : ' assisted')),
    row.xp, row.completions ?? '–', row.at ? dateLabel(row.at) : '–'
  ]);
  const table = reportTable('Completed lessons',['Opening','Side','Best run','XP','Runs','Last practised'],lessons);
  if (!lessons.length) {
    table.querySelector('.muted').textContent = 'Finish a guided lesson to earn 10 XP, or 20 XP for an unaided run.';
    table.append(openingLink('', '', 'Choose a lesson','primary inline-cta'));
    table.querySelector('.inline-cta').href = '/openings/?view=lessons';
  }
  const saved = openings.saved.map(line => [openingLink(line,'',openingName(line)),openingMoves(line).length + ' plies']);
  const pair = element('div',undefined,'report-pair');
  const savedTable = reportTable('Saved openings',['Opening','Length'],saved);
  if (!saved.length) savedTable.querySelector('.muted').textContent = 'Use the bookmark on the study card to save an opening.';
  pair.append(table,savedTable);
  pair.classList.add('wide-first');
  section.append(pair);
  return section;
}
async function showProgress() {
  const version = ++state.progressRequest;
  const target = $('progress-content');
  target.replaceChildren(element('p','Loading your results…','status-text'));
  try {
    const [data, openings] = await Promise.all([state.user ? api('progress') : null, openingProgress()]);
    if (state.progressRequest !== version) return;
    const blocks = [];
    if (!data) {
      blocks.push(emptyPanel('Your training journal','Sign in to save puzzle attempts and see your accuracy by rating band and tactical theme. Your opening lessons join the same account.','Sign in',openAccount));
    } else {
      const tactics = element('section',undefined,'progress-block');
      tactics.append(sectionTitle('Puzzle training','Tactics'));
      tactics.append(summaryCards([['Puzzle rating',data.player.rating.toLocaleString(),'Level ' + data.player.level],['Total XP',data.player.points],
        ['Attempts',data.summary.attempts],['Accuracy',percent(data.summary.solved,data.summary.attempts),data.summary.solved + ' solved out of ' + data.summary.attempts]]));
      const reports = element('div',undefined,'report-pair');
      const bands = data.bands.map(row => [row.band + '–' + (Number(row.band)+99),row.attempts,percent(row.solved,row.attempts)]);
      const themes = data.themes.map(row => [formatTheme(row.theme),row.attempts,percent(row.solved,row.attempts)]);
      reports.append(reportTable('By rating band',['Rating','Attempts','Accuracy'],bands),reportTable('By theme',['Theme','Attempts','Accuracy'],themes));
      const history = data.history.map(row => [
        replayLink(row.puzzle_id),row.rating,
        element('span',row.is_correct ? 'Solved' : 'Missed','result-pill' + (row.is_correct ? '' : ' missed')),
        row.submitted_move, row.elapsed_seconds == null ? '–' : duration(row.elapsed_seconds),
        row.rated ? (row.rating_delta > 0 ? '+' : '') + row.rating_delta : '–',row.points,
        dateLabel(row.attempted_at)
      ]);
      tactics.append(reports,reportTable('Recent attempts',['Puzzle','Difficulty','Result','Last move','Time','Rating change','XP','Played'],history));
      blocks.push(tactics);
    }
    blocks.push(openingSection(openings));
    target.replaceChildren(...blocks);
  } catch (error) {
    if (version === state.progressRequest) target.replaceChildren(emptyPanel('Unable to load results',error.message,'Try again',showProgress));
  }
}

// Home dashboard.
function drawHeroBoard() {
  const position = new Chess('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3');
  const cells = [];
  for (const [rowIndex,row] of position.board().entries()) for (const [columnIndex,piece] of row.entries()) {
    const cell = element('span',undefined,'square ' + ((rowIndex + columnIndex) % 2 ? 'dark' : 'light'));
    if (piece) cell.append(pieceGraphic(piece.color,piece.type));
    cells.push(cell);
  }
  $('hero-board').replaceChildren(...cells);
}
function homeCard({icon,label,value,detail,action}) {
  const card = element('article',undefined,'home-stat');
  const mark = element('span',undefined,'home-stat-icon');
  mark.innerHTML = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">' + drawing[icon] + '</svg>';
  const text = element('div');
  text.append(element('span',label,'field-label'),element('strong',value));
  if (detail) text.append(element('small',detail));
  card.append(mark,text);
  if (action) card.append(action);
  return card;
}
async function renderHome() {
  const version = ++state.homeRequest;
  const meta = state.meta;
  if (!meta) return;
  {
    $('fact-puzzles').textContent = Number(meta.total).toLocaleString();
    $('fact-themes').textContent = meta.themes.length;
    if (meta.openings) {
      $('fact-lines').textContent = Number(meta.openings.lines).toLocaleString();
      $('fact-lessons').textContent = meta.openings.lessons;
      $('fact-families').textContent = meta.openings.families;
    }
  }
  const target = $('home-summary');
  if (!state.user) {
    const local = guestOpenings();
    const prompt = element('div',undefined,'home-guest panel');
    const copy = element('div');
    copy.append(element('h2','Keep your progress in one place'),
      element('p',Object.keys(local.completed).length
        ? 'You have ' + local.xp + ' opening XP in this browser. Sign in to keep it with your puzzle rating.'
        : 'Sign in to save your puzzle rating, attempt history and opening lessons in one account.'));
    const actions = element('div',undefined,'home-guest-actions');
    const signIn = element('button','Sign in','primary');
    signIn.type = 'button';
    signIn.addEventListener('click',openAccount);
    actions.append(signIn);
    prompt.append(copy,actions);
    target.replaceChildren(prompt);
    return;
  }
  if (!target.childElementCount) target.replaceChildren(element('p','Loading your training summary…','status-text'));
  try {
    const data = await api('dashboard');
    if (version !== state.homeRequest) return;
    const {tactics, openings, weakest} = data;
    const welcome = element('div',undefined,'home-welcome');
    welcome.append(element('h2','Welcome back, ' + state.user.username),
      element('p',data.xp + ' training XP · ' + tactics.points + ' from puzzles · ' + openings.xp + ' from openings','muted'));
    let focus;
    if (weakest) {
      const button = element('button','Practise ' + formatTheme(weakest.theme),'text-button');
      button.type = 'button';
      button.addEventListener('click',() => {
        $('band-filter').value = '';
        $('theme-filter').value = weakest.theme;
        $('untried-filter').checked = false;
        void loadPuzzle({filters:{band:'',theme:weakest.theme,untried:false},mode:'practice',exclude:false});
        location.hash = 'practice';
      });
      focus = homeCard({icon:'target',label:'Focus theme',value:formatTheme(weakest.theme),
        detail:percent(weakest.solved,weakest.attempts) + ' accuracy in ' + weakest.attempts + ' attempts',action:button});
    } else {
      focus = homeCard({icon:'target',label:'Focus theme',value:'–',detail:'Complete three puzzles in a theme to get a suggestion'});
    }
    const cards = element('div',undefined,'home-stats');
    cards.append(
      homeCard({icon:'trophy',label:'Puzzle rating',value:Number(tactics.rating).toLocaleString(),
        detail:percent(tactics.solved,tactics.attempts) + ' accuracy · ' + tactics.attempts + ' attempts'}),
      homeCard({icon:'compass',label:'Opening lines learned',value:openings.lines,
        detail:openings.clean + ' clean runs · ' + openings.xp + ' XP'}),
      homeCard({icon:'flame',label:'This week',value:tactics.week,detail:'Puzzle attempts in the last 7 days'}),
      focus);
    target.replaceChildren(welcome,cards);
  } catch (error) {
    if (version === state.homeRequest) target.replaceChildren(element('p',error.message,'status-text'));
  }
}
function metricsCard(label,value,detail) {
  const card = element('article',undefined,'panel metric-card');
  card.append(element('h2',label),element('strong',value),element('p',detail));
  return card;
}
function chartDays(data) {
  const daysByDate = new Map(data.days.map(day => [day.day,day]));
  let rating = data.summary.rating - data.days.reduce((sum,day) => sum + day.delta,0);
  return Array.from({length:28},(_,index) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - 27 + index);
    const key = date.toISOString().slice(0,10);
    const day = daysByDate.get(key) || {day:key,attempts:0,solved:0,delta:0};
    rating += day.delta;
    return {...day,rating};
  });
}
function chartDate(day) {
  return new Intl.DateTimeFormat(document.documentElement.lang,{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(day.day));
}
function drawRating(canvas,days) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const ratings = days.map(day => day.rating);
  const low = Math.min(...ratings) - 5, high = Math.max(...ratings) + 5;
  const left=8, top=10, right=canvas.width-8, bottom=canvas.height-10;
  const tokens = getComputedStyle(document.documentElement);
  const token = (name, fallback) => tokens.getPropertyValue(name).trim() || fallback;
  for (let step=0; step<=4; step++) {
    const y=top + (bottom-top)*step/4;
    context.strokeStyle=token('--line','#394749');
    context.lineWidth=1;
    context.beginPath();
    context.moveTo(left,y);
    context.lineTo(right,y);
    context.stroke();
  }
  const points=ratings.map((rating,index)=>[
    left + (right-left)*index/(ratings.length-1), bottom - (bottom-top)*(rating-low)/(high-low)]);
  context.beginPath();
  for (const [index,[x,y]] of points.entries()) {
    if (index===0) context.moveTo(x,y);
    else context.lineTo(x,y);
  }
  context.strokeStyle=token('--accent','#a9d67a');
  context.lineWidth=3;
  context.lineJoin='round';
  context.stroke();
  const [x,y]=points.at(-1);
  context.beginPath();
  context.arc(x,y,5,0,Math.PI*2);
  context.fillStyle=token('--accent-strong','#c8e5a9');
  context.fill();
}
function renderStatistics(data) {
  const target = $('statistics-content');
  const stats = data.summary;
  const metrics = element('div',undefined,'metrics-grid');
  metrics.append(
    metricsCard('Solve accuracy',percent(stats.solved,stats.attempts),stats.solved + ' solved out of ' + stats.attempts),
    metricsCard('Unassisted rated solves',percent(stats.clean,stats.rated),stats.clean + ' clean solves out of ' + stats.rated + ' rated'),
    metricsCard('Clean solve streak',data.streak.current,'Best streak: ' + data.streak.best),
    metricsCard('Average solve time',stats.average_time == null ? '–' : duration(stats.average_time),
      stats.fastest_time == null ? 'Waiting for a timed solve' : 'Fastest: ' + duration(stats.fastest_time)),
    metricsCard('Puzzle variety',stats.unique_puzzles,'Distinct puzzles attempted'),
    metricsCard('Rated hint rate',percent(stats.hinted,stats.rated),stats.hinted + ' rated attempts with a hint')
  );
  const days = chartDays(data).slice(-Number($('stats-period').value));
  const charts = element('div',undefined,'statistics-charts');
  const attempted = days.reduce((sum,day) => sum+day.attempts,0);
  const activity = element('section',undefined,'panel chart-card');
  activity.append(element('h2','Daily activity'),element('p',attempted + ' completed attempts · UTC','chart-meta'));
  const bars = element('div',undefined,'activity-bars');
  const peak = Math.max(1,...days.map(day => day.attempts));
  bars.style.setProperty('--days',days.length);
  bars.setAttribute('aria-hidden','true');
  for (const day of days) {
    const slot = element('div',undefined,'activity-slot');
    const bar = element('div',undefined,'activity-bar');
    const solved = element('div',undefined,'activity-solved');
    bar.style.height = Math.max(2,100*day.attempts/peak) + '%';
    solved.style.height = (day.attempts ? 100*day.solved/day.attempts : 0) + '%';
    slot.title = chartDate(day) + ': ' + day.solved + ' solved of ' + day.attempts;
    bar.append(solved);
    slot.append(bar);
    bars.append(slot);
  }
  const makeDates = () => {
    const axis = element('div',undefined,'chart-axis');
    axis.append(element('span',chartDate(days[0])),element('span',chartDate(days.at(-1))));
    return axis;
  };
  const legend = element('p','Green shows solved attempts.','chart-meta');
  activity.append(bars,makeDates(),legend);

  const rating = element('section',undefined,'panel chart-card');
  const delta = days.reduce((sum,day) => sum+day.delta,0);
  const canvas = element('canvas',undefined,'rating-chart');
  canvas.width=680;
  canvas.height=176;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Daily ending puzzle rating. Current rating ' + stats.rating + '. Net change ' + delta + '.');
  rating.append(element('h2','Rating trend'),element('p',stats.rating.toLocaleString() + ' current rating · ' +
    (delta>0 ? '+' : '') + delta + ' in this period','chart-meta'),canvas,makeDates());
  drawRating(canvas,days);
  charts.append(activity,rating);

  const details = element('details',undefined,'panel statistical-details');
  details.append(element('summary','Daily numbers'),reportTable('Daily activity and rating',
    ['Date','Attempts','Solved','End rating'],days.slice().reverse().map(day=>[chartDate(day),day.attempts,day.solved,day.rating])));
  const comparison = reportTable('Theme performance',['Theme','Attempts','Accuracy'],
    [...data.themes].sort((a,b)=>b.solved/b.attempts-a.solved/a.attempts || b.attempts-a.attempts)
      .map(row=>[formatTheme(row.theme),row.attempts,percent(row.solved,row.attempts)]));
  if (!data.themes.length) comparison.querySelector('.muted').textContent = 'Complete three attempts in a theme to compare your accuracy.';
  target.replaceChildren(metrics,charts,details,comparison);
}
async function showStatistics() {
  const version = ++state.statisticsRequest;
  const target = $('statistics-content');
  state.statistics = null;
  $('stats-period-label').hidden = true;
  if (!state.user) {
    target.replaceChildren(emptyPanel('Your puzzle statistics','Sign in to see your solve rate, timing, streaks and rating trend.','Sign in',openAccount));
    return;
  }
  target.replaceChildren(element('p','Loading statistics…','status-text'));
  try {
    const data = await api('statistics');
    if (version !== state.statisticsRequest || state.view !== 'statistics') return;
    state.statistics = data;
    $('stats-period-label').hidden = false;
    renderStatistics(data);
  } catch (error) {
    if (version === state.statisticsRequest) target.replaceChildren(emptyPanel('Unable to load statistics',error.message,'Try again',showStatistics));
  }
}
$('stats-period').addEventListener('change',() => { if (state.statistics) renderStatistics(state.statistics); });
const room = setupRoom(() => settings);
const analysis = setupAnalysis({pieceGraphic, playMove, playResignation:() => { if (settings.sound) playCue('resign'); }, settings:() => settings, floatPiece, placeFloating});
const appPages = {analysis:'Analysis',home:'Home',practice:'Solve puzzles',progress:'My progress',statistics:'Statistics',settings:'Settings'};
function route() {
  const hash = location.hash.slice(1);
  const target = Object.hasOwn(appPages,hash) ? hash :
    !hash && new URLSearchParams(location.search).has('puzzle') ? 'practice' : 'home';
  const changed = state.view !== target;
  state.view = target;
  if (target !== 'practice' && document.body.classList.contains('board-focus')) void leaveFocusMode();
  for (const page of Object.keys(appPages)) $(page + '-view').hidden = page !== target;
  lab.setActive(target);
  document.title = target === 'home' ? 'Chess Lab | Tactics and opening training' : appPages[target] + ' | Chess Lab';
  if (changed) { stopCoach(); window.scrollTo(0,0); analysis.activate(target === 'analysis'); }
  if (target === 'home' && changed) void renderHome();
  if (target === 'progress') void showProgress();
  if (target === 'statistics') void showStatistics();
  if (target === 'practice' && state.meta && !state.puzzle && !state.busy) {
    const requested = new URLSearchParams(location.search).get('puzzle');
    void loadPuzzle({id:requested && /^[A-Za-z0-9]{1,10}$/.test(requested) ? requested : state.user ? undefined : state.meta.featured || undefined});
  }
}
window.addEventListener('hashchange',route);
window.addEventListener('localechange',() => {
  if (state.view === 'statistics' && state.statistics) renderStatistics(state.statistics);
  if (state.view === 'progress') void showProgress();
});
window.addEventListener('chesslab:theme',() => {
  if (state.view === 'statistics' && state.statistics) renderStatistics(state.statistics);
});
async function start() {
  setBusy(true);
  try {
    const meta = await api('meta');
    state.meta = meta;
    showUser(meta.user);
    lab.setUser(meta.user,'load');
    void loadPlayer();
    void renderHome();
    const bandOptions = meta.bands.map(b => new Option(b + '–' + (Number(b) + 99),String(b)));
    $('band-filter').replaceChildren(new Option('All ratings',''),...bandOptions);
    const themeOptions = [...meta.themes].sort((a,b) => formatTheme(a).localeCompare(formatTheme(b))).map(item => new Option(formatTheme(item),item));
    $('theme-filter').replaceChildren(new Option('All themes',''),...themeOptions);
  } catch (error) {
    $('puzzle-title').textContent = 'Unable to load';
    $('mobile-board-label').textContent = 'Library unavailable';
    $('status').textContent = error.message;
    return;
  } finally { setBusy(false); route(); }
}
refreshSettings();
route();
void start();
