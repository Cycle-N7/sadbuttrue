const backgroundImage = new Image();
backgroundImage.src = "images/background.png";

// ছবি না টেনে পুরো স্ক্রিন ভরবে (বাড়তি অংশ কেটে যাবে)
function drawBackground(ctx, width, height) {
  const scale = Math.max(
    width / backgroundImage.width,
    height / backgroundImage.height
  );
  const w = backgroundImage.width * scale;
  const h = backgroundImage.height * scale;
  ctx.drawImage(backgroundImage, (width - w) / 2, (height - h) / 2, w, h);
}
