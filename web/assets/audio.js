// Short, original board sounds. The attack and decaying resonances model wood.
let context;
const cueBuffers = new Map();

export function unlockAudio() {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Audio) return;
  try {
    context ??= new Audio();
    if (context.state === 'suspended') void context.resume().catch(() => {});
  } catch { /* Visual feedback remains available. */ }
}

// Each impact specifies start time, fundamental frequency and strength.
const cues = {
  move:    [[0, 460, .72]],
  capture: [[0, 540, .58], [.034, 310, .89]],
  check:   [[0, 475, .6], [.086, 755, .48]],
  mate:    [[0, 350, .79], [.12, 525, .65], [.25, 700, .62]],
  resign:  [[0, 370, .68], [.17, 230, .66]],
  success: [[0, 510, .58], [.095, 680, .58]]
};

function makeCue(impacts) {
  const rate = context.sampleRate;
  const length = Math.ceil((impacts[impacts.length - 1][0] + .2) * rate);
  const buffer = context.createBuffer(1, length, rate);
  const samples = buffer.getChannelData(0);
  for (const [start, frequency, strength] of impacts) {
    const offset = Math.round(start * rate);
    let smoothNoise = 0;
    for (let i = 0; i < length - offset; i++) {
      const t = i / rate;
      const phase = t * frequency * Math.PI * 2;
      smoothNoise = .44 * smoothNoise + .56 * (2 * Math.random() - 1);
      const attack = 1 - Math.exp(-t * 2400);
      const click = smoothNoise * Math.exp(-t * 245);
      const body = .49 * Math.sin(phase) * Math.exp(-t * 48) +
        .27 * Math.sin(phase * 2.72) * Math.exp(-t * 99) +
        .12 * Math.sin(phase * 4.16) * Math.exp(-t * 117);
      samples[offset + i] += strength * attack * (click + body);
    }
  }
  return buffer;
}

export function playCue(kind = 'move', volume = .7) {
  unlockAudio();
  if (!context || !Object.hasOwn(cues, kind) || !Number.isFinite(volume) || volume <= 0) return;
  const play = () => {
    if (context.state !== 'running') return;
    if (!cueBuffers.has(kind)) cueBuffers.set(kind, makeCue(cues[kind]));
    const source = context.createBufferSource();
    const gain = context.createGain();
    gain.gain.value = Math.min(volume, 1);
    source.buffer = cueBuffers.get(kind);
    source.connect(gain).connect(context.destination);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    source.start();
  };
  if (context.state === 'running') play();
  else if (globalThis.navigator?.userActivation?.isActive) void context.resume().then(play, () => {});
}

const speech = globalThis.speechSynthesis;
const voiceWait = 1500;
const started = Date.now();
let pending = null;
let utterance = null;
let request = 0;
speech?.getVoices();

function candidates(lang) {
  const base = lang.toLowerCase().split(/[-_]/)[0];
  return (speech?.getVoices() || []).filter(v => v.lang.toLowerCase().split(/[-_]/)[0] === base)
    .sort((a, b) => Number(b.localService) - Number(a.localService) || a.name.localeCompare(b.name));
}

export function voiceAvailability(lang = 'en') {
  if (!speech || !globalThis.SpeechSynthesisUtterance) return 'unavailable';
  if (candidates(lang).length) return 'available';
  if (!speech.getVoices().length && Date.now() - started < voiceWait) return 'loading';
  return 'unavailable';
}

export function stopCoach() {
  request++;
  pending?.();
  pending = null;
  if (utterance) speech.cancel();
  utterance = null;
}

// Select a stable system voice and a subtle delivery profile per avatar.
// This is synthetic narration, independent of the person in the portrait.
export function speakCoach(text, {lang = 'en', coach = '', onStatus = () => {}} = {}) {
  stopCoach();
  if (!text?.trim()) { onStatus('done'); return; }
  const id = request;
  function begin() {
    if (id !== request) return;
    const voices = candidates(lang);
    if (!voices.length || !globalThis.SpeechSynthesisUtterance) { onStatus('unavailable'); return; }
    let profile = 0;
    for (const c of String(coach)) profile = (profile * 31 + c.charCodeAt(0)) >>> 0;
    const line = new SpeechSynthesisUtterance(text.trim());
    utterance = line;
    line.voice = voices[profile % voices.length];
    line.lang = line.voice.lang;
    line.rate = .91 + (profile % 8) * .018;
    line.pitch = .87 + (profile % 11) * .025;
    line.onstart = () => { if (id === request) onStatus('speaking'); };
    const finish = status => {
      if (id !== request) return;
      utterance = null;
      onStatus(status);
    };
    line.onend = () => finish('done');
    line.onerror = event => finish(['language-unavailable','voice-unavailable'].includes(event.error) ? 'unavailable' : 'error');
    try { speech.speak(line); } catch { finish('error'); }
  }
  if (voiceAvailability(lang) !== 'loading') { begin(); return; }
  // Some browsers populate the voice list asynchronously on first use.
  const ready = () => { pending?.(); pending = null; begin(); };
  const timeout = setTimeout(ready, voiceWait);
  speech.addEventListener('voiceschanged', ready);
  pending = () => { clearTimeout(timeout); speech.removeEventListener('voiceschanged', ready); };
}
