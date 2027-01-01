const sImage = new Image();
sImage.src = "images/s.png";
const fairyFrames = [1, 2, 3, 4].map(n => {
  const img = new Image();
  img.src = `images/fairy${n}.png`;
  return img;
});
const fairyImage = { decode: () => Promise.all(fairyFrames.map(i => i.decode())) };
const dogSitImage = new Image();
dogSitImage.src = "images/dogsit.png";
const dogWalkImage = new Image();
dogWalkImage.src = "images/dogwalk.png";
const dogWalk2Image = new Image();
dogWalk2Image.src = "images/dogwalk2.png";
const dogPeeImage = new Image();
dogPeeImage.src = "images/dogpee.png";

const S_POS = { x: 860, y: 300 };
const PEE_FLIP = false;
const PEE_H = 210;
let sSprite, dogSit, dogWalk, dogWalk2, dogPee;

// ---------- সাহায্যকারী ----------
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

function prepareDog() {
  dogSit = trim(dogSitImage);
  dogWalk = trim(dogWalkImage);
  dogWalk2 = trim(dogWalk2Image);
  dogPee = trim(dogPeeImage);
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

function curve(a, b, c, p) {
  return (1 - p) * (1 - p) * a + 2 * (1 - p) * p * b + p * p * c;
}

// ০ থেকে ১-এর মধ্যে স্থির "এলোমেলো" সংখ্যা
function rand(n) {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
}

function star(ctx, x, y, r, color) {
  if (r <= 0) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

// ---------- আতশবাজি ----------
function nightShade(t) {
  return 0.55 * (phase(t, 8, 9) - phase(t, 19, 20));
}

function drawFireworks(ctx, t) {
  ctx.fillStyle = `rgba(10, 15, 50, ${nightShade(t)})`;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  const visible = phase(t, 8, 9) - phase(t, 19, 20);
  if (visible <= 0) return;
  const colors = ["#ffd23f", "#ff5d8f", "#5ef2ff", "#ffffff", "#9dff6b", "#c89bff"];
  const latest = Math.floor((NOW - S_START) / 0.45);

  for (let id = Math.max(latest - 3, 0); id <= latest; id++) {
    const p = (NOW - S_START - id * 0.45) / 1.6;
    if (p < 0 || p >= 1) continue;
    const x = 80 + rand(id + 1) * 1120;
    const y = 80 + rand(id + 50) * 250;
    const r = (110 + rand(id + 9) * 90) * (1 - Math.pow(1 - p, 3));
    const color = colors[id % colors.length];
    ctx.save();
    ctx.globalAlpha = (1 - p) * visible;
    ctx.fillStyle = ctx.strokeStyle = ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2;
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2;
      const d = r * (i % 2 ? 1 : 0.6);
      const px = x + Math.cos(a) * d;
      const py = y + Math.sin(a) * d + 60 * p * p;
      ctx.beginPath();
      ctx.moveTo(px - Math.cos(a) * d * 0.18, py - Math.sin(a) * d * 0.18);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// ---------- S এবং পরী ----------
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
  y += Math.sin((t * Math.PI * 2) / 0.6) * 12 * scale;
  return { x, y, scale };
}

function drawTrail(ctx, t, alpha) {
  ctx.save();
  ctx.shadowColor = "#ffd84d";
  ctx.shadowBlur = 10;
  for (let i = 1; i <= 40; i++) {
    const past = t - i * 0.04;
    if (past < 13) break;
    const f = fairyPos(past);
    ctx.globalAlpha = alpha * (1 - i / 41);
    star(ctx,
      f.x + Math.sin(i * 12.9) * 40 * f.scale,
      f.y + (50 + Math.cos(i * 7.3) * 35 + i) * f.scale,
      (5 + (i % 3) * 3) * f.scale * (0.7 + 0.3 * Math.sin(NOW * 15 + i)),
      "#fff3a8");
  }
  ctx.restore();
}

// S-এর পেছনে ঘুরন্ত আলোর রশ্মি
function drawRays(ctx, x, y, size, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(NOW * 0.5);
  const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 210 * size);
  glow.addColorStop(0, `rgba(255, 235, 140, ${0.7 * alpha})`);
  glow.addColorStop(1, "rgba(255, 235, 140, 0)");
  ctx.fillStyle = glow;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 210 * size, a, a + 0.18);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- পরী দুই হাতে S ধরবে ----------
// fairy ছবির (476×476) ভেতরে দুই হাতের সীমানা, কাঁধ আর কতটা ঘুরবে
const FAIRY_H = 300;
const ARMS = [
  { shoulder: [200, 215], turn: -50,
    poly: [[198,202],[165,222],[142,235],[135,250],[137,259],[126,265],[123,272],[108,285],[112,294],[125,292],[141,283],[156,287],[167,281],[180,278],[192,262],[211,240],[213,224]] },
  { shoulder: [288, 220], turn: 53,
    poly: [[286,204],[320,220],[346,235],[355,250],[362,262],[372,265],[380,275],[369,281],[355,276],[344,281],[333,273],[319,270],[301,253],[283,234],[281,216]] },
];

function tracePoly(ctx, poly) {
  poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

// hold: 0 = হাত ছড়ানো, 1 = সামনে S ধরা। carried হলো হাতের পেছনে আঁকার ফাংশন
function drawFairy(ctx, img, f, alpha, hold, carried) {
  const k = (FAIRY_H * f.scale) / 476;
  const toFrame = () => {
    ctx.translate(f.x, f.y);
    ctx.scale(k, k);
    ctx.translate(-238, -238);
  };

  // হাত বাদে পরীর শরীর
  ctx.save();
  toFrame();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = "#fff6a0";
  ctx.shadowBlur = 25 + 18 * Math.sin(NOW * 12);
  ARMS.forEach(arm => {
    ctx.beginPath();
    ctx.rect(-50, -50, 576, 576);
    tracePoly(ctx, arm.poly);
    ctx.clip("evenodd");
  });
  ctx.drawImage(img, 0, 0, 476, 476);
  ctx.restore();

  if (carried) carried();

  // হাত দুটো সবার সামনে
  ARMS.forEach(({ shoulder: [sx, sy], turn, poly }) => {
    ctx.save();
    toFrame();
    ctx.globalAlpha = alpha;
    ctx.translate(sx, sy);
    ctx.rotate((turn * hold * Math.PI) / 180);
    ctx.translate(-sx, -sy);
    ctx.beginPath();
    tracePoly(ctx, poly);
    ctx.clip();
    ctx.drawImage(img, 0, 0, 476, 476);
    ctx.restore();
  });
}

function drawFairyScene(ctx, t) {
  if (t < 8 || t >= 20) return;
  const f = fairyPos(t);
  const alpha = 1 - phase(t, 18, 20);
  const hold = phase(t, 15, 15.5);
  const k = (FAIRY_H * f.scale) / 476;

  // S নিজের জায়গা থেকে পরীর বুকের সামনে চলে আসে
  const sx = mix(S_POS.x, f.x + (248 - 238) * k, hold);
  const sy = mix(S_POS.y + Math.sin(NOW * 2) * 10, f.y + (305 - 238) * k, hold);
  const sh = mix(240 * (1 + 0.06 * Math.sin(NOW * 6)), 170 * k, hold);
  const sAlpha = t < 15 ? phase(t, 8, 10) : alpha;

  const drawS = () =>
    drawSprite(ctx, sSprite, sx, sy, sh, sAlpha, false,
               (30 + 20 * Math.sin(NOW * 9)) * (1 - 0.6 * hold));

  drawRays(ctx, sx, sy, f.scale * (1 - 0.35 * hold), sAlpha);

  // S-এর চারপাশে ঘুরন্ত তারা
  ctx.save();
  ctx.globalAlpha = sAlpha;
  for (let i = 0; i < 10; i++) {
    const a = NOW * 1.5 + (i / 10) * Math.PI * 2;
    star(ctx,
      sx + Math.cos(a) * 130 * f.scale,
      sy + Math.sin(a) * 150 * f.scale,
      18 * f.scale * Math.abs(Math.sin(NOW * 5 + i * 1.7)),
      "#fffbe0");
  }
  ctx.restore();

  if (t <= 13) {
    drawS();
    return;
  }

  drawTrail(ctx, t, alpha);
  const order = [0, 1, 2, 3, 2, 1];
  const frame = order[Math.floor(t / 0.1) % order.length];
  drawFairy(ctx, fairyFrames[frame], f, alpha, hold, hold > 0 ? drawS : null);
  if (hold === 0) drawS(); // আসার সময় পরী S-এর পেছনে

  // পরীর গায়ে চিকমিক
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let i = 0; i < 16; i++) {
    star(ctx,
      f.x + (rand(i) - 0.5) * 250 * f.scale,
      f.y + (rand(i + 30) - 0.5) * 260 * f.scale,
      16 * f.scale * Math.sin(NOW * 7 + i * 2.3),
      "#ffffff");
  }
  ctx.restore();
}

// ---------- পাথর ও কুকুর ----------
const ROCK = [
  [952, 600], [960, 570], [975, 550], [1002, 536], [1037, 536],
  [1065, 545], [1090, 566], [1107, 590], [1112, 618], [1115, 720], [940, 720]
];

function drawRock(ctx, t) {
  ctx.save();
  ctx.beginPath();
  ROCK.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath();
  ctx.clip();
  drawBackground(ctx, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = `rgba(10, 15, 50, ${nightShade(t)})`;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

function drawPee(ctx, t, start, end, ox, oy) {
  if (t < start + 0.3) return;
  const spread = phase(t, start + 0.8, end - 0.8);
  const flowing = t < end - 0.3;
  const cx = 480, cy = 595, R = 42;
  const from = Math.PI * 1.67, to = Math.PI * 0.33;
  const tip = from - (from - to) * spread;

  ctx.save();
  ctx.lineCap = "round";
  ctx.fillStyle = "rgba(100, 200, 240, 0.8)";
  ctx.beginPath();
  ctx.ellipse(490, 652, 70 * spread, 10 * spread, 0, 0, Math.PI * 2);
  ctx.fill();

  if (spread > 0) {
    ctx.strokeStyle = "rgba(110, 205, 245, 0.45)";
    ctx.lineWidth = 30;
    ctx.beginPath();
    ctx.arc(cx, cy, R, from, tip, true);
    ctx.stroke();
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
  }

  if (flowing) {
    const reach = phase(t, start + 0.3, start + 0.8);
    const tx = 488, ty = 550;
    const stream = (width, color, dash) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.lineDashOffset = -t * 90;
      ctx.beginPath();
      for (let i = 0; i <= 30; i++) {
        const p = (i / 30) * reach;
        ctx.lineTo(curve(ox, (ox + tx) / 2, tx, p), curve(oy, ty - 50, ty, p));
      }
      ctx.stroke();
    };
    stream(7, "rgba(90, 185, 235, 0.85)", []);
    stream(2.5, "#e8faff", [10, 9]);
  }
  ctx.restore();
}

// বসা কুকুরের চোখের পলক, জিহবা আর শ্বাস (মাপগুলো dogsit.png অনুযায়ী)
const dogCanvas = document.createElement("canvas");
const EYES = [[654, 193, 47, 58], [793, 173, 31, 44]]; // x, y, চওড়া, উঁচু
const TONGUE = [[752, 392], [795, 388], [840, 386], [860, 425], [863, 458], [840, 478], [800, 474], [778, 432]];

function livingDog(time) {
  const c = dogCanvas;
  c.width = dogSit.width;
  c.height = dogSit.height;
  const g = c.getContext("2d");
  g.drawImage(dogSit, 0, 0);

  // হাঁপানোর সাথে জিহবা লম্বা-ছোট
  const pant = (Math.sin(time * 11) + 1) / 2;
  g.save();
  g.translate(810, 390);
  g.scale(1, 1 + 0.22 * pant);
  g.translate(-810, -390);
  g.beginPath();
  TONGUE.forEach(([x, y]) => g.lineTo(x, y));
  g.closePath();
  g.clip();
  g.drawImage(dogSit, 0, 0);
  g.restore();

  // প্রতি ৩ সেকেন্ডে চোখের পলক
  const q = time % 3;
  const shut = q < 0.25 ? Math.sin((q / 0.25) * Math.PI) : 0;
  if (shut > 0.05) {
    EYES.forEach(([x, y, rx, ry]) => {
      const lid = y - ry + 2 * ry * shut;
      g.save();
      g.beginPath();
      g.ellipse(x, y, rx, ry, -0.1, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = "#d38033";
      g.fillRect(x - rx, y - ry - 5, 2 * rx, lid - y + ry + 5);
      g.strokeStyle = "#4a1d0a";
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(x - rx, lid - 8);
      g.quadraticCurveTo(x, lid + 10, x + rx, lid - 8);
      g.stroke();
      g.restore();
    });
  }
  return c;
}

function drawDog(ctx, t) {
  const walkEnd = DOG_START + 5;
  const peeStart = walkEnd + 0.5;
  const walking = t > DOG_START && t < walkEnd;
  const p = Math.min(Math.max((t - DOG_START) / 5, 0), 1);
  const x = 1060 - 400 * p;
  let img = dogSit, h = 220, bob = 0, tilt = 0, flip = true;

  if (walking) {
    const step = Math.floor((t - DOG_START) / 0.25) % 2;
    img = step === 0 ? dogWalk : dogWalk2;
    h = 200;
    bob = Math.abs(Math.sin(t * Math.PI * 2)) * 8;  // হালকা লাফ (আগে 35 ছিল)
    tilt = Math.sin(t * Math.PI * 2) * 0.04;        // হালকা দোল (আগে 0.18 ছিল)
  } else if (t >= peeStart && t < PEE_END) {
    img = dogPee;
    h = PEE_H;
    flip = PEE_FLIP;
  } else if (t >= walkEnd) {
    img = dogWalk2;
    h = 200;
  }

  ctx.save();
  ctx.translate(x, 640 - bob);
  ctx.rotate(tilt);
  if (img === dogSit) {
    img = livingDog(NOW);
    ctx.scale(1, 1 + 0.015 * Math.sin(NOW * 5)); // শ্বাস-প্রশ্বাস
  }
  drawSprite(ctx, img, 0, -h / 2, h, 1, flip, 0);
  ctx.restore();

  drawRock(ctx, t);
  const w = dogPee.width * (PEE_H / dogPee.height);
  drawPee(ctx, t, peeStart, PEE_END,
          x - w / 2 + 0.2 * w, 640 - PEE_H + 0.69 * PEE_H);
}
