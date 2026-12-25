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

function animate(time) {
  if (startTime === null) startTime = time;
  const t = (time - startTime) / 1000;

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
    const nowX = mix(cX, 660, shrink);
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

  if (t < DOG_START + 6) frameId = requestAnimationFrame(animate);
}
function play() {
  cancelAnimationFrame(frameId);
  startTime = null;
  frameId = requestAnimationFrame(animate);
}

Promise.all(
    [letterB, backgroundImage, brushImage, sImage, fairyImage, dogSitImage, dogWalkImage, dogWalk2Image]
    .map(img => img.decode())
)
  .then(() => {
    prepareSprites();
    prepareDog();
    document.getElementById("playBtn").addEventListener("click", play);
    play();
  })
  .catch(() => alert("ছবি পাওয়া যায়নি। images ফোল্ডার ও ফাইলের নাম দেখুন।"));
