const canvas = document.getElementById("screen");
const ctx = canvas.getContext("2d");

const B_HEIGHT = 300;
const GROUND_Y = 630;
const DOG_START = 23;
const OFFSET = 28.8;
const C_START = 31.8;
let EXTRA = 0;
let EXTRA2 = 0;
let S_START = OFFSET + 8;
let DOG_SONG_START = OFFSET + 20;
let PEE_END = 35.5;
let NOW = 0;
let TOTAL = OFFSET + PEE_END + 2;
let TOTAL_T = 0;   // ভিডিওর একদম শেষের দৃশ্যের সময় (mapped t)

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

// ---------- গানের সেটিংস ----------
// গানের শুরু ও শেষ স্মুথ করতে চাইলে শুধু এই মানগুলো বদলাও (সেকেন্ডে)
const AUDIO = {
  fadeIn: 0.8,   // গান শুরুর পর কত সময় ধরে আওয়াজ ধীরে ধীরে বাড়বে
  fadeOut: 0.4,  // গানের একেবারে শেষের ছোট ফেড — শেষের শব্দগুলো যেন পুরোপুরি শোনা যায়
  pad: 1.5,      // গান পুরোটা শেষ হওয়ার পর টাইমলাইনে নীরব বিরতি; এর পরেই পরের গান/দৃশ্য শুরু
  tail: 0.5,     // নিরাপত্তা: গানের নিজের দৈর্ঘ্যের পরও এতটুকু পর্যন্ত বাজতে দেওয়া হবে
};

// ---------- পর্দার লেখা ----------
// এখানকার লেখাগুলোই পর্দায় ওঠে, আর ভয়েসও ঠিক এই লেখাগুলোই পড়ে শোনায়।
// লেখা বদলালে বা নতুন লেখা যোগ করলে ভয়েসও সেটাই বলবে।
const WORDS = [
  { text: "best",   from: 20,   to: 21.5 },   // দৃশ্যের সময় (কত সেকেন্ডে উঠবে-নামবে), রঙিন লেখার সাথে মিল রেখে
  { text: "choice", from: 21.5, to: 23 },
];

// ---------- ভয়েসের সেটিংস ----------
const SPEECH = {
  enabled: true,     // false করলে ভয়েস বন্ধ
  pitch: 1.6,        // 0.1–2; বেশি = চিকন ও মজার কণ্ঠ
  rate: 1.05,        // কথা বলার গতি
  laughs: 5,         // কথার পরে কতবার "হা হা" শোনাবে
  laughPitch: 1.9,   // হাসির পিচ (আরও চিকন)
  laughRate: 1.25,   // হাসির গতি
  gap: 5.5,          // ভয়েস পরীর চলে যাওয়ার দৃশ্যের ওপর দিয়েই শোনা যাবে; dogsong শুরুর এত সেকেন্ড আগে ভয়েস চালু হবে
};

// ---------- সিনেমাটিক শেষের সেটিংস ----------
const ENDING = {
  peeLength: 9,                     // কুকুর কত সেকেন্ড প্রশ্রাব করবে (আগে গানের পুরো দৈর্ঘ্য ধরে চলত)
  fadeOut: 4.5,                     // প্রশ্রাব শেষ হওয়ার পর কত সেকেন্ডে সব কিছু আস্তে আস্তে কালো হয়ে অদৃশ্য হবে
  textRise: 2.5,                    // "to be continue" কত সেকেন্ড ধরে উঠে আসবে
  text: "to be continue",           // শেষে যে লেখাটা উঠবে
};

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

// সিনেমাটিক শেষ: প্রশ্রাব শেষ হলে সব কিছু ধীরে ধীরে কালো হয়ে অদৃশ্য হয়,
// তারপর কালোর ওপর "to be continue" উঠে আসে (dogsong তখনো চলতে থাকে)
function drawEnding(ctx, t) {
  if (t <= PEE_END) return;
  const black = phase(t, PEE_END, PEE_END + ENDING.fadeOut);
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${black})`;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  const riseStart = PEE_END + ENDING.fadeOut - 0.4;
  const p = phase(t, riseStart, riseStart + ENDING.textRise);
  if (p > 0) {
    const since = t - riseStart;
    // একদম শেষের দিকে লেখাটা আস্তে করে মিলিয়ে গিয়ে কালোয় শেষ হবে
    const out = phase(t, TOTAL_T - 1.5, TOTAL_T);
    ctx.globalAlpha = p * (1 - out);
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
  // ভয়েস ("best choice" + হাসি) যতক্ষণ চলছে দৃশ্য প্রথম লেখার (t=20) জায়গায় অপেক্ষা করে;
  // ভয়েস শেষ হলেই লেখা ওঠা শুরু ও dogsong বাজা শুরু
  const voiceHold = voicePending ? 1e6 : VOICE_HOLD;
  if (t > WORDS[0].from) t = WORDS[0].from + Math.max(t - WORDS[0].from - voiceHold, 0);

  drawBackground(ctx, canvas.width, canvas.height);
  drawFireworks(ctx, t);
  ctx.globalAlpha = 1 - phase(t, 8, 9) + phase(t, 20, 21);

  const shrink = phase(t, DOG_START, DOG_START + 5);
  const k = mix(1, 110 / B_HEIGHT, shrink);

  const bW = letterB.width * (B_HEIGHT / letterB.height);
  const bEndX = canvas.width / 2 - 410;
  const x = mix(bEndX, 300, shrink);
  const y = mix(360, 595, shrink);
  drawLetterB(ctx, letterB, x, y, bW * k, B_HEIGHT * k, time);
  drawWind(ctx, bEndX, 360, time);
  drawWord(WORDS[0].text, x, y, k, phase(t, WORDS[0].from, WORDS[0].to));

  if (t > 3) {
    const rise = phase(t, 3, 5);
    const bend = phase(t, 5, 7.5);
    const cX = bEndX + bW / 2 + 170;
    const straightY = GROUND_Y - BRUSH_LENGTH / 2 + BRUSH_LENGTH * (1 - rise);
    const nowX = mix(cX, 480, shrink);
    const nowY = mix(mix(straightY, 360, bend), 595, shrink);

    ctx.save();
    if (rise < 1) {
      ctx.beginPath();
      ctx.rect(0, 0, canvas.width, GROUND_Y);
      ctx.clip();
    }
    ctx.translate(nowX, nowY);
    ctx.scale(k, k);
    ctx.translate(Math.sin(time * 40), Math.cos(time * 33) * 0.7); // হালকা কাঁপুনি
    ctx.rotate(Math.sin(time * 35) * 0.006);
    drawBrush(ctx, 0, 0, bend);
    drawMayo(ctx, time, OFFSET + 7.5);
    ctx.restore();

    drawWord(WORDS[1].text, nowX, nowY, k, phase(t, WORDS[1].from, WORDS[1].to));
    drawSoil(ctx, cX, GROUND_Y, (t - 3) / 1.5);
  }

  ctx.globalAlpha = 1;
  drawFairyScene(ctx, t);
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

// গানের ভেতরে এখনকার অবস্থান (at) আর মোট দৈর্ঘ্য (dur) অনুযায়ী ভলিউম
function trackVolume(at, dur) {
  const fadeIn = Math.min(AUDIO.fadeIn, dur / 3);
  const fadeOut = Math.min(AUDIO.fadeOut, dur / 3);
  let v = 1;
  if (at < fadeIn) v = Math.min(v, smooth(at / fadeIn));
  const left = dur - at;                       // গান শেষ হতে আর কত বাকি
  if (left < fadeOut) v = Math.min(v, smooth(left / fadeOut));
  return v;
}

// কোন গান কখন শুরু: [অডিও, টাইমলাইনে শুরুর সময়]
function tracks() {
  return [[music, 0], [song, C_START], [sSong, S_START], [dogSong, DOG_SONG_START]];
}

function syncMusic() {
  tracks().forEach(([audio, from]) => {
    if (audio === dogSong && voicePending) {   // ভয়েস ("best choice" + হাসি) এখনো চলছে — dogsong পরে
      if (!audio.paused) audio.pause();
      audio.volume = 0;
      return;
    }
    const dur = audio.duration || 0;
    const at = current - from;
    // গান নিজে থেকে শেষ (ended) না হওয়া পর্যন্ত পুরোটা বাজবে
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

// ---------- ভয়েস: লেখা উঠলেই মজার কণ্ঠে পড়ে শোনায় ----------
let WORD_TIME = 0;   // প্রথম লেখাটা কোন সেকেন্ডে উঠবে (গান লোড হওয়ার পর হিসাব হয়)

function pickVoice() {
  if (!("speechSynthesis" in window)) return null;
  const en = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
  return en.find(v => /natural|neural|online/i.test(v.name))
      || en.find(v => /google/i.test(v.name))
      || en.find(v => /zira|aria|jenny|samantha|female/i.test(v.name))
      || en[0] || null;
}

// ভয়েসের জন্য অপেক্ষা: ভয়েস ("best choice" + হাসি) যতক্ষণই লাগুক, শেষ হলেই dogsong শুরু হবে
let BASE_DOG_START = 0;   // ভয়েসের অপেক্ষা ছাড়া dogsong-এর স্বাভাবিক শুরুর সময়
let BASE_TOTAL = 0;
let VOICE_HOLD = 0;       // ভয়েসের জন্য দৃশ্য কত সেকেন্ড অতিরিক্ত অপেক্ষা করল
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
  if (!SPEECH.enabled || !("speechSynthesis" in window)) return;
  const text = WORDS.map(w => w.text).join(" ").trim();
  if (!text) return;
  speechSynthesis.cancel();

  // ভয়েস চলাকালীন দৃশ্য প্রথম লেখার জায়গায় অপেক্ষা করবে, dogsong শুরু হবে না
  voicePending = true;
  clearTimeout(voiceTimer);
  voiceTimer = setTimeout(() => { if (voicePending) finishVoice(); }, 8000);  // onend না এলে নিরাপত্তা

  const list = [makeUtterance(text, SPEECH.pitch, SPEECH.rate)];   // লেখাগুলো চিকন/মজার কণ্ঠে
  for (let i = 0; i < SPEECH.laughs; i++) {                        // তারপর হাসি: "হা হা হা..."
    const long = i % 2 === 1;
    list.push(makeUtterance(long ? "ha ha ha ha" : "ha ha ha",
        SPEECH.laughPitch + (i % 3) * 0.08,
        SPEECH.laughRate + (i % 2) * 0.12));
  }
  list[list.length - 1].onend = finishVoice;   // শেষ হাসিটা শেষ হলেই
  list.forEach(u => speechSynthesis.speak(u));
}

// ভয়েস শেষ: হাসি শেষ হওয়ার পরেই dogsong শুরু
function finishVoice() {
  if (!voicePending) return;
  voicePending = false;
  clearTimeout(voiceTimer);
  const at = playing ? (performance.now() - startTime) / 1000 : current;
  applyVoiceHold(at - BASE_DOG_START);   // ভয়েস দ্রুত শেষ হলে 0 → আগের মতোই BASE_DOG_START-এ গান
}

function stopSpeech() {
  if (voicePending) {
    voicePending = false;
    clearTimeout(voiceTimer);
    applyVoiceHold(0);
  }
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
  if (prev < WORD_TIME && current >= WORD_TIME) speakWords();
  show();
  if (current < TOTAL) frameId = requestAnimationFrame(tick);
  else pause();
}

function play() {
  if (current >= TOTAL) current = 0;
  if (current < WORD_TIME) {           // শুরু থেকে/ভয়েসের আগে থেকে চালালে আগের অপেক্ষার হিসাব রিসেট
    voicePending = false;
    clearTimeout(voiceTimer);
    applyVoiceHold(0);
  }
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
  [letterB, backgroundImage, brushImage, sImage, fairyImage, dogSitImage,
   dogWalkImage, dogWalk2Image, dogPeeImage].map(img => img.decode())
)
  .then(() => Promise.all([music, song, sSong, dogSong].map(ready)))
  .then(() => {
    prepareSprites();
    prepareDog();
    EXTRA = Math.max((song.duration || 5) - 5 + AUDIO.pad, 0);
    EXTRA2 = Math.max((sSong.duration || 12) - 12 + AUDIO.pad, 0);
    S_START = OFFSET + 8 + EXTRA;
    BASE_DOG_START = OFFSET + 20 + EXTRA + EXTRA2;   // পরী মিলিয়ে যাওয়ার পর লেখা ওঠার জায়গা; ভয়েস শেষ হলেই dogsong
    BASE_TOTAL = OFFSET + EXTRA + EXTRA2 + 20 + (dogSong.duration || 0) + 2;   // dogsong পুরোটা + ২ সেকেন্ড
    WORD_TIME = OFFSET + WORDS[0].from + EXTRA + EXTRA2 - SPEECH.gap;   // ভয়েস শুরু পরীর চলে যাওয়ার দৃশ্যের ওপর, dogsong-এর আগে
    PEE_END = DOG_START + 5.5 + ENDING.peeLength;   // কুকুর কখন প্রশ্রাব করা শেষ করবে (আগে 20 + গানের দৈর্ঘ্য ছিল)
    applyVoiceHold(0);   // DOG_SONG_START, TOTAL, TOTAL_T, bar.max সব সেট (ভয়েসের অপেক্ষা ০ ধরে)
    playBtn.addEventListener("click", () => (playing ? pause() : play()));
    let resumeAfterScrub = false;
    bar.addEventListener("input", () => {
      // স্লাইডার টানার সময় থেমে যায়, কিন্তু ছেড়ে দিলে নিজে থেকেই আবার চালু হবে
      if (playing) {
        pause();
        resumeAfterScrub = true;
      }
      current = Number(bar.value);
      if (current < WORD_TIME) {
        voicePending = false;
        clearTimeout(voiceTimer);
        applyVoiceHold(0);
      }
      show();
    });
    bar.addEventListener("change", () => {
      if (resumeAfterScrub && current < TOTAL) play();
      resumeAfterScrub = false;
    });
    show();
  })
  .catch(error => alert("এরর: " + error.message));
