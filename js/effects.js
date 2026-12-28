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

function drawPee(ctx, t, start, end, ox, oy) {
  if (t < start + 0.3) return;
  const spread = phase(t, start + 0.8, end - 0.8); // C কতটা ভিজেছে
  const flowing = t < end - 0.3;
  const cx = 480, cy = 595, R = 42;                // C-এর মাঝখান ও মাপ
  const from = Math.PI * 1.67, to = Math.PI * 0.33;
  const tip = from - (from - to) * spread;

  ctx.save();
  ctx.lineCap = "round";

  // নিচে জমা পানি
  ctx.fillStyle = "rgba(100, 200, 240, 0.8)";
  ctx.beginPath();
  ctx.ellipse(490, 652, 70 * spread, 10 * spread, 0, 0, Math.PI * 2);
  ctx.fill();

  if (spread > 0) {
    // C-এর গা ভেজা
    ctx.strokeStyle = "rgba(110, 205, 245, 0.45)";
    ctx.lineWidth = 30;
    ctx.beginPath();
    ctx.arc(cx, cy, R, from, tip, true);
    ctx.stroke();

    // গা বেয়ে নামা পানির রেখা
    ctx.strokeStyle = "rgba(220, 245, 255, 0.9)";
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 12]);
    ctx.lineDashOffset = flowing ? t * 90 : 0;
    [-9, 0, 9].forEach(d => {
      ctx.beginPath();
      ctx.arc(cx, cy, R + d, from, tip, true);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // ঝরে পড়া ফোঁটা
    ctx.fillStyle = "#7fd0f2";
    for (let i = 0; i < 9; i++) {
      const a = from - (from - to) * (i / 8);
      if (a < tip) continue;
      const fall = (t * 1.6 + i * 0.37) % 1;
      const x = cx + Math.cos(a) * (R + 12);
      const y = cy + Math.sin(a) * (R + 12);
      ctx.beginPath();
      ctx.ellipse(x, y + (650 - y) * fall * fall, 2.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (flowing) {
    // মূল ধারা: কুকুর থেকে C-এর মাথায়
    const reach = phase(t, start + 0.3, start + 0.8);
    const tx = 488, ty = 550;
    const stream = (width, color, dash) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.lineDashOffset = -t * 220;
      ctx.beginPath();
      for (let i = 0; i <= 30; i++) {
        const p = (i / 30) * reach;
        ctx.lineTo(curve(ox, (ox + tx) / 2, tx, p),
                   curve(oy, ty - 50, ty, p) + Math.sin(p * 20 - t * 25) * 1.5);
      }
      ctx.stroke();
    };
    stream(7, "rgba(90, 185, 235, 0.85)", []);
    stream(2.5, "#e8faff", [10, 9]);

    // ছিটকানো ফোঁটা
    if (reach === 1) {
      ctx.fillStyle = "#aee4fa";
      for (let i = 0; i < 14; i++) {
        const p = (t * 2.5 + i / 14) % 1;
        const side = (i % 2 ? 1 : -1) * (10 + (i % 5) * 7);
        ctx.beginPath();
        ctx.arc(tx + side * p, ty - 60 * p * (1 - p) + 25 * p * p, 3 * (1 - p), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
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
    const w = dogPee.width * (PEE_H / dogPee.height);
  drawPee(ctx, t, peeStart, peeEnd,
          x - w / 2 + 0.2 * w, 640 - PEE_H + 0.69 * PEE_H);
}
