/* 2/14 演唱會周邊：微風國際 2026-12-31 給的六樣。
   品名、價錢、限量、日期照微風的「the sky.周邊敘述.docx」；尺寸和「有底」照托特包的圖，卡包內容照卡包背面印的字。
   這裡只有畫面：還不能買（按鈕按不下去），沒有接任何付款後台。買票、結帳、票夾都不歸這個檔管。 */
(function () {
  "use strict";
  var DIR = "shop-assets/merch-0214/", V = "?v=3";
  var DAY1_END = Date.parse("2027-01-16T00:00:00+08:00");   /* 1/15 當天優惠到這一刻為止，之後只寫一般售價 */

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
      zh: { name: "限定小卡 A 款", full: "The Sky 限定小卡 A 款", tag: "限量 100 組", rows: [["內容", "A 款拼圖卡。"], ["怎麼買", "買演唱會門票時才能加購。"]] },
      en: { name: "Photo Card A", full: "The Sky Photo Card A", tag: "100 sets only", rows: [["Includes", "Puzzle card, version A."], ["How to buy", "Add it when you buy a concert ticket."]] } },
    { id: "cardB", pics: ["cardB"], price: 150, addon: true,
      zh: { name: "限定小卡 B 款", full: "The Sky 限定小卡 B 款", tag: "限量 100 組", rows: [["內容", "B 款拼圖卡。"], ["怎麼買", "買演唱會門票時才能加購。"]] },
      en: { name: "Photo Card B", full: "The Sky Photo Card B", tag: "100 sets only", rows: [["Includes", "Puzzle card, version B."], ["How to buy", "Add it when you buy a concert ticket."]] } },
    { id: "pack", pics: ["pack", "pack2"], day1: 399, price: 429,
      zh: { name: "The Sky 卡包", full: "The Sky 卡包", tag: "限量 1,588 包", rows: [["內容", "Chance 卡包第二彈，每包隨機。\n一般卡 12 款\nSAR 卡 3 款\n靜電換裝組 4 款"]] },
      en: { name: "The Sky Card Pack", full: "The Sky Card Pack", tag: "1,588 packs only", rows: [["Includes", "Chance card pack, volume 2. Cards are random.\n12 normal card designs\n3 SAR card designs\n4 static-cling dress-up sets"]] } },
    { id: "tote", pics: ["tote"], day1: 299, price: 349,
      zh: { name: "豆皮托特包", full: "The Sky 豆皮托特包", rows: [["大小", "寬 31 公分、高 36 公分，有底。"]] },
      en: { name: "Tote Bag", full: "The Sky Tote Bag", rows: [["Size", "31 cm wide, 36 cm tall, with a flat base."]] } }
  ];

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function nt(n) { return "NT$" + Number(n).toLocaleString("en-US"); }
  function get(id) { return ITEMS.filter(function (i) { return i.id === id; })[0] || null; }
  function day1(i) { return !!i.day1 && Date.now() < DAY1_END; }
  function later(i, en) { return (en ? "From Jan 16 " : "1/16 起 ") + nt(i.price); }

  function tile(i, en) {
    var t = en ? i.en : i.zh, d = day1(i);
    return '<button type="button" class="wm14-it" data-act="wm14-open" data-id="' + i.id + '">' +
      '<img src="' + DIR + i.pics[0] + '-s.webp' + V + '" width="600" height="600" alt="" loading="lazy" decoding="async">' +
      '<span class="wm14-it-t"><b>' + esc(t.name) + '</b><em>' + nt(d ? i.day1 : i.price) + '</em>' +
      '<span>' + esc(d ? later(i, en) : i.addon ? (en ? "Add-on with a ticket" : "買票才能加購") : t.tag || "") + '</span></span></button>';
  }
  function home(en) {
    return '<section class="wm14" id="wm14" aria-labelledby="wm14-h">' +
      '<div class="wm14-hero"><img src="' + DIR + 'hero.webp' + V + '" width="1240" height="1000" alt="CHANCE" loading="lazy" decoding="async"></div>' +
      '<div class="wm14-hd"><h2 class="sv3-block-h" id="wm14-h">' + (en ? "Concert Merch" : "演唱會周邊") + '</h2>' +
      '<p class="wm14-when">' + (en ? "Jan 15 – Jan 31" : "1/15 開賣，1/31 截止") + '</p>' +
      '<p>' + (en ? "Pick up at the concert, Feb 14" : "2/14 演唱會現場領取") + '</p></div>' +
      '<div class="wm14-grid">' + ITEMS.map(function (i) { return tile(i, en); }).join("") + '</div></section>';
  }

  function detail(id, en) {
    var i = get(id); if (!i) return "";
    var t = en ? i.en : i.zh, d = day1(i), n = i.pics.length;
    var row = function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; };
    var rows = t.rows.concat([
      en ? ["On sale", "Jan 15 – Jan 31"] : ["購買時間", "1/15 – 1/31"]],
      i.sizes ? [] : [en ? ["Pick up", "At the concert on Feb 14."] : ["領取", "2/14 演唱會當天，現場領取。"]],
      [en ? ["Overseas", "Shipping adds NT$500."] : ["海外寄送", "加 NT$500。"]]);
    return '<div class="wm14d">' +
      '<button type="button" class="wm14d-back" data-act="back"><i aria-hidden="true">‹</i><span>' + (en ? "Back" : "返回") + '</span></button>' +
      '<div class="wm14d-pics"' + (n > 1 ? ' tabindex="0" role="group" aria-label="' + (en ? "Photos, swipe to see more" : "商品照片，左右滑動") + '"' : '') + '>' +
        i.pics.map(function (p, k) { return '<img src="' + DIR + p + '.webp' + V + '" width="1200" height="1200" alt="' + esc(t.full) + (n > 1 ? " " + (k + 1) : "") + '">'; }).join("") + '</div>' +
      (n > 1 ? '<div class="wm14d-dots" aria-hidden="true">' + i.pics.map(function (p, k) { return '<i' + (k ? '' : ' class="on"') + '></i>'; }).join("") + '</div>' : '') +
      '<div class="wm14d-tx"><h1>' + esc(t.full) + '</h1>' + (t.tag ? '<p class="wm14d-tag">' + esc(t.tag) + '</p>' : '') +
      '<p class="wm14d-price"><b>' + nt(d ? i.day1 : i.price) + '</b><span>' + (i.addon ? (en ? "with a concert ticket" : "買門票加購價") : d ? (en ? "Jan 15 only" : "1/15 當天優惠價") : "") + '</span></p>' +
      (d ? '<p class="wm14d-later">' + later(i, en) + '</p>' : '') +
      (i.sizes ? '<div class="wm14d-size"><h2 id="wm14-sz">' + (en ? "Size" : "尺寸") + '</h2><div role="radiogroup" aria-labelledby="wm14-sz">' +
        i.sizes.map(function (s) { return '<button type="button" role="radio" aria-checked="false" data-wm-size="' + s + '">' + s + '</button>'; }).join("") + '</div><p>' + esc(t.fit) + '</p></div>' : '') +
      '<dl class="wm14d-rows">' + rows.map(row).join("") + '</dl>' +
      '<p class="wm14d-note">' + (en ? "Photos are for reference." : "商品圖片為示意圖。") + '</p></div>' +
      '<div class="wm14d-foot"><button type="button" class="wm14d-cta" disabled>' + (i.addon ? (en ? "Add with a ticket" : "買門票時加購") : (en ? "On sale Jan 15" : "1/15 開賣")) + '</button></div></div>';
  }

  /* 商品頁裡自己的兩個小動作：滑照片時換點點、選尺寸 */
  function bind(el) {
    if (el.__wm14) return; el.__wm14 = 1;
    el.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-wm-size]"); if (!b) return;
      [].forEach.call(b.parentNode.children, function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); });
    });
    el.addEventListener("scroll", function (e) {
      var p = e.target; if (!p.classList || !p.classList.contains("wm14d-pics")) return;
      var k = Math.round(p.scrollLeft / Math.max(1, p.clientWidth)), dots = el.querySelectorAll(".wm14d-dots i");
      [].forEach.call(dots, function (x, n) { x.classList.toggle("on", n === k); });
    }, true);
  }
  function paint(el, id, en) {
    var key = id + (en ? "/en" : "/zh"); if (el.__wm14key !== key) { el.__wm14key = key; el.innerHTML = detail(id, en); }
    bind(el); var i = get(id); return i ? (en ? i.en.full : i.zh.full) : "";
  }
  window.skyMerch0214 = { home: home, paint: paint, has: function (id) { return !!get(id); } };
})();
