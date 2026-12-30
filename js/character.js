const brushImage = new Image();
brushImage.src = "images/c.png";

// c.png-এর ভেতরে ব্রাশটা যেখানে আছে (চারপাশের ফাঁকা অংশ বাদ)
const SRC = { x: 476, y: 198, w: 382, h: 1604 };

const BRUSH_LENGTH = 520;
const C_ANGLE = (260 * Math.PI) / 180; // কতটা বাঁকবে
const SLICES = 200;

// bend: 0 = সোজা, 1 = C । (cx, cy) = আকৃতির মাঝখান
function drawBrush(ctx, cx, cy, bend) {
  const ds = BRUSH_LENGTH / SLICES;
  const sh = SRC.h / SLICES;
  const parts = [];
  let x = 0, y = 0;

  for (let i = 0; i < SLICES; i++) {
    const turn = C_ANGLE * bend * ((i + 0.5) / SLICES - 0.5);
    const dir = -Math.PI / 2 + turn;
    const dx = Math.cos(dir) * ds, dy = Math.sin(dir) * ds;
    parts.push({ x: x + dx / 2, y: y + dy / 2, turn });
    x += dx;
    y += dy;
  }

  const xs = parts.map(p => p.x), ys = parts.map(p => p.y);
  const midX = (Math.min(...xs) + Math.max(...xs)) / 2;
  const midY = (Math.min(...ys) + Math.max(...ys)) / 2;
  const w = SRC.w * (BRUSH_LENGTH / SRC.h);

  parts.forEach((p, i) => {
    ctx.save();
    ctx.translate(cx + p.x - midX, cy + p.y - midY);
    ctx.rotate(p.turn);
    // জোড়ার ফাঁক ঢাকতে টুকরোগুলো একটু ওপর-নিচে মিশে থাকে
    const extra = 2;
    const srcExtra = extra * (sh / ds);
    ctx.drawImage(
      brushImage,
      SRC.x, SRC.y + SRC.h - (i + 1) * sh - srcExtra, SRC.w, sh + srcExtra,
      -w / 2, -ds / 2 - extra, w, ds + extra
    );
    ctx.restore();
  });
}

// মাটির কণা
function drawSoil(ctx, x, y, t) {
  if (t <= 0 || t >= 1) return;
  ctx.fillStyle = "#6b4a2b";
  for (let i = 0; i < 18; i++) {
    const side = (i - 8.5) * 12;
    const jump = 60 + (i % 5) * 22;
    ctx.beginPath();
    ctx.arc(x + side * t * 1.5, y - jump * 4 * t * (1 - t), 3 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}
// b.png-এর চারটা অংশ (০ থেকে ১ অনুপাতে সীমানা)
const B_PARTS = [
  { start: 1, end: 7, dx: 0, dy: -600, rot: 0,
    poly: [[0,0],[.243,0],[.243,1],[.12,1],[.12,.3],[0,.3]] },
  { start: 8, end: 14, dx: 0, dy: -600, rot: 0,
    poly: [[.243,0],[.36,0],[.36,1],[.243,1]] },
  { start: 15, end: 21, dx: 550, dy: -180, rot: 0.8,
    poly: [[.36,0],[1,0],[1,.49],[.36,.49]] },
  { start: 22, end: 27, dx: 550, dy: 160, rot: -0.8,
    poly: [[.36,.49],[1,.49],[1,1],[.36,1]] },
];

function drawLetterB(ctx, img, x, y, w, h, t) {
  if (t >= 27) {
    ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
    return;
  }
  B_PARTS.forEach(part => {
    const p = phase(t, part.start, part.end);
    if (p === 0) return;
    const off = 1 - p;
    ctx.save();
    ctx.globalAlpha = Math.min(p * 3, 1);
    ctx.translate(x + part.dx * off, y + part.dy * off + Math.sin(t * 3) * 30 * off);
    ctx.rotate(part.rot * off);
    ctx.beginPath();
    part.poly.forEach(([px, py]) => ctx.lineTo((px - 0.5) * w, (py - 0.5) * h));
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  });
}

// বাতাস ও ঝরা পাতা
function drawWind(ctx, x, y, t) {
  const alpha = phase(t, 27, 28) - phase(t, 32, 34.5);
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha * 0.7;
  ctx.strokeStyle = "white";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.setLineDash([90, 160]);
  ctx.lineDashOffset = -t * 260;
  [-130, -30, 80, 160].forEach(dy => {
    ctx.beginPath();
    ctx.moveTo(x - 260, y + dy);
    ctx.bezierCurveTo(x - 90, y + dy - 50, x + 90, y + dy + 50, x + 260, y + dy);
    ctx.stroke();
  });
  ctx.globalAlpha = alpha;
  for (let i = 0; i < 30; i++) {
    const p = (t * 0.2 + i * 0.137) % 1;
    ctx.save();
    ctx.translate(x - 260 + 520 * p,
                  y - 220 + ((i * 73) % 300) + 140 * p + Math.sin(t * 2 + i) * 18);
    ctx.rotate(t * 2 + i);
    ctx.fillStyle = i % 2 ? "#6fae2e" : "#a8d44a";
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.quadraticCurveTo(0, -9, 13, 0);
    ctx.quadraticCurveTo(0, 9, -13, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
// ব্রাশের মাথা থেকে মেয়োনিজ (C-এর নিজস্ব জায়গা ধরে আঁকা)
// ব্রাশের মাথার সামনে থেকে গড়িয়ে পড়া মেয়োনিজ
function drawMayo(ctx, time, start) {
  const spread = phase(time, start, start + 3);
  if (spread === 0) return;

  ctx.save();
  ctx.fillStyle = "#fffaf0";
  ctx.shadowColor = "rgba(120, 90, 40, 0.4)";
  ctx.shadowBlur = 6;

  // মাথার সামনের গায়ে লেগে থাকা সস
  ctx.beginPath();
  ctx.ellipse(90, -108, 14 * spread, 26 * spread, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // একটার পর একটা ফোঁটা: আগে গড়াবে, তারপর পড়বে
  for (let i = 0; i < 6; i++) {
    const q = (time * 0.35 + i / 6) % 1;
    let x, y, r = 10;
    if (q < 0.55) {
      const p = q / 0.55;
      x = curve(92, 118, 88, p);
      y = curve(-125, -90, -45, p);
      r = 6 + 6 * p;
    } else {
      const p = (q - 0.55) / 0.45;
      x = 88;
      y = -45 + 270 * p * p;
      r = 10 * (1 - p * 0.5);
    }
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.75 * spread, r * 1.3 * spread, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
