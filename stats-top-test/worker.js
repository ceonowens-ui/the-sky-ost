/* the-sky-stats-top-test · 測試用「最常播放前 5 名」讀取網址（2026-12-05，播放頁 C1）
 * 只讀 the-sky-stats 的 D1（只有 SELECT，不寫入）；只回傳近 30 天播放次數前 5 名的「歌名＋次數」，不回傳任何別的資料。
 * 不用密碼。正式統計後台 the-sky-stats 的程式不動。
 * 路由：GET /top
 */
var ALLOW = ["https://chance1228.com", "https://www.chance1228.com", "http://localhost", "http://127.0.0.1"];
function cors(req) {
  var o = req.headers.get("Origin") || "";
  var ok = ALLOW.some(function (a) { return o === a || o.indexOf(a + ":") === 0; });
  return { "Access-Control-Allow-Origin": ok ? o : ALLOW[0], "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Max-Age": "86400", "Vary": "Origin" };
}
export default {
  async fetch(req, env, ctx) {
    var H = cors(req), u = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: H });
    if (req.method !== "GET" || u.pathname !== "/top") return new Response("not found", { status: 404, headers: H });
    var since = Date.now() - 30 * 864e5;
    var top = [];
    try {
      var r = await env.DB.prepare("SELECT MAX(name) AS name, SUM(n) AS n FROM events WHERE kind='play' AND ts>=? AND name IS NOT NULL GROUP BY album, track ORDER BY n DESC LIMIT 5").bind(since).all();
      top = (r.results || []).map(function (x) { return { name: String(x.name || ""), n: Number(x.n) || 0 }; });
    } catch (e) {
      return new Response(JSON.stringify({ ok: false }), { status: 503, headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, H) });
    }
    return new Response(JSON.stringify({ ok: true, top: top }), { headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=300" }, H) });
  }
};
