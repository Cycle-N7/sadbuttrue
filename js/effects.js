const sImage = new Image();
sImage.src = "images/s.png";
const fairyFrames = [1, 2, 3, 4].map(n => {
  const img = new Image();
  img.src = `images/fairy${n}.png`;
  return img;
});
// main.js যাতে চারটা ছবিই লোড হওয়ার অপেক্ষা করে
const fairyImage = { decode: () => Promise.all(fairyFrames.map(i => i.decode())) };

const FAIRY_FACES_RIGHT = true; // ছবির পরী বামমুখী হলে false করুন
const S_POS = { x: 860, y: 300 };
let sSprite, fairySprite;

// ছবির চারপাশের স্বচ্ছ ফাঁকা অংশ কেটে ফেলে
function trim(img) {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height).data;
  let x1 = c.width, y1 = c.height, x2 = 0, y2 = 0;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (data[(y * c.width + x) * 4 + 3] > 20) {
        x1 = Math.min(x1, x); x2 = Math.max(x2, x);
        y1 = Math.min(y1, y); y2 = Math.max(y2, y);
      }
    }
  }
  const out = document.createElement("canvas");
  out.width = x2 - x1 + 1;
  out.height = y2 - y1 + 1;
  out.getContext("2d").drawImage(c, -x1, -y1);
  return out;
}

function prepareSprites() {
  sSprite = trim(sImage);
}

function drawSprite(ctx, img, x, y, h, alpha, flip, glow) {
  const w = img.width * (h / img.height);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.shadowColor = "#fff6a0";
  ctx.shadowBlur = glow;
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

// আকাশ অন্ধকার ও আতসবাজি (অক্ষরের পেছনে)
function drawFireworks(ctx, t) {
  const shade = phase(t, 10.5, 11) - phase(t, 13, 14);
  ctx.fillStyle = `rgba(10, 15, 50, ${0.45 * shade})`;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  const bursts = [
    [11.0, 860, 260, "#ffd23f"],
    [11.5, 740, 170, "#ff5d8f"],
    [12.0, 950, 180, "#5ef2ff"],
    [12.5, 850, 330, "#ffffff"],
  ];
  bursts.forEach(([start, x, y, color]) => {
    const p = (t - start) / 1.3;
    if (p <= 0 || p >= 1) return;
    const r = 170 * (1 - Math.pow(1 - p, 3));
    ctx.save();
    ctx.globalAlpha = 1 - p;
    ctx.fillStyle = ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const d = r * (i % 2 ? 1 : 0.65);
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d + 60 * p * p, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

// বাঁকা পথে চলা
function curve(a, b, c, p) {
  return (1 - p) * (1 - p) * a + 2 * (1 - p) * p * b + p * p * c;
}

// যেকোনো সময়ে পরী কোথায় থাকবে
function fairyPos(t) {
  const grabY = S_POS.y - 100;
  let x, y, scale = 1;
  if (t < 15) {
    const p = phase(t, 13, 15);
    x = curve(-150, 700, S_POS.x, p);
    y = curve(120, -40, grabY, p);
  } else {
    const p = phase(t, 15, 20);
    x = curve(S_POS.x, 700, 250, p);
    y = curve(grabY, 20, 180, p);
    scale = 1 - 0.92 * p;
  }
  // ডানার প্রতি ঝাপটায় একটু ওপরে-নিচে
  y += Math.sin((t * Math.PI * 2) / 0.6) * 12 * scale;
  return { x, y, scale };
}

// পরীর পেছনে ঝিকিমিকি আলোর রেখা
function drawTrail(ctx, t, alpha) {
  ctx.save();
  ctx.fillStyle = "#fff3a8";
  ctx.shadowColor = "#ffd84d";
  ctx.shadowBlur = 10;
  for (let i = 1; i <= 30; i++) {
    const past = t - i * 0.04;
    if (past < 13) break;
    const f = fairyPos(past);
    const x = f.x + Math.sin(i * 12.9) * 35 * f.scale;
    const y = f.y + (50 + Math.cos(i * 7.3) * 35 + i) * f.scale;
    ctx.globalAlpha = alpha * (1 - i / 31) * (0.6 + 0.4 * Math.sin(t * 15 + i));
    ctx.beginPath();
    ctx.arc(x, y, (2 + (i % 3) * 1.5) * f.scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// S এবং পরী
function drawFairyScene(ctx, t) {
  if (t < 8 || t >= 20) return;
  const f = fairyPos(t);
  const alpha = 1 - phase(t, 18, 20);

  // S
  let sx = S_POS.x, sy = S_POS.y;
  if (t >= 15) {
    const g = phase(t, 15, 15.4);
    sx += (f.x - sx) * g;
    sy += (f.y + 100 * f.scale - sy) * g;
  }
  const sAlpha = t < 15 ? phase(t, 8, 10) : alpha;
  const glow = t > 10 ? 20 + 15 * Math.sin(t * 9) : 0;
  drawSprite(ctx, sSprite, sx, sy, 240 * f.scale, sAlpha, false, glow);

  // চকমকে তারা
  if (t > 10 && t < 15) {
    ctx.fillStyle = "#fffbe0";
    [[-90, -100], [95, -60], [-80, 90], [85, 105]].forEach(([dx, dy], i) => {
      const r = 18 * Math.max(0, Math.sin(t * 6 + i * 1.7));
      const x = sx + dx, y = sy + dy;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.quadraticCurveTo(x, y, x, y + r);
      ctx.quadraticCurveTo(x, y, x - r, y);
      ctx.quadraticCurveTo(x, y, x, y - r);
      ctx.fill();
    });
  }

  if (t > 13) {
    drawTrail(ctx, t, alpha);
    const order = [0, 1, 2, 3, 2, 1];
    const frame = order[Math.floor(t / 0.1) % order.length];
    drawSprite(ctx, fairyFrames[frame], f.x, f.y, 255 * f.scale, alpha, false, 0);
  }
}
const dogSitImage = new Image();
dogSitImage.src = "images/dogsit.png";
const dogWalkImage = new Image();
dogWalkImage.src = "images/dogwalk.png";
const dogWalk2Image = new Image();
dogWalk2Image.src = "images/dogwalk2.png";

let dogSit, dogWalk, dogWalk2;

function prepareDog() {
  dogSit = trim(dogSitImage);
  dogWalk = trim(dogWalkImage);
  dogWalk2 = trim(dogWalk2Image);
}

// পাথর ও তার নিচের ঘাসের সীমানা
const ROCK = [
  [952, 600], [960, 570], [975, 550], [1002, 536], [1037, 536],
  [1065, 545], [1090, 566], [1107, 590], [1112, 618], [1115, 720], [940, 720]
];

// পাথরটা আবার আঁকা, যাতে কুকুর তার আড়ালে থাকে
function drawRock(ctx, t) {
  ctx.save();
  ctx.beginPath();
  ROCK.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath();
  ctx.clip();
  drawBackground(ctx, ctx.canvas.width, ctx.canvas.height);
  // আতসবাজির সময় পাথরও আকাশের মতো অন্ধকার হবে
  const shade = phase(t, 10.5, 11) - phase(t, 13, 14);
  ctx.fillStyle = `rgba(10, 15, 50, ${0.45 * shade})`;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

const dogPeeImage = new Image();
dogPeeImage.src = "images/dogpee.png";
let dogPee;

const PEE_FLIP = false; // কুকুরের তোলা পা C-এর উল্টো দিকে থাকলে true করুন
const PEE_H = 210;      // ছবির উচ্চতা

function drawPee(ctx, t, start, end) {
  // নিচে জমা পানি
  const size = phase(t, start + 0.5, end);
  if (size > 0) {
    ctx.fillStyle = "rgba(240, 210, 40, 0.7)";
    ctx.beginPath();
    ctx.ellipse(510, 650, 55 * size, 9 * size, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (t < start + 0.3 || t > end - 0.3) return;

  // ধারা: (600, 575) থেকে C (515, 605) পর্যন্ত
  ctx.fillStyle = "#f5d327";
  for (let i = 0; i < 40; i++) {
    const p = (i / 40 + t * 2) % 1;
    ctx.beginPath();
    ctx.arc(curve(600, 560, 515, p), curve(575, 540, 605, p), 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDog(ctx, t) {
  if (!dogPee) dogPee = trim(dogPeeImage);

  const walkEnd = DOG_START + 5;
  const peeStart = walkEnd + 0.5;
  const peeEnd = peeStart + 3.5;
  const walking = t > DOG_START && t < walkEnd;
  const peeing = t >= peeStart && t < peeEnd;
  const p = Math.min(Math.max((t - DOG_START) / 5, 0), 1);
  const x = 1060 - 400 * p;

  let img = dogSit, h = 220, bob = 0, flip = true;

  if (walking) {
    const step = Math.floor((t - DOG_START) / 0.25) % 2;
    img = step === 0 ? dogWalk : dogWalk2;
    h = 200;
    bob = step * 4;
  } else if (peeing) {
    img = dogPee;
    h = PEE_H;
    flip = PEE_FLIP;
  } else if (t >= walkEnd) {
    img = dogWalk2;
    h = 200;
  }

  drawSprite(ctx, img, x, 640 - h / 2 - bob, h, 1, flip, 0);
  drawRock(ctx, t);
  drawPee(ctx, t, peeStart, peeEnd);
}
