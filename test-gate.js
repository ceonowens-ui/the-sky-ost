/* B653T（CÉON 12/31「测试站我们可能要把它撤掉」）：測試頁只給自己人開。
   ・這支手機沒有通行記號 → 整頁不載入，直接到正式站。
   ・自己人用帶通行碼的連結開一次就好：記號存在這支手機，網址上的通行碼馬上拿掉，所以之後從瀏覽器分享出去的連結，別人也打不開。
   ・只在 chance1228.com 的 test 開頭那幾頁有作用：本機測試不擋；就算整段被搬進正式站也不會動。
   ・&home=1：要加到主畫面時用。網址先不拿掉（主畫面圖示記的是當下的網址），從主畫面打開後才拿掉。
   要換通行碼：換掉 WANT，並把各頁的 test-gate.js?v= 加 1。 */
(function () {
  if (!/(^|\.)chance1228\.com$/i.test(location.hostname) || !/\/test[\w-]*(\.html)?$/i.test(location.pathname)) return;
  var KEY = "sky:team", WANT = "uzq24mchok", had = "", m = /[?&]team=([\w-]+)/.exec(location.search);
  function h(s) {
    for (var a = 0xdeadbeef, b = 0x41c6ce57, i = 0, c; i < s.length; i++) { c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909);
    b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  try { had = localStorage.getItem(KEY) || ""; } catch (e) {}
  if (m && h(m[1]) === WANT) { had = WANT; try { localStorage.setItem(KEY, WANT); } catch (e) {} }
  if (had === WANT) {
    var app = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
    if (m && (app || !/[?&]home=1(&|$)/.test(location.search))) {
      var rest = location.search.slice(1).split("&").filter(function (p) { return p && !/^(team|home)=/.test(p); }).join("&");
      try { history.replaceState(history.state, "", location.pathname + (rest ? "?" + rest : "") + location.hash); } catch (e) {}
    }
    return;
  }
  document.documentElement.style.background = "#08060C";   /* 換頁那一下是黑的，不閃白 */
  document.write("<plaintext hidden>");                     /* 後面整頁當成文字，程式、圖片都不跑 */
  location.replace("/");
})();
