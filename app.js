// ---------- Elements ----------
const micBtn = document.getElementById('micBtn');
const statusPill = document.getElementById('statusPill');
const statusText = document.getElementById('statusText');
const transcript = document.getElementById('transcript');
const composer = document.getElementById('composer');
const textInput = document.getElementById('textInput');
const hint = document.getElementById('hint');
const canvas = document.getElementById('orbCanvas');
const ctx = canvas.getContext('2d');

// ---------- Chat helpers ----------
function addMessage(role, text) {
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  const tag = document.createElement('span');
  tag.className = 'tag';
  tag.textContent = role === 'user' ? 'you' : "roshan's ai";
  const p = document.createElement('p');
  p.textContent = text;
  div.appendChild(tag);
  div.appendChild(p);
  transcript.appendChild(div);
  transcript.scrollTop = transcript.scrollHeight;
}

function setStatus(mode) {
  statusPill.classList.remove('listening', 'speaking');
  if (mode === 'listening') {
    statusPill.classList.add('listening');
    statusText.textContent = 'listening';
  } else if (mode === 'speaking') {
    statusPill.classList.add('speaking');
    statusText.textContent = 'speaking';
  } else {
    statusText.textContent = 'idle';
  }
}

async function askBackend(message) {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message })
  });
  const data = await res.json();
  return data.reply;
}

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 1;
  utter.pitch = 1;
  utter.onstart = () => setStatus('speaking');
  utter.onend = () => setStatus('idle');
  window.speechSynthesis.cancel(); // stop anything currently speaking
  window.speechSynthesis.speak(utter);
}

async function handleUserText(text) {
  if (!text.trim()) return;
  addMessage('user', text);
  const reply = await askBackend(text);
  addMessage('assistant', reply);
  speak(reply);
}

// ---------- Typed input ----------
composer.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = textInput.value;
  textInput.value = '';
  handleUserText(text);
});

// ---------- Speech recognition (listening) ----------
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isListening = false;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = 'en-US';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event) => {
    const said = event.results[0][0].transcript;
    handleUserText(said);
  };

  recognition.onerror = () => {
    setStatus('idle');
    isListening = false;
    micBtn.classList.remove('on');
  };

  recognition.onend = () => {
    isListening = false;
    micBtn.classList.remove('on');
    setStatus('idle');
  };
} else {
  hint.textContent = 'Voice input needs Chrome or Edge. You can still type below.';
  micBtn.disabled = true;
}

micBtn.addEventListener('click', () => {
  if (!recognition) return;
  if (isListening) {
    recognition.stop();
    return;
  }
  isListening = true;
  micBtn.classList.add('on');
  setStatus('listening');
  startMicVisualizer();
  recognition.start();
});

// ---------- Audio-reactive orb ----------
let audioCtx, analyser, dataArray, micStream;

async function startMicVisualizer() {
  try {
    if (!audioCtx) {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(micStream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      dataArray = new Uint8Array(analyser.frequencyBinCount);
      source.connect(analyser);
    }
  } catch (err) {
    console.warn('Microphone access denied or unavailable', err);
  }
}

function drawOrb() {
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2;

  let level = 0.15; // idle baseline
  if (analyser && isListening) {
    analyser.getByteFrequencyData(dataArray);
    const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
    level = 0.15 + (avg / 255) * 0.85;
  }

  const rings = 3;
  for (let i = 0; i < rings; i++) {
    const t = i / rings;
    const radius = 60 + t * 60 + level * 35;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = isListening
      ? `rgba(255, 180, 84, ${0.35 - t * 0.1})`
      : `rgba(94, 177, 255, ${0.18 - t * 0.05})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // core
  const coreRadius = 42 + level * 10;
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, coreRadius);
  if (isListening) {
    grad.addColorStop(0, '#ffd9a0');
    grad.addColorStop(1, 'rgba(255,138,92,0.05)');
  } else {
    grad.addColorStop(0, '#8fc8ff');
    grad.addColorStop(1, 'rgba(94,177,255,0.05)');
  }
  ctx.beginPath();
  ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  requestAnimationFrame(drawOrb);
}
requestAnimationFrame(drawOrb);