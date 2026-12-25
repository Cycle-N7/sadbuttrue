const canvas = document.getElementById("screen");
const ctx = canvas.getContext("2d");

const DURATION = 3000;  // ৩ সেকেন্ড
const B_HEIGHT = 300;   // B ছোট-বড় করতে এটা বদলান
let startTime = null;
let frameId = null;

const letterB = new Image();
letterB.src = "images/b.png";

function drawLetterB(x, y) {
  const w = letterB.width * (B_HEIGHT / letterB.height);
  ctx.drawImage(letterB, x - w / 2, y - B_HEIGHT / 2, w, B_HEIGHT);
}

function animate(time) {
  if (startTime === null) startTime = time;

  const progress = Math.min((time - startTime) / DURATION, 1);
  const eased = 1 - Math.pow(1 - progress, 3);

  const bWidth = letterB.width * (B_HEIGHT / letterB.height);
  const startX = -bWidth / 2;      // স্ক্রিনের ঠিক বাইরে
  const endX = canvas.width / 2;   // মাঝখানে
  const x = startX + (endX - startX) * eased;

  drawBackground(ctx, canvas.width, canvas.height);
  drawLetterB(x, canvas.height / 2);

  if (progress < 1) frameId = requestAnimationFrame(animate);
}

function play() {
  cancelAnimationFrame(frameId);
  startTime = null;
  frameId = requestAnimationFrame(animate);
}

// দুটো ছবি লোড হওয়ার পর শুরু হবে
Promise.all([letterB.decode(), backgroundImage.decode()])
  .then(() => {
    document.getElementById("playBtn").addEventListener("click", play);
    play();
  })
  .catch(() => alert("ছবি পাওয়া যায়নি। images ফোল্ডার ও ফাইলের নাম দেখুন।"));
