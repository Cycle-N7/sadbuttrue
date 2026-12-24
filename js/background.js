
function drawBackground(ctx, width, height) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#a8d8ea");
  sky.addColorStop(1, "#fdf6e3");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
}
