/* 0214 presentation layer. c14Card owns eligibility and supplies the existing
   trusted button/status markup only. No ticket payload, lookup or storage. */
(function (w) {
  "use strict";
  function html(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function arrival(p) {
    if (!p.show || !p.status) return "";
    if (p.pending || p.state !== "ok") {
      return '<strong class="n14-doors ct-notice" role="status">' + html(p.status) + '</strong>';
    }
    var t = p.status.match(/\b\d{1,2}:\d{2}\b/);
    if (!t) return '<strong class="n14-doors">' + html(p.status) + '</strong>';
    var check = p.k === "vvip";
    var label = check ? (p.en ? "Check in by" : "前報到") : (p.en ? "Doors" : "進場");
    return '<strong class="n14-doors">' +
      (p.en ? label + ' ' : '') + '<time>' + t[0] + '</time>' + (p.en ? '' : ' ' + label) + '</strong>';
  }
  w.n14CollectorCard = function (p) {
    if (!p || !/^(vvip|vip|ga)$/.test(p.k) || !p.box || !p.id ||
        !w.getComputedStyle(w.document.documentElement).getPropertyValue("--ct14-ready").trim() ||
        w.document.documentElement.classList.contains("n14-basic")) return "";
    var price = Number(p.price), hasPrice = Number.isSafeInteger(price) && price > 0;
    var name = "10th Anniversary · First Solo Concert";
    var date = p.time ? html(p.row) : (p.en ? "Date TBD" : "日期待確認");
    var show = p.time ? '<span>' + html(p.time) + (p.en ? " Show" : " 開演") + '</span>' : '';
    var included = p.k === "vvip" && p.state === "ok" && !p.pending && p.show;
    var keepsake = included ? '<div class="ct-pickup">' +
      (p.en ? "Get your collector’s ticket and sleeve at check-in. Show this QR for entry."
        : "報到時領取典藏票與黑封。入場請出示此 QR。") + '</div>' : "";
    var title = p.en ? "CHANCE 10th Anniversary · First Solo Concert" : "CHANCE 出道十年 首場演唱會";
    return '<article class="tk-pass c14-tk n14-pass ct14 t-' + p.k + ' is-' + html(p.state) +
      (p.en ? ' ct-en' : '') + '" aria-label="' + title + '">' +
      '<div class="ph ct-cover"><span class="ct-logo" aria-hidden="true">CHANCE</span>' +
        '<b lang="en">' + name + '</b></div>' +
      '<div class="ct-meta"><div class="n14-day"><span>' + date + '</span>' + show + '</div>' +
        '<div class="ct-details"><div class="n14-hall">' + html(p.place) + '</div>' +
          '<div class="n14-serial">' + (p.en ? 'No. ' : '票號 ') + '<bdi>' + html(p.id) + '</bdi></div></div></div>' +
      '<div class="ct-stub">' +
        '<div class="ct-side"><div><b>' + html(p.tier) + '</b>' +
          (hasPrice ? '<span class="ct-price">NT$' + price.toLocaleString("en-US") + '</span>' : '') +
        '</div>' + arrival(p) + '</div>' +
        p.box + '<span class="ct-wave" aria-hidden="true" lang="ja">響き</span>' +
      '</div>' + keepsake + '</article>';
  };
})(window);

/* ③ 十瓣金封 — for the 0214 test checkout only. A gesture can activate the
   existing pay button once. This module never calls a payment or ticket API. */
(function (w) {
  "use strict";
  var doc = w.document, duration = 720;
  function available() {
    return !doc.documentElement.classList.contains("n14-basic") &&
      w.getComputedStyle(doc.documentElement).getPropertyValue("--s14-ready").trim() === "1";
  }
  function shape() {
    var petals = "", marks = "", arcs = "", i;
    for (i = 0; i < 10; i++) {
      petals += '<path transform="rotate(' + (36*i) + ')" stroke="currentColor" stroke-width="3.744" fill="none" d="M0 -104Q48.88 -57.2 0 -24.96Q-48.88 -57.2 0 -104Z"/>';
      marks += '<i style="--s14-i:' + i + '"></i>';
    }
    for (i = 0; i <= 10; i++) {
      arcs += '<ellipse cx="195" cy="-120" rx="' + (242-7*i) + '" ry="' + (222-5*i) + '" transform="rotate(' + (2*i-10) + ' 195 -40)"/>';
    }
    return '<span class="s14-art" aria-hidden="true"><span class="s14-fold">' +
      '<svg focusable="false" viewBox="0 0 390 100" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width=".55">' +
      arcs + '</svg><i></i><i></i></span><span class="s14-stamp"><span class="s14-brass">' +
      '<svg focusable="false" viewBox="-109 -109 218 218">' + petals + '<path d="M23.40 0.00L23.30 0.00L23.02 0.03L22.55 0.09L21.90 0.21L21.09 0.41L20.13 0.69L19.04 1.08L17.84 1.57L16.55 2.19L15.20 2.92L13.80 3.78L12.39 4.75L10.98 5.83L9.60 7.01L8.27 8.27L7.01 9.60L5.83 10.98L4.75 12.39L3.78 13.80L2.93 15.20L2.19 16.55L1.57 17.84L1.08 19.04L0.69 20.13L0.41 21.09L0.21 21.90L0.09 22.55L0.03 23.02L0.00 23.30L0.00 23.40L-0.00 23.30L-0.03 23.02L-0.09 22.55L-0.21 21.90L-0.41 21.09L-0.69 20.13L-1.08 19.04L-1.57 17.84L-2.19 16.55L-2.92 15.20L-3.78 13.80L-4.75 12.39L-5.83 10.98L-7.01 9.60L-8.27 8.27L-9.60 7.01L-10.98 5.83L-12.39 4.75L-13.80 3.78L-15.20 2.92L-16.55 2.19L-17.84 1.57L-19.04 1.08L-20.13 0.69L-21.09 0.41L-21.90 0.21L-22.55 0.09L-23.02 0.03L-23.30 0.00L-23.40 0.00L-23.30 -0.00L-23.02 -0.03L-22.55 -0.09L-21.90 -0.21L-21.09 -0.41L-20.13 -0.69L-19.04 -1.08L-17.84 -1.57L-16.55 -2.19L-15.20 -2.92L-13.80 -3.78L-12.39 -4.75L-10.98 -5.83L-9.60 -7.01L-8.27 -8.27L-7.01 -9.60L-5.83 -10.98L-4.75 -12.39L-3.78 -13.80L-2.93 -15.20L-2.19 -16.55L-1.57 -17.84L-1.08 -19.04L-0.69 -20.13L-0.41 -21.09L-0.21 -21.90L-0.09 -22.55L-0.03 -23.02L-0.00 -23.30L-0.00 -23.40L0.00 -23.30L0.03 -23.02L0.09 -22.55L0.21 -21.90L0.41 -21.09L0.69 -20.13L1.08 -19.04L1.57 -17.84L2.19 -16.55L2.93 -15.20L3.78 -13.80L4.75 -12.39L5.83 -10.98L7.01 -9.60L8.27 -8.27L9.60 -7.01L10.98 -5.83L12.39 -4.75L13.80 -3.78L15.20 -2.92L16.55 -2.19L17.84 -1.57L19.04 -1.08L20.13 -0.69L21.09 -0.41L21.90 -0.21L22.55 -0.09L23.02 -0.03L23.30 -0.00Z" fill="currentColor"/></svg></span>' +
      '<span class="s14-lights">' + marks + '</span></span></span>';
  }
  var art = shape();
  function attach(sh, pay, en, amount, pulse, checkout) {
    if (!available() || !w.PointerEvent || !w.requestAnimationFrame) return null;
    var move = null, frame = 0, allow = false, alt = !!(checkout && checkout.n14Tap), renewed = false, closed = false;
    var lastPointer = -Infinity, fingers = new Set(), touches = new Set(), multi = false, watch = [], wasBusy = false;
    var tr = function (a,b) { return en ? b : a; };
    var mode = doc.createElement("button");
    mode.className = "s14-mode"; mode.type = "button";
    var hint = doc.createElement("span");
    hint.className = "s14-feedback"; hint.setAttribute("role", "status"); hint.setAttribute("aria-atomic","true");
    var rail = doc.createElement("div");
    rail.className = "s14-options";
    rail.appendChild(hint); rail.appendChild(mode);
    pay.parentNode.insertBefore(rail, pay);
    var value = doc.createElement("span");
    value.className = "s14-amount"; value.textContent = amount;
    pay.classList.add("s14-pay");
    pay.innerHTML = '<span class="s14-verb"></span>' + art + '<span class="s14-cue" aria-hidden="true"></span>';
    pay.appendChild(value);
    var verb = function () { return pay.querySelector(".s14-verb"); };
    var cue = function () { return pay.querySelector(".s14-cue"); };
    function usable() {
      return !closed && !sh.__closed && !sh.__busy && !pay.disabled &&
        sh.isConnected && pay.isConnected && !doc.hidden && doc.getElementById("ecpg-sheet") === sh &&
        !doc.getElementById("p14-q") && Date.now() < sh.__payEnd;
    }
    function labels() {
      if (closed || !verb()) return;
      var action = renewed ? tr("確認名額並付款", "Recheck & pay") : tr("確認付款", "Pay");
      var word = alt ? action : renewed ? tr("按住重查並付款", "Hold to recheck & pay") : tr("按住付款","Hold to pay");
      verb().textContent = word;
      cue().textContent = alt ? tr("點按確認","Tap to confirm") : tr("亮滿再放開","Release when full");
      mode.textContent = alt ? tr("改用按住付款","Switch to hold") : tr("改用點按付款","Switch to tap");
      pay.setAttribute("aria-label", (renewed ? tr("重新確認名額並付款", "Recheck availability and pay") : action) + " " + amount +
        tr("，鍵盤或旁白可直接啟動。", ". Keyboard and screen reader activation supported."));
    }
    function lights(n) {
      var a = pay.querySelectorAll(".s14-brass path"), b = pay.querySelectorAll(".s14-lights i");
      for (var i = 0; i < 10; i++) {
        if (a[i]) a[i].classList.toggle("lit", i < n);
        if (b[i]) b[i].classList.toggle("lit", i < n);
      }
    }
    function say(t) {
      hint.textContent = t;
      // Keep feedback where the buyer is looking, without pushing the
      // payment control out from under the next press.
      if (cue() && t) cue().textContent = t;
      else if (!t && !sh.__busy && !move) labels();
    }
    function stop(text) {
      var g = move;
      if (!g) return;
      move = null; lastPointer = performance.now();
      cancelAnimationFrame(frame);
      try { if (pay.hasPointerCapture(g.id)) pay.releasePointerCapture(g.id); } catch (_) {}
      pay.classList.remove("s14-down","s14-lit");
      pay.style.removeProperty("--s14-p"); lights(0); labels();
      if (text) say(text);
    }
    function cancel() { stop(tr("已取消，未送出","Not sent")); }
    function unchanged(g) {
      return usable() && renewed === g.renewed && renewed === (Date.now() >= sh.__holdEnd) && fingers.size <= 1;
    }
    function advance() {
      if (!move) return;
      if (!unchanged(move)) return cancel();
      var frac = Math.min(1, (performance.now() - move.since) / duration), n = Math.floor(frac * 10);
      pay.style.setProperty("--s14-p", String(frac));
      if (move.step !== n) { move.step = n; lights(n); }
      if (n === 10) {
        move.ready = true; pay.classList.add("s14-lit");
        verb().textContent = tr("放開付款","Release to pay");
        cue().textContent = tr("已就緒","Ready");
        if (pulse) pulse(8);
      } else frame = requestAnimationFrame(advance);
    }
    function inside(e) {
      var b = pay.getBoundingClientRect(), dx = e.clientX-move.x, dy = e.clientY-move.y;
      return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom &&
        dx*dx + dy*dy <= (alt ? 256 : 1296);
    }
    function observe(node, name, fn, capture) {
      node.addEventListener(name, fn, !!capture);
      watch.push(function () { node.removeEventListener(name, fn, !!capture); });
    }
    function oneFinger() { stop(); say(tr("未送出，請放開其他手指","Not sent. Use one finger.")); }
    // iOS may remove a picker or dialog before its last pointerup reaches the document.
    // A fresh primary touch starts a new contact group. Keep pen/mouse contacts separate.
    function forgetTouches() {
      touches.forEach(function (id) { fingers.delete(id); }); touches.clear();
    }
    observe(doc, "touchstart", function (e) {
      multi = !!e.touches && e.touches.length > 1;
      if (move && multi) oneFinger();
    }, true);
    observe(doc, "touchend", function (e) {
      multi = !!e.touches && e.touches.length > 1;
      if (!move && e.touches && !e.touches.length) forgetTouches();
    }, true);
    observe(doc, "touchcancel", function (e) {
      multi = !!e.touches && e.touches.length > 1;
      if (move) cancel();
      if (e.touches && !e.touches.length) forgetTouches();
    }, true);
    observe(doc, "pointerdown", function (e) {
      // Safari may follow a long press on Continue with a mouse down only.
      // The exit dialog is not a payment contact. Ignore emulated mouse events.
      if (e.pointerType === "mouse" && (e.button !== 0 || doc.getElementById("p14-q") ||
          e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents)) {
        if (move) cancel();
        return;
      }
      if (e.pointerType === "touch") {
        if (e.isPrimary && !move) forgetTouches();
        touches.add(e.pointerId);
      }
      fingers.add(e.pointerId);
      if (move) oneFinger();
    }, true);
    observe(pay, "pointerdown", function (e) {
      lastPointer = performance.now();
      if (e.button !== 0 || !usable()) return;
      if (!e.isPrimary || !fingers.has(e.pointerId) || fingers.size !== 1 || multi) { oneFinger(); return; }
      if (renewed !== (Date.now() >= sh.__holdEnd)) { sh.__holdTick(); return; }
      say("");
      move = { id:e.pointerId, x:e.clientX, y:e.clientY, since:lastPointer,
        step:0, ready:alt, renewed:renewed };
      try { pay.setPointerCapture(e.pointerId); } catch (_) {}
      pay.classList.add("s14-down");
      if (!alt) frame = requestAnimationFrame(advance);
    });
    observe(doc, "pointermove", function (e) {
      if (move && move.id === e.pointerId && (!inside(e) || !unchanged(move))) cancel();
    }, true);
    observe(doc, "pointerup", function (e) {
      fingers.delete(e.pointerId); touches.delete(e.pointerId); if (!touches.size) multi = false;
      if (!move || move.id !== e.pointerId) return;
      if (!unchanged(move) || !inside(e)) { cancel(); return; }
      if (!move.ready) return stop(tr("未送出，請按到亮滿","Not sent. Hold until full."));
      stop(); say("");
      // One activation. Consume the browser's compatibility click below.
      allow = true;
      try { pay.click(); } finally { allow = false; }
    }, true);
    observe(doc, "pointercancel", function (e) {
      fingers.delete(e.pointerId); touches.delete(e.pointerId); if (!touches.size) multi = false;
      if (move && move.id === e.pointerId) cancel();
    }, true);
    observe(pay, "lostpointercapture", function (e) { if (move && e.pointerId === move.id) cancel(); });
    observe(pay, "contextmenu", function (e) { e.preventDefault(); });
    observe(pay, "keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        if (e.repeat || move || fingers.size) e.preventDefault();
        else lastPointer = -Infinity;
      }
    });
    observe(pay, "click", function (e) {
      var assist = !e.detail && !e.pointerType && !move && !fingers.size && performance.now()-lastPointer > 380;
      if (!usable() || (!allow && !assist)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      allow = false;
    }, true);
    function interrupt() { fingers.clear(); touches.clear(); multi = false; cancel(); }
    observe(w,"blur",interrupt);
    observe(w,"pagehide",interrupt);
    observe(doc,"visibilitychange",interrupt);
    observe(doc,"keydown",function (e) { if (move && e.key === "Escape") cancel(); },true);
    observe(mode,"click",function () {
      if (sh.__busy || sh.__closed || closed) return;
      if (move || fingers.size) { oneFinger(); return; }
      stop(); alt = !alt; if (checkout) checkout.n14Tap = alt; labels();
      hint.textContent = alt ? tr("已改用點按","Tap enabled") : tr("已改用按住","Hold enabled");
    });
    labels();
    return {
      tick:function (renew, busy) {
        if (closed) return;
        // Restore once after processing. A recurring timer must not rewrite the
        // focused button and its accessible name after every rejected card.
        var was = wasBusy;
        wasBusy = !!busy;
        if (was !== wasBusy) mode.disabled = wasBusy;
        if (busy) {
          if (was) return;
          pay.setAttribute("aria-label", tr("付款處理中","Processing payment") + " " + amount);
          say(""); return;
        }
        if (renewed !== renew) { cancel(); renewed = renew; labels(); }
        else if (was && !move) labels();
      },
      destroy:function () {
        closed = true; stop();
        watch.forEach(function (off) { off(); }); watch.length = 0; fingers.clear(); touches.clear();
      }
    };
  }
  /* Reveal only the already-rendered portrait, leaving the real QR and actions
     available. No cloned pass, overlay focus, or change in issuance timing. */
  function reveal(heading) {
    if (!heading || !available() || doc.hidden || w.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var parent = heading.closest(".tk-sum"), cover = parent && parent.querySelector(".tk-sum-v2 .ct14 .ct-cover");
    if (!cover || cover.querySelector(".s14-sleeve")) return;
    var sleeve = doc.createElement("span"), timeout;
    sleeve.className = "s14-sleeve"; sleeve.setAttribute("aria-hidden","true");
    sleeve.innerHTML = '<span class="s14-lid"></span>' + art;
    function finish() {
      clearTimeout(timeout);
      doc.removeEventListener("pointerdown", finish, true);
      doc.removeEventListener("keydown", finish, true);
      doc.removeEventListener("visibilitychange", finish);
      cover.classList.remove("s14-issuing"); sleeve.remove();
    }
    sleeve.addEventListener("animationend", function (e) { if (e.target === sleeve) finish(); });
    cover.appendChild(sleeve); cover.classList.add("s14-issuing");
    doc.addEventListener("pointerdown",finish,true);
    doc.addEventListener("keydown",finish,true);
    doc.addEventListener("visibilitychange",finish);
    timeout = setTimeout(finish,1400);
  }
  w.n14Seal = { ornament:function () { return available() ? art : ""; }, attach:attach, reveal:reveal };
})(window);
