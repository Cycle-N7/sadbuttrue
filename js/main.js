
const canvas = document.getElementById("screen");
const ctx = canvas.getContext("2d");

const DURATION = 3000; // B মাঝখানে আসতে ৩ সেকেন্ড
let startTime = null;
let frameId = null;

function drawLetterB(x, y) {
  ctx.fillStyle = "#3b3b4f";
  ctx.font = "bold 240px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("B", x, y);
}

function animate(time) {
  if (startTime === null) startTime = time;

  const progress = Math.min((time - startTime) / DURATION, 1);
  const eased = 1 - Math.pow(1 - progress, 3); // শেষে ধীরে থামবে

  const startX = -150;             // স্ক্রিনের বাইরে বামে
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

document.getElementById("playBtn").addEventListener("click", play);
play();
