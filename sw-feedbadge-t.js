/* CHANCE App Service Worker — 版本號跟著 build 印章走，每次部署要改 */
var VERSION = "B602T";   /* 測試頁 test-feedbadge.html 專用：跟正式 sw.js（B602 候選）同一份，只差快取名稱和回哪一頁 */
var CACHE = "chance-fbt-" + VERSION;

self.addEventListener("install", function (e) {
  /* 不搶跑：等頁面上的「點此更新」按鈕叫我們接手 */
  e.waitUntil(caches.open(CACHE));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE && k.indexOf("chance-fbt-") === 0) return caches.delete(k);   /* 測試版只清自己的，不動正式站的快取 */
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("message", function (e) {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;              // Worker API 等跨域不碰
  if (req.method !== "GET") return;
  if (/\.(mp3|wav|m4a|mp4)$/i.test(url.pathname)) return;           // 音檔不經過 SW（iOS Range 串流）
  if (url.pathname.endsWith("/content.json")) return;           // 內容檔永遠即時抓
  if (url.searchParams.has("vchk")) return;                     // 轉正 11/15：檢查新版的請求不經過 SW（不存進快取）

  if (url.searchParams.has("m") || url.searchParams.has("wallet_transfer") || url.searchParams.has("code") || url.searchParams.has("recovery")) return;

  if (req.mode === "navigate") {
    /* 頁面：網路優先，失敗用快取（基本離線） */
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () { return caches.match(req); })
    );
    return;
  }
  /* 圖片等靜態資源：快取優先、背景更新 */
  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});

/* ---------- B602：推播（照 B598，只改回哪一頁） ----------
 * 收到推播 → 跳通知＋主畫面圖示數字 +1；點通知 → 打開 App（只接受同源的 ./test-feedbadge.html，防止被帶去外站）。
 * 推播後台：the-sky-push（獨立 Worker）。上面的快取程式一行都沒改。 */
var PUSH_HOME = "./test-feedbadge.html", PUSH_SRC = "fbt";

/* 頁面問「你會收推播嗎？」→ 回答會（舊版 sw.js 不會回，頁面就不顯示「通知」） */
self.addEventListener("message", function (e) {
  if (e.data && e.data.type === "PUSH_PING" && e.ports && e.ports[0]) e.ports[0].postMessage({ push: 1, v: VERSION });
});

function skyIdb(fn) {
  return new Promise(function (res) {
    try {
      var rq = indexedDB.open("sky-push", 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore("kv"); };
      rq.onsuccess = function () { var db = rq.result; try { fn(db, function (v) { db.close(); res(v); }); } catch (e) { db.close(); res(0); } };
      rq.onerror = function () { res(0); };
    } catch (e) { res(0); }
  });
}
function skyBump() {
  return skyIdb(function (db, done) {
    var st = db.transaction("kv", "readwrite").objectStore("kv");
    var g = st.get("badge");
    g.onsuccess = function () { var n = (+g.result || 0) + 1; st.put(n, "badge"); done(n); };
    g.onerror = function () { done(1); };
  });
}

self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { try { d = { b: e.data.text() }; } catch (y) {} }
  var title = d.t || "THE SKY", body = d.b || "CHANCE 發了新動態";
  /* iPhone 規定：每次推播都一定要跳出通知，不然會被取消訂閱 */
  e.waitUntil(Promise.all([
    self.registration.showNotification(title, {
      body: body,
      icon: "assets/images/icon-180.png",
      badge: "assets/images/icon-180.png",
      tag: "sky-" + (d.at || Date.now()),
      data: { u: d.u || PUSH_HOME }
    }),
    skyBump().then(function (n) {
      if (self.navigator && self.navigator.setAppBadge) return self.navigator.setAppBadge(n).catch(function () {});
    })
  ]));
});

function skyTarget(u) {
  var home = new URL(PUSH_HOME, self.registration.scope);
  try {
    var t = new URL(u || PUSH_HOME, self.registration.scope);
    if (t.origin === home.origin && t.pathname === home.pathname) return t;
  } catch (e) {}
  return home;
}
function skySame(a, b) { try { var x = new URL(a); return x.pathname === b.pathname && x.search === b.search && x.hash === b.hash; } catch (e) { return false; } }
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var target = skyTarget(e.notification.data && e.notification.data.u);
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
    var home = new URL(PUSH_HOME, self.registration.scope).pathname, c = null;
    for (var i = 0; i < cs.length; i++) { try { if (new URL(cs[i].url).pathname === home) { c = cs[i]; break; } } catch (x) {} }
    var open = function () { return self.clients.openWindow ? self.clients.openWindow(target.href) : null; };
    if (!c) return open();
    var same = skySame(c.url, target);
    if (!same && typeof c.navigate !== "function") return open();
    var step = same ? Promise.resolve(c)
      : Promise.resolve().then(function () { return c.navigate(target.href); }).then(function (nc) { if (!nc) throw new Error("nav"); return nc; });
    return step.then(function (wc) { return wc.focus(); }).catch(open);
  }));
});

/* 瀏覽器換了訂閱（少見）→ 把新的告訴推播後台 */
self.addEventListener("pushsubscriptionchange", function (e) {
  var ns = e.newSubscription;
  if (!ns) return;
  e.waitUntil(fetch("https://the-sky-push.anthonywen0693.workers.dev/subscribe", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sub: ns.toJSON(), src: PUSH_SRC })
  }).catch(function () {}));
});
