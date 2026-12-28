/* 測試掃碼機的賣票通知。只管 scan-test.html，不做快取，不影響其他頁 */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) {}
  /* iPhone 規定：每次推播都一定要跳出通知 */
  e.waitUntil(self.registration.showNotification(d.t || "有新的訂單", { body: d.b || "", icon: "scan-icon-180.png", tag: "sale-" + (d.at || Date.now()) }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) if (new URL(cs[i].url).pathname === new URL(self.registration.scope).pathname) return cs[i].focus();
    return self.clients.openWindow(self.registration.scope);
  }));
});
