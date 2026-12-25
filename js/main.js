const canvas = document.getElementById("screen");
const ctx = canvas.getContext("2d");

const B_HEIGHT = 300;
const GROUND_Y = 630; // ব্রাশ যেখান থেকে বের হবে
let startTime = null;
let frameId = null;

const letterB = new Image();
letterB.src = "images/b.png";

// start থেকে end সেকেন্ডের মধ্যে ০ থেকে ১
function phase(t, start, end) {
  const p = Math.min(Math.max((t - start) / (end - start), 0), 1);
  return p * p * (3 - 2 * p); // মসৃণ শুরু ও শেষ
}

function animate(time) {
  if (startTime === null) startTime = time;
  const t = (time - startTime) / 1000;

  drawBackground(ctx, canvas.width, canvas.height);
  drawFireworks(ctx, t);

  // B: ০-৩ সেকেন্ড
  const bW = letterB.width * (B_HEIGHT / letterB.height);
  const bEndX = canvas.width / 2 - 150;
  const bX = -bW / 2 + (bEndX + bW / 2) * phase(t, 0, 3);
  ctx.drawImage(letterB, bX - bW / 2, 360 - B_HEIGHT / 2, bW, B_HEIGHT);

  // ব্রাশ: ৩-৫ সেকেন্ডে ওঠে, ৫-৭.৫ সেকেন্ডে C হয়
  if (t > 3) {
    const rise = phase(t, 3, 5);
    const bend = phase(t, 5, 7.5);
    const cX = bEndX + bW / 2 + 170;
    const straightY = GROUND_Y - BRUSH_LENGTH / 2 + BRUSH_LENGTH * (1 - rise);
    const y = straightY + (360 - straightY) * bend;

    ctx.save();
    if (rise < 1) {
      ctx.beginPath();
      ctx.rect(0, 0, canvas.width, GROUND_Y); // মাটির নিচের অংশ লুকানো
      ctx.clip();
    }
    drawBrush(ctx, cX, y, bend);
    ctx.restore();

    drawSoil(ctx, cX, GROUND_Y, (t - 3) / 1.5);
  }

  drawFairyScene(ctx, t);
  if (t < 20) frameId = requestAnimationFrame(animate);
}

function play() {
  cancelAnimationFrame(frameId);
  startTime = null;
  frameId = requestAnimationFrame(animate);
}

Promise.all([letterB.decode(), backgroundImage.decode(), brushImage.decode(), sImage.decode(), fairyImage.decode()])
  .then(() => {
    prepareSprites();
    document.getElementById("playBtn").addEventListener("click", play);
    play();
  })
  .catch(() => alert("ছবি পাওয়া যায়নি। images ফোল্ডার ও ফাইলের নাম দেখুন।"));
