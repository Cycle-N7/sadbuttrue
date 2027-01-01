const canvas = document.getElementById("screen");
const ctx = canvas.getContext("2d");

const B_HEIGHT = 300;
const GROUND_Y = 630;
const OFFSET = 28.8;
const C_START = 31.8;
let EXTRA = 0;
let EXTRA2 = 0;
let S_START = OFFSET + 8;
let NOW = 0;
let TOTAL = 0;
let TOTAL_T = 0;

let startTime = null;
let frameId = null;
let current = 0;
let playing = false;

const letterB = new Image();
letterB.src = "images/b.png";
const music = new Audio("assets/bsong.mp3");
const song = new Audio("assets/csong.mp3");
const sSong = new Audio("assets/ssong.mp3");
const dogSong = new Audio("assets/dogsong.mp3");
const bcAudio = new Audio("assets/bc.mp3");

// ---------- গানের সেটিংস ----------
const AUDIO = {
  fadeIn: 0.8,
  fadeOut: 0.4,
  pad: 1.5,
  tail: 0.5,
};

// ---------- পর্দার লেখা ----------
const WORDS = [
  { text: "best",   from: 20,   to: 21.5 },
  { text: "choice", from: 21.5, to: 23 },
];

// ---------- ভয়েসের সেটিংস ----------
const SPEECH = {
  enabled: false,
  pitch: 1.6,
  rate: 1.05,
  laughs: 5,
  laughPitch: 1.9,
  laughRate: 1.25,
  gap: 5.5,
};

// ---------- সিনেমাটিক শেষের সেটিংস ----------
const ENDING = {
  peeLength: 9,
  fadeOut: 4.5,
  textRise: 5,
  text: "to be continue",
};

// কুকুরের ডাইনামিক টাইমিং — bc.mp3 শেষ হলে সেট হবে
let DOG_START = 0;
let DOG_SONG_START = 0;
let PEE_END = 0;
let dogStarted = false;
let bcAudioStarted = false;

function phase(t, start, end) {
  const p = Math.min(Math.max((t - start) / (end - start), 0), 1);
  return p * p * (3 - 2 * p);
}
const mix = (a, b, p) => a + (b - a) * p;

function drawWord(word, x, y, k, p) {
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha = p;
  ctx.translate(x, y + (195 + 30 * (1 - p)) * k);
  ctx.scale(k, k);
  ctx.font = "bold 64px 'Comic Sans MS', cursive";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 8;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#3b2a1a";
  ctx.strokeText(word, 0, 0);
  ctx.fillStyle = "#fff6d5";
  ctx.fillText(word, 0, 0);
  ctx.restore();
}

// সিনেমাটিক শেষ: পেসাব শেষে সবকিছু কালো হতে শুরু, তারপর "to be continue" উঠে আসে
function drawEnding(ctx, t) {
  if (t <= PEE_END) return;
  const black = phase(t, PEE_END, PEE_END + ENDING.fadeOut);
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${black})`;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  const riseStart = PEE_END + ENDING.fadeOut;
  const p = phase(t, riseStart, riseStart + ENDING.textRise);
  if (p > 0) {
    const since = t - riseStart;
    ctx.globalAlpha = p;
    ctx.translate(
      ctx.canvas.width / 2,
      375 + 90 * (1 - p) + Math.sin(since * 1.5) * 4
    );
    ctx.font = "bold 58px 'Comic Sans MS', cursive";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 8;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(59, 42, 26, 0.9)";
    ctx.strokeText(ENDING.text, 0, 0);
    ctx.shadowColor = "rgba(255, 220, 130, 0.55)";
    ctx.shadowBlur = 18 + 8 * Math.sin(since * 1.8);
    ctx.fillStyle = "#fff6d5";
    ctx.fillText(ENDING.text, 0, 0);
  }
  ctx.restore();
}

function render(time) {
  NOW = time;
  let t = time - OFFSET;
  if (t > 8) t = 8 + Math.max(t - 8 - EXTRA, 0);
  if (t > 13) t = 13 + Math.max(t - 13 - EXTRA2, 0);

  drawBackground(ctx, canvas.width, canvas.height);
  drawFireworks(ctx, t);
  drawFairyScene(ctx, t);

  // পরী চলে যাওয়ার পর (t >= 20) bc দৃশ্যমান হবে, best choice লেখা উঠবে আর bc.mp3 বাজবে
  if (t >= 20) {
    const shrink = phase(t, 23, 28);
    const k = mix(1, 110 / B_HEIGHT, shrink);
    const bW = letterB.width * (B_HEIGHT / letterB.height);
    const bEndX = canvas.width / 2 - 410;
    const x = mix(bEndX, 300, shrink);
    const y = mix(360, 595, shrink);
    drawLetterB(ctx, letterB, x, y, bW * k, B_HEIGHT * k, time);
    drawWind(ctx, bEndX, 360, time);
    drawWord(WORDS[0].text, x, y, k, phase(t, WORDS[0].from, WORDS[0].to));
    drawWord(WORDS[1].text, x, y, k, phase(t, WORDS[1].from, WORDS[1].to));

    // bc.mp3 শুরু
    if (!bcAudioStarted) {
      bcAudio.play().catch(() => {});
      bcAudioStarted = true;
    }

    // bc.mp3 শেষ হলে কুকুর হাটা শুরু আর dogsong শুরু
    if (bcAudio.ended && !dogStarted) {
      dogStarted = true;
      DOG_START = t;
      DOG_SONG_START = t;
      dogSong.play().catch(() => {});
      PEE_END = DOG_START + 5 + 0.5 + ENDING.peeLength;
      TOTAL_T = PEE_END + ENDING.fadeOut + ENDING.textRise + 5;
    }
  }

  drawDog(ctx, t);
  drawEnding(ctx, t);
}

const controls = document.querySelector(".controls");
const playBtn = document.getElementById("playBtn");
const bar = document.createElement("input");
const label = document.createElement("span");
bar.type = "range";
bar.min = 0;
bar.max = TOTAL;
bar.step = 0.01;
bar.style.cssText = "flex:1; accent-color:#ff0033; cursor:pointer";
label.style.cssText = "color:white; font-family:Arial; min-width:90px";
controls.style.cssText = "display:flex; align-items:center; gap:12px; width:95%; max-width:1280px";
playBtn.after(bar, label);

const format = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function smooth(p) {
  p = Math.min(Math.max(p, 0), 1);
  return p * p * (3 - 2 * p);
}

function trackVolume(at, dur) {
  const fadeIn = Math.min(AUDIO.fadeIn, dur / 3);
  const fadeOut = Math.min(AUDIO.fadeOut, dur / 3);
  let v = 1;
  if (at < fadeIn) v = Math.min(v, smooth(at / fadeIn));
  const left = dur - at;
  if (left < fadeOut) v = Math.min(v, smooth(left / fadeOut));
  return v;
}

function tracks() {
  return [[music, 0], [song, C_START], [sSong, S_START], [dogSong, DOG_SONG_START]];
}

function syncMusic() {
  tracks().forEach(([audio, from]) => {
    const dur = audio.duration || 0;
    const at = current - from;
    const on = playing && at >= 0 && !audio.ended && at < dur + AUDIO.tail;
    if (on) {
      if (audio.paused) {
        audio.currentTime = Math.max(at, 0);
        audio.play().catch(() => {});
      }
      audio.volume = trackVolume(at, dur);
    } else {
      if (!audio.paused) audio.pause();
      audio.volume = 0;
    }
  });
}

// ---------- ভয়েস (বন্ধ রাখা, bc.mp3 ব্যবহার করছি) ----------
let WORD_TIME = 0;

function pickVoice() {
  if (!("speechSynthesis" in window)) return null;
  const en = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
  return en.find(v => /natural|neural|online/i.test(v.name))
      || en.find(v => /google/i.test(v.name))
      || en.find(v => /zira|aria|jenny|samantha|female/i.test(v.name))
      || en[0] || null;
}

let BASE_DOG_START = 0;
let BASE_TOTAL = 0;
let VOICE_HOLD = 0;
let voicePending = false;
let voiceTimer = null;

function applyVoiceHold(hold) {
  VOICE_HOLD = Math.max(hold, 0);
  DOG_SONG_START = BASE_DOG_START + VOICE_HOLD;
  TOTAL = BASE_TOTAL + VOICE_HOLD;
  TOTAL_T = TOTAL - OFFSET - EXTRA - EXTRA2 - VOICE_HOLD;
  bar.max = TOTAL;
}

function makeUtterance(text, pitch, rate) {
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice();
  if (v) u.voice = v;
  u.lang = v ? v.lang : "en-US";
  u.pitch = pitch;
  u.rate = rate;
  u.volume = 1;
  return u;
}

function speakWords() {
  // ভয়স সিনথেসিস বন্ধ — bc.mp3 ব্যবহার করা হচ্ছে
  return;
}

function finishVoice() {
  // ব্যবহার নেই
}

function stopSpeech() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}

function show() {
  render(current);
  bar.value = current;
  label.textContent = `${format(current)} / ${format(TOTAL)}`;
  syncMusic();
}

function tick(now) {
  const prev = current;
  current = Math.min(Math.max((now - startTime) / 1000, 0), TOTAL);
  show();
  if (current < TOTAL) frameId = requestAnimationFrame(tick);
  else pause();
}

function play() {
  if (current >= TOTAL) current = 0;
  playing = true;
  playBtn.textContent = "⏸ Pause";
  startTime = performance.now() - current * 1000;
  syncMusic();
  frameId = requestAnimationFrame(tick);
}

function pause() {
  playing = false;
  playBtn.textContent = "▶ Play";
  cancelAnimationFrame(frameId);
  stopSpeech();
  syncMusic();
}

const ready = audio => new Promise(done => {
  if (audio.readyState >= 1) return done();
  audio.addEventListener("loadedmetadata", done);
  audio.addEventListener("error", done);
  setTimeout(done, 4000);
});

Promise.all(
  [letterB].map(img => img.decode())
)
  .then(() => Promise.all([music, song, sSong, dogSong, bcAudio].map(ready)))
  .then(() => {
    EXTRA = Math.max((song.duration || 5) - 5 + AUDIO.pad, 0);
    EXTRA2 = Math.max((sSong.duration || 12) - 12 + AUDIO.pad, 0);
    S_START = OFFSET + 8 + EXTRA;
    BASE_DOG_START = OFFSET + 20 + EXTRA + EXTRA2;
    BASE_TOTAL = OFFSET + EXTRA + EXTRA2 + 20 + (dogSong.duration || 0) + 2;
    applyVoiceHold(0);
    playBtn.addEventListener("click", () => (playing ? pause() : play()));
    let resumeAfterScrub = false;
    bar.addEventListener("input", () => {
      if (playing) {
        pause();
        resumeAfterScrub = true;
      }
      current = Number(bar.value);
      show();
    });
    bar.addEventListener("change", () => {
      if (resumeAfterScrub && current < TOTAL) play();
      resumeAfterScrub = false;
    });
    show();
  })
  .catch(error => alert("এরর: " + error.message));
