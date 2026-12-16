import {initLocale, setLocale, getLocale, translate} from './locales.js';
import {playCue, speakCoach, stopCoach} from './audio.js';

const byId = id => document.getElementById(id);
function saved(key) { try { return localStorage.getItem(key); } catch { return null; } }
function save(key,value) { try { localStorage.setItem(key,value); } catch {} }

const phrases = {
  start:['Look for a check, capture, or threat.','Kisht, dona olish yoki tahdid imkonini izlang.','Ищите шах, взятие или угрозу.'],
  hint:['Start with the piece on @.','@ katagidagi donadan boshlang.','Начните с фигуры на @.'],
  illegal:['That piece cannot move to @.','Bu dona @ katagiga yura olmaydi.','Эта фигура не может пойти на @.'],
  miss:['Try another continuation.','Boshqa davomni sinab ko‘ring.','Попробуйте другое продолжение.'],
  mate:['@ is checkmate. The king has no escape.','@ — mot. Shoh qutula olmaydi.','@ — мат. У короля нет защиты.'],
  check:['@ gives check. Answering the check is forced.','@ — kisht. Raqib shohni himoya qilishi kerak.','@ — шах. Сопернику нужно защитить короля.'],
  capture:['@ captures a piece.','@ raqib donasini oladi.','@ забирает фигуру соперника.'],
  promotion:['@ promotes the pawn.','@ piyodani boshqa donaga aylantiradi.','@ превращает пешку.'],
  good:['@ is correct. Find the next move.','@ to‘g‘ri. Keyingi yurishni toping.','@ — верно. Найдите следующий ход.'],
  solved:['@ completes the combination.','@ kombinatsiyani yakunlaydi.','@ завершает комбинацию.']
};
export function moveCue(move) {
  if (move.san.endsWith('#')) return 'mate';
  if (move.san.endsWith('+')) return 'check';
  return move.captured ? 'capture' : 'move';
}
export function setupRoom(settings) {
  initLocale();
  const buttons = [...document.querySelectorAll('[data-coach]')];
  let coach = buttons.find(b => b.dataset.coach === saved('coach')) || buttons[0];
  let feedback = {key:'start', value:''};
  // Theme and language belong to the shared Chess Lab shell (web/shell.js).
  const lab = window.ChessLab;
  window.ChessLabTranslate = value => translate(value, lab.lang);
  function showTheme() { byId('theme-choice').value = lab.theme; }
  function message() {
    return phrases[feedback.key][{en:0,uz:1,ru:2}[getLocale()] ?? 0].replace('@',feedback.value);
  }
  function listen() {
    byId('voice-message').hidden = true;
    speakCoach(message(),{lang:getLocale(),coach:coach.dataset.coach,onStatus(status) {
      if (status === 'unavailable' || status === 'error') {
        byId('voice-message').textContent = translate(status === 'unavailable' ? 'Voice unavailable for this language.' : 'Narration unavailable.');
        byId('voice-message').hidden = false;
      }
    }});
  }
  function updateCoach() {
    byId('coach-name').textContent = coach.title;
    byId('coach-face').src = coach.querySelector('img').src;
    for (const b of buttons) b.setAttribute('aria-pressed',String(b === coach));
    byId('coach-text').textContent = message();
    byId('voice-message').hidden = true;
  }
  for (const b of buttons) b.onclick = () => { coach = b; save('coach',b.dataset.coach); stopCoach(); updateCoach(); };
  function sync() {
    const lang = getLocale();
    for (const b of document.querySelectorAll('[data-language]')) b.setAttribute('aria-pressed',String(b.dataset.language === lang));
    stopCoach(); updateCoach(); showTheme();
  }
  for (const b of document.querySelectorAll('[data-language]')) b.onclick = () => lab.setLanguage(b.dataset.language);
  window.addEventListener('chesslab:language', e => { if (e.detail.lang !== getLocale()) setLocale(e.detail.lang); });
  window.addEventListener('chesslab:theme', showTheme);
  byId('theme-choice').onchange = e => lab.setTheme(e.target.value);
  byId('test-sound').onclick = () => playCue(byId('sound-preview').value);
  byId('coach-listen').onclick = listen;
  window.addEventListener('localechange',sync);
  if (lab.lang !== getLocale()) setLocale(lab.lang);
  sync();
  return {
    say(key,value='') {
      feedback = {key,value};
      stopCoach(); updateCoach();
      if (settings().narration && !byId('practice-view').hidden) listen();
    },
    move(move, result) {
      if (result === 'failed') return this.say('miss');
      const cue = moveCue(move);
      this.say(cue === 'move' ? (move.promotion ? 'promotion' : result === 'solved' ? 'solved' : 'good') : cue, move.san);
    }
  };
}
