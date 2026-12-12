/* mix-play-test.js — 新舊專輯混著播，主打歌比較常出現（2026-12-13 CÉON：「就照你說的做」）
 * 先只給測試頁 test-open.html 用；正式站 index.html 等 CÉON 說「轉正」。
 *
 * 什麼時候抽：一首歌播完自動接下一首、按「下一首」、鎖定畫面／耳機按下一首。
 * 從兩張專輯（THE SKY 5 首＋BEFORE THE SKY 9 首）照下面的籤數抽一首：
 *   - 同一首不連播；最近播過的 3 首不抽。能播的歌少於 4 首時自動放寬，不會卡住。
 *   - 鎖住的歌（帳號沒買新專輯）直接跳過，不拿 30 秒試聽代替。
 *   - 自己點的歌照點的播，播完下一首才開始抽。
 *   - 「上一首」照剛剛真的播過的順序往回，不重新抽；往回之後按「下一首」照原路往前。
 *   - 單曲重複開著時照舊重複（播放器先處理單曲重複，不會走到這裡）。
 * 播放一律走原本的 SkyOpen.play（兩個播放器、鎖住／解鎖、進度、心情牆、統計都照原本那條路）。 */
(function () {
  "use strict";
  if (window.SkyMix) return;

  /* ===== 籤數設定表：要調比例只改這裡 =====
   * [專輯, 曲號 n（"*" = 這張其他的歌）, 籤數]；總共 3+3+2+2+2+9×1 = 21 支籤 */
  var MIX_WEIGHTS = [
    ["the-sky", 1, 3],     // I'm Sorry（主打）
    ["the-sky", 5, 3],     // 無視 PAY NO MIND（主打）
    ["the-sky", 2, 2],     // The SKY
    ["the-sky", 3, 2],     // Don't Wanna Wake Up
    ["the-sky", 4, 2],     // you broke my heart like a shooting star (demo release)
    ["classics", "*", 1]   // BEFORE THE SKY 9 首，每首 1 支
  ];
  var RECENT = 3;          // 最近播過幾首不抽（含正在播的這首）

  var rnd = Math.random, hist = [], hpos = -1, navTo = null, pend = null, hooked = false;

  function so() {
    var S = window.SkyOpen;
    if (!S || !S.data || !S.play) return null;
    if (!hooked && S.onChange) { hooked = true; S.onChange(function () { sync(false); }); }
    return S;
  }
  function weightOf(album, n) {
    var star = null;
    for (var j = 0; j < MIX_WEIGHTS.length; j++) {
      var r = MIX_WEIGHTS[j];
      if (r[0] !== album) continue;
      if (String(r[1]) === String(n)) return r[2];
      if (r[1] === "*") star = r[2];
    }
    return star != null ? star : 1;
  }
  function key(a, i) { return a + ":" + i; }
  /* 兩張專輯所有的歌：ok = 這個帳號現在能完整播（鎖住的、只能試聽的都不算） */
  function all(S) {
    var d = S.data() || {}, out = [];
    (d.albums || []).forEach(function (al) {
      var can = S.canPlay ? S.canPlay(al.id) : true;
      (al.tracks || []).forEach(function (t) {
        if (!t) return;
        out.push({ album: al.id, i: t.i, n: t.n, title: t.title, k: key(al.id, t.i), ok: !!can && !t.locked, w: weightOf(al.id, t.n), current: !!t.current });
      });
    });
    return out;
  }
  function curKey(list) { for (var j = 0; j < list.length; j++) if (list[j].current) return list[j].k; return null; }
  function byKey(list) { var m = {}; list.forEach(function (x) { m[x.k] = x; }); return m; }

  /* 記下真的播過的順序（自己點的、抽到的、往回的都在這裡記） */
  function sync(force, S, list) {
    S = S || so(); if (!S) return;
    list = list || all(S);
    var c = curKey(list); if (!c || hist[hpos] === c) return;
    if (!force) { var e = S.engine && S.engine(); if (!(e && e.isPlaying && e.isPlaying())) return; }
    if (navTo !== null && hist[navTo] === c) { hpos = navTo; navTo = null; return; }
    navTo = null;
    hist = hist.slice(0, hpos + 1); hist.push(c);
    if (hist.length > 80) hist = hist.slice(-80);
    hpos = hist.length - 1;
  }
  /* 最近播過的 n 首（不重複；正在播的這首一定算第一首） */
  function recent(n, cur) {
    var out = [];
    if (n > 0 && cur) out.push(cur);
    for (var j = hpos; j >= 0 && out.length < n; j--) if (out.indexOf(hist[j]) < 0) out.push(hist[j]);
    return out;
  }
  function draw(list, cur) {
    var okList = list.filter(function (x) { return x.ok; });
    if (!okList.length) return null;
    for (var k = Math.min(RECENT, okList.length - 1); k >= 0; k--) {   /* 能播的少於 4 首 → 一格一格放寬 */
      var ban = recent(k, cur);
      var cand = okList.filter(function (x) { return ban.indexOf(x.k) < 0; });
      if (!cand.length) continue;
      var sum = 0; cand.forEach(function (x) { sum += x.w; });
      var r = rnd() * sum;
      for (var j = 0; j < cand.length; j++) { r -= cand[j].w; if (r < 0) return cand[j]; }
      return cand[cand.length - 1];
    }
    return null;
  }
  /* 下一首是誰（先抽好、記住；預熱跟真的換歌用同一個結果） */
  function peekIn(S, list) {
    var m = byKey(list), cur = curKey(list);
    for (var j = hpos + 1; j < hist.length; j++) { var h = m[hist[j]]; if (h && h.ok) return { t: h, hi: j, from: cur }; }   /* 往回過 → 照原路往前 */
    if (!pend || pend.from !== cur || !(m[pend.k] && m[pend.k].ok)) {
      var d = draw(list, cur);
      pend = d ? { from: cur, k: d.k } : null;
    }
    return pend ? { t: m[pend.k], hi: -1, from: cur } : null;
  }
  function go(S, t, hi) {
    navTo = hi >= 0 ? hi : null;
    pend = null;
    S.play(t.album, t.i);
    sync(true, S);
  }
  function next() {
    var S = so(); if (!S) return false;
    var list = all(S); sync(true, S, list);
    var p = peekIn(S, list); if (!p || !p.t) return false;
    go(S, p.t, p.hi);
    return true;
  }
  function prev() {
    var S = so(); if (!S) return false;
    var list = all(S); sync(true, S, list);
    var m = byKey(list);
    for (var j = hpos - 1; j >= 0; j--) { var h = m[hist[j]]; if (h && h.ok) { go(S, h, j); return true; } }
    var e = S.engine && S.engine(); if (e && e.seek) e.seek(0);   /* 前面沒有播過的歌 → 這首從頭 */
    return true;
  }
  function urlOf(t) {   /* 舊專輯（免費）的音檔網址，給預熱用；新專輯由主播放器自己算 */
    try { var c = ALBUM_LIBRARY[t.album], tr = c && c.tracks[t.i]; return tr && tr.free ? (tr.audioPath || "") : ""; } catch (e) { return ""; }
  }

  window.SkyMix = {
    next: next,
    prev: prev,
    peek: function () {
      var S = so(); if (!S) return null;
      var list = all(S), p = peekIn(S, list);
      return p && p.t ? { album: p.t.album, i: p.t.i, n: p.t.n, title: p.t.title, url: urlOf(p.t), from: p.from } : null;
    },
    weights: MIX_WEIGHTS,
    _state: function () { return { hist: hist.slice(), hpos: hpos }; },   /* 測試用（唯讀） */
    _rnd: function (f) { rnd = typeof f === "function" ? f : Math.random; }   /* 測試用：換亂數 */
  };
  /* 一開 App 就開始記播過的歌（自己點的也算），「上一首」才找得回去 */
  if (!so()) window.addEventListener("skyopen:ready", function () { so(); }, { once: true });
})();
