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
let TOTAL = 180;

let startTime = null;
let frameId = null;
let current = 0;
let playing = false;

const letterB = new Image();
letterB.src = "images/b.png";
const dropImage = new Image();
dropImage.src = "images/drop.png";
const music = new Audio("assets/bsong.mp3");
const song = new Audio("assets/csong.mp3");
const sSong = new Audio("assets/ssong.mp3");
const dogSong = new Audio("assets/dogsong.mp3");
const bcAudio = new Audio("assets/bc.mp3");

// ---------- গান ও শেষের সেটিংস ----------
const AUDIO = { fadeIn: 0.8, fadeOut: 0.4, pad: 1.5 };
const ENDING = {
  peeLength: 16,   // পুরো dogsong শোনাতে চাইলে 34 দিন
  fade: 3,        // সিনেমাটিকভাবে কালো হওয়ার সময়
  black: 5,       // কালো স্ক্রিন
  text: "To be continued",
};

// সব সময় আগে থেকে হিসাব করা হয়, তাই টাইমলাইন টানলে বা রেকর্ড করলে ঠিক থাকে
let BC_START = 0;
let DOG_START = 1000;
let DOG_SONG_START = 1000;
let PEE_END = 1000;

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
  ctx.font = "bold 64px 'Hind Siliguri', sans-serif";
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

// সিনেমাটিক শেষ: ওপর-নিচ থেকে কালো পর্দা নামবে, তারপর লেখা
function drawEnding(ctx, t) {
  if (t <= PEE_END) return;
  const p = phase(t, PEE_END, PEE_END + ENDING.fade);
  const { width, height } = ctx.canvas;
  ctx.save();
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, width, (height / 2) * p);
  ctx.fillRect(0, height - (height / 2) * p, width, (height / 2) * p);
  ctx.globalAlpha = p;
  ctx.fillRect(0, 0, width, height);

  const q = phase(t, PEE_END + ENDING.fade + 0.3, PEE_END + ENDING.fade + 1.8);
  ctx.globalAlpha = q;
  ctx.fillStyle = "#fff6d5";
  ctx.font = "bold 64px 'Comic Sans MS', cursive";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(255, 220, 130, 0.6)";
  ctx.shadowBlur = 20;
  ctx.fillText(ENDING.text, width / 2, height / 2 + 30 * (1 - q));
  ctx.restore();
}

const INTRO_DUR = 4; // Intro-র সময় ৪ সেকেন্ড

function drawIntro(ctx, t) {
  const { width, height } = ctx.canvas;
  const centerX = width / 2;
  const centerY = height / 2;

  ctx.fillStyle = "#1e1e24"; // ব্যাকগ্রাউন্ড কালার
  ctx.fillRect(0, 0, width, height);

  if (t < 1.5) {
    // ফোঁটা উপর থেকে নিচে পড়ছে (0 - 1.5s)
    const y = phase(t, 0, 1.5) * (centerY - 50);
    const size = 60; // ফোঁটার আকার
    ctx.drawImage(dropImage, centerX - size / 2, y - size / 2, size, size);
  } else if (t < 3.5) {
    // Splash ইফেক্ট শুরু (1.5 - 3.5s)
    const p = phase(t, 1.5, 3.5);
    ctx.strokeStyle = "#87ceeb";
    ctx.lineWidth = 15 * (1 - p);

    // একাধিক রিং বা ঢেউ তৈরি করা
    for(let i=0; i<3; i++) {
        ctx.beginPath();
        ctx.arc(centerX, centerY, p * (100 + i * 100), 0, Math.PI * 2);
        ctx.stroke();
    }
  } else {
    // পুরো স্ক্রিনে ছড়িয়ে পড়া ও Fade out (3.5 - 4s)
    const p = phase(t, 3.5, 4);
    ctx.fillStyle = "#87ceeb";
    ctx.globalAlpha = 1 - p;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
  }
}

function render(time) {
  NOW = time;
  let t = time - OFFSET;

  if (t < INTRO_DUR) {
    drawIntro(ctx, t);
    return;
  }

  t -= INTRO_DUR;

  if (t > 8) t = 8 + Math.max(t - 8 - EXTRA, 0);
  if (t > 13) t = 13 + Math.max(t - 13 - EXTRA2, 0);

  ctx.globalAlpha = 1;
  drawBackground(ctx, canvas.width, canvas.height);
  drawFireworks(ctx, t);

  // S-এর সময় B ও C অদৃশ্য, পরী চলে গেলে আবার দৃশ্যমান
  // csong শেষ (S_START) হওয়ার সাথে সাথে fade out এবং s ভেসে উঠবে
  ctx.globalAlpha = 1 - phase(t, 8, 9) + phase(t, S_START, S_START + 1);

  const shrink = phase(t, DOG_START, DOG_START + 5);
  const k = mix(1, 110 / B_HEIGHT, shrink);
  const bW = letterB.width * (B_HEIGHT / letterB.height);
  const bEndX = canvas.width / 2 - 410;
  const x = mix(bEndX, 300, shrink);
  const y = mix(360, 595, shrink);
  drawLetterB(ctx, letterB, x, y, bW * k, B_HEIGHT * k, time);
  drawWind(ctx, bEndX, 360, time);
  drawWord("বোকা", x, y, k, phase(t, S_START, S_START + 1));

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
    ctx.translate(Math.sin(time * 40), Math.cos(time * 33) * 0.7);
    ctx.rotate(Math.sin(time * 35) * 0.006);
    drawBrush(ctx, 0, 0, bend);
    drawMayo(ctx, time, OFFSET + 7.5);
    ctx.restore();

    drawWord("চোদা", nowX, nowY, k, phase(t, S_START + 1, S_START + 2));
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

// [গান, কখন শুরু, কখন শেষ, fade in, fade out]
function tracks() {
  return [
    [music, INTRO_DUR, AUDIO.fadeIn, AUDIO.fadeOut],
    [song, C_START, AUDIO.fadeIn, AUDIO.fadeOut],
    [sSong, S_START, AUDIO.fadeIn, AUDIO.fadeOut],
    [bcAudio, BC_START, 0.05, 0.1],
    [dogSong, DOG_SONG_START, AUDIO.fadeIn, 2],
  ].map(([audio, from, fadeIn, fadeOut]) => {
    const end = Math.min(from + (audio.duration || 0), TOTAL);
    return { audio, from, end, fadeIn, fadeOut };
  });
}

function syncMusic() {
  tracks().forEach(({ audio, from, end, fadeIn, fadeOut }) => {
    const on = playing && current >= from && current < end - 0.05;
    if (!on) {
      if (!audio.paused) audio.pause();
      return;
    }
    audio.volume = Math.min(smooth((current - from) / fadeIn), smooth((end - current) / fadeOut));
    if (audio.paused) {
      audio.currentTime = current - from;
      audio.play().catch(() => {});
    }
  });
}

function show() {
  render(current);
  bar.value = current;
  label.textContent = `${format(current)} / ${format(TOTAL)}`;
  syncMusic();
}

function tick(now) {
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
  syncMusic();
}

const ready = audio => new Promise(done => {
  if (audio.readyState >= 1) return done();
  audio.addEventListener("loadedmetadata", done);
  audio.addEventListener("error", done);
  setTimeout(done, 4000);
});

function buildTimeline() {
  EXTRA = Math.max((song.duration || 5) - 5 + AUDIO.pad, 0);
  EXTRA2 = Math.max((sSong.duration || 12) - 12 + AUDIO.pad, 0);
  const shift = OFFSET + EXTRA + EXTRA2 + INTRO_DUR;
  const bcTime = (bcAudio.duration || 4.5) + 0.3;
  S_START = OFFSET + 8 + EXTRA + INTRO_DUR;
  BC_START = shift + 20;               // পরী চলে যাওয়ার মুহূর্ত
  DOG_START = 20 + bcTime + INTRO_DUR;             // bc.mp3 শেষে কুকুর হাঁটবে
  DOG_SONG_START = shift + DOG_START - INTRO_DUR;
  PEE_END = DOG_START + 5.5 + ENDING.peeLength;
  TOTAL = shift + PEE_END + ENDING.fade + ENDING.black;
  bar.max = TOTAL;
}

Promise.all(
  [letterB, dropImage, backgroundImage, brushImage, sImage, fairyImage, dogSitImage,
   dogWalkImage, dogWalk2Image, dogPeeImage].map(img => img.decode())
)
  .then(() => Promise.all([music, song, sSong, dogSong, bcAudio].map(ready)))
  .then(() => {
    prepareSprites();
    prepareDog();
    buildTimeline();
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
