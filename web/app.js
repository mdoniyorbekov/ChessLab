import { Chess } from '/assets/chess.js';

const $ = (id) => document.getElementById(id);
const files = 'abcdefgh';
const names = {p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king'};
const drawing = {
  board:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/><path d="M4 4h7v7H4zm9 9h7v7h-7z" fill="currentColor" stroke="none"/>',
  chart:'<path d="M4 4v16h17M8 16v-4m5 4V7m5 9v-6"/>',
  user:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  flag:'<path d="M5 21V4c4-3 9 3 14 0v9c-5 3-10-3-14 0"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  flip:'<path d="M3 8h15l-4-4m7 12H6l4 4"/>',
  pointer:'<path d="m5 3 13 10-6 1-3 6z"/>',
  external:'<path d="M13 4h7v7m0-7L10 14M9 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-4"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  sliders:'<path d="M4 7h7m4 0h5M4 17h3m4 0h9"/><circle cx="13" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>'
};
for (const node of document.querySelectorAll('[data-icon]')) {
  node.outerHTML = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">' + drawing[node.dataset.icon] + '</svg>';
}
const state = {
  meta:null, user:null, puzzle:null, position:null, orientation:'w', selected:null, focusSquare:null,
  lastSquares:[], moves:[], status:'loading', run:null, busy:false,
  filters:{band:'',theme:'',untried:false}, registration:false, progressRequest:0
};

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
  state.busy = value;
  $('board').setAttribute('aria-busy',String(value));
  $('next-puzzle').disabled = value;
  $('apply-filters').disabled = value;
}
function showUser(user) {
  state.user = user;
  $('account-button').querySelector('span').textContent = user?.username || 'Sign in';
  $('account-button').setAttribute('aria-label',user ? 'Account for ' + user.username : 'Sign in');
  $('untried-label').hidden = !user;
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
  const legal = state.selected && state.position ? state.position.moves({square:state.selected,verbose:true}) : [];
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
    button.classList.toggle('last-move',state.lastSquares.includes(square));
    button.classList.toggle('selected',state.selected === square);
    button.classList.toggle('target',targets.has(square));
    button.classList.toggle('occupied',Boolean(piece));
    button.setAttribute('aria-pressed',String(state.selected === square));
    let label = square;
    if (piece) {
      const image = element('img');
      image.src = '/assets/' + piece.color + piece.type.toUpperCase() + '.png';
      image.alt = '';
      image.draggable = false;
      button.append(image);
      label += ', ' + (piece.color === 'w' ? 'white ' : 'black ') + names[piece.type];
      button.draggable = piece.color === state.position.turn() && state.status === 'playing';
    } else label += ', empty';
    if (targets.has(square)) label += ', possible move';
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
  state.orientation = state.position.turn();
  state.run = puzzle.run;
  state.status = 'playing';
  state.focusSquare = null;
  state.selected = null;
  state.lastSquares = [];
  state.moves = [];
  $('board-id').textContent = 'Puzzle #' + puzzle.id;
  $('puzzle-rating').textContent = Number(puzzle.rating).toLocaleString();
  themeChips(puzzle.themes || []);
  $('puzzle-title').textContent = (state.orientation === 'w' ? 'White' : 'Black') + ' to move';
  $('mobile-board-label').textContent = $('puzzle-title').textContent;
  $('turn-stone').className = 'turn-stone' + (state.orientation === 'b' ? ' black' : '');
  $('status').textContent = 'Play the strongest move for ' + (state.orientation === 'w' ? 'White.' : 'Black.');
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
async function loadPuzzle({id,filters=state.filters,exclude=true,fromFilter=false} = {}) {
  if (state.busy) return;
  setBusy(true);
  showText('filter-message','');
  try {
    const params = new URLSearchParams();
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
    if (fromFilter) showText('filter-message','Filters applied.');
  } catch (error) {
    if (state.puzzle || fromFilter) showText('filter-message',error.message);
    else {
      state.status = 'error';
      $('board-id').textContent = 'Position unavailable';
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
async function submitMove(move) {
  if (state.busy || state.status !== 'playing') return;
  setBusy(true);
  const uci = move.from + move.to + (move.promotion || '');
  try {
    const response = await api('move',{run:state.run,move:uci});
    state.position = new Chess(response.fen);
    state.selected = null;
    state.run = response.run || state.run;
    state.status = response.status === 'continue' ? 'playing' : response.status;
    state.moves.push(response.san || move.san);
    if (response.reply) state.moves.push(response.reply_san || response.reply);
    const latest = response.reply || response.last_move || uci;
    state.lastSquares = [latest.slice(0,2),latest.slice(2,4)];
    drawLine('moves',state.moves);
    $('move-section').hidden = false;
    if (response.status === 'continue') {
      $('status').textContent = 'Correct move. Find the next move in the line.';
      $('mobile-board-label').textContent = 'Correct · Your move';
    }
    else {
      const solved = response.status === 'solved';
      $('puzzle-title').textContent = solved ? 'Puzzle solved' : 'Puzzle missed';
      $('mobile-board-label').textContent = $('puzzle-title').textContent;
      $('turn-stone').className = 'turn-stone ' + (solved ? 'solved' : 'failed');
      $('status').textContent = solved ? 'You found the full continuation.' : 'That move ends the attempt.';
      if (state.user) $('status').append(' Your result is saved.');
      else {
        $('status').append(' ');
        const signIn = element('button','Sign in to track future attempts.','inline-link');
        signIn.type = 'button';
        signIn.addEventListener('click',openAccount);
        $('status').append(signIn);
      }
      const line = solutionNotation(response.solution);
      if (!solved && line.length) { drawLine('solution',line); $('solution-section').hidden = false; }
    }
    drawBoard();
    if (document.activeElement === document.body && state.focusSquare) focusBoardSquare(state.focusSquare);
  } catch (error) { $('status').textContent = error.message; }
  finally { setBusy(false); }
}
function chooseMove(choices) {
  if (choices.length === 1) { void submitMove(choices[0]); return; }
  const options = choices.map(move => {
    const button = element('button');
    button.type = 'button';
    const img = element('img');
    img.src = '/assets/' + state.position.turn() + move.promotion.toUpperCase() + '.png';
    img.alt = '';
    button.append(img,element('span',formatTheme(names[move.promotion])));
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
  else { $('status').textContent = 'Choose a highlighted square for this piece.'; }
}
$('board').addEventListener('click',event => {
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
$('board').addEventListener('dragstart',event => {
  const origin = event.target.closest('[data-square]')?.dataset.square;
  if (state.busy || state.status !== 'playing' || !origin) { event.preventDefault(); return; }
  event.dataTransfer.setData('text/plain',origin);
  event.dataTransfer.effectAllowed = 'move';
});
$('board').addEventListener('dragover',event => { if (!state.busy && state.status === 'playing') event.preventDefault(); });
$('board').addEventListener('drop',event => {
  event.preventDefault();
  if (state.busy || state.status !== 'playing') return;
  const origin = event.dataTransfer.getData('text/plain');
  const dest = event.target.closest('[data-square]')?.dataset.square;
  if (!/^[a-h][1-8]$/.test(origin) || state.position.get(origin)?.color !== state.position.turn() || !dest || dest === origin) return;
  state.selected = origin;
  activateSquare(dest);
});
$('flip-board').addEventListener('click',() => { state.orientation = state.orientation === 'w' ? 'b' : 'w'; drawBoard(); });
$('next-puzzle').addEventListener('click',() => { if (state.meta) void loadPuzzle(); else void start(); });
$('filter-form').addEventListener('submit',event => {
  event.preventDefault();
  const filters = {band:$('band-filter').value,theme:$('theme-filter').value,untried:$('untried-filter').checked};
  void loadPuzzle({filters,exclude:false,fromFilter:true});
});

function authFields(register) {
  state.registration = register;
  $('account-title').textContent = register ? 'Create an account' : 'Sign in';
  $('email-field').hidden = !register;
  $('email').required = register;
  $('password').autocomplete = register ? 'new-password' : 'current-password';
  $('account-submit').textContent = register ? 'Create account' : 'Sign in';
  $('auth-switch').textContent = register ? 'Already have an account? Sign in' : 'Create an account';
  showText('account-error','');
}
function openAccount() {
  const signedIn = Boolean(state.user);
  $('account-form').reset();
  $('account-form').hidden = signedIn;
  $('signed-in-actions').hidden = !signedIn;
  $('account-intro').textContent = signedIn ? 'Signed in as ' + state.user.username + '.' : 'Save your attempts and follow your accuracy over time.';
  showText('logout-error','');
  if (signedIn) $('account-title').textContent = 'Your account';
  else authFields(false);
  $('account-dialog').showModal();
  if (!signedIn) $('username').focus();
}
async function afterAuth(user) {
  showUser(user);
  $('account-dialog').close();
  // The server binds each run to the identity that opened the puzzle.
  if (state.puzzle) await loadPuzzle({id:state.puzzle.id,exclude:false});
  if (location.hash === '#progress') await showProgress();
}
$('account-button').addEventListener('click',openAccount);
$('auth-switch').addEventListener('click',() => authFields(!state.registration));
for (const button of document.querySelectorAll('[data-close]')) button.addEventListener('click',() => $(button.dataset.close).close());
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click',event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
}
$('account-form').addEventListener('submit',async event => {
  event.preventDefault();
  $('account-submit').disabled = true;
  $('auth-switch').disabled = true;
  showText('account-error','');
  try {
    const data = await api(state.registration ? 'register' : 'login',{username:$('username').value.trim(),email:$('email').value.trim(),password:$('password').value});
    $('password').value = '';
    await afterAuth({username:data.username});
  } catch (error) { showText('account-error',error.message); }
  finally { $('account-submit').disabled = false; $('auth-switch').disabled = false; }
});
$('sign-out').addEventListener('click',async () => {
  $('sign-out').disabled = true;
  try { await api('logout',{}); await afterAuth(null); }
  catch (error) { showText('logout-error',error.message); }
  finally { $('sign-out').disabled = false; }
});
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
  return new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(parsed);
}
async function showProgress() {
  const version = ++state.progressRequest;
  const target = $('progress-content');
  if (!state.user) {
    target.replaceChildren(emptyPanel('Your training journal','Sign in to see your recent attempts, accuracy by rating band, and results by tactical theme.','Sign in',openAccount));
    return;
  }
  target.replaceChildren(element('p','Loading your results…','status-text'));
  try {
    const data = await api('progress');
    if (state.progressRequest !== version) return;
    const totals = element('div',undefined,'progress-summary');
    const stats = [['Attempts',data.summary.attempts],['Solved',data.summary.solved],['Accuracy',percent(data.summary.solved,data.summary.attempts)]];
    for (const [label,count] of stats) {
      const card = element('div',undefined,'panel');
      card.append(element('span',label,'field-label'),element('strong',count));
      totals.append(card);
    }
    const reports = element('div',undefined,'report-pair');
    const bands = data.bands.map(row => [row.band + '–' + (Number(row.band)+99),row.attempts,percent(row.solved,row.attempts)]);
    const themes = data.themes.map(row => [formatTheme(row.theme),row.attempts,percent(row.solved,row.attempts)]);
    reports.append(reportTable('By rating band',['Rating','Attempts','Accuracy'],bands),reportTable('By theme',['Theme','Attempts','Accuracy'],themes));
    const history = data.history.map(row => [
      replayLink(row.puzzle_id),row.rating,
      element('span',row.is_correct ? 'Solved' : 'Missed','result-pill' + (row.is_correct ? '' : ' missed')),
      row.submitted_move,dateLabel(row.attempted_at)
    ]);
    target.replaceChildren(totals,reports,reportTable('Recent attempts',['Puzzle','Rating','Result','Last move','Played'],history));
  } catch (error) {
    if (version === state.progressRequest) target.replaceChildren(emptyPanel('Unable to load results',error.message,'Try again',showProgress));
  }
}
function route() {
  const progress = location.hash === '#progress';
  $('practice-view').hidden = progress;
  $('progress-view').hidden = !progress;
  for (const link of document.querySelectorAll('[data-nav]')) {
    const active = link.dataset.nav === (progress ? 'progress' : 'practice');
    link.classList.toggle('active',active);
    if (active) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
  }
  document.title = progress ? 'My Progress | CAU Chess Tactics Lab' : 'CAU Chess Tactics Lab | Chess Puzzle Training and Progress Tracking';
  if (progress) void showProgress();
}
window.addEventListener('hashchange',route);
async function start() {
  setBusy(true);
  try {
    const meta = await api('meta');
    state.meta = meta;
    showUser(meta.user);
    $('total-count').textContent = Number(meta.total).toLocaleString();
    $('band-count').textContent = meta.bands.length;
    const bandOptions = meta.bands.map(b => new Option(b + '–' + (Number(b) + 99),String(b)));
    $('band-filter').replaceChildren(new Option('All ratings',''),...bandOptions);
    const themeOptions = [...meta.themes].sort((a,b) => formatTheme(a).localeCompare(formatTheme(b))).map(item => new Option(formatTheme(item),item));
    $('theme-filter').replaceChildren(new Option('All themes',''),...themeOptions);
  } catch (error) {
    $('puzzle-title').textContent = 'Unable to load';
    $('board-id').textContent = 'Library unavailable';
    $('status').textContent = error.message;
    return;
  } finally { setBusy(false); route(); }
  const requested = new URLSearchParams(location.search).get('puzzle');
  await loadPuzzle({id:requested && /^[A-Za-z0-9]{1,10}$/.test(requested) ? requested : state.meta.featured || undefined});
}
drawBoard();
route();
void start();
