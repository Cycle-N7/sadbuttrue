// ---------- ভিডিও ডাউনলোড (MP4) ----------
// "⬇ Download MP4" বাটন চাপলে পুরো ভিডিওটা শুরু থেকে শেষ পর্যন্ত রিয়েল-টাইমে রেকর্ড হয়
// (canvas + গানের শব্দ একসাথে), তারপর ফাইলটা ডাউনলোড হয়ে যায়।
(function () {
  const controls = document.querySelector(".controls");
  const dlBtn = document.createElement("button");
  dlBtn.id = "dlBtn";
  dlBtn.textContent = "⬇ Download MP4";
  controls.appendChild(dlBtn);

  // আগে MP4 (H.264 + AAC), না পারলে WebM
  const MIME_CANDIDATES = [
    'video/mp4;codecs="avc1.42E01E,mp4a.40.2"',
    'video/mp4;codecs="avc1.42001E,mp4a.40.2"',
    'video/mp4;codecs="avc1.4D401E,mp4a.40.2"',
    "video/mp4",
    'video/webm;codecs="vp9,opus"',
    'video/webm;codecs="vp8,opus"',
    "video/webm",
  ];

  function pickMime() {
    if (!window.MediaRecorder) return null;
    for (const m of MIME_CANDIDATES) {
      if (MediaRecorder.isTypeSupported(m)) return m;
    }
    return null;
  }

  function b64ToArrayBuffer(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  // টাইমলাইনের সাথে মিলিয়ে গানগুলো Web Audio-তে সাজানো (রেকর্ডিংয়ের শব্দ এই স্ট্রিম থেকেই আসে)
  function scheduleSongs(actx, dest, t0, buffers) {
    const list = [
      [buffers.b, 0],
      [buffers.c, C_START],
      [buffers.s, S_START],
      [buffers.d, DOG_SONG_START],
    ];
    list.forEach(([buf, from]) => {
      if (!buf) return;
      const dur = buf.duration;
      const fi = Math.min(AUDIO.fadeIn, dur / 3);
      const fo = Math.min(AUDIO.fadeOut, dur / 3);
      const s = t0 + from;

      const src = actx.createBufferSource();
      src.buffer = buf;

      const g = actx.createGain();
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(1, s + fi);          // ধীরে জোরে
      g.gain.setValueAtTime(1, s + dur - fo);
      g.gain.linearRampToValueAtTime(0, s + dur);         // শেষে ধীরে নিঃশব্দ

      src.connect(g);
      g.connect(dest);                 // রেকর্ডিংয়ে যাবে
      g.connect(actx.destination);     // রেকর্ডিংয়ের সময় স্পিকারেও শোনা যাবে
      src.start(s);
      src.stop(s + dur + 0.05);
    });
  }

  async function download() {
    if (window.__exporting) return;
    const mime = pickMime();
    if (!mime) {
      alert("এই ব্রাউজারে ভিডিও রেকর্ড করা যাচ্ছে না। Chrome বা Edge-এর নতুন ভার্সন ব্যবহার করো।");
      return;
    }
    if (typeof SONG_DATA === "undefined") {
      alert("js/songs.js ফাইলটা পাওয়া যাচ্ছে না, তাই শব্দসহ রেকর্ড করা যাবে না।");
      return;
    }

    window.__exporting = true;
    pause();                       // প্রিভিউ চললে থামাও
    voicePending = false;          // ভয়েস ছাড়া (রেকর্ডিংয়ে ভয়েস আসে না) স্বাভাবিক টাইমলাইন
    applyVoiceHold(0);
    bar.disabled = true;
    dlBtn.disabled = true;
    dlBtn.textContent = "⏳ রেকর্ড হচ্ছে… 0%";

    const isMp4 = mime.startsWith("video/mp4");
    const actx = new (window.AudioContext || window.webkitAudioContext)();
    await actx.resume();

    const buffers = {};
    for (const k of ["b", "c", "s", "d"]) {
      buffers[k] = await actx.decodeAudioData(b64ToArrayBuffer(SONG_DATA[k]));
    }

    const dest = actx.createMediaStreamDestination();
    const t0 = actx.currentTime + 0.25;
    scheduleSongs(actx, dest, t0, buffers);

    const stream = canvas.captureStream(30);
    dest.stream.getAudioTracks().forEach(tr => stream.addTrack(tr));

    const chunks = [];
    const rec = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 8_000_000,
      audioBitsPerSecond: 192_000,
    });
    rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    const finished = new Promise(resolve => { rec.onstop = resolve; });

    render(0);
    rec.start(1000);

    // অডিওর ঘড়ি ধরে ধরে ফ্রেম আঁকা (ঠিক টাইমলাইন অনুযায়ী)
    await new Promise(resolve => {
      function frame() {
        const elapsed = actx.currentTime - t0;
        const tt = Math.min(Math.max(elapsed, 0), TOTAL);
        render(tt);
        dlBtn.textContent = `⏳ রেকর্ড হচ্ছে… ${Math.round((tt / TOTAL) * 100)}%`;
        if (elapsed >= TOTAL) return resolve();
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });

    rec.stop();
    await finished;

    const blob = new Blob(chunks, { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "best-choice." + (isMp4 ? "mp4" : "webm");
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15000);

    stream.getTracks().forEach(tr => tr.stop());
    actx.close();

    bar.disabled = false;
    dlBtn.disabled = false;
    dlBtn.textContent = "⬇ Download MP4";
    window.__exporting = false;
    show();
  }

  dlBtn.addEventListener("click", download);
})();
