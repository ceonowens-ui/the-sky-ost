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
      (p.en ? "Collect your keepsake and sleeve at check-in. Show this QR for entry."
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
