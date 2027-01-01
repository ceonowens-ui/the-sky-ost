/* 2/14 演唱會周邊：微風國際 2026-12-31 給的六樣。
   品名、價錢、限量、日期照微風的「the sky.周邊敘述.docx」；尺寸和「有底」照托特包的圖，卡包內容照卡包背面印的字。
   這個檔管：SHOP 的周邊區、商品頁、購物車和結帳、刷卡面板、付款結果、周邊訂單，還有買門票時加購小卡的那一塊。
   價錢、剩幾件、開賣了沒，一律以測試後台（m144）的 /ticket/merch 為準；下面寫的價錢只在還沒連上時先顯示。
   登入、頁面疊層、綠界欄位這些共用的東西，由購票檔用 kit() 交進來，這裡不重寫一份。 */
(function () {
  "use strict";
  var DIR = "shop-assets/merch-0214/", V = "?v=3", EV = "meet-20270214", MAILTO = "heartbeats0693@gmail.com";
  var DAY1_END = Date.parse("2027-01-16T00:00:00+08:00");   /* 1/15 當天優惠到這一刻為止，之後只寫一般售價 */
  var SHOW_DAY = Date.parse("2027-02-14T00:00:00+08:00");

  var ITEMS = [
    { id: "tee", pics: ["tee"], day1: 880, price: 1080, sizes: ["S", "M", "L", "XL"],
      zh: { name: "豆皮雲朵 T", full: "The Sky 豆皮雲朵 T", fit: "經紀人 176 公分、70 公斤，穿 M 合身、微寬鬆。",
        rows: [["1/15 下單", "製作約 15 天。要看製作數量和過年貨運，不保證 2/14 一定拿得到。"], ["1/17–1/31 下單", "3 月中之後收到，台灣不加運費。"]] },
      en: { name: "Cloud Tee", full: "The Sky Cloud Tee", fit: "Our manager is 176 cm, 70 kg and wears M: fitted, slightly relaxed.",
        rows: [["Order on Jan 15", "Takes about 15 days to make. We can’t promise it will be ready by Feb 14."], ["Order Jan 17–31", "Arrives after mid-March. No extra shipping within Taiwan."]] } },
    { id: "poster", pics: ["poster", "poster1", "poster2"], day1: 420, price: 480,
      zh: { name: "演唱會海報", full: "The Sky 演唱會海報", tag: "A、B 兩款一組", rows: [["內容", "A3 燙銀海報，A 款和 B 款各一張。"], ["數量", "不限量，1/31 最後下訂。"]] },
      en: { name: "Concert Posters", full: "The Sky Concert Posters", tag: "Set of two", rows: [["Includes", "Two A3 silver-foil posters, A and B."], ["Quantity", "Not limited. Last orders Jan 31."]] } },
    { id: "cardA", pics: ["cardA"], price: 150, addon: true,
      zh: { name: "限定小卡 A 款", full: "The Sky 限定小卡 A 款", tag: "限量 100 組", rows: [["內容", "A 款拼圖卡。"], ["怎麼買", "買演唱會門票時才能加購，一張票可以加一組。"]] },
      en: { name: "Photo Card A", full: "The Sky Photo Card A", tag: "100 sets only", rows: [["Includes", "Puzzle card, version A."], ["How to buy", "Add it when you buy a concert ticket. One set per ticket."]] } },
    { id: "cardB", pics: ["cardB"], price: 150, addon: true,
      zh: { name: "限定小卡 B 款", full: "The Sky 限定小卡 B 款", tag: "限量 100 組", rows: [["內容", "B 款拼圖卡。"], ["怎麼買", "買演唱會門票時才能加購，一張票可以加一組。"]] },
      en: { name: "Photo Card B", full: "The Sky Photo Card B", tag: "100 sets only", rows: [["Includes", "Puzzle card, version B."], ["How to buy", "Add it when you buy a concert ticket. One set per ticket."]] } },
    { id: "pack", pics: ["pack", "pack2"], day1: 399, price: 429,
      zh: { name: "The Sky 卡包", full: "The Sky 卡包", tag: "限量 1,588 包", rows: [["內容", "Chance 卡包第二彈，每包隨機。\n一般卡 12 款\nSAR 卡 3 款\n靜電換裝組 4 款"]] },
      en: { name: "The Sky Card Pack", full: "The Sky Card Pack", tag: "1,588 packs only", rows: [["Includes", "Chance card pack, volume 2. Cards are random.\n12 normal card designs\n3 SAR card designs\n4 static-cling dress-up sets"]] } },
    { id: "tote", pics: ["tote"], day1: 299, price: 349,
      zh: { name: "豆皮托特包", full: "The Sky 豆皮托特包", rows: [["大小", "寬 31 公分、高 36 公分，有底。"]] },
      en: { name: "Tote Bag", full: "The Sky Tote Bag", rows: [["Size", "31 cm wide, 36 cm tall, with a flat base."]] } }
  ];

  var K = null;      /* 購票檔交進來的共用工具 */
  var S = null;      /* 購票檔的狀態（登入、開著哪幾頁、周邊訂單） */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function nt(n) { return "NT$" + Number(n).toLocaleString("en-US"); }
  function get(id) { return ITEMS.filter(function (i) { return i.id === id; })[0] || null; }
  function EN() { return K ? K.en() : window.SKY_LANG === "en"; }
  function L(zh, en) { return EN() ? en : zh; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function readJ(k) { try { return JSON.parse(lsGet(k) || "null"); } catch (e) { return null; } }
  function put(el, h) { if (el && el.__h !== h) { el.__h = h; el.innerHTML = h; return true; } return false; }
  function text(el, t) { if (el && el.textContent !== t) el.textContent = t; }
  function off() { return navigator.onLine === false; }

  /* ---------- 後台的周邊資料：價錢、剩幾件、開賣了沒 ---------- */
  var M = null, MT = 0, skew = 0, lands = [], loading = null, failed = false;
  function ms(x) { return typeof x === "number" ? x : Date.parse(x || "") || 0; }
  function now() { return Date.now() + skew; }
  function load(force) {
    if (!K || K.demo) return Promise.resolve(null);
    if (loading) return loading;
    if (!force && M && Date.now() - MT < (M.onSale === false ? 5000 : 60000) && !(M.first && now() >= ms(M.day2))) return Promise.resolve(M);   /* 暫停販售時問勤一點，恢復了馬上能買 */
    if (!force && failed && Date.now() - MT < 8000) return Promise.resolve(M);
    loading = send("/ticket/merch?eventId=" + EV, null, 9000).then(function (r) {
      var j = r.j;
      if (!j.ok || !j.merch || j.merch.v !== "m14" || !j.merch.items) throw new Error("merch");
      M = j.merch; skew = ms(M.now) - Date.now(); lands = j.ship && Array.isArray(j.ship.countries) ? j.ship.countries : []; failed = false;
    }).catch(function () { failed = true; }).then(function () { MT = Date.now(); loading = null; redraw(); return M; });
    return loading;
  }
  /* 每一種回覆碼的內容都讀：後台拒絕的原因寫在裡面。連不上、逾時、不是我們的格式 → 丟出去，由呼叫的人決定（送出刷卡之後一律當「不知道結果」） */
  function send(path, body, wait) {
    var ac = window.AbortController ? new AbortController() : null, o = body ? { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify(body) } : { cache: "no-store" };
    if (ac) o.signal = ac.signal; o.redirect = "error";
    return new Promise(function (ok, no) {
      var t = setTimeout(function () { try { if (ac) ac.abort(); } catch (e) {} no(new Error("timeout")); }, wait || 9000);
      fetch(K.api() + path, o).then(function (r) {
        return r.text().then(function (x) { clearTimeout(t); var j = JSON.parse(x); if (!j || typeof j.ok !== "boolean") throw new Error("shape"); ok({ s: r.status, j: j }); });
      }).catch(function (e) { clearTimeout(t); no(e); });
    });
  }
  function srv(k) { return M && M.items && M.items[k] || null; }
  function keysOf(i) { return i.sizes ? i.sizes.map(function (z) { return i.id + z; }) : [i.id]; }
  function idOf(k) { return /^tee/.test(k) ? "tee" : k; }
  function sizeOf(k) { return /^tee/.test(k) ? k.slice(3) : ""; }
  function first() { return M ? now() < ms(M.day2) : Date.now() < DAY1_END; }
  function priceK(k) { var x = srv(k), i = get(idOf(k)); return x ? Number(x.price) : i ? (i.day1 && first() ? i.day1 : i.price) : 0; }
  function fullK(k) { var x = srv(k), i = get(idOf(k)); return x ? Number(x.full) : i ? i.price : 0; }
  function cheap(i) { var k = keysOf(i)[0]; return priceK(k) < fullK(k); }   /* 現在是 1/15 當天的優惠價 */
  function leftK(k) { var x = srv(k); return x && x.left != null ? Math.max(0, Number(x.left) || 0) : Infinity; }
  function goneI(i) { return !!M && keysOf(i).every(function (k) { return !srv(k) || leftK(k) < 1; }); }
  function open() { return !!(M && M.open); }
  function shut() { return !!M && !M.open && now() >= ms(M.cutoff); }   /* 過了 1/31 */
  function closedTx() { return shut() ? L("1/31 已截止", "Sales ended Jan 31") : M && M.onSale === false ? L("暫停販售", "Sales paused") : L("1/15 開賣", "On sale Jan 15"); }
  function maxQ() { return M && Number(M.maxQ) || 10; }
  function maxAll() { return M && Number(M.maxAll) || 30; }
  function shortK(k) { var i = get(idOf(k)); return i ? (EN() ? i.en : i.zh).name : k; }
  function nameK(k) { var z = sizeOf(k); return shortK(k) + (z ? L("（" + z + "）", " (" + z + ")") : ""); }
  function pcs(n) { return L(n + " 件", n === 1 ? "1 item" : n + " items"); }

  /* ---------- 購物車（存在這支手機；付款成功才拿掉買走的） ---------- */
  function cart() {
    var o = readJ("wm14:cart") || {}, c = {};
    ITEMS.forEach(function (i) { if (!i.addon) keysOf(i).forEach(function (k) { var n = Math.floor(Number(o[k])); if (n > 0) c[k] = Math.min(n, 10); }); });
    return c;
  }
  function saveCart(c) { lsSet("wm14:cart", Object.keys(c).length ? JSON.stringify(c) : null); }
  function lines() { var c = cart(); return Object.keys(c).map(function (k) { return { k: k, id: idOf(k), n: c[k], price: priceK(k) }; }); }
  function count() { return lines().reduce(function (a, l) { return a + l.n; }, 0); }
  function goods() { return lines().reduce(function (a, l) { return a + l.n * l.price; }, 0); }
  function hasTee() { return lines().some(function (l) { return l.id === "tee"; }); }
  function onlyTee() { var x = lines(); return !!x.length && x.every(function (l) { return l.id === "tee"; }); }
  function abroad() { return M && Number(M.abroad) || 500; }
  function over() { return F().to === "overseas"; }
  function fee() { return over() ? abroad() : 0; }
  function stop(l) { var x = leftK(l.k); return x < 1 ? "gone" : x < l.n ? "few" : ""; }

  /* ---------- 領取資料：跟著現在登入的帳號，登出就清掉。台灣和海外的地址分開記，換來換去不會寄錯 ---------- */
  var form = null, kept = null;
  function me() { return K ? String(K.email() || "").trim().toLowerCase() : ""; }
  function F() {
    var em = S && S.session ? me() : "";
    if (!form || form.em !== em) {
      var o = em ? readJ("wm14:form") : null, to = form && !form.em && em ? form.to : "";   /* 先選好領取方式才登入 → 選好的留著 */
      if (o && o.em !== em) { o = null; lsSet("wm14:form", null); }
      if (kept && kept.em === em) o = kept;                                                  /* 登入過期、同一個人再登入 → 剛剛打的還在 */
      form = o || { em: em, to: "pickup" }; if (to) form.to = to;
      form.tw = form.tw || {}; form.ov = form.ov || {}; form.typed = form.typed || {}; kept = null;
    }
    if (em) {
      var w = K.who(), a = K.saved(), put1 = function (o1, k, v) { if (!o1[k] && v && !form.typed[k]) o1[k] = v; };
      put1(form, "name", w.name); put1(form, "phone", w.phone);
      if (a.addr && !form.typed.addr) { if (a.country && a.country !== "TW") { put1(form.ov, "country", a.country); if (form.ov.country === a.country) { put1(form.ov, "postal", a.postal); put1(form.ov, "addr", a.addr); } } else { put1(form.tw, "postal", a.postal); put1(form.tw, "addr", a.addr); } }
    }
    return form;
  }
  function boxOf(k) { var f = F(); return k === "country" ? f.ov : k === "postal" || k === "addr" ? (f.to === "overseas" ? f.ov : f.tw) : f; }
  function val(k) { return String(boxOf(k)[k] || "").trim(); }
  function saveForm() { if (form && form.em) lsSet("wm14:form", JSON.stringify({ em: form.em, to: form.to, name: form.name, phone: form.phone, tw: form.tw, ov: form.ov })); }
  function forget() { form = null; JUST = null; openQr = ""; tell = null; showBad = {}; lsSet("wm14:form", null); }
  function needAddr() { return over() || hasTee(); }
  function land(code) { return lands.filter(function (c) { return c[0] === code; })[0] || null; }
  function landName(c) { return EN() ? K.tr(c[1]) : c[1]; }
  function noPostal() { return ["HK", "MO"].indexOf(val("country")) >= 0; }
  function fields() { var f = ["name", "phone"]; if (over()) f.push("country"); if (needAddr()) f.push("postal", "addr"); return f; }   /* 這次要填哪幾格 */
  function wrong(k) {   /* 這一格的問題；沒有問題回空字串 */
    var v = val(k), r;
    if (k === "name") { r = K.nickCheck(v); return !v ? L("請填姓名", "Please enter your name") : r.err || v.length < 2 ? L("請填完整的姓名", "Please enter your full name") : ""; }
    if (k === "phone") { if (!v) return L("請填手機號碼", "Please enter your mobile number"); r = K.phoneCheck(v); return !r.err ? "" : EN() && /[^\x00-\x7f]/.test(r.err) ? "Please check your mobile number" : r.err; }
    if (k === "country") return !v || v === "TW" || lands.length && !land(v) ? L("請選寄送的國家或地區", "Please choose a country or region") : "";
    if (k === "postal") return over() && !v && !noPostal() ? L("請填郵遞區號", "Please enter a postal code") : "";
    if (k === "addr") return v.length < 6 ? L("請填完整地址", "Please enter your full address") : "";
    return "";
  }
  function firstWrong() { return fields().filter(wrong)[0] || ""; }

  /* ---------- SHOP 的周邊區 ---------- */
  function later(i, en) { return (en ? "From Jan 16 " : "1/16 起 ") + nt(fullK(keysOf(i)[0])); }
  function tile(i, en) {
    var t = en ? i.en : i.zh, d = cheap(i);
    return '<button type="button" class="wm14-it" data-act="wm14-open" data-id="' + i.id + '">' +
      '<img src="' + DIR + i.pics[0] + '-s.webp' + V + '" width="600" height="600" alt="" loading="lazy" decoding="async">' +
      '<span class="wm14-it-t"><b>' + esc(t.name) + '</b><em>' + nt(priceK(keysOf(i)[0])) + '</em>' +
      '<span>' + esc(goneI(i) ? (en ? "Sold out" : "賣完了") : d ? later(i, en) : i.addon ? (en ? "Add-on with a ticket" : "買票才能加購") : t.tag || "") + '</span></span></button>';
  }
  function orderBar() { var o = orders().length; return o ? '<button type="button" class="wm14-bar" data-wm="orders"><b>' + L("我的周邊訂單", "My merch orders") + '</b><i>' + L("看訂單和領取 QR", "Orders & pickup QR") + '</i></button>' : ""; }
  function bars() {   /* 購物車有東西、或買過周邊，才出現 */
    var n = K ? count() : 0;
    return (n ? '<button type="button" class="wm14-bar on" data-wm="cart"><b>' + L("購物車", "Your bag") + '</b><span>' + pcs(n) + '・' + nt(goods()) + '</span><i>' + L("去結帳", "Check out") + '</i></button>' : "") + (K ? orderBar() : "");
  }
  function when(en) { return shut() ? (en ? "Sales ended Jan 31" : "1/31 已截止") : open() ? (en ? "On sale until Jan 31" : "販售到 1/31") : (en ? "Jan 15 – Jan 31" : "1/15 開賣，1/31 截止"); }
  function grid(en) { return ITEMS.map(function (i) { return tile(i, en); }).join(""); }
  var HOME = {};
  function home(en) {
    if (K) load();
    HOME = { when: when(en), bars: bars(), grid: grid(en) };
    return '<section class="wm14" id="wm14" aria-labelledby="wm14-h">' +
      '<div class="wm14-hero"><img src="' + DIR + 'hero.webp' + V + '" width="1240" height="1000" alt="CHANCE" loading="lazy" decoding="async"></div>' +
      '<div class="wm14-hd"><h2 class="sv3-block-h" id="wm14-h">' + (en ? "Concert Merch" : "演唱會周邊") + '</h2>' +
      '<p class="wm14-when" data-wh="when">' + HOME.when + '</p>' +
      '<p>' + (en ? "Pick up at the concert, Feb 14" : "2/14 演唱會現場領取") + '</p></div>' +
      '<div class="wm14-bars" data-wh="bars">' + HOME.bars + '</div>' +
      '<div class="wm14-grid" data-wh="grid">' + HOME.grid + '</div></section>';
  }
  function redraw() {   /* 資料或購物車變了：只換變的那幾塊，頁面不跳 */
    var h = document.getElementById("wm14"), en = EN();
    if (h) [["when", when(en)], ["bars", bars()], ["grid", grid(en)]].forEach(function (x) { var e = h.querySelector('[data-wh="' + x[0] + '"]'); if (e && e.__h === undefined) e.__h = HOME[x[0]]; put(e, x[1]); });
    if (!K) return;
    S.layers.slice().forEach(function (n) { if (/^wm14/.test(n)) K.renderLayer(n); });
    if (S.layers.indexOf("checkout") >= 0) K.ticketSync();
  }

  /* ---------- 商品頁 ---------- */
  var picked = {}, addedAt = 0;
  function footHTML(i) {
    var b = function (a, t, cls) { return '<button type="button" class="wm14d-cta' + (cls || "") + '"' + (a ? ' data-wm="' + a + '" data-id="' + i.id + '"' : " disabled") + '>' + esc(t) + '</button>'; };
    if (goneI(i)) return b("", L("賣完了", "Sold out"));
    if (!K || K.demo) return b("", L("1/15 開賣", "On sale Jan 15"));
    if (!M) return failed ? b("retry", L("重新載入", "Reload")) : b("", L("載入中…", "Loading…"));
    if (!open()) return b("", closedTx());
    if (i.addon) return b("ticket", L("去買門票加購", "Add it to a ticket"));
    var n = count(); return n ? '<div class="two">' + b("add", L("加入購物車", "Add to bag"), " l") + b("cart", L("去結帳（" + n + "）", "Check out (" + n + ")")) + '</div>' : b("add", L("加入購物車", "Add to bag"));
  }
  function sizesHTML(i) { return i.sizes.map(function (z) { var no = !!M && leftK(i.id + z) < 1; return '<button type="button" role="radio" aria-checked="' + (picked[i.id] === z && !no) + '" data-wm-size="' + z + '"' + (no ? " disabled" : "") + '>' + z + '</button>'; }).join(""); }
  function priceHTML(i, en) {
    var d = cheap(i);
    return '<p class="wm14d-price"><b>' + nt(priceK(keysOf(i)[0])) + '</b><span>' + (i.addon ? (en ? "with a concert ticket" : "買門票加購價") : d ? (en ? "Jan 15 only" : "1/15 當天優惠價") : "") + '</span></p>' + (d ? '<p class="wm14d-later">' + later(i, en) + '</p>' : "");
  }
  function bagHTML() { var n = K ? count() : 0; return n ? '<button type="button" class="wm14d-bag" data-wm="cart" aria-label="' + L("購物車，" + n + " 件", "Your bag, " + pcs(n)) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.4 8.6h13.2l1 11.4H4.4zM8.8 8.6V7.2a3.2 3.2 0 0 1 6.4 0v1.4"/></svg><b>' + n + '</b></button>' : ""; }
  function detail(i, en) {
    var t = en ? i.en : i.zh, n = i.pics.length;
    var row = function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; };
    var rows = t.rows.concat([
      en ? ["On sale", "Jan 15 – Jan 31"] : ["購買時間", "1/15 – 1/31"]],
      i.sizes ? [] : [en ? ["Pick up", "At the concert on Feb 14."] : ["領取", "2/14 演唱會當天，現場領取。"]],
      i.addon ? [] : [en ? ["Overseas", "Shipping adds NT$500 per order."] : ["海外寄送", "一筆訂單加 NT$500。"]]);
    return '<div class="wm14d">' +
      '<div class="wm14d-top"><button type="button" class="wm14d-back" data-act="back"><i aria-hidden="true">‹</i><span>' + (en ? "Back" : "返回") + '</span></button><div data-w="bag"></div></div>' +
      '<div class="wm14d-pics"' + (n > 1 ? ' tabindex="0" role="group" aria-label="' + (en ? "Photos, swipe to see more" : "商品照片，左右滑動") + '"' : '') + '>' +
        i.pics.map(function (p, k) { return '<img src="' + DIR + p + '.webp' + V + '" width="1200" height="1200" alt="' + esc(t.full) + (n > 1 ? " " + (k + 1) : "") + '">'; }).join("") + '</div>' +
      (n > 1 ? '<div class="wm14d-dots" aria-hidden="true">' + i.pics.map(function (p, k) { return '<i' + (k ? '' : ' class="on"') + '></i>'; }).join("") + '</div>' : '') +
      '<div class="wm14d-tx"><h1>' + esc(t.full) + '</h1>' + (t.tag ? '<p class="wm14d-tag">' + esc(t.tag) + '</p>' : '') +
      '<div data-w="price"></div>' +
      (i.sizes ? '<div class="wm14d-size"><h2 id="wm14-sz">' + (en ? "Size" : "尺寸") + '</h2><div role="radiogroup" aria-labelledby="wm14-sz" data-w="size"></div><p class="need" role="alert" hidden>' + (en ? "Please choose a size first" : "請先選尺寸") + '</p><p>' + esc(t.fit) + '</p></div>' : '') +
      '<dl class="wm14d-rows">' + rows.map(row).join("") + '</dl>' +
      '<p class="wm14d-note">' + (en ? "Photos are for reference." : "商品圖片為示意圖。") + '</p></div>' +
      '<div class="wm14d-foot" data-w="foot"></div></div>';
  }
  /* 商品頁裡自己的兩個小動作：滑照片時換點點、選尺寸 */
  function bind(el) {
    if (el.__wm14) return; el.__wm14 = 1;
    el.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-wm-size]"); if (!b || b.disabled) return;
      picked.tee = b.getAttribute("data-wm-size"); if (K) K.hap(6);
      [].forEach.call(b.parentNode.children, function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); });
      var need = el.querySelector(".wm14d-size .need"); if (need) need.hidden = true;
    });
    el.addEventListener("scroll", function (e) {
      var p = e.target; if (!p.classList || !p.classList.contains("wm14d-pics")) return;
      var k = Math.round(p.scrollLeft / Math.max(1, p.clientWidth)), dots = el.querySelectorAll(".wm14d-dots i");
      [].forEach.call(dots, function (x, n) { x.classList.toggle("on", n === k); });
    }, true);
  }
  function paint(el, id, en) {
    var i = get(id), key = id + (en ? "/en" : "/zh"), W = function (k) { return el.querySelector('[data-w="' + k + '"]'); }; if (!i) return "";
    if (el.__wm14key !== key) { el.__wm14key = key; el.innerHTML = detail(i, en); }
    put(W("bag"), bagHTML()); put(W("price"), priceHTML(i, en)); put(W("foot"), footHTML(i)); if (i.sizes) put(W("size"), sizesHTML(i));
    bind(el); return en ? i.en.full : i.zh.full;
  }
  function add(id) {
    var i = get(id), el = K.layerEl("wm14"); if (!i || i.addon || !open() || Date.now() - addedAt < 350) return;   /* 手抖連點兩下只算一件 */
    var z = i.sizes ? picked[id] : "", k = id + (z || "");
    if (i.sizes && (!z || leftK(k) < 1)) {
      var box = el && el.querySelector(".wm14d-size"), need = box && box.querySelector(".need");
      if (need) need.hidden = false; K.hap([30, 30, 30]);
      if (box) try { box.scrollIntoView({ block: "center", behavior: K.still ? "auto" : "smooth" }); } catch (e) {}
      return;
    }
    var c = cart(), n = (c[k] || 0) + 1;
    if (n > leftK(k)) return note(L("只剩 " + leftK(k) + " 件，都在購物車裡了", leftK(k) + " left, all in your bag"));
    if (n > maxQ()) return note(L("同一種最多買 " + maxQ() + " 件", "Up to " + maxQ() + " of the same item"));
    if (count() >= maxAll()) return note(L("一筆訂單最多 " + maxAll() + " 件", "Up to " + maxAll() + " items per order"));
    c[k] = n; saveCart(c); addedAt = Date.now(); tell = null; K.hap([12, 40, 12]); redraw();
    note(L("已加入購物車", "Added to your bag"), nameK(k) + (n > 1 ? " × " + n : ""), "ok");
  }
  var banner = null;
  function note(t, body, icon, tap) {
    try { if (banner) banner.hide(); } catch (e) {} banner = null;
    try { if (window.skyBanner) { banner = window.skyBanner({ title: t, body: body || "", icon: icon || "info", ms: 3200, onTap: tap || null }); return; } } catch (e) {}
    if (K) K.toast(t);
  }

  /* ---------- 購物車和結帳（同一頁） ---------- */
  var busy = false, tell = null, showBad = {};
  function rowsHTML() {
    var all = count();
    return lines().map(function (l) {
      var i = get(l.id), st = stop(l), nm = esc(nameK(l.k)), top = Math.min(maxQ(), leftK(l.k));
      return '<li' + (st ? ' class="no"' : "") + '><img src="' + DIR + i.pics[0] + '-s.webp' + V + '" width="168" height="168" alt=""><div class="t"><b>' + esc(shortK(l.k)) + '</b>' +
        (sizeOf(l.k) ? '<span>' + L("尺寸 ", "Size ") + sizeOf(l.k) + '</span>' : "") + (st ? '<em>' + (st === "gone" ? L("賣完了，請先拿掉", "Sold out. Please remove it") : L("只剩 " + leftK(l.k) + " 件", "Only " + leftK(l.k) + " left")) + '</em>' : "") + '</div>' +
        '<div class="s"><strong>' + nt(l.price * l.n) + '</strong><span class="st" role="group" aria-label="' + nm + '">' + (st === "gone" ? '<button type="button" class="rm" data-wm="less" data-k="' + l.k + '" data-n="0">' + L("拿掉", "Remove") + '</button>' :
          '<button type="button" data-wm="less" data-k="' + l.k + '" aria-label="' + (l.n > 1 ? L("減少一件", "One less") : L("拿掉", "Remove")) + '">−</button><b class="n" aria-live="polite">' + l.n + '</b>' +
          '<button type="button" data-wm="more" data-k="' + l.k + '" aria-label="' + L("增加一件", "One more") + '"' + (l.n >= top || all >= maxAll() ? " disabled" : "") + '>＋</button>') + '</span></div></li>';
    }).join("");
  }
  function wayHTML() {
    var tee = hasTee(), late = !first(), only = tee && late && onlyTee(), to = F().to;
    var o = function (v, t, s) { return '<button type="button" class="wm14c-way" role="radio" aria-checked="' + (to === v) + '" data-wm="way" data-to="' + v + '"><i class="rd" aria-hidden="true"></i><span><b>' + esc(t) + '</b><span>' + esc(s) + '</span></span></button>'; };
    return o("pickup", only ? L("寄到台灣", "Ship within Taiwan") : L("2/14 演唱會現場領取", "Pick up at the concert, Feb 14"),
        only ? L("3 月中之後收到，不加運費", "Arrives after mid-March, free shipping") : !tee ? L("不用運費", "No shipping fee") :
        late ? L("T 恤另外寄給你，3 月中之後收到，不加運費", "Your tee ships separately and arrives after mid-March, free of charge") :
        L("T 恤趕不上 2/14 的話，之後寄到你填的地址", "If the tee isn’t ready by Feb 14, we’ll ship it to your address afterwards")) +
      o("overseas", L("寄到海外", "Ship overseas"), L("整筆寄出，運費 " + nt(abroad()), "The whole order ships for " + nt(abroad())));
  }
  function inp(k, label, attrs) {
    var bad = showBad[k] ? wrong(k) : "", cls = ' class="tk-in o14-in' + (bad ? " err" : "") + '" id="wm14-' + k + '" data-wf="' + k + '" aria-describedby="wm14e-' + k + '"' + (bad ? ' aria-invalid="true"' : "");
    return '<label for="wm14-' + k + '">' + esc(label) + '</label>' + (k === "country" ?
      '<select' + cls + attrs + '><option value="">' + L("請選擇", "Choose") + '</option>' + lands.filter(function (c) { return c[0] !== "TW"; }).map(function (c) { return '<option value="' + esc(c[0]) + '"' + (val("country") === c[0] ? " selected" : "") + '>' + esc(landName(c)) + '</option>'; }).join("") + '</select>' :
      '<input' + cls + ' value="' + esc(boxOf(k)[k] || "") + '"' + attrs + '>') + '<p class="tk-ferr" id="wm14e-' + k + '" data-we="' + k + '"' + (bad ? "" : " hidden") + '>' + esc(bad) + '</p>';
  }
  function whoHTML() {
    var ov = over(), h2 = '<div class="hd"><h2>' + (ov ? L("收件資料", "Shipping details") : L("領取資料", "Your details")) + '</h2></div>';
    if (!S.session) return h2 + '<button type="button" class="o14-sec" data-wm="login">' + L("用 Email 驗證碼登入", "Sign in with an email code") + '</button><p class="ht">' + L("不用先註冊。訂單和領取 QR 都跟著這個 Email。", "No sign-up needed. Your order and pickup QR stay with this email.") + '</p>';
    return h2 + inp("name", ov ? L("收件人姓名", "Recipient’s name") : L("姓名", "Name"), ' type="text" autocomplete="name" maxlength="40" enterkeyhint="next" placeholder="' + L("例如：王小明", "Full name") + '"') +
      inp("phone", L("手機號碼", "Mobile number"), ' type="tel" inputmode="tel" autocomplete="tel" maxlength="20" enterkeyhint="next" placeholder="' + (ov || EN() ? "+852 91234567" : "0912345678") + '"') +
      (ov ? inp("country", L("國家或地區", "Country or region"), ' autocomplete="country"') : "") +
      (needAddr() ? (ov ? "" : '<p class="wm14c-tee">' + (first() ? L("T 恤趕不上 2/14 的話，寄到下面這個台灣地址。", "If the tee isn’t ready by Feb 14, we’ll ship it to this address in Taiwan.") : L("T 恤 3 月中之後，寄到下面這個台灣地址。", "Your tee ships to this address in Taiwan after mid-March.")) + '</p>') +
        inp("postal", ov && !noPostal() ? L("郵遞區號", "Postal code") : L("郵遞區號（可以不填）", "Postal code (optional)"), ' type="text" autocomplete="postal-code" maxlength="16" enterkeyhint="next"') +
        inp("addr", L("地址", "Address"), ' type="text" autocomplete="street-address" maxlength="160" enterkeyhint="done" placeholder="' + (ov ? L("街道、門牌、城市", "Street, building, city") : L("縣市、路、號、樓", "City, road, number, floor")) + '"') : "") +
      '<div class="o14-mail"><p>' + L("訂單和電子發票寄到 ", "Your order and e-invoice go to ") + '<b>' + esc(me()) + '</b></p></div>';
  }
  function sumHTML() {
    var g = goods(), f = fee(), r = function (k, v, c) { return '<div' + (c ? ' class="' + c + '"' : "") + '><dt>' + k + '</dt><dd><span>' + v + '</span></dd></div>'; };
    return '<div class="r14-card"><dl class="r14-kv">' + r(L("商品", "Items"), nt(g)) + r(L("運費", "Shipping"), f ? nt(f) : L("不用運費", "Free")) + r(L("應付金額", "Total"), nt(g + f), "tot") + '</dl></div>' +
      '<p class="r14-n">' + L("收到後 7 天內可以退貨，商品要保持全新、包裝完整。退貨請寫信到 ", "You can return items within 7 days of receiving them, unused and in the original packaging. Email ") + '<b>' + MAILTO + '</b></p>';
  }
  function step() {   /* 下面那顆按鈕現在該做什麼 */
    if (waiting()) return { a: "check", t: L("查詢付款結果", "Check payment"), n: L("上一筆付款還沒有結果，先查一下", "Your last payment has no result yet. Check it first.") };
    if (!M) return failed ? { a: "retry", t: L("重新載入", "Reload"), n: L("現在連不上，沒有扣款", "Can’t connect right now. You were not charged.") } : { t: L("載入中…", "Loading…") };
    if (!open()) return { t: closedTx() };
    if (lines().some(stop)) return { a: "fix", t: L("先調整數量", "Adjust your bag first") };
    if (!S.session) return { a: "login", t: L("登入後結帳", "Sign in"), m: 1 };
    if (firstWrong()) return { a: "fill", t: over() ? L("填寫收件資料", "Add details") : L("填寫領取資料", "Add your details"), m: 1 };
    return { a: "pay", t: L("前往付款", "Pay by card"), m: 1, n: L("按下後商品保留 10 分鐘，請在時間內刷卡", "Your items are held for 10 minutes while you pay") };
  }
  /* 按鈕只換字、不換掉整顆：打完字馬上按，手指底下的還是同一顆 */
  function drawDock(d) {
    var s = step(), b = d.querySelector(".o14-pay");
    if (!b) { d.innerHTML = '<p class="ht"></p><button type="button" class="o14-pay"><span class="n14-cost"><span class="n14-total"></span><b></b></span><span class="n14-next"></span></button>'; b = d.querySelector(".o14-pay"); }
    if (b.classList.contains("pm-busy")) K.pmFail(b);
    var h = d.querySelector(".ht"), c = b.querySelector(".n14-cost"); text(h, s.n || ""); h.hidden = !s.n;
    if (s.a) b.setAttribute("data-wm", s.a); else b.removeAttribute("data-wm");
    b.disabled = !s.a; c.hidden = !s.m; text(c.querySelector(".n14-total"), pcs(count())); text(c.querySelector("b"), nt(goods() + fee())); text(b.querySelector(".n14-next"), s.t);
  }
  function cartHTML() {
    return '<div class="o14 wm14c"><header><button type="button" class="bk" data-act="back" aria-label="' + L("返回", "Back") + '"><i aria-hidden="true"></i></button><h1>' + L("購物車", "Your bag") + '</h1><span></span></header><div class="o14-sc">' +
      '<div class="wm14c-none"><p>' + L("購物車是空的", "Your bag is empty") + '</p><button type="button" class="o14-sec" data-act="back">' + L("去看周邊", "Browse merch") + '</button></div>' +
      '<div class="wm14c-all"><ul class="wm14c-list" data-w="rows"></ul>' +
      '<div class="hd"><h2 id="wm14-way">' + L("怎麼拿到", "How you’ll get it") + '</h2></div><div class="wm14c-ways" role="radiogroup" aria-labelledby="wm14-way" data-w="way"></div>' +
      '<div class="wh" data-w="who"></div><div class="wm14c-sum" data-w="sum"></div></div></div>' +
      '<footer><div class="tk-msg" data-w="msg" role="alert"></div><div data-w="dock"></div></footer></div>';
  }
  function paintCart(el) {
    var en = EN() ? "en" : "zh", W = function (k) { return el.querySelector('[data-w="' + k + '"]'); }, title = L("購物車", "Your bag");
    K.css(); el.classList.add("o14-on");
    if (el.__wmc !== en) { el.__wmc = en; el.innerHTML = cartHTML(); bindCart(el); }
    var some = lines().length > 0; el.querySelector(".wm14c-none").hidden = some; el.querySelector(".wm14c-all").hidden = !some; el.querySelector("footer").hidden = !some;
    if (!some) return title;
    put(W("rows"), rowsHTML()); put(W("way"), wayHTML()); put(W("sum"), sumHTML());
    /* 欄位只在「要填的格子變了」才重畫；正在打字就先不動，離開那一格再畫 */
    var f = F(), t = f.typed, key = [en, S.session ? me() : "", f.to, needAddr(), first(), over() && noPostal(), lands.length, t.name || f.name, t.phone || f.phone, t.addr || val("addr")].join("|"), act = document.activeElement, who = W("who");
    if (who.__key !== key && !(act && act.tagName === "INPUT" && who.contains(act))) { who.__key = key; who.innerHTML = whoHTML(); }
    text(W("msg"), tell ? tell() : ""); if (!busy) drawDock(W("dock"));
    return title;
  }
  function sync() { if (K && S.layers.indexOf("wm14c") >= 0) K.renderLayer("wm14c"); }
  function say(fn) { tell = fn || null; sync(); if (fn) K.hap([30, 30, 30]); }   /* 存成函式：換語言重畫時字也跟著換 */
  function bindCart(el) {
    if (el.__wmcb) return; el.__wmcb = 1; var late = 0;
    var take = function (e) {
      var k = e.target.getAttribute && e.target.getAttribute("data-wf"), d; if (!k) return;
      boxOf(k)[k] = e.target.value; F().typed[k] = 1; saveForm(); mark(k, showBad[k] ? wrong(k) : "");
      if (k === "country" && e.type === "change") return sync();
      d = el.querySelector('[data-w="dock"]'); if (!busy && d) drawDock(d);
    };
    el.addEventListener("input", take); el.addEventListener("change", take);
    el.addEventListener("focusout", function (e) {
      var k = e.target.getAttribute && e.target.getAttribute("data-wf"); if (!k) return;
      if (k === "phone" && val(k) && !wrong(k)) { boxOf(k)[k] = K.phoneCheck(val(k)).v || val(k); saveForm(); }
      if (val(k)) { showBad[k] = 1; mark(k, wrong(k)); }
      clearTimeout(late); late = setTimeout(sync, 400);
    });
    el.addEventListener("keydown", function (e) {
      var k = e.key === "Enter" && !e.isComposing && e.target.getAttribute && e.target.getAttribute("data-wf"); if (!k) return;
      e.preventDefault(); var f = fields(), n = f[f.indexOf(k) + 1], x = n && el.querySelector("#wm14-" + n); if (x) x.focus(); else e.target.blur();
    });
  }
  function mark(k, tx) {
    var el = K.layerEl("wm14c"), i = el && el.querySelector("#wm14-" + k), p = el && el.querySelector('[data-we="' + k + '"]'); if (!i || !p) return;
    i.classList.toggle("err", !!tx); if (tx) i.setAttribute("aria-invalid", "true"); else i.removeAttribute("aria-invalid"); text(p, tx || ""); p.hidden = !tx;
  }
  function jump(k, tx) {   /* 跳到還沒填好的那一格 */
    var el = K.layerEl("wm14c"), i = el && el.querySelector("#wm14-" + k), sc = el && el.querySelector(".o14-sc"); if (!i || !sc) return;
    fields().forEach(function (x) { if (x === k || val(x)) { showBad[x] = 1; mark(x, wrong(x)); } }); if (tx) mark(k, wrong(k) || tx);
    sc.scrollTop += i.getBoundingClientRect().top - sc.getBoundingClientRect().top - 60;
    try { i.focus({ preventScroll: true }); } catch (e) { i.focus(); }
  }
  function setN(k, n) {
    if (busy) return; var c = cart(); if (n > 0) c[k] = Math.min(n, maxQ(), Math.max(1, leftK(k))); else delete c[k];
    saveCart(c); tell = null; K.hap(6); redraw();
  }
  function login(then) {
    K.sheet('<h3>' + L("登入後結帳", "Sign in to check out") + '</h3>' + K.loginPart(L("登入", "Sign in"), L("用 Email 登入，不用先註冊。訂單、領取 QR 和電子發票都寄到這個信箱。", "Sign in with your email. No sign-up needed. Your order, pickup QR and e-invoice go to this address.")) + '<button class="tk-btn g" data-sact="close">' + L("取消", "Cancel") + '</button>');
    K.sheetDark();
    K.bindLogin(function () { K.closeSheet(); tell = null; F(); saveForm(); K.loadMine(); redraw(); if (then) then(); });
  }

  /* ---------- 付款：草稿 → 保留 → 刷卡 ----------
     wm14:pay＝剛才那一筆。sent＝送去刷卡的時間、bank＝去過銀行驗證頁、seen＝查過了還沒有結果 */
  var PAY = "wm14:pay", ASIDE = "wm14:pay2", REPAY = 180000;
  function good(p) { return p && p.no && p.em && Date.now() - (p.t || 0) < 48 * 3600e3 ? p : null; }
  /* 同一支手機換過帳號：前一個人還沒有結果的那一筆先放旁邊，他再登入時拿回來，才不會不知道已經付好、又買一次 */
  function aside() { var o = readJ(ASIDE) || {}, r = {}; Object.keys(o).forEach(function (k) { if (good(o[k])) r[k] = o[k]; }); return r; }
  function setAside(o) { lsSet(ASIDE, Object.keys(o).length ? JSON.stringify(o) : null); }
  function pend() { var p = good(readJ(PAY)), e = S && S.session ? me() : ""; return p && p.em === e || !e ? p : aside()[e] || p; }
  function setPend(p) {
    var was = good(readJ(PAY)), o = aside(); if (was && was.sent && was.em !== p.em) o[was.em] = was;
    delete o[p.em]; setAside(o); lsSet(PAY, JSON.stringify(p)); return (readJ(PAY) || {}).no === p.no;
  }
  function dropPend(no) {   /* 只清自己這一筆，別的視窗新開的不動 */
    var p = readJ(PAY), o = aside(); if (p && p.no === no) lsSet(PAY, null);
    Object.keys(o).forEach(function (k) { if (o[k].no === no) delete o[k]; }); setAside(o);
  }
  function waiting() { var p = pend(); return p && p.sent && p.em === me() && !(p.seen && Date.now() - p.sent > REPAY) ? p : null; }   /* 送出去、還沒有結果：先查，不要再付。查過而且過了 3 分鐘才放行（建立新的一筆前，後台會先問綠界上一筆） */
  function free(p) { p.sent = 0; setPend(p); }   /* 確定沒付：可以馬上再買。單號留著，下一筆建立時後台會先查它、再把它保留的放掉 */
  function unbusy() { busy = false; var el = K.layerEl("wm14c"), b = el && el.querySelector(".o14-pay.pm-busy"); if (b) K.pmFail(b); sync(); }
  function cantOpen() { unbusy(); say(function () { return L("現在打不開刷卡頁，請等一下再試。還沒有扣款。", "The card form can’t open right now. Please try again in a moment. You were not charged."); }); }
  function lost() { unbusy(); say(function () { return L("沒有連上，請確認網路再按一次。還沒有扣款。", "No connection. Please check your network and try again. You were not charged."); }); }
  function refuse(j) {   /* 後台沒有收這一筆，都還沒有扣款。照代碼說原因，不比對句子 */
    var e = j && j.error || "", k = j && j.key, it = k && srv(k);
    if (e === "need_login") { var f = form; K.dropSession(); kept = f; unbusy(); say(function () { return L("登入已過期，請重新登入再付款。", "Your sign-in expired. Please sign in again to pay."); }); return login(pay); }
    if (e === "sold_out" && it) {
      var left = Math.max(0, Number(j.left) || 0), c = cart(); it.left = left; if (left > 0 && (c[k] || 0) > left) { c[k] = left; saveCart(c); }
      unbusy(); redraw(); if (!left && j.gone === false) it.left = null;   /* 只是有人正在付款：不要把它當成賣完鎖住 */
      if (!left && j.gone === false) redraw();
      return say(function () { return left > 0 ? L(nameK(k) + " 只剩 " + left + " 件，數量幫你改好了，請再看一次金額。還沒有扣款。", "Only " + left + " of " + nameK(k) + " left. We updated your bag. Please check the total. You were not charged.") :
        j.gone === false ? L(nameK(k) + " 最後幾件有人正在付款，幾分鐘後再試。還沒有扣款。", "Someone is paying for the last of " + nameK(k) + ". Try again in a few minutes. You were not charged.") :
        L(nameK(k) + " 賣完了，請先拿掉。還沒有扣款。", nameK(k) + " is sold out. Please remove it. You were not charged."); });
    }
    if (/^(price_changed|not_open|closed|bad_cart)$/.test(e)) {
      (Array.isArray(j.lines) ? j.lines : []).forEach(function (l) { var x = srv(l.k); if (x && Number(l.price) > 0) x.price = Number(l.price); });
      return load(true).then(function () { unbusy(); say(function () { return e === "price_changed" ? L("價錢剛剛更新了，請看過新的金額再付款。還沒有扣款。", "Prices have just changed. Please check the new total. You were not charged.") : e === "bad_cart" ? L("購物車有更新，請再看一次。還沒有扣款。", "Your bag was updated. Please check it again. You were not charged.") : L("現在還不能買。還沒有扣款。", "Not on sale right now. You were not charged."); }); });
    }
    if (e === "bad_ship" && fields().indexOf(j.field) >= 0) { unbusy(); return jump(j.field, L("請再檢查這一格", "Please check this field")); }
    if (e === "paying") { unbusy(); return say(function () { return L("你在另一個視窗還有一筆正在付款。請在那邊付完；已經關掉的話，等 3 分鐘再試。這裡沒有扣款。", "You have a payment open in another window. Finish it there, or wait 3 minutes and try again. You were not charged here."); }); }
    cantOpen();
  }
  function pay() {
    if (busy) return; tell = null; sync();
    var s = step(), el = K.layerEl("wm14c"), b = el && el.querySelector(".o14-pay"), sent = {}, c = cart(); if (s.a !== "pay") return act(s.a); if (!b) return;
    ["name", "phone", "country", "postal", "addr"].forEach(function (k) { sent[k] = fields().indexOf(k) >= 0 ? val(k) : ""; });
    sent.phone = K.phoneCheck(sent.phone).v || sent.phone; busy = true; K.pmBusy(b); saveForm();
    var o = { em: me(), sess: S.session, total: goods() + fee(), n: count(), cart: c, name: sent.name, phone: sent.phone };
    send("/ticket/merch/draft", { eventId: EV, email: o.em, session: o.sess, cart: c, to: F().to, ship: sent, seen: o.total, lang: EN() ? "en" : "zh" }, 15000).then(function (r) {
      if (!r.j.ok) return refuse(r.j);
      o.key = r.j.productKey; o.mode = r.j.mode; o.total = Number(r.j.total); create(o);
    }, lost);
  }
  function create(o, why) {   /* why：上一次為什麼沒付成，新的刷卡欄位上面要寫 */
    var p = pend(), prev = p && p.em === o.em ? p : null;
    send("/ecpay/create", { productKey: o.key, email: o.em, session: o.sess, embed: 1, back: K.page(), origin: location.origin, inv: { t: "mail" }, name: o.name, phone: o.phone, lang: EN() ? "en" : "", prev: prev ? prev.no : undefined, unseen: prev ? 1 : undefined }, 22000).then(function (r) {
      var j = r.j, g = j.ecpg;
      if (!j.ok && j.error === "prev_paid") {   /* 上一筆其實付好了：不開新的，直接帶他看訂單。別支手機開的那筆，這裡的購物車不動 */
        if (!prev || prev.no !== j.no) setPend({ no: String(j.no || ""), em: o.em, t: Date.now(), cart: {}, sent: Date.now(), bank: 0 });
        return look({});
      }
      if (!j.ok) return refuse(j);
      if (!g || !g.token || !g.no || Number(g.amount) !== o.total || !K.stageOK(g)) { if (g && g.no) K.cancel(g.no, o.em); return cantOpen(); }
      var q = { no: g.no, em: o.em, t: Date.now(), total: o.total, n: o.n, cart: o.cart, mode: o.mode, sent: 0, bank: 0 };
      if (!setPend(q)) { K.cancel(g.no, o.em); unbusy(); return say(function () { return L("瀏覽器不讓我們記住這筆訂單，請允許網站儲存資料再試。還沒有扣款。", "This browser won’t save your order. Please allow site data and try again. You were not charged."); }); }
      panel(g, o, q, why);
    }, lost);
  }
  function boxHTML(o) { return o && o.total ? '<div class="p14-sum"><p>' + L("CHANCE 演唱會周邊", "CHANCE concert merch") + '</p><div><b>' + pcs(o.n) + '</b><strong>' + nt(o.total) + '</strong></div></div>' : ""; }

  /* ---------- 刷卡面板：外觀、綠界欄位、關掉前先問，都跟買票同一套 ---------- */
  function panel(g, o, q, why) {
    var en = EN(), ECPG = K.ECPG; K.panelCss();
    [].forEach.call(document.querySelectorAll("#ecpg-sheet,.ecpg-mask"), function (x) { x.remove(); });
    var mask = document.createElement("div"), sh = document.createElement("div"); mask.className = "ecpg-mask";
    sh.className = "ecpg-sheet ecpg-14 wm14p"; sh.id = "ecpg-sheet"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-modal", "true"); sh.setAttribute("aria-label", L("信用卡付款", "Pay by card"));
    sh.innerHTML = '<div class="ecpg-grab"></div><div class="ecpg-hd"><div><b>' + L("信用卡付款", "Pay by card") + '</b></div><button type="button" class="ecpg-x" aria-label="' + L("關閉", "Close") + '">✕</button></div>' +
      '<div class="ecpg-sum">' + boxHTML(o) + '</div>' + (why ? '<p class="p14-note" role="alert">' + esc(why) + '</p>' : "") +
      '<div class="ecpg-rows"></div><div class="ecpg-card" aria-hidden="true"><div class="ecpg-ct"><span class="ecpg-bank"></span><span class="ecpg-brand"></span></div><div class="ecpg-num"></div><div class="ecpg-cb"><div><small>' + L("持卡人", "Name") + '</small><b class="ecpg-nm"></b></div><div style="text-align:right"><small>' + L("有效期限", "Expires") + '</small><b class="ecpg-ex"></b></div></div></div>' +
      '<div class="ecpg-box"><div data-n14-mount></div><div class="ecpg-wait" role="status">' + L("正在準備刷卡欄位…", "Loading card form…") + '</div></div>' +
      '<p class="n14-card-issue" role="alert" hidden></p><div class="p14-hold"><span></span><b></b></div><div class="ecpg-safe"><span></span><span></span></div>' +
      '<button type="button" class="ecpg-pay" disabled><span>' + L("確認付款", "Pay") + '</span> <span>' + nt(o.total) + '</span></button>';
    document.body.appendChild(mask); document.body.appendChild(sh); K.ovPush(); void sh.offsetHeight;
    requestAnimationFrame(function () { requestAnimationFrame(function () { mask.classList.add("in"); sh.classList.add("in"); }); });
    var $ = function (s) { return sh.querySelector(s); }, btn = $(".ecpg-pay"), wait = $(".ecpg-wait"), xb = $(".ecpg-x"), warn = $(".n14-card-issue"), hold = $(".p14-hold"), safe = $(".ecpg-safe"), mount = $("[data-n14-mount]");
    var done = false, ready = false, broken = false, lock = false, tries = 0, timer = 0, clock = 0, sess = S.session;
    var end = Date.now() + (g.holdLeft > 0 ? Number(g.holdLeft) : 6e5), dead = Date.now() + 895e3;   /* dead：後台從建立起 15 分鐘就不收這一筆 */
    function live() { return !done && sh.isConnected && document.getElementById("ecpg-sheet") === sh; }
    function mine() { var p = pend(); return live() && !!p && p.no === g.no && p.em === me() && S.session === sess; }
    function warnTx(t) { text(warn, t || ""); warn.hidden = !t; if (t) try { warn.scrollIntoView({ block: "center" }); } catch (e) {} }
    function setLock(v) { lock = v; sh.__busy = v; xb.disabled = v; if (v) sh.setAttribute("aria-busy", "true"); else sh.removeAttribute("aria-busy"); }
    sh.__finish = function () { done = true; tries++; clearTimeout(timer); clearInterval(clock); mount.removeAttribute("id"); busy = false; };
    function close() {
      if (done) return; K.quitOff(); sh.__closed = true; sh.__finish();
      mask.classList.remove("in"); sh.classList.remove("in"); K.ovTidy(); setTimeout(function () { mask.remove(); sh.remove(); }, 400); unbusy();
    }
    function over(why2) { close(); dropPend(g.no); if (why2 !== "dup") load(true); ended(why2, o); }
    function unclear() { if (!live()) return; close(); look({}); }
    function back(tx) { clearTimeout(timer); tries++; if (!live()) return; setLock(false); K.pmFail(btn); tick(); warnTx(tx); }
    function tick() {
      if (!live()) return clearInterval(clock);
      if (Date.now() >= dead && !lock) return over("expired");
      var s = Math.max(0, Math.ceil((end - Date.now()) / 1000)), t = hold.firstChild, a, b, x, y = "";
      if (lock) { x = L("正在處理付款", "Processing payment"); a = L("請保持這個畫面開啟。", "Please keep this screen open."); b = L("結果出來前，請不要再付一次。", "Please don’t pay again until you have a result."); }
      else if (s) { x = s <= 120 ? L("保留時間快到了", "Your hold ends soon") : L("商品保留到 ", "Held until ") + K.hm(new Date(end).toISOString()) + L("", " (Taipei time)"); y = ("0" + Math.floor(s / 60)).slice(-2) + ":" + ("0" + s % 60).slice(-2); a = L("請在倒數結束前完成付款。", "Pay before the timer ends."); b = L("卡號由綠界處理", "Card via ECPay"); }
      else { x = L("保留時間到了", "Your hold ended"); a = L("會先確認還有沒有貨。", "We will check stock again."); b = L("有貨才會送出付款。", "Payment proceeds only if available."); }
      text(t, x); text(hold.lastChild, y); text(safe.firstChild, a); text(safe.lastChild, b); safe.classList.toggle("compact", !!s && !lock);
      hold.classList.toggle("end", s <= 120 && !lock);
      if (!lock && !btn.classList.contains("pm-busy")) { btn.classList.toggle("n14-renew", !s); text(btn.firstElementChild, s ? L("確認付款", "Pay") : L("確認有貨並付款", "Check stock & pay")); }
    }
    clock = setInterval(tick, 500); tick();
    function fail() {   /* 刷卡欄位打不開：還沒付款，請他重新載入 */
      if (!live() || ready || broken) return; broken = true; clearTimeout(timer); btn.disabled = true; text(wait, L("刷卡欄位打不開，還沒有扣款。", "The card form didn’t load. You were not charged."));
      var r = document.createElement("button"); r.type = "button"; r.className = "n14-card-reload"; r.textContent = L("重新載入", "Reload"); r.addEventListener("click", function () { location.reload(); }); wait.appendChild(r);
    }
    timer = setTimeout(fail, 15000);
    function draw() {   /* 綠界 SDK 一頁只能初始化一次；上一個欄位還在畫就等它畫完 */
      if (!live() || broken) return; if (ECPG.n14Drawing) { ECPG.n14Drawing.then(draw); return; }
      var release, once = false, fin = false; ECPG.n14Drawing = new Promise(function (r) { release = r; }); mount.id = "ECPayPayment";
      function finish(err) {
        if (fin) return; fin = true; ECPG.n14Drawing = null; release(); if (!live() || broken) return; if (err) return fail();
        clearTimeout(timer); try { K.ease(sh); K.dress(sh, en); } catch (e) { return fail(); }
        ready = true; wait.remove(); setTimeout(function () { if (live() && !lock) btn.disabled = false; }, 331);   /* 開面板那一下的手指放開，不會按到付款 */
      }
      function start(err) {
        if (once || fin) return; once = true; if (err || !live() || broken) return finish(true); ECPG.init = g.server;
        try { window.ECPay.createPayment(g.token, en ? window.ECPay.Language.enUS : window.ECPay.Language.zhTW, finish, "V2"); } catch (e) { finish(true); }
      }
      try { if (ECPG.init === g.server) start(); else window.ECPay.initialize(g.server, 1, start); } catch (e) { finish(true); }
    }
    K.loadSdk(g.server).then(draw).catch(fail);
    function result(r) {
      if (!live()) return; var j = r.j, e = j.error || "";
      if (j.ok && j.paid) { close(); return look({ paid: 1 }); }
      if (j.ok && j.threeD) {
        var url = K.bankUrl(j.threeD); if (!url) return unclear();
        q.bank = 1; setPend(q); close();
        var v = K.over({ nav: L("付款中", "Paying"), ic: "lock", h: L("請完成銀行驗證", "Verify with your bank"), p: [L("商品幫你留著。", "Your items are held."), L("驗證完會自動回來，請不要再付一次。", "You’ll come back here afterwards. Please don’t pay twice.")], sum: boxHTML(o), f: '<p class="w" role="status">' + L("正在開啟銀行驗證…", "Opening verification…") + '</p>' });
        setTimeout(function () { if (!v.isConnected) return; v.querySelector("footer").innerHTML = '<button type="button" class="go">' + L("打開銀行驗證", "Open my bank’s page") + '</button>'; v.querySelector(".go").onclick = function () { location.href = url; }; }, 9000);
        location.href = url; return;
      }
      if (j.ok) return unclear();
      if (/^(expired|soldout|dup|replaced)$/.test(e)) return over(e);
      if (e === "unavailable") { q.sent = 0; setPend(q); return back(L("剛剛沒有幫你留到商品，還沒有扣款。請再按一次付款。", "We couldn’t hold your items just now. You were not charged. Please press Pay again.")); }
      if (!e && (r.s === 402 || r.s === 404 || r.s === 409)) {   /* 402＝銀行沒收這張卡，後台問過綠界確定沒扣到；404／409＝這一筆已經取消。馬上給新的刷卡欄位 */
        var m = r.s === 402 && !en && /^(.+?)[。\s]*可以換一張卡再試[。\s]*$/.exec(String(j.message || "")), y = m && !/^(付款)?(沒有成功|沒有付成功|失敗)$/.test(m[1]) ? "銀行回覆：" + m[1] + "。" : "";
        var tx = r.s === 402 ? L("剛剛沒有付成功，沒有扣款。" + y + "可以換一張卡再試。", "That payment did not go through and you were not charged. You can try another card.") : L("剛剛那次沒有送出，沒有扣款。請再填一次。", "That payment was not sent and you were not charged. Please enter your card again.");
        free(q); close(); busy = true; var el = K.layerEl("wm14c"), pb = el && el.querySelector(".o14-pay"); if (pb) K.pmBusy(pb); return create(o, tx);
      }
      unclear();   /* unknown、busy、recheck_previous、沒看過的：不知道有沒有扣到，先查 */
    }
    btn.addEventListener("click", function () {
      if (!ready || lock || btn.disabled || !live() || document.getElementById("p14-q")) return;
      if (!mine()) return over("replaced");
      if (Date.now() >= dead) return over("expired");
      if (Date.now() >= end && !btn.classList.contains("n14-renew")) return tick();   /* 倒數剛好歸零的那一下：先讓他看到按鈕換字 */
      if (off()) return warnTx(L("現在沒有網路，還沒有送出付款。連上後再按一次。", "You’re offline. No payment was sent. Reconnect and press Pay again."));
      warnTx(""); setLock(true); K.pmBusy(btn); tick(); var id = ++tries, no2 = L("刷卡欄位沒有回應，還沒有送出付款。請再按一次。", "The card form didn’t respond. No payment was sent. Please press Pay again.");
      timer = setTimeout(function () { if (id === tries) back(no2); }, 12000);
      try {
        window.ECPay.getPayToken(function (info, err) {
          if (!live() || id !== tries) return; tries++; clearTimeout(timer);
          if (err || !info || typeof info.PayToken !== "string" || !info.PayToken) return back(L("請確認卡號、有效期限和安全碼。", "Check the card number, expiry date and security code."));
          if (!mine()) return over("replaced"); if (Date.now() >= dead) return over("expired");
          if (off()) return back(L("網路斷了，還沒有送出付款。連上後再按一次。", "Connection lost. No payment was sent. Reconnect and press Pay again."));
          q.sent = Date.now(); q.seen = 0; if (!setPend(q)) { q.sent = 0; return back(L("瀏覽器不讓我們記住付款進度，還沒有送出。", "This browser won’t save your payment. Nothing was sent.")); }
          send("/ecpg/pay", { no: g.no, payToken: info.PayToken, email: o.em, lang: en ? "en" : "zh" }, 24000).then(result, unclear);
        });
      } catch (e) { back(no2); }
    });
    xb.addEventListener("click", function () {
      if (done) return;
      if (lock) return note(L("正在付款，請等一下，不要關掉。", "Paying now. Please wait and keep this open."));
      K.quit(L("先不買了嗎？", "Leave without paying?"), L("購物車會幫你留著，還沒有扣款。", "Your bag will be saved. You have not been charged."), L("先離開", "Leave"), function () {
        if (!live() || lock) return; close(); dropPend(g.no);
        K.cancel(g.no, o.em).then(function (j) { if (j && j.error === "already_paid") { q.sent = Date.now(); setPend(q); look({ paid: 1 }); } else load(true); });   /* 其實已經付好了（例如另一個視窗）→ 直接帶去看訂單 */
      });
    });
    try { xb.focus({ preventScroll: true }); } catch (e) {}
  }

  /* ---------- 付款結果 ---------- */
  var pollT = 0;
  function btn2(k, zh, en, l) { return '<button type="button" class="go' + (l ? " l" : "") + '" data-p="' + k + '">' + L(zh, en) + '</button>'; }
  function show(o, acts) {   /* 黑底的狀態頁，按鈕自己處理 */
    clearTimeout(pollT); var v = K.over(o); v.classList.add("wm14v"); K.uncover();
    v.addEventListener("click", function (e) { var b = e.target.closest("[data-p]"); if (!b || !v.isConnected) return; var f = acts[b.getAttribute("data-p")]; clearTimeout(pollT); K.overOff(); if (f) f(); });
    try { v.querySelector(".go").focus({ preventScroll: true }); } catch (e) {} return v;
  }
  function toShop() { K.closeAll(); K.goShop(); load(true); }
  function toCart() { if (S.layers.indexOf("wm14c") < 0) { K.goShop(); K.openLayer("wm14c"); } else sync(); }
  function again() { toCart(); load().then(function () { setTimeout(function () { sync(); pay(); }, 80); }); }
  function ended(why, o) {   /* 這一筆不能再付，都沒有扣款 */
    var cartB = btn2("cart", "回購物車", "Back to my bag"), m = {
      dup: [L("已經買好了", "Already paid"), "ok", L("這一筆你已經付好了", "You already paid for this order"), [L("這裡沒有再扣款。", "You were not charged again.")], btn2("orders", "看周邊訂單", "View my orders")],
      replaced: [L("付款", "Payment"), "clock", L("付款換到另一個視窗了", "Your payment moved to another window"), [L("你後來又開了一次付款，請在那邊付。", "You opened a newer payment. Please finish it there."), L("這裡沒有扣款。", "You were not charged here.")], cartB],
      expired: [L("時間到了", "Time is up"), "clock", L("保留時間過了，沒有扣款", "Your hold ended. No charge"), [L("購物車還在，可以重新結帳。", "Your bag is still here. You can check out again.")], cartB]
    }[why] || [L("沒有買到", "Not ordered"), "tk", L("商品剛剛賣完，沒有扣款", "Sold out just now. No charge"), [L("沒有送出刷卡，購物車還在。", "Your card was not charged. Your bag is still here.")], cartB];
    show({ nav: m[0], ic: m[1], h: m[2], p: m[3], sum: boxHTML(o), f: m[4] }, { cart: toCart, orders: toOrders });
  }
  /* 查這一筆有沒有付到。o.paid＝後台剛說付好了；o.fail＝銀行說沒過；o.back＝從銀行頁自己回來的 */
  function look(o) {
    var p = pend(); busy = false; if (!p) return unbusy();
    clearTimeout(pollT); var t0 = Date.now(), n = 0, v, lim = o.fail ? 9000 : o.back ? 15000 : 45000;
    var base = function (x) { return Object.assign({ nav: L("付款中", "Paying"), ic: "clock", sum: boxHTML(p), no: p.no }, x); }, spin = function (t) { return '<p class="w" role="status">' + t + '</p>'; };
    v = show(o.paid ? base({ nav: L("付款完成", "Paid"), ic: "ok", h: L("付款成功", "Payment complete"), p: [L("正在打開你的訂單。", "Opening your order.")], f: spin(L("請稍候…", "One moment…")) }) :
      base({ h: L("正在確認付款結果", "Checking your payment"), p: [L("請不要再付一次。", "Please don’t pay again.")], f: spin(L("查詢中…", "Checking…")) }), {});
    unbusy();
    var ask = function () {
      if (!v.isConnected) return;
      send("/ticket/order", { no: p.no, email: p.em }, 7000).then(function (r) { return r.j.ok && r.j.order || null; }, function () { return null; }).then(function (d) {
        if (!v.isConnected || (pend() || {}).no !== p.no) return; n++;
        if (d && d.paid) return d.dup || d.merch === "failed" ? refund(p) : paid(p, d);
        if (o.paid) { if (n < 4) { pollT = setTimeout(ask, 1200); return; } return paid(p, null); }   /* 後台說付好了，只是訂單還沒讀到 */
        if (d && d.payFailed) return bad(p);
        if (Date.now() - t0 < lim) { pollT = setTimeout(ask, n < 3 ? 1800 : 3200); return; }
        p.seen = 1; setPend(p); if (o.fail) return bad(p);
        var A = { look: function () { look({}); }, again: function () { again(); }, cart: function () { free(p); toCart(); }, retry: function () { free(p); again(); }, shop: toShop };
        if (o.back || p.bank) return show(base({ nav: L("付款", "Payment"), h: L("還沒有完成付款", "Payment not finished"), p: [L("在銀行頁按了取消或返回，就沒有扣款。", "If you cancelled or went back on your bank’s page, you were not charged."), L("重新付款前，我們會先查上一筆。", "We’ll check the last one before a new payment.")], f: btn2("retry", "重新付款", "Pay again") + btn2("cart", "回購物車", "Back to my bag", 1) }), A);
        var old = Date.now() - p.sent > REPAY;
        show(base({ nav: L("等銀行回覆", "Waiting for your bank"), h: L("銀行還沒有回覆", "Your bank hasn’t replied yet"), p: old ? [L("重新付款前，我們會先查上一筆有沒有扣到。", "Before a new payment, we’ll check whether the last one went through.")] : [L("先不要再付一次。", "Please don’t pay again yet."), L("付款成功的話，確認信會寄到 ", "If it went through, a confirmation goes to ") + p.em],
          f: btn2("look", "再查一次", "Check again") + (old ? btn2("again", "重新付款", "Pay again", 1) : btn2("shop", "先離開", "Leave for now", 1)) }), A);
      });
    };
    ask();
  }
  function bad(p) {
    free(p); show({ nav: L("沒有付成功", "Not paid"), ic: "clock", h: L("沒有付成功，沒有扣款", "Payment failed. No charge"), p: [L("購物車還在，可以換一張卡再試。", "Your bag is still here. You can try another card.")], sum: boxHTML(p), f: btn2("again", "重新付款", "Pay again") + btn2("cart", "回購物車", "Back to my bag", 1) }, { again: again, cart: toCart });
  }
  function refund(p) {   /* 付款太晚、貨已經賣完，或重複付款：後台會寄退款信 */
    dropPend(p.no); redraw();
    show({ nav: L("會退款", "Refund"), ic: "clock", h: L("這筆會全額退款", "You’ll get a full refund"), p: [L("付款進來時，商品已經賣完，或已經付過了。", "The items had sold out, or were already paid for, when this payment arrived."), L("說明已寄到 ", "We’ve emailed the details to ") + p.em], sum: boxHTML(p), no: p.no, f: btn2("shop", "回到 SHOP", "Back to SHOP") }, { shop: toShop });
  }
  var JUST = null;
  function take1(p) { var c = cart(); Object.keys(p.cart || {}).forEach(function (k) { if (!c[k]) return; c[k] -= p.cart[k]; if (c[k] < 1) delete c[k]; }); saveCart(c); dropPend(p.no); tell = null; }
  function paid(p, d) {
    clearTimeout(pollT); take1(p); JUST = { no: p.no, em: p.em, t: Date.now(), total: p.total, cart: p.cart, mailed: !!(d && d.emailed), tries: 0 }; openQr = "";
    load(true); toOrders();
  }
  function toOrders() { K.landOn(function () { K.overOff(); K.goShop(); K.openLayer("wm14s"); K.loadOrders().then(redraw); }); }

  /* ---------- 周邊訂單（付款成功也是這一頁） ---------- */
  var openQr = "";
  function orders() { return S && S.session ? (S.morders || []).filter(function (o) { return o.eventId === EV && Array.isArray(o.lines); }).sort(function (a, b) { return String(b.paidAt || "").localeCompare(String(a.paidAt || "")); }) : []; }
  function just() { return JUST && Date.now() - JUST.t < 15 * 60e3 ? JUST : null; }
  function orderHTML(o, on) {
    var gone = o.status !== "paid", ship = o.mode === "ship", tee = o.lines.filter(function (l) { return idOf(l.k) === "tee"; }), late = tee.some(function (l) { return l.late; }), f = Number(o.fee) || 0, cost = o.lines.reduce(function (a, l) { return a + l.price * l.n; }, 0);
    var s = o.ship || {}, c = s.country && s.country !== "TW" ? land(s.country) : null, to = [s.postal, c ? landName(c) : "", s.addr].filter(Boolean).join(" ");
    var kv = function (k, v) { return '<div><dt>' + k + '</dt><dd>' + v.filter(Boolean).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join("") + '</dd></div>'; };
    var qr = gone || ship || !o.qr ? "" : on ? '<div class="wm14o-qr' + (o.pickedAt ? " in" : "") + '"><canvas data-wq="' + esc(o.tradeNo) + '" width="600" height="600" role="img" aria-label="' + L("周邊領取 QR", "Merch pickup QR") + '"></canvas><b>' + (o.pickedAt ? L("已領取 ", "Picked up ") + esc(K.hm(o.pickedAt)) : L("領取 QR", "Pickup QR")) + '</b>' + (o.pickedAt ? "" : '<span>' + L("2/14 在演唱會現場，給工作人員掃", "Show this to staff at the concert on Feb\u00a014") + '</span>') + '</div>' :
      '<button type="button" class="o14-sec" data-wm="qr" data-no="' + esc(o.tradeNo) + '">' + (o.pickedAt ? L("已領取", "Picked up") : L("出示領取 QR", "Show pickup QR")) + '</button>';
    var how = o.status === "refunded" ? L("已退款", "Refunded") : gone ? L("處理中", "In progress") : ship ? (o.shipped ? L("已寄出 ", "Shipped ") + (o.shipped.tracking || "") : late && tee.length === o.lines.length ? L("3 月中之後收到，寄出時會寄信給你", "Arrives after mid-March. We’ll email you when it ships") : L("寄出時會寄信給你追蹤號碼", "We’ll email you a tracking number")) :
      !tee.length ? "" : late ? L("T 恤 3 月中之後寄給你，其他 2/14 現場領", "Your tee arrives after mid-March. Pick up the rest on Feb 14") : L("T 恤趕不上 2/14 的話，之後寄給你", "If the tee isn’t ready by Feb 14, we’ll ship it to you");
    return '<article class="wm14o' + (gone ? " gone" : "") + '">' + qr + '<ul>' + o.lines.map(function (l) { return '<li><span>' + esc(EN() ? l.en : l.zh) + ' ×\u00a0' + l.n + '</span><b>' + nt(l.price * l.n) + '</b></li>'; }).join("") + '</ul>' +
      '<dl class="r14-kv">' + (f ? kv(L("運費", "Shipping"), [nt(f)]) : "") + kv(L("合計", "Total"), [nt(cost + f)]) + (how ? kv(L("狀態", "Status"), [how]) : "") + (to && !gone ? kv(ship ? L("寄到", "Ship to") : L("T 恤地址", "Tee address"), [s.name, to]) : "") + kv(L("訂單編號", "Order no."), [o.tradeNo]) + '</dl></article>';
  }
  function ordersHTML() {
    var j = just(), x = orders(), have = j && x.some(function (o) { return o.tradeNo === j.no; }), none = function (t, a, b) { return '<div class="wm14c-none"><p>' + t + '</p><button type="button" class="o14-sec" ' + a + '>' + b + '</button></div>'; };
    if (have) x = x.filter(function (o) { return o.tradeNo === j.no; }).concat(x.filter(function (o) { return o.tradeNo !== j.no; }));
    var qrs = x.filter(function (o) { return o.status === "paid" && o.mode !== "ship" && o.qr; }), on = openQr || (have ? j.no : qrs.length === 1 ? qrs[0].tradeNo : "");   /* 畫面上一次只放一個 QR，工作人員不會掃錯 */
    var top = j ? '<div class="wm14s-ok"><div class="tk-sum-ck" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 15-17"/></svg></div><h2>' + L("付款成功", "Payment complete") + '</h2><p>' + (j.mailed ? L("確認信已寄到 ", "Confirmation sent to ") : L("確認信會寄到 ", "Confirmation goes to ")) + '<b>' + esc(j.em) + '</b></p><p>' + L("沒看到的話，請查垃圾信件。", "Can’t find it? Check your spam folder.") + '</p></div>' : "";
    var body = !S.session ? none(L("登入後就看得到訂單和領取 QR", "Sign in to see your orders and pickup QR"), 'data-wm="login"', L("用 Email 驗證碼登入", "Sign in with an email code")) :
      (j && !have ? '<article class="wm14o"><ul>' + Object.keys(j.cart || {}).map(function (k) { return '<li><span>' + esc(nameK(k)) + ' ×\u00a0' + j.cart[k] + '</span></li>'; }).join("") + '</ul><dl class="r14-kv">' + (j.total ? '<div><dt>' + L("合計", "Total") + '</dt><dd><span>' + nt(j.total) + '</span></dd></div>' : "") + '<div><dt>' + L("訂單編號", "Order no.") + '</dt><dd><span>' + esc(j.no) + '</span></dd></div></dl><p class="ht" role="status">' + (j.tries < 20 ? L("訂單正在準備，幾秒鐘就好…", "Your order is on its way…") : L("訂單還在準備。不用再買一次，晚點回來看就好。", "Still on its way. No need to buy again. Please check back soon.")) + '</p></article>' : "") +
      x.map(function (o) { return orderHTML(o, on === o.tradeNo); }).join("") +
      (j || x.length ? "" : K.ordersFailed() ? none(L("現在讀不到訂單，請再試一次", "Can’t load your orders right now"), 'data-wm="reload"', L("重新載入", "Reload")) : none(L("還沒有周邊訂單", "No merch orders yet"), 'data-act="back"', L("去看周邊", "Browse merch")));
    return top + '<div class="wm14s-list">' + body + '</div>' + (S.session && (x.length || j) ? '<p class="r14-n">' + L("要退貨或有問題，請寫信到 ", "For returns or questions, email ") + '<b>' + MAILTO + '</b>' + L("，附上訂單編號。", " with your order number.") + '</p>' : "");
  }
  function paintOrders(el) {
    var en = EN() ? "en" : "zh", t = L("周邊訂單", "Merch orders"); K.css(); el.classList.add("o14-on");
    if (el.__wms !== en) { el.__wms = en; el.innerHTML = '<div class="o14 wm14s"><header><button type="button" class="bk" data-act="back" aria-label="' + L("返回", "Back") + '"><i aria-hidden="true"></i></button><h1>' + t + '</h1><span></span></header><div class="o14-sc" data-w="body"></div></div>'; }
    var b = el.querySelector('[data-w="body"]');
    if (put(b, ordersHTML())) [].forEach.call(b.querySelectorAll("canvas[data-wq]"), function (c) { var o = orders().filter(function (x) { return x.tradeNo === c.getAttribute("data-wq"); })[0]; if (o && o.qr) K.drawQR(c, o.qr, 300, !!o.pickedAt); });
    if (JUST && !JUST.fx) { JUST.fx = 1; el.classList.add("new"); K.cheer(el); }
    watch(); return t;
  }
  var watchT = 0;
  function watch() {   /* 剛付完、訂單還沒出現：每 3 秒看一次。演唱會當天開著這頁：每 6 秒看領了沒 */
    clearTimeout(watchT); if (!S.session || S.layers.indexOf("wm14s") < 0) return;
    var j = just(), x = orders(), need = j && j.tries < 20 && !x.some(function (o) { return o.tradeNo === j.no; }), day = now() >= SHOW_DAY && x.some(function (o) { return o.qr && !o.pickedAt; });
    if (!need && !day) return;
    watchT = setTimeout(function () { if (document.hidden) return watch(); if (need) j.tries++; K.loadOrders().then(redraw, watch); }, need ? 3000 : 6000);
  }

  /* ---------- 從銀行回來、App 重開：接著查 ---------- */
  var wakeAt = 0;
  function returned(fail1) {
    var p = pend(); wakeAt = Date.now();
    if (p && p.sent) return look(fail1 ? { fail: 1 } : { back: 1 });
    if (fail1) return p ? bad(p) : show({ nav: L("沒有付成功", "Not paid"), ic: "clock", h: L("沒有付成功，沒有扣款", "Payment failed. No charge"), p: [L("請回到剛剛的 App 再試一次。", "Please go back to the app and try again.")], f: btn2("shop", "回到 SHOP", "Back to SHOP") }, { shop: toShop });
    toOrders();   /* 銀行頁在別的瀏覽器打開的：這裡沒有紀錄，登入就看得到訂單 */
  }
  function wake() {
    var p = pend(); if (!K || !p || !p.sent || p.em !== me() || busy || Date.now() - wakeAt < 1500) return;
    if (document.getElementById("ecpg-sheet") || document.querySelector(".wm14v")) return;   /* 正在付、或結果頁已經開著 */
    wakeAt = Date.now(); var tk = readJ("tk:paying"); if (tk && tk.t > p.sent) return;        /* 後來又去付了門票 → 先接那一筆 */
    if (Date.now() - p.sent < 30 * 60e3) return look(p.bank ? { back: 1 } : {});
    send("/ticket/order", { no: p.no, email: p.em }, 7000).then(function (r) {                /* 隔了很久：安靜地查，付好了才說 */
      var d = r.j.ok && r.j.order; if (!d || (pend() || {}).no !== p.no) return;
      if (!d.paid) { p.seen = 1; setPend(p); return redraw(); }
      if (d.dup || d.merch === "failed") return refund(p);
      take1(p); K.loadOrders().then(redraw); note(L("周邊付款成功", "Merch payment complete"), L("點這裡看訂單", "Tap to see your order"), "ok", toOrders);
    }, function () {});
  }

  /* ---------- 買門票時加購小卡（結帳頁裡的一塊；買幾組記在購票檔的訂單 b 上：wmA、wmB） ---------- */
  var CARD = [["wmA", "cardA", "A"], ["wmB", "cardB", "B"]];
  function cardN(b, c) { return Math.max(0, Math.floor(Number(b && b[c[0]])) || 0); }
  function cardTop(c, q) { return Math.min(q, 5, leftK(c[1])); }   /* 一張票最多加一組 */
  function cardFix(b, q) {   /* 票變少、小卡賣完或沒在賣：跟著減。有減回傳 true */
    var cut = false; CARD.forEach(function (c) { var n = cardN(b, c), top = !M ? n : open() ? cardTop(c, q) : 0; if (n > top) { cut = true; n = Math.max(0, top); } b[c[0]] = n; }); return cut;
  }
  function cardTot(b) { return CARD.reduce(function (a, c) { return a + cardN(b, c) * priceK(c[1]); }, 0); }
  function cardCode(b) { return CARD.map(function (c) { var n = cardN(b, c); return n ? c[2] + n : ""; }).join(""); }       /* "A1B1"；沒選是空字串 */
  function cardOf(code) { var m = /^(?:A(\d))?(?:B(\d))?$/.exec(code || "") || []; return { wmA: Number(m[1]) || 0, wmB: Number(m[2]) || 0 }; }
  function cardList(b) { return CARD.filter(function (c) { return cardN(b, c); }).map(function (c) { var n = cardN(b, c); return { k: c[1], name: shortK(c[1]), n: n, amt: n * priceK(c[1]) }; }); }
  function cardHTML(b, q) {
    if (!K || !b) return ""; load(); if (!open() || !srv("cardA") && !srv("cardB")) return "";
    return '<div class="hd"><h2>' + L("加購限定小卡", "Add photo cards") + '</h2><span class="sd">' + L("可以不選", "Optional") + '</span></div>' + CARD.map(function (c) {
      var n = cardN(b, c), top = cardTop(c, q), gone = leftK(c[1]) < 1, nm = esc(shortK(c[1]));
      return '<div class="wm14a-r"><img src="' + DIR + c[1] + '-s.webp' + V + '" width="144" height="144" alt=""><div><b>' + nm + '</b><span>' + nt(priceK(c[1])) + (gone ? L("・賣完了", " · Sold out") : leftK(c[1]) < Math.min(q, 5) ? L("・只剩 " + leftK(c[1]) + " 組", " · Only " + leftK(c[1]) + " left") : "") + '</span></div>' +
        (gone ? "" : '<span class="st" role="group" aria-label="' + nm + '"><button type="button" data-wm="card" data-k="' + c[0] + '" data-n="' + (n - 1) + '" aria-label="' + L("減少一組", "One less") + '"' + (n < 1 ? " disabled" : "") + '>−</button><b class="n" aria-live="polite">' + n + '</b><button type="button" data-wm="card" data-k="' + c[0] + '" data-n="' + (n + 1) + '" aria-label="' + L("增加一組", "One more") + '"' + (n >= top ? " disabled" : "") + '>＋</button></span>') + '</div>';
    }).join("") + '<p class="ht">' + L("一張票每款可以加一組，2/14 現場領取。", "One of each per ticket. Pick up at the concert.") + '</p>';
  }

  /* ---------- 按鈕 ---------- */
  function act(a, b) {
    var k = b && b.getAttribute("data-k"), el;
    if (a === "add") return add(b.getAttribute("data-id"));
    if (a === "cart") { if (Date.now() - addedAt < 450) return; if (!busy) tell = null; load(); return K.openLayer("wm14c"); }   /* 連點「加入購物車」時，第二下不會掉到「去結帳」 */
    if (a === "orders") { openQr = ""; K.openLayer("wm14s"); return K.loadOrders().then(redraw); }
    if (a === "ticket") return K.buyTicket();
    if (a === "retry") { failed = false; redraw(); return load(true); }
    if (a === "reload") return K.loadOrders().then(redraw);
    if (a === "less") return setN(k, b.getAttribute("data-n") === "0" ? 0 : (cart()[k] || 0) - 1);
    if (a === "more") return setN(k, (cart()[k] || 0) + 1);
    if (a === "way") { if (busy) return; F().to = b.getAttribute("data-to") === "overseas" ? "overseas" : "pickup"; saveForm(); tell = null; showBad = {}; K.hap(6); return sync(); }
    if (a === "login") return busy ? null : login();
    if (a === "fill") return jump(firstWrong());
    if (a === "fix") { el = K.layerEl("wm14c"); el = el && el.querySelector(".wm14c-list .no"); if (el) try { el.scrollIntoView({ block: "center" }); } catch (e) {} return; }
    if (a === "check") return look({});
    if (a === "pay") return pay();
    if (a === "qr") { openQr = b.getAttribute("data-no"); return K.renderLayer("wm14s"); }
    if (a === "card") return K.setCard(k, Number(b.getAttribute("data-n")) || 0);
  }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest("[data-wm]"); if (!b || b.disabled || !K) return;
    e.stopPropagation(); act(b.getAttribute("data-wm"), b);
  });

  /* ---------- 給購票檔用的 ---------- */
  function kit(k) {
    if (K) return; K = k; S = k.S;
    document.addEventListener("visibilitychange", function () { if (document.hidden) return; setTimeout(wake, 600); if (M && document.getElementById("wm14")) load(); });
    window.addEventListener("pageshow", function (e) { if (e.persisted) { unbusy(); setTimeout(wake, 600); } });
    setInterval(function () { if (!document.hidden && M && (M.first && now() >= ms(M.day2) || !M.open && M.onSale !== false && M.from && now() >= ms(M.from) && now() < ms(M.cutoff) || M.open && now() >= ms(M.cutoff))) load(true); }, 5000);   /* 開賣、換價、截止那一刻，開著的畫面自己更新 */
    if (!/[?&]tkmerch=/.test(k.qs || "")) setTimeout(wake, 1600);
  }
  function layer(el, name) { return name === "wm14c" ? paintCart(el) : name === "wm14s" ? paintOrders(el) : paint(el, S.wm14, EN()); }
  function account() {   /* 登出、換帳號（也可能是另一個分頁做的）：上一個人的資料不留在畫面上 */
    var f = kept; form = null; kept = f; showBad = {}; tell = null; busy = false; JUST = null; openQr = ""; if (!K) return;
    ["wm14c", "wm14s"].forEach(function (n) { if (S.layers.indexOf(n) < 0) return; var el = K.layerEl(n); if (el) el.__wmc = el.__wms = ""; K.renderLayer(n); });
  }

  window.skyMerch0214 = { home: home, kit: kit, layer: layer, has: function (id) { return !!get(id); }, returned: returned, forget: forget, account: account, orders: orders, orderBar: orderBar, load: load,
    card: { html: cardHTML, fix: cardFix, total: cardTot, code: cardCode, of: cardOf, list: cardList } };
})();
