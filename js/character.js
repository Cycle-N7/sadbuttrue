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
