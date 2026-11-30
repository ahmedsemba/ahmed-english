(() => {
  const STREAM_URL = "https://service.webvideocore.net/CL1olYogIrDWvwqiIKK7eCxOS4PStqG9DuEjAr2ZjZQtvS3d4y9r0cvRhvS17SGN/a_7a4vuubc6mo8.m3u8";
  const audio = document.getElementById("radioAudio");
  const playBtn = document.getElementById("radioPlayBtn");
  const playIcon = document.getElementById("radioPlayIcon");
  const playText = document.getElementById("radioPlayText");
  const status = document.getElementById("radioStatus");
  const volume = document.getElementById("radioVolume");
  const volumeValue = document.getElementById("radioVolumeValue");
  let hls = null;
  let started = false;

  audio.volume = Number(volume.value) / 100;

  // Android/Chrome lock-screen media controls (where supported).
  const mediaSession = ("mediaSession" in navigator) ? navigator.mediaSession : null;
  if (mediaSession) {
    try {
      if ("MediaMetadata" in window) {
        mediaSession.metadata = new MediaMetadata({
          title: "إذاعة القرآن الكريم من القاهرة",
          artist: "البث الإذاعي المباشر",
          album: "منصة مستر أحمد السيد"
        });
      }
      mediaSession.setActionHandler("play", () => {
        if (audio.paused) startRadio();
      });
      mediaSession.setActionHandler("pause", () => audio.pause());
      mediaSession.setActionHandler("stop", () => stopRadio());
    } catch (_) { /* Some browsers expose only part of Media Session. */ }
  }

  function updateMediaPlaybackState(state) {
    if (!mediaSession) return;
    try { mediaSession.playbackState = state; } catch (_) {}
  }

  function setStatus(message) { status.textContent = message; }
  function setPlaying(playing) {
    playIcon.textContent = playing ? "Ⅱ" : "▶";
    playText.textContent = playing ? "إيقاف الإذاعة" : "تشغيل الإذاعة";
    playBtn.setAttribute("aria-label", playing ? "إيقاف الإذاعة" : "تشغيل الإذاعة");
    updateMediaPlaybackState(playing ? "playing" : (started ? "paused" : "none"));
  }
  function clearHls() {
    if (hls) { hls.destroy(); hls = null; }
  }
  async function startRadio() {
    if (audio.paused && started) {
      try { await audio.play(); setPlaying(true); setStatus("يتم تشغيل إذاعة القرآن الكريم الآن"); }
      catch (_) { setStatus("تعذر استكمال التشغيل. اضغط تشغيل مرة أخرى."); }
      return;
    }
    setStatus("جارٍ الاتصال بالبث المباشر...");
    playBtn.disabled = true;
    try {
      if (window.Hls && Hls.isSupported()) {
        clearHls();
        hls = new Hls({enableWorker:true, lowLatencyMode:true, backBufferLength:30});
        hls.loadSource(STREAM_URL);
        hls.attachMedia(audio);
        hls.on(Hls.Events.MANIFEST_PARSED, async () => {
          try { await audio.play(); started = true; setPlaying(true); setStatus("إذاعة القرآن الكريم تعمل الآن"); }
          catch (_) { setStatus("اضغط تشغيل للسماح ببدء الصوت."); }
          playBtn.disabled = false;
        });
        hls.on(Hls.Events.ERROR, (_, data) => {
          if (data && data.fatal) {
            clearHls();
            started = false;
            setPlaying(false);
            setStatus("تعذر الاتصال بالبث حاليًا. حاول مرة أخرى بعد قليل.");
            playBtn.disabled = false;
          }
        });
      } else if (audio.canPlayType("application/vnd.apple.mpegurl")) {
        audio.src = STREAM_URL;
        await audio.play();
        started = true;
        setPlaying(true);
        setStatus("إذاعة القرآن الكريم تعمل الآن");
        playBtn.disabled = false;
      } else {
        setStatus("المتصفح لا يدعم تشغيل البث المباشر. جرّب متصفحًا آخر.");
        playBtn.disabled = false;
      }
    } catch (_) {
      setStatus("تعذر تشغيل الإذاعة. تحقق من الإنترنت ثم حاول مرة أخرى.");
      playBtn.disabled = false;
    }
  }
  function stopRadio() {
    audio.pause();
    clearHls();
    audio.removeAttribute("src");
    audio.load();
    started = false;
    updateMediaPlaybackState("none");
    setPlaying(false);
    setStatus("تم إيقاف الإذاعة");
  }
  playBtn.addEventListener("click", () => {
    if (!audio.paused || (started && !audio.ended)) stopRadio();
    else startRadio();
  });
  volume.addEventListener("input", () => {
    audio.volume = Number(volume.value) / 100;
    volumeValue.value = volume.value + "%";
    volumeValue.textContent = volume.value + "%";
  });
  audio.addEventListener("playing", () => { setPlaying(true); setStatus("إذاعة القرآن الكريم تعمل الآن"); });
  audio.addEventListener("pause", () => { if (started) setPlaying(false); });
  audio.addEventListener("play", () => updateMediaPlaybackState("playing"));
  audio.addEventListener("error", () => { if (started) setStatus("حدثت مشكلة في استقبال البث. حاول إعادة التشغيل."); });
})();
