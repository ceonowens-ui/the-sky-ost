/* stats-track-test.js · 測試頁（test-play.html）用的匿名統計埋點（2026-12-05，從 stats-track.js S3 複製）
 * 跟正式版只差兩件事（補 12/04 改版後 BEFORE THE SKY 漏記播放次數）：
 *   1. 每一個 new Audio() 都接上（原本只接第一個 = THE SKY 主播放器；BEFORE THE SKY 用第二個播放器，所以沒記到）
 *   2. 認歌時兩張專輯都查（原本只查 ALBUM_CONFIG = 正在開的那張）
 * 送到同一個 the-sky-stats Worker，格式不變。正式站 index.html 仍用 stats-track.js（等「轉正」）。 */
(function () {
  "use strict";
  var EP = "https://the-sky-stats.anthonywen0693.workers.dev/ev";
  if (/[?&](tune|t267|t264)=/.test(location.search)) return;   /* 調版面／預覽模式不算使用 */
  var OA = window.Audio;
  window.Audio = function (src) { var a = (src === undefined) ? new OA() : new OA(src); hookAudio(a); return a; };   /* 12/05 測試：每個播放器都接（音效認不出歌名就不記） */   /* B335T：原本把 new Audio(src) 的 src 丟掉 → LUCKY 音效、SIGNAL 語音在 test.html 播不出來（UI/UX 補抓） */
  window.Audio.prototype = OA.prototype;

  var sid = "";
  try { sid = localStorage.getItem("sky:stats:sid") || ""; if (!sid) { sid = "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); localStorage.setItem("sky:stats:sid", sid); } } catch (e) { sid = "s" + Math.random().toString(36).slice(2, 12); }
  var ua = navigator.userAgent, dev = /iPhone|iPad|iPod/.test(ua) ? "ios" : /Android/.test(ua) ? "android" : /Mobile/.test(ua) ? "mobile" : "desktop";
  var pwa = !!(navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches));
  var build = "";
  var queue = [], NAMES = { player: "PLAY", mood: "SIGNAL", merch: "SHOP", purchase: "OWN", lucky: "LUCKY", gallery: "GALLERY" };

  function push(e) { e.at = Date.now(); queue.push(e); if (queue.length >= 40) flush(); }
  function flush() {
    if (!queue.length) return;
    if (!build) { var b = document.getElementById("__build"); build = b ? b.textContent.trim() : ""; }
    var body = JSON.stringify({ sid: sid, dev: dev, pwa: pwa, build: build, ev: queue.splice(0, 60) });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(EP, new Blob([body], { type: "text/plain" }))) return;
    } catch (e) {}
    try { fetch(EP, { method: "POST", body: body, headers: { "content-type": "text/plain" }, keepalive: true, mode: "cors", credentials: "omit" }).catch(function () {}); } catch (e) {}
  }

  /* ---- 分頁停留與每次使用時間（每秒數一次，只算畫面看得到的時候） ---- */
  var curTab = null, tabSecs = 0, sessSecs = 0;
  function activeTab() { var s = document.querySelector(".screen.active"); return s ? (NAMES[s.id.replace(/^screen-/, "")] || s.id) : null; }
  function tick() {
    if (document.visibilityState !== "visible") return;
    var t = activeTab(); if (!t) return;
    if (t !== curTab) { closeTab(); curTab = t; tabSecs = 0; }
    tabSecs++; sessSecs++;
  }
  function closeTab() { if (curTab && tabSecs > 0) push({ t: "tab", name: curTab, secs: tabSecs, n: 1 }); tabSecs = 0; }
  setInterval(tick, 1000);
  setInterval(function () { if (queue.length) flush(); }, 45000);

  function endSession() {
    closeTab(); closePlay(false);
    if (sessSecs > 0) { push({ t: "session", secs: sessSecs, n: 1 }); sessSecs = 0; }
    flush();
  }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") endSession(); });
  window.addEventListener("pagehide", endSession);
  push({ t: "open", n: 1 });

  /* ---- 播放：哪首歌、聽了幾秒、有沒有聽完、30 秒試聽 ---- */
  var cur = null;
  function albums() {   /* 12/05 測試：兩張專輯都查（index.html 頂層 const ALBUM_LIBRARY） */
    var L = null; try { L = ALBUM_LIBRARY; } catch (e) {}
    var out = [], main = window.ALBUM_CONFIG || {};
    out.push(main);
    if (L) Object.keys(L).forEach(function (k) { if (L[k] && L[k] !== main) out.push(L[k]); });
    return out;
  }
  function trackOf(src) {
    var cfg = window.ALBUM_CONFIG || {}, tracks = cfg.tracks || [];
    var s = ""; try { s = decodeURIComponent(src || ""); } catch (e) { s = src || ""; }
    var PV = window.SKY_PREVIEW || {};   /* B295T：三首試聽各自記 */
    for (var pn in PV) { if (PV[pn] && PV[pn].src && s.indexOf(PV[pn].src) >= 0) { var pt = null; for (var q = 0; q < tracks.length; q++) if (String(tracks[q].n) === String(pn)) pt = tracks[q]; return { t: "preview", album: cfg.albumId || "the-sky", track: Number(pn), name: (pt ? pt.title : "#" + pn) + " (30s)" }; } }
    if (/im-sorry-30s/.test(s)) return { t: "preview", album: cfg.albumId || "the-sky", track: 1, name: "I'm Sorry (30s)" };
    var all = albums();
    for (var k = 0; k < all.length; k++) {
      var c = all[k] || {}, ts = c.tracks || [];
      for (var i = 0; i < ts.length; i++) {
        var tr = ts[i], pp = tr.protectedPath, ap = tr.audioPath;
        if ((pp && s.indexOf(pp) >= 0) || (ap && s.indexOf(ap.replace(/^\.?\//, "")) >= 0)) return { t: "play", album: c.albumId || "", track: tr.n, name: tr.title || "" };
      }
    }
    return null;
  }
  function closePlay(done) {
    if (!cur) return;
    if (cur.secs >= 1 || cur.n) push({ t: cur.t, name: cur.name, album: cur.album, track: cur.track, secs: Math.round(cur.secs), n: cur.n, done: done ? 1 : 0 });
    cur = null;
  }
  function hookAudio(a) {   /* 12/05 測試：好幾個播放器 → 每筆記錄認自己的播放器（cur.el），別的播放器的暫停／結束不會關掉它 */
    var myT = 0;
    a.addEventListener("play", function () {
      var info = trackOf(a.src || a.currentSrc); if (!info) return;
      if (!cur || cur.el !== a || cur.src !== (a.src || a.currentSrc)) { closePlay(false); cur = { el: a, t: info.t, name: info.name, album: info.album, track: info.track, src: a.src || a.currentSrc, secs: 0, n: 0 }; }
      if ((a.currentTime || 0) < 1.5) cur.n++;   /* 從頭播才算一次播放；暫停後續播不重複算 */
      myT = a.currentTime || 0;
    });
    a.addEventListener("timeupdate", function () {
      if (!cur || cur.el !== a || a.paused) { myT = a.currentTime || 0; return; }
      var t = a.currentTime || 0, d = t - myT; myT = t;
      if (d > 0 && d < 2) cur.secs += d;
    });
    a.addEventListener("seeking", function () { myT = a.currentTime || 0; });
    a.addEventListener("ended", function () { if (cur && cur.el === a) closePlay(true); });
    a.addEventListener("emptied", function () { if (cur && cur.el === a) closePlay(false); });
  }
})();
