/* ecpg-sheet.js —— 綠界「站內付 2.0」付款面板（CÉON 12/06 選定的版本，從購票測試版 P9 搬出來共用）
 *
 * 這是什麼：按付款時從畫面下方滑上來的付款面板。刷卡欄位是綠界的 SDK 畫在面板裡的，
 * 卡號不經過我們，也不會存在我們這裡；只有 3D 驗證那一頁是銀行的，會整頁跳過去再回來。
 * 上面那張金色卡片會跟著打的卡號（只露末四碼）、有效期限、英文姓名一起變；
 * 有記住的卡就一列一列選，最後一列是「＋ 用其他卡」。
 *
 * 誰在用：目前是專輯結帳（test.html 的「前往付款」）。購票那條線還是用它自己的
 * ticket-ui-pay-test.js（同一個設計，之後要合併再合併，先不動已經在跑的購票流程）。
 *
 * 怎麼用：
 *   ecpgSheet.open({
 *     token, server,            // 後端 GetTokenbyTrade 拿到的；server 是 "Stage" 或 "Prod"
 *     no, amount, item, sub,    // 訂單編號、金額、品名、小計那行的字
 *     email, payUrl,            // 按付款時 POST 到 payUrl（後端 /ecpg/pay）
 *     cancelUrl,                // 關掉面板時 POST 到這裡放掉這筆（可不給）
 *     en,                       // true＝英文
 *     onPaid, onThreeD, onCancel, banner
 *   });
 */
(function () {
  if (window.ecpgSheet) return;
  var ECPG = { sdk: null, init: null };
  var REDUCED = false;
  try { REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches; } catch (e) {}
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function hap(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }

  /* ---- 付款鈕動效（跟購票那邊同一套：縮成圓形轉圈 → ✓／失敗彈回晃一下）---- */
  var PM_IN = '<span class="pm-spin" aria-hidden="true"></span><svg class="pm-ck" viewBox="0 0 26 26" aria-hidden="true"><path d="M6 13.5l4.5 4.5L20 8.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function pmBusy(btn) {
    if (!btn || btn.classList.contains("pm-busy")) return;
    btn.__pm = btn.innerHTML; btn.innerHTML = '<span class="pm-t">' + btn.__pm + "</span>" + PM_IN;
    btn.classList.remove("pm-back", "pm-done"); btn.classList.add("pm", "pm-busy", "pm-in"); btn.disabled = true; btn.setAttribute("aria-busy", "true"); hap(8);
  }
  function pmDone(btn, then) {
    if (btn) { btn.classList.add("pm-done"); hap([12, 40, 12]); }
    setTimeout(function () { if (then) then(); }, btn && !REDUCED ? 380 : 0);
  }
  function pmGo(btn, then) { if (btn) { btn.classList.add("pm-go"); hap(8); } if (then) then(); }
  function pmFail(btn) {
    if (!btn) return;
    btn.classList.remove("pm-busy", "pm-in", "pm-done", "pm-go"); btn.removeAttribute("aria-busy");
    if (btn.__pm != null) btn.innerHTML = btn.__pm;
    btn.disabled = false; btn.classList.add("pm", "pm-back"); hap([30, 30, 30]);
    setTimeout(function () { btn.classList.remove("pm-back"); }, 900);
  }

  /* ---- 綠界刷卡欄位更好填：標上 iPhone 認得的卡片欄位、打滿自動跳下一格 ---- */
  function ecpgEase(box) {
    var q = function (sel) { return box.querySelector(sel); };
    var card = function () { return q('input[name="CardNo"]'); };
    var exp = function () { return q('input[placeholder="MM / YY"]') || q('input[name*="Expire" i]'); };
    var cvc = function () { return q('input[placeholder="000"]') || q('input[name*="CVV" i]') || q('input[name*="CVC" i]'); };
    var holder = function () { return q('input[placeholder*="英文姓名"]') || q('input[placeholder*="name" i]'); };
    var digits = function (el) { return String(el && el.value || "").replace(/\D/g, "").length; };
    var mark = function () {
      [[card(), "cc-number"], [exp(), "cc-exp"], [cvc(), "cc-csc"], [holder(), "cc-name"]].forEach(function (p) {
        if (!p[0] || p[0].getAttribute("autocomplete") === p[1]) return;
        p[0].setAttribute("autocomplete", p[1]);
        if (p[1] !== "cc-name") p[0].setAttribute("inputmode", "numeric");
      });
    };
    var go = function (el) { if (el && el.offsetParent !== null && document.activeElement !== el) el.focus(); };
    mark();
    box.addEventListener("focusin", mark, true);
    box.addEventListener("input", function (ev) {
      var t = ev.target; mark();
      setTimeout(function () {
        if (t === card() && digits(t) === 16) go(exp());
        else if (t === exp() && digits(t) === 4) go(cvc());
      }, 0);
    }, true);
  }
  function ecpgBrand(d) {
    if (/^4/.test(d)) return "VISA";
    if (/^(5[1-5]|2[2-7])/.test(d)) return "Mastercard";
    if (/^35/.test(d)) return "JCB";
    if (/^3[47]/.test(d)) return "AMEX";
    if (/^62/.test(d)) return "UnionPay";
    return "";
  }
  /* 金色卡片跟著打的字變；有記住的卡就改成一列一列選（背後是去改綠界那個下拉選單） */
  function ecpgDress(sh, en) {
    var box = sh.querySelector("#ECPayPayment"), rows = sh.querySelector(".ecpg-rows");
    var q = function (s) { return box.querySelector(s); };
    var num = sh.querySelector(".ecpg-num"), brand = sh.querySelector(".ecpg-brand"), bank = sh.querySelector(".ecpg-bank"), nm = sh.querySelector(".ecpg-nm"), ex = sh.querySelector(".ecpg-ex");
    var sel = function () { return q("select#CardID") || q("select.ecpay-CardList"); };
    var paint = function () {
      var no = q('input[name="CardNo"]'), d = String(no && no.value || "").replace(/\D/g, ""), h = "";
      for (var i = 0; i < 16; i++) { if (i && i % 4 === 0) h += '<span class="sp"></span>'; h += "<span" + (i < d.length ? ' class="on"' : "") + ">" + (i < d.length && i >= 12 ? d[i] : "•") + "</span>"; }
      num.innerHTML = h;
      brand.textContent = ecpgBrand(d);
      var det = q(".ecpay-card-detail"), bt = det ? String(det.textContent || "").trim() : "";
      bank.textContent = d.length >= 6 && bt && !/支援|接受|support|accept/i.test(bt) ? bt : "";
      var e = q("#CardValid"), n = q("#CardholderName"), ev = e && String(e.value || "").replace(/\s/g, ""), nv = n && String(n.value || "").trim();
      ex.textContent = ev || "MM/YY"; ex.classList.toggle("on", !!ev);
      nm.textContent = nv ? nv.toUpperCase() : (en ? "YOUR NAME" : "英文姓名"); nm.classList.toggle("on", !!nv);
      var s = sel();
      [].forEach.call(rows.querySelectorAll(".ecpg-row"), function (r) { var on = !!s && r.getAttribute("data-v") === s.value; r.classList.toggle("on", on); r.setAttribute("aria-checked", on ? "true" : "false"); });
    };
    var setMode = function () {
      var s = sel();
      sh.classList.toggle("ecpg-new", s ? s.value === "0" : !!q('input[name="CardNo"]'));
      paint();
    };
    var s0 = sel(), saved = s0 ? [].filter.call(s0.options, function (o) { return o.value && o.value !== "0"; }) : [];
    if (saved.length) {
      var h = '<div class="ecpg-lbl">' + (en ? "Pay with" : "付款方式") + "</div>";
      saved.forEach(function (o) {
        var t = String(o.textContent || ""), l4 = (t.match(/(\d{4})/) || [])[1] || "", bk = t.replace(/末四碼|\d{4}/g, "").trim();
        h += '<button type="button" role="radio" class="ecpg-row" data-v="' + esc(o.value) + '"><span class="ecpg-chip"></span><span class="ecpg-rt"><b>' + esc(bk || (en ? "Card" : "信用卡")) + " •••• " + esc(l4) + "</b><i>" + (en ? "Card you used last time" : "上次用的卡") + "</i></span><span class=\"ecpg-radio\"></span></button>";
      });
      h += '<button type="button" role="radio" class="ecpg-row" data-v="0"><span class="ecpg-chip plus">＋</span><span class="ecpg-rt"><b>' + (en ? "Use another card" : "用其他卡") + "</b></span><span class=\"ecpg-radio\"></span></button>";
      rows.innerHTML = h; rows.setAttribute("role", "radiogroup"); sh.classList.add("has-saved");
      rows.addEventListener("click", function (ev) {
        var r = ev.target.closest(".ecpg-row"), s = sel(); if (!r || !s) return;
        s.value = r.getAttribute("data-v");
        if (window.jQuery) window.jQuery(s).trigger("change"); else s.dispatchEvent(new Event("change", { bubbles: true }));
        setTimeout(setMode, 0);
      });
    }
    box.addEventListener("input", paint, true);
    var queued = false;
    new MutationObserver(function () { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; setMode(); }); }).observe(box, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["style", "class"] });
    setMode();
  }
  function ecpgLoad(server) {   // jQuery → 綠界 SDK（測試環境／正式各一支），只載一次
    if (ECPG.sdk) return ECPG.sdk;
    var add = function (src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = function () { no(new Error("load")); }; document.head.appendChild(s); }); };
    var host = server === "Prod" ? "https://ecpg.ecpay.com.tw" : "https://ecpg-stage.ecpay.com.tw";
    ECPG.sdk = (window.jQuery ? Promise.resolve() : add("https://code.jquery.com/jquery-3.5.1.min.js")).then(function () { return add(host + "/Scripts/sdk-1.0.0.js?t=20210121100116"); });
    ECPG.sdk.catch(function () { ECPG.sdk = null; });
    return ECPG.sdk;
  }
  function ecpgCss() {
    if (document.getElementById("ecpg-css")) return;
    var st = document.createElement("style"); st.id = "ecpg-css";
    st.textContent = [
      ".ecpg-mask{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.55);opacity:0;transition:opacity .28s ease}",
      ".ecpg-mask.in{opacity:1}",
      ".ecpg-sheet{position:fixed;left:0;right:0;bottom:0;z-index:100001;max-height:92vh;overflow:auto;-webkit-overflow-scrolling:touch;background:#141317;border-top:1px solid rgba(255,255,255,.12);border-radius:28px 28px 0 0;padding:10px 20px calc(20px + env(safe-area-inset-bottom));color:#F3EEEA;font-family:-apple-system,'SF Pro Text','PingFang TC',sans-serif;transform:translateY(100%);transition:transform .38s cubic-bezier(.2,.9,.25,1)}",
      ".ecpg-sheet.in{transform:none}",
      "@media (prefers-reduced-motion:reduce){.ecpg-sheet,.ecpg-mask{transition:none}}",
      ".ecpg-grab{width:44px;height:5px;border-radius:3px;background:rgba(255,255,255,.3);margin:0 auto 14px}",
      ".ecpg-hd{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}",
      ".ecpg-hd{align-items:center}",
      ".ecpg-hd b{display:block;font-size:26px;font-weight:700;line-height:1.3}",
      ".ecpg-hd span{display:block;font-size:17px;color:rgba(243,238,234,.65);margin-top:4px;line-height:1.4}",
      ".ecpg-x{flex:none;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.1);color:#F3EEEA;font-size:20px;line-height:44px;-webkit-tap-highlight-color:transparent}",
      ".ecpg-amt{margin:18px 0 6px;padding:16px 18px;border-radius:18px;background:#1d1c21;border:1px solid rgba(255,255,255,.1);display:flex;justify-content:space-between;align-items:baseline;font-size:17px}",
      ".ecpg-amt strong{font-size:28px;font-weight:700;color:#F3EEEA}",
      ".ecpg-box{margin:14px 0 4px;min-height:160px;position:relative}",
      ".ecpg-wait{position:absolute;inset:0;display:grid;place-items:center;font-size:17px;color:rgba(243,238,234,.65)}",
      ".ecpg-pay{display:block;width:100%;height:60px;margin-top:18px;border:0;border-radius:999px;background:#D9B87E;color:#121214;font:700 20px/60px -apple-system,'PingFang TC',sans-serif;-webkit-tap-highlight-color:transparent}",
      ".ecpg-pay:active{transform:scale(.97);opacity:.85}",
      ".ecpg-pay[disabled]{opacity:.45}",
      ".ecpg-safe{margin-top:12px;font-size:15px;line-height:1.5;color:rgba(243,238,234,.6);text-align:center}",
      /* 綠界的刷卡欄位：放大字、改成黑底（選擇器一律 #ECPayPayment 開頭，照綠界 CSS 文件） */
      "#ECPayPayment{color:#F3EEEA;font-size:17px}",
      "#ECPayPayment .ecpay-pay-list-wrap,#ECPayPayment .ecpay-pay-list,#ECPayPayment .ecpay-pl-content{background:transparent;border-color:rgba(255,255,255,.12)}",
      "#ECPayPayment .ecpay-pl-intro{font-size:17px;color:#F3EEEA}",
      "#ECPayPayment input,#ECPayPayment select{font-size:17px;min-height:50px;border-radius:12px;background:#1d1c21;color:#F3EEEA;border:1px solid rgba(255,255,255,.18)}",
      "#ECPayPayment label,#ECPayPayment p,#ECPayPayment span,#ECPayPayment li{font-size:16px}",
      "#ECPayPayment .ecpay-pl-intro{background:#1d1c21;border-radius:16px 16px 0 0}",
      "#ECPayPayment .ecpay-pl-type{font-size:17px;font-weight:600;color:#F3EEEA}",
      "#ECPayPayment .ecpay-cit-title{font-size:16px;color:rgba(243,238,234,.85)}",
      "#ECPayPayment a{font-size:15px;color:#E8C98A}",
      "#ECPayPayment .ecpay-ssl-txt{font-size:15px;color:rgba(243,238,234,.6)}",
      /* P2：欄位旁的小圖示原本是黑色（黑底上看不到）；「彈性分期服務」那行原本 14px 深灰字 → 調亮、放大到 15px */
      "#ECPayPayment .ecpay-cit-ic,#ECPayPayment .ecpay-cit-ic:before{color:rgba(243,238,234,.75)}",
      "#ECPayPayment .ecpay-cit-ic2{filter:invert(1);opacity:.75}",
      "#ECPayPayment .epc-txt,#ECPayPayment .epc-txt *{font-size:15px;line-height:1.55;color:rgba(243,238,234,.75)}",
      "#ECPayPayment .epc-txt a{color:#E8C98A}",
      /* P7：Figma C、D 版 */
      ".ecpg-sum{margin:16px 0 4px;padding:16px 18px;border-radius:18px;background:#1d1c21}",
      ".ecpg-new .ecpg-sum{display:none}",
      ".ecpg-sum b{display:block;font-size:18px;font-weight:500;line-height:1.4}",
      ".ecpg-kv{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-top:8px;font-size:17px;color:#a8a3a1}",
      ".ecpg-kv span+span{color:#F3EEEA}",
      ".ecpg-kv.tot{margin-top:12px;padding-top:12px;border-top:1px solid #424047;color:#F3EEEA;font-weight:500}",
      ".ecpg-kv.tot strong{font-size:22px;font-weight:700}",
      ".ecpg-rows{display:none;margin-top:16px}",
      ".has-saved .ecpg-rows{display:block}",
      ".ecpg-lbl{font-size:17px;font-weight:500;color:#a8a3a1;margin:0 0 10px}",
      ".ecpg-row{display:flex;align-items:center;gap:14px;width:100%;min-height:72px;padding:13px 18px;margin:0 0 12px;border-radius:16px;background:#1d1c21;border:1px solid #424047;color:#F3EEEA;text-align:left;font:inherit;-webkit-tap-highlight-color:transparent}",
      ".ecpg-row.on{border:2px solid #D9B87E;padding:12px 17px}",
      ".ecpg-chip{flex:none;width:53px;height:34px;border-radius:6px;background:linear-gradient(135deg,#D9B87E,#7d6640)}",
      ".ecpg-chip.plus{background:none;border:1px dashed #6a6670;display:grid;place-items:center;font-size:20px;color:#F3EEEA}",
      ".ecpg-rt{flex:1;min-width:0}",
      ".ecpg-rt b{display:block;font-size:19px;font-weight:500;line-height:1.35}",
      ".ecpg-rt i{display:block;font-style:normal;font-size:15px;color:#a8a3a1;margin-top:2px}",
      ".ecpg-radio{flex:none;width:26px;height:26px;border-radius:50%;border:2px solid #424047;position:relative;box-sizing:border-box}",
      ".ecpg-row.on .ecpg-radio{border-color:#D9B87E}",
      ".ecpg-row.on .ecpg-radio:after{content:'';position:absolute;inset:5px;border-radius:50%;background:#D9B87E}",
      ".ecpg-card{display:none;position:relative;overflow:hidden;height:196px;box-sizing:border-box;margin:16px 0 4px;padding:20px 22px;border-radius:20px;flex-direction:column;justify-content:space-between;background:linear-gradient(135deg,#2a2620,#121115);border:1px solid rgba(217,184,126,.45);color:#F3EEEA}",
      ".ecpg-new .ecpg-card{display:flex}",
      ".ecpg-card:before{content:'';position:absolute;width:230px;height:230px;right:-50px;top:-90px;border-radius:50%;background:rgba(217,184,126,.55);filter:blur(60px)}",
      ".ecpg-card>*{position:relative}",
      ".ecpg-ct{display:flex;justify-content:space-between;align-items:center;min-height:32px;gap:12px}",
      ".ecpg-bank{font-size:17px;font-weight:500}",
      ".ecpg-brand{font-size:26px;font-weight:800;letter-spacing:.5px;color:#fff}",
      ".ecpg-num{font-size:24px;font-weight:500;letter-spacing:1px;font-variant-numeric:tabular-nums;white-space:nowrap}",
      ".ecpg-num span{opacity:.35}",
      ".ecpg-num span.on{opacity:1}",
      ".ecpg-num .sp{display:inline-block;width:14px}",
      ".ecpg-cb{display:flex;justify-content:space-between;gap:12px}",
      ".ecpg-cb small{display:block;font-size:15px;color:rgba(243,238,234,.6)}",
      ".ecpg-cb b{display:block;font-size:18px;font-weight:500;opacity:.4;margin-top:2px}",
      ".ecpg-cb b.on{opacity:1}",
      /* 綠界欄位照 Figma：拿掉上面那條付款方式標題和小圖示，欄位 58 高、正在打的那格金框 */
      "#ECPayPayment .ecpay-pl-intro{display:none}",
      "#ECPayPayment .ecpay-pay-list,#ECPayPayment .ecpay-pay-list>li,#ECPayPayment .ecpay-pl-content{border:0;background:transparent;padding:0;margin:0;box-shadow:none}",
      "#ECPayPayment .ecpay-cit-ic,#ECPayPayment .ecpay-cit-ic2{display:none}",
      "#ECPayPayment .ecpay-cit-title{font-size:17px;font-weight:500;color:#a8a3a1}",
      "#ECPayPayment input[type=tel],#ECPayPayment input[type=text]{height:58px;min-height:58px;box-sizing:border-box;border-radius:14px;background:#1d1c21;border:1px solid #424047;color:#F3EEEA;font-size:20px;padding:0 18px}",
      "#ECPayPayment input[type=tel]:focus,#ECPayPayment input[type=text]:focus{border:2px solid #D9B87E;padding:0 17px;outline:0}",
      "#ECPayPayment .ecpay-card-detail{display:none}",
      ".has-saved #ECPayPayment .ecpay-select-tab{display:none}",
      ".has-saved:not(.ecpg-new) #ECPayPayment dl:has(#CardID){display:none}",
      "#ECPayPayment .ecpay-cit-item{margin-bottom:12px}",
      "#ECPayPayment .ecpay-cit-item dt{margin-bottom:8px}",
      "#ECPayPayment .ecpay-cit-item-box{display:flex;gap:12px;margin-bottom:12px}",
      "#ECPayPayment .ecpay-cit-item-box>dl{float:none;flex:1 1 0;min-width:0;width:auto;margin:0}",
      "#ECPayPayment .ecpay-cit-item-box:before,#ECPayPayment .ecpay-cit-item-box:after{display:none}",
      "#ECPayPayment .ecpay-pay-check>div:last-child .epc-txt{font-size:18px;color:#F3EEEA}",
      /* 付款鈕動效（跟購票頁同一套，這裡自己帶一份，不靠購票的樣式檔） */
      ".ecpg-pay.pm{position:relative;overflow:hidden}",
      ".ecpg-pay .pm-t{display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;transition:opacity .15s}",
      ".ecpg-pay .pm-spin,.ecpg-pay .pm-ck{position:absolute;inset:0;margin:auto;width:26px;height:26px;opacity:0;transition:opacity .2s;color:#121214}",
      ".ecpg-pay .pm-spin{border:2.5px solid rgba(18,18,20,.25);border-top-color:#121214;border-radius:50%}",
      ".ecpg-pay.pm-busy{width:54px!important;min-width:0!important;padding:0!important;border-radius:999px!important;margin-left:auto!important;margin-right:auto!important;display:block}",
      ".ecpg-pay.pm-busy,.ecpg-pay.pm-busy[disabled]{background:#D9B87E!important;color:#121214!important;opacity:1!important}",
      ".ecpg-pay.pm-busy .pm-t{opacity:0}",
      ".ecpg-pay.pm-busy .pm-spin{opacity:1;animation:ecpgRot .8s linear infinite}",
      ".ecpg-pay.pm-in{animation:ecpgShrink .38s cubic-bezier(.65,0,.35,1) both}",
      ".ecpg-pay.pm-done .pm-spin{opacity:0;animation:none}",
      ".ecpg-pay.pm-done .pm-ck{opacity:1}",
      ".ecpg-pay .pm-ck path{stroke-dasharray:24;stroke-dashoffset:24}",
      ".ecpg-pay.pm-done .pm-ck path{animation:ecpgDraw .35s .05s ease-out forwards}",
      ".ecpg-pay.pm-back{animation:ecpgGrow .38s cubic-bezier(.65,0,.35,1) both,ecpgShake .42s .38s}",
      "@keyframes ecpgShrink{from{width:100%}to{width:54px}}",
      "@keyframes ecpgGrow{from{width:54px}to{width:100%}}",
      "@keyframes ecpgRot{to{transform:rotate(360deg)}}",
      "@keyframes ecpgDraw{to{stroke-dashoffset:0}}",
      "@keyframes ecpgShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(2px)}}",
      "@media (prefers-reduced-motion:reduce){.ecpg-pay.pm-in,.ecpg-pay.pm-back,.ecpg-pay.pm-busy .pm-spin{animation:none!important}.ecpg-pay.pm-done .pm-ck path{animation:none;stroke-dashoffset:0}}",
      /* 鍵盤彈出時：面板最高改用看得到的高度，刷卡欄位才捲得到，不會被鍵盤蓋住 */
      ".ecpg-sheet.kb{max-height:var(--ecpg-vh,92vh)}",
      ".ecpg-demoform input{width:100%;box-sizing:border-box}",
      ".ecpg-demoform dl{margin:0}",
      ".ecpg-demo{margin:0 0 14px;padding:12px 14px;border-radius:14px;background:rgba(217,184,126,.14);border:1px solid rgba(217,184,126,.45);color:#F0DCA8;font-size:16px;line-height:1.5}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function open(opt) {
    var o = opt || {}, en = !!o.en;
    var amt = Number(o.amount || 0).toLocaleString("en-US");
    var banner = function (t) { if (o.banner) { o.banner(t); return; } try { if (window.skyBanner) { window.skyBanner({ title: t, ms: 3600 }); return; } } catch (e) {} alert(t); };
    ecpgCss();
    var old = document.getElementById("ecpg-sheet"); if (old) old.remove();
    var om = document.querySelector(".ecpg-mask"); if (om) om.remove();
    var mask = document.createElement("div"); mask.className = "ecpg-mask";
    var sh = document.createElement("div"); sh.className = "ecpg-sheet"; sh.id = "ecpg-sheet";
    sh.setAttribute("role", "dialog"); sh.setAttribute("aria-modal", "true"); sh.setAttribute("aria-label", en ? "Payment" : "付款");
    sh.innerHTML = '<div class="ecpg-grab"></div><div class="ecpg-hd"><div><b>' + (en ? "Pay" : "付款") + '</b></div><button type="button" class="ecpg-x" aria-label="' + (en ? "Close" : "關閉") + '">✕</button></div>' +
      '<div class="ecpg-sum"><b class="ecpg-it"></b><div class="ecpg-kv"><span class="ecpg-st"></span><span>NT$ ' + amt + '</span></div><div class="ecpg-kv tot"><span>' + (en ? "Total" : "應付金額") + '</span><strong>NT$ ' + amt + '</strong></div></div>' +
      '<div class="ecpg-rows"></div>' +
      '<div class="ecpg-card" aria-hidden="true"><div class="ecpg-ct"><span class="ecpg-bank"></span><span class="ecpg-brand"></span></div><div class="ecpg-num"></div><div class="ecpg-cb"><div><small>' + (en ? "Card holder" : "持卡人") + '</small><b class="ecpg-nm"></b></div><div style="text-align:right"><small>' + (en ? "Expires" : "有效期限") + '</small><b class="ecpg-ex"></b></div></div></div>' +
      '<div class="ecpg-box"><div id="ECPayPayment"></div><div class="ecpg-wait">' + (en ? "Loading card form…" : "正在準備刷卡欄位…") + '</div></div>' +
      '<button type="button" class="ecpg-pay" disabled>' + (en ? "Pay NT$ " : "付款 NT$ ") + amt + '</button>' +
      '<div class="ecpg-safe">' + (en ? "Card details go straight to ECPay for encryption. We never store your card number." : "卡號直接交給綠界加密，我們不會存你的卡號。") + '</div>';
    sh.querySelector(".ecpg-it").textContent = o.item || "";
    sh.querySelector(".ecpg-st").textContent = o.sub || (en ? "Subtotal" : "小計");
    if (o.z) { mask.style.zIndex = String(o.z); sh.style.zIndex = String(o.z + 1); }   // 蓋在結帳頁上面（結帳頁自己的層數比較高）
    document.body.appendChild(mask); document.body.appendChild(sh);
    requestAnimationFrame(function () { mask.classList.add("in"); sh.classList.add("in"); });

    var payBtn = sh.querySelector(".ecpg-pay"), wait = sh.querySelector(".ecpg-wait"), done = false;
    /* 鍵盤彈出／收起：用看得到的高度，面板不會被推上去也不會跑版 */
    var vv = function () { try {
      var v = window.visualViewport; if (!v) return;
      var kb = window.innerHeight - v.height > 120;
      sh.style.setProperty("--ecpg-vh", Math.max(240, v.height - 12) + "px");
      sh.classList.toggle("kb", kb);
    } catch (e) {} };
    try { if (window.visualViewport) { visualViewport.addEventListener("resize", vv); visualViewport.addEventListener("scroll", vv); vv(); } } catch (e) {}
    var closed = function () { try { if (window.visualViewport) { visualViewport.removeEventListener("resize", vv); visualViewport.removeEventListener("scroll", vv); } } catch (e) {} };
    var close = function (cancel) {
      if (done) return; done = true; closed();
      mask.classList.remove("in"); sh.classList.remove("in");
      setTimeout(function () { mask.remove(); sh.remove(); }, 400);
      if (cancel) {
        if (o.cancelUrl) { try { fetch(o.cancelUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ no: o.no, email: o.email }) }).catch(function () {}); } catch (e) {} }
        if (o.onCancel) o.onCancel();
      }
    };
    mask.addEventListener("click", function () { close(true); });
    sh.querySelector(".ecpg-x").addEventListener("click", function () { close(true); });

    var failForm = function () { wait.textContent = en ? "Card form failed to load. Close and try again." : "刷卡欄位載入失敗，請關掉再試一次。"; };
    /* 預覽（demo）：不連綠界、不建單、不扣款。只把欄位照綠界的版型畫出來看畫面與鍵盤，
       卡號先填綠界公布的測試卡號 —— 預覽不要輸入真的卡號。 */
    if (o.demo) {
      var box0 = sh.querySelector("#ECPayPayment");
      box0.innerHTML = '<div class="ecpg-demoform"><div class="ecpg-demo">' + (en ? "Preview only — sample fields, nothing is sent and nothing is charged." : "預覽：示意欄位，不會送出、不會建立訂單、不會扣款") + "</div>" +
        '<dl class="ecpay-cit-item"><dt class="ecpay-cit-title">' + (en ? "Card number" : "卡號") + '</dt><dd><input type="tel" name="CardNo" inputmode="numeric" maxlength="19" value="4311 9522 2222 2222"></dd></dl>' +
        '<div class="ecpay-cit-item-box">' +
          '<dl><dt class="ecpay-cit-title">' + (en ? "Expires" : "有效期限") + '</dt><dd><input type="tel" id="CardValid" inputmode="numeric" maxlength="7" placeholder="MM / YY"></dd></dl>' +
          '<dl><dt class="ecpay-cit-title">' + (en ? "Security code" : "安全碼") + '</dt><dd><input type="tel" inputmode="numeric" maxlength="4" placeholder="000"></dd></dl>' +
        "</div>" +
        '<dl class="ecpay-cit-item"><dt class="ecpay-cit-title">' + (en ? "Card holder" : "持卡人英文姓名") + '</dt><dd><input type="text" id="CardholderName" placeholder="' + (en ? "YOUR NAME" : "英文姓名") + '"></dd></dl></div>';
      wait.remove(); payBtn.disabled = false; ecpgEase(sh); ecpgDress(sh, en);
      payBtn.addEventListener("click", function () {
        if (payBtn.disabled) return; pmBusy(payBtn);
        setTimeout(function () { pmDone(payBtn, function () { close(false); if (o.onPaid) o.onPaid({ demo: true }, "預覽"); }); }, 900);
      });
      return { close: close, el: sh };
    }
    ecpgLoad(o.server).then(function () {
      var draw = function () {
        window.ECPay.createPayment(o.token, en ? window.ECPay.Language.enUS : window.ECPay.Language.zhTW, function (err2) {
          if (err2) { failForm(); return; }
          wait.remove(); payBtn.disabled = false; ecpgEase(sh); ecpgDress(sh, en);
        }, "V2");
      };
      if (ECPG.init === o.server) { draw(); return; }   // 綠界 SDK 同一頁只能初始化一次，第二次打開面板直接畫欄位
      window.ECPay.initialize(o.server, 1, function (err) {
        if (err) { failForm(); return; }
        ECPG.init = o.server; draw();
      });
    }).catch(failForm);

    payBtn.addEventListener("click", function () {
      if (payBtn.disabled) return; pmBusy(payBtn);
      var method = (function () {   // 付款方式（新卡＝卡別＋末四碼；記住的卡＝選中那一列）
        if (sh.classList.contains("ecpg-new")) {
          var cn = sh.querySelector('#ECPayPayment input[name="CardNo"]'), d = String(cn && cn.value || "").replace(/\D/g, "");
          return (ecpgBrand(d) || String((sh.querySelector(".ecpg-bank") || {}).textContent || "") || (en ? "Card" : "信用卡")) + (d.length >= 4 ? " •••• " + d.slice(-4) : "");
        }
        var ro = sh.querySelector(".ecpg-row.on b"); return ro ? ro.textContent : (en ? "Card" : "信用卡");
      })();
      window.ECPay.getPayToken(function (info, err) {
        if (err || !info || !info.PayToken) { pmFail(payBtn); banner(err && (err.message || err) || (en ? "Please check the card details." : "請確認卡號、有效期限和安全碼。")); return; }
        fetch(o.payUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ no: o.no, payToken: info.PayToken, email: o.email }) })
          .then(function (r) { return r.json(); })
          .then(function (r) {
            if (r && r.ok && r.threeD) { done = true; closed(); pmGo(payBtn, function () { if (o.onThreeD) o.onThreeD(r.threeD, method); else location.href = r.threeD; }); return; }
            if (r && r.ok && r.paid) { pmDone(payBtn, function () { close(false); if (o.onPaid) o.onPaid(r, method); }); return; }
            pmFail(payBtn); banner(r && r.message || (en ? "Payment failed. Try another card." : "付款沒有成功，可以換一張卡再試。"));
          }).catch(function () { pmFail(payBtn); banner(en ? "Network problem. Please try again." : "網路不穩，請再按一次付款。"); });
      });
    });
    return { close: close, el: sh };
  }

  window.ecpgSheet = { open: open };
})();
