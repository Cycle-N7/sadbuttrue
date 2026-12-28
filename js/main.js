const canvas = document.getElementById("screen");
const ctx = canvas.getContext("2d");

const B_HEIGHT = 300;
const GROUND_Y = 630;
let startTime = null;
let frameId = null;

const letterB = new Image();
letterB.src = "images/b.png";

function phase(t, start, end) {
  const p = Math.min(Math.max((t - start) / (end - start), 0), 1);
  return p * p * (3 - 2 * p);
}

const mix = (a, b, p) => a + (b - a) * p;

const DOG_START = 23; // কুকুর কখন হাঁটা শুরু করবে

// লেখা নিচ থেকে ভেসে উঠবে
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

function render(t) {

  drawBackground(ctx, canvas.width, canvas.height);
  drawFireworks(ctx, t);

  const shrink = phase(t, DOG_START, DOG_START + 5);
  const k = mix(1, 110 / B_HEIGHT, shrink);

  // B
  const bW = letterB.width * (B_HEIGHT / letterB.height);
  const bEndX = canvas.width / 2 - 410;
  const x = mix(mix(-bW / 2, bEndX, phase(t, 0, 3)), 300, shrink);
  const y = mix(360, 595, shrink);
  ctx.drawImage(letterB, x - (bW * k) / 2, y - (B_HEIGHT * k) / 2, bW * k, B_HEIGHT * k);
  drawWord("best", x, y, k, phase(t, 20, 21.5));

  // C (ব্রাশ)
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
    drawBrush(ctx, 0, 0, bend);
    ctx.restore();

    drawWord("choice", nowX, nowY, k, phase(t, 21.5, 23));
    drawSoil(ctx, cX, GROUND_Y, (t - 3) / 1.5);
  }

  drawFairyScene(ctx, t);
  drawDog(ctx, t);

}
const TOTAL = DOG_START + 11; // ভিডিওর মোট সময় (সেকেন্ড)
let current = 0;
let playing = false;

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

function show() {
  render(current);
  bar.value = current;
  label.textContent = `${format(current)} / ${format(TOTAL)}`;
}

function tick(now) {
  current = Math.min((now - startTime) / 1000, TOTAL);
  show();
  if (current < TOTAL) frameId = requestAnimationFrame(tick);
  else pause();
}

function play() {
  if (current >= TOTAL) current = 0;
  playing = true;
  playBtn.textContent = "⏸ Pause";
  startTime = performance.now() - current * 1000;
  frameId = requestAnimationFrame(tick);
}

function pause() {
  playing = false;
  playBtn.textContent = "▶ Play";
  cancelAnimationFrame(frameId);
}

Promise.all(
    [letterB, backgroundImage, brushImage, sImage, fairyImage, dogSitImage, dogWalkImage, dogWalk2Image, dogPeeImage]
    .map(img => img.decode())
)
  .then(() => {
    prepareSprites();
    prepareDog();
    playBtn.addEventListener("click", () => (playing ? pause() : play()));
    bar.addEventListener("input", () => {
      pause();
      current = Number(bar.value);
      show();
    });
    play();
  })
  .catch(() => alert("ছবি পাওয়া যায়নি। images ফোল্ডার ও ফাইলের নাম দেখুন।"));
